import http from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID, timingSafeEqual } from 'node:crypto'
import { readFileSync, mkdirSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { extname } from 'node:path'
import { seed, project, apply } from './public/model.js'
import { Invalid, check } from './public/rules.js'
const folder = new URL('./public/', import.meta.url)
const headers = readFileSync(new URL('_headers', folder), 'utf8')
  .split('\n')
  .filter((s) => s.startsWith('  '))
const staticFiles = new Set(
  readdirSync(folder).filter((s) => !s.startsWith('_')),
)
const mime = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.woff2': 'font/woff2',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
}
function same(a, b) {
  const x = Buffer.from(String(a)),
    y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}
export function createApp({
  keys = {},
  file = ':memory:',
  origin,
  shared = false,
} = {}) {
  const entries = Object.entries(keys)
  if (
    shared &&
    (!entries.length ||
      entries.some(
        ([scope, key]) => !scope || typeof key !== 'string' || key.length < 32,
      ) ||
      new Set(Object.values(keys)).size !== entries.length)
  )
    throw Error('Configure distinct workspace keys of 32 or more characters.')
  const db = new DatabaseSync(file)
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  db.prepare('INSERT OR IGNORE INTO workspace VALUES (1, ?, 0)').run(
    JSON.stringify(seed(shared)),
  )
  const read = () => {
    const r = db.prepare('SELECT body,revision FROM workspace WHERE id=1').get()
    return { ...JSON.parse(r.body), revision: r.revision }
  }
  const counts = new Map()
  const server = http.createServer(async (req, res) => {
    for (const line of headers) {
      const k = line.indexOf(':')
      res.setHeader(line.slice(0, k).trim(), line.slice(k + 1).trim())
    }
    res.setHeader('Cache-Control', 'no-store')
    const send = (code, data) => {
      res.writeHead(code, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    }
    try {
      const path = req.url.split('?')[0]
      if (req.method === 'GET' && !path.startsWith('/api/')) {
        const name = path === '/' ? 'index.html' : path.slice(1)
        if (!staticFiles.has(name)) return send(404, { error: 'File missing' })
        let body = readFileSync(new URL(name, folder))
        if (name === 'index.html' && shared)
          body = body
            .toString()
            .replace('data-mode="demo"', 'data-mode="shared"')
            .replace(
              'Fictional demo · Use sample data only',
              'Shared evaluation · Synthetic data only',
            )
        res.writeHead(200, {
          'Content-Type': mime[extname(name)] || 'application/octet-stream',
        })
        res.end(body)
        return
      }
      if (!shared) return send(404, { error: 'Shared mode is off.' })
      if (
        !['/api/state', '/api/login', '/api/logout', '/api/action'].includes(
          path,
        )
      )
        return send(404, { error: 'Unknown endpoint.' })
      if (req.method !== (path === '/api/state' ? 'GET' : 'POST'))
        return send(405, { error: 'Method not allowed.' })
      const expected = origin || 'http://127.0.0.1:' + server.address().port
      if (
        req.headers.host !== new URL(expected).host ||
        req.headers['sec-fetch-site'] === 'cross-site' ||
        (req.method === 'POST' && req.headers.origin !== expected)
      )
        return send(403, { error: 'Origin rejected.' })
      const now = Date.now(),
        slot = Math.floor(now / 60000)
      if (slot !== server.slot) {
        counts.clear()
        server.slot = slot
        db.prepare('DELETE FROM sessions WHERE expires<=?').run(now)
      }
      const bucket =
        req.socket.remoteAddress + (path === '/api/login' ? 'login' : 'api')
      counts.set(bucket, (counts.get(bucket) || 0) + 1)
      if (counts.get(bucket) > (path === '/api/login' ? 12 : 300))
        return send(429, { error: 'Too many requests. Try again in a minute.' })
      let data = {}
      if (req.method === 'POST') {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json')
          return send(415, { error: 'Use JSON.' })
        const chunks = []
        let size = 0
        for await (const part of req) {
          size += part.length
          if (size > 16384) return send(413, { error: 'Request too large.' })
          chunks.push(part)
        }
        try {
          data = JSON.parse(Buffer.concat(chunks).toString())
        } catch {
          return send(400, { error: 'Malformed request.' })
        }
        check(
          data && typeof data === 'object' && !Array.isArray(data),
          'Invalid form.',
        )
      }
      const cookie = 'sid4184'
      const sid = (req.headers.cookie || '')
        .split(';')
        .map((s) => s.trim())
        .find((s) => s.startsWith(cookie + '='))
        ?.slice(cookie.length + 1)
      const prior =
        sid &&
        db
          .prepare(
            'SELECT subject,scope FROM sessions WHERE id=? AND expires>?',
          )
          .get(sid, now)
      let user = {
        id: prior?.subject || randomUUID(),
        scope: prior?.scope || '',
        staff: !!prior?.scope,
      }
      if (path === '/api/login') {
        const match = entries.find(
          ([, key]) => typeof data.key === 'string' && same(key, data.key),
        )
        if (!match)
          return send(403, { error: 'Workspace key was not accepted.' })
        user = { id: randomUUID(), scope: match[0], staff: true }
      }
      if (path === '/api/logout')
        user = { id: randomUUID(), scope: '', staff: false }
      if (!prior || path === '/api/login' || path === '/api/logout') {
        const id = randomUUID(),
          life = user.staff ? 28800 : 2592000
        if (prior) db.prepare('DELETE FROM sessions WHERE id=?').run(sid)
        db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(
          id,
          user.id,
          user.scope,
          now + life * 1000,
        )
        res.setHeader(
          'Set-Cookie',
          cookie +
            '=' +
            id +
            '; HttpOnly; Path=/; SameSite=Strict; Max-Age=' +
            life +
            (expected.startsWith('https:') ? '; Secure' : ''),
        )
      }
      if (path === '/api/action') {
        if (!prior)
          return send(401, { error: 'Session expired. Reload and try again.' })
        check(
          data.values &&
            typeof data.values === 'object' &&
            !Array.isArray(data.values),
          'Invalid input.',
        )
        db.exec('BEGIN IMMEDIATE')
        try {
          const state = read()
          if (state.revision !== data.revision) {
            db.exec('ROLLBACK')
            return send(409, {
              error: 'A newer version is available. Refresh and try again.',
            })
          }
          apply(state, data.type, data.values, user)
          db.prepare(
            'UPDATE workspace SET body=?,revision=revision+1 WHERE id=1',
          ).run(JSON.stringify(state))
          db.exec('COMMIT')
        } catch (err) {
          db.exec('ROLLBACK')
          throw err
        }
      }
      send(200, project(read(), user))
    } catch (err) {
      if (err instanceof Invalid) send(400, { error: err.message })
      else send(500, { error: 'Unable to complete the request.' })
    }
  })
  server.on('close', () => db.close())
  return server
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const port = Number(process.env.PORT || 4184),
    shared = process.env.SHARED === '1'
  if (shared) mkdirSync('data', { recursive: true, mode: 0o700 })
  createApp({
    shared,
    file: shared ? 'data/workspace.sqlite' : ':memory:',
    keys: JSON.parse(process.env.WORKSPACE_KEYS || '{}'),
    origin: process.env.APP_ORIGIN,
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
