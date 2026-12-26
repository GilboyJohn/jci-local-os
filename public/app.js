import { updateTools, reconnect } from './experience.js'
import {
  login,
  register,
  accountClick,
  accountSubmit,
  clearDirectory,
  renderDirectory,
  toggleScope,
} from './account.js'
import { seed, apply, project } from './model.js'
import { icons } from './icons.js'
import { render, click, submit, change, labels } from './views.js'

const shared = document.documentElement.dataset.mode === 'shared'
const main = document.querySelector('main'),
  dialog = document.querySelector('dialog')
const prefs = 'workspace-v1'
const load = (key, def) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def
  } catch {
    return def
  }
}
export const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    throw Error('Device storage unavailable. Check your browser settings.')
  }
}
export const ui = {
  data: null,
  shared,
  page: 0,
  load,
  save,
  filter: {},
  busy: false,
}
export const e = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (s) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        s
      ],
  )
export const icon = (name, size = 19) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[name] || ''}</svg>`
export const btn = (label, action, id = '', style = 'primary', ic = '') =>
  `<button type="button" class="${style}" data-do="${action}" data-id="${e(id)}">${ic ? icon(ic) : ''}${e(label)}</button>`
export const link = (text, n, cls = 'primary', ic = '') =>
  `<a class="${cls}" href="#${n}">${ic ? icon(ic) : ''}${e(text)}</a>`
export const input = (
  label,
  name,
  type = 'text',
  value = '',
  attrs = 'required',
) =>
  `<label>${e(label)}<input name="${name}" type="${type}" value="${e(value)}" ${attrs}></label>`
export const select = (label, name, options, value = '', attrs = '') =>
  `<label>${e(label)}<select name="${name}" ${attrs}>${options
    .map((opt) => {
      const [v, t] = Array.isArray(opt) ? opt : [opt, opt]
      return `<option value="${e(v)}" ${String(value) === String(v) ? 'selected' : ''}>${e(t)}</option>`
    })
    .join('')}</select></label>`
export const form = (id, fields, action, record = '') =>
  `<form data-form="${id}" data-id="${e(record)}">${fields}<button class="primary">${e(action)}</button></form>`
export const empty = (text) => `<p class="empty">${e(text)}</p>`
export const tag = (text) => `<span class="tag">${e(text)}</span>`
export const date = (iso) =>
  new Date(iso + 'T12:00:00').toLocaleDateString(
    document.documentElement.lang,
    { month: 'short', day: 'numeric', year: 'numeric' },
  )
export const today = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10)
export function modal(title, html) {
  dialog.innerHTML = `<form method="dialog"><button class="close" aria-label="Close">${icon('x')}</button></form><h1 id="dialog-title">${e(title)}</h1>${html}<p class="error" role="alert"></p>`
  const field = dialog.querySelector(
    'input:not([type="hidden"]),select,textarea',
  )
  dialog.scrollTop = 0
  if (field) field.autofocus = true
  if (!dialog.open) dialog.showModal()
  else (field || dialog.querySelector('button')).focus()
}
export function notify(msg) {
  const out = document.querySelector('#notice')
  out.textContent = msg
  clearTimeout(ui.timer)
  ui.timer = setTimeout(() => (out.textContent = ''), 4300)
}
function error(err) {
  const msg =
    err instanceof TypeError
      ? 'Connection interrupted. Check your network and try again.'
      : err.message
  if (dialog.open) dialog.querySelector('.error').textContent = msg
  else document.querySelector('#problem').textContent = msg
}
export async function api(route, body) {
  const r = await fetch('/api/' + route, {
    cache: 'no-store',
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await r.json()
  if (r.status === 401 && ui.data?.account) {
    clearDirectory()
    dialog.close()
    ui.filter = {}
    ui.data = null
    main.replaceChildren()
    document.querySelector('#admin-link').hidden = true
    document.querySelector('#account').textContent = 'Sign in'
    document.querySelector('#account').dataset.do = 'login'
    main.innerHTML = reconnect()
    await refresh(true)
  }
  if (!r.ok) throw Error(data.error || 'Unable to save. Refresh and try again.')
  return data
}
function local() {
  return load(prefs, null) || { ...seed(), revision: 0 }
}
const sample = {
  id: 'demo',
  scope: '*',
  staff: true,
  role: 'admin',
  username: 'sample',
  displayName: 'Demo administrator',
}
async function read() {
  return shared ? api('state') : project(local(), sample)
}
export async function act(type, values = {}, msg = 'Saved', after) {
  if (ui.busy) return
  if (shared && !ui.data?.account) return signIn()
  ui.busy = true
  try {
    if (shared)
      ui.data = await api('action', {
        type,
        values,
        revision: ui.data.revision,
      })
    else {
      const state = local()
      if (state.revision !== ui.data.revision) {
        ui.data = await read()
        throw Error('This demo changed in another tab. Review and try again.')
      }
      apply(state, type, values, sample)
      state.revision++
      save(prefs, state)
      ui.data = project(state, sample)
    }
    if (dialog.open) dialog.close()
    const oldRoute = location.hash
    if (after) after()
    if (location.hash === oldRoute) draw(true)
    if (msg) notify(msg)
  } finally {
    ui.busy = false
  }
}
export function go(n) {
  location.hash = String(n)
}
export function draw(animate = false, route = false) {
  const paint = () => {
    const focus = document.activeElement
    const prior =
      !route && main.contains(focus) && focus.name ? focus.name : null
    const names = labels()
    ui.page =
      /^#\d+$/.test(location.hash) && +location.hash.slice(1) < names.length
        ? +location.hash.slice(1)
        : 0
    const adminPage =
      location.hash === '#access' && ui.data.account?.role === 'admin'
    if (!adminPage) clearDirectory()
    document.title =
      (adminPage ? 'Manage access' : names[ui.page]) +
      ' · ' +
      document.body.dataset.name
    document.querySelector('nav').innerHTML = names
      .map(
        (name, i) =>
          `<a href="#${i}" ${!adminPage && i === ui.page ? 'aria-current="page"' : ''}>${icon(document.body.dataset.icons.split(',')[i], 18)}<span>${e(name)}</span></a>`,
      )
      .join('')
    updateTools(adminPage)
    main.innerHTML = adminPage ? renderDirectory() : render()
    if (prior)
      main
        .querySelector('[name="' + CSS.escape(prior) + '"]')
        ?.focus({ preventScroll: true })
    if (route) {
      main.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }
  if (
    animate &&
    document.startViewTransition &&
    matchMedia('(prefers-reduced-motion: no-preference)').matches
  )
    document.startViewTransition(paint).ready.catch((err) => {
      if (err.name !== 'AbortError') error(err)
    })
  else paint()
}
export function signIn() {
  login()
}
export function signUp() {
  register()
}
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    dialog.replaceChildren()
    if (location.hash !== '#access') clearDirectory()
  }
})
function on(type, handler) {
  document.addEventListener(type, async (ev) => {
    if (type === 'submit' && ev.target.method === 'dialog') return
    if (type === 'submit') ev.preventDefault()
    document.querySelector('#problem').textContent = ''
    if (dialog.open) dialog.querySelector('.error').textContent = ''
    try {
      await handler(ev)
    } catch (err) {
      error(err)
    }
  })
}
on('click', async (ev) => {
  if (ev.target.closest('.skip')) {
    ev.preventDefault()
    main.focus()
    return
  }
  const b = ev.target.closest('[data-do]')
  if (!b) return
  const { do: cmd, id } = b.dataset
  if (cmd === 'retry-load') return location.reload()
  if (shared && (await accountClick(cmd, id, b))) return
  if (cmd === 'about' && !shared)
    return modal(
      'About this demo',
      '<p>Use fictional information only. Changes stay in this browser. Staff tools are open for practice. No external organization receives your entries.</p><p>To install, open your browser menu and choose Install app or Add to Home Screen.</p>' +
        btn('Reset demo data', 'reset', '', 'secondary', 'rotate-ccw'),
    )
  if (cmd === 'reset' && !shared) {
    localStorage.removeItem(prefs)
    localStorage.removeItem('saved')
    localStorage.removeItem('org')
    localStorage.removeItem('lang')
    location.reload()
    return
  }
  await click(cmd, id, b)
})
on('submit', async (ev) => {
  const f = ev.target,
    d = Object.fromEntries(new FormData(f))
  const submitter = ev.submitter
  if (submitter) submitter.disabled = true
  try {
    if (shared && (await accountSubmit(f.dataset.form, d, f.dataset.id))) return
    await submit(f.dataset.form, d, f.dataset.id)
  } finally {
    if (submitter) submitter.disabled = false
  }
})
on('change', (ev) => {
  if (ev.target.form?.dataset.form === 'assign') return toggleScope()
  return change(ev.target)
})
addEventListener('hashchange', () => {
  document.querySelector('#notice').textContent = ''
  if (dialog.open) dialog.close()
  if (ui.data) draw(true, true)
})
async function refresh(force = false) {
  if (
    !force &&
    (document.hidden ||
      ui.busy ||
      dialog.open ||
      document.activeElement?.matches('input,textarea,select') ||
      main.querySelector('form[data-edited]'))
  )
    return
  try {
    const prior = ui.data
    const next = await read()
    if (!force && (ui.data !== prior || ui.busy || dialog.open)) return
    if (
      !ui.data ||
      next.revision !== ui.data.revision ||
      next.staff !== ui.data.staff ||
      JSON.stringify(next.account) !== JSON.stringify(ui.data.account)
    ) {
      const prev = ui.data
      if (prev?.account?.id !== next.account?.id) {
        clearDirectory()
        ui.filter = {}
      }
      ui.data = next
      draw()
      if (
        prev &&
        next.alerts?.[0]?.id &&
        next.alerts[0].id !== prev.alerts?.[0]?.id
      )
        notify(next.alerts[0].message)
    }
    document.querySelector('#offline').textContent = ''
    if (!prior) document.querySelector('#problem').textContent = ''
  } catch {
    document.querySelector('#offline').textContent =
      'Offline. Reconnect to refresh shared records.'
  }
}
on('input', (ev) => {
  if (ev.target.form) ev.target.form.dataset.edited = 'true'
})
addEventListener('storage', () => refresh())
addEventListener('online', () => refresh())
addEventListener('offline', () => {
  document.querySelector('#offline').textContent = shared
    ? 'Offline. Reconnect to save.'
    : 'Offline demo'
})
if (shared) {
  setInterval(refresh, 15000)
  addEventListener('pageshow', (ev) => {
    if (ev.persisted) location.reload()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh()
  })
}
if ('serviceWorker' in navigator)
  navigator.serviceWorker
    .register('/sw.js')
    .catch(() => notify('Offline access is unavailable.'))
queueMicrotask(async () => {
  try {
    ui.data = await read()
    draw()
  } catch (err) {
    main.innerHTML = reconnect()
    error(err)
  }
})
