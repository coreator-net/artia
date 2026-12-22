/**
 * useArtiaLayout - 首頁（home）與閱讀頁（read）各位置要擺哪些區塊
 *
 * 來源是 site.config.json 的 layout.home／layout.read：陣列順序就是顯示順序，
 * 依 area 分到 top／left／center／right／bottom，visible: false 的先收著不顯示。
 * 作品導覽（navigation）的參數來自 navigation.root／navigation.title（標題換成目前語系的字）。
 *
 * @example
 * ```vue
 * <script setup>
 * const { getSlotSections, isSlotEnabled } = useArtiaLayout()
 * </script>
 * ```
 */
import type { LayoutArea, LayoutPage, SectionKind } from '#shared/types/siteConfig'

/** 區塊要傳給元件的參數（目前只有作品導覽用得到） */
export interface SectionProps {
  root?: string
  title?: string
}

/** 某個位置上的一個區塊 */
export interface SlotSection {
  type: SectionKind
  props: SectionProps
}

export function useArtiaLayout() {
  const config = useSiteConfig()
  const text = useSiteText()

  /** 某頁某位置上要顯示的區塊，照設定的順序 */
  function getSlotSections(page: LayoutPage, area: LayoutArea): SlotSection[] {
    return config.layout[page]
      .filter(section => section.visible && section.area === area)
      .map(section => ({
        type: section.kind,
        props: section.kind === 'navigation'
          ? { root: config.navigation.root, title: text(config.navigation.title) }
          : {},
      }))
  }

  /** 某頁某位置有沒有要顯示的區塊 */
  function isSlotEnabled(page: LayoutPage, area: LayoutArea): boolean {
    return getSlotSections(page, area).length > 0
  }

  /** 左側邊欄是否啟用（用於版面調整） */
  function hasLeftSidebar(page: LayoutPage): boolean {
    return isSlotEnabled(page, 'left')
  }

  /** 右側邊欄是否啟用（用於版面調整） */
  function hasRightSidebar(page: LayoutPage): boolean {
    return isSlotEnabled(page, 'right')
  }

  return {
    getSlotSections,
    isSlotEnabled,
    hasLeftSidebar,
    hasRightSidebar,
  }
}
