<script setup lang="ts">
/**
 * 聯絡我們頁面
 * 提供訪客聯繫網站管理者的表單
 * - site.config.json 的 contact.enabled 為 false：不顯示表單，只說明目前未開放
 * - 開放但郵件沒設好（伺服器 GET /api/contact 回 available: false）：告訴使用者目前無法寄信，表單停用
 * 欄位規則與伺服器共用 shared/utils/contactForm.ts，錯誤碼契約見 shared/types/contact.ts，
 * 錯誤碼對應的翻譯見 app/utils/contactError.ts。
 */
import type { ContactErrorData, ContactField, ContactFieldIssue, ContactFieldIssues } from '#shared/types/contact'
import { contactErrorCodeOf, contactErrorMessageKey } from '~/utils/contactError'

const { t: themeT } = useTheme()
const { t } = useI18n()
const { contact } = useSiteConfig()

// 表單現在能不能寄信（SSR 時就決定，頁面一打開就看得到）；表單關閉時不必問
const { data: status } = await useFetch('/api/contact', { key: 'contact-status', immediate: contact.enabled })
// 送出時伺服器才回 contact-unavailable（例如頁面開著時郵件設定被拿掉）也算
const unavailableOnSubmit = ref(false)
const mailUnavailable = computed(() => status.value?.available === false || unavailableOnSubmit.value)

// 表單資料（website 是誘捕欄位，畫面上藏起來，真人不會填）
const form = reactive({
  name: '',
  email: '',
  subject: '',
  message: '',
  [CONTACT_HONEYPOT_FIELD]: '',
})

// 表單狀態
const isSubmitting = ref(false)
const submitStatus = ref<'idle' | 'success' | 'error'>('idle')
const errorMessage = ref('')

// 表單驗證錯誤
const errors = reactive<Record<ContactField, string>>({
  name: '',
  email: '',
  subject: '',
  message: '',
})

const issueMessage = (field: ContactField, issue: ContactFieldIssue): string => {
  if (issue === 'too-long') return t('contact.validation.tooLong', { max: CONTACT_FIELD_MAX_LENGTH[field] })
  if (issue === 'invalid') return t('contact.validation.emailInvalid')
  return t(`contact.validation.${field}Required`)
}

const showIssues = (issues: ContactFieldIssues) => {
  for (const field of Object.keys(errors) as ContactField[]) {
    const issue = issues[field]
    errors[field] = issue ? issueMessage(field, issue) : ''
  }
}

// 送出失敗：訊息一律依錯誤碼挑翻譯；有些錯誤碼另外要更新畫面
const handleError = (error: unknown) => {
  const code = contactErrorCodeOf(error)
  if (code === 'contact-unavailable') unavailableOnSubmit.value = true
  if (code === 'invalid-form') {
    const data = (error as { data?: { data?: ContactErrorData } }).data?.data
    if (data?.code === 'invalid-form') showIssues(data.fields)
  }
  submitStatus.value = 'error'
  errorMessage.value = t(contactErrorMessageKey(error))
}

// 提交表單
const handleSubmit = async () => {
  const parsed = parseContactForm(form)
  showIssues(parsed.ok ? {} : parsed.issues)
  if (!parsed.ok || mailUnavailable.value) return

  isSubmitting.value = true
  submitStatus.value = 'idle'
  errorMessage.value = ''

  try {
    // 成功回 { success: true }；失敗一律是 HTTP 錯誤，錯誤碼在 data.data.code
    await $fetch('/api/contact', {
      method: 'POST',
      body: { ...parsed.form, [CONTACT_HONEYPOT_FIELD]: form[CONTACT_HONEYPOT_FIELD] },
    })
    submitStatus.value = 'success'
    form.name = ''
    form.email = ''
    form.subject = ''
    form.message = ''
  } catch (error) {
    handleError(error)
  } finally {
    isSubmitting.value = false
  }
}

const disabled = computed(() => isSubmitting.value || mailUnavailable.value)

// SEO
useSeoMeta({
  title: () => t('contact.title'),
  description: () => t('contact.subtitle'),
})
</script>

