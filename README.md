# 童越 律师 · 个人网站 / Tong Yue — Personal Website

中英双语个人执业网站（浙江金道律师事务所 童越律师）。
Bilingual (zh / en) professional website for Tong Yue, lawyer at Zhejiang Jindao Law Firm.

- 线上地址 / Live: https://tongyue-law.pages.dev
- 托管 / Hosting: Cloudflare Pages（境外节点，无需 ICP 备案）+ Pages Functions + Workers KV

## 结构 / Structure

| 路径 Path | 内容 |
|---|---|
| `/` · `/en/` | 首页 Home |
| `/practice/` · `/en/practice/` | 业务领域 Practice Areas |
| `/about/` · `/en/about/` | 关于我 About |
| `/contact/` · `/en/contact/` | 咨询预约 Booking (form) |
| `/privacy/` · `/en/privacy/` | 法律声明与隐私政策 Legal notice & privacy |
| `/admin/` | 留言查看（需令牌）Message viewer (token-protected, noindex) |

```
src/content.mjs       全部中英文文案（两种语言结构必须一致，构建时校验）
build.mjs             零依赖静态生成器 → dist/
scripts/audit.mjs     合规审计：禁用词、律师姓名与律所全称、免责声明、中英结构对等
functions/api/        表单接收（KV 存储，180 天自动过期）与留言管理接口
src/assets/           CSS / JS / 照片 / 图标
src/static/           _headers（安全头）、robots.txt
```

## 开发 / Development

```bash
npm install
npm run check        # build + compliance audit
npm run preview      # wrangler pages dev (local, with Functions)
npm run deploy       # build + audit + deploy to Cloudflare Pages
```

修改文案只需编辑 `src/content.mjs`。审计不通过时构建会以非零状态退出，不应部署。

## 合规要点 / Compliance

- 首页与每页页脚展示律师姓名与律所全称“浙江金道律师事务所”。
- 不使用国家名称类宣传字样、绝对化用语、比较宣传或胜诉率承诺（由 `scripts/audit.mjs` 强制检查）。
- 案例经验均已脱敏，并附“过往结果不预示未来”提示。
- 咨询表单仅为留言 / 预约，页面、复选框与提交成功提示均声明“提交不构成委托关系”；站点不含 AI 或自动答复。
- 表单数据仅存于 Cloudflare KV，180 天自动删除；不使用第三方统计。

## 绑定自定义域名 / Custom domain

1. 在 Cloudflare 注册或接入域名（如 `tongyuelaw.com`）。
2. Cloudflare Dashboard → Workers & Pages → `tongyue-law` → Custom domains → 添加域名，DNS 记录自动创建。
3. 以 `SITE_URL=https://你的域名 npm run deploy` 重新部署，使 canonical / sitemap 指向新域名。

## 留言管理 / Messages

访问 `/admin/`，输入部署时设置的 `ADMIN_TOKEN`（Pages secret）即可查看、删除留言。
更换令牌：`npx wrangler pages secret put ADMIN_TOKEN --project-name tongyue-law`。
