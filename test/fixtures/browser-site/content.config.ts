/**
 * e2e 測試用的內容設定：沿用本體的 collection 定義（schema 相同），
 * 但 @nuxt/content 會把 collection 的根目錄設成「宣告它的 layer」，
 * 在這裡重新匯出，內容就從本目錄的 content/ 讀。
 */
export { default } from '../../../content.config'
