import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../server.js'
import { open } from '../sqlite.js'
import { baseRole, staffRole } from '../policy.js'
import { onRequest } from '../functions/api/[[path]].js'

export async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'pwa-test-')),
    file = join(dir, 'state.sqlite')
  const server = createApp({ file })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const origin = 'http://127.0.0.1:' + server.address().port
  const db = open(file)
  t.after(async () => {
    await new Promise((r) => server.close(r))
    db.close()
    rmSync(dir, { recursive: true, force: true })
  })
  const call = (path, body, cookie = '', site = origin) =>
    fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin: site, 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(body),
    })
  const session = (r) => r.headers.get('set-cookie').split(';')[0]
  const joinUser = async (username) => {
    const creds = { username, password: randomUUID(), displayName: 'José Test' }
    const r = await call('register', {
      ...creds,
      role: 'admin',
      scope: '*',
      staff: true,
    })
    assert.equal(r.status, 200)
    const body = await r.json()
    assert.equal(body.account.role, baseRole)
    assert.equal(body.staff, false)
    return { creds, cookie: session(r), body }
  }
  return { call, session, joinUser, db, origin }
}
test('registration, scoped approval, revocation, admin isolation and audit', async (t) => {
  const { call, session, joinUser, db } = await fixture(t)
  const a = await joinUser('tester'),
    b = await joinUser('operator')
  assert.equal(
    (await call('register', { ...a.creds, username: 'TESTER' })).status,
    409,
  )
  assert.equal((await call('access', { role: 'admin' }, a.cookie)).status, 403)
  assert.equal((await call('users', {}, a.cookie)).status, 403)
  assert.equal(
    (await call('request', { role: staffRole, scope: '*' }, a.cookie)).status,
    400,
  )
  const scope = a.body.access.locations[0].id
  const request = { role: staffRole, scope }
  assert.equal((await call('request', request, a.cookie)).status, 200)
  db.prepare(
    "UPDATE accounts SET role='admin',scope='*',version=version+1 WHERE id=?",
  )
    .bind(b.body.account.id)
    .run()
  const admin = session(await call('login', b.creds))
  const list = async () =>
    (await (await call('users', { query: 'tester' }, admin)).json()).users[0]
  const directory = async (tab, query = '') =>
    (await call('users', { tab, query }, admin)).json()
  assert.equal((await call('users', { tab: 'history' }, a.cookie)).status, 403)
  assert.equal((await call('users', { tab: 'other' }, admin)).status, 400)
  const pending = await directory('pending')
  assert.equal(pending.counts.pending, 1)
  assert.equal(pending.users.length, 1)
  assert.equal(pending.users[0].id, a.body.account.id)
  assert.equal((await directory('all', 'José')).users.length, 2)
  const info = await list()
  assert.equal(info.requestedScope, scope)
  assert.ok(!JSON.stringify(info).includes('verifier'))
  const grant = { ...info, ...request, action: 'assign' }
  assert.equal(
    (await call('access', { ...grant, role: 'admin' }, admin)).status,
    400,
  )
  assert.equal((await call('access', grant, admin)).status, 200)
  assert.equal((await call('access', grant, admin)).status, 409)
  assert.equal((await call('action', {}, a.cookie)).status, 401)
  assert.equal((await directory('assigned')).users.length, 2)
  assert.equal((await directory('pending')).users.length, 0)
  const history = await directory('history', 'tester')
  assert.equal(history.history[0].reviewer, 'operator')
  assert.equal(history.history[0].action, 'assign')
  assert.deepEqual(Object.keys(history.history[0]).sort(), [
    'action',
    'at',
    'reviewer',
    'role',
    'scope',
    'subject',
  ])
  const promoted = await call('login', a.creds)
  const staff = await promoted.json()
  assert.equal(staff.staff, true)
  assert.equal(staff.account.scope, scope)
  assert.equal(staff.account.id, a.body.account.id)
  assert.equal(
    (await call('access', { ...(await list()), action: 'suspend' }, admin))
      .status,
    200,
  )
  assert.equal((await directory('suspended')).users.length, 1)
  assert.equal((await call('login', a.creds)).status, 403)
  assert.equal(
    (await (await call('state', undefined, session(promoted))).json()).account,
    null,
  )
  assert.equal(
    db.prepare('SELECT count(*) AS n FROM access_history').first().n,
    2,
  )
  assert.equal(
    (await call('access', { ...(await list()), action: 'restore' }, admin))
      .status,
    200,
  )
  assert.equal(
    (await (await call('login', a.creds)).json()).account.role,
    baseRole,
  )
})
test('password change and single-use recovery invalidate existing sessions', async (t) => {
  const { joinUser, call, session, db } = await fixture(t)
  const { creds, cookie, body } = await joinUser('change')
  const fresh = randomUUID()
  assert.equal(
    (
      await call(
        'password',
        { password: randomUUID(), newPassword: fresh },
        cookie,
      )
    ).status,
    403,
  )
  const changed = await call(
    'password',
    { password: creds.password, newPassword: fresh },
    cookie,
  )
  assert.equal(changed.status, 200)
  const code = (await changed.json()).recovery
  assert.notEqual(body.recovery, code)
  assert.equal((await call('action', {}, cookie)).status, 401)
  assert.equal((await call('login', creds)).status, 403)
  const reset = { code, username: creds.username, newPassword: randomUUID() }
  const recovered = await call('recover', reset)
  assert.equal(recovered.status, 200)
  assert.equal((await call('recover', reset)).status, 403)
  assert.equal((await call('action', {}, session(changed))).status, 401)
  const row = db.prepare('SELECT * FROM accounts').first()
  assert.ok(!JSON.stringify(row).includes(reset.newPassword))
  assert.ok(!JSON.stringify(row).includes(code))
  assert.equal((await call('logout', {}, session(recovered))).status, 200)
  assert.equal((await call('action', {}, session(recovered))).status, 401)
})
test('session cookie, guest projection, origins, size limits, throttle and conflict', async (t) => {
  const { call, joinUser, origin, db } = await fixture(t)
  assert.equal((await call('action', {})).status, 401)
  assert.equal((await call('state')).headers.get('set-cookie'), null)
  assert.equal(
    (await call('register', {}, '', 'https://example.invalid')).status,
    403,
  )
  assert.equal(
    (await call('register', { username: 'test', password: 'tiny' })).status,
    400,
  )
  const a = await joinUser('caller')
  assert.equal(
    (await call('action', { type: 'bad', values: {}, revision: 7 }, a.cookie))
      .status,
    409,
  )
  assert.equal(
    (await call('action', { values: { text: 'a'.repeat(20000) } }, a.cookie))
      .status,
    413,
  )
  const login = await call('login', a.creds, a.cookie)
  assert.match(login.headers.get('set-cookie'), /HttpOnly.*SameSite=Strict/)
  assert.match(login.headers.get('cache-control'), /no-store/)
  assert.equal((await call('action', {}, a.cookie)).status, 401)
  assert.ok(
    !JSON.stringify(db.prepare('SELECT * FROM logins').all()).includes(
      a.cookie.split('=')[1],
    ),
  )
  assert.equal((await fetch(origin + '/server.js')).status, 404)
  for (let i = 0; i < 12; i++) await call('login', { username: 'attempt' })
  assert.equal((await call('login', { username: 'attempt' })).status, 429)
})
test('Pages binding, protected origin and secure cookie', async (t) => {
  const db = open(':memory:')
  t.after(() => db.close())
  const origin = 'https://preview.example'
  const env = { DB: db, APP_ORIGIN: origin, PASSWORD_PEPPER: randomUUID() }
  const request = () =>
    new Request(origin + '/api/register', {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'test',
        displayName: 'Guest',
        password: randomUUID(),
      }),
    })
  assert.equal((await onRequest({ env: {}, request: request() })).status, 503)
  assert.equal(
    (
      await onRequest({
        env: { ...env, APP_ORIGIN: 'https://other.example' },
        request: request(),
      })
    ).status,
    403,
  )
  const r = await onRequest({ env, request: request() })
  assert.equal(r.status, 200)
  assert.match(r.headers.get('set-cookie'), /^__Host-.*; Secure/)
})
