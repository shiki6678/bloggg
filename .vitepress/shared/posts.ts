export interface PostSummary {
  title: string
  url: string
  section: string
  date: string
  description: string
  tags: string[]
}

export function validatePost(fields: Record<string, unknown>, path: string) {
  function fail(field: string, rule: string): never {
    throw new Error(`docs/${path} · ${field} ${rule}`)
  }
  function required(field: string) {
    const value = fields[field]
    if (typeof value !== 'string' || !value.trim()) fail(field, '必须是非空字符串')
    return value.trim()
  }

  if ('draft' in fields && fields.draft !== false) fail('draft', '草稿请移至项目根 drafts/')
  const title = fields.title === undefined ? path.split('/').at(-1)!.slice(0, -3) : required('title')
  const description = fields.description === undefined ? '' : required('description')
  if (/<[^>]+>|\n|!?\[.*?\]\(/.test(description)) fail('description', '请使用一行纯文本')
  const { order, tags = [] } = fields
  const date = fields.date === undefined ? '' : required('date')
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000') ||
    !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
    fail('date', "请填写有效日期 'YYYY-MM-DD'")
  }
  if (order !== undefined && (typeof order !== 'number' || !Number.isSafeInteger(order) || order < 0)) {
    fail('order', '必须是非负整数')
  }
  if (!Array.isArray(tags) || tags.some(tag => typeof tag !== 'string')) {
    fail('tags', '必须是字符串数组')
  }
  const normalized = [...new Set<string>(tags.map(tag => tag.trim()).filter(Boolean))]
  return { title, description, date, order, tags: normalized }
}

export const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0

export function timeline(a: Pick<PostSummary, 'date' | 'url'>, b: Pick<PostSummary, 'date' | 'url'>) {
  return compare(b.date, a.date) || compare(a.url, b.url)
}

export function inSection(posts: readonly PostSummary[], slug: string) {
  return posts.filter(post => post.section === slug)
}

export function byYear(posts: readonly PostSummary[]) {
  const groups = new Map<string, PostSummary[]>()
  for (const post of posts) {
    const year = post.date.slice(0, 4)
    if (!groups.has(year)) groups.set(year, [])
    groups.get(year)!.push(post)
  }
  return [...groups].sort(([a], [b]) => compare(b, a))
}
