import { createContentLoader } from 'vitepress'
import { resourceDirs, site } from '../../config/site'
import { timeline, validatePost, type PostSummary } from '../../shared/posts'

export declare const data: PostSummary[]

export default createContentLoader(site.sections.map(s => s.slug + '/**/*.md'), {
  globOptions: {
    followSymbolicLinks: false,
    ignore: [...site.pages, ...resourceDirs.map(name => '**/' + name + '/**')]
  },
  transform(pages): PostSummary[] {
    return pages.filter(page => !page.url.endsWith('/') &&
      !site.pages.includes(page.url.slice(1).replace(/\.html$/, '.md'))).map(({ url, frontmatter }) => {
      const path = url.slice(1).replace(/\.html$/, '.md')
      const { title, date, description, tags } = validatePost(frontmatter, path)
      return { title, date, description, tags, url, section: path.split('/')[0] }
    }).sort(timeline)
  }
})
