# 童越 律师 · 中英双语个人博客 / Tong Yue — Personal Legal Blog

基于 **Astro 5 + Markdown + Pagefind + Cloudflare Pages** 搭建的个人执业博客与门面网站（浙江金道律师事务所 童越律师，单作者）。

- 主站 / Live (Cloudflare Pages): https://tongyue-law.pages.dev
- 镜像 / Mirror (GitHub Pages): https://sym990908.github.io/tongyue-law/
- 托管与留言 / Hosting & Functions: Cloudflare Pages（免 ICP 备案）+ Pages Functions + Workers KV

## 目录结构 / Structure

```
src/content/blog/zh/   中文 Markdown 文章
src/content/blog/en/   英文 Markdown 文章（通过 translationKey 一一关联）
src/data/site.ts       站点基础信息与双语页面文案
src/components/        共享双语页面与博客组件
src/pages/             中文页面 + RSS (/rss.xml) + sitemap + robots + /admin/
src/pages/en/          英文页面 + RSS (/en/rss.xml)
public/                静态资源（照片、脚本、_headers 安全头）
functions/api/         Cloudflare Pages Functions（咨询留言写入与后台管理）
scripts/audit.mjs      全站合规与双语对等审计（含每篇博文与 RSS）
scripts/new-post.mjs   一键生成中英双语 Markdown 草稿
build.mjs              兼容构建入口（astro build + pagefind）
```

## 日常发博客流程（本地 Markdown）

### 1. 生成中英双语文章模板

```bash
npm run new-post -- my-article-slug
```

命令会自动创建两篇带 Frontmatter 的草稿：
- `src/content/blog/zh/my-article-slug.md`
- `src/content/blog/en/my-article-slug.md`

### 2. 编辑文章（支持本地编辑器 / Obsidian / VS Code）

每篇文章顶部的 Frontmatter 字段说明：

```yaml
---
title: "文章标题"
description: "一两句话摘要（用于首页卡片、搜索摘要与 SEO）"
pubDate: 2026-12-21
updatedDate: 2026-12-22   # 可选
category: cross-border    # 可选值：cross-border | ecommerce | equity | family | notes
tags: ["涉外诉讼", "公证认证"]
translationKey: my-article-slug   # 中英文版本填相同值即可自动互链
draft: true               # 写完准备发布时改为 false 或删除该行
---
```

### 3. 本地预览与合规检查

```bash
npm run dev       # 本地实时预览（保存 Markdown 自动刷新）
npm run check     # 完整构建 + 生成站内全文搜索索引 + 合规词与双语对等审计
```

> `npm run check` 会扫描每一篇已发布文章和 RSS 源：如果出现宣传禁用词、缺失免责声明，或中英文文章未配对，会自动报错阻止上线。

### 4. 发布上线

确认 `npm run check` 通过后，提交并推送到 `main` 分支即可自动部署：

```bash
git add .
git commit -m "Publish: 文章标题"
git push
```

## 常用命令 / Commands

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动 Astro 本地开发服务器 |
| `npm run new-post -- <slug>` | 新建中英双语 Markdown 草稿 |
| `npm run build` | 执行 Astro 静态构建并生成 Pagefind 全文搜索索引 |
| `npm run audit` | 对 `dist/` 执行律师合规词与双语结构审计 |
| `npm run check` | 构建 + 审计（推荐发布前执行） |
| `npm run preview` | 使用 Wrangler 本地模拟 Cloudflare Pages + Functions |
| `npm run deploy` | 本地构建、审计并直接部署到 Cloudflare Pages |

## 合规要点 / Compliance

- 首页与全站页脚固定展示律师姓名与律所全称“浙江金道律师事务所”。
- 每篇博文自动附带一般性法律信息免责声明与作者卡片；所有案例与经验均已脱敏。
- 全站禁用国家名称类宣传字样、绝对化用语、比较宣传及胜诉率承诺（`scripts/audit.mjs` 自动校验）。
- 咨询表单仅为留言与预约，明确声明“提交不构成委托关系”，站点无 AI 或自动法律答复；留言仅存 Cloudflare KV，180 天自动删除。

## 留言管理 / Messages

访问 `https://tongyue-law.pages.dev/admin/`，输入部署时设置的 `ADMIN_TOKEN`（保存在本机 `.dev.vars` 中，切勿提交到 Git）即可查看与删除留言。
