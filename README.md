# Artia

> Arthub forges Artia. Artlas connects Artia. Each creator owns an Artia.

**Artia** 是一個為創作者打造的個人作品展示平台，基於 Nuxt 4 和 Nuxt Content 3 構建。每位創作者都可以擁有自己的 Artia，用來展示和分享創作內容。

## ✨ 特色功能

- 📝 **Markdown 內容管理** - 使用 Nuxt Content 管理由 Arthub 產生的作品內容
- ⚙️ **一份設定檔** - 所有可公開的網站設定都在 `site.config.json`，建置時依 JSON Schema 驗證
- 🌐 **多語系** - 介面支援繁體中文與英文；首頁、標語、作者簡介等文字設定可以依語系分開寫
- 🎨 **主題系統** - 模組化的主題設計，輕鬆自訂外觀
- 🔒 **密碼保護** - 單篇內容可設密碼（Arthub 寫入 front matter 的 `passwordHash`）
- 📱 **響應式設計** - 支援桌面與行動裝置
- 🐳 **Docker 部署** - 多階段建置，部署到任何支援 Docker 的環境
- 🖼️ **資產管理** - 內文圖片與 Markdown 放在同一個資料夾即可
- 📊 **Google 整合** - 內建 GA4、Google Tag Manager、Search Console、AdSense

## 🏠 自己架 Artia

不會寫程式也能自己架：安裝 Node.js 後雙擊啟動檔（`start.bat`／`start.command`／`start.sh`）就能在自己的電腦上跑；要放到網路上，需要能執行 Node.js 的主機（Artia 有伺服器端程式，不是純靜態網站）。一步一步的說明：

- [自己架 Artia（繁體中文）](docs/self-hosting.zh-TW.md)
- [Hosting Artia yourself (English)](docs/self-hosting.en.md)

## 📜 授權

Artia 以 [Elastic License 2.0](LICENSE) 授權，白話來說：

- **可以**：自己架、自己改，拿來放你自己的作品。
- **不可以**：拿 Artia 開代管服務給別人用（把 Artia 的功能當成服務提供給第三方）。
- 「Artia」「Coreator」的名稱與標誌不在授權範圍內：自架的網站可以寫「Powered by Artia」，但不能讓人以為是官方網站或官方服務，詳見 [TRADEMARKS.md](TRADEMARKS.md)。

以上只是摘要，以 [LICENSE](LICENSE) 原文為準。

## 🚀 快速開始

### 環境需求

- Node.js 22.22.3+ 或 24.15+（Nuxt Content 使用 Node 內建的 `node:sqlite`）
- npm 或 pnpm
- Docker（可選，用於容器化部署）

### 本地開發

```bash
# 安裝依賴
npm install

# 網站設定：repo 內的 site.config.json 是預設值，直接改它即可
# （想從完整範例開始：cp site.config.example.json site.config.json）

# 放內容：把 Arthub 的輸出放進 content/（這個資料夾不進版控）

# 只有要測試聯絡表單時才需要：複製環境變數範本並填入 SMTP 等機密
cp .env.example .env

# 啟動開發伺服器
npm run dev

# 建置生產版本
npm run build

# 預覽生產版本
npm run preview
```

開發伺服器會在 `http://localhost:3000` 啟動。

## ⚙️ 網站設定（site.config.json）

所有**可公開**的網站設定（站名、主題、版面、首頁文字、SEO、Google 服務…）都寫在 repo 根目錄的 `site.config.json`。之後 Arthub 的「我的 Artia」頁會產生這份檔案。

- **格式的正本**是 `site.config.schema.json`（JSON Schema draft 2020-12），每個欄位的型別、預設值、格式與說明都在裡面。
- `site.config.json` 第一行的 `"$schema": "./site.config.schema.json"` 讓 VS Code 等編輯器自動補全欄位、顯示說明、標出錯誤。
- `site.config.example.json` 是每個欄位都填了示範值的範例，可以複製過來改。
- **建置時驗證**：`npm run dev`／`npm run build`（含 Docker 建置）一開始就讀這份檔案並驗證，驗不過建置直接失敗，錯誤逐條列出欄位路徑。沒寫的欄位用 schema 的預設值補上。
- **不讀環境變數**：舊版用來放公開設定的環境變數已全部不再讀取，設了也沒有作用。從舊設定搬家請看 [docs/CONFIGURATION.md](docs/CONFIGURATION.md) 的對照表。
- **不要放機密**：這個 repo 是公開的。schema 不允許多餘的欄位，把密碼之類的東西寫進來會直接驗證失敗。

