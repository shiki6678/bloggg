---
title: 用 VitePress 和 Cloudflare Pages 搭建个人博客
date: '2026-12-14'
description: 从两份 Markdown 文件开始，配置本地全文搜索和 Git 自动部署，再用提交号、文章直达链接和正文关键词验证发布结果。
tags: [VitePress, Cloudflare Pages, GitHub]
---

# 用 VitePress 和 Cloudflare Pages 搭建个人博客

这个博客第一次接入 Cloudflare Pages 时，控制台里已经有了生产域名和部署记录，构建命令和输出目录却都是空的。仓库连通了，Pages 还不知道该运行什么命令、把哪些文件交给读者。

要弄清楚这两项怎么填，可以从读者打开的这一页倒推。它的源文件是 `docs/tech/博客搭建/vitepress-cloudflare-pages.md`。为了保留最初分享的链接，站点用 VitePress 的路由重写把它编译成 `dist/tech/vitepress-cloudflare-pages.html`。Pages 只需要发布 `dist` 里的内容。下面用一个只有首页和一篇文章的小站走完这个过程。

## 从两份 Markdown 开始

准备 Node.js 22、npm 和 Git。在空目录里执行下面的命令。这里固定使用本站的 VitePress 版本，方便复现。

```sh
npm init -y
npm pkg set type=module
npm install vue@3
npm install -D --save-exact vitepress@1.6.4
npm install -D typescript@5.8 vue-tsc@3 @types/node@22
npm pkg set "scripts.docs:dev=vitepress dev --host 127.0.0.1 --port 8081"
npm pkg set "scripts.docs:build=vitepress build"
npm pkg set "scripts.docs:preview=vitepress preview --host 127.0.0.1 --port 8080"
npm pkg set "scripts.typecheck=vue-tsc --noEmit"
```

在项目根目录创建 `.vitepress/config.mts`。配置文件和 `package.json` 在同一个项目下，文章则单独放进 `docs`。

```ts
import { defineConfig } from 'vitepress'

export default defineConfig({
  lang: 'zh-CN',
  title: '个人笔记',
  srcDir: 'docs',
  outDir: 'dist',
  base: process.env.SITE_BASE || '/',
  cleanUrls: false,
  ignoreDeadLinks: false,
  themeConfig: {
    search: { provider: 'local' },
    outline: { level: [2, 3], label: '文章目录' }
  }
})
```

在根目录创建 `tsconfig.json`，让部署前的类型检查覆盖配置和后续添加的 Vue 组件。

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "types": ["node", "vitepress/client"]
  },
  "include": [".vitepress/**/*.mts", ".vitepress/**/*.ts", ".vitepress/**/*.vue"]
}
```

接下来写首页 `docs/index.md`。先用一条相对链接串起两页，文件改名后，构建时的死链检查也能帮忙发现漏改的引用。

```md
---
search: false
---

# 个人笔记

[第一篇笔记](./tech/first-note.md)
```

再写 `docs/tech/first-note.md`。把一条具体的观察放在二级标题下，稍后可以用它测试全文搜索。

```md
---
title: 第一篇笔记
date: '2026-12-14'
description: 用一次浏览器刷新检查文章能否独立打开。
---

# 第一篇笔记

## 验证直达链接

复制地址到新窗口，刷新后仍能读到这段文字。
```

运行 `npm run docs:dev`，打开 `http://127.0.0.1:8081/`。从首页点进文章，再按 Ctrl + K 搜索「复制地址到新窗口」。选中结果，看看浏览器能否跳到「验证直达链接」这一节。

## 先在本地检查生产文件

停止开发服务，在项目根目录依次运行下面三条命令。前一步报错时，先解决错误再继续。

```sh
npm run typecheck
npm run docs:build
npm run docs:preview
```

这次打开 `http://127.0.0.1:8080/tech/first-note.html`。预览服务读取的是刚刚生成的文件。即使关闭 JavaScript，文章正文也应该可读。重新启用 JavaScript 后再测试搜索。

| 要检查的内容 | 本地文件 | 线上地址 |
| --- | --- | --- |
| 首页 | `dist/index.html` | `/` |
| 第一篇笔记 | `dist/tech/first-note.html` | `/tech/first-note` |
| 缺失页面 | `dist/404.html` | 任意不存在的路径 |

