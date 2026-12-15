import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, unlinkSync } from 'node:fs'
import { scan } from '../.vitepress/config/auto-nav.ts'
import { siteBase } from '../.vitepress/config/site.ts'
import { validatePost } from '../.vitepress/shared/posts.ts'
import { sandbox, paths, title, nested } from './fixture.mjs'

test('字段类型、闰日、单引号、标签归一化和部署前缀', () => {
  const valid = { title: ' 标题 ', description: '摘要', date: '2024-02-29' }
  const parse = changes => validatePost({ ...valid, ...changes }, 'tech/post.md')
  assert.deepEqual(parse({}).tags, [])
  assert.equal(parse({ order: 0 }).order, 0)
  assert.deepEqual(parse({ tags: [' 页面 ', '', '页面'] }).tags, ['页面'])
  for (const bad of [{ order: -1 }, { order: '1' }, { order: 1.2 }, { tags: [42] },
    { date: '2025-02-29' }, { date: '0000-01-01' }, { description: ' ' }, { title: 1 }]) {
    assert.throws(() => parse(bad), /tech\/post.md/)
  }
  assert.equal(siteBase('/my-blog/'), '/my-blog/')
  for (const base of ['//x/', 'x', '/a', '/../', '/?x/', 'https://x/']) assert.throws(() => siteBase(base))
})

function list(html) {
  return [...html.matchAll(/<ul class="posts[^>]*>(.*?)<\/ul>/gs)]
    .flatMap(match => [...match[1].matchAll(/href="([^"]+)"/g)].map(item => item[1]))
}

test('空站、六篇文章、侧栏排序与撤稿后的静态产物', t => {
  const fx = sandbox()
  t.after(fx.dispose)
  const html = file => fx.read('dist/' + file + '.html')
  fx.build()
  for (const page of ['index', 'archive/index']) assert.match(html(page), /还没有公开文章/)
  for (const page of ['tech/index', 'life/index']) assert.match(html(page), /这个栏目还没有文章/)
  assert.match(html('404'), /页面不存在/)
  assert.deepEqual(scan(fx.dir).sidebar, {})
  fx.seed()
  const sidebar = scan(fx.dir).sidebar
  const tech = sidebar['/tech/']
  assert.deepEqual(tech.map(group => group.text), ['Web 开发', '技术笔记'])
  assert.ok(tech.every(group => group.collapsed && !group.link))
  assert.equal(tech[0].items[0].text, 'Vue')
  assert.deepEqual(tech[1].items.map(post => post.link), paths.slice(4))
  assert.deepEqual(sidebar['/life/'].map(group => group.text), ['essays'])
  const verify = () => {
    assert.deepEqual(list(html('index')), paths.slice(0, 5))
    assert.deepEqual(list(html('archive/index')), paths)
    for (const section of ['tech', 'life']) {
      assert.deepEqual(list(html(section + '/index')), paths.filter(x => x.startsWith('/' + section)))
    }
  }
  fx.build()
  verify()
  const article = html(nested)
  assert.equal(article.match(/<h1\b/g)?.length, 1)
  assert.ok(article.includes(title))
  assert.match(article, /<meta name="description" content="独立验收摘要tech\/web\/vue\/alpha"/)
  assert.match(article, /<\/h1>\s*<div class="article-meta".*?2026-06-12.*?计时.*?静态验收/s)
  assert.match(article, /class="[^"]*pager-link prev"[^>]*beta.html/)
  assert.match(article, /class="[^"]*pager-link next"[^>]*gamma.html/)
  fx.write('order.json', JSON.stringify({ tech: ['技术笔记', 'web'], 'tech/web/vue': ['alpha.md'] }))
  const ordered = scan(fx.dir).sidebar['/tech/']
  assert.deepEqual(ordered.map(group => group.text), ['技术笔记', 'Web 开发'])
  fx.build()
  verify()
  assert.match(html(nested), /class="[^"]*pager-link prev"[^>]*old.html/)
  assert.match(html(nested), /class="[^"]*pager-link next"[^>]*beta.html/)
  unlinkSync(fx.path('docs/tech/技术笔记/old.md'))
  fx.build()
  assert.ok(!existsSync(fx.path('dist/tech/技术笔记/old.html')))
  assert.deepEqual(list(html('archive/index')), paths.slice(0, 5))
  for (const f of readdirSync(fx.path('dist'), { recursive: true })) {
    if (/\.(?:js|html|json)$/.test(f)) assert.doesNotMatch(fx.read('dist/' + f), /待撤下的旧稿|tech\/old\.html/)
  }
})

test('新栏目、中文集合和带点文件名无需手动入口，散稿和资源不发布', t => {
  const fx = sandbox()
  t.after(fx.dispose)
  fx.notes()
  fx.write('order.json', JSON.stringify({ topLevel: ['研究', 'life'] }))
  const { sidebar, slugs } = scan(fx.dir)
  assert.deepEqual(slugs, ['研究', 'life', 'tech'])
  assert.deepEqual(sidebar['/life/'], [
    { text: '日常', collapsed: true, items: [{ text: '12.15', link: '/life/日常/12.15.html' }] }
  ])
  fx.build()
  assert.match(fx.read('dist/研究/index.html'), /实验日志/)
  assert.match(fx.read('dist/life/日常/12.15.html'), /<h1[^>]*>12\.15/)
  assert.match(fx.read('dist/研究/实验/观察.html'), /<h1[^>]*>实验日志 \(1\.0\)/)
  assert.ok(!existsSync(fx.path('dist/life/不属于集合.html')))
  assert.ok(!existsSync(fx.path('dist/life/日常/images/test.html')))
  for (const file of ['index', 'archive/index']) {
    assert.deepEqual(list(fx.read('dist/' + file + '.html')), ['/life/日常/12.15.html', '/研究/实验/观察.html'])
  }
})

test('错误输入应独立阻断构建，错误可定位', t => {
  const fx = sandbox()
  t.after(fx.dispose)
  fx.seed()
  const file = 'docs/tech/技术笔记/gamma.md'
  const original = fx.read(file)
  for (const [body, error] of [
    [original.replace('2025-08-14', '2025-02-30'), /gamma\.md.*date/],
    [original.replaceAll("'", '"'), /gamma\.md.*date/],
    [original.replace(/^title:.*$/m, 'title: ""'), /gamma\.md.*title/],
    [original.replace('title:', 'draft: true\ntitle:'), /gamma\.md.*draft/],
    [original + '\n# 重复标题', /gamma\.md.*H1/],
    [original + '\n[旧链接](./moved.md)', /moved/]
  ]) {
    fx.write(file, body)
    fx.build('/', error)
  }
  fx.write(file, original)
  fx.write('docs/tech/web/bad#name.md', original)
  fx.build('/', /bad#name/)
  unlinkSync(fx.path('docs/tech/web/bad#name.md'))
  for (const names of [['web', 'web'], ['web/vue'], ['absent.md']]) {
    fx.write('order.json', JSON.stringify({ tech: names }))
    fx.build('/', new RegExp('tech.*' + names[0]))
  }
  fx.write('order.json', '{}')
  unlinkSync(fx.path('docs/archive/index.md'))
  fx.build('/', /archive\/index.md/)
})