驗證失敗時長這樣（開頭是設定檔的完整路徑）：

```
/app/site.config.json 有 3 個問題：
  - site.name：必填，但沒有這個欄位
  - theme.name：只能是 "classic"、"dark" 其中之一
  - analytics.ga4Id：格式不對（要符合 (?:^$)|(?:^G-[A-Z0-9]{4,}$)）
```

### 可分語系的欄位

下表標「可分語系」的欄位可以寫成：

- 一個字串：各語系共用，例如 `"slogan": "寫故事的地方。"`
- 依語系分開寫：`"slogan": { "zh-TW": "寫故事的地方。", "en": "Where stories are written." }`

物件裡缺的語系先用 `site.locale`（預設語系）那一個，再沒有就用任一個有寫的。目前語系只有 `zh-TW`、`en` 兩種。

### 欄位一覽

`version` 與 `site.name` 必填，其他都可以省略（用預設值）。

**最上層**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `$schema` | 字串 | － | 給編輯器找格式說明用，Artia 不讀 |
| `version` | `1` | （必填） | 格式版本，目前只能是 `1` |

**`site` 網站基本資訊**（整個物件必填）

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `site.name` | 字串，1～60 字 | （必填） | 站名：`<title>`、`og:site_name`、頁首 Logo、頁尾 |
| `site.slogan` | 可分語系，120 字內 | `""` | 頁尾站名下方的標語 |
| `site.description` | 可分語系，300 字內 | `""` | `<meta name="description">`、`og:description`、`twitter:description`；空的就不輸出 |
| `site.url` | `http(s)://` 網址或空字串 | `""` | 正式網址。有設才輸出 canonical、`og:url`、hreflang（見下方說明） |
| `site.locale` | `zh-TW`／`en` | `zh-TW` | 預設語系：網址不帶前綴；另一個語系帶前綴（例如 `/en/…`） |
| `site.copyright` | 可分語系，120 字內 | `""` | 頁尾的版權文字 |

**`theme` 主題**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `theme.name` | `classic`／`dark` | `classic` | 主題（`app/assets/css/theme-*.css`） |

**`author` 作者區塊**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `author.name` | 字串，60 字內 | `""` | 作者名字；沒有頭像時取第一個字當頭像 |
| `author.bio` | 可分語系，300 字內 | `""` | 作者簡介 |
| `author.avatar` | 完整網址或 `/` 開頭的站內路徑 | `""` | 頭像（例如 `/avatar.png`，放在 `public/`） |

**`contact` 聯絡表單**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `contact.enabled` | 布林 | `false` | 開放聯絡表單；信寄去哪、用哪個帳號寄由環境變數決定（見下一節） |
| `contact.fromName` | 字串，60 字內 | `Contact Form` | 寄出的信的寄件者名稱 |
| `contact.subjectPrefix` | 字串，40 字內 | `[Contact]` | 寄出的信的主旨前綴 |

**`about` 關於頁（`/about`）**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `about.body` | 可分語系，5000 字內 | `""` | 關於頁的內文（純文字，空一行分段）。空的就沒有關於頁，頁首、頁尾也不列「關於」 |

**`terms` 使用條款（`/terms`）**：站主對讀者的條款。通用條文由 artia 依語系提供，這裡只放站主要填的事實。

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `terms.enabled` | 布林 | `false` | 提供使用條款頁；沒開就沒有這一頁，頁尾也不列連結 |
| `terms.owner` | 字串，60 字內 | `""` | 訂定條款的站主；空的用 `author.name`，再空用 `site.name` |
| `terms.effectiveDate` | `YYYY-MM-DD` | `""` | 生效日期；`enabled` 為 `true` 時必填 |
| `terms.additional` | 可分語系，3000 字內 | `""` | 站主補充的條款（純文字，空一行分段），接在通用條文後面 |

