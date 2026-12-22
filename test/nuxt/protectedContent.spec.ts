/**
 * 受保護內容的前端流程：
 * 路由 → 內容路徑 → 內容 API → 頁面主體／目錄／歷史紀錄 → 輸入密碼 → 解鎖後換上完整內容
 *
 * 路由以 mockNuxtImport 固定成非預設語系（/en/…）的網址，
 * 用來釘住「內容路徑取自 slug、不含語系前綴」這件事。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import PasswordPrompt from '~/components/layout/page-content/PasswordPrompt.vue'
import PageContent from '~/components/layout/page-content/index.vue'
import TableOfContents from '~/components/layout/TableOfContents.vue'
import HistoryTimeline from '~/components/layout/HistoryTimeline.vue'

const { routeState, queryCollectionMock, fetchMock } = vi.hoisted(() => ({
  routeState: { path: '', params: {} as Record<string, unknown> },
  queryCollectionMock: vi.fn(),
  fetchMock: vi.fn(),
}))

mockNuxtImport('useRoute', () => () => routeState)
mockNuxtImport('queryCollection', () => queryCollectionMock)
// Nuxt 4 的 $fetch 是自動匯入，直接替換就能檢查送出的網址與參數
mockNuxtImport('$fetch', () => fetchMock)

/** 模擬伺服器端 resolveProtectedContent 的結果 */
const lockedPage = {
  path: '/content/書/第一章',
  title: '第一章',
  type: 'page',
  bookCode: 'book',
  sortAnchor: '0001',
  body: null,
  _protected: true,
  _passwordRequired: true,
}

const unlockedBody = {
  type: 'minimark',
  value: [['h2', { id: 'secret-heading' }, '秘密標題'], ['p', {}, '秘密內文']],
  toc: { title: '', searchDepth: 2, depth: 2, links: [{ id: 'secret-heading', depth: 2, text: '秘密標題' }] },
}

const unlockedPage = {
  ...lockedPage,
  body: unlockedBody,
  _passwordRequired: undefined,
  _authenticated: true,
  historyRecords: [{ code: 'geng', recordTime: new Date().toISOString(), commit: '修正錯字' }],
}

function setRoute(path: string, slug: string[] | undefined) {
  routeState.path = path
  routeState.params = slug ? { slug } : {}
}

/** 兄弟頁查詢（前後頁導覽）的假 builder */
function siblingsBuilder(items: unknown[]) {
  const builder = {
    where: vi.fn(() => builder),
    select: vi.fn(() => builder),
    all: vi.fn(() => Promise.resolve(items)),
  }
  return builder
}

beforeEach(() => {
  clearNuxtData()
  fetchMock.mockReset()
  queryCollectionMock.mockReset()
  // 非預設語系、中文路徑：route.path 帶 /en 前綴而且是編碼過的
  setRoute('/en/content/%E6%9B%B8/%E7%AC%AC%E4%B8%80%E7%AB%A0', ['content', '書', '第一章'])
})

describe('useContentPath', () => {
  it('取自 slug：不含語系前綴、已解碼', () => {
    expect(useContentPath().value).toBe('/content/書/第一章')
  })

  it('首頁（沒有 slug）是 /', () => {
    setRoute('/en', undefined)
    expect(useContentPath().value).toBe('/')
  })
})

describe('useContentPage', () => {
  it('以內容路徑（逐段編碼）呼叫內容 API，不帶語系前綴', async () => {
    fetchMock.mockResolvedValue(lockedPage)

    const { data } = await useContentPage()

    expect(fetchMock).toHaveBeenCalledWith('/api/content/content/%E6%9B%B8/%E7%AC%AC%E4%B8%80%E7%AB%A0')
    expect(data.value).toEqual(lockedPage)
  })
})

describe('useProtectedContent', () => {
  it('把密碼放在 POST body 送到同一個內容 API（不放網址），成功時回傳完整內容', async () => {
    fetchMock.mockResolvedValue(unlockedPage)

    const result = await useProtectedContent().verifyPassword('/content/書/第一章', 'pw')

    expect(fetchMock).toHaveBeenCalledWith('/api/content/content/%E6%9B%B8/%E7%AC%AC%E4%B8%80%E7%AB%A0', { method: 'POST', body: { password: 'pw' } })
    expect(result).toEqual({ success: true, content: unlockedPage })
  })

  it('API 回 401：原因是密碼錯誤，不帶伺服器的英文訊息', async () => {
    fetchMock.mockRejectedValue({ statusCode: 401, data: { message: 'Invalid password' } })
    expect(await useProtectedContent().verifyPassword('/a', 'x')).toEqual({ success: false, reason: 'incorrect' })
  })

  it('網路錯誤或其他狀態碼：原因是驗證失敗（請重試），不是密碼錯誤', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network'))
    expect(await useProtectedContent().verifyPassword('/a', 'x')).toEqual({ success: false, reason: 'failed' })
    fetchMock.mockRejectedValueOnce({ statusCode: 500 })
    expect(await useProtectedContent().verifyPassword('/a', 'x')).toEqual({ success: false, reason: 'failed' })
  })
})

