// sitemap, robots, llms.txt, CNAME и метатеги верификации
import { writeFileSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const SITE = new URL(process.env.SITE_URL || 'https://redgold.ru').href.replace(/\/$/, '')
const dist = 'dist'
const PROD = new URL(SITE).hostname.replace(/^www\./, '') === 'redgold.ru'
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}/</loc></url></urlset>\n`)
let robots = 'User-agent: *\nAllow: /\n'
if (PROD) {
  const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'YandexAdditional', 'YandexAdditionalBot']
  robots += '\n# ИИ-поиск и ассистенты: разрешены явно\n' + bots.map((b) => `User-agent: ${b}\nAllow: /\n`).join('\n')
}
writeFileSync(join(dist, 'robots.txt'), robots + `\nSitemap: ${SITE}/sitemap.xml\n`)
writeFileSync(join(dist, 'llms.txt'), readFileSync(join('scripts', 'llms.txt'), 'utf8').replaceAll('{{SITE}}', SITE))
if (process.env.CNAME) writeFileSync(join(dist, 'CNAME'), process.env.CNAME + '\n')
writeFileSync(join(dist, '.nojekyll'), '')
const metas = [['yandex-verification', process.env.YANDEX_VERIFICATION], ['google-site-verification', process.env.GOOGLE_VERIFICATION], ['msvalidate.01', process.env.BING_VERIFICATION]].filter(([, v]) => v)
if (metas.length) {
  const tags = metas.map(([n, v]) => `<meta name="${n}" content="${String(v).replace(/"/g, '')}">`).join('')
  const f = join(dist, 'index.html'); writeFileSync(f, readFileSync(f, 'utf8').replace('<head>', `<head>${tags}`))
}
console.log('postbuild: sitemap, robots, llms.txt', PROD ? '(prod, AI bots allowed)' : '(staging)')

