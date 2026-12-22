/**
 * 頁首的手機選單：漢堡按鈕開合、Esc 關閉並把焦點還給按鈕、點連結後收起、包含語系切換
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import TheHeader from '~/components/layout/TheHeader.vue'

let wrapper: VueWrapper | undefined
let contactEnabled: boolean
let aboutBody: unknown

// 這組測的是選單的行為：關於與聯絡兩頁都有內容；沒內容時不列連結的行為另有測試
beforeEach(() => {
  contactEnabled = useAppConfig().site.contact.enabled
  aboutBody = useAppConfig().site.about.body
  useAppConfig().site.contact.enabled = true
  useAppConfig().site.about.body = '寫故事的地方'
})

// 焦點相關的斷言需要元件真的掛在 document 上
const mountHeader = async (route = '/') => {
  wrapper = await mountSuspended(TheHeader, { route, attachTo: document.body })
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  useAppConfig().site.contact.enabled = contactEnabled
  useAppConfig().site.about.body = aboutBody as string
})

const button = (w: VueWrapper) => w.find('button[aria-controls]')
const panel = (w: VueWrapper) => w.find(`#${button(w).attributes('aria-controls')}`)

describe('手機選單', () => {
  it('一開始收起：按鈕有說明文字、aria-expanded=false、選單不在畫面上', async () => {
    const w = await mountHeader()
    expect(button(w).attributes('aria-label')).toBe('開啟選單')
    expect(button(w).attributes('aria-expanded')).toBe('false')
    expect(panel(w).exists()).toBe(false)
  })

  it('點按鈕打開：列出導覽連結與另一個語系，焦點移到第一個連結', async () => {
    const w = await mountHeader()
    await button(w).trigger('click')
    await nextTick()

    expect(button(w).attributes('aria-expanded')).toBe('true')
    expect(button(w).attributes('aria-label')).toBe('關閉選單')
    const links = panel(w).findAll('a')
    expect(links.map(a => [a.text(), a.attributes('href')])).toEqual([
      ['首頁', '/'],
      ['關於', '/about'],
      ['聯絡我們', '/contact'],
      ['English', '/en'],
    ])
    expect(document.activeElement).toBe(links[0]!.element)
  })

  it('再點一次按鈕收起', async () => {
    const w = await mountHeader()
    await button(w).trigger('click')
    await button(w).trigger('click')
    expect(panel(w).exists()).toBe(false)
    expect(button(w).attributes('aria-expanded')).toBe('false')
  })

  it('按 Esc 收起，焦點回到漢堡按鈕', async () => {
    const w = await mountHeader()
    await button(w).trigger('click')
    await nextTick()

    await panel(w).find('a').trigger('keydown', { key: 'Escape' })

    expect(panel(w).exists()).toBe(false)
    expect(document.activeElement).toBe(button(w).element)
  })

  it('點選單裡的連結後收起', async () => {
    const w = await mountHeader()
    await button(w).trigger('click')
    await panel(w).findAll('a')[2]!.trigger('click')
    expect(panel(w).exists()).toBe(false)
  })

  it('聯絡表單關閉時，手機選單也不列出聯絡', async () => {
    useAppConfig().site.contact.enabled = false
    const w = await mountHeader()
    await button(w).trigger('click')
    expect(panel(w).findAll('a').map(a => a.attributes('href'))).toEqual(['/', '/about', '/en'])
  })

  it('關於頁沒有內文時，手機選單也不列出關於', async () => {
    useAppConfig().site.about.body = ''
    const w = await mountHeader()
    await button(w).trigger('click')
    expect(panel(w).findAll('a').map(a => a.attributes('href'))).toEqual(['/', '/contact', '/en'])
  })

  it('在 en 語系：連結帶 /en 前綴，語系切換列出繁體中文', async () => {
    const w = await mountHeader('/en')
    await button(w).trigger('click')
    await nextTick()

    const links = panel(w).findAll('a')
    expect(links.map(a => a.text())).toEqual(['Home', 'About', 'Contact', '繁體中文'])
    expect(links[1]!.attributes('href')).toBe('/en/about')
    expect(links[3]!.attributes('lang')).toBe('zh-TW')
  })
})
