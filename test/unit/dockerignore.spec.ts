/**
 * Docker 建置內容：機密檔（.env、.env.*）不能進映像，範本 .env.example 保留
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const rules = readFileSync(new URL('../../.dockerignore', import.meta.url), 'utf8')
  .split(/\r?\n/)
  .map(line => line.trim())
  .filter(line => line && !line.startsWith('#'))

describe('.dockerignore', () => {
  it('排除 .env 與 .env.*，並在之後把 .env.example 加回來', () => {
    expect(rules).toContain('.env')
    expect(rules).toContain('.env.*')
    expect(rules.lastIndexOf('!.env.example')).toBeGreaterThan(rules.indexOf('.env.*'))
  })
})
