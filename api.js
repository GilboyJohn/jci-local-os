import { seed, project, apply } from './public/model.js'
import { Invalid, check, str, pick } from './public/rules.js'
import { token, hash, passwordHash, equal } from './auth.js'
import { baseRole, staffRole, scopedRoles, locations, site } from './policy.js'

const sessionLife = 8 * 3600
const guest = { id: null, role: 'guest', scope: '', staff: false }
const active =
  'EXISTS (SELECT 1 FROM logins l JOIN accounts a ON a.id=l.account WHERE l.digest=? AND l.expires>? AND a.disabled=0 AND l.version=a.version)'
function account(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    scope: row.scope,
    staff: row.role === staffRole || row.role === 'admin',
    requestedRole: row.requested_role,
    requestedScope: row.requested_scope,
  }
}
function reply(data, status = 200, cookie) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  })
  if (cookie) headers.set('Set-Cookie', cookie)
  return new Response(JSON.stringify(data), { status, headers })
}
const fail = (status, error) => reply({ error }, status)
function object(value) {
  check(
    value && typeof value === 'object' && !Array.isArray(value),
    'Invalid form.',
  )
  return value
}
async function parse(request) {
  const reader = request.body?.getReader()
  check(reader, 'Missing form.')
  const data = new Uint8Array(16384)
  let length = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (length + value.length > data.length) {
      await reader.cancel()
      return null
    }
    data.set(value, length)
    length += value.length
  }
  try {
    return object(
      JSON.parse(new TextDecoder().decode(data.subarray(0, length))),
    )
  } catch {
    throw new Invalid('Malformed request.')
  }
}
function password(value) {
  check(
    typeof value === 'string' && [...value].length >= 15 && value.length <= 128,
    'Use 15 to 128 characters for your password.',
  )
  return value
}
const conflict = () =>
  fail(409, 'The record or your access changed. Refresh before trying again.')
