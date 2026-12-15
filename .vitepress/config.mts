import { defineConfig } from 'vitepress'
import { publicPath, site, siteBase } from './config/site'
import { scan } from './config/auto-nav'
import { search } from './config/search'
import { validatePost } from './shared/posts'

const base = siteBase(process.env.SITE_BASE)
const { sidebar, srcExclude, articles, slugs } = scan()
const isArticle = (path?: string) => !!path && articles.has(publicPath(path))

const sections = slugs.map(slug => {
  const info = site.sectionDetails.find(item => item.slug === slug)
  const link = `/${slug}/`
  const groups = sidebar[link]
  const summary = Array.isArray(groups) ? groups.slice(0, 3).map(g => g.text).join(' · ') : ''
  return {
    title: slug, details: info?.description ?? (summary || '这个栏目还没有文章'),
    link, linkText: '进入栏目',
    icon: info?.icon ?? { src: '/notebook.svg', alt: '', wrap: true, width: 28, height: 28 }
  }
})

export default defineConfig({
  title: site.name,
  description: site.description,
  lang: site.lang,
  appearance: 'force-dark',
  vite: { define: { __BUILD_YEAR__: new Date().getUTCFullYear() } },
  srcDir: 'docs',
  srcExclude,
  rewrites: publicPath,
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
      md.core.ruler.after('inline', 'article-heading', ({ tokens, env, Token }) => {
        if (!isArticle(env.relativePath)) return
        const headings = tokens.filter(t => t.type === 'heading_open')
        const h1 = headings.filter(t => t.tag === 'h1')
        if (!h1.length) {
          // A plain text token keeps punctuation in filenames and titles literal.
          const { title } = validatePost(env.frontmatter, env.relativePath)
          const inline = new Token('inline', '', 0)
          const text = new Token('text', '', 0)
          text.content = inline.content = title
          inline.children = [text]
          tokens.unshift(new Token('heading_open', 'h1', 1), inline, new Token('heading_close', 'h1', -1))
        } else if (h1.length > 1 || (env.frontmatter.title &&
          tokens[tokens.indexOf(h1[0]) + 1].content !== env.frontmatter.title.trim())) {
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
        return tokens[i].tag === 'h1' && isArticle(env.relativePath)
          ? html + '<ArticleMeta />\n' : html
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
      ...sections.map(({ title, link }) => ({
        text: title, link, activeMatch: '^' + link.replace(/[.()]/g, '\\$&')
      })),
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
            ...(sections.length ? [{ theme: 'brand', text: '开始阅读', link: sections[0].link }] : []),
            { theme: 'alt', text: '查看归档', link: '/archive/' }
          ]
        },
        features: sections.length ? sections : undefined
      })
    }
    const section = sections.find(s => '/' + page.relativePath === s.link + 'index.md')
    if (section) {
      page.title = section.title
      page.description = section.details
    }
  }
})
