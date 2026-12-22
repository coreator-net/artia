// https://nuxt.com/docs/api/configuration/nuxt-config
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { loadSiteConfig } from './site-config'
import { buildSiteHead } from './site-config/head'

// 網站的公開設定只有這一份來源：repo 根目錄的 site.config.json。
// 驗證不過就在這裡丟錯，建置直接停下來（訊息會列出哪個欄位、哪裡錯）。
// 機密（SMTP 帳密、收件／寄件信箱）不在這份檔案裡，照舊從部署的環境變數讀。
const siteConfig = loadSiteConfig(fileURLToPath(new URL('./site.config.json', import.meta.url)))

export default defineNuxtConfig({
  compatibilityDate: '2026-12-22',

  // nuxt-content-assets 必須排在 @nuxt/content 之前（官方 README 要求）
  // modules/artia-content 明確排在最前面：它在 content:file:afterParse 先把 Markdown 編碼過的
  // 相對圖片網址解碼，nuxt-content-assets 才比對得到中文檔名的圖片（hook 依模組註冊順序執行）
  modules: [
    // 以本檔位置解析（不用 ~~）：被當成 layer 繼承時（例如整合測試站）~~ 指的是繼承方的根目錄
    fileURLToPath(new URL('./modules/artia-content', import.meta.url)),
    'nuxt-content-assets',
    '@nuxt/content',
    '@nuxtjs/i18n',
    ['nuxt-mail', {
      message: {
        to: process.env.NUXT_MAIL_TO || '',
      },
      smtp: {
        host: process.env.NUXT_MAIL_SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.NUXT_MAIL_SMTP_PORT || '587', 10),
        auth: {
          user: process.env.NUXT_MAIL_SMTP_USER || '',
          pass: process.env.NUXT_MAIL_SMTP_PASS || '',
        },
      },
    }],
  ],

  // 主題系統：main.css 匯入 Tailwind 與各主題檔
  // 以本檔位置解析，理由同上（~ 在 layer 裡指的是繼承方的 app/）
  css: [fileURLToPath(new URL('./app/assets/css/main.css', import.meta.url))],

  // Tailwind CSS v4 官方 Vite 整合
  vite: {
    plugins: [tailwindcss()],
  },

  devtools: { enabled: true },

  typescript: {
    // 本地模組（modules/*/）與建置時讀設定的 site-config/ 不在 Nuxt 預設的 node tsconfig 範圍內，補進來一起型別檢查
    // （test/unit/ 會用到伺服器端與集合型別，另有 test/unit/tsconfig.json）
    nodeTsConfig: {
      include: ['../modules/**/*', '../site-config/**/*', '../shared/types/appConfig.d.ts'],
    },
    // shared/ 的內容 API 型別建立在 content.config.ts 產生的集合型別上
    sharedTsConfig: {
      include: ['./content/types.d.ts'],
    },
  },

  // Nuxt Content v3 設定（集合定義在 content.config.ts）
  content: {
    build: {
      markdown: {
        highlight: {
          theme: {
            default: 'github-light',
            dark: 'github-dark',
          },
        },
      },
    },
    // 使用 Node.js 內建的 node:sqlite（Node 22.5+），不需要額外安裝原生模組 better-sqlite3
    experimental: {
      sqliteConnector: 'native',
    },
  },

  // i18n 多語系設定
  i18n: {
    locales: [
      { code: 'zh-TW', language: 'zh-TW', name: '繁體中文', file: 'zh-TW.json' },
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
    ],
    defaultLocale: siteConfig.site.locale,
    // canonical、hreflang、og:url 的網址前綴（app/app.vue）；site.url 沒設定就不輸出這些
    baseUrl: siteConfig.site.url.replace(/\/+$/, ''),
    // 預設語系不帶前綴（網址與升級前相同），其他語系加前綴（/en/…），每個語系都有可索引的網址
    strategy: 'prefix_except_default',
    detectBrowserLanguage: false,
  },

  // 全站共用的 <head>：由 site.config.json 組出來（site-config/head.ts）；跟著語系或頁面變的在 app/app.vue
  app: {
    head: buildSiteHead(siteConfig),
  },

  // 可公開的網站設定：建置時從 site.config.json 讀進來，元件用 useSiteConfig() 讀。
  // 放 appConfig 而不是 runtimeConfig.public：appConfig 不吃環境變數覆寫，site.config.json 才是唯一的來源。
  appConfig: {
    site: siteConfig,
  },

  // 只放機密：伺服器端才讀得到，執行時由同名環境變數 NUXT_MAIL_FROM_EMAIL 帶入（不在建置時寫死）
  runtimeConfig: {
    mailFromEmail: '',
  },
})