这里有两处容易混淆。第一，`srcDir` 已经指定了 `docs`，构建命令直接用 `vitepress build`，再加一个 `docs` 会改变项目根目录。第二，[Cloudflare Pages 会把 HTML 地址重定向到无后缀地址](https://developers.cloudflare.com/pages/configuration/serving-pages/)。分享链接时可以复制跳转后的地址，验收时要检查最终页面是否仍然显示原文。

## 让 main 分支触发发布

### 提交源码和锁文件

在根目录的 `.gitignore` 中加入以下内容。草稿和未公开的图片都放到根目录的 `drafts`，不要放进 `docs/public`。

```text
node_modules/
dist/
.vitepress/cache/
.vitepress/.temp/
drafts/
.env
.env.*
```

在 GitHub 创建一个空仓库，把下面的占位地址换成自己的仓库地址。第一次安装生成的 `package-lock.json` 要一起提交，这样云端可以按锁文件安装依赖。

```sh
git init -b main
git add .gitignore package.json package-lock.json tsconfig.json .vitepress docs
git diff --cached --stat
git commit -m "搭建博客并发布第一篇笔记"
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin main
```

### 在 Pages 中选择 Git 集成

进入 Cloudflare 的 **Workers & Pages**，打开创建应用向导，选择 **Continue to Pages**，再选择 **Import an existing Git repository**。按提示连接 GitHub，只给博客仓库授权。入口名称有变化时，可以对照 [Pages 的 Git 集成指南](https://developers.cloudflare.com/pages/get-started/git-integration/)。

本站使用以下设置。仓库根目录就是放置 `package.json` 的位置，构建命令中无需再安装一次依赖。

| 设置项 | 填写内容 |
| --- | --- |
| 生产分支 | `main`，启用自动部署 |
| 框架预设 | `None`，手动填写构建命令 |
| 根目录 | 留空，使用仓库根目录 |
| 构建命令 | `npm run typecheck && npm run docs:build` |
| 构建输出目录 | `dist` |
| 环境变量 | `NODE_VERSION=22` 和 `SITE_BASE=/`，分两项填写 |

保存并部署。第一次发布成功后，改动文章里的一句话，再次提交并推送。**这次不要手动点击重新部署**，直接观察 Deployments 列表里是否出现新的生产任务。

## 确认读者看到了哪一次更新

### 对照提交号

在本地运行 `git rev-parse --short HEAD`，把输出与构建日志里的提交号对照。本站第一次验证自动发布时，推送的是 `5398f7a`，Pages 的生产记录也指向这次提交。日志显示它使用 Node.js 22.23.4，完成类型检查、构建和上传共用了 23 秒。

如果首页还停在旧版本，先检查生产任务对应的分支和提交号。提交号不同，就检查自动部署开关和构建状态。提交号相同，再检查输出目录以及实际访问的域名。这样能把排查范围缩小到某一步。

这段记录也可以用来测试搜索。按 Ctrl + K，输入「构建日志里的提交号」。选中结果后，浏览器应该回到本节。复制带有锚点的地址，在新标签页里打开，还能检查分享链接能否定位到同一段。

### 区分文章列表和全文搜索

小站只有一篇文章时，首页手写一个链接就够了。本站把这一步自动化了。构建时，`createContentLoader` 读取技术和生活两个目录，提取标题、日期、摘要和地址。首页取最近五篇，[技术栏目](./index.md)按路径筛选，[归档](../archive/index.md)按年份分组。

[本地全文搜索](https://vuejs.github.io/vitepress/v1/zh/reference/default-theme-search)单独建立索引，能检索标题下的正文。本站还把连续汉字拆成相邻的双字组合，让句子中间的短语也更容易被找到。这部分是本站增加的配置，上面的最小示例使用默认分词。

这也给出了一个排查顺序。如果文章能在归档里看到，搜索正文却没有结果，先检查文章是否误写了 `search: false`，再用完整标题和一段正文分别试搜。如果连归档都没更新，就回到部署记录，检查线上版本是否包含这篇文章。