describe('PasswordPrompt', () => {
  it('沒輸入密碼就送出：顯示提示，不呼叫 API', async () => {
    const wrapper = await mountSuspended(PasswordPrompt)
    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('請輸入密碼')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('密碼正確：用內容路徑（不是 /en/… 的路由路徑）驗證，並把完整內容往上送', async () => {
    fetchMock.mockResolvedValue(unlockedPage)
    const wrapper = await mountSuspended(PasswordPrompt)

    await wrapper.find('input[type="password"]').setValue('pw')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/content/content/%E6%9B%B8/%E7%AC%AC%E4%B8%80%E7%AB%A0',
      { method: 'POST', body: { password: 'pw' } },
    )
    expect(wrapper.emitted('authenticated')).toEqual([[unlockedPage]])
  })

  it('密碼錯誤：顯示翻譯過的錯誤（不是伺服器的英文），不往上送', async () => {
    fetchMock.mockRejectedValue({ statusCode: 401, data: { message: 'Invalid password' } })
    const wrapper = await mountSuspended(PasswordPrompt)

    await wrapper.find('input[type="password"]').setValue('wrong')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const alert = wrapper.find('[role="alert"]')
    expect(alert.text()).toBe('密碼錯誤')
    expect(wrapper.text()).not.toContain('Invalid password')
    // 錯誤訊息掛在密碼框上，螢幕閱讀器讀得到
    expect(wrapper.find('input').attributes('aria-describedby')).toBe(alert.attributes('id'))
    expect(wrapper.emitted('authenticated')).toBeUndefined()
  })

  it('伺服器錯誤：顯示「驗證失敗，請重試」', async () => {
    fetchMock.mockRejectedValue({ statusCode: 500 })
    const wrapper = await mountSuspended(PasswordPrompt)

    await wrapper.find('input[type="password"]').setValue('pw')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toBe('驗證失敗，請重試')
  })

  it('密碼框有對應的 label；有提示時顯示密碼提示，沒有就不顯示', async () => {
    const withHint = await mountSuspended(PasswordPrompt, { props: { hint: '生日' } })
    const input = withHint.find('input[type="password"]')
    expect(withHint.find(`label[for="${input.attributes('id')}"]`).text()).toBe('密碼')
    expect(withHint.find('[data-testid="password-hint"]').text()).toBe('密碼提示：生日')

    const withoutHint = await mountSuspended(PasswordPrompt, { props: { hint: null } })
    expect(withoutHint.find('[data-testid="password-hint"]').exists()).toBe(false)
  })

  it('送出中按鈕顯示「驗證中...」並停用', async () => {
    let resolve!: (v: unknown) => void
    fetchMock.mockReturnValue(new Promise(r => { resolve = r }))
    const wrapper = await mountSuspended(PasswordPrompt)

    await wrapper.find('input[type="password"]').setValue('pw')
    expect(wrapper.find('button').text()).toBe('解鎖')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.find('button').text()).toBe('驗證中...')
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
    resolve(unlockedPage)
    await flushPromises()
  })
})

describe('目錄（TOC）與歷史紀錄共用頁面資料', () => {
  it('受保護、尚未解鎖：目錄是空的（不從 API 回應中洩漏標題）', async () => {
    fetchMock.mockResolvedValue(lockedPage)
    const wrapper = await mountSuspended(TableOfContents)

    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.text()).toContain('此頁面沒有目錄')
    expect(wrapper.text()).not.toContain('秘密標題')
  })

  it('已解鎖：目錄列出標題，連結指向錨點', async () => {
    fetchMock.mockResolvedValue(unlockedPage)
    const wrapper = await mountSuspended(TableOfContents)

    const link = wrapper.find('nav a')
    expect(link.text()).toBe('秘密標題')
    expect(link.attributes('href')).toBe('#secret-heading')
  })

  it('解鎖後歷史紀錄列出訊息；修改者只有代碼，不顯示', async () => {
    fetchMock.mockResolvedValue(unlockedPage)
    const wrapper = await mountSuspended(HistoryTimeline)

    expect(wrapper.text()).toContain('修正錯字')
    expect(wrapper.text()).not.toContain('geng')
  })

  it('沒有歷史紀錄時顯示空狀態', async () => {
    fetchMock.mockResolvedValue(lockedPage)
    const wrapper = await mountSuspended(HistoryTimeline)

    expect(wrapper.findAll('[class*="sidebar-history-item"]')).toHaveLength(0)
  })
})

