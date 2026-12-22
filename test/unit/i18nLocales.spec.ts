/**
 * 語系檔：兩個語系的 key 必須一模一樣，程式碼裡用到的 key 兩邊都要有
 *
 * 少一個 key 時 vue-i18n 會退回預設語系或直接顯示 key 字串，畫面上看得到但測不出來，所以在這裡擋。
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const localeDir = join(root, 'i18n', 'locales')

type Messages = { [key: string]: string | Messages }

function loadLocale(file: string): Messages {
  return JSON.parse(readFileSync(join(localeDir, file), 'utf8')) as Messages
}

/** 攤平成 a.b.c 形式的 key 清單 */
function flattenKeys(messages: Messages, prefix = ''): string[] {
  return Object.entries(messages).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return typeof value === 'string' ? [path] : flattenKeys(value, path)
  })
}

function lookup(messages: Messages, key: string): unknown {
  return key.split('.').reduce<unknown>((node, part) => (node as Messages | undefined)?.[part], messages)
}

/** app/ 底下的 .vue 與 .ts */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter(f => /\.(vue|ts)$/.test(f))
    .map(f => join(dir, f))
}

const localeFiles = readdirSync(localeDir).filter(f => f.endsWith('.json'))
const locales = Object.fromEntries(localeFiles.map(f => [f.replace(/\.json$/, ''), loadLocale(f)]))

describe('語系檔', () => {
  it('至少有 zh-TW 與 en', () => {
    expect(Object.keys(locales)).toEqual(expect.arrayContaining(['zh-TW', 'en']))
  })

  it('每個語系的 key 完全一致', () => {
    const [base, ...others] = Object.entries(locales)
    const baseKeys = flattenKeys(base![1]).sort()
    for (const [code, messages] of others) {
      expect(flattenKeys(messages).sort(), `${code} 與 ${base![0]} 的 key 不一致`).toEqual(baseKeys)
    }
  })

  it('沒有空字串的翻譯', () => {
    for (const [code, messages] of Object.entries(locales)) {
      const empty = flattenKeys(messages).filter(key => lookup(messages, key) === '')
      expect(empty, `${code} 有空翻譯`).toEqual([])
    }
  })

  it('程式碼裡用到的每個 key 在每個語系都存在', () => {
    const appDir = join(root, 'app')
    // t('a.b')、t("a.b")、$t('a.b')；動態 key（樣板字串）不在此列
    const pattern = /\$?\bt\(\s*['"]([\w.-]+)['"]/g
    const missing: string[] = []
    for (const file of sourceFiles(appDir)) {
      const source = readFileSync(file, 'utf8')
      for (const [, key] of source.matchAll(pattern)) {
        // themeT('header') 之類的主題 class 不是 i18n key：不含句點的略過
        if (!key!.includes('.')) continue
        for (const [code, messages] of Object.entries(locales)) {
          if (typeof lookup(messages, key!) !== 'string') {
            missing.push(`${relative(root, file)}: ${key} (${code})`)
          }
        }
      }
    }
    expect(missing).toEqual([])
  })
})
