import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import type { DefaultTheme } from 'vitepress'
import { compare, timeline, validatePost } from '../shared/posts.ts'
import { isPostSource, isSection, publicPath, resourceDirs, site } from './site.ts'

const root = fileURLToPath(new URL('../../', import.meta.url))
type Item = { name: string, nav: DefaultTheme.SidebarItem, date: string, url: string, order?: number }

function parseMarkdown(file: string, path: string) {
  const src = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  if (/^---[ \t]*\S/.test(src)) throw new Error(`docs/${path} · 仅支持 YAML Frontmatter`)
  try {
    return matter(src, { language: 'yaml' })
  } catch (error) {
    throw new Error(`docs/${path} · YAML 解析失败 ${error}`)
  }
}

function readOrder(base: string): Record<string, string[]> {
  const file = join(base, 'order.json')
  if (!existsSync(file)) return {}
  let data
  try {
    data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  } catch (error) {
    throw new Error(`order.json · 无法解析 ${error}`)
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('order.json 需要目录映射')
  for (const [key, names] of Object.entries(data)) {
    if (!Array.isArray(names) || names.some(n => typeof n !== 'string')) {
      throw new Error(`order.json · ${key} 应为名称数组，收到 ${JSON.stringify(names)}`)
    }
  }
  return data
}

function orderRanks(key: string, available: string[], names: string[]) {
  const rank = new Map<string, number>()
  for (const name of names) {
    if (rank.has(name) || !available.includes(name)) {
      throw new Error(`order.json · ${key} → ${name} 重复或失效，请填写当前目录下有效的直接子项`)
    }
    rank.set(name, rank.size)
  }
  return (name: string) => rank.get(name) ?? Infinity
}

function sortItems(key: string, items: Item[], names: string[]) {
  const rank = orderRanks(key, items.map(item => item.name), names)
  return items.sort((a, b) =>
    rank(a.name) - rank(b.name) ||
    Number(!!b.nav.items) - Number(!!a.nav.items) ||
    (a.order ?? Infinity) - (b.order ?? Infinity) ||
    timeline(a, b)
  ).map(item => item.nav)
}

export function discoverSections(base = root) {
  return readdirSync(join(base, 'docs'), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && isSection(entry.name))
    .map(entry => entry.name)
    .sort(compare)
}

export function scan(base = root) {
  const docs = join(base, 'docs')
  const order = readOrder(base)
  const slugs = discoverSections(base)
  const preferred = site.sectionDetails.map(s => s.slug).filter(slug => slugs.includes(slug))
  const rank = orderRanks('topLevel', slugs, order.topLevel ?? preferred)
  slugs.sort((a, b) => rank(a) - rank(b) || compare(a, b))
  delete order.topLevel
  const required = new Set(site.pages)
  const sidebar: DefaultTheme.SidebarMulti = {}
  const srcExclude: string[] = []
  const articles = new Set<string>()

  function walk(dir: string): DefaultTheme.SidebarItem[] {
    const items: Item[] = []
    const entries = readdirSync(join(docs, dir), { withFileTypes: true })
    const seen = new Map<string, { path: string, isDir: boolean }>()
    for (const entry of entries) {
      const { name } = entry
      const path = dir ? dir + '/' + name : name
      if (path === '[section]') continue // VitePress dynamic route template
      if (entry.isSymbolicLink() || name.startsWith('.') || resourceDirs.includes(name)) {
        srcExclude.push(path, path + '/**')
        continue
      }
      if (!entry.isDirectory() && !/\.md$/i.test(name)) continue
      const id = name.toLowerCase()
      if (seen.has(id)) throw new Error(`docs/${path} 与 docs/${seen.get(id)!.path} 路径重复或大小写冲突`)
      seen.set(id, { path, isDir: entry.isDirectory() })
    }
    for (const { path, isDir } of seen.values()) {
      const name = path.split('/').at(-1)!
      if (!isDir && required.delete(path)) {
        if (parseMarkdown(join(docs, path), path).data.draft) throw new Error(`docs/${path} · 入口不可为 draft`)
        continue
      }
      if (!isDir && !isPostSource(path)) {
        srcExclude.push(path)
        continue
      }
      if (!/^[\p{L}\p{N}_-][\p{L}\p{N}_. ()（）-]*$/u.test(isDir ? name : name.slice(0, -3))) {
        throw new Error(`docs/${path} · 请使用中文、字母、数字、空格、点、括号、下划线或短横线及 .md 后缀`)
      }
      if (isDir) {
        const children = walk(path)
        if (!dir) {
          if (isSection(name) && children.length) sidebar['/' + name + '/'] = children
        } else if (children.length) {
          items.push({ name, date: '', url: path, nav: {
            text: site.groups[path] ?? name, collapsed: true, items: children
          } })
        }
        continue
      }

      const { data, matter: yaml } = parseMarkdown(join(docs, path), path)
      const { title, date, order } = validatePost(data, path)
      if (date && !/^date:[ \t]*'\d{4}-\d{2}-\d{2}'[ \t]*(?:#.*)?\r?$/m.test(yaml)) {
        throw new Error(`docs/${path} · date 请使用单引号`)
      }
      const route = publicPath(path)
      const url = '/' + route.replace(/\.md$/, '.html')
      articles.add(route)
      const text = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
      items.push({ name, date, order, url, nav: { text, link: url } })
    }
    const names = Object.hasOwn(order, dir) ? order[dir] : []
    delete order[dir]
    return sortItems(dir, items, names)
  }

  walk('')
  if (required.size) throw new Error('缺少入口 docs/' + [...required].join('、docs/'))
  for (const [key, names] of Object.entries(order)) {
    throw new Error(`order.json · 目录 ${key} 不存在或未登记，请修正 ${names.join(', ')}`)
  }
  return { sidebar, srcExclude, articles, slugs }
}
