# Artia 主題系統

Artia 使用模組化的主題系統，讓用戶可以輕鬆自訂網站外觀。

## 切換主題

在 `site.config.json` 設定 `theme.name`，然後重新建置：

```json
{
  "theme": { "name": "dark" }
}
```

內建主題：

| `theme.name` | 檔案 | 說明 |
|--------------|------|------|
| `classic` | `app/assets/css/theme-classic.css` | 經典淺色主題（預設） |
| `dark` | `app/assets/css/theme-dark.css` | 深色主題 |

`site.config.schema.json` 的 `theme.name` 是列舉，只允許上面這兩個值，寫其他名字建置會失敗。新增主題時要同時改 schema，見[建立新主題](#建立新主題)。

## 檔案結構

```
app/assets/css/
├── main.css            # 入口：Tailwind、@import 各主題檔、全域 CSS 變數（:root）
├── theme-classic.css   # classic 主題的元件樣式
└── theme-dark.css      # dark 主題的元件樣式
```

所有主題檔都由 `main.css` 以 `@import` 引入、和 Tailwind 一起編譯（`nuxt.config.ts` 只引入 `main.css`），主題檔裡的 `@apply` 才能用 Tailwind 的工具類別。

## 命名規則

所有主題 class 都遵循以下命名規則：

```
artia-{component}-{element?}-theme-{themeName}
```

- `component`: 元件名稱（如 `header`, `card`, `btn`）
- `element`: 可選的子元素（如 `title`, `desc`, `avatar`）
- `themeName`: 主題名稱（預設為 `classic`）

### 範例

```css
.artia-header-theme-classic        /* Header 元件 */
.artia-header-logo-theme-classic   /* Header 中的 Logo */
.artia-card-theme-classic          /* Card 元件 */
.artia-card-title-theme-classic    /* Card 中的標題 */
.artia-btn-primary-theme-classic   /* Primary 按鈕 */
```

## 自訂主題

### 方法一：修改 CSS 變數

最簡單的方式是修改 `app/assets/css/main.css` 中的 CSS 變數：

```css
:root {
  /* Primary Colors - 修改主色調 */
  --artia-color-primary: #3b82f6;
  --artia-color-primary-hover: #2563eb;
  --artia-color-primary-light: #eff6ff;
  
  /* Text Colors - 修改文字顏色 */
  --artia-color-text: #111827;
  --artia-color-text-secondary: #6b7280;
  
  /* 其他變數... */
}
```

### 方法二：建立新主題

複製一份現有主題檔再修改，完整步驟見下方[建立新主題](#建立新主題)。

### 方法三：覆寫特定樣式

在 `app/assets/css/main.css` 最後加入覆寫樣式（它在各主題檔之後，同名 class 會蓋過去）：

```css
/* 自訂覆寫 */
.artia-header-theme-classic {
  background-color: #1a1a2e;
  border-color: #16213e;
}

.artia-header-logo-theme-classic {
  color: #e94560;
}
```

## 元件清單

### Layout 佈局

| Class | 說明 |
|-------|------|
| `artia-app-theme-classic` | 應用程式最外層容器 |
| `artia-container-theme-classic` | 內容容器 |
| `artia-layout-holygrail-theme-classic` | 三欄式聖杯佈局 |
| `artia-layout-main-theme-classic` | 主內容區域 |

### Header 頂部導覽

| Class | 說明 |
|-------|------|
| `artia-header-theme-classic` | Header 容器 |
| `artia-header-nav-theme-classic` | 導覽列 |
| `artia-header-logo-theme-classic` | Logo |
| `artia-header-menu-theme-classic` | 選單區域 |
| `artia-header-link-theme-classic` | 導覽連結 |

### Footer 底部區域

| Class | 說明 |
|-------|------|
| `artia-footer-theme-classic` | Footer 容器 |
| `artia-footer-grid-theme-classic` | Footer 網格 |
| `artia-footer-brand-theme-classic` | 品牌區域 |
| `artia-footer-copyright-theme-classic` | 版權資訊 |

### Sidebar 側邊欄

| Class | 說明 |
|-------|------|
| `artia-sidebar-author-theme-classic` | 作者側邊欄 |
| `artia-sidebar-content-theme-classic` | 內容側邊欄 |
| `artia-sidebar-author-avatar-theme-classic` | 作者頭像 |
| `artia-sidebar-content-link-theme-classic` | 內容連結 |

### Card 卡片

| Class | 說明 |
|-------|------|
| `artia-card-theme-classic` | 卡片容器 |
| `artia-card-header-theme-classic` | 卡片標頭 |
| `artia-card-title-theme-classic` | 卡片標題 |
| `artia-card-desc-theme-classic` | 卡片描述 |
| `artia-card-grid-theme-classic` | 卡片網格 |

### Button 按鈕

| Class | 說明 |
|-------|------|
| `artia-btn-theme-classic` | 基礎按鈕 |
| `artia-btn-primary-theme-classic` | 主要按鈕 |
| `artia-btn-secondary-theme-classic` | 次要按鈕 |

### Form 表單

| Class | 說明 |
|-------|------|
| `artia-input-theme-classic` | 輸入框 |
| `artia-label-theme-classic` | 標籤 |

### Typography 文字排版

| Class | 說明 |
|-------|------|
| `artia-heading-1-theme-classic` | 標題 1 |
| `artia-heading-2-theme-classic` | 標題 2 |
| `artia-heading-3-theme-classic` | 標題 3 |
| `artia-text-body-theme-classic` | 內文 |
| `artia-text-caption-theme-classic` | 說明文字 |

## CSS 變數參考

```css
:root {
  /* ===== Colors ===== */
  --artia-color-primary: #3b82f6;
  --artia-color-primary-hover: #2563eb;
  --artia-color-primary-light: #eff6ff;
  
  --artia-color-bg: #f9fafb;
  --artia-color-surface: #ffffff;
  --artia-color-border: #e5e7eb;
  --artia-color-border-light: #f3f4f6;
  
  --artia-color-text: #111827;
  --artia-color-text-secondary: #6b7280;
  --artia-color-text-muted: #9ca3af;
  
  --artia-color-success: #10b981;
  --artia-color-warning: #f59e0b;
  --artia-color-error: #ef4444;

  /* ===== Spacing ===== */
  --artia-spacing-xs: 0.25rem;
  --artia-spacing-sm: 0.5rem;
  --artia-spacing-md: 1rem;
  --artia-spacing-lg: 1.5rem;
  --artia-spacing-xl: 2rem;

  /* ===== Border Radius ===== */
  --artia-radius-sm: 0.25rem;
  --artia-radius-md: 0.5rem;
  --artia-radius-lg: 0.75rem;
  --artia-radius-xl: 1rem;

  /* ===== Shadows ===== */
  --artia-shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --artia-shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1);
  --artia-shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1);

  /* ===== Typography ===== */
  --artia-font-sans: 'Noto Sans TC', system-ui, sans-serif;
  --artia-font-serif: 'Noto Serif TC', Georgia, serif;
}
```

## 範例：深色主題

```css
/* Dark Theme Override */
:root {
  --artia-color-primary: #60a5fa;
  --artia-color-primary-hover: #3b82f6;
  --artia-color-primary-light: #1e3a5f;
  
  --artia-color-bg: #0f172a;
  --artia-color-surface: #1e293b;
  --artia-color-border: #334155;
  --artia-color-border-light: #475569;
  
  --artia-color-text: #f1f5f9;
  --artia-color-text-secondary: #cbd5e1;
  --artia-color-text-muted: #94a3b8;
}
```

## 使用 useTheme Composable

Artia 提供 `useTheme` composable 來動態生成主題 class 名稱。

### 基本用法

```vue
<script setup lang="ts">
const { t } = useTheme()
</script>

<template>
  <div :class="t('app')">
    <header :class="t('header')">
      <h1 :class="t('header', 'logo')">Logo</h1>
    </header>
  </div>
</template>
```

### API 參考

#### `t(component, element?)`

生成主題 class 名稱。

| 參數 | 類型 | 說明 |
|------|------|------|
| `component` | `string \| string[]` | 元件名稱或元件陣列 |
| `element` | `string` | 可選的子元素名稱 |

**範例：**

```typescript
const { t } = useTheme()

// 單一元件
t('header')              // => 'artia-header-theme-classic'

// 元件 + 子元素
t('header', 'logo')      // => 'artia-header-logo-theme-classic'

// 多個 class
t(['card', 'card-title']) // => 'artia-card-theme-classic artia-card-title-theme-classic'
```

#### `tc(component, extraClasses?)`

生成主題 class 並附加額外的 class。

```typescript
const { tc } = useTheme()

tc('btn-primary', 'w-full')  // => 'artia-btn-primary-theme-classic w-full'
```

#### `currentTheme`

取得當前主題名稱的 computed ref。

```typescript
const { currentTheme } = useTheme()

console.log(currentTheme.value)  // => 'classic' 或 'dark'
```

## 建立新主題

### 步驟 1：建立主題 CSS 檔案

複製 `app/assets/css/theme-classic.css` 並命名為 `app/assets/css/theme-{yourThemeName}.css`。

### 步驟 2：修改主題名稱

將檔案裡所有 `-theme-classic` 替換為 `-theme-{yourThemeName}`：

```css
/* 原本 */
.artia-header-theme-classic { ... }

/* 改為 */
.artia-header-theme-yourThemeName { ... }
```

### 步驟 3：在 main.css 引入

在 `app/assets/css/main.css` 開頭、其他主題檔旁邊加上：

```css
@import "tailwindcss";
@import "./theme-classic.css";
@import "./theme-dark.css";
@import "./theme-yourThemeName.css"; /* 新增 */
```

### 步驟 4：把名字加進 schema 與型別

`theme.name` 只接受 schema 列舉的值，所以要同時改：

- `site.config.schema.json`：`properties.theme.properties.name.enum` 加上 `"yourThemeName"`
- `shared/types/siteConfig.ts`：`SiteTheme` 型別加上 `'yourThemeName'`

schema 是 Arthub「我的 Artia」設定頁也讀的正本，改了 enum，那邊的選單也會多出這個主題。

### 步驟 5：使用新主題

在 `site.config.json` 設定後重新建置：

```json
{
  "theme": { "name": "yourThemeName" }
}
```

## 注意事項

### Tailwind CSS 與動態 class

`useTheme()` 產生的 `artia-*-theme-*` class 都是主題檔裡直接寫出來的 CSS 規則，不是 Tailwind 的工具類別，所以不會被 Tailwind 清掉，也不需要 safelist。反過來說，在元件裡用字串拼出來的 **Tailwind 工具類別**（例如 `` `text-${color}-500` ``）Tailwind 掃不到，要寫成完整的 class 名稱。

### 響應式設計

聖杯佈局（`artia-layout-holygrail-theme-*`）在不同螢幕寬度下的行為：

| 螢幕寬度 | 行為 |
|----------|------|
| < 1024px | 左欄、中間、右欄由上往下堆疊 |
| ≥ 1024px | 左、中、右三欄並排 |
