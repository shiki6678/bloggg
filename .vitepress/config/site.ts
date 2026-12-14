export const resourceDirs = ['images', 'assets', 'public', 'node_modules', 'dist']

export const site = {
  name: 'shiki667',
  lang: 'zh-CN',
  description: '记录技术实践，也写下生活中的所见所想。',
  sections: [
    {
      slug: 'tech', title: '技术', description: '编程笔记、开发工具与项目实践。',
      icon: { src: '/terminal.svg', alt: '', wrap: true, width: 28, height: 28 }
    },
    {
      slug: 'life', title: '生活', description: '日常随笔、阅读与旅途中的见闻。',
      icon: { src: '/coffee.svg', alt: '', wrap: true, width: 28, height: 28 }
    }
  ],
  groups: {
    tech: '技术笔记',
    life: '生活随笔',
    'tech/web': 'Web 开发',
    'tech/web/vue': 'Vue'
  } as Record<string, string>,
  pages: ['index.md', 'archive/index.md'],
  links: [] as { text: string, link: string }[]
}

export function sectionName(slug: string) {
  return site.sections.find(item => item.slug === slug)?.title ?? slug
}

export function siteBase(value = '/') {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(value)) {
    throw new Error(`SITE_BASE 必须是以 / 起止的站内路径，如 /my-blog/，收到 ${value}`)
  }
  return value
}
