# 部署指南

本文件說明如何將 Artia 部署到各種環境。

## 部署前要準備的東西

| 東西 | 放哪裡 | 什麼時候用到 | 改了之後 |
|------|--------|--------------|----------|
| `site.config.json` | repo 根目錄（建置脈絡裡） | 建置時驗證並編進產物 | 重新建置 |
| `content/` | repo 根目錄。被 `.gitignore` 排除，要先把 Arthub 的輸出放進來 | 建置時編進產物 | 重新建置 |
| `.env`（機密） | repo 根目錄，從 `.env.example` 複製。不進版控，也不進 Docker 建置脈絡 | 執行時 | 重新啟動 |

- `site.config.json` 驗證失敗會讓建置直接停下來，錯誤訊息逐條列出欄位路徑，見 [CONFIGURATION.md](./CONFIGURATION.md#驗證與錯誤訊息)。
- `content/` 是空的也能建置，但網站上就沒有內容。
- `.env` 只放機密與執行環境：`NUXT_MAIL_SMTP_HOST`、`NUXT_MAIL_SMTP_PORT`、`NUXT_MAIL_SMTP_USER`、`NUXT_MAIL_SMTP_PASS`、`NUXT_MAIL_TO`、`NUXT_MAIL_FROM_EMAIL`，以及需要時的 `HOST`、`PORT`、`NODE_ENV`。郵件設定從環境變數讀、在執行期帶入。可公開的網站設定一律寫在 `site.config.json`，放環境變數沒有作用。

## Docker 部署（推薦）

### 前置需求

- Docker 20.10+
- Docker Compose v2.0+（選用）

### 快速部署

1. **準備網站設定**

   編輯 `site.config.json`（或從 `site.config.example.json` 複製）。

2. **放進內容**

   把 Arthub 的輸出放進 `content/`。

3. **準備機密**

   ```bash
   cp .env.example .env
   ```

   填入 SMTP 帳密與收件、寄件信箱（不開放聯絡表單可以留空）。

4. **使用 Docker Compose 建置並啟動**

   ```bash
   docker-compose up -d --build production
   ```

   `production` 服務用 `env_file` 讀 `.env`。網站將在 `http://localhost:3000` 啟動。

改了 `site.config.json` 或 `content/` 之後，再跑一次第 4 步重新建置；只改 `.env` 的話 `docker-compose up -d production` 重新建立容器即可。

### 手動 Docker 建置

如果不使用 Docker Compose，可以手動建置和執行：

```bash
# 建置映像（site.config.json 與 content/ 在這一步編進去）
docker build -t artia:latest .

# 執行容器（機密在這一步帶入）
docker run -d \
  --name artia \
  -p 3000:3000 \
  --env-file .env \
  artia:latest
```

### 機密的注入方式

#### 方法 1：使用 .env 檔案

```bash
docker run --env-file .env artia:latest
```

#### 方法 2：直接指定環境變數

```bash
docker run -d \
  -e NUXT_MAIL_SMTP_HOST="smtp.gmail.com" \
  -e NUXT_MAIL_SMTP_PORT="587" \
  -e NUXT_MAIL_SMTP_USER="sender@example.com" \
  -e NUXT_MAIL_SMTP_PASS="app-password" \
  -e NUXT_MAIL_TO="me@example.com" \
  -e NUXT_MAIL_FROM_EMAIL="sender@example.com" \
  artia:latest
```

#### 方法 3：在 docker-compose.yml 中設定

```yaml
services:
  production:
    env_file:
      - .env
```

不要把機密直接寫進 `docker-compose.yml` 的 `environment`：這個檔案在公開 repo 裡。

## 靜態託管 (SSG)

如果不需要 SSR，可以將 Artia 建置為靜態網站。注意：密碼保護內容與聯絡表單都需要伺服器端 API，靜態託管時無法使用。

1. **修改 nuxt.config.ts**

   ```typescript
   export default defineNuxtConfig({
     ssr: false,
     // 或使用 SSG
     nitro: {
       preset: 'static'
     }
   })
   ```

2. **建置靜態檔案**

   ```bash
   npm run generate
   ```

3. **部署 .output/public 資料夾**

   將 `.output/public` 資料夾部署到任何靜態檔案託管服務：
   - GitHub Pages
   - Netlify
   - Vercel
   - Cloudflare Pages

## Vercel 部署

1. 在 [Vercel](https://vercel.com) 建立新專案
2. 連結 Git 儲存庫
3. 在 Settings > Environment Variables 設定機密（SMTP 與信箱）
4. 部署

建置在平台上進行，所以 `site.config.json` 與 `content/` 都要在建置時拿得到（例如由 CI 先把 Arthub 的輸出放進 `content/` 再觸發建置）。

**vercel.json 範例（選用）：**

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".output/public"
}
```

## Netlify 部署

1. 在 [Netlify](https://netlify.com) 建立新網站
2. 連結 Git 儲存庫
3. 設定建置命令：`npm run build`
4. 設定發布目錄：`.output/public`
5. 在 Site settings > Environment 設定機密（SMTP 與信箱）

同 Vercel，`site.config.json` 與 `content/` 要在建置時拿得到。

## 雲端平台部署

### AWS / GCP / Azure

使用 Docker 映像部署到：

- AWS ECS / Fargate
- Google Cloud Run
- Azure Container Apps

範例（Google Cloud Run）：

```bash
# 建置並推送映像（site.config.json 與 content/ 要在上傳的目錄裡）
gcloud builds submit --tag gcr.io/PROJECT_ID/artia

# 部署
gcloud run deploy artia \
  --image gcr.io/PROJECT_ID/artia \
  --platform managed \
  --allow-unauthenticated \
  --set-env-vars NUXT_MAIL_TO="me@example.com"
```

## 效能最佳化

### 1. 啟用壓縮

在 Nginx 或其他反向代理中啟用 gzip 壓縮：

```nginx
gzip on;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
gzip_min_length 1000;
```

### 2. 設定快取標頭

```nginx
location /_nuxt/ {
  expires 1y;
  add_header Cache-Control "public, immutable";
}
```

### 3. 使用 CDN

將靜態資源放在 CDN 上以提高載入速度：

- Cloudflare
- AWS CloudFront
- Fastly

## 健康檢查

Docker 容器包含健康檢查端點：

```bash
curl http://localhost:3000/
```

Docker Compose 會自動進行健康檢查，確保容器正常運行。

## 故障排除

### 建置失敗：site.config.json 有 N 個問題

照錯誤訊息逐條修正，每條前面是欄位路徑（例如 `site.name：必填，但沒有這個欄位`）。訊息的意思見 [CONFIGURATION.md](./CONFIGURATION.md#驗證與錯誤訊息)。Docker 建置時，確認 `site.config.json` 在建置脈絡裡、沒有被 `.dockerignore` 排除。

### 網站沒有內容

`content/` 不進版控，建置前要先把 Arthub 的輸出放進去。內容是建置時編進去的，放好之後要重新建置。

### 容器無法啟動

1. 檢查日誌：
   ```bash
   docker logs artia
   ```

2. 確認 `.env` 的機密是否正確帶入

3. 確認 port 3000 沒有被其他程式佔用

### 改了設定沒有生效

`site.config.json` 是建置時編進去的，執行時不會再讀。改了要重新建置映像（`docker-compose up -d --build production`）。舊版用來放公開設定的環境變數已不再讀取，設了也沒有作用（搬家對照表見 [CONFIGURATION.md](./CONFIGURATION.md#從舊環境變數搬家)）。

### 樣式沒有正確套用

1. 確認 `site.config.json` 的 `theme.name` 是 `classic` 或 `dark`（或已加進 schema 的自訂主題）
2. 確認主題 CSS 檔案存在，並已在 `app/assets/css/main.css` 以 `@import` 引入

### 聯絡表單寄不出去

1. 確認 `site.config.json` 的 `contact.enabled` 是 `true`
2. 確認 `.env` 的 SMTP 主機、連接埠、帳密與收件、寄件信箱都正確帶入容器
3. Gmail 要用應用程式密碼，不是帳號密碼

### Google Analytics 沒有追蹤

1. 確認 `site.config.json` 的 `analytics.ga4Id` 有填（格式 `G-XXXXXXXXXX`，格式不對建置就會失敗）
2. 在瀏覽器開發者工具中檢查是否有載入 gtag.js
3. 確認沒有被廣告阻擋器攔截
