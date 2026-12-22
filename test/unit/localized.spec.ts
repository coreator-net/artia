/**
 * 可分語系的文字：目前語系 → 預設語系 → 第一個有寫的
 */
import { describe, expect, it } from 'vitest'
import { resolveLocalized } from '../../shared/utils/localized'

describe('resolveLocalized', () => {
  it('字串：各語系共用', () => {
    expect(resolveLocalized('Artia', 'en', 'zh-TW')).toBe('Artia')
    expect(resolveLocalized('', 'en', 'zh-TW')).toBe('')
  })

  it('有目前語系就用目前語系', () => {
    expect(resolveLocalized({ 'zh-TW': '歡迎', en: 'Welcome' }, 'en', 'zh-TW')).toBe('Welcome')
    expect(resolveLocalized({ 'zh-TW': '歡迎', en: 'Welcome' }, 'zh-TW', 'zh-TW')).toBe('歡迎')
  })

  it('目前語系沒寫（或寫空字串）就用預設語系', () => {
    expect(resolveLocalized({ 'zh-TW': '歡迎' }, 'en', 'zh-TW')).toBe('歡迎')
    expect(resolveLocalized({ 'zh-TW': '歡迎', en: '' }, 'en', 'zh-TW')).toBe('歡迎')
  })

  it('預設語系也沒寫就用任一個有寫的；都沒有回空字串', () => {
    expect(resolveLocalized({ en: 'Welcome' }, 'zh-TW', 'zh-TW')).toBe('Welcome')
    expect(resolveLocalized({}, 'zh-TW', 'zh-TW')).toBe('')
  })
})
