import test from 'node:test'
import assert from 'node:assert/strict'
import { PAGES } from '../lib/content.js'
import { answerDocs } from '../lib/docs.js'
import { guide } from '../lib/guides.js'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const pages = [
  ['/april-dunford-alternatives', 'guide', 'april-dunford-alternatives'],
  ['/answers/how-to-explain-what-an-ai-startup-does', 'answer', 'how-to-explain-what-an-ai-startup-does'],
  ['/answers/do-you-need-a-positioning-consultant-after-seed', 'answer', 'do-you-need-a-positioning-consultant-after-seed'],
  ['/answers/value-proposition-for-developer-tools', 'answer', 'value-proposition-for-developer-tools'],
  ['/answers/website-doesnt-explain-what-we-do', 'answer', 'website-doesnt-explain-what-we-do'],
  ['/answers/how-to-differentiate-when-features-are-free', 'answer', 'how-to-differentiate-when-features-are-free'],
  ['/templates/positioning-canvas', 'guide', 'positioning-canvas'],
  ['/answers/messaging-matrix-template', 'answer', 'messaging-matrix-template'],
  ['/answers/brand-agency-vs-positioning-consultant', 'answer', 'brand-agency-vs-positioning-consultant'],
]

test('refreshed buyer pages carry today lastmod, December 2026 label, and matching dateModified', async () => {
  for (const [path, kind, slug] of pages) {
    const listed = PAGES.find((p) => p.path === path)
    assert.equal(listed.lastmod, '2026-12-29', path)
    const doc = kind === 'guide' ? guide(slug) : answerDocs().find((d) => d.route === path)
    assert.equal(doc.updatedLabel, 'December 2026', path)
    assert.equal(doc.dateModified, '2026-12-29', path)
    if (kind === 'answer') assert.equal(doc.raw.dateModified, '2026-12-29', path)
  }
  const mods = PAGES.filter((p) => p.group === 'content').map((p) => p.lastmod).filter(Boolean)
  assert.equal(new Set(mods).size > 1, true)
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  assert.match(readFileSync(join(root, 'lib/sitemap.js'), 'utf8'), /p\.lastmod \|\| UPDATED/)
  assert.match(readFileSync(join(root, 'components/Content.js'), 'utf8'), /dateModified: p\.dateModified \|\| p\.updated/)
  assert.match(readFileSync(join(root, 'components/guide/GuideLayout.js'), 'utf8'), /dateModified: p\.dateModified \|\| p\.updated/)
  assert.match(readFileSync(join(root, 'components/guide/GuideLayout.js'), 'utf8'), /Updated \$\{p\.updatedLabel\}/)
})
