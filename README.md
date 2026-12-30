# airoure 的个人网站

AI 爱好者 · 程序员。网站地址：https://airoure.github.io/

静态个人网站，文章保存在 `articles/` 的 Markdown 文件中。推送到 `main` 后，GitHub Actions 自动构建并部署到 GitHub Pages。支持正文搜索、标签筛选、深浅色模式、RSS 和移动端浏览。

## 写一篇文章

1. 把 `templates/article.md` 复制到 `articles/`，文件名用小写英文、数字和连字符，例如 `my-first-note.md`。文件名就是文章网址的一部分，发布后尽量不要修改。
2. 填写标题、日期、摘要、标签和正文。日期使用 `YYYY-MM-DD`，按北京时间判断；未来日期的文章会等待到日期后下一次构建时发布。
3. 准备发布时，将 `draft: true` 改成 `draft: false`。
4. 提交并推送，等待 GitHub 的 **Actions → Deploy blog** 显示成功。

也可以直接在 GitHub 仓库打开 `articles/`，点击 **Add file → Create new file** 写文章；使用模板里的开头格式，提交即可。图片可以放到 `src/assets/images/`，文章中写 `![图片描述](/assets/images/photo.jpg)`。

```yaml
---
title: "我的第一篇笔记"
date: "2026-10-13"
description: "这篇笔记的简短介绍。"
tags: ["AI", "学习笔记"]
draft: false
---
```

## 本地预览

需要 Node.js 20 或更高版本。

```powershell
npm ci
npm run build
npm run preview
```

打开 http://127.0.0.1:4321/ 。修改文章或页面后重新执行 `npm run build`，刷新浏览器即可。

## 目录

- `site.json`：名字、介绍、GitHub 链接和正式网址。
- `articles/`：公开文章源文件。草稿也会随代码推送到公开仓库；私人草稿请保存在仓库外。
- `templates/article.md`：文章格式示例，不会发布到网站。
- `src/assets/`：样式、浏览器脚本和图片。
- `scripts/build.mjs`：将 Markdown 生成静态网页、搜索索引、RSS 和站点地图。
- `.github/workflows/pages.yml`：GitHub Pages 自动部署。
- `dist/`：生成的网站，本地忽略，由工作流构建。

文章 Markdown 仅供站长自己编写，支持原始 HTML，请勿将不可信外部文稿直接作为源文件发布。本站没有服务器端数据库或登录功能。

## 更新个人主页

- 在 `site.json` 修改首页昵称、简介和 GitHub 地址。
- 在 `projects.json` 数组中复制一条项目记录，用英文逗号分隔。修改 `title`、`description`、`tags` 和 `url`（完整的 HTTP 或 HTTPS 链接）。列表按文件顺序展示。
- 运行 `npm run build` 并刷新本地预览。文章仍按上面的 Markdown 流程添加。

## AI 雷达

首页的 `/#radar` 使用浏览器直接访问 [AIHOT REST API](https://aihot.news/agent?tab=api)，无需密钥或大模型。进入附近时加载精选，其他栏目点击时加载。当前页面中每个栏目一分钟内复用结果，刷新按钮冷却后可重新读取。网络异常时可以通过区块底部的链接访问来源。

接口路径和展示数量在 `src/assets/radar.js` 中维护。保留原文和 AIHOT 链接，按[公开使用规则](https://aihot.news/terms)用于个人非商业展示。商业化、公开镜像或批量再分发前需另行取得授权。
