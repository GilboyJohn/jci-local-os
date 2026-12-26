import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../server.js'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

test('the CDN must leave the public startup module and offline shell intact', () => {
  const read = (file) =>
    readFileSync(new URL('../public/' + file, import.meta.url), 'utf8')
  const manifest = JSON.parse(read('manifest.webmanifest'))
  assert.equal(manifest.display, 'standalone')
  assert.equal(manifest.start_url, '/')
  for (const entry of manifest.shortcuts) {
    assert.match(entry.url, /^\/#\d+$/)
    assert.ok(entry.name)
  }
  assert.match(read('index.html'), /id="install-app"/)
  assert.match(read('sw.js'), /\/experience\.js/)
  assert.match(
    read('index.html'),
    /<script data-cfasync="false" type="module" src="\/app.js">/,
  )
  assert.match(
    read('_headers'),
    /Cache-Control: public, no-cache, no-transform/,
  )
  assert.doesNotMatch(read('_headers'), /unsafe-inline|unsafe-eval/)
})

test('offline shell is complete, same-origin and excludes API records', async (t) => {
  const server = createApp({ shared: false })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const events = {}
  let urls
  runInNewContext(
    readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'),
    {
      self: { addEventListener: (name, handler) => (events[name] = handler) },
      caches: {
        open: async () => ({
          addAll: (list) => {
            urls = list
          },
        }),
      },
    },
  )
  let ready
  events.install({
    waitUntil: (promise) => {
      ready = promise
    },
  })
  await ready
  assert.ok(urls.includes('/manifest.webmanifest') && urls.includes('/'))
  for (const path of urls) {
    assert.match(path, /^\/(?!\/|api)/)
    const response = await fetch(origin + path)
    assert.equal(response.status, 200, path)
    assert.match(
      response.headers.get('content-security-policy'),
      /frame-ancestors 'none'/,
    )
    if (path === '/') assert.match(await response.text(), /data-mode="demo"/)
    else assert.ok((await response.arrayBuffer()).byteLength > 0)
  }
  assert.equal((await fetch(origin + '/api/state')).status, 404)
})