const retry = () => fail(429, 'Too many attempts. Try again in a few minutes.')
const denied = () => fail(403, 'You do not have access to this operation.')
const authRequired = () => fail(401, 'Sign in again to continue.')
export async function handle(request, { db, origin, ip, pepper }) {
  try {
    const url = new URL(request.url)
    const route = url.pathname.slice(5)
    const write = request.method === 'POST'
    if (
      !url.pathname.startsWith('/api/') ||
      ![
        'state',
        'login',
        'register',
        'recover',
        'password',
        'logout',
        'request',
        'users',
        'access',
        'action',
      ].includes(route)
    )
      return fail(404, 'Unknown endpoint.')
    if (request.method !== (route === 'state' ? 'GET' : 'POST'))
      return fail(405, 'Method not allowed.')
    if (
      url.origin !== origin ||
      request.headers.get('sec-fetch-site') === 'cross-site' ||
      (write && request.headers.get('origin') !== origin)
    )
      return fail(403, 'Origin rejected.')
    if (
      write &&
      request.headers.get('content-type')?.split(';')[0] !== 'application/json'
    )
      return fail(415, 'Use JSON.')
    const data = write ? await parse(request) : {}
    if (!data) return fail(413, 'Request too large.')
    const now = Date.now()
    const stmt = (sql, ...args) =>
      args.length ? db.prepare(sql).bind(...args) : db.prepare(sql)
    const first = (...args) => stmt(...args).first()
    const run = (...args) => stmt(...args).run()
    const cookieName = origin.startsWith('https:') ? '__Host-' + site : site
    const cookie = (value) =>
      cookieName +
      '=' +
      value +
      '; HttpOnly; Path=/; SameSite=Strict; Max-Age=' +
      (value ? sessionLife : 0) +
      (origin.startsWith('https:') ? '; Secure' : '')
    const raw = (request.headers.get('cookie') || '')
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(cookieName + '='))
      ?.slice(cookieName.length + 1)
    const digest = raw && /^[a-f0-9]{64}$/.test(raw) ? await hash(raw) : ''
    const lookup = () =>
      first(
        'SELECT a.* FROM logins l JOIN accounts a ON a.id=l.account WHERE l.digest=? AND l.expires>? AND l.version=a.version AND a.disabled=0',
        digest,
        now,
      )
    const current = digest ? await lookup() : null
    const user = current ? account(current) : guest
    const read = async () => {
      const sql = 'SELECT body,revision FROM workspace WHERE id=1'
      let row = await first(sql)
      if (!row) {
        await run(
          'INSERT OR IGNORE INTO workspace VALUES(1,?,0)',
          JSON.stringify(seed(true)),
        )
        row = await first(sql)
      }
      return { ...JSON.parse(row.body), revision: row.revision }
    }
    const result = async (person, header, extra = {}, state = null) => {
      state ||= await read()
      return reply(
        {
          ...project(state, person),
          account: person.id ? person : null,
          access: person.id
            ? { baseRole, scopedRoles, locations: locations(state) }
            : null,
          ...extra,
        },
        200,
        header,
      )
    }
    async function throttle(topic, key, limit, minutes) {
      const span = minutes * 60000
      const until = (Math.floor(now / span) + 1) * span
      const bucket = await hash(JSON.stringify([topic, key, until]))
      const row = await first(
        'INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',
        bucket,
        until,
      )
      return row.hits <= limit
    }
    async function start(row, extra) {
      const next = token()
      await db.batch([
        stmt('DELETE FROM logins WHERE digest=? OR expires<=?', digest, now),
        stmt('DELETE FROM attempts WHERE expires<=?', now),
        stmt(
          'INSERT INTO logins VALUES(?,?,?,?)',
          await hash(next),
          row.id,
          row.version,
          now + sessionLife * 1000,
        ),
      ])
      return result(account(row), cookie(next), extra)
    }
    if (route === 'state') return await result(user)
    if (route === 'logout') {
      if (digest) await run('DELETE FROM logins WHERE digest=?', digest)
      return await result(guest, cookie(''))
    }
    if (['login', 'register', 'recover', 'password'].includes(route)) {
      const username =
        route === 'password'
          ? user.username
          : str(data.username, 32).toLowerCase()
      if (!username) return authRequired()
      check(
        /^[a-z0-9][a-z0-9._-]{2,31}$/.test(username),
        'Use 3 to 32 letters, numbers, dots, hyphens or underscores. Start with a letter or number.',
      )
      if (
        !(await throttle('ip', ip, 36, 5)) ||
        !(await throttle('account', username, 12, 5))
      )
        return retry()
      if (route === 'register') {
        if (!(await throttle('registration', ip, 10, 30))) return retry()
        const name = str(data.displayName, 55)
        const salt = token(),
          recovery = token()
        const verifier = await passwordHash(
          password(data.password),
          salt,
          pepper,
        )
        const row = await first(
          'INSERT INTO accounts(id,username,display_name,salt,verifier,recovery_hash,role,created_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(username) DO NOTHING RETURNING *',
          crypto.randomUUID(),
          username,
          name,
          salt,
          verifier,
          await hash(recovery),
          baseRole,
          now,
        )
        if (!row) return fail(409, 'Choose a different username.')
        return await start(row, { recovery })
      }
      const row = await first(
        'SELECT * FROM accounts WHERE username=?',
        username,
      )
      if (route === 'recover') {
        check(typeof data.code === 'string', 'Enter your recovery code.')
        if (
          !equal(await hash(data.code.trim()), row?.recovery_hash) ||
          row.disabled
        )
          return fail(403, 'Username or recovery code was not accepted.')
      } else {
        check(
          typeof data.password === 'string' && data.password.length <= 128,
          'Enter your password.',
        )
        const verifier = await passwordHash(
          data.password,
          row?.salt || token(),
          pepper,
        )
        if (!equal(verifier, row?.verifier) || row.disabled)
          return fail(403, 'Username or password was not accepted.')
        if (route === 'login') return await start(row)
        if (!current || current.version !== row.version) return authRequired()
      }
      const salt = token(),
        recovery = token()
      const changed = await first(
        'UPDATE accounts SET salt=?,verifier=?,recovery_hash=?,version=version+1 WHERE id=? AND version=? AND disabled=0 RETURNING *',
        salt,
        await passwordHash(password(data.newPassword), salt, pepper),
        await hash(recovery),
        row.id,
        row.version,
      )
      if (!changed) return conflict()
      return await start(changed, { recovery })
    }
    if (!current) return authRequired()
    if (route === 'users') {
      if (user.role !== 'admin') return denied()
      const q =
        typeof data.query === 'string'
          ? data.query.trim().toLowerCase().slice(0, 32)
          : ''
      const offset =
        Number.isSafeInteger(data.offset) && data.offset > 0 ? data.offset : 0
      const tab = pick(data.tab ?? 'all', [
        'all',
        'pending',
        'assigned',
        'suspended',
        'history',
      ])
      const counts = await first(`SELECT count(*) AS total,
        count(requested_role) AS pending,
        count(CASE WHEN disabled=1 THEN 1 END) AS suspended,
        count(CASE WHEN scope<>'' AND disabled=0 THEN 1 END) AS assigned
        FROM accounts`)
      if (tab === 'history') {
        const { results } = await stmt(
          `SELECT a.username AS reviewer, s.username AS subject,
          h.action,h.role,h.scope,h.at FROM access_history AS h
          LEFT JOIN accounts AS a ON a.id=h.actor
          LEFT JOIN accounts AS s ON s.id=h.subject
          WHERE ?='' OR instr(s.username,?)>0 OR instr(a.username,?)>0
          ORDER BY h.id DESC LIMIT 11 OFFSET ?`,
          q,
          q,
          q,
          offset,
        ).all()
        return reply({
          counts,
          history: results.slice(0, 10),
          more: results.length > 10,
        })
      }
      const { results } = await stmt(
        `SELECT id,username,display_name,role,scope,disabled,requested_role,requested_scope,version
        FROM accounts WHERE (instr(username,?)>0 OR instr(lower(display_name),?)>0)
        AND (?='all' OR (?='pending' AND requested_role IS NOT NULL)
          OR (?='assigned' AND scope<>'' AND disabled=0) OR (?='suspended' AND disabled=1))
        ORDER BY requested_role IS NOT NULL DESC, username LIMIT 11 OFFSET ?`,
        q,
        q,
        tab,
        tab,
        tab,
        tab,
        offset,
      ).all()
      return reply({
        counts,
        users: results
          .slice(0, 10)
          .map((row) => ({
            ...account(row),
            disabled: !!row.disabled,
            version: row.version,
          })),
        more: results.length > 10,
      })
    }
    if (!(await throttle('write', user.id, 60, 1))) return retry()
    const state = await read()
    function scoped() {
      pick(data.role, scopedRoles)
      check(
        locations(state).some((s) => s.id === data.scope && s.id !== '*'),
        'Choose a listed organization.',
      )
    }
    if (route === 'request') {
      if (user.role === 'admin') return denied()
      scoped()
      const updated = await first(
        'UPDATE accounts SET requested_role=?, requested_scope=? WHERE id=? AND version=? AND ' +
          active +
          ' RETURNING *',
        data.role,
        data.scope,
        user.id,
        current.version,
        digest,
        Date.now(),
      )
      if (!updated) return conflict()
      return await result(account(updated), undefined, {}, state)
    }
    if (route === 'access') {
      if (user.role !== 'admin' || data.id === user.id) return denied()
      const action = pick(data.action, [
        'assign',
        'decline',
        'suspend',
        'restore',
      ])
      const target = await first(
        'SELECT * FROM accounts WHERE id=?',
        str(data.id, 64),
      )
      if (!target || target.role === 'admin') return denied()
      if (
        target.version !== data.version ||
        target.requested_role !== data.requestedRole ||
        target.requested_scope !== data.requestedScope
      )
        return conflict()
      let { role, scope, disabled } = target
      if (action === 'assign') {
        if (disabled) return denied()
        if (data.role !== baseRole) scoped()
        role = data.role
        scope = role === baseRole ? '' : data.scope
      } else if (action === 'suspend' || action === 'restore') {
        disabled = action === 'suspend' ? 1 : 0
        role = baseRole
        scope = ''
      }
      const where =
        ' WHERE id=? AND version=? AND requested_role IS ? AND requested_scope IS ? AND ' +
        active
      const args = [
        target.id,
        target.version,
        target.requested_role,
        target.requested_scope,
        digest,
        Date.now(),
      ]
      const [, update] = await db.batch([
        stmt(
          'INSERT INTO access_history(actor,subject,action,role,scope,at) SELECT ?,id,?,?,?,? FROM accounts' +
            where,
          user.id,
          action,
          role,
          scope,
          now,
          ...args,
        ),
        stmt(
          'UPDATE accounts SET role=?,scope=?,disabled=?,requested_role=NULL,requested_scope=NULL,version=version+1' +
            where,
          role,
          scope,
          disabled,
          ...args,
        ),
      ])
      if (!update.meta.changes) return conflict()
      return reply({ ok: true })
    }
    object(data.values)
    if (state.revision !== data.revision) return conflict()
    const original = state.revision
    apply(state, data.type, data.values, user)
    state.revision = original + 1
    const body = JSON.stringify(state)
    if (new TextEncoder().encode(body).length > 1800000)
      return fail(507, 'Workspace full. Ask the operator to archive records.')
    const update = await run(
      'UPDATE workspace SET body=?,revision=revision+1 WHERE id=1 AND revision=? AND ' +
        active,
      body,
      original,
      digest,
      Date.now(),
    )
    if (!update.meta.changes) return conflict()
    return await result(user, undefined, {}, state)
  } catch (error) {
    if (error instanceof Invalid) return fail(400, error.message)
    return fail(500, 'Unable to complete the request.')
  }
}
