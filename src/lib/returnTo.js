// "Return to where you were" after signing in or signing up.
//
// A visitor who taps "Book now" is sent to the login page with the page they
// wanted in `?next=`. The value is also kept in sessionStorage so it survives
// the trip through Google sign-in or the email confirmation page. It is only
// ever used as an in-app path, never as a full web address, so it cannot be
// used to send someone to another website.

const KEY = 'haildepot_next'
const MAX_AGE_MS = 30 * 60 * 1000

const DASHBOARD_ROUTES = {
  customer: '/dashboard/customer',
  tradesperson: '/dashboard/tradesperson',
}

// Pages that make no sense as a destination after signing in.
const BLOCKED_PREFIXES = ['/login', '/register', '/onboarding', '/auth']

export function safeNext(value) {
  if (typeof value !== 'string') return ''
  const path = value.trim()

  if (!path.startsWith('/') || path.startsWith('//')) return ''
  if (path.includes('\\') || /[\u0000-\u001f]/.test(path)) return ''
  if (BLOCKED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`) || path.startsWith(`${prefix}?`))) {
    return ''
  }

  return path.slice(0, 300)
}

export function rememberNext(value) {
  const path = safeNext(value)
  if (!path) return
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ path, savedAt: Date.now() }))
  } catch {
    // Storage can be unavailable (private mode); the redirect is a nicety.
  }
}

// Reads and clears the remembered page.
export function takeNext() {
  try {
    const raw = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    if (!raw) return ''
    const saved = JSON.parse(raw)
    if (!saved || Date.now() - saved.savedAt > MAX_AGE_MS) return ''
    return safeNext(saved.path)
  } catch {
    return ''
  }
}

export function loginHref(next) {
  const path = safeNext(next)
  return path ? `/login?next=${encodeURIComponent(path)}` : '/login'
}

export function registerHref(next, role) {
  const params = new URLSearchParams()
  const path = safeNext(next)
  if (path) params.set('next', path)
  if (role) params.set('role', role)
  const query = params.toString()
  return query ? `/register?${query}` : '/register'
}

export function dashboardFor(role) {
  return DASHBOARD_ROUTES[role] || ''
}

// Where to send a user who has just finished signing in: the page they were
// trying to reach, otherwise Explore (the home page). Their dashboard is one
// tap away on the Profile tab.
export function resolveDestination(role) {
  const own = DASHBOARD_ROUTES[role] || ''
  const next = takeNext()

  if (!next) return '/'

  // Never send someone to the other role's dashboard.
  const otherDashboards = Object.values(DASHBOARD_ROUTES).filter((route) => route !== own)
  if (otherDashboards.some((route) => next === route || next.startsWith(`${route}/`))) {
    return '/'
  }

  return next
}

export function readNextFromUrl() {
  if (typeof window === 'undefined') return ''
  return safeNext(new URLSearchParams(window.location.search).get('next') || '')
}
