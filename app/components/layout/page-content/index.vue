<script setup lang="ts">
/**
 * LayoutPageContent - 頁面主要內容
 * 用於 layout 系統，渲染 Nuxt Content 內容（經過密碼保護 API）
 */
import type { ContentCollectionItem } from '@nuxt/content'
import type { ContentPageResponse } from '#shared/types/content'
import { sortContentItems } from '~/utils/contentSort'
import { contentLanguage, contentPageDescription, contentPageTitle } from '~/utils/contentSeo'

const { t: themeT } = useTheme()
const { t, locales } = useI18n()
const site = useSiteConfig()

// 頁面內容：與目錄（TOC）共用同一份資料
const { data: page, error } = await useContentPage()

// SEO：標題「頁名 – 站名」、該頁的描述（受保護頁不帶描述，沿用全站預設）
const siteName = computed(() => site.site.name || t('site.name'))
const seoTitle = computed(() => contentPageTitle(page.value, siteName.value))
const seoDescription = computed(() => contentPageDescription(page.value))
useSeoMeta({
  title: seoTitle,
  ogTitle: seoTitle,
  twitterTitle: seoTitle,
  description: seoDescription,
  ogDescription: seoDescription,
  twitterDescription: seoDescription,
})

// 內容本身的語言（內容只有一份，以站台語系 site.locale 寫成）
const articleLang = computed(() => contentLanguage(locales.value, site.site.locale))

// 同一本書（bookCode）或同一資料夾（dir）的頁面，用於排序與前後頁導覽
const siblingFilter = computed(() => {
  if (page.value?.bookCode) return { field: 'bookCode', value: page.value.bookCode } as const
  if (page.value?.dir) return { field: 'dir', value: page.value.dir } as const
  return null
})

type SiblingItem = Pick<ContentCollectionItem, 'path' | 'title' | 'type' | 'sortAnchor'>

const { data: siblingList } = await useAsyncData(
  () => `content-siblings:${siblingFilter.value?.field}:${siblingFilter.value?.value}`,
  async (): Promise<SiblingItem[]> => {
    const filter = siblingFilter.value
    if (!filter) return []
    return queryPublishedContent()
      .where(filter.field, '=', filter.value)
      .select('path', 'title', 'type', 'sortAnchor')
      .all()
  },
  { default: (): SiblingItem[] => [] },
)

const siblings = computed(() => sortContentItems(siblingList.value, { filterPages: true }))

// 密碼驗證成功：直接換掉共用的頁面資料，目錄（TOC）也會跟著拿到內文
const showPasswordPrompt = computed(() => Boolean(page.value?._passwordRequired))

// 內文區：左右滑動換頁只在這裡生效
const contentArea = useTemplateRef<HTMLElement>('contentArea')

const handleAuthenticated = (content: ContentPageResponse) => {
  page.value = content
}

const isPageContent = computed(() => {
  const content = page.value
  return content?.type === 'page' || content?.type === 'markdown' || Array.isArray(content?.sortAnchor)
})
</script>

<template>
  <article :class="themeT('page-article')" :lang="articleLang">
    <!-- 伺服器的錯誤訊息是給開發者看的英文，讀者只看到翻譯過的說明 -->
    <section v-if="error" role="alert">
      <p>{{ t('page.error') }}</p>
    </section>
    <section v-else-if="!page">
      <p>{{ t('page.notFound') }}</p>
    </section>
    <section v-else>
      <!-- 顯示密碼提示 -->
      <LayoutPageContentPasswordPrompt
        v-if="showPasswordPrompt"
        :hint="page.passwordHint"
        @authenticated="handleAuthenticated"
      />
      
      <!-- 顯示內容 -->
      <div v-else ref="contentArea">
        <ContentRenderer
          :value="page"
          :class="[themeT('content-renderer'), 'prose prose-lg max-w-none']"
        >
          <template #empty>
            <p>{{ t('page.empty') }}</p>
          </template>
        </ContentRenderer>
      </div>
      
      <!-- 前後頁導覽（僅 page 類型顯示） -->
      <LayoutPageContentNavigation
        v-if="isPageContent"
        :siblings="siblings"
        :current-path="page.path"
        :swipe-area="contentArea"
      />
    </section>
  </article>
</template>


