import { defineConfig } from 'astro/config';

const siteUrl = (process.env.SITE_URL || 'https://tongyue-law.pages.dev').replace(/\/$/, '');
const basePath = (process.env.BASE_PATH || '').replace(/\/$/, '');

export default defineConfig({
  site: siteUrl,
  base: basePath || '/',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  markdown: {
    shikiConfig: {
      theme: 'github-light',
    },
  },
});
