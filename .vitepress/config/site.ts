export const resourceDirs = ['images', 'assets', 'public', 'node_modules', 'dist', 'drafts']

export function isSection(name: string) {
  return !name.startsWith('.') && !['archive', '[section]', ...resourceDirs].includes(name)
}

export function isPostSource(path: string) {
  const parts = path.split('/')
  const file = parts.pop()!
  return parts.length >= 2 && isSection(parts[0]) && file !== 'index.md' && file.endsWith('.md') &&
    !file.startsWith('.') && parts.every(part => !part.startsWith('.') && !resourceDirs.includes(part))
}

export const site = {
  name: 'shiki667',
  lang: 'zh-CN',
  description: '记录技术实践，也写下生活中的所见所想。',
  sectionDetails: [
    {
      slug: 'tech', description: '编程笔记、开发工具与项目实践。',
      icon: { src: '/terminal.svg', alt: '', wrap: true, width: 28, height: 28 }
    },
    {
      slug: 'life', description: '日常随笔、阅读与旅途中的见闻。',
      icon: { src: '/coffee.svg', alt: '', wrap: true, width: 28, height: 28 }
    }
  ],
  groups: {
    'tech/web': 'Web 开发',
    'tech/web/vue': 'Vue'
  } as Record<string, string>,
  pages: ['index.md', 'archive/index.md'],
  links: [] as { text: string, link: string }[]
}

// Keep the first article's published URL after moving its source into a collection.
export function publicPath(path: string) {
  return path === 'tech/博客搭建/vitepress-cloudflare-pages.md'
    ? 'tech/vitepress-cloudflare-pages.md' : path
}

export function siteBase(value = '/') {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(value)) {
    throw new Error(`SITE_BASE 必须是以 / 起止的站内路径，如 /my-blog/，收到 ${value}`)
  }
  return value
}
