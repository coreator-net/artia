/**
 * 介面文字一律走 i18n：元件、頁面、版面、composable 裡不准有寫死的中文或英文句子
 *
 * 掃描規則（先去掉註解再看）：
 * - 任何中日韓文字都算寫死（註解除外）
 * - 樣板的文字節點裡有兩個以上的英文單字
 * - 靜態的 placeholder / title / alt / aria-label 屬性有英文字
 * - 程式碼裡像句子的英文字串（大寫開頭、至少兩個單字），例如 'Invalid password'
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const scannedDirs = ['app/components', 'app/pages', 'app/layouts', 'app/composables', 'app/app.vue']

function filesUnder(path: string): string[] {
  const abs = join(root, path)
  if (/\.(vue|ts)$/.test(path)) return [abs]
  return readdirSync(abs, { recursive: true, encoding: 'utf8' })
    .filter(f => /\.(vue|ts)$/.test(f))
    .map(f => join(abs, f))
}

/** 去掉 HTML 註解、區塊註解、行註解（// 前面要是行首或空白，避免吃掉網址） */
function stripComments(source: string): string {
  return source
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1')
}

const CJK = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff01-\uff60]/

function findHardcodedText(source: string): string[] {
  const code = stripComments(source)
  const hits: string[] = []

  for (const line of code.split('\n')) {
    if (CJK.test(line)) hits.push(line.trim())
  }

  const template = code.match(/<template>([\s\S]*)<\/template>/)?.[1] ?? ''
  // 文字節點：去掉 {{ }} 之後還剩兩個以上英文單字
  for (const [, text] of template.matchAll(/>([^<>]+)</g)) {
    const plain = text!.replace(/\{\{[\s\S]*?\}\}/g, ' ')
    if (/[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(plain)) hits.push(plain.trim())
  }
  // 沒有綁定（沒有 : 前綴）的文字屬性
  for (const [attr] of template.matchAll(/(?<![:\w-])(?:placeholder|title|alt|aria-label)="[^"]*[A-Za-z][^"]*"/g)) {
    hits.push(attr)
  }

  // 程式碼裡的英文句子字串
  for (const [literal] of code.matchAll(/(['"`])[A-Z][a-z]+(?: [a-z]+)+[.!?]?\1/g)) {
    hits.push(literal)
  }
  return hits
}

describe('findHardcodedText（掃描器本身）', () => {
  it('抓得到樣板裡的中文、英文句子、靜態屬性與程式碼裡的英文句子', () => {
    expect(findHardcodedText('<template><h3>目錄</h3></template>')).toHaveLength(1)
    expect(findHardcodedText('<template><p>No content available</p></template>')).toEqual(['No content available'])
    expect(findHardcodedText('<template><input placeholder="Search" /></template>')).toEqual(['placeholder="Search"'])
    expect(findHardcodedText("const m = 'Invalid password'")).toEqual(["'Invalid password'"])
  })

  it('註解、i18n 呼叫、綁定屬性、符號都不算', () => {
    const ok = `<script setup lang="ts">
// 中文註解
/* 區塊註解 */
const url = 'https://example.com'
</script>
<template>
  <!-- 樣板註解 -->
  <p :placeholder="t('search.placeholder')">{{ t('page.prev') }} ← … − +</p>
</template>`
    expect(findHardcodedText(ok)).toEqual([])
  })
})

describe('介面元件沒有寫死的文字', () => {
  const files = scannedDirs.flatMap(filesUnder)

  it('有掃到檔案', () => {
    expect(files.length).toBeGreaterThan(10)
  })

  it.each(files.map(f => [relative(root, f), f]))('%s', (_name, file) => {
    expect(findHardcodedText(readFileSync(file, 'utf8'))).toEqual([])
  })
})
