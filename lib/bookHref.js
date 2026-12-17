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
