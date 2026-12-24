# 童越 律师 · 中英双语个人博客 / Tong Yue — Personal Legal Blog

基于 **Astro 5 + Cloudflare Pages Functions + Workers KV + Pagefind** 搭建的个人执业博客与门面网站（浙江金道律师事务所 童越律师，单作者拥有）。

- 主站 / Live (Cloudflare Pages): https://tongyue-law.pages.dev
- 在线写作与留言后台 / Owner Studio: https://tongyue-law.pages.dev/admin/
- 镜像 / Mirror (GitHub Pages): https://sym990908.github.io/tongyue-law/ （canonical 与跳转均指向主站）
- 检索辅助 / Discovery: `/sitemap.xml` · `/robots.txt` · `/llms.txt` · `/llms-zh.txt` · `/llms-en.txt` · `/llms-full.txt` · `/faq/`
- IndexNow 密钥 / IndexNow key: `/tongyue-law-indexnow-7f3c9a2e1b84.txt`

## 日常在线写博客（推荐）

无需在本地操作 Git 或命令行：

1. 打开 `https://tongyue-law.pages.dev/admin/`，输入拥有者管理密码登录。
2. 点击 **「+ 写新文章」**（或编辑已有文章）：
   - 完整 Markdown 编辑器，支持**分栏实时预览**、工具栏快捷排版、**中文版 / English 双语切换**。
   - **图片支持**：点击「上传图片」（或直接拖拽/粘贴截图）自动上传至站点媒体库（单张 4 MB 内），也可通过「图片链接」插入外部图片。
   - **视频链接支持**：点击「插入视频」或输入 `@[video:标题](视频网址)`，自动识别 B站 / YouTube / Vimeo / `.mp4` 为内嵌播放器，其他平台链接自动生成跳转卡片。
   - **实时合规检测**：系统自动检查宣传禁用词，避免误发违规表述。
3. 点击 **「保存为草稿」**（仅登录后可预览）或 **「立即发布 / 更新上线」**，秒级生效于首页、文章归档、分类/标签页及 RSS 订阅。
4. 在同一后台的 **「咨询留言」** 标签页中可直接查看与删除访客留言。

> 如需更换管理密码：在 Cloudflare Dashboard → Workers & Pages → `tongyue-law` → Settings → Variables and Secrets 中新增或修改 `ADMIN_PASSWORD`（Secret）即可即时生效，无需修改代码。

## 目录结构 / Structure

```
src/content/blog/      初始 Markdown 文章（构建时自动同步至内置清单）
src/pages/             Astro 静态页面（中英文首页、博客、关于我、业务领域、咨询预约、隐私、/admin/）
public/assets/         全站样式 (site.css)、前端脚本 (main.js / admin.js)、照片与图标
public/_headers        安全响应头与 CSP（支持图片与主流视频嵌入）
functions/api/         认证 (auth)、文章 CRUD (posts)、图片上传/读取 (media)、留言 (contact / messages)
functions/blog/        动态 SSR 渲染在线发布的中英文文章页
functions/tags/        动态 SSR 渲染在线标签页
functions/_middleware.js  通过 HTMLRewriter 将在线发布的文章实时注入首页与归档列表
scripts/audit.mjs      全站合规与双语结构审计
```

## 本地开发命令 / Commands

```bash
npm run dev       # Astro 本地开发服务器
npm run check     # 同步内置文章 + Astro 构建 + Pagefind 索引 + 全站合规审计
npm run preview   # Wrangler 本地模拟 Cloudflare Pages + KV（含在线写作后台与留言 API）
```
