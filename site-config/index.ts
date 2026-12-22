/**
 * 建置時讀 site.config.json：解析 JSON → 用 site.config.schema.json 驗證 → 補預設值
 *
 * 只在 nuxt.config.ts（建置時）用，不會進到 client 或 server bundle。
 * 驗證失敗丟 SiteConfigError，訊息逐條列出「哪個欄位、哪裡錯」，nuxt build 會直接停下來。
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import Ajv2020, { type ErrorObject } from 'ajv/dist/2020.js'
import type { SiteConfig } from '../shared/types/siteConfig'

/** 格式的正本：repo 根目錄的 site.config.schema.json（arthub 的設定頁也讀同一份） */
export const siteConfigSchema: Record<string, unknown> = JSON.parse(
  readFileSync(fileURLToPath(new URL('../site.config.schema.json', import.meta.url)), 'utf8'),
)

export class SiteConfigError extends Error {
  constructor(
    readonly source: string,
    readonly issues: string[],
  ) {
    super(`${source} 有 ${issues.length} 個問題：\n${issues.map(issue => `  - ${issue}`).join('\n')}`)
    this.name = 'SiteConfigError'
  }
}

const ajv = new Ajv2020({ allErrors: true, useDefaults: true, strict: true, allowUnionTypes: true })
const validate = ajv.compile<SiteConfig>(siteConfigSchema)

/** JSON Pointer（/site/name、/layout/home/0/kind）→ 好讀的路徑（site.name、layout.home[0].kind） */
export function toFieldPath(pointer: string): string {
  if (!pointer) return '（最上層）'
  return pointer
    .split('/')
    .slice(1)
    .map(segment => segment.replace(/~1/g, '/').replace(/~0/g, '~'))
    .reduce((path, segment) => (/^\d+$/.test(segment) ? `${path}[${segment}]` : path ? `${path}.${segment}` : segment), '')
}

const join = (parent: string, child: string) => (parent === '（最上層）' ? child : `${parent}.${child}`)

/** 把 ajv 的一筆錯誤翻成一句話 */
export function describeIssue(error: ErrorObject): string {
  const at = toFieldPath(error.instancePath)
  const p = error.params as Record<string, unknown>
  switch (error.keyword) {
    case 'required':
      return `${join(at, String(p.missingProperty))}：必填，但沒有這個欄位`
    case 'additionalProperties':
      return `${join(at, String(p.additionalProperty))}：不認得的欄位（拼錯了，或是機密不該放進這份檔案）`
    case 'type':
      return `${at}：型別應該是 ${[p.type].flat().join(' 或 ')}`
    case 'const':
      return `${at}：只能是 ${JSON.stringify(p.allowedValue)}`
    case 'enum':
      return `${at}：只能是 ${(p.allowedValues as unknown[]).map(v => JSON.stringify(v)).join('、')} 其中之一`
    case 'pattern':
      return `${at}：格式不對（要符合 ${String(p.pattern)}）`
    case 'minLength':
      return `${at}：不能是空的`
    case 'maxLength':
      return `${at}：太長了，最多 ${String(p.limit)} 個字`
    case 'minimum':
      return `${at}：不能小於 ${String(p.limit)}`
    case 'maximum':
      return `${at}：不能大於 ${String(p.limit)}`
    case 'maxItems':
      return `${at}：最多 ${String(p.limit)} 項`
    case 'uniqueItems':
      return `${at}：第 ${String(p.j)} 項和第 ${String(p.i)} 項重複了`
    default:
      return `${at}：${error.message ?? error.keyword}`
  }
}

/** schema 表達不了的規則：同一頁同一種區塊只能出現一次 */
function checkLayout(config: SiteConfig): string[] {
  const issues: string[] = []
  for (const page of ['home', 'read'] as const) {
    const seen = new Map<string, number>()
    config.layout[page].forEach((section, index) => {
      const first = seen.get(section.kind)
      if (first !== undefined) {
        issues.push(`layout.${page}[${index}].kind：「${section.kind}」在 layout.${page}[${first}] 已經出現過，同一頁每種區塊只能放一次`)
      } else {
        seen.set(section.kind, index)
      }
    })
  }
  return issues
}

/**
 * 解析並驗證設定檔內容；通過就回傳補好預設值的設定。
 * @param source 錯誤訊息裡用的檔名
 */
export function parseSiteConfig(text: string, source = 'site.config.json'): SiteConfig {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    throw new SiteConfigError(source, [`不是合法的 JSON：${(error as Error).message}`])
  }

  // useDefaults 會直接把預設值補進 raw
  if (!validate(raw)) {
    // 同一個欄位同一種錯可能從 $ref 與欄位本身各報一次，去掉重複
    throw new SiteConfigError(source, [...new Set((validate.errors ?? []).map(describeIssue))])
  }

  const issues = checkLayout(raw)
  if (issues.length > 0) {
    throw new SiteConfigError(source, issues)
  }
  return raw
}

/** 讀檔版；檔案不存在也算驗證失敗 */
export function loadSiteConfig(path: string): SiteConfig {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch (error) {
    throw new SiteConfigError(path, [`讀不到檔案（${(error as NodeJS.ErrnoException).code ?? (error as Error).message}）。請從 site.config.example.json 複製一份`])
  }
  // 去掉 UTF-8 BOM（Windows 記事本存檔會加）
  return parseSiteConfig(text.replace(/^\uFEFF/, ''), path)
}
