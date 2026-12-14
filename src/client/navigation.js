import { storageKey, sessionKey, profileKey } from '../navigation.js'

// The timeout starts at activation, independently of the age of the Windows entry.
export function takeTarget(page, now = Date.now()) {
  let pending
  try {
    const raw = page.sessionStorage.getItem(storageKey)
    page.sessionStorage.removeItem(storageKey)
    if (raw) pending = JSON.parse(raw)
  } catch { /* Legacy links also work with storage disabled. */ }

  const url = new URL(page.location.href)
  if (url.searchParams.has(sessionKey)) {
    const session = url.searchParams.get(sessionKey)
    const profile = url.searchParams.get(profileKey)
    url.searchParams.delete(sessionKey)
    url.searchParams.delete(profileKey)
    page.history.replaceState(page.history.state, '', url)
    if (session) return { session, profile } // Oldest links had no profile.
    return
  }

  if (!Number.isFinite(pending?.at) || pending.at > now || now - pending.at > 15 * 60_000 ||
      typeof pending.fragment !== 'string') return
  const params = new URLSearchParams(pending.fragment)
  const session = params.get(sessionKey)
  const profile = params.get(profileKey)
  if (session && profile && /^[0-9a-f]{16}$/.test(profile)) return { session, profile }
}

export function returnToSession(ctx, capability, page = globalThis) {
  const target = takeTarget(page)
  if (!target) return
  let verified = target.profile === null
  let attempts = 0
  const timer = page.setInterval(() => {
    if (++attempts >= 40) page.clearInterval(timer)
    if (!verified) return
    try {
      const workspace = ctx.get('uiWorkspace')
      const sessions = ctx.get('sessions')?.list?.getSnapshot()?.byId
      if (workspace && sessions && Object.hasOwn(sessions, target.session) && sessions[target.session]) {
        workspace.openSession(target.session)
        page.clearInterval(timer)
      }
    } catch { /* Retry while the initial workspace is loading. */ }
  }, 250)
  if (!verified) void capability.then(status => {
    verified = status?.profileId === target.profile
    if (!verified) page.clearInterval(timer)
  })
  return () => page.clearInterval(timer)
}