<template>
  <div :class="themeT('contact-page')">
    <div :class="themeT('contact-container')">
      <!-- 標題區 -->
      <div :class="themeT('contact-header')">
        <h1 :class="themeT('contact-title')">{{ t('contact.title') }}</h1>
        <p :class="themeT('contact-subtitle')">{{ t('contact.subtitle') }}</p>
      </div>

      <!-- 聯絡表單關閉：不顯示表單（送了也會被伺服器拒絕） -->
      <p v-if="!contact.enabled" role="status" :class="themeT('contact-error')" data-testid="contact-unavailable">
        {{ t('contact.unavailable') }}
      </p>

      <!-- 成功訊息 -->
      <div v-else-if="submitStatus === 'success'" :class="themeT('contact-success')">
        <svg :class="themeT('contact-success-icon')" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
        <p>{{ t('contact.success') }}</p>
      </div>

      <!-- 表單 -->
      <form v-else :class="themeT('contact-form')" @submit.prevent="handleSubmit">
        <!-- 目前無法寄信（郵件沒設好） -->
        <div v-if="mailUnavailable" role="alert" :class="themeT('contact-error')" data-testid="contact-mail-unavailable">
          {{ t('contact.mailUnavailable') }}
        </div>
        <!-- 錯誤訊息 -->
        <div v-else-if="submitStatus === 'error'" role="alert" :class="themeT('contact-error')">
          {{ errorMessage }}
        </div>

        <!-- 誘捕欄位：真人看不到也不會填（整塊 aria-hidden，螢幕閱讀器也略過） -->
        <div aria-hidden="true" style="position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden;">
          <input :id="CONTACT_HONEYPOT_FIELD" v-model="form[CONTACT_HONEYPOT_FIELD]" :name="CONTACT_HONEYPOT_FIELD" type="text" tabindex="-1" autocomplete="off" />
        </div>

        <!-- 姓名 -->
        <div :class="themeT('contact-field')">
          <label :for="'name'" :class="themeT('label')">{{ t('contact.name') }}</label>
          <input
            id="name"
            v-model="form.name"
            type="text"
            :class="[themeT('input'), errors.name ? themeT('input-error') : '']"
            :placeholder="t('contact.namePlaceholder')"
            :disabled="disabled"
          />
          <span v-if="errors.name" :class="themeT('contact-field-error')">{{ errors.name }}</span>
        </div>

        <!-- Email -->
        <div :class="themeT('contact-field')">
          <label :for="'email'" :class="themeT('label')">{{ t('contact.email') }}</label>
          <input
            id="email"
            v-model="form.email"
            type="email"
            :class="[themeT('input'), errors.email ? themeT('input-error') : '']"
            :placeholder="t('contact.emailPlaceholder')"
            :disabled="disabled"
          />
          <span v-if="errors.email" :class="themeT('contact-field-error')">{{ errors.email }}</span>
        </div>

        <!-- 主旨 -->
        <div :class="themeT('contact-field')">
          <label :for="'subject'" :class="themeT('label')">{{ t('contact.subject') }}</label>
          <input
            id="subject"
            v-model="form.subject"
            type="text"
            :class="[themeT('input'), errors.subject ? themeT('input-error') : '']"
            :placeholder="t('contact.subjectPlaceholder')"
            :disabled="disabled"
          />
          <span v-if="errors.subject" :class="themeT('contact-field-error')">{{ errors.subject }}</span>
        </div>

        <!-- 訊息 -->
        <div :class="themeT('contact-field')">
          <label :for="'message'" :class="themeT('label')">{{ t('contact.message') }}</label>
          <textarea
            id="message"
            v-model="form.message"
            :class="[themeT('input'), themeT('contact-textarea'), errors.message ? themeT('input-error') : '']"
            :placeholder="t('contact.messagePlaceholder')"
            :disabled="disabled"
            rows="6"
          />
          <span v-if="errors.message" :class="themeT('contact-field-error')">{{ errors.message }}</span>
        </div>

        <!-- 提交按鈕 -->
        <button
          type="submit"
          :class="themeT('btn-primary')"
          :disabled="disabled"
        >
          {{ isSubmitting ? t('contact.sending') : t('contact.submit') }}
        </button>
      </form>
    </div>
  </div>
</template>
