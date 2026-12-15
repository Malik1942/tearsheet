/** The pages scripts/build-seo.ts writes: each has its own title and words, and a missing tag fails the build. Run: npm test */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SAMPLES } from '../src/fixtures/samples/index.ts'
import { HOME_TITLE, sampleMeta, titleFor } from '../src/lib/seo.ts'
import { renderHome, renderPage, sampleBody } from './build-seo.ts'

const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8')

describe('search pages', () => {
  it('gives every page its own title and description', () => {
    const metas = SAMPLES.map(sampleMeta)
    assert.equal(new Set([HOME_TITLE, ...metas.map(m => m.title)]).size, metas.length + 1)
    assert.equal(new Set(metas.map(m => m.description)).size, metas.length)
  })
  it('writes a sample page with its own head and rules', () => {
    const b = SAMPLES[0], html = renderPage(template, sampleMeta(b), sampleBody(b))
    assert.ok(html.includes(`<link rel="canonical" href="https://tearsheet.malikzhang.com/brick/${b.id}"`))
    assert.ok(html.includes(`<title>Design rules read from ${b.title} | `))
    assert.equal(html.split('<li>').length - 1, b.relations.length)
    assert.ok(!html.includes('How it works'))
  })
  it('keeps the home title the same as index.html', () => {
    assert.ok(template.includes(`<title>${HOME_TITLE}</title>`))
  })
  it('links every sample from the home page', () => {
    for (const b of SAMPLES) assert.ok(renderHome(template).includes(`href="/brick/${b.id}"`), b.id)
  })
  it('fails when the template has lost a tag', () => {
    assert.throws(() => renderPage(template.replace(/<link rel="canonical"[^>]*>/, ''), sampleMeta(SAMPLES[0]), ''), /canonical/)
  })
  it('finds a sample with or without a trailing slash', () => {
    for (const end of ['', '/']) assert.equal(titleFor(`/brick/${SAMPLES[0].id}${end}`), sampleMeta(SAMPLES[0]).title)
  })
  it('keeps the site title for a saved photo and for the other screens', () => {
    assert.equal(titleFor('/brick/my-own-photo'), HOME_TITLE)
    assert.equal(titleFor('/make'), HOME_TITLE)
  })
})
