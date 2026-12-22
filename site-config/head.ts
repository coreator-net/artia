/**
 * 由 site.config.json 組出全站共用、不分語系也不分頁面的 <head>（nuxt.config.ts 的 app.head）
 *
 * 會跟著語系或頁面變的（description、og:title、canonical、og:url、hreflang）不在這裡，
 * 在 app/app.vue 執行時依目前語系與路由算。
 *
 * 純函式，方便單元測試。GA／GTM 的 ID 用 JSON.stringify 插進 inline script，
 * schema 也只允許 G-XXXX、GTM-XXXX、ca-pub-數字，兩道保險。
 */
import type { SiteConfig } from '../shared/types/siteConfig'

type Meta = { charset: 'utf-8' } | { name: string; content: string } | { property: string; content: string }
type Link = { rel: 'icon'; type: string; href: string }
type Script = { src: string; async: true; crossorigin?: 'anonymous' } | { innerHTML: string }

export interface SiteHead {
  title: string
  meta: Meta[]
  link: Link[]
  script: Script[]
}

export function buildSiteHead(config: SiteConfig): SiteHead {
  const { site, seo, analytics } = config

  const meta: Meta[] = [
    { charset: 'utf-8' as const },
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    ...(analytics.searchConsoleVerification
      ? [{ name: 'google-site-verification', content: analytics.searchConsoleVerification }]
      : []),
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: site.name },
    ...(seo.ogImage ? [{ property: 'og:image', content: seo.ogImage }] : []),
    { name: 'twitter:card', content: seo.twitterCard },
    ...(seo.ogImage ? [{ name: 'twitter:image', content: seo.ogImage }] : []),
  ]

  const link: Link[] = [
    { rel: 'icon' as const, type: 'image/x-icon', href: '/favicon.ico' },
  ]

  const script: Script[] = [
    ...(analytics.ga4Id
      ? [
          { src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analytics.ga4Id)}`, async: true as const },
          { innerHTML: `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', ${JSON.stringify(analytics.ga4Id)});` },
        ]
      : []),
    ...(analytics.gtmId
      ? [
          { innerHTML: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start': new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0], j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src= 'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f); })(window,document,'script','dataLayer',${JSON.stringify(analytics.gtmId)});` },
        ]
      : []),
    ...(analytics.adsenseClient
      ? [
          { src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(analytics.adsenseClient)}`, async: true as const, crossorigin: 'anonymous' as const },
        ]
      : []),
  ]

  return { title: site.name, meta, link, script }
}
