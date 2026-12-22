/**
 * 導覽相關元件：側邊導覽、書籍章節目錄、前後頁、頁首語系切換、佈局插槽
 * 連結一律經過 i18n：預設語系（zh-TW）不帶前綴，英文加 /en
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SidebarNavItem from '~/components/layout/SidebarNavItem.vue'
import SidebarBookMenuItem from '~/components/layout/SidebarBookMenuItem.vue'
import PageNavigation from '~/components/layout/page-content/Navigation.vue'
import TheHeader from '~/components/layout/TheHeader.vue'
import type { ArtiaNavItem } from '~/utils/contentTree'

const bookFolder = (): ArtiaNavItem => ({
  title: '書',
  path: '/content/書',
  page: false,
  children: [
    { title: '書的介紹', path: '/content/書/intro', type: 'book' },
    { title: '第一章', path: '/content/書/ch1', type: 'page' },
  ],
})

describe('SidebarNavItem', () => {
  it('沒有標題的節點不顯示', async () => {
    const wrapper = await mountSuspended(SidebarNavItem, {
      props: { item: { title: '', path: '/x' }, expandedFolders: new Set<string>() },
    })
    expect(wrapper.find('li').exists()).toBe(false)
  })

  it('單一頁面是連結，帶頁面圖示', async () => {
    const wrapper = await mountSuspended(SidebarNavItem, {
      props: { item: { title: '短文', path: '/content/短文', type: 'page' }, expandedFolders: new Set<string>() },
    })
    const link = wrapper.find('a')
    expect(link.attributes('href')).toBe('/content/短文')
    expect(link.text()).toBe('📄 短文')
  })

  it('英文介面下連結加上 /en 前綴', async () => {
    const wrapper = await mountSuspended(SidebarNavItem, {
      route: '/en',
      props: { item: { title: 'Story', path: '/content/story', type: 'page' }, expandedFolders: new Set<string>() },
    })
    expect(wrapper.find('a').attributes('href')).toBe('/en/content/story')
  })

  it('資料夾：依介紹檔顯示書本圖示，點擊送出 toggle；收合時不顯示子節點', async () => {
    const wrapper = await mountSuspended(SidebarNavItem, {
      props: { item: bookFolder(), expandedFolders: new Set<string>() },
    })
    const toggle = wrapper.find('button')
    expect(toggle.text()).toContain('📖 書')
    expect(toggle.text()).toContain('+')
    expect(wrapper.find('ul').exists()).toBe(false)

    await toggle.trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([['/content/書']])
  })

  it('展開時只列出內文頁，介紹檔改成「查看介紹」按鈕', async () => {
    const wrapper = await mountSuspended(SidebarNavItem, {
      props: { item: bookFolder(), expandedFolders: new Set(['/content/書']) },
    })
    const childTitles = wrapper.findAll('ul a').map(a => a.text())
    expect(childTitles).toEqual(['📄 第一章'])
    expect(wrapper.find('button[title="查看介紹"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('−')
  })
})

describe('SidebarBookMenuItem', () => {
  it('目前頁面加粗', async () => {
    const wrapper = await mountSuspended(SidebarBookMenuItem, {
      props: {
        item: { title: '第一章', path: '/content/書/ch1' },
        currentPath: '/content/書/ch1',
        expandedFolders: new Set<string>(),
      },
    })
    expect(wrapper.find('a').classes()).toContain('font-bold')
  })

  it('其他頁面不加粗', async () => {
    const wrapper = await mountSuspended(SidebarBookMenuItem, {
      props: {
        item: { title: '第二章', path: '/content/書/ch2' },
        currentPath: '/content/書/ch1',
        expandedFolders: new Set<string>(),
      },
    })
    expect(wrapper.find('a').classes()).not.toContain('font-bold')
  })

  it('續頁（沒有標題）用圓點、多縮排一層，顯示傳入的 displayTitle', async () => {
    const wrapper = await mountSuspended(SidebarBookMenuItem, {
      props: {
        item: { title: '', path: '/content/書/ch1-2' },
        displayTitle: '第一章 (2)',
        isSubPage: true,
        depth: 1,
        currentPath: '/x',
        expandedFolders: new Set<string>(),
      },
    })
    const link = wrapper.find('a')
    expect(link.text()).toBe('• 第一章 (2)')
    expect(link.attributes('style')).toContain('padding-left: 1.5rem')
  })
})

describe('前後頁導覽', () => {
  const siblings = Array.from({ length: 6 }, (_, i) => ({ path: `/content/書/${i + 1}`, displayTitle: `第${i + 1}章` }))

  it('第一頁：沒有上一頁，有下一頁', async () => {
    const wrapper = await mountSuspended(PageNavigation, { props: { siblings, currentPath: '/content/書/1' } })
    expect(wrapper.find('[class*="page-pagination-prev"]').exists()).toBe(false)
    const next = wrapper.find('[class*="page-pagination-next"]')
    expect(next.text()).toContain('第2章')
    expect(next.attributes('href')).toBe('/content/書/2')
  })

  it('最後一頁：有上一頁，沒有下一頁', async () => {
    const wrapper = await mountSuspended(PageNavigation, { props: { siblings, currentPath: '/content/書/6' } })
    expect(wrapper.find('[class*="page-pagination-prev"]').text()).toContain('第5章')
    expect(wrapper.find('[class*="page-pagination-next"]').exists()).toBe(false)
  })

  it('頁碼超過 4 頁時省略：在中間時顯示 1 … 目前 下一頁 … 最後', async () => {
    const wrapper = await mountSuspended(PageNavigation, { props: { siblings, currentPath: '/content/書/3' } })
    const numbers = wrapper.find('[class*="page-numbers"]').findAll('a, span').map(el => el.text())
    expect(numbers).toEqual(['1', '...', '3', '4', '...', '6'])
    // 目前頁標成 active
    expect(wrapper.find('[class*="page-number-active"]').text()).toBe('3')
  })

  it('沒有兄弟頁時整個不顯示', async () => {
    const wrapper = await mountSuspended(PageNavigation, { props: { siblings: [], currentPath: '/a' } })
    expect(wrapper.find('nav').exists()).toBe(false)
  })

  it('英文介面下前後頁連結加上 /en 前綴', async () => {
    const wrapper = await mountSuspended(PageNavigation, { route: '/en', props: { siblings, currentPath: '/content/書/1' } })
    expect(wrapper.find('[class*="page-pagination-next"]').attributes('href')).toBe('/en/content/書/2')
  })
})

describe('頁首', () => {
  // 這組測的是有聯絡連結時的語系行為；聯絡表單關閉時隱藏連結的行為在 siteChrome.spec 與 header.spec
  let contactEnabled: boolean
  beforeEach(() => {
    contactEnabled = useAppConfig().site.contact.enabled
    useAppConfig().site.contact.enabled = true
  })
  afterEach(() => {
    useAppConfig().site.contact.enabled = contactEnabled
  })

  it('中文介面：選單是中文，提供切換到 English 的連結', async () => {
    const wrapper = await mountSuspended(TheHeader)
    expect(wrapper.text()).toContain('聯絡我們')
    const switcher = wrapper.findAll('a').find(a => a.text() === 'English')
    expect(switcher?.attributes('href')).toMatch(/^\/en/)
    expect(wrapper.findAll('a').some(a => a.text() === '繁體中文')).toBe(false)
  })

  it('英文介面：選單是英文，聯絡頁連結帶 /en', async () => {
    const wrapper = await mountSuspended(TheHeader, { route: '/en' })
    const contact = wrapper.findAll('a').find(a => a.text() === 'Contact')
    expect(contact?.attributes('href')).toBe('/en/contact')
    expect(wrapper.findAll('a').some(a => a.text() === '繁體中文')).toBe(true)
  })
})
