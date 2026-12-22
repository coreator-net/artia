<script setup lang="ts">
import type { ContentPageResponse } from '#shared/types/content'

const props = defineProps<{
  /** 作者在 front matter 設的密碼提示（passwordHint）；沒有就不顯示 */
  hint?: string | null
}>()

const emit = defineEmits<{
  authenticated: [content: ContentPageResponse]
}>()

const { t: themeT } = useTheme()
const { t } = useI18n()
const password = ref('')
const loading = ref(false)
const error = ref('')
const inputId = useId()

const contentPath = useContentPath()
const { verifyPassword } = useProtectedContent()

const handleSubmit = async () => {
  if (!password.value) {
    error.value = t('password.required')
    return
  }

  loading.value = true
  error.value = ''

  try {
    const result = await verifyPassword(contentPath.value, password.value)

    if (result.success) {
      emit('authenticated', result.content)
    } else {
      // 伺服器的錯誤字串不直接給讀者看，依原因顯示翻譯過的訊息
      error.value = result.reason === 'incorrect' ? t('password.incorrect') : t('password.failed')
    }
  } catch {
    error.value = t('password.failed')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div :class="themeT('password-prompt')">
    <div :class="themeT('password-box')">
      <h2 :class="themeT('password-title')"><span aria-hidden="true">🔒</span> {{ t('password.title') }}</h2>
      <p :class="themeT('password-hint')">{{ t('password.hint') }}</p>
      <p v-if="props.hint" :class="themeT('password-hint')" data-testid="password-hint">
        {{ t('password.hintLabel', { hint: props.hint }) }}
      </p>

      <form @submit.prevent="handleSubmit" :class="themeT('password-form')">
        <label :for="inputId" class="sr-only">{{ t('password.label') }}</label>
        <input
          :id="inputId"
          v-model="password"
          type="password"
          autocomplete="current-password"
          :placeholder="t('password.placeholder')"
          :disabled="loading"
          :aria-invalid="error ? 'true' : undefined"
          :aria-describedby="error ? `${inputId}-error` : undefined"
          :class="themeT('input')"
        />
        <button type="submit" :disabled="loading" :class="themeT('password-submit')">
          {{ loading ? t('password.verifying') : t('password.submit') }}
        </button>
      </form>

      <p v-if="error" :id="`${inputId}-error`" role="alert" :class="themeT('password-error')">{{ error }}</p>
    </div>
  </div>
</template>
