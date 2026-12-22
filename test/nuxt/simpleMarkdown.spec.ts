/**
 * SimpleMarkdown 元件：摘要裡的 HTML／腳本只會以文字出現，不會變成元素
 */
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import SimpleMarkdown from '~/components/SimpleMarkdown.vue'

describe('SimpleMarkdown', () => {
  it('格式轉成元素，文字跳脫', async () => {
    const wrapper = await mountSuspended(SimpleMarkdown, { props: { text: '**粗**\n`<i>x</i>`' } })
    expect(wrapper.html()).toContain('<strong>粗</strong>')
    expect(wrapper.find('br').exists()).toBe(true)
    expect(wrapper.find('code').text()).toBe('x')
  })

  it('XSS 嘗試不會產生任何元素或屬性', async () => {
    const wrapper = await mountSuspended(SimpleMarkdown, {
      props: { text: '<img src=x onerror="alert(1)"><script>alert(2)</script>**<svg onload=alert(3)>**' },
    })
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('script').exists()).toBe(false)
    expect(wrapper.find('svg').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('onerror')
    expect(wrapper.html()).not.toContain('onload')
  })
})
