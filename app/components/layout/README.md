# Layout 元件開發指南

本文件說明版面元件的結構，以及怎麼新增一種可以放進 `site.config.json` 版面的區塊。版面的設定方式見 [docs/LAYOUT.md](../../../docs/LAYOUT.md)。

## 版面結構

首頁（`app/layouts/home.vue`）與閱讀頁（`app/layouts/read.vue`）都是同一種聖杯結構：

```
┌─────────────────────────────────┐
│             HEADER              │
├─────────────────────────────────┤
│              TOP                │ ← 全寬
├────────┬────────────┬───────────┤
│  LEFT  │   CENTER   │   RIGHT   │
├────────┴────────────┴───────────┤
│             BOTTOM              │ ← 全寬
├─────────────────────────────────┤
│             FOOTER              │
└─────────────────────────────────┘
```

- TOP／BOTTOM 是全寬，在三欄的上方與下方。
- 閱讀頁的 CENTER 固定是文章本身（`page-content/`），不能放區塊。
- 每個位置放哪些區塊、什麼順序，由 `site.config.json` 的 `layout.home`／`layout.read` 決定；`useArtiaLayout()` 讀設定，`LayoutSlot.vue` 把區塊畫出來。

## 元件架構

```
app/components/layout/
├── README.md                 # 本文件
├── LayoutSlot.vue            # 依設定渲染某頁某位置的區塊（kind → 元件）
├── TheHeader.vue             # 頁首
├── TheFooter.vue             # 頁尾
├── HeroSection.vue           # hero：首頁主視覺
├── RecentContent.vue         # recent：最新內容（含搜尋）
├── FeaturedBooks.vue         # featured：精選作品
├── SidebarAuthor.vue         # author：作者介紹
├── SidebarNav.vue            # navigation：作品導覽樹
├── SidebarNavItem.vue        #   └ 導覽樹的一個節點
├── SidebarBookMenu.vue       # bookmenu：目前這本書的章節目錄
├── SidebarBookMenuItem.vue   #   └ 章節目錄的一個節點
├── TableOfContents.vue       # toc：文章的標題目錄
├── HistoryTimeline.vue       # history：修改紀錄
└── page-content/             # 閱讀頁中間的文章本身（含密碼輸入、上下篇導覽）
```

Nuxt 會自動以資料夾名稱加前綴，所以 `SidebarAuthor.vue` 在模板裡是 `<LayoutSidebarAuthor />`。

## 新增區塊的流程

區塊種類（`kind`）是 schema 的列舉，所以新增一種區塊要改 schema、型別、`LayoutSlot.vue` 三處，加上元件本身與樣式。以下以「標籤雲」（`tags`，只放首頁）為例。

### 步驟 1：建立 Vue 元件

```vue
<!-- app/components/layout/TagCloud.vue -->
<script setup lang="ts">
/**
 * LayoutTagCloud - 標籤雲
 * 用於 layout 系統的可配置區塊
 */
const { t: themeT } = useTheme()
const { t } = useI18n()

const { data: tags } = await useAsyncData('tag-cloud', async () => {
  // queryPublishedContent()（app/utils/contentQuery.ts）是 queryCollection('content')
  // 再排除草稿與片段，清單類查詢一律從它開始
  const pages = await queryPublishedContent().select('hashTags').all()
  return [...new Set(pages.flatMap(page => page.hashTags ?? []))]
})
</script>

<template>
  <aside v-if="tags && tags.length > 0" :class="themeT('sidebar-tags')">
    <h3 :class="themeT('sidebar-tags-title')">{{ t('tags.title') }}</h3>
    <ul :class="themeT('sidebar-tags-list')">
      <li v-for="tag in tags" :key="tag">{{ tag }}</li>
    </ul>
  </aside>
</template>
```

介面上的固定文字放語系檔（`i18n/locales/zh-TW.json`、`en.json`），不要寫死在元件裡。

### 步驟 2：把 kind 加進 schema

編輯 `site.config.schema.json`：

- 只放首頁：`properties.layout.properties.home.items.properties.kind.enum` 加上 `"tags"`
- 也要能放閱讀頁：`properties.layout.properties.read.items.properties.kind.enum` 也加上
- 對應的 `maxItems` 加一（目前剛好等於該頁的區塊種類數，同一種區塊只能出現一次）

schema 是正本，Arthub 的「我的 Artia」設定頁也讀它，加了之後那邊就能選到新區塊。

### 步驟 3：把 kind 加進型別

編輯 `shared/types/siteConfig.ts`：

```typescript
export type HomeSectionKind = 'hero' | 'recent' | 'featured' | 'author' | 'navigation' | 'history' | 'tags'
```

（要放閱讀頁就加進 `ReadSectionKind`。）

### 步驟 4：在 LayoutSlot 對應到元件

編輯 `app/components/layout/LayoutSlot.vue`，在 `v-for` 裡加一個分支：

```vue
<LayoutTagCloud v-else-if="config.type === 'tags'" />
```