**`hero` 首頁主視覺**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `hero.title` | 可分語系，80 字內 | `""` | 主視覺標題 |
| `hero.description` | 可分語系，300 字內 | `""` | 主視覺說明 |
| `hero.primary.label` | 可分語系，30 字內 | `""` | 主要按鈕的文字 |
| `hero.primary.to` | 站內路徑或完整網址 | `""` | 主要按鈕的連結 |
| `hero.secondary.label` | 可分語系，30 字內 | `""` | 次要按鈕的文字 |
| `hero.secondary.to` | 站內路徑或完整網址 | `""` | 次要按鈕的連結 |

按鈕要 `label` 和 `to` 都有才顯示。`to` 寫站內路徑（`/contact`）會自動加上目前語系的前綴；寫完整網址（`https://…`）就直接連過去。

**`home` 首頁內容**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `home.featuredTitle` | 可分語系，60 字內 | `""` | 精選作品區塊的標題；空的用語系檔的預設字 |
| `home.featuredBookCodes` | 字串陣列（不可重複） | `[]` | 精選哪幾本書（front matter 的 `bookCode`），照陣列順序；空的就顯示最近更新的書 |
| `home.recentLimit` | 整數 1～50 | `3` | 最新內容一頁顯示幾筆 |

**`navigation` 作品導覽**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `navigation.root` | `/` 開頭的路徑或空字串 | `""` | 作品導覽從哪個資料夾開始（例如 `/content`）；空的是全部 |
| `navigation.title` | 可分語系，40 字內 | `""` | 作品導覽的標題；空的用語系檔的預設字 |

**`layout` 版面**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `layout.home` | 區塊陣列，最多 6 項 | 見 `site.config.json` | 首頁的區塊 |
| `layout.read` | 區塊陣列，最多 5 項 | 見 `site.config.json` | 閱讀頁的區塊 |

每個區塊是 `{ "kind": 區塊種類, "area": 位置, "visible": true }`：陣列順序就是顯示順序，`visible: false` 是先收著不顯示，同一頁同一種區塊只能出現一次。

- 首頁的 `kind`：`hero`、`recent`、`featured`、`author`、`navigation`、`history`；`area`：`top`、`left`、`center`、`right`、`bottom`
- 閱讀頁的 `kind`：`bookmenu`、`toc`、`history`、`author`、`navigation`；`area`：`top`、`left`、`right`、`bottom`（中間固定是文章本身，沒有 `center`）

詳細說明與範例見 [docs/LAYOUT.md](docs/LAYOUT.md)。

**`seo` 分享卡片**

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `seo.title` | 可分語系，70 字內 | `""` | 分享卡片的標題（`og:title`、`twitter:title`）；空的用站名 |
| `seo.ogImage` | 完整網址或站內路徑 | `""` | 分享卡片的圖（`og:image`、`twitter:image`）；空的就不輸出 |
| `seo.twitterCard` | `summary_large_image`／`summary`／`app`／`player` | `summary_large_image` | `twitter:card` 的種類 |

**`analytics` Google 服務**（空的就不載入）

| 欄位 | 型別 | 預設 | 用途 |
|------|------|------|------|
| `analytics.ga4Id` | `G-` 開頭 | `""` | Google Analytics 4 評估 ID |
| `analytics.gtmId` | `GTM-` 開頭 | `""` | Google Tag Manager 容器 ID |
| `analytics.searchConsoleVerification` | 英數字、`_`、`-`，100 字內 | `""` | `<meta name="google-site-verification">` 的 content |
| `analytics.adsenseClient` | `ca-pub-` 加數字 | `""` | Google AdSense 發布商 ID（只載入 AdSense 程式） |

### canonical 與多語系網址

`site.url` 空著時不輸出 canonical、`og:url`、hreflang（相對網址的 canonical 沒有意義）。設了之後：

- **內容頁**（`content/` 產生的頁面）：內容只有一種語言，canonical 與 `og:url` 一律指向預設語系的網址，不輸出 hreflang。
- **介面頁**（首頁、`/contact`）：每個語系各算一頁，canonical 指向自己，並列出各語系的 hreflang。

## 🔐 留在環境變數的（機密與執行環境）

以下不能進公開 repo，或屬於執行環境，所以留在環境變數，部署時帶入（Docker 用 `.env` 搭配 `env_file`，見 [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)）。範本在 [.env.example](.env.example)。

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

## 🐳 Docker 部署

