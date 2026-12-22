/**
 * 開跑前產出專案一次（artia 的檔案＋作品內容）；各變體的 worker 只換 site.config.json 再跑啟動檔
 */
import { PROJECT_DIR, exportProject } from './exportProject'

export default function globalSetup() {
  exportProject()
  console.log(`產出的專案：${PROJECT_DIR}`)
}
