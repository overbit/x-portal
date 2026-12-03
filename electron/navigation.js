const navigationHosts = new Set(['www.xbox.com','xbox.com','play.xbox.com','login.live.com','account.live.com',
  'login.microsoftonline.com','account.microsoft.com','sisu.xboxlive.com'])
export function allowedNavigation(address) {
  try {
    const url = new URL(address)
    return url.protocol === 'https:' && !url.username && !url.password && !url.port && navigationHosts.has(url.hostname)
  } catch { return false }
}
export function gamePage(address) {
  try {
    const url = new URL(address)
    if (!allowedNavigation(address)) return false
    if (url.hostname === 'play.xbox.com') return /^\/(?:[a-z]{2}-[a-z]{2}\/)?remoteplay(?:\/|$)/i.test(url.pathname)
    return ['www.xbox.com','xbox.com'].includes(url.hostname)
      && /^\/(?:[a-z]{2}-[a-z]{2}\/)?play(?:\/|$)/i.test(url.pathname)
  } catch { return false }
}
// Never include URL paths, credentials, query parameters or fragments in diagnostics.
export function navigationOrigin(address) {
  try {
    const url = new URL(address)
    return ['https:','http:'].includes(url.protocol) ? url.origin : 'unknown'
  } catch { return 'unknown' }
}
export function navigationErrorCode(code) {
  return typeof code === 'string' && /^ERR_[A-Z0-9_]{1,80}$/.test(code) ? code : 'UNKNOWN'
}
export function guardNavigation(event,legacyUrl) {
  const address = event.url ?? legacyUrl
  if (!allowedNavigation(address)) {
    event.preventDefault()
    console.warn('[X Play] Blocked navigation',navigationOrigin(address))
  }
}