建置前要先準備好兩樣東西，它們都會在 `docker build` 時被複製進映像並編進建置產物：

1. **`site.config.json`**：在建置脈絡（repo 根目錄）裡，建置時驗證，驗不過建置失敗。
2. **`content/`**：Arthub 的輸出。這個資料夾被 `.gitignore` 排除，乾淨的 clone 裡沒有，要先放好再建置。

機密放 `.env`（從 `.env.example` 複製），**不會進 Docker 建置脈絡**，只在容器執行時帶入。改了 `site.config.json` 或 `content/` 要重新建置映像；改了 `.env` 只要重新啟動容器。

### 方式一：使用 Docker Compose（推薦）

`production` 服務用 `env_file` 讀 `.env`。

```bash
# 生產環境部署
npm run docker:up
# 或
docker-compose up -d production

# 改了 site.config.json 或 content/ 之後重新建置
docker-compose up -d --build production

# 停止服務
npm run docker:down
# 或
docker-compose down

# 開發環境（含熱重載）
npm run docker:dev
# 或
docker-compose up dev
```

### 方式二：使用 Dockerfile

```bash
# 建置映像
npm run docker:build
# 或
docker build -t artia .

# 執行容器（機密從 .env 帶入）
docker run -p 3000:3000 --env-file .env artia
```

### 方式三：自訂部署

```bash
# 建置並標記版本
docker build -t artia:v1.0.0 .

# 推送到 Registry
docker tag artia:v1.0.0 your-registry.com/artia:v1.0.0
docker push your-registry.com/artia:v1.0.0

# 在伺服器上執行
docker pull your-registry.com/artia:v1.0.0
docker run -d -p 80:3000 --env-file .env --name artia your-registry.com/artia:v1.0.0
```

## 🎨 主題自訂

Artia 使用模組化的主題系統，所有樣式都收攏在 CSS 檔案中，方便自訂。

### 切換主題

在 `site.config.json` 設定 `theme.name`，然後重新建置：

```json
{
  "theme": { "name": "dark" }
}
```

目前內建主題：
- `classic` - 經典淺色主題（預設）
- `dark` - 深色主題

schema 只允許這兩個值。新增主題除了寫 CSS，也要把名字加進 `site.config.schema.json` 的 `theme.name` enum，步驟見 [docs/THEMING.md](docs/THEMING.md)。

### 主題結構

- **CSS 變數**：定義顏色、間距、圓角等基礎設定
- **組件類別**：使用 `artia-{component}-theme-{name}` 命名規則

### 快速自訂：修改 CSS 變數

編輯 `app/assets/css/main.css` 中的 `:root` 變數：

```css
:root {
  /* 主色調 */
  --artia-color-primary: #3b82f6;
  --artia-color-primary-hover: #2563eb;
  --artia-color-primary-light: #eff6ff;
  
  /* 背景色 */
  --artia-color-bg: #f9fafb;
  --artia-color-surface: #ffffff;
  
  /* 文字色 */
  --artia-color-text: #111827;
  --artia-color-text-secondary: #6b7280;
  
  /* 邊框 */
  --artia-color-border: #e5e7eb;
  
  /* 圓角 */
  --artia-radius-md: 0.5rem;
  --artia-radius-lg: 0.75rem;
}
```

### 深色主題範例

```css
:root {
  --artia-color-primary: #60a5fa;
  --artia-color-primary-hover: #3b82f6;
  --artia-color-primary-light: #1e3a5f;
  
  --artia-color-bg: #0f172a;
  --artia-color-surface: #1e293b;
  --artia-color-border: #334155;
  
  --artia-color-text: #f1f5f9;
  --artia-color-text-secondary: #cbd5e1;
}
```

### 進階自訂：覆寫組件樣式

所有組件都使用以下命名規則：

```
artia-{component}-{element?}-theme-classic
```

在 `app/assets/css/main.css` 最後加入覆寫：

```css
/* 自訂 Header 樣式 */
.artia-header-theme-classic {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
}

.artia-header-logo-theme-classic {
  color: white;
}

/* 自訂卡片樣式 */
.artia-card-theme-classic {
  border-radius: 1rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}
```

### 組件類別對照表

