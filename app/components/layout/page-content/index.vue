<script setup lang="ts">
/**
 * LayoutPageContent - 頁面主要內容
 * 用於 layout 系統，渲染 Nuxt Content 內容（經過密碼保護 API）
 */
import type { ContentCollectionItem } from '@nuxt/content'
import type { ContentPageResponse } from '#shared/types/content'
import { sortContentItems } from '~/utils/contentSort'
import { buildChapterDisplayList, siblingScope } from '~/utils/contentTree'
import { contentLanguage, contentPageDescription, contentPageTitle } from '~/utils/contentSeo'

const { t: themeT } = useTheme()
const { t, locales } = useI18n()
const site = useSiteConfig()

// 頁面內容：與目錄（TOC）共用同一份資料。拿不到時頁面（pages/[...slug].vue）已經轉成錯誤頁，這裡不再處理
const { data: page } = await useContentPage()

// 內容本身的語言（內容只有一份，以站台語系 site.locale 寫成）
const articleLang = computed(() => contentLanguage(locales.value, site.site.locale))

// 同一本書（bookCode）或同一資料夾（dir）的頁面，用於排序與前後頁導覽
const siblingFilter = computed(() => siblingScope(page.value))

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

// 依閱讀順序排好，續頁（Arthub 的空標題）顯示成「上一章 (2)」
const siblings = computed(() => buildChapterDisplayList(sortContentItems(siblingList.value, { filterPages: true })))

// 頁名（內文上方的 h1、SEO 標題）：與書籍目錄、前後頁同一個顯示標題，續頁是「上一章 (2)」
const pageTitle = computed(() =>
  siblings.value.find(item => item.path === page.value?.path)?.displayTitle || page.value?.title || '')

// SEO：標題「頁名 – 站名」、該頁的描述（受保護頁不帶描述，沿用全站預設）
const siteName = computed(() => site.site.name || t('site.name'))
const seoTitle = computed(() => contentPageTitle({ title: pageTitle.value }, siteName.value))
const seoDescription = computed(() => contentPageDescription(page.value))
useSeoMeta({
  title: seoTitle,
  ogTitle: seoTitle,
  twitterTitle: seoTitle,
  description: seoDescription,
  ogDescription: seoDescription,
  twitterDescription: seoDescription,
})

// 密碼驗證成功：直接換掉共用的頁面資料，目錄（TOC）也會跟著拿到內文
const showPasswordPrompt = computed(() => Boolean(page.value?._passwordRequired))

// 內文區：左右滑動換頁只在這裡生效
const contentArea = useTemplateRef<HTMLElement>('contentArea')

const handleAuthenticated = (content: ContentPageResponse) => {
  page.value = content
}

const isPageContent = computed(() => {
  const content = page.value
  return content?.type === 'page' || content?.type === 'markdown' || typeof content?.sortAnchor === 'string'
})
</script>

<template>
  <article :class="themeT('page-article')" :lang="articleLang">
    <section v-if="page">
      <!-- 頁名：受保護頁在解鎖前也顯示（只有頁名，沒有內文） -->
      <h1 v-if="pageTitle" :class="themeT('page-title')">{{ pageTitle }}</h1>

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


