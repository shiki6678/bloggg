import { createContentLoader } from 'vitepress'
import { isPostSource, publicPath, resourceDirs } from '../../config/site'
import { timeline, validatePost, type PostSummary } from '../../shared/posts'

export declare const data: PostSummary[]

export default createContentLoader('*/*/**/*.md', {
  globOptions: {
    followSymbolicLinks: false,
    ignore: ['**/index.md', ...resourceDirs.map(name => '**/' + name + '/**')]
  },
  transform(pages): PostSummary[] {
    return pages.flatMap(({ url: sourceUrl, frontmatter }) => {
      const path = sourceUrl.slice(1).replace(/\.html$/, '.md')
      if (!isPostSource(path)) return []
      const url = '/' + publicPath(path).replace(/\.md$/, '.html')
      const { title, date, description, tags } = validatePost(frontmatter, path)
      return { title, date, description, tags, url, section: path.split('/')[0] }
    }).sort(timeline)
  }
})
