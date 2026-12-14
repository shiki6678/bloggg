# shiki667

静态中文博客，使用 VitePress 1.6.4、Vue 3、TypeScript 和原生 CSS。站名、简介、栏目、分组显示名和公开链接集中在 [site.ts](.vitepress/config/site.ts)。

## 在本地运行

在包含本文件的目录使用 Node.js 22.x 和 npm。验证环境为 Node.js 22.24.0、npm 10.9.11。

```powershell
npm ci
npm run docs:dev
```

开发地址为 <http://127.0.0.1:8081/>。新增或移动文件、修改排序后，如果侧栏没有更新，重启开发服务。

## 发布一篇笔记

1. 在 `docs/tech/` 或 `docs/life/` 中增加 Markdown 文件，可以按主题再分目录。文件名及子目录使用小写英文、数字、短横线。保留 `index.md` 作为入口。草稿及未公开的图片放在项目根的 `drafts/`。
2. 在 YAML Frontmatter 填写 `title`、单引号包裹的 `date`（YYYY-MM-DD）和纯文本 `description`。可选 `tags` 为字符串数组。正文仅写一次与标题一致的 H1。使用 H2 和 H3 组织目录，代码围栏写明语言。本地图片放在文章旁的 `images/`，填写替代文本和已知尺寸。仅加入已审核的公开内容。
3. 构建时自动更新侧栏、上下篇、最新五篇、栏目列表、归档和本地搜索。搜索对连续汉字提取相邻双字，保留英文标识符，按词组合匹配。单字和任意子串的命中不作保证。
4. 需要调整阅读顺序时使用非负整数 `order` 或根目录的 `order.json`。例如 `{"tech":["intro.md","vue"]}` 将技术栏下的 intro.md 和 vue 目录排在最前。其余目录按路径排序，文章依次按权重升序、日期降序和路径升序排列。两种设置仅影响侧栏与上下篇。下架时将原文件移出 `docs/` 并更新其他文章的引用。
5. 预览确认后，将文章和相关资源一起提交到自己的 Git 仓库。首次纳入版本管理时保留 `package-lock.json`。

## 侧栏分类

在栏目页点击分类标题或右侧箭头即可展开文章，再点一次收起。打开文章时，所在分类自动展开，当前标题高亮。手机上先点「栏目目录」。

直接打开首页时，站名和简介在同一画面淡入。停留 300 毫秒后，开屏向上移出，首页紧接着从底部滑入。翻页用时 800 毫秒，全程 1.9 秒。按键、点击或滚动可以提前结束，站内返回首页时不重播。系统启用「减少动态效果」或关闭 JavaScript 时，直接显示静态首页。

文章分区和列表滚动进入视口时滑入，悬停或键盘聚焦时高亮。文章整行都可点击。

直接放在 `docs/tech/` 和 `docs/life/` 的文章分别归入「技术笔记」和「生活随笔」。新建子目录并放入文章即可增加分类。例如 `docs/tech/web/` 下的文章会出现在「Web 开发」中。分类名由 [site.ts](.vitepress/config/site.ts) 的 `groups` 按相对路径映射，未配置时使用目录名。空目录不会显示。若用 `order.json` 将目录排在两篇直属文章之间，后续分组会加上序号，以保持阅读顺序。

## 检查与预览

```powershell
npm run typecheck
npm test
npm run test:browser
npm run docs:build
npm run docs:preview
```

- [正式构建预览](http://127.0.0.1:8080/)使用 `dist/`。用 Ctrl+C 结束服务。
- `npm test` 执行字段、排序、静态页面、异常构建和撤稿回归。测试使用 Node 22 的 TypeScript 类型剥离功能。
- `npm run test:browser` 使用 playwright-core 和本机 Edge。也可在有 Chrome 的环境设置 `$env:BROWSER_CHANNEL = 'chrome'`。测试会在本机临时端口预览，检查两种部署前缀、四档视口、浅深系统偏好下的统一浅黑底色、鼠标和键盘访问、检索、无脚本阅读等。两个测试脚本在独立临时目录运行，完成后清理。
- 六篇样文按日期倒序和路径升序的预期顺序为 `life/river`、`tech/web/vue/alpha`、`tech/web/vue/beta`、`life/window`、`tech/gamma`、`tech/old`。技术栏默认阅读顺序为 beta、alpha、gamma、old，覆盖后为 gamma、alpha、beta、old。

## 静态托管

正式站点为 [shiki667](https://bloggg-9br.pages.dev/)。Cloudflare Pages 项目 `bloggg` 已关联 [shiki6678/bloggg](https://github.com/shiki6678/bloggg)。推送到 `main` 后，Pages 自动构建并发布生产版本。

在仓库根目录使用 `NODE_VERSION=22` 和 `SITE_BASE=/`。平台按锁文件安装依赖后执行 `npm run typecheck && npm run docs:build`，只发布 `dist` 目录，保留 `404.html`。

发布后在 Pages 的 Deployments 页面核对生产版本与 Git 提交号，再检查首页、文章直达和 404。若构建失败，查看失败步骤的日志，修复后重新推送。需要回滚时可在部署历史中选择上一个已验证的生产版本。

在新 PowerShell 会话中模拟 GitHub Pages 项目路径时使用以下命令。

```powershell
$env:SITE_BASE = '/my-blog/'
npm run docs:build
npm run docs:preview
```

访问 <http://127.0.0.1:8080/my-blog/>。回到根路径时在未设置该变量的会话重新构建并启动预览。
