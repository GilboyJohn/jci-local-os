import http from 'node:http'
import { readFileSync, mkdirSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { extname } from 'node:path'
import { open } from './sqlite.js'
import { handle } from './api.js'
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
export function createApp({ file = ':memory:', origin, shared = true } = {}) {
  const db = shared ? open(file) : null
  const server = http.createServer(async (req, res) => {
    try {
      for (const line of headers) {
        const k = line.indexOf(':')
        res.setHeader(line.slice(0, k).trim(), line.slice(k + 1).trim())
      }
      res.setHeader('Cache-Control', 'no-store')
      const path = req.url.split('?')[0]
      const expected = origin || 'http://127.0.0.1:' + server.address().port
      if (
        req.headers.host !== new URL(expected).host ||
        !path.startsWith('/') ||
        path.startsWith('//') ||
        path.includes('\\')
      ) {
        res.writeHead(403)
        return res.end()
      }
      if (shared && path.startsWith('/api/')) {
        const init = { method: req.method, headers: req.headers }
        if (req.method === 'POST')
          Object.assign(init, { body: req, duplex: 'half' })
        const response = await handle(new Request(expected + path, init), {
          db,
          origin: expected,
          ip: req.socket.remoteAddress,
        })
        res.writeHead(response.status, Object.fromEntries(response.headers))
        return res.end(await response.text())
      }
      const name = path === '/' ? 'index.html' : path.slice(1)
      if (req.method !== 'GET' || !staticFiles.has(name)) {
        res.writeHead(404)
        return res.end()
      }
      let body = readFileSync(new URL(name, folder))
      if (name === 'index.html' && !shared)
        body = body
          .toString()
          .replace('data-mode="shared"', 'data-mode="demo"')
          .replace(
            'Shared staging · Fictional data only',
            'Offline demo · Fictional data only',
          )
      res.writeHead(200, {
        'Content-Type': mime[extname(name)] || 'application/octet-stream',
      })
      res.end(body)
    } catch {
      if (!res.headersSent) res.writeHead(500)
      res.end()
    }
  })
  server.on('close', () => db?.close())
  return server
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const port = Number(process.env.PORT || 4184)
  const shared = process.env.DEMO !== '1'
  if (shared) mkdirSync('data', { recursive: true, mode: 0o700 })
  createApp({
    shared,
    file: 'data/workspace.sqlite',
    origin: process.env.APP_ORIGIN,
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
