import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { createHash } from 'node:crypto'
import { landing } from '../src/host/landing.js'
import { nativeToast } from '../src/host/windows-toast.js'
import { returnToSession, takeTarget } from '../src/client/navigation.js'
import { storageKey } from '../src/navigation.js'

const origin = 'http://localhost:3080'
const session = '会话 & # + ?'
const toast = nativeToast({ id: '1', kind: 'completion', sessionId: session }, origin, 'web', {})
const profile = toast.group

function activate(url = toast.url) {
  const storage = new Map()
  const page = {
    location: { hash: new URL(url).hash, replace(path) { this.href = new URL(path, origin).href } },
    sessionStorage: {
      setItem: (key, value) => storage.set(key, value),
      getItem: key => storage.get(key),
      removeItem: key => storage.delete(key),
    },
    setInterval(fn) { page.tick = fn; return 1 },
    clearInterval() { delete page.tick },
  }
  let headers
  landing({ method: 'GET', url }, {
    writeHead(status, values) { assert.equal(status, 200); headers = values },
    end(body) {
      assert.ok(!body.includes(profile))
      const script = body.match(/<script>([^]*?)<\/script>/)[1]
      const hash = createHash('sha256').update(script).digest('base64')
      assert.ok(headers['content-security-policy'].includes(`'sha256-${hash}'`))
      runInNewContext(script, page)
    },
  })
  assert.equal(page.location.href, origin + '/')
  return page
}

test('a history link survives independent activations, with one handoff per tab', () => {
  for (const page of [activate(), activate()]) {
    assert.deepEqual(takeTarget(page), { session, profile })
    assert.equal(takeTarget(page), undefined)
  }
})

test('expired, corrupt and unscoped handoffs cannot navigate', () => {
  assert.equal(takeTarget(activate(), Date.now() + 16 * 60_000), undefined)
  const page = activate()
  page.sessionStorage.setItem(storageKey, '{')
  assert.equal(takeTarget(page), undefined)
  assert.equal(takeTarget(activate(origin + '/#dsh-notify-session=other')), undefined)
})

test('legacy parameters take precedence and leave unrelated URL state intact', () => {
  for (const id of [null, profile]) {
    const page = activate()
    page.location.href = origin + '/?keep=1&dsh-notify-session=old' + (id ? '&dsh-notify-profile=' + id : '') + '#keep'
    page.history = { state: 1, replaceState(state, _, url) {
      assert.equal(state, 1)
      assert.equal(url.href, origin + '/?keep=1#keep')
    } }
    assert.deepEqual(takeTarget(page), { session: 'old', profile: id })
    assert.equal(page.sessionStorage.getItem(storageKey), undefined)
  }
})

test('navigation waits for owner profile and session, then stops on success or mismatch', async () => {
  for (const status of [null, { profileId: 'other' }, { profileId: profile }]) {
    const opened = []
    const byId = {}
    const ctx = { get: key => key === 'sessions' ? { list: { getSnapshot: () => ({ byId }) } }
      : { openSession: id => opened.push(id) } }
    const page = activate()
    returnToSession(ctx, Promise.resolve(status), page)
    page.tick()
    await Promise.resolve()
    page.tick?.()
    assert.deepEqual(opened, [])
    byId[session] = {}
    page.tick?.()
    assert.deepEqual(opened, status?.profileId === profile ? [session] : [])
    assert.equal(page.tick, undefined)
  }
})

test('missing sessions do not change the workspace or wait indefinitely', async () => {
  const page = activate()
  const opened = []
  const ctx = { get: key => key === 'sessions' ? { list: { getSnapshot: () => ({ byId: {} }) } }
    : { openSession: id => opened.push(id) } }
  returnToSession(ctx, Promise.resolve({ profileId: profile }), page)
  await Promise.resolve()
  for (let i = 0; i < 40; i++) page.tick()
  assert.equal(page.tick, undefined)
  assert.deepEqual(opened, [])
})
