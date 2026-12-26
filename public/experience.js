import { ui, modal, e, btn } from './app.js'

const marks = {
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  install:
    '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  admin:
    '<path d="M12 2 3.5 5.5v6c0 5 4 8.5 8.5 10.5 4.5-2 8.5-5.5 8.5-10.5v-6z"/><path d="m8.5 12 2.5 2.5 5-5"/>',
  offline:
    '<path d="M3 3 21 21M2 9c1-1 2-2 4-2.5M10 5q7-1 12 4M5 13q3-3 7-3m4 1q2 .5 3 2m-11 4q4-4 8 0M12 21h.01"/>',
}
const mark = (key, size = 20) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  marks[key] +
  '</svg>'
let promptEvent
const install = document.querySelector('#install-app')
const mode = matchMedia('(display-mode: standalone)')
function syncInstall() {
  install.hidden = mode.matches || navigator.standalone === true
  install.innerHTML = mark('install') + '<span>Install</span>'
}
syncInstall()
mode.addEventListener?.('change', syncInstall)
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  promptEvent = event
  syncInstall()
})
addEventListener('appinstalled', () => {
  promptEvent = null
  install.hidden = true
})
install.addEventListener('click', async () => {
  if (promptEvent) {
    const event = promptEvent
    promptEvent = null
    try {
      await event.prompt()
      return
    } catch {
      /* show the manual steps */
    }
  }
  modal(
    'Install ' + e(document.body.dataset.name),
    '<div class="install-steps"><h2>iPhone or iPad</h2><p>Open this page in Safari. Choose Share, then Add to Home Screen.</p><h2>Android or desktop</h2><p>Open the browser menu and look for Install app or Add to Home screen. If neither is available, bookmark this page.</p><small>The app shell can open offline. Sign in and manage shared records while connected.</small></div>',
  )
})
export function updateTools(adminPage) {
  const user = ui.data.account
  const account = document.querySelector('#account')
  const link = document.querySelector('#admin-link')
  link.hidden = user?.role !== 'admin'
  link.innerHTML = mark('admin') + '<span>Access</span>'
  if (adminPage) link.setAttribute('aria-current', 'page')
  else link.removeAttribute('aria-current')
  const label = ui.shared ? (user ? 'Account' : 'Sign in') : 'Demo'
  account.innerHTML =
    (user
      ? '<span class="user-monogram" aria-hidden="true">' +
        e(user.displayName.slice(0, 1).toUpperCase()) +
        '</span>'
      : mark('person', 18)) +
    '<span>' +
    label +
    '</span>'
  account.dataset.do = ui.shared ? (user ? 'account' : 'login') : 'about'
}
export function reconnect() {
  return (
    '<section class="network-state">' +
    mark('offline', 42) +
    '<h1>Reconnect to ' +
    e(document.body.dataset.name) +
    '</h1><p>Check your connection, then try again. Shared records are kept off this device’s offline cache.</p>' +
    btn('Try again', 'retry-load') +
    '</section>'
  )
}
