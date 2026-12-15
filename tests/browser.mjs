import { chromium } from 'playwright-core'
import { serve } from 'vitepress'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { sandbox, paths, phrase, english, title } from './fixture.mjs'

const shots = process.env.BLOG_SCREENSHOTS
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' })
const fx = sandbox()
const problems = []
try {
  console.log('Chromium', browser.version())
  await check('/', true)
  fx.seed()
  fx.notes()
  for (const base of ['/', '/my-blog/']) await check(base, false)
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
  fx.dispose()
}

async function check(base, empty) {
  process.env.SITE_BASE = base
  fx.build(base)
  const { server } = await serve({ root: fx.dir, port: 0, base })
  if (!server.listening) await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const url = path => new URL(base + path.slice(1), origin).href
  const context = await browser.newContext({ reducedMotion: 'reduce', colorScheme: 'light' })
  context.setDefaultTimeout(5500)
  await context.route('**/*', route => {
    const target = route.request().url()
    if (new URL(target).origin === origin) return route.continue()
    problems.push('外部请求 ' + target)
    return route.abort()
  })
  const page = await context.newPage()
  page.on('pageerror', error => problems.push(error.message))
  page.on('console', msg => {
    if (/hydration|mismatch/i.test(msg.text()) || (msg.type() === 'error' && !msg.text().includes('404'))) {
      problems.push(msg.text())
    }
  })
  page.on('response', r => {
    if (r.status() >= 400 && r.url() !== url('/missing/')) problems.push(r.status() + ' ' + r.url())
  })
  const el = selector => page.locator(selector)
  const key = name => page.keyboard.press(name)
  const go = async path => {
    const res = await page.goto(url(path))
    assert.equal(res.status(), path === '/missing/' ? 404 : 200)
    await el('#VPContent').waitFor()
    await page.waitForFunction(() => !!document.querySelector('#app')?.__vue_app__)
    assert.equal(await el('body').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(24, 24, 27)')
  }
  async function shot(name) {
    if (shots) await page.screenshot({ path: shots + '/' + name + '.png', fullPage: true })
  }
  async function fits() {
    const info = await page.evaluate(() => ({
      client: document.documentElement.clientWidth, width: document.documentElement.scrollWidth,
      bad: [...document.images].filter(img => img.complete && !img.naturalWidth).map(img => img.src)
    }))
    assert.ok(info.width <= info.client, page.url() + JSON.stringify(info))
    assert.deepEqual(info.bad, [])
    assert.equal(await el('.site-footer').count(), 1)
  }
  async function checkPageTurn() {
    const frames = await el('.home-intro').evaluate(layer => {
      const slide = layer.parentElement.getAnimations().find(a => a.animationName === 'home-page-up')
      const nav = document.querySelector('.VPNav')
      const time = slide.currentTime
      slide.pause()
      const { delay, duration } = slide.effect.getTiming()
      const samples = [0, .125, .25, .375, .5, .625, .75, .875, 1].map(progress => {
        slide.currentTime = delay + duration * progress
        return {
          bottom: layer.getBoundingClientRect().bottom,
          top: nav.getBoundingClientRect().top,
          opacity: getComputedStyle(layer).opacity,
          height: innerHeight, scroll: scrollY, documentHeight: document.documentElement.scrollHeight
        }
      })
      slide.currentTime = time
      slide.play()
      return samples
    })
    assert.ok(Math.abs(frames[0].top - frames[0].height) < 1)
    assert.ok(Math.abs(frames.at(-1).top) < 1)
    // Ease in and out without rushing through the middle of the viewport.
    const steps = frames.slice(1).map((frame, i) => (frames[i].top - frame.top) / frame.height)
    assert.ok(steps[0] < .05 && steps.at(-1) < .05 && Math.max(...steps) < .25)
    for (const [i, frame] of frames.entries()) {
      assert.ok(Math.abs(frame.bottom - frame.top) < 1, JSON.stringify(frame))
      if (i) assert.ok(frame.top < frames[i - 1].top)
      assert.equal(frame.opacity, '1')
      assert.equal(frame.scroll, 0)
      assert.equal(frame.documentHeight, frames[0].documentHeight)
    }
  }
  async function activate(selector, keyboard) {
    if (!keyboard) return el(selector).first().click()
    for (let i = 0; i < 45; i++) {
      await key('Tab')
      if (await el(selector).first().evaluate(a => a === document.activeElement)) {
        assert.equal(await el(selector).first().evaluate(a => getComputedStyle(a).outlineWidth), '2px')
        return key('Enter')
      }
    }
    throw new Error('无法通过 Tab 访问 ' + selector)
  }
  async function search(query, path) {
    await el('#localsearch-input').fill(query)
    if (!path) {
      await page.getByText('未找到相关结果', { exact: false }).waitFor()
      return
    }
    const result = el('.result').first()
    await page.waitForFunction(prefix => document.querySelector('.result')?.href.startsWith(prefix), url(path) + '#')
    return result
  }
  try {
    console.log('检查', base, empty ? '空站' : '文章与纯 Markdown')
    if (empty || base === '/') {
      for (const width of [1440, 375, 768, 1024]) {
        await page.setViewportSize({ width, height: 900 })
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme })
          for (const path of ['/', '/tech/', '/archive/', ...(empty ? ['/life/'] : [paths[1]])]) {
            await go(path)
            assert.equal(await el('html').evaluate(e => e.classList.contains('dark')), true)
            assert.equal(await el('.VPSwitchAppearance').count(), 0)
            if (path === paths[1]) {
              await el('.vp-doc img').scrollIntoViewIfNeeded()
              await page.waitForFunction(() => document.querySelector('.vp-doc img')?.naturalWidth > 0)
              assert.equal(await el('.vp-doc h1').count(), 1)
              assert.equal(await el('.article-meta').count(), 1)
              assert.equal(await el('.vp-doc pre, .vp-doc table').evaluateAll(nodes =>
                nodes.length === 2 && nodes.every(e => e.scrollWidth > e.clientWidth && getComputedStyle(e).overflowX === 'auto')), true)
            }
            await fits()
            if (width === 1440 || width === 375) {
              await page.evaluate(() => window.scrollTo(0, 0))
              await shot([empty ? 'empty' : 'full', width, colorScheme, path === paths[1] ? 'article' : path.split('/')[1] || 'home'].join('-'))
            }
          }
          console.log(width, '系统偏好', colorScheme, '浅黑底色通过')
        }
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.emulateMedia({ colorScheme: 'light' })
    await go('/missing/')
    await el('.missing h1').waitFor()
    assert.equal(await el('.missing a').first().getAttribute('href'), base)
    await go('/')
    const intro = el('.home-intro')
    await intro.waitFor({ state: 'detached' })
    assert.equal(await el('.VPHero .name').innerText(), 'shiki667')
    assert.equal(await el('.VPHero .heading').evaluate(e => getComputedStyle(e).animationName), 'none')
    assert.equal(await el('.slide-in').count(), 0)
    if (empty) {
      await el('#local-search button').click()
      await search('空站无文章')
      await key('Escape')
      await el('.VPLocalSearchBox').waitFor({ state: 'hidden' })
      return
    }
    const diary = '/life/日常/12.15.html'
    await el('.VPNavBarMenuLink').filter({ hasText: 'life' }).click()
    await page.waitForURL(url('/life/'))
    const daily = el('.VPSidebarItem.level-0').filter({ hasText: '日常' })
    const note = daily.getByRole('link', { name: '12.15', exact: true })
    assert.equal(await note.isVisible(), false)
    await daily.locator(':scope > .item').click()
    await note.click()
    await page.waitForURL(url(diary))
    await page.reload()
    await daily.locator('.is-active a').waitFor()
    assert.equal(await el('main h1').innerText().then(t => t.replace(/\u200b/g, '').trim()), '12.15')
    await go('/')
    await el('.VPFeature').filter({ hasText: '研究' }).click()
    await page.waitForURL(url('/研究/'))
    await el('.VPNavBarMenuLink.active').filter({ hasText: '研究' }).waitFor()
    await el('.posts a').filter({ hasText: '实验日志' }).click()
    await page.waitForURL(url('/研究/实验/观察.html'))
    await el('#local-search button').click()
    await (await search('银杏树梢', diary)).click()
    await page.waitForURL(u => u.href.startsWith(url(diary) + '#'))
    await el('.vp-doc').filter({ hasText: '午后的风' }).waitFor()
    console.log('动态栏目、日常/12.15、中文链接、刷新及全文搜索通过')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 320, height: 640 })
    await go('/')
    await intro.waitFor()
    assert.equal(await intro.locator('.intro-name').innerText(), 'shiki667')
    assert.equal(await intro.locator('.intro-description').innerText(), await el('.VPHero .tagline').innerText())
    assert.equal(await intro.evaluate(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight), true)
    await fits()
    await checkPageTurn()
    await key('Tab')
    await intro.waitFor({ state: 'detached', timeout: 800 })
    assert.ok(await el('.VPSkipLink').evaluate(e => e === document.activeElement))
    await page.setViewportSize({ width: 1440, height: 520 })
    await go('/')
    const timings = await intro.evaluate(layer => {
      const style = getComputedStyle(layer)
      const parts = [layer.parentElement, ...layer.querySelectorAll('.intro-name, .intro-description, .shimmer')]
      return {
        background: style.backgroundColor, pointer: style.pointerEvents,
        times: parts.map(part => {
          const css = getComputedStyle(part)
          return [css.animationDuration, css.animationDelay]
        }),
        animated: parts.flatMap(part => part.getAnimations()).every(a => a.effect.getKeyframes().every(frame =>
          Object.keys(frame).every(name => ['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity'].includes(name))))
      }
    })
    assert.deepEqual(timings, {
      background: 'rgb(11, 11, 12)', pointer: 'none', animated: true,
      times: [['0.8s', '1.1s'], ['1.9s', '0s'], ['0.6s', '0s'], ['0.45s', '0.35s']]
    })
    assert.equal(await el('.VPHome .slide-in').count(), 0)
    await checkPageTurn()
    await intro.waitFor({ state: 'detached', timeout: 2000 })
    assert.equal(await el('.Layout').evaluate(e => getComputedStyle(e).transform), 'none')
    assert.equal(await el('.VPNav').evaluate(e => e.getBoundingClientRect().top), 0)
    assert.equal(await el('.posts .slide-in').count(), 0)
    const tech = el('.VPFeature').first()
    await tech.hover()
    await page.waitForFunction(() => {
      const card = document.querySelector('.VPFeature')
      return getComputedStyle(card).borderColor === getComputedStyle(card.querySelector('.title')).color
    })
    const first = el('.posts a').first()
    await first.scrollIntoViewIfNeeded()
    await el('.posts li.slide-in').first().waitFor()
    await key('Tab')
    await first.focus()
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.posts a'), '::before').opacity === '1')
    await tech.click()
    await page.waitForURL(url('/tech/'))
    assert.equal(await intro.count(), 0)
    await page.goBack()
    await page.waitForURL(url('/'))
    await el('.VPHero').waitFor()
    assert.equal(await intro.count(), 0)
    await go('/tech/')
    await el('.VPSidebarItem.level-0 > .item').last().click()
    assert.equal(await el('.VPSidebarItem.level-0:not(.collapsed) > .items')
      .evaluate(e => getComputedStyle(e).animationName), 'section-in')
    console.log('开屏翻页衔接、分区滑入、悬停和键盘高亮、侧栏展开通过')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await go('/tech/')
    const group = el('.VPSidebarItem.level-0').filter({ hasText: '技术笔记' })
    const trigger = group.locator(':scope > .item')
    const post = group.locator('a').filter({ hasText: '检查构建记录' })
    await trigger.waitFor()
    assert.equal(await post.isVisible(), false)
    await trigger.click()
    await post.waitFor()
    assert.equal(await el('.VPSidebarItem.level-0.collapsed').count(), 1)
    await trigger.press('Enter')
    await post.waitFor({ state: 'hidden' })
    await trigger.locator('.caret').click()
    await post.click()
    await page.waitForURL(url(paths[4]))
    await page.reload()
    await group.locator('.is-active a').waitFor()
    assert.equal(await group.locator('.is-active a').innerText(), '检查构建记录')
    await shot('sidebar-desktop')
    console.log('分类展开、收起、跳转与刷新高亮通过')
    for (const keyboard of [false, true]) {
      await go('/')
      await activate('.VPHero .brand', keyboard)
      await page.waitForURL(url('/tech/'))
      await activate('.posts a', keyboard)
      await page.waitForURL(url(paths[1]))
      await el('.VPSidebarItem.is-active a').waitFor()
      await el('.VPDocAsideOutline .outline-link').first().waitFor()
      assert.equal(await el('.VPDocAsideOutline .outline-link').count(), 2)
      await activate('.pager-link.next', keyboard)
      await page.waitForURL(url(paths[4]))
      await page.goBack()
      await page.waitForURL(url(paths[1]))
      await page.reload()
      assert.ok((await el('.vp-doc h1').innerText()).includes(title))
      await go('/')
      await activate('.VPHero .alt', keyboard)
      await page.waitForURL(url('/archive/'))
      await activate('.posts a', keyboard)
      await page.waitForURL(url(paths[0]))
      if (keyboard) await key('Control+k')
      else await el('#local-search button').click()
      await search('河岸写生笔记', paths[0])
      await search(english, paths[1])
      await search('xyzNoSuchResult')
      await key('Escape')
      await el('.VPLocalSearchBox').waitFor({ state: 'hidden' })
      await page.waitForFunction(() => document.activeElement !== document.body)
      assert.ok(await page.evaluate(() => !!document.activeElement.closest('#local-search')))
      await key('/')
      const result = await search(phrase, paths[1])
      if (keyboard) await key('Enter')
      else await result.click()
      await page.waitForURL(u => u.href.startsWith(url(paths[1]) + '#'))
      await page.waitForFunction(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.tagName === 'H2')
      await page.reload()
      await page.waitForFunction(() => {
        const y = document.querySelector('.vp-doc h2').getBoundingClientRect().top
        return y >= 63 && y < innerHeight
      })
      await page.goBack()
      await page.waitForURL(url(paths[0]))
      console.log(keyboard ? '键盘路径通过' : '鼠标路径通过')
    }
    await page.setViewportSize({ width: 375, height: 812 })
    await go('/')
    await el('.VPNavBarHamburger').click()
    await el('.VPNavScreenMenuLink').filter({ hasText: 'tech' }).click()
    await page.waitForURL(url('/tech/'))
    await el('.VPNavScreen').waitFor({ state: 'hidden' })
    await el('.posts a').first().click()
    await page.waitForURL(url(paths[1]))
    await el('.VPLocalNavOutlineDropdown button').click()
    await el('.VPLocalNavOutlineDropdown .outline-link').last().click()
    await el('.VPLocalNavOutlineDropdown .items').waitFor({ state: 'hidden' })
    await el('.VPLocalNav .menu').click()
    await trigger.click()
    await post.waitFor()
    await shot('sidebar-mobile')
    await trigger.click()
    await post.waitFor({ state: 'hidden' })
    await el('.VPSidebar.open a').filter({ hasText: '模板更新顺序' }).click()
    await page.waitForURL(url(paths[2]))
    await el('.VPSidebar.open').waitFor({ state: 'hidden' })
    await el('#local-search button').click()
    await search(phrase, paths[1])
    await fits()
    await shot('mobile-search')
    await key('Escape')
    await page.setViewportSize({ width: 720, height: 450 })
    await go(paths[1])
    await el('.vp-doc img').scrollIntoViewIfNeeded()
    await page.waitForFunction(() => document.querySelector('.vp-doc img')?.naturalWidth > 0)
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.VPSidebar')).transitionDuration), '0s')
    await page.evaluate(() => { document.documentElement.style.zoom = '200%' })
    await fits()
    const noJS = await browser.newPage({ javaScriptEnabled: false })
    await noJS.goto(url('/'))
    assert.equal(await noJS.locator('html.dark').count(), 1)
    assert.equal(await noJS.locator('.home-intro').isVisible(), false)
    await noJS.locator('.posts a').nth(1).click()
    assert.ok((await noJS.locator('main').innerText()).includes(phrase))
    assert.equal(await noJS.locator('main h1').count(), 1)
    await noJS.close()
    console.log('移动菜单、缩放和禁用 JS 通过')
  } catch (error) {
    console.error(page.url(), problems, (await el('body').innerText()).slice(0, 450))
    await shot('failed')
    throw error
  } finally {
    await context.close()
    server.close()
  }
}
