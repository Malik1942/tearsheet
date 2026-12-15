/** After `vite build`: gives every built-in sample its own dist/brick/<id>/index.html with its own title, description, canonical and words,
 *  links them from the home page's static text, and writes dist/sitemap.xml. Vercel serves those files before the catch-all rewrite.
 *  index.html holds the home page's head and its .static-intro block, which is hidden when JavaScript runs; sample pages reuse that block. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { SAMPLES } from '../src/fixtures/samples/index'
import { creditLine } from '../src/lib/brickLabels'
import { SITE_URL, sampleMeta, sentence, type PageMeta } from '../src/lib/seo'
import type { Brick } from '../src/lib/types'

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Replace exactly one piece of the template, or fail: a tag missing from index.html would otherwise ship the home page's value on every page. */
function swap(html: string, pattern: RegExp, value: string): string {
  if (!pattern.test(html)) throw new Error(`index.html has nothing matching ${pattern}`)
  return html.replace(pattern, (_, before: string, after: string) => `${before}${escape(value)}${after}`)
}

export function renderPage(template: string, meta: PageMeta, body: string): string {
  const url = new URL(meta.path, SITE_URL).href
  let html = swap(template, /(<title>)[^<]*(<\/title>)/, meta.title)
  html = swap(html, /(<link rel="canonical" href=")[^"]*(")/, url)
  html = swap(html, /(<meta property="og:url" content=")[^"]*(")/, url)
  for (const key of ['name="description"', 'property="og:description"', 'name="twitter:description"']) html = swap(html, new RegExp(`(<meta ${key} content=")[^"]*(")`), meta.description)
  for (const key of ['property="og:title"', 'name="twitter:title"']) html = swap(html, new RegExp(`(<meta ${key} content=")[^"]*(")`), meta.title)
  return intro(html, () => body)
}

/** Rewrite the inside of index.html's <main class="static-intro">. */
function intro(html: string, next: (inside: string) => string): string {
  const pattern = /(<main class="static-intro">)([\s\S]*?)(<\/main>)/
  if (!pattern.test(html)) throw new Error('index.html has no <main class="static-intro">')
  return html.replace(pattern, (_, open: string, inside: string, close: string) => `${open}${next(inside)}${close}`)
}

export const renderHome = (template: string): string => intro(template, inside => `${inside.trimEnd()}
        <h2>Sample photos</h2>
        <ul>
${SAMPLES.map(b => `          <li><a href="/brick/${b.id}">${escape(b.title!)}</a>, ${escape(creditLine(b))}</li>`).join('\n')}
        </ul>
      `)

export const sampleBody = (b: Brick): string => `
        <h1>${escape(b.title!)}</h1>
        <p>${escape(creditLine(b))}</p>
        <h2>Design rules Tearsheet read from this photo</h2>
        <ul>
${b.relations.map(r => `          <li>${escape(sentence(r.rule))}</li>`).join('\n')}
        </ul>
        <p><a href="/">Tearsheet</a> turns photos you like into design rules and product screens.</p>
      `

function build(dist: string) {
  const template = readFileSync(join(dist, 'index.html'), 'utf8')
  const pages = [{ path: '/', html: renderHome(template) }, ...SAMPLES.map(b => ({ path: sampleMeta(b).path, html: renderPage(template, sampleMeta(b), sampleBody(b)) }))]
  for (const { path, html } of pages) {
    const file = join(dist, path, 'index.html')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, html)
  }
  const urls = pages.map(p => `  <url><loc>${new URL(p.path, SITE_URL).href}</loc></url>`)
  writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
  console.log(`seo: ${pages.length} pages with their own text, and sitemap.xml`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) build('dist')
