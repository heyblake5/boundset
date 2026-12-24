import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bookHref, pageMedium, mergeInboundParams, readInboundParams } from '../lib/bookHref.js'
import { guides, toMarkdown } from '../lib/guides.js'
import { answerDocs, compareDocs, msgDoc } from '../lib/docs.js'
import { costMarkdown } from '../lib/positioningCost.js'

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

test('answer close CTA books Cal.com with that page as utm_medium', () => {
  const route = '/answers/website-doesnt-explain-what-we-do'
  const doc = answerDocs().find((d) => d.route === route)
  const href = toMarkdown(doc).match(/\[Book a call\]\(([^)]+)\)/)[1]
  const url = new URL(href)
  assert.equal(href.startsWith(`${CAL}?`), true)
  assert.equal(`${url.origin}${url.pathname}`, CAL)
  assert.equal(url.searchParams.get('utm_source'), 'boundset')
  assert.equal(url.searchParams.get('utm_medium'), 'answers-website-doesnt-explain-what-we-do')
  assert.equal(url.searchParams.get('utm_medium'), pageMedium(route))
  assert.equal(url.searchParams.get('utm_campaign'), 'default')
  const layout = readFileSync(join(root, 'components/guide/GuideLayout.js'), 'utf8')
  assert.match(layout, /<BookingLink base=\{BOOK_CALL_URL\} medium=\{p\.route\} className=\{c\.btn\}>Book a call<\/BookingLink>/)
  assert.match(layout, /<BookingLink base=\{BOOK_CALL_URL\} src=\{b\.src\} medium=\{route\} className=\{c\.btn\}>/)
  assert.equal(layout.includes('href={BOOK}'), false)
})

test('no inbound params leaves the default booking link unchanged', () => {
  const href = bookHref(CAL, { medium: '/sprint' })
  assert.equal(mergeInboundParams(href, readInboundParams('')), href)
  assert.equal(mergeInboundParams(href, {}), href)
  assert.equal(href, `${CAL}?utm_source=boundset&utm_medium=sprint&utm_campaign=default`)
})

test('inbound Google Ads params override the channel and keep the page in utm_content', () => {
  const inbound = readInboundParams('?utm_source=google&utm_medium=cpc&utm_campaign=e28-positioning-sprint&utm_term=positioning+consultant&gclid=abc123')
  for (const medium of ['/sprint', '/april-dunford-alternatives']) {
    const href = mergeInboundParams(bookHref(CAL, { medium }), inbound)
    const url = new URL(href)
    assert.equal(url.searchParams.get('utm_source'), 'google')
    assert.equal(url.searchParams.get('utm_medium'), 'cpc')
    assert.equal(url.searchParams.get('utm_campaign'), 'e28-positioning-sprint')
    assert.equal(url.searchParams.get('utm_term'), 'positioning consultant')
    assert.equal(url.searchParams.get('gclid'), 'abc123')
    assert.equal(url.searchParams.get('utm_content'), pageMedium(medium))
  }
})

test('inbound referral params keep source and medium and store the page in utm_content', () => {
  const href = mergeInboundParams(bookHref(CAL, { medium: '/sprint' }), readInboundParams('?utm_source=founderword&utm_medium=referral'))
  const url = new URL(href)
  assert.equal(url.searchParams.get('utm_source'), 'founderword')
  assert.equal(url.searchParams.get('utm_medium'), 'referral')
  assert.equal(url.searchParams.get('utm_campaign'), 'default')
  assert.equal(url.searchParams.get('utm_content'), 'sprint')
})

test('inbound utm_content is kept and not replaced by the page slug', () => {
  const href = mergeInboundParams(bookHref(CAL, { medium: '/april-dunford-alternatives' }), readInboundParams('?utm_source=google&utm_content=hero-cta'))
  const url = new URL(href)
  assert.equal(url.searchParams.get('utm_source'), 'google')
  assert.equal(url.searchParams.get('utm_medium'), 'april-dunford-alternatives')
  assert.equal(url.searchParams.get('utm_content'), 'hero-cta')
})

test('guide, answer, compare, and template pages do not link bookings to /#book', () => {
  const docs = [...guides(), ...answerDocs(), ...compareDocs(), msgDoc()]
  for (const doc of docs) {
    const md = toMarkdown(doc)
    assert.equal(md.includes('/#book'), false, doc.route)
    const medium = pageMedium(doc.route)
    for (const match of md.matchAll(/\[(Book a call|Book a 15 minute call)\]\(([^)]+)\)/g)) {
      const url = new URL(match[2])
      assert.equal(`${url.origin}${url.pathname}`, CAL, `${doc.route} ${match[1]}`)
      assert.equal(url.searchParams.get('utm_source'), 'boundset', doc.route)
      assert.equal(url.searchParams.get('utm_medium'), medium, `${doc.route} ${match[1]}`)
    }
    if (doc.close) assert.match(md, /\[Book a call\]\(https:\/\/cal\.com\/heyblake\/positioning\?/, doc.route)
  }
  const cost = costMarkdown()
  assert.equal(cost.includes('/#book'), false)
  assert.match(cost, /https:\/\/boundset\.com\/sprint/)
  const costHref = cost.match(/\[Book a call\]\(([^)]+)\)/)[1]
  const costUrl = new URL(costHref)
  assert.equal(`${costUrl.origin}${costUrl.pathname}`, CAL)
  assert.equal(costUrl.searchParams.get('utm_source'), 'boundset')
  assert.equal(costUrl.searchParams.get('utm_medium'), 'positioning-cost')
  assert.equal(costUrl.searchParams.get('utm_medium'), pageMedium('/positioning-cost'))
  const costPage = readFileSync(join(root, 'app/positioning-cost/page.js'), 'utf8')
  assert.match(costPage, /<BookingLink base=\{BOOK_CALL_URL\} medium="\/positioning-cost" className=\{c\.btn\}>Book a call<\/BookingLink>/)
  assert.match(costPage, /href="\/sprint"/)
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
