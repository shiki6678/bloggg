import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'
import type { DefaultTheme } from 'vitepress'
import { compare, timeline, validatePost } from '../shared/posts.ts'
import { resourceDirs, sectionName, site } from './site.ts'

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

function sortItems(key: string, items: Item[], names: string[]) {
  const rank = new Map<string, number>()
  for (const name of names) {
    if (rank.has(name) || !items.some(item => item.name === name)) {
      throw new Error(`order.json · ${key} → ${name} 重复或失效，请填写当前目录下有效的直接子项`)
    }
    rank.set(name, rank.size)
  }
  return items.sort((a, b) =>
    (rank.get(a.name) ?? Infinity) - (rank.get(b.name) ?? Infinity) ||
    Number(!!a.date) - Number(!!b.date) ||
    (a.order ?? Infinity) - (b.order ?? Infinity) ||
    timeline(a, b)
  ).map(item => item.nav)
}

function sectionGroups(section: string, children: DefaultTheme.SidebarItem[]) {
  const groups: DefaultTheme.SidebarItem[] = []
  const label = site.groups[section] ?? sectionName(section)
  let posts: DefaultTheme.SidebarItem[] | undefined
  let part = 0
  // order.json 可以把目录插在两篇文章之间。只合并相邻文章，保留上下篇的顺序。
  for (const child of children) {
    if (child.items) {
      groups.push(child)
      posts = undefined
      continue
    }
    if (!posts) {
      posts = []
      part++
      const text = part === 1 ? label : `${label}（${part}）`
      groups.push({ text, collapsed: true, items: posts })
    }
    posts.push(child)
  }
  return groups
}

export function scan(base = root) {
  const docs = join(base, 'docs')
  const order = readOrder(base)
  const sections = new Set(site.sections.map(s => s.slug))
  const required = new Set<string>()
  for (const path of [...site.pages, ...site.sections.map(s => s.slug + '/index.md')]) {
    const id = path.toLowerCase()
    if (required.has(id) || path !== id) throw new Error(`site.ts · docs/${path} 路径重复或大小写冲突`)
    required.add(id)
  }
  const sidebar: DefaultTheme.SidebarMulti = {}
  const srcExclude: string[] = []
  const articles = new Set<string>()

  function walk(dir: string): DefaultTheme.SidebarItem[] {
    const items: Item[] = []
    const section = dir.split('/')[0]
    const entries = readdirSync(join(docs, dir), { withFileTypes: true })
    const seen = new Map<string, { path: string, isDir: boolean }>()
    for (const entry of entries) {
      const { name } = entry
      const path = dir ? dir + '/' + name : name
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
      if (!/^[a-z0-9-]+$/.test(isDir ? name : name.replace(/\.md$/, ''))) {
        throw new Error(`docs/${path} · 路径请使用小写英文、数字和短横线及 .md 后缀，检查大小写冲突`)
      }
      if (isDir) {
        const children = walk(path)
        if (!children.length) continue
        if (!dir) sidebar['/' + name + '/'] = sectionGroups(name, children)
        else items.push({ name, date: '', url: path, nav: {
          text: site.groups[path] ?? name, collapsed: true, items: children
        } })
        continue
      }

      const { data, matter: yaml } = parseMarkdown(join(docs, path), path)
      if (data.draft) throw new Error(`docs/${path} · draft 请移至 drafts/`)
      if (required.delete(path)) continue
      if (!sections.has(section)) throw new Error(`docs/${path} · 未登记栏目或独立页`)
      if (name === 'index.md') continue
      const { title, date, order } = validatePost(data, path)
      if (!/^date:[ \t]*'\d{4}-\d{2}-\d{2}'[ \t]*(?:#.*)?\r?$/m.test(yaml)) {
        throw new Error(`docs/${path} · date 请使用单引号`)
      }
      const url = '/' + path.replace(/\.md$/, '.html')
      articles.add(path)
      items.push({ name, date, order, url, nav: { text: title, link: url } })
    }
    const names = Object.hasOwn(order, dir) && sections.has(section) ? order[dir] : []
    if (sections.has(section)) delete order[dir]
    return sortItems(dir, items, names)
  }

  walk('')
  if (required.size) throw new Error('缺少入口 docs/' + [...required].join('、docs/'))
  for (const [key, names] of Object.entries(order)) {
    throw new Error(`order.json · 目录 ${key} 不存在或未登记，请修正 ${names.join(', ')}`)
  }
  return { sidebar, srcExclude, articles }
}
