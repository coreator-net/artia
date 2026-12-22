# 設定參考

Artia 所有**可公開**的網站設定都寫在 repo 根目錄的 `site.config.json`。本文件說明這份檔案的每個欄位、可分語系與版面的規則、驗證錯誤怎麼看，以及怎麼從舊的環境變數搬過來。

機密（SMTP 帳密、收件與寄件信箱）不在這份檔案裡，見[留在環境變數的](#留在環境變數的機密與執行環境)。

## 三份檔案

| 檔案 | 用途 |
|------|------|
| `site.config.schema.json` | 格式的**正本**（JSON Schema draft 2020-12）。每個欄位的型別、預設值、格式、說明都以它為準；Arthub 的「我的 Artia」頁也讀同一份 |
| `site.config.json` | 這個站實際用的設定。repo 內的版本就是預設值 |
| `site.config.example.json` | 每個欄位都填了示範值的範例 |

之後 Arthub 的「我的 Artia」頁會產生 `site.config.json`；在那之前可以手動編輯。

## 怎麼用

1. 直接編輯 `site.config.json`，或從範例開始：

   ```bash
   cp site.config.example.json site.config.json
   ```

2. 檔案開頭的 `"$schema": "./site.config.schema.json"` 讓 VS Code 等編輯器依 schema 自動補全欄位、滑過欄位顯示說明、即時標出錯誤。
3. 執行 `npm run dev` 或 `npm run build`（Docker 建置也一樣）。建置一開始會讀檔、驗證、補上預設值；驗不過建置就停下來。

設定在**建置時**編進產物，執行時不會再讀這份檔案，也不吃任何環境變數覆寫。改了設定要重新建置（開發模式下重新啟動 `npm run dev`）。

## 驗證與錯誤訊息

建置時用 `site.config.schema.json` 驗證，錯誤會一次全部列出，每條前面是欄位路徑：

```
/app/site.config.json 有 4 個問題：
  - site.name：必填，但沒有這個欄位
  - theme.name：只能是 "classic"、"dark" 其中之一
  - analytics.ga4Id：格式不對（要符合 (?:^$)|(?:^G-[A-Z0-9]{4,}$)）
  - smtpPass：不認得的欄位（拼錯了，或是機密不該放進這份檔案）
```

開頭是設定檔的完整路徑。常見的訊息（`X` 是欄位路徑）：

| 訊息 | 意思 |
|------|------|
| `X：必填，但沒有這個欄位` | `version`、`site`、`site.name`，以及版面區塊的 `kind`、`area` 必填 |
| `X：不認得的欄位（…）` | schema 沒有這個欄位：拼錯了，或把不該放的東西（例如密碼）放進來 |
| `X：型別應該是 …` | 例如數字寫成字串 `"3"` |
| `X：只能是 … 其中之一` | 列舉值以外的值 |
| `X：格式不對（要符合 …）` | 網址、路徑、Google ID 等格式不符 |
| `X：不能是空的`／`太長了，最多 N 個字` | 長度限制 |
| `X：不能小於 N`／`不能大於 N` | 數字範圍 |
| `X：最多 N 項` | 陣列太長 |
| `X：第 j 項和第 i 項重複了` | 不能重複的陣列（例如 `home.featuredBookCodes`） |
| `不是合法的 JSON：…` | JSON 語法錯誤（多了逗號、少了引號…） |
| `讀不到檔案（ENOENT）。…` | 檔案不存在 |

版面有一條 schema 表達不了的規則（同一頁同一種區塊只能一次），會在 schema 驗證通過後另外檢查：

```
/app/site.config.json 有 1 個問題：
  - layout.home[4].kind：「author」在 layout.home[1] 已經出現過，同一頁每種區塊只能放一次
```

用 Windows 記事本存檔加上的 UTF-8 BOM 會自動去掉，不會造成錯誤。

### 預設值怎麼補

- 沒寫的欄位用 schema 的 `default` 補上；整個區塊（例如 `seo`）沒寫，就是整個區塊都用預設值。
- 陣列是**整個取代**，不會跟預設值合併。例如寫了 `layout.home`，首頁就只有你列的那些區塊；寫 `"home": []` 就是首頁不放任何區塊。

## 可分語系的文字

欄位表中標「可分語系」的欄位有兩種寫法：

```json
{
  "site": {
    "slogan": "寫故事的地方。",
    "description": {
      "zh-TW": "奇幻、都市傳說與每日隨筆。",
      "en": "Fantasy, urban legends and daily notes."
    }
  }
}
```

- **字串**：各語系共用同一段文字。
- **物件**：依語系分開寫，鍵只能是 `zh-TW`、`en`，至少要有一個。

顯示時依目前語系找字：

1. 目前語系有寫（而且不是空字串）就用它；
2. 否則用 `site.locale`（預設語系）那一個；
3. 再沒有就用任一個有寫的。

字數上限只檢查字串寫法；物件寫法不檢查各語系的長度。

## 欄位

`version` 與 `site.name` 必填，其他都可以省略。

### 最上層

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `$schema` | 字串 | － | 給編輯器找格式說明用，Artia 不讀 |
| `version` | `1` | （必填） | 格式版本。只有不相容的改動才會加一 |

### site：網站基本資訊

整個 `site` 物件必填。

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `site.name` | 字串，1～60 字，不能全是空白 | （必填） | 站名：`<title>`、`og:site_name`、頁首 Logo、頁尾 |
| `site.slogan` | 可分語系，120 字內 | `""` | 頁尾站名下方的標語 |
| `site.description` | 可分語系，300 字內 | `""` | `<meta name="description">`、`og:description`、`twitter:description`；空的就不輸出 |
| `site.url` | `http://` 或 `https://` 網址，或空字串 | `""` | 正式網址。有設才輸出 canonical、`og:url`、hreflang；結尾的 `/` 會去掉 |
| `site.locale` | `zh-TW`／`en` | `zh-TW` | 預設語系 |
| `site.copyright` | 可分語系，120 字內 | `""` | 頁尾的版權文字 |

#### 語系與網址

`site.locale` 是預設語系：它的網址不帶前綴，另一個語系帶前綴。例如預設 `zh-TW` 時，首頁是 `/`，英文首頁是 `/en`；預設 `en` 時，英文首頁是 `/`，中文首頁是 `/zh-TW`。不會依瀏覽器語言自動轉址。

#### canonical、og:url 與 hreflang

`site.url` 空著時三者都不輸出（相對網址的 canonical 沒有意義），但 `<html lang>` 一定會跟著目前語系。設了之後：

- **內容頁**（`content/` 產生的頁面）：內容只有一種語言，不管從哪個語系前綴進來，canonical 與 `og:url` 一律指向預設語系的網址，不輸出 hreflang。
- **介面頁**（首頁、`/contact`）：每個語系各算一頁，canonical 與 `og:url` 指向自己，並列出各語系的 hreflang。

### theme：主題

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `theme.name` | `classic`／`dark` | `classic` | 主題，對應 `app/assets/css/theme-{name}.css` |

新增主題要同時把名字加進 schema 的 enum，見 [THEMING.md](./THEMING.md)。

### author：作者區塊

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `author.name` | 字串，60 字內 | `""` | 作者名字；沒有頭像時取第一個字當頭像 |
| `author.bio` | 可分語系，300 字內 | `""` | 作者簡介 |
| `author.avatar` | 完整網址，或 `/` 開頭的站內路徑 | `""` | 頭像。站內路徑的圖放在 `public/`（例如 `public/avatar.png` → `/avatar.png`） |

作者區塊要在 `layout` 裡放 `author` 才會出現。

### contact：聯絡表單

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `contact.enabled` | 布林 | `false` | 開放聯絡表單。`false` 時送出表單會被伺服器拒絕 |
| `contact.fromName` | 字串，60 字內 | `Contact Form` | 寄出的信的寄件者名稱 |
| `contact.subjectPrefix` | 字串，40 字內 | `[Contact]` | 寄出的信的主旨前綴，例如 `[Contact] 使用者填的主旨` |

信寄去哪、用哪個帳號寄是機密，由環境變數決定，見[留在環境變數的](#留在環境變數的機密與執行環境)。

### about：關於頁（/about）

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `about.body` | 可分語系，5000 字內 | `""` | 關於頁的內文（純文字，空一行分段）。空的就沒有關於頁，頁首、頁尾也不列「關於」 |

### terms：使用條款（/terms）

站主對讀者的條款。通用條文由 artia 依語系提供，這裡只放站主要填的事實。

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `terms.enabled` | 布林 | `false` | 提供使用條款頁；沒開就沒有這一頁，頁尾也不列連結 |
| `terms.owner` | 字串，60 字內 | `""` | 訂定條款的站主；空的用 `author.name`，再空用 `site.name` |
| `terms.effectiveDate` | `YYYY-MM-DD` | `""` | 生效日期；`enabled` 為 `true` 時必填 |
| `terms.additional` | 可分語系，3000 字內 | `""` | 站主補充的條款（純文字，空一行分段），接在通用條文後面 |

頁首、頁尾、首頁主視覺連到 `/about`、`/contact`、`/terms` 的連結，目的地沒有內容時一律不列出（`shared/utils/sitePages.ts`）。

### hero：首頁主視覺

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `hero.title` | 可分語系，80 字內 | `""` | 主視覺標題 |
| `hero.description` | 可分語系，300 字內 | `""` | 主視覺說明 |
| `hero.primary.label` | 可分語系，30 字內 | `""` | 主要按鈕的文字 |
| `hero.primary.to` | 站內路徑或完整網址 | `""` | 主要按鈕的連結 |
| `hero.secondary.label` | 可分語系，30 字內 | `""` | 次要按鈕的文字 |
| `hero.secondary.to` | 站內路徑或完整網址 | `""` | 次要按鈕的連結 |

- 按鈕要 `label` 和 `to` **都有**才顯示，任一個空的就不顯示那個按鈕。
- `to` 寫站內路徑（`/works`、`/contact`）會自動加上目前語系的前綴（英文頁面上變成 `/en/contact`）；寫完整網址（`https://…`）就直接連過去。
- `/works` 是作品清單頁（所有書，點了到第一頁）。內容路徑 `/content` 本身沒有頁面，不要當成按鈕目的地。
- 連到 `/about`、`/contact`、`/terms` 而那一頁沒有內容（關於頁沒寫內文、聯絡表單或使用條款沒開）時，按鈕不顯示。

```json
{
  "hero": {
    "title": { "zh-TW": "歡迎來到小島書房", "en": "Welcome to Islet Books" },
    "description": "每一個故事都值得被閱讀。",
    "primary": { "label": { "zh-TW": "開始閱讀", "en": "Start reading" }, "to": "/works" },
    "secondary": { "label": "GitHub", "to": "https://github.com/coreator-net/artia" }
  }
}
```

### home：首頁內容

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `home.featuredTitle` | 可分語系，60 字內 | `""` | 精選作品區塊的標題；空的用語系檔的預設字 |
| `home.featuredBookCodes` | 字串陣列，每項只能有英數字、`_`、`-`，不可重複 | `[]` | 精選哪幾本書（書的 front matter `bookCode`），照陣列順序；空的就顯示最近更新的書 |
| `home.recentLimit` | 整數 1～50 | `3` | 最新內容一頁顯示幾筆 |

### navigation：作品導覽

`layout` 裡放 `navigation` 區塊時用的參數；首頁和閱讀頁共用。

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `navigation.root` | `/` 開頭的路徑，或空字串 | `""` | 作品導覽從哪個資料夾開始（例如 `/content`）；空的是全部 |
| `navigation.title` | 可分語系，40 字內 | `""` | 作品導覽的標題；空的用語系檔的預設字 |

### layout：版面

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `layout.home` | 區塊陣列，最多 6 項 | 見下方 | 首頁的區塊 |
| `layout.read` | 區塊陣列，最多 5 項 | 見下方 | 閱讀頁的區塊 |

每個區塊：

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `kind` | 見下表 | （必填） | 區塊種類 |
| `area` | 見下表 | （必填） | 放在哪個位置 |
| `visible` | 布林 | `true` | `false` 是先收著不顯示（保留設定，之後改回 `true` 即可） |

| 頁面 | 可用的 `kind` | 可用的 `area` |
|------|---------------|---------------|
| 首頁 `layout.home` | `hero`、`recent`、`featured`、`author`、`navigation`、`history` | `top`、`left`、`center`、`right`、`bottom` |
| 閱讀頁 `layout.read` | `bookmenu`、`toc`、`history`、`author`、`navigation` | `top`、`left`、`right`、`bottom` |

規則：

- **陣列順序就是顯示順序**：同一個位置裡，排在陣列前面的先顯示（上面）。
- **同一頁同一種區塊只能出現一次**。
- 閱讀頁的中間固定是文章本身，所以沒有 `center`。
- `top`、`left`、`right`、`bottom` 沒有任何可見的區塊時，那一塊就不出現。

預設值（也就是 repo 內 `site.config.json` 的寫法）：

```json
{
  "layout": {
    "home": [
      { "kind": "navigation", "area": "left", "visible": true },
      { "kind": "hero", "area": "center", "visible": true },
      { "kind": "recent", "area": "center", "visible": true },
      { "kind": "author", "area": "right", "visible": true },
      { "kind": "featured", "area": "right", "visible": true },
      { "kind": "history", "area": "right", "visible": false }
    ],
    "read": [
      { "kind": "bookmenu", "area": "left", "visible": true },
      { "kind": "toc", "area": "right", "visible": true },
      { "kind": "history", "area": "right", "visible": true },
      { "kind": "navigation", "area": "left", "visible": false },
      { "kind": "author", "area": "right", "visible": false }
    ]
  }
}
```

各區塊的說明與常見配置見 [LAYOUT.md](./LAYOUT.md)。

### seo：分享卡片

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `seo.title` | 可分語系，70 字內 | `""` | 分享卡片的標題（`og:title`、`twitter:title`）；空的用站名 |
| `seo.ogImage` | 完整網址，或 `/` 開頭的站內路徑 | `""` | 分享卡片的圖（`og:image`、`twitter:image`）；空的就不輸出 |
| `seo.twitterCard` | 見下表 | `summary_large_image` | `twitter:card` 的種類 |

| `twitterCard` | 說明 |
|---------------|------|
| `summary` | 小型摘要卡片 |
| `summary_large_image` | 大圖摘要卡片（推薦） |
| `app` | 應用程式卡片 |
| `player` | 影片／音訊卡片 |

分享圖建議：1200 × 630 像素、JPG 或 PNG、1MB 以下。放在 `public/og-image.jpg` 就寫 `/og-image.jpg`；部分社群平台只認完整網址，設了 `site.url` 時建議寫完整網址。

### analytics：Google 服務

全部預設空字串，空的就不載入。ID 會以 JSON 字串插進 inline script，schema 也只允許下列格式，格式不符建置就失敗。

| 欄位 | 格式 | 用途 |
|------|------|------|
| `analytics.ga4Id` | `G-` 加 4 個以上大寫英數字 | Google Analytics 4 評估 ID，載入 gtag.js |
| `analytics.gtmId` | `GTM-` 加 4 個以上大寫英數字 | Google Tag Manager 容器 ID |
| `analytics.searchConsoleVerification` | 英數字、`_`、`-`，100 字內 | `<meta name="google-site-verification">` 的 content |
| `analytics.adsenseClient` | `ca-pub-` 加 10 位以上數字 | Google AdSense 發布商 ID，載入 adsbygoogle.js |

取得方式：

- **GA4**：[Google Analytics](https://analytics.google.com/) → 管理 → 資料串流 → 選擇串流 → 複製「評估 ID」。
- **GTM**：[Google Tag Manager](https://tagmanager.google.com/) → 選擇容器 → 複製容器 ID。
- **Search Console**：[Google Search Console](https://search.google.com/search-console/) → 新增資源 → HTML 標記驗證 → 複製 `content` 屬性的值（只要值，不要整個 `<meta>`）。
- **AdSense**：[Google AdSense](https://www.google.com/adsense/) → 帳戶 → 帳戶資訊 → 發布商 ID。Artia 只負責載入 AdSense 程式，不會自己放廣告版位。

## 留在環境變數的（機密與執行環境）

這個 repo 是公開的，以下設定不能進 `site.config.json`，留在部署的環境變數。範本是 `.env.example`；本機開發放 `.env`，Docker 部署見 [DEPLOYMENT.md](./DEPLOYMENT.md)。

| 變數 | 用途 |
|------|------|
| `NUXT_MAIL_SMTP_HOST` | 寄聯絡表單信件用的 SMTP 主機 |
| `NUXT_MAIL_SMTP_PORT` | SMTP 連接埠 |
| `NUXT_MAIL_SMTP_USER` | SMTP 帳號 |
| `NUXT_MAIL_SMTP_PASS` | SMTP 密碼（Gmail 請用應用程式密碼） |
| `NUXT_MAIL_TO` | 聯絡表單的收件信箱 |
| `NUXT_MAIL_FROM_EMAIL` | 寄件信箱 |
| `HOST` | 伺服器監聽位址（Docker 映像預設 `0.0.0.0`） |
| `PORT` | 伺服器埠號（預設 `3000`） |
| `NODE_ENV` | 執行環境（Docker 映像預設 `production`） |

郵件設定從環境變數讀、在執行期帶入。只有 `contact.enabled` 為 `true` 時才會寄信。

注意：

- 不要把 `.env` 提交到 Git（已在 `.gitignore`）。
- 正式環境建議用平台的密鑰管理（Docker secrets、雲端的 Secret Manager…）帶入。

## 從舊環境變數搬家

舊版的公開設定都是 `NUXT_PUBLIC_*` 環境變數；現在**一個都不再讀**，設了也沒有作用，也沒有相容層。照下表搬進 `site.config.json` 後，把舊變數從 `.env` 和部署設定裡刪掉。

| 舊環境變數 | 新欄位 | 備註 |
|------------|--------|------|
| `NUXT_PUBLIC_SITE_NAME` | `site.name` | 現在必填 |
| `NUXT_PUBLIC_SITE_SLOGAN` | `site.slogan` | |
| `NUXT_PUBLIC_SITE_DESCRIPTION` | `site.description` | |
| `NUXT_PUBLIC_SITE_TITLE` | `seo.title` | 舊版用在 `og:title`、`twitter:title` |
| `NUXT_PUBLIC_SITE_URL` | `site.url` | canonical 現在每頁各自算，見上方說明 |
| `NUXT_PUBLIC_COPYRIGHT` | `site.copyright` | |
| `NUXT_PUBLIC_DEFAULT_LOCALE` | `site.locale` | |
| `NUXT_PUBLIC_THEME` | `theme.name` | |
| `NUXT_PUBLIC_AUTHOR_NAME` | `author.name` | |
| `NUXT_PUBLIC_AUTHOR_BIO` | `author.bio` | |
| `NUXT_PUBLIC_AUTHOR_AVATAR` | `author.avatar` | |
| `NUXT_CONTACT_ENABLED` | `contact.enabled` | 值改成布林 `true`／`false` |
| `NUXT_MAIL_FROM_NAME` | `contact.fromName` | |
| `NUXT_MAIL_SUBJECT_PREFIX` | `contact.subjectPrefix` | |
| `NUXT_PUBLIC_HERO_TITLE` | `hero.title` | |
| `NUXT_PUBLIC_HERO_DESCRIPTION` | `hero.description` | |
| `NUXT_PUBLIC_HERO_CTA_PRIMARY` | `hero.primary.label` | 現在還要填 `hero.primary.to`，否則按鈕不顯示 |
| `NUXT_PUBLIC_HERO_CTA_SECONDARY` | `hero.secondary.label` | 同上，要填 `hero.secondary.to` |
| `NUXT_PUBLIC_SECTION_FEATURED` | `home.featuredTitle` | |
| `NUXT_PUBLIC_FEATURED_BOOK_CODES` | `home.featuredBookCodes` | 逗號分隔的字串改成陣列 `["a", "b"]` |
| `NUXT_PUBLIC_RECENT_LIMIT` | `home.recentLimit` | 值改成數字 |
| `NUXT_PUBLIC_LAYOUT_HOME_TOP`／`_LEFT`／`_CENTER`／`_RIGHT`／`_BOTTOM` | `layout.home` | 改成區塊陣列，見下方範例 |
| `NUXT_PUBLIC_LAYOUT_READ_TOP`／`_LEFT`／`_RIGHT`／`_BOTTOM` | `layout.read` | 同上 |
| 版面值裡的 `navigation:root=…;title=…` | `navigation.root`、`navigation.title` | 小語法已移除，參數改寫在 `navigation` |
| `NUXT_PUBLIC_OG_IMAGE` | `seo.ogImage` | |
| `NUXT_PUBLIC_TWITTER_CARD` | `seo.twitterCard` | |
| `NUXT_PUBLIC_GA_ID` | `analytics.ga4Id` | |
| `NUXT_PUBLIC_GTM_ID` | `analytics.gtmId` | |
| `NUXT_PUBLIC_GSC_VERIFICATION` | `analytics.searchConsoleVerification` | |
| `NUXT_PUBLIC_ADSENSE_ID` | `analytics.adsenseClient` | |

SMTP 與信箱（`NUXT_MAIL_SMTP_*`、`NUXT_MAIL_TO`、`NUXT_MAIL_FROM_EMAIL`）不變，照舊放環境變數。舊 `.env.example` 裡其他沒列在表上的變數從來沒有作用，直接刪掉即可。

### 版面搬家範例

舊寫法：

```bash
NUXT_PUBLIC_LAYOUT_HOME_LEFT="navigation:root=/content;title=所有作品"
NUXT_PUBLIC_LAYOUT_HOME_CENTER="hero,recent"
NUXT_PUBLIC_LAYOUT_HOME_RIGHT="author,featured"
NUXT_PUBLIC_LAYOUT_READ_LEFT="bookmenu"
NUXT_PUBLIC_LAYOUT_READ_RIGHT="toc,history"
```

新寫法（逗號分隔的順序就是陣列順序）：

```json
{
  "navigation": { "root": "/content", "title": "所有作品" },
  "layout": {
    "home": [
      { "kind": "navigation", "area": "left" },
      { "kind": "hero", "area": "center" },
      { "kind": "recent", "area": "center" },
      { "kind": "author", "area": "right" },
      { "kind": "featured", "area": "right" }
    ],
    "read": [
      { "kind": "bookmenu", "area": "left" },
      { "kind": "toc", "area": "right" },
      { "kind": "history", "area": "right" }
    ]
  }
}
```

舊寫法中留空或 `"none"` 的位置，新寫法就是不放任何 `area` 為該位置的區塊。
