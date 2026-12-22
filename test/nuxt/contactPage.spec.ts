/**
 * 聯絡頁：送出失敗時只顯示翻譯過的訊息，不把伺服器的英文錯誤字串原樣顯示
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import ContactPage from '~/pages/contact.vue'

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }))
mockNuxtImport('$fetch', () => fetchMock)

async function submitFilledForm() {
  const wrapper = await mountSuspended(ContactPage)
  await wrapper.find('#name').setValue('梗')
  await wrapper.find('#email').setValue('a@example.com')
  await wrapper.find('#subject').setValue('主旨')
  await wrapper.find('#message').setValue('內容')
  await wrapper.find('form').trigger('submit')
  await flushPromises()
  return wrapper
}

let contactEnabled: boolean

beforeEach(() => {
  fetchMock.mockReset()
  contactEnabled = useAppConfig().site.contact.enabled
  useAppConfig().site.contact.enabled = true
})

afterEach(() => {
  useAppConfig().site.contact.enabled = contactEnabled
})

describe('聯絡表單關閉（contact.enabled: false）', () => {
  it('直接打開 /contact：顯示「目前未開放聯絡」，沒有表單', async () => {
    useAppConfig().site.contact.enabled = false
    const wrapper = await mountSuspended(ContactPage)

    expect(wrapper.find('[data-testid="contact-unavailable"]').text()).toBe('目前未開放聯絡。')
    expect(wrapper.find('form').exists()).toBe(false)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('聯絡頁的錯誤訊息', () => {
  it('伺服器回 { success: false, error: 英文 }：顯示通用的中文訊息', async () => {
    fetchMock.mockResolvedValue({ success: false, error: 'Contact form is not enabled' })
    const wrapper = await submitFilledForm()

    expect(wrapper.find('[role="alert"]').text()).toBe('送出失敗，請稍後再試。')
    expect(wrapper.text()).not.toContain('Contact form is not enabled')
  })

  it('依錯誤碼顯示對應的翻譯（送太多次）', async () => {
    fetchMock.mockRejectedValue({ statusCode: 429, data: { message: 'Too Many Requests', data: { code: 'rate-limited' } } })
    const wrapper = await submitFilledForm()

    expect(wrapper.find('[role="alert"]').text()).toBe('送出太頻繁了，請稍後再試。')
    expect(wrapper.text()).not.toContain('Too Many Requests')
  })

  it('送出成功：顯示成功訊息', async () => {
    fetchMock.mockResolvedValue({ success: true })
    const wrapper = await submitFilledForm()

    expect(wrapper.text()).toContain('訊息已成功送出')
    expect(wrapper.find('form').exists()).toBe(false)
  })
})
