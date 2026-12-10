import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bookHref } from '../lib/bookHref.js'

const CAL = 'https://cal.com/heyblake/positioning'
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const NEEDLE = 'https://cal.com/heyblake/positioning'

test('home booking link uses boundset, the home medium, and the default campaign', () => {
  const href = bookHref(CAL, { medium: '/' })
  assert.equal(href, `${CAL}?utm_source=boundset&utm_medium=home&utm_campaign=default`)
  assert.equal(new URL(href).searchParams.get('src'), null)
})

test('compare and answer links keep src and encode a lowercase campaign', () => {
  const href = bookHref(CAL, { src: 'compare-copywriter', medium: '/compare/positioning-sprint-vs-saas-copywriter' })
  assert.equal(href, `${CAL}?src=compare-copywriter&utm_source=boundset&utm_medium=compare-positioning-sprint-vs-saas-copywriter&utm_campaign=compare-copywriter`)

  const answers = bookHref(CAL, { src: 'AEO Question', medium: '/answers/Foo-Bar' })
  const url = new URL(answers)
  assert.equal(url.searchParams.get('src'), 'AEO Question')
  assert.equal(url.searchParams.get('utm_source'), 'boundset')
  assert.equal(url.searchParams.get('utm_medium'), 'answers-foo-bar')
  assert.equal(url.searchParams.get('utm_campaign'), 'aeo question')
  assert.equal(answers.includes(' '), false)
  assert.match(answers, /utm_campaign=aeo\+question/)
})

test('teardown links keep notes, collapse result urls, and can name the email campaign', () => {
  const notes = 'Teardown: attio.com'
  const href = bookHref(`${CAL}?notes=${encodeURIComponent(notes)}`, { src: 'teardown-result', medium: '/teardown/r/abc' })
  const url = new URL(href)
  assert.equal(`${url.origin}${url.pathname}`, CAL)
  assert.equal(url.searchParams.get('notes'), notes)
  assert.equal(url.searchParams.get('src'), 'teardown-result')
  assert.equal(url.searchParams.get('utm_source'), 'boundset')
  assert.equal(url.searchParams.get('utm_medium'), 'teardown')
  assert.equal(url.searchParams.get('utm_campaign'), 'teardown-result')
  assert.equal(href.includes(' '), false)
  assert.equal(href.split('?').length, 2)

  const email = bookHref(`${CAL}?notes=${encodeURIComponent(notes)}`, { medium: '/teardown', campaign: 'teardown-email' })
  const mailed = new URL(email)
  assert.equal(mailed.searchParams.get('src'), null)
  assert.equal(mailed.searchParams.get('utm_source'), 'boundset')
  assert.equal(mailed.searchParams.get('utm_medium'), 'teardown')
  assert.equal(mailed.searchParams.get('utm_campaign'), 'teardown-email')
  assert.equal(mailed.searchParams.get('notes'), notes)

  const page = new URL(bookHref(CAL, { src: 'teardown-page:Attio', medium: '/teardowns/attio' }))
  assert.equal(page.searchParams.get('src'), 'teardown-page:Attio')
  assert.equal(page.searchParams.get('utm_campaign'), 'teardown-page:attio')
  assert.equal(page.searchParams.get('utm_medium'), 'teardown')
})

function hasBookingUrl(line) {
  let i = 0
  while ((i = line.indexOf(NEEDLE, i)) !== -1) {
    const after = line[i + NEEDLE.length]
    if (after !== '-' && after !== '_') return true
    i += NEEDLE.length
  }
  return false
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === '.git') continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(js|jsx|mjs|md|mdx)$/.test(name)) out.push(p)
  }
  return out
}

test('no cal.com positioning link is missing utm_source', () => {
  const bad = []
  for (const file of walk(root)) {
    readFileSync(file, 'utf8').split('\n').forEach((line, n) => {
      if (!hasBookingUrl(line)) return
      const stripped = line
        .replaceAll(`'${NEEDLE}'`, '')
        .replaceAll(`"${NEEDLE}"`, '')
        .replaceAll(`\`${NEEDLE}\``, '')
      if (!hasBookingUrl(stripped)) return
      if (stripped.includes('BOOK_CALL_URL is ' + NEEDLE)) return
      if (stripped.includes('utm_source=')) return
      bad.push(`${relative(root, file)}:${n + 1}: ${line.trim()}`)
    })
  }
  assert.deepEqual(bad, [])
})