| 組件 | 類別名稱 |
|------|----------|
| 應用容器 | `artia-app-theme-classic` |
| Header | `artia-header-theme-classic` |
| Footer | `artia-footer-theme-classic` |
| 側邊欄 | `artia-sidebar-*-theme-classic` |
| 卡片 | `artia-card-theme-classic` |
| 按鈕 | `artia-btn-*-theme-classic` |
| 輸入框 | `artia-input-theme-classic` |
| 標題 | `artia-heading-*-theme-classic` |

詳細的主題文件請參考 [docs/THEMING.md](docs/THEMING.md)。

## 🧪 測試

### 單元與元件測試（Vitest）

```bash
npm test             # unit 與 nuxt 兩組（跑完就結束；監看模式用 npm run test:watch）
npm run test:unit    # 純函式（node 環境）
npm run test:nuxt    # 元件、composable（Nuxt 環境）
```

### 瀏覽器端對端測試（Playwright）

跟 `npm test` 裡的 HTTP 整合測試（`test/e2e`，埠 3101）分工：那邊直接打 HTTP 驗證 API、狀態碼、轉址與資料外流；
這邊（`test/browser`）用瀏覽器看畫面上的行為：閱讀、目錄、語系切換、密碼解鎖、聯絡表單、手機版、無障礙（axe）。