### 步驟 5：區塊需要設定時

區塊需要自己的設定（例如標題、筆數），在 `site.config.schema.json` 加一個區段（附 `default` 與 `description`），`shared/types/siteConfig.ts` 的 `SiteConfig` 也加上同樣的欄位，元件裡用 `useSiteConfig()` 讀：

```vue
<script setup lang="ts">
const { tags } = useSiteConfig()
const text = useSiteText()       // 可分語系的欄位用它換成目前語系的字
const title = computed(() => text(tags.title))
</script>
```

設定只從 `site.config.json` 來，不要用 `useRuntimeConfig()` 或環境變數放公開設定。

### 步驟 6：加入主題樣式

每個主題都要加：`app/assets/css/theme-classic.css` 與 `app/assets/css/theme-dark.css`（以及其他自訂主題）。

```css
/* --------------------------------------------------------------------------
   Sidebar Tags - 標籤雲
   -------------------------------------------------------------------------- */
.artia-sidebar-tags-theme-classic {
  @apply flex flex-col gap-2;
}

.artia-sidebar-tags-title-theme-classic {
  @apply text-sm font-semibold mb-4;
  color: var(--artia-color-text);
}

.artia-sidebar-tags-list-theme-classic {
  @apply flex flex-wrap gap-2 text-sm;
  color: var(--artia-color-text-secondary);
}
```

這些 class 是主題檔裡直接寫的 CSS 規則，不需要額外的 safelist。

### 步驟 7：補測試

- `test/unit/siteConfig.spec.ts`：schema 與型別的欄位要一致，新的 kind 能通過驗證、放錯頁面會被擋下。
- `test/nuxt/layout.spec.ts`：`LayoutSlot` 會把新的 kind 渲染成對應元件。

### 步驟 8：使用新區塊

在 `site.config.json` 放進版面：

```json
{
  "layout": {
    "home": [
      { "kind": "hero", "area": "center" },
      { "kind": "tags", "area": "right" }
    ]
  }
}
```

## 元件開發規範

### 命名規則

| 項目 | 規則 | 範例 |
|------|------|------|
| 檔案名稱 | PascalCase | `TagCloud.vue` |
| 模板中的元件名稱 | Layout + 檔名 | `<LayoutTagCloud />` |
| 區塊種類（`site.config.json` 的 `kind`） | 小寫 | `tags` |
| CSS 類別 | artia-{name}-theme-{theme} | `artia-sidebar-tags-theme-classic` |

### 使用 useTheme

所有樣式都應透過 `useTheme` 的 `t()` 函數生成，主題才換得過去：

```vue
<script setup>
const { t: themeT } = useTheme()
</script>

<template>
  <!-- ✅ 正確 -->
  <div :class="themeT('sidebar-tags')">

  <!-- ❌ 錯誤：不要硬編碼類別名稱 -->
  <div class="artia-sidebar-tags-theme-classic">
</template>
```

（`useTheme` 的 `t` 建議改名成 `themeT`，避免跟 i18n 的 `t` 衝突。）

### 存取設定

網站設定用 `useSiteConfig()` 讀（來源是建置時驗證過、補好預設值的 `site.config.json`）；可分語系的欄位用 `useSiteText()` 換成目前語系的字：

```vue
<script setup>
const site = useSiteConfig()
const text = useSiteText()

const siteName = site.site.name          // 一般欄位直接讀
const slogan = text(site.site.slogan)    // 可分語系的欄位
</script>
```

伺服器端用 `useAppConfig(event).site` 讀同一份設定。機密（SMTP、信箱）不在這裡，只有伺服器端從環境變數讀得到。

### 資料取得

使用 `useAsyncData` 取得內容：

```vue
<script setup>
// queryPublishedContent()（app/utils/contentQuery.ts）是 queryCollection('content')
// 再排除草稿與片段，清單類查詢一律從它開始
const { data: posts } = await useAsyncData('posts', () => {
  return queryPublishedContent()
    .select('path', 'title', 'description')
    .limit(5)
    .all()
})
</script>
```

## 疑難排解

### 建置失敗：layout.home[N].kind：只能是 … 其中之一

新的 kind 還沒加進 `site.config.schema.json` 的 enum（步驟 2），或放到了不允許它的頁面。

### 元件沒有顯示

1. 確認 `LayoutSlot.vue` 有對應的 `v-else-if` 分支（步驟 4）
2. 確認 `site.config.json` 裡該區塊沒有 `"visible": false`
3. 確認元件檔案在 `app/components/layout/`，模板裡的名字是 Layout + 檔名

### 樣式沒有套用

1. 確認使用 `themeT()` 生成類別名稱
2. 確認目前主題（`theme.name`）的主題檔裡有這些 class
3. 重新啟動開發伺服器（`npm run dev`）

### TypeScript 錯誤

確認 `shared/types/siteConfig.ts` 的 `HomeSectionKind`／`ReadSectionKind` 已加入新的 kind（步驟 3）。
