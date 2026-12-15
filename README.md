# shiki667

静态中文博客，使用 VitePress 1.6.4、Vue 3、TypeScript 和原生 CSS。栏目、集合和文章来自 `docs/` 目录。站名、图标、可选的栏目简介和集合别名集中在 [site.ts](.vitepress/config/site.ts)。

## 在本地运行

在包含本文件的目录使用 Node.js 22.x 和 npm。验证环境为 Node.js 22.24.0、npm 10.9.11。

```powershell
npm ci
npm run docs:dev
```

开发地址为 <http://127.0.0.1:8081/>。新增或移动文件、修改排序后，如果侧栏没有更新，重启开发服务。

## 发布一篇笔记

直接在 `docs/<栏目>/<集合>/<文章>.md` 写正文即可。例如新建 `docs/life/日常/12.15.md` 后，读者可以在顶部进入 **life**，展开左侧 **日常**，点击 **12.15** 阅读。

```text
docs/
├── tech/
│   └── 博客搭建/
│       └── vitepress-cloudflare-pages.md
└── life/
    └── 日常/
        └── 12.15.md
```

- 一级目录自动生成顶部导航、首页卡片和栏目页。新栏目无需手写入口或修改配置。Git 不跟踪空目录，想提前显示空栏目可以在里面放一个 `.gitkeep`。
- 二级及更深目录生成可折叠集合，空集合隐藏。只有集合内的普通 `.md` 文件作为文章发布。根目录和一级目录下的散稿不生成页面。保留 `index.md`、`[section]/`、`archive/` 和 `public/` 给站点使用。草稿和非公开资源放在项目根的 `drafts/`。
- 路径可含中文、大小写字母、数字、短横线、下划线、空格、括号和点。文章地址跟随目录，移动后记得更新链接。首篇博客搭建文章通过路由重写保留了原网址。
- 菜单默认显示不带扩展名的文件名。可通过 YAML Frontmatter 的 `title` 指定标题。正文没有 H1 时自动补充，有 H1 时只写一次并与指定标题一致。代码围栏写明语言。
- 正式文章建议填写 `date: '2026-12-15'`、纯文本 `description` 和字符串数组 `tags`。未标日期的笔记列在有日期的文章之后，归档单独分组。构建自动同步最近五篇、归档、上下篇和本地全文搜索。

排序可选。顶栏默认优先已有的 `tech`、`life`，其余按目录名排序。集合内可用非负整数 `order` 调整阅读顺序，权重相同按日期倒序、路径升序排列。也可以在根目录 `order.json` 列出优先项，每项须真实存在。

```json
{
  "topLevel": ["life", "tech"],
  "life": ["日常"],
  "life/日常": ["12.15.md"]
}
```

## 侧栏分类

在栏目页点击分类标题或右侧箭头即可展开文章，再点一次收起。打开文章时，所在分类自动展开，当前标题高亮。手机上先点「栏目目录」。

直接打开首页时，站名和简介在同一画面淡入。停留 300 毫秒后，开屏向上移出，首页紧接着从底部滑入。翻页用时 800 毫秒，全程 1.9 秒。按键、点击或滚动可以提前结束，站内返回首页时不重播。系统启用「减少动态效果」或关闭 JavaScript 时，直接显示静态首页。

文章分区和列表滚动进入视口时滑入，悬停或键盘聚焦时高亮。文章整行都可点击。

例如 `docs/tech/web/` 下的文章会出现在「Web 开发」中。集合名由 [site.ts](.vitepress/config/site.ts) 的 `groups` 按相对路径映射，未配置时使用目录名。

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
- 测试还会在隔离目录创建新栏目、中文集合及带点的笔记，检查导航、直达、刷新、归档、全文搜索和散稿排除。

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
