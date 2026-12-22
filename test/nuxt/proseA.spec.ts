/**
 * ProseA（Markdown 內文的連結）：在實際的 i18n 設定下，站內連結跟著目前語系
 */
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ProseA from '~/components/content/ProseA.vue'

const mount = (href: string, route: string, target?: string) =>
  mountSuspended(ProseA, { props: { href, target }, slots: { default: () => '連結' }, route })

describe('ProseA', () => {
  it('預設語系（zh-TW）：站內連結不加前綴', async () => {
    const wrapper = await mount('/content/a', '/')
    expect(wrapper.find('a').attributes('href')).toBe('/content/a')
    expect(wrapper.text()).toBe('連結')
  })

  it('en 語系：站內連結補上 /en 前綴', async () => {
    const wrapper = await mount('/content/a#part', '/en')
    expect(wrapper.find('a').attributes('href')).toBe('/en/content/a#part')
  })

  it('外部連結維持原樣，target 照傳', async () => {
    const wrapper = await mount('https://example.com/x', '/en', '_blank')
    const a = wrapper.find('a')
    expect(a.attributes('href')).toBe('https://example.com/x')
    expect(a.attributes('target')).toBe('_blank')
  })
})
