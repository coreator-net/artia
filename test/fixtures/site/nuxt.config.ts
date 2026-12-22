// 整合測試用的站：繼承 artia 本體，只換掉內容（content/ 底下是測試專用的內容）
// 聯絡表單在 site.config.json 是關的，這裡打開，寄信設定由各測試情境的環境變數決定
export default defineNuxtConfig({
  extends: ['../../..'],
  appConfig: {
    site: {
      contact: {
        enabled: true,
        fromName: 'Artia Test',
        subjectPrefix: '[Artia Test]',
      },
    },
  },
})
