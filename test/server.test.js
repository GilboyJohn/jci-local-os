import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../server.js'
import { randomUUID } from 'node:crypto'
test('shared mode fails closed without keys', () =>
  assert.throws(() => createApp({ shared: true })))
test('session rotation, restricted access, conflict and input controls', async (t) => {
  const key = randomUUID(),
    server = createApp({ shared: true, keys: { '*': key } })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const call = (path, body, cookie = '', site = origin) =>
    fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin: site, 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(body),
    })
  const session = (r) => r.headers.get('set-cookie').split(';')[0]
  const r = await call('state'),
    guest = session(r)
  assert.match(r.headers.get('set-cookie'), /HttpOnly/)
  assert.equal((await r.json()).staff, false)
  assert.equal(
    (await call('login', { key }, guest, 'https://example.invalid')).status,
    403,
  )
  assert.equal((await call('login', { key: 'invalid' }, guest)).status, 403)
  const s = await call('login', { key }, guest),
    staff = session(s)
  assert.notEqual(staff, guest)
  assert.equal((await s.json()).staff, true)
  assert.equal(
    (await call('state', undefined, guest)).headers.get('cache-control'),
    'no-store',
  )
  assert.equal(
    (await call('action', { type: 'bad', values: {}, revision: 7 }, staff))
      .status,
    409,
  )
  assert.equal(
    (await call('action', { type: 'bad', values: {}, revision: 0 }, staff))
      .status,
    400,
  )
  assert.equal(
    (await call('action', { values: { text: 'a'.repeat(20000) } }, staff))
      .status,
    413,
  )
  await call('logout', {}, staff)
  assert.equal(
    (await (await call('state', undefined, staff)).json()).staff,
    false,
  )
  assert.equal((await fetch(origin + '/server.js')).status, 404)
})
