import { defineConfig } from 'astro/config';
import { writeFileSync } from 'node:fs';

process.env.APP_BUILD_ID ||= process.env.GITHUB_SHA?.slice(0, 12) || String(Date.now());

// BASE_PATH is set by the GitHub Actions workflow (/<repo>); locally the site lives at /
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  output: 'static',
  // стили встроены в HTML: первый экран не ждёт отдельного файла
  build: { inlineStylesheets: 'always' },
  integrations: [{ name: 'build-version', hooks: { 'astro:build:done': ({ dir }) => writeFileSync(new URL('version.json', dir), JSON.stringify({ build: process.env.APP_BUILD_ID }) + '\n') } }],
  trailingSlash: 'ignore',
  vite: { define: { __APP_BUILD_ID__: JSON.stringify(process.env.APP_BUILD_ID) } },
});
