/**
 * 預設 layout（聯絡頁等沒指定 layout 的頁面）：只用存在的元件，不留未解析的自訂標籤
 */
import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import DefaultLayout from '~/layouts/default.vue'

describe('default layout', () => {
  it('渲染頁首、作者、主內容、頁尾，沒有不存在的元件', async () => {
    const wrapper = await mountSuspended(DefaultLayout, {
      slots: { default: () => h('p', { id: 'slot' }, '主內容') },
    })
    expect(wrapper.find('main #slot').text()).toBe('主內容')
    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.find('footer').exists()).toBe(true)
    // 解析不到的元件會原樣變成小寫標籤
    expect(wrapper.html()).not.toMatch(/<layout[a-z-]*/i)
  })
})