describe('頁面主體（LayoutPageContent）', () => {
  it('受保護頁面先顯示密碼框；解鎖後換上內文，目錄同步拿到標題', async () => {
    fetchMock.mockResolvedValueOnce(lockedPage)
    queryCollectionMock.mockReturnValue(siblingsBuilder([
      { path: '/content/書/第一章', title: '第一章', type: 'page', sortAnchor: '0001' },
      { path: '/content/書/第二章', title: '第二章', type: 'page', sortAnchor: '0002' },
    ]))

    const page = await mountSuspended(PageContent)
    const toc = await mountSuspended(TableOfContents)

    expect(page.findComponent(PasswordPrompt).exists()).toBe(true)
    expect(page.text()).not.toContain('秘密內文')

    // 兄弟頁依同一本書（bookCode）查詢
    const builder = queryCollectionMock.mock.results[0]!.value as ReturnType<typeof siblingsBuilder>
    expect(builder.where.mock.calls).toContainEqual(['bookCode', '=', 'book'])

    page.findComponent(PasswordPrompt).vm.$emit('authenticated', unlockedPage)
    await flushPromises()

    expect(page.findComponent(PasswordPrompt).exists()).toBe(false)
    // ContentRenderer 換上新內文要等它非同步解析完
    await vi.waitFor(() => expect(page.text()).toContain('秘密內文'))
    expect(toc.find('nav a').text()).toBe('秘密標題')
  })

  it('SEO：標題是「頁名 – 站名」、描述是該頁的描述；<article> 標上內容的語言', async () => {
    fetchMock.mockResolvedValueOnce({ ...unlockedPage, _protected: undefined, description: '第一章的摘要' })
    queryCollectionMock.mockReturnValue(siblingsBuilder([]))

    const page = await mountSuspended(PageContent)

    await vi.waitFor(() => expect(document.title).toBe('第一章 – Artia'))
    await vi.waitFor(() => expect(document.head.innerHTML).toContain('第一章的摘要'))
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('第一章的摘要')
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe('第一章 – Artia')
    // 測試站預設語系是 zh-TW；在 /en/… 底下內容仍是中文
    expect(page.find('article').attributes('lang')).toBe('zh-TW')
  })

  it('SEO：受保護頁面有標題但不帶該頁的描述', async () => {
    fetchMock.mockResolvedValueOnce({ ...lockedPage, description: '不該外流的摘要' })
    queryCollectionMock.mockReturnValue(siblingsBuilder([]))

    await mountSuspended(PageContent)

    await vi.waitFor(() => expect(document.title).toBe('第一章 – Artia'))
    // 同一組 useSeoMeta 的 og:title 已經出現，代表這組標籤都已寫進 <head>
    await vi.waitFor(() => expect(document.querySelector('meta[property="og:title"]')?.getAttribute('content')).toBe('第一章 – Artia'))
    const descriptions = [...document.querySelectorAll('meta[name="description"], meta[property="og:description"]')]
      .map(m => m.getAttribute('content'))
    expect(descriptions).not.toContain('不該外流的摘要')
  })

  it('受保護頁面把作者設的密碼提示交給密碼框', async () => {
    fetchMock.mockResolvedValueOnce({ ...lockedPage, passwordHint: '生日' })
    queryCollectionMock.mockReturnValue(siblingsBuilder([]))

    const page = await mountSuspended(PageContent)

    expect(page.findComponent(PasswordPrompt).props('hint')).toBe('生日')
    expect(page.text()).toContain('密碼提示：生日')
  })

  it('內容 API 失敗：主體什麼都不渲染，也不顯示伺服器的英文訊息（錯誤由 pages/[...slug].vue 交給 error.vue，見 errorPage.spec）', async () => {
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('[GET] "/api/content/x": 500 Internal Server Error'), { statusCode: 500 }))
    queryCollectionMock.mockReturnValue(siblingsBuilder([]))

    const page = await mountSuspended(PageContent)

    expect(page.find('section').exists()).toBe(false)
    expect(page.text()).not.toContain('Internal Server Error')
  })

  it('不受保護的頁面直接顯示內文與前後頁導覽', async () => {
    fetchMock.mockResolvedValueOnce({ ...unlockedPage, _protected: undefined, _authenticated: undefined })
    queryCollectionMock.mockReturnValue(siblingsBuilder([
      { path: '/content/書/第二章', title: '第二章', type: 'page', sortAnchor: '0002' },
      { path: '/content/書/第一章', title: '第一章', type: 'page', sortAnchor: '0001' },
    ]))

    const page = await mountSuspended(PageContent)

    expect(page.findComponent(PasswordPrompt).exists()).toBe(false)
    expect(page.text()).toContain('秘密內文')
    // 依 sortAnchor 排序後，第一章的下一頁是第二章
    expect(page.find('[class*="page-pagination-next"]').text()).toContain('第二章')
  })
})
