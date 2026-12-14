import { createHash } from 'node:crypto'
import { storageKey } from '../navigation.js'

// Same response for every request. No DSH state, credentials or user-controlled HTML.
const script = `try {
  sessionStorage.setItem('${storageKey}', JSON.stringify({ at: Date.now(), fragment: location.hash.slice(1) }))
} catch {}
location.replace('/')`
const hash = createHash('sha256').update(script).digest('base64')
const html = `<!doctype html><meta charset="utf-8"><script>${script}</script>`

export function landing(req, res) {
  if (req.method !== 'GET') { res.writeHead(405, { allow: 'GET' }); res.end(); return }
  res.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer',
    'content-security-policy': `default-src 'none'; script-src 'sha256-${hash}'; frame-ancestors 'none'; base-uri 'none'`,
  })
  res.end(html)
}
