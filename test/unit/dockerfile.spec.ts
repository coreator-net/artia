/**
 * Dockerfile 執行面的約定：非 root 執行、健康檢查打輕量端點、安裝相依時不跑 postinstall
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(__dirname, '..', '..')
const dockerfile = readFileSync(join(root, 'Dockerfile'), 'utf8')
const compose = readFileSync(join(root, 'docker-compose.yml'), 'utf8')

/** 依 FROM 切出各階段（去掉註解行） */
const stages = dockerfile
  .split('\n')
  .filter(line => !line.trimStart().startsWith('#'))
  .join('\n')
  .split(/^FROM /m)
  .slice(1)
const stage = (name: string) => stages.find(s => s.split('\n')[0]!.includes(`AS ${name}`)) ?? ''

describe('Dockerfile', () => {
  it('builder：npm ci 不跑安裝腳本，原始碼複製進來後才建置', () => {
    const builder = stage('builder')
    expect(builder).toMatch(/RUN npm ci --ignore-scripts/)
    expect(builder.indexOf('npm ci')).toBeLessThan(builder.indexOf('COPY . .'))
    expect(builder.indexOf('COPY . .')).toBeLessThan(builder.indexOf('npm run build'))
  })

  it('production：以 node 使用者執行，USER 在 CMD 之前', () => {
    const production = stage('production')
    expect(production).toMatch(/^USER node$/m)
    expect(production.indexOf('USER node')).toBeLessThan(production.indexOf('CMD'))
  })

  it('production：node 只能在 .output/server 新增檔案（Nuxt Content 的 sqlite），不能刪改程式檔', () => {
    const production = stage('production')
    expect(production).toMatch(/chmod 1775 \/app\/\.output\/server/)
    expect(production).not.toMatch(/chown -R|--chown=node/)
  })

  it('健康檢查打 /api/health，不打首頁', () => {
    const healthcheck = stage('production').match(/HEALTHCHECK[\s\S]*?CMD (.*)/)?.[1] ?? ''
    expect(healthcheck).toContain('/api/health')
    expect(compose).toContain('/api/health')
    expect(compose).not.toMatch(/localhost:3000\/"/)
  })
})
