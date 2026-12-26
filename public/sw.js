const cacheName = 'jci-local-os-v4'
const shell = [
  '/',
  '/tokens.css',
  '/style.css',
  '/workspace.css',
  '/app.js',
  '/experience.js',
  '/account.js',
  '/views.js',
  '/icons.js',
  '/model.js',
  '/rules.js',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/body.woff2',
  '/display.woff2',
  '/art.js',
]
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(cacheName).then((c) => c.addAll(shell))),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('jci-local-os-') && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (
    event.request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.search ||
    !shell.includes(url.pathname)
  )
    return
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request)),
  )
})
