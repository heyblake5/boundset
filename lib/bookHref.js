// Query params on an absolute URL. The base may already include a query string.
export function withParams(base, params) {
  const url = new URL(base)
  for (const [key, value] of Object.entries(params)) if (value != null) url.searchParams.set(key, value)
  return url.toString()
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

// utm_medium: home, sprint, answers-<slug>, compare-<slug>, teardown, or the path joined with hyphens.
export function pageMedium(pathname) {
  if (pathname == null || pathname === '') return 'default'
  const path = String(pathname).split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  if (path === '/') return 'home'
  const parts = path.split('/').filter(Boolean).map(slug).filter(Boolean)
  if (!parts.length) return 'default'
  const [head, second] = parts
  if ((head === 'answers' || head === 'compare') && second) return `${head}-${second}`
  if (head === 'teardown' || head === 'teardowns') return 'teardown'
  return parts.join('-')
}

export const INBOUND_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid']
const INBOUND_STORE = 'boundset_inbound_utm'

// Read the six inbound attribution params. Empty values are ignored.
export function readInboundParams(search) {
  const raw = String(search || '')
  const params = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw)
  const inbound = {}
  for (const key of INBOUND_KEYS) {
    const value = params.get(key)
    if (value) inbound[key] = value
  }
  return inbound
}

// Keep the page's own booking tags unless the visitor arrived with inbound attribution.
// When they did, the page slug moves to utm_content unless inbound already set utm_content.
export function mergeInboundParams(href, inbound) {
  if (!inbound || !INBOUND_KEYS.some((key) => inbound[key])) return href
  const url = new URL(href)
  const page = url.searchParams.get('utm_medium')
  if (inbound.utm_content) url.searchParams.set('utm_content', inbound.utm_content)
  else if (page) url.searchParams.set('utm_content', page)
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'gclid']) {
    if (inbound[key]) url.searchParams.set(key, inbound[key])
  }
  return url.toString()
}

// Save landing attribution for the session so a later page can still pass it to Cal.com.
export function captureAndGetInboundParams() {
  try {
    const fromUrl = readInboundParams(window.location.search)
    if (Object.keys(fromUrl).length) {
      sessionStorage.setItem(INBOUND_STORE, JSON.stringify(fromUrl))
      return fromUrl
    }
    const saved = sessionStorage.getItem(INBOUND_STORE)
    if (!saved) return {}
    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object') return {}
    const inbound = {}
    for (const key of INBOUND_KEYS) if (parsed[key]) inbound[key] = String(parsed[key])
    return inbound
  } catch {
    return {}
  }
}

// Booking URL. src stays on the query (Plausible still gets it as a click prop).
// utm_source is always boundset. utm_campaign is the src, or campaign, or "default".
export function bookHref(base, { src, medium, campaign } = {}) {
  const params = {}
  if (src != null && src !== '') params.src = src
  const camp = campaign != null && campaign !== '' ? campaign : (params.src || 'default')
  const path = medium == null || medium === '' ? '/default' : (String(medium).startsWith('/') ? String(medium) : `/${medium}`)
  params.utm_source = 'boundset'
  params.utm_medium = pageMedium(path)
  params.utm_campaign = String(camp).toLowerCase()
  return withParams(base, params)
}
