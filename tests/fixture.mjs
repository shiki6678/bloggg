import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

export const nested = 'tech/web/vue/alpha'
export const title = '跨年观测记录' + '关于浏览器与长文阅读的测试'.repeat(6)
export const phrase = '雨燕掠过深蓝色钟楼'
export const english = 'fixtureParseClock'
export const entries = [
  ['life/essays/river', '河岸写生笔记', '2026-06-12'],
  [nested, title, '2026-06-12'],
  ['tech/web/vue/beta', '模板更新顺序', '2026-06-10', 'order: 0'],
  ['life/essays/window', '南窗的午后', '2025-11-22'],
  ['tech/技术笔记/gamma', '检查构建记录', '2025-08-14'],
  ['tech/技术笔记/old', '待撤下的旧稿', '2024-02-29']
]
export const paths = entries.map(([path]) => '/' + path + '.html')
const extra = `
## 时间刻度

清晨时分${phrase}，街巷里亮起了第一盏灯。

### 读取指针

\`\`\`ts
const ${english} = "${'long-line'.repeat(24)}"
\`\`\`

| 说明 | 值 |
| ---- | ---- |
| 观测 | ${'WIDTH'.repeat(50)} |

![钟楼轮廓](./images/tower.svg)

[同栏文章](./beta.md)
`

export function sandbox() {
  const dir = mkdtempSync(resolve('.acceptance-'))
  const path = file => join(dir, file)
  function write(file, text) {
    mkdirSync(dirname(path(file)), { recursive: true })
    writeFileSync(path(file), text)
  }
  // Avoid VitePress creating a symlink on Windows when running from a nested project.
  for (const source of ['node_modules/vue', '.vitepress/config.mts', '.vitepress/config', '.vitepress/theme',
    '.vitepress/shared', 'docs/public', 'docs/index.md', 'docs/[section]',
    'docs/archive/index.md', 'package.json']) {
    cpSync(source, path(source), { recursive: true })
  }
  for (const slug of ['tech', 'life']) mkdirSync(path('docs/' + slug), { recursive: true })
  function notes() {
    write('docs/life/日常/12.15.md', '午后的风吹过银杏树梢。')
    write('docs/研究/实验/观察.md', '---\ntitle: 实验日志 (1.0)\n---\n\n## 过程\n\n潮汐观测样本。')
    write('docs/life/不属于集合.md', '# 不应发布的散稿')
    write('docs/life/日常/images/test.md', '# 不应发布的资源')
  }
  function seed() {
    for (const [slug, name, date, order = ''] of entries) {
      const feature = slug === nested
      write('docs/' + slug + '.md', `---
title: ${name}
date: '${date}'
description: 独立验收摘要${slug}
${order}
${feature ? 'tags: [Vue, Vue, " ", 计时]' : ''}
---

# ${name}

这里是用于静态验收的正文。
${feature ? extra : ''}`)
    }
    write('docs/tech/web/vue/images/tower.svg',
      '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160"><path fill="#628ad9" d="M80 140V60l40-40 40 40v80Z"/></svg>')
    mkdirSync(path('docs/tech/empty'), { recursive: true })
  }
  function build(base = '/', error) {
    const result = spawnSync(process.execPath, [resolve('node_modules/vitepress/bin/vitepress.js'), 'build'], {
      cwd: dir, encoding: 'utf8', env: { ...process.env, SITE_BASE: base }, timeout: 60000
    })
    const log = result.stdout + result.stderr
    if (result.error) throw result.error
    if (error) {
      assert.notEqual(result.status, 0, '预期构建失败 ' + error)
      assert.match(log, error)
    } else {
      assert.equal(result.status, 0, log)
      assert.doesNotMatch(log, /\b(?:Error|TypeError|ReferenceError):|\[Vue warn\]/)
    }
  }
  return {
    dir, path, seed, notes, build, write,
    read: file => readFileSync(path(file), 'utf8'),
    dispose() {
      assert.equal(dirname(dir), process.cwd())
      assert.ok(dir.startsWith(resolve('.acceptance-')))
      rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
    }
  }
}
