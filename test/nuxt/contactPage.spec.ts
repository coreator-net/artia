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
  it('失敗但沒有認得的錯誤碼或狀態碼（伺服器的英文錯誤）：顯示通用的中文訊息', async () => {
    fetchMock.mockRejectedValue({ statusCode: 500, data: { message: 'Internal Server Error' } })
    const wrapper = await submitFilledForm()

    expect(wrapper.find('[role="alert"]').text()).toBe('送出失敗，請稍後再試。')
    expect(wrapper.text()).not.toContain('Internal Server Error')
  })

  it('欄位不合法（invalid-form）：顯示通用訊息，並在欄位下方列出伺服器給的原因', async () => {
    fetchMock.mockRejectedValue({ statusCode: 400, data: { data: { code: 'invalid-form', fields: { email: 'invalid' } } } })
    const wrapper = await submitFilledForm()

    expect(wrapper.find('[role="alert"]').text()).toBe('表單內容有誤，請檢查後再送出。')
    expect(wrapper.text()).toContain('請輸入有效的電子郵件')
  })

  it('送出時才知道郵件沒設好（contact-unavailable）：改成顯示「目前無法寄信」並停用表單', async () => {
    fetchMock.mockRejectedValue({ statusCode: 503, data: { data: { code: 'contact-unavailable' } } })
    const wrapper = await submitFilledForm()

    expect(wrapper.find('[data-testid="contact-mail-unavailable"]').text()).toBe('目前無法寄信，請改用其他方式聯絡，或稍後再試。')
    expect(wrapper.find('button[type="submit"]').attributes('disabled')).toBeDefined()
  })

  it('欄位超過長度上限：不送出，欄位下方顯示上限', async () => {
    const wrapper = await mountSuspended(ContactPage)
    await wrapper.find('#name').setValue('梗'.repeat(101))
    await wrapper.find('#email').setValue('a@example.com')
    await wrapper.find('#subject').setValue('主旨')
    await wrapper.find('#message').setValue('內容')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    // 頁面打開時會 GET /api/contact 問狀態；這裡要釘的是「沒有送出」
    expect(fetchMock).not.toHaveBeenCalledWith('/api/contact', expect.objectContaining({ method: 'POST' }))
    expect(wrapper.text()).toContain('不能超過 100 個字')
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

    expect(fetchMock).toHaveBeenCalledWith('/api/contact', expect.objectContaining({ method: 'POST' }))

    expect(wrapper.text()).toContain('訊息已成功送出')
    expect(wrapper.find('form').exists()).toBe(false)
  })
})