以 [`@nuxt/test-utils/playwright`](https://nuxt.com/docs/getting-started/testing#testing-with-playwright-test-runner) 起正式 build 的站，用 Chromium 實際操作頁面。

```bash
# 第一次：安裝 Chromium（裝在使用者目錄，不會進 repo）
npm run test:e2e:install

# 建置測試站並跑全部 e2e
npm run test:e2e

# 只跑某一個檔案、或某個名稱
npx playwright test test/browser/reading.spec.ts
npx playwright test -g "語系切換"

# 沒改 app、只改測試時，沿用上一次的 build
E2E_SKIP_BUILD=1 npm run test:e2e     # PowerShell：$env:E2E_SKIP_BUILD='1'; npm run test:e2e

# 失敗時看 trace
npx playwright show-trace test-results/<測試資料夾>/trace.zip
```

- **測試站**：`test/fixtures/browser-site` 以 Nuxt layer 延伸本專案，網站設定換成 `test/fixtures/browser-site/site.config.e2e.json`（不動根目錄的 `site.config.json`），內容換成 `test/fixtures/browser-site/content` 的測試資料（不讀 `content/` 的正式內容）。
- **郵件**：globalSetup 用 `test/e2e/fakeSmtp.ts` 在 127.0.0.1 起一個假 SMTP（埠由系統指定），站台照正式流程用 nodemailer 寄過去，不會真的寄信；收件人等測試用地址都是 `example.invalid`。
- **埠**：固定 `3102`，同一時間只起一個伺服器（`workers: 1`）；跑之前請確認 3102 沒被占用。
- **變體**：建置期的設定差異（例如聯絡表單關閉）寫在 `test/fixtures/browser-site/nuxt.config.ts` 的 `VARIANTS`，每個變體各建置一份到 `test/fixtures/browser-site/.output/<變體>`。
- **project**：`site`（大部分測試，用 `default` 變體）、`contact-disabled`（`contact.enabled: false` 的變體）。
- **`test.fixme`**：照「正確的行為」寫、但目前 app 還沒做到的測試；註解寫明是哪個 bug。修好後拿掉 `fixme` 就會守住。
- **CI**：`npm ci && npx playwright install --with-deps chromium && npm run test:e2e && npm run test:e2e:export`（CI 會設 `CI=1`：失敗重試一次、輸出 HTML 報告到 `playwright-report/`）。

### 產出專案的端對端測試（Playwright）

驗證 Arthub「我的 Artia」產出的專案包真的跑得起來、而且照作者的設定排版（`test/export`）：

```bash
npm run test:e2e:export
E2E_KEEP_INSTALL=1 npm run test:e2e:export   # 沿用上一次在產出專案裡裝好的 node_modules
```

- **產出專案**：照 Arthub 的規則，把 git 追蹤的檔案扣掉 `export-ignore.json` 列的，複製到作業系統暫存目錄的 `artia-export-e2e/artia-site`（可用 `ARTIA_EXPORT_E2E_DIR` 換），作品內容（`test/fixtures/export-site/content`）放進 `content/`。
- **起站**：換上測試用的 `site.config.json`（`test/export/support/siteConfigs.ts`），跑作者的啟動檔：Windows 是 `start.bat`，其他是 `start.sh`。第一次會 `npm ci`（要幾分鐘），之後每換一份設定重新建置一次。用跑測試的那個 Node，所以版本要符合 `package.json` 的 `engines.node`。
- **測什麼**：首頁與閱讀頁各區塊在設定的位置（top／left／center／right／bottom，以畫面上的位置判斷）、`visible: false` 的不出現、精選書照 `featuredBookCodes` 的順序、站名與標語；三份排版不同的設定各驗一次。設定檔有錯時啟動檔在建置停下、逐條列出錯的欄位、網站不會起來。
- **埠**：固定 `3391`。

## 📦 打包給作者（export-ignore.json）

Arthub 的「產專案」會把這個 repo 打包給作者自架。根目錄的 `export-ignore.json` 列出打包時要排除的路徑：一個 JSON 字串陣列，每項是相對於 repo 根目錄的 glob（`/` 分隔，`**` 表示底下所有層），符合任何一項的檔案就不放進包裡。

排除的是只給開發用的東西（`.github/`、`.vscode/`、`test/`（含 e2e 的 fixtures）、`playwright.config.ts`、`vitest.config.ts`、測試報告）與建置、安裝產物（`node_modules/`、`.nuxt/`、`.output/` 等）。執行時需要的檔案（`app/`、`server/`、`scripts/`、啟動檔、`package-lock.json`、`Dockerfile`、`LICENSE`…）都不能列進來，`test/unit/exportIgnore.spec.ts` 會逐一比對 repo 裡的檔案守住這一點。新增只給開發用的檔案或資料夾時，記得一起加進來。

打包時要保留檔案的執行權限：`start.sh`、`start.command` 在 git 裡是可執行（100755），壓縮檔裡也要是，macOS 才能雙擊 `start.command`。

## 📁 專案結構

```
artia/
├── app/                          # Nuxt 4 應用程式目錄
│   ├── assets/css/               # main.css（Tailwind v4 @theme）與各主題樣式
│   ├── components/
│   │   ├── layout/               # 佈局元件（Header、Sidebar、PageContent…）
│   │   └── content/              # Markdown 內可用的元件
│   ├── composables/              # useTheme、useArtiaLayout、useContentPage、useContentNavigation…
│   ├── layouts/                  # default、home、read（聖杯架構）
│   ├── pages/                    # index、works（作品清單）、about、contact、terms、[...slug]（內容頁）
│   └── utils/                    # 內容查詢、導覽樹、排序、路徑換算（純函式）
├── server/
│   ├── api/                      # 內容 API（密碼保護）、聯絡表單
│   └── utils/                    # 受保護內容、聯絡表單的判斷邏輯
├── shared/
│   ├── types/                    # 前後端共用型別（siteConfig.ts 是 site.config.json 的型別）
│   └── utils/                    # 前後端共用的純函式（可分語系文字的解析）
├── site-config/                  # 建置時讀 site.config.json：驗證、錯誤訊息、全站 <head>
├── modules/artia-content/        # 建置期處理 Arthub Markdown（front matter 轉換、換行、內文資產、受保護內容）
├── i18n/                         # i18n.config.ts 與 locales/
├── content/                      # Markdown 內容（由 Arthub 產生，不進版控）
├── content.config.ts             # Nuxt Content 3 集合定義
├── test/
│   ├── unit/                     # 純函式單元測試（node 環境）
│   ├── nuxt/                     # 元件與 composable 測試（Nuxt 環境）
│   ├── e2e/                      # 整合測試：建置 fixtures/site 後起站，從 HTTP 驗證（埠 3101）
│   ├── browser/                  # 瀏覽器 e2e（Playwright）：建置 fixtures/browser-site 後起站，看畫面（埠 3102）
│   ├── export/                   # 產出專案 e2e（Playwright）：照 export-ignore.json 產專案、跑啟動檔，看排版（埠 3391）
│   └── fixtures/
│       ├── site/                 # 整合測試站（繼承本專案，內容換成測試專用）
│       ├── browser-site/         # 瀏覽器 e2e 的測試站（同上，另有聯絡表單關閉的變體）
│       └── export-site/          # 產出專案 e2e 的作品內容（三本書，放進產出專案的 content/）
├── docs/                         # 設定、佈局、主題、部署文件
├── site.config.json              # 網站設定（可公開的部分）
├── site.config.schema.json       # 網站設定的格式正本（JSON Schema）
├── site.config.example.json      # 每個欄位都有示範值的範例
├── .env.example                  # 環境變數範本（只有機密與執行環境）
├── Dockerfile                    # Docker 建置檔
├── docker-compose.yml            # Docker Compose 設定
└── nuxt.config.ts                # Nuxt 設定
```

## 📝 內容管理

內容由 Arthub 產生。`content/` 被 `.gitignore` 排除，**建置（含 Docker 建置）前要先把 Arthub 的輸出放進 `content/`**，內容會在建置時編進產物，改了內容要重新建置。

### Markdown 檔案

```markdown
---
title: 我的作品
description: 這是一篇作品介紹
---

# 我的作品

這裡是內容...
```

Arthub 寫出的 front matter 還有 `_path`、`_dir`、`_draft`、`_id` 等系統欄位，以及 `type`、`bookCode`、`sortAnchor` 等自訂欄位，欄位定義見 `content.config.ts`。首頁的精選作品用的就是 `bookCode`。

### 密碼保護內容

密碼由 Arthub 設定，寫進 front matter 的 `passwordHash`（密碼的雜湊，**不是明文密碼**）；`passwordHint` 是給讀者看的提示。沒有全站共用的內容密碼。

```markdown
---
title: 私密內容
passwordHash: "AQAAAAIAAYagAAAAE...（Arthub 產生的雜湊）"
passwordHint: "提示文字"
---

這是受保護的內容...
```

`passwordHash` 空的或沒有這個欄位就不受保護。

- 雜湊格式是 ASP.NET Core Identity v3（加鹽的 PBKDF2，base64）：Arthub 在作者設定密碼時就用 Identity 的
  `PasswordHasher` 雜湊存起來，產生 front matter 時原樣寫出，artia 照同一個格式驗證。
  接受 HMAC-SHA256／SHA512、10,000～2,000,000 次、16～64 bytes 的鹽、32～64 bytes 的子金鑰；
  密碼以 UTF-8 編碼、不做 Unicode 正規化（跟 .NET 端一致）。
  格式說明、實作與測試向量（含 .NET 產生的黃金向量）見 `server/utils/contentPassword.ts`、`test/unit/contentPassword.spec.ts`。
- 舊的「沒加鹽的 SHA-256 十六進位」、Identity v2、HMAC-SHA1 都不接受：那種頁面會維持上鎖，建置時會警告。
- 寫成明文的 `password:` 欄位會讓建置失敗（避免頁面被當成公開、密碼進到公開的資料庫）。
- 受保護頁的內文、摘要、只有它用到的圖片都不會出現在任何公開的地方（包括 Nuxt Content 的資料庫），
  讀者在頁面輸入密碼後，由 `POST /api/content/<路徑>` 驗證並取回；同一個來源對同一頁每 10 分鐘最多嘗試 10 次。

### 目錄結構

```
content/
├── index.md              # 首頁內容
├── about.md              # 關於頁面
└── 作品集/               # 作品資料夾
    ├── _folder.作品集.md # 資料夾設定
    ├── 作品一/
    │   ├── _intro.作品一.md
    │   └── 1. 第一章_0.md
    └── 作品二/
        └── ...
```

## 📖 文件

- [自己架 Artia](docs/self-hosting.zh-TW.md)／[Hosting Artia yourself](docs/self-hosting.en.md) - 給不寫程式的作者：本機啟動、上線、更新
- [設定參考](docs/CONFIGURATION.md) - `site.config.json` 的詳細說明、錯誤訊息、舊環境變數對照表
- [佈局系統](docs/LAYOUT.md) - 頁面區域與區塊擺放
- [主題自訂指南](docs/THEMING.md) - 主題系統與自訂樣式說明
- [部署指南](docs/DEPLOYMENT.md) - Docker 與其他部署方式
- [版面元件開發指南](app/components/layout/README.md) - 新增版面區塊的步驟
- [網站設定範例](site.config.example.json) - 每個欄位都有示範值
- [環境變數範本](.env.example) - 機密與執行環境
