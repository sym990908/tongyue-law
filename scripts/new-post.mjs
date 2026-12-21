// Helper to scaffold paired bilingual Markdown blog drafts.
// Usage: npm run new-post -- my-article-slug
import { access, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const rawSlug = process.argv[2];
if (!rawSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawSlug)) {
  console.error('Usage: npm run new-post -- <kebab-case-slug>  (e.g. npm run new-post -- overseas-will-basics)');
  process.exit(1);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const today = new Date().toISOString().slice(0, 10);
const zhFile = join(ROOT, 'src', 'content', 'blog', 'zh', `${rawSlug}.md`);
const enFile = join(ROOT, 'src', 'content', 'blog', 'en', `${rawSlug}.md`);

for (const file of [zhFile, enFile]) {
  try {
    await access(file);
    console.error(`File already exists: ${file}`);
    process.exit(1);
  } catch {
    // OK: does not exist yet
  }
}

const zhTemplate = `---
title: "在这里填写中文标题"
description: "用一两句话概括文章主题，用于首页列表与搜索引擎摘要。"
pubDate: ${today}
category: cross-border
tags: ["涉外实务"]
translationKey: ${rawSlug}
draft: true
---

在这里撰写正文。可使用 \`##\` 和 \`###\` 分级标题，文章页会自动生成右侧目录。

## 一、核心背景

正文内容……

## 二、常见注意事项

- 要点一
- 要点二
`;

const enTemplate = `---
title: "English Title Here"
description: "One or two sentences summarising this article for the home list and search snippets."
pubDate: ${today}
category: cross-border
tags: ["cross-border-practice"]
translationKey: ${rawSlug}
draft: true
---

Write your article body here. Headings using \`##\` and \`###\` automatically populate the table of contents.

## 1. Background

Article text…

## 2. Practical Points to Note

- Point one
- Point two
`;

await writeFile(zhFile, zhTemplate, 'utf8');
await writeFile(enFile, enTemplate, 'utf8');
console.log(`Created bilingual draft pair:\n  - ${zhFile}\n  - ${enFile}\nSet "draft: false" (or remove draft) in both files when ready to publish.`);
