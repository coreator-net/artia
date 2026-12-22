# 佈局系統

Artia 的首頁與閱讀頁各分成幾個位置，每個位置要擺哪些區塊，由 `site.config.json` 的 `layout.home`、`layout.read` 決定。欄位的完整定義見 [CONFIGURATION.md](./CONFIGURATION.md#layout版面)。

## 概念

頁面分為五個位置：

```
┌─────────────────────────────────────┐
│              top                    │
├──────────┬────────────┬─────────────┤
│          │            │             │
│   left   │   center   │   right     │
│          │            │             │
├──────────┴────────────┴─────────────┤
│             bottom                  │
└─────────────────────────────────────┘
```

- `top`、`bottom` 是全寬，在三欄的上方與下方。
- 閱讀頁的 `center` 固定是文章本身，不能放區塊。
- 同一個位置可以放多個區塊，由上往下排。

## 設定方式

`layout.home`、`layout.read` 各是一個區塊陣列，每個區塊是：

```json
{ "kind": "toc", "area": "right", "visible": true }
```

- `kind`：區塊種類（見下表）
- `area`：位置
- `visible`：可省略，預設 `true`；`false` 是先收著不顯示，設定保留著，之後改回來就好

規則：

- **陣列順序就是顯示順序**：同一個位置裡，排在陣列前面的顯示在上面。
- **同一頁同一種區塊只能出現一次**，重複了建置會失敗。
- 首頁最多 6 項、閱讀頁最多 5 項（剛好是各自區塊種類的數量）。
- 窄螢幕時，`navigation`、`bookmenu`、`toc`、`history`、`author` 不論放在哪個位置都會收起來，改成內容上方的一顆按鈕，按了展開（照上、左、中、右、下的位置排）；`hero`、`recent`、`featured` 照常顯示。
- 寫了 `layout.home` 就整個取代預設值，不會合併；`"home": []` 代表首頁不放任何區塊。沒寫 `layout` 就用預設值（見 [CONFIGURATION.md](./CONFIGURATION.md#layout版面)）。

## 可用區塊

| `kind` | 說明 | 首頁 | 閱讀頁 |
|--------|------|:----:|:------:|
| `hero` | 首頁主視覺（`hero` 設定） | ✓ | |
| `recent` | 最新內容清單，可分頁載入，內建搜尋框（筆數見 `home.recentLimit`） | ✓ | |
| `featured` | 精選作品（`home.featuredTitle`、`home.featuredBookCodes`） | ✓ | |
| `author` | 作者介紹（`author` 設定） | ✓ | ✓ |
| `navigation` | 作品導覽樹（`navigation.root`、`navigation.title`） | ✓ | ✓ |
| `history` | 目前頁面的修改紀錄（front matter 的 `historyRecords`） | ✓ | ✓ |
| `bookmenu` | 目前這本書的章節目錄 | | ✓ |
| `toc` | 目前文章的標題目錄 | | ✓ |

| 頁面 | 可用的 `area` |
|------|---------------|
| 首頁 | `top`、`left`、`center`、`right`、`bottom` |
| 閱讀頁 | `top`、`left`、`right`、`bottom` |

### 作品導覽的參數

`navigation` 區塊的參數寫在 `site.config.json` 的 `navigation`，首頁與閱讀頁共用：

```json
{
  "navigation": {
    "root": "/content",
    "title": { "zh-TW": "所有作品", "en": "All works" }
  }
}
```

- `root`：從哪個資料夾開始，空的是全部。
- `title`：標題（可分語系），空的用語系檔的預設字。

## 常見配置範例

以下只列 `layout` 的部分。

### 預設：左導覽、右作者與目錄

```json
{
  "layout": {
    "home": [
      { "kind": "navigation", "area": "left" },
      { "kind": "hero", "area": "center" },
      { "kind": "recent", "area": "center" },
      { "kind": "author", "area": "right" },
      { "kind": "featured", "area": "right" },
      { "kind": "history", "area": "right", "visible": false }
    ],
    "read": [
      { "kind": "bookmenu", "area": "left" },
      { "kind": "toc", "area": "right" },
      { "kind": "history", "area": "right" },
      { "kind": "navigation", "area": "left", "visible": false },
      { "kind": "author", "area": "right", "visible": false }
    ]
  }
}
```

### 經典部落格：左側作者介紹，右側目錄

```json
{
  "layout": {
    "home": [
      { "kind": "author", "area": "left" },
      { "kind": "recent", "area": "center" },
      { "kind": "navigation", "area": "right" }
    ],
    "read": [
      { "kind": "author", "area": "left" },
      { "kind": "toc", "area": "right" }
    ]
  }
}
```

### 文件網站：左側導覽，右側目錄

```json
{
  "layout": {
    "home": [
      { "kind": "navigation", "area": "left" },
      { "kind": "hero", "area": "center" }
    ],
    "read": [
      { "kind": "navigation", "area": "left" },
      { "kind": "toc", "area": "right" }
    ]
  }
}
```

### 極簡：沒有側邊欄

```json
{
  "layout": {
    "home": [
      { "kind": "hero", "area": "top" },
      { "kind": "recent", "area": "center" }
    ],
    "read": []
  }
}
```

### 作品集：主視覺放上方全寬，作者介紹放下方

```json
{
  "layout": {
    "home": [
      { "kind": "hero", "area": "top" },
      { "kind": "featured", "area": "center" },
      { "kind": "recent", "area": "center" },
      { "kind": "author", "area": "bottom" }
    ],
    "read": [
      { "kind": "bookmenu", "area": "left" },
      { "kind": "toc", "area": "right" },
      { "kind": "author", "area": "bottom" }
    ]
  }
}
```

## 使用 useArtiaLayout Composable

版面元件透過 `useArtiaLayout` 讀設定：

```vue
<script setup lang="ts">
const {
  getSlotSections,   // 某頁某位置要顯示的區塊（照設定順序，含參數）
  isSlotEnabled,     // 某頁某位置有沒有要顯示的區塊
  hasLeftSidebar,    // 某頁有沒有左側欄
  hasRightSidebar,   // 某頁有沒有右側欄
} = useArtiaLayout()

// 首頁左側有區塊才渲染
if (isSlotEnabled('home', 'left')) {
  // ...
}

// [{ type: 'navigation', props: { root: '/content', title: '所有作品' } }, …]
const sections = getSlotSections('home', 'left')
</script>
```

實際把區塊畫出來的是 `app/components/layout/LayoutSlot.vue`。

## 建立自訂區塊

新增區塊種類要改 schema、型別與元件，步驟見 [app/components/layout/README.md](../app/components/layout/README.md)。

## 響應式設計

三欄在不同螢幕寬度的行為（`artia-layout-holygrail-theme-*`）：

| 螢幕寬度 | 行為 |
|----------|------|
| < 1024px | 左欄、中間、右欄由上往下堆疊 |
| ≥ 1024px | 左、中、右三欄並排 |

可以在主題 CSS 中覆寫這個行為。
