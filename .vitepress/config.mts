import { defineConfig } from 'vitepress'
import { site, siteBase } from './config/site'
import { scan } from './config/auto-nav'
import { search } from './config/search'
import { validatePost } from './shared/posts'

const base = siteBase(process.env.SITE_BASE)
const { sidebar, srcExclude, articles } = scan()

const sections = site.sections.map(({ slug, title, description, icon }) => ({
  title, details: description, link: `/${slug}/`, linkText: '进入栏目', icon
}))

export default defineConfig({
  title: site.name,
  description: site.description,
  lang: site.lang,
  appearance: 'force-dark',
  vite: { define: { __BUILD_YEAR__: new Date().getUTCFullYear() } },
  srcDir: 'docs',
  srcExclude,
  outDir: 'dist',
  base,
  cleanUrls: false,
  ignoreDeadLinks: false,
  transformHtml(html, id, { pageData, siteData }) {
    // Keep the same code highlighting and palette when JavaScript is disabled.
    html = html.replace('<html ', '<html class="dark" ')
    if (!pageData.isNotFound) return html
    const home = siteData.base
    const fallback = `<noscript><main class="missing"><h1>页面不存在</h1>
      <a href="${home}">返回首页</a> · <a href="${home}archive/">查看归档</a></main></noscript>`
    return html.replace('<body>', '<body>' + fallback)
  },
  head: [['link', { rel: 'icon', href: base + 'notebook.svg' }]],
  markdown: {
    image: { lazyLoading: true },
    config(md) {
      // Use parsed headings so code samples containing "# " cannot become metadata anchors.
      md.core.ruler.after('inline', 'article-heading', ({ tokens, env }) => {
        if (!articles.has(env.relativePath)) return
        const headings = tokens.filter(t => t.type === 'heading_open')
        const h1 = headings.filter(t => t.tag === 'h1')
        if (h1.length !== 1 || tokens[tokens.indexOf(h1[0]) + 1].content !== env.frontmatter.title.trim()) {
          throw new Error(`docs/${env.relativePath} · 正文必须有且仅有一个与 title 相同的 H1`)
        }
        if (!headings.some(t => ['h2', 'h3'].includes(t.tag))) env.frontmatter.aside = false
        if (tokens.some(t => t.type === 'fence' && !t.info.trim())) {
          throw new Error(`docs/${env.relativePath} · 代码围栏缺少语言`)
        }
      })
      const close = md.renderer.rules.heading_close
      md.renderer.rules.heading_close = (tokens, i, options, env, renderer) => {
        const html = close?.(tokens, i, options, env, renderer) ?? renderer.renderToken(tokens, i, options)
        return tokens[i].tag === 'h1' && articles.has(env.relativePath) ? html + '<ArticleMeta />\n' : html
      }
    }
  },
  themeConfig: {
    logo: '/notebook.svg',
    sidebar,
    outline: { level: [2, 3], label: '文章目录' },
    docFooter: { prev: '上一篇', next: '下一篇' },
    skipToContentLabel: '跳至主要内容',
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '栏目目录',
    nav: [
      { text: '首页', link: '/' },
      ...sections.map(({ title, link }) => ({ text: title, link, activeMatch: '^' + link })),
      { text: '归档', link: '/archive/' }
    ],
    search
  },
  transformPageData(page) {
    if (articles.has(page.relativePath)) {
      const { title, description, tags } = validatePost(page.frontmatter, page.relativePath)
      Object.assign(page.frontmatter, { layout: 'doc', title, description, tags })
      Object.assign(page, { title, description })
    }
    if (page.relativePath === 'index.md') {
      Object.assign(page.frontmatter, {
        hero: {
          name: site.name,
          tagline: site.description,
          actions: [
            { theme: 'brand', text: '开始阅读', link: sections[0].link },
            { theme: 'alt', text: '查看归档', link: '/archive/' }
          ]
        },
        features: sections
      })
    }
    const section = site.sections.find(s => page.relativePath === s.slug + '/index.md')
    if (section) {
      page.title = section.title
      page.description = section.description
    }
  }
})
