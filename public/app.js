import { seed, apply, project } from './model.js'
import { Invalid } from './rules.js'
import { language, translate, messages } from './messages.js'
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
export const locale = () => document.documentElement.lang
export const tr = (key, values) => translate(locale(), key, values)

export function setLanguage(code) {
  document.documentElement.lang = language(code)
  document.querySelector('.skip').textContent = tr('skip')
  document.querySelector('nav').setAttribute('aria-label', tr('navigation'))
  document.querySelector('#credit').textContent = tr('creditLine')
  document.querySelector('#disclaimer').textContent = tr(
    shared ? 'shared' : 'fictional',
  )
  document.querySelector('#notice').textContent = ''
  document.querySelector('#problem').textContent = ''
  const message = document.querySelector('#offline')
  if (message.dataset.key) message.textContent = tr(message.dataset.key)
}
setLanguage(load('lang', 'en'))
document.querySelector('#loading').textContent = tr('loading')
document.querySelector('#account').textContent = tr(shared ? 'staff' : 'demo')

export const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    throw new Invalid('storage')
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
  dialog.innerHTML = `<form method="dialog"><button class="close" aria-label="${e(tr('close'))}">${icon('x')}</button></form><h1 id="dialog-title">${e(title)}</h1>${html}<p id="dialog-error" class="error" role="alert"></p>`
  const field = dialog.querySelector(
    'input:not([type="hidden"]),select,textarea',
  )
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
function clearFieldError() {
  const field = document.querySelector('[aria-invalid="true"]')
  if (!field) return
  field.setCustomValidity('')
  field.removeAttribute('aria-invalid')
  field.removeAttribute('aria-describedby')
}

dialog.addEventListener('close', () => {
  if (dialog.querySelector('[aria-invalid]')) clearFieldError()
})

function showError(message, field) {
  clearFieldError()
  const out = document.getElementById(dialog.open ? 'dialog-error' : 'problem')
  out.textContent = message
  if (field) {
    field.setCustomValidity(message)
    field.setAttribute('aria-invalid', 'true')
    field.setAttribute('aria-describedby', out.id)
    field.focus()
  }
}

function error(err) {
  const code =
    err instanceof Invalid
      ? err.code
      : err instanceof TypeError
        ? 'network'
        : 'failed'
  const target = {
    precision: '[name=amount], [name=budget]',
    noDecimals: '[name=amount], [name=budget]',
    positive: '[name=amount], [name=budget]',
    unique: '[name=code]',
    duplicate: '[name=what]',
    wrongKey: '[name=key]',
    invalidDate: '[name=date]',
  }[code]
  const field = target && (dialog.open ? dialog : main).querySelector(target)
  showError(tr(code, err.values), field)
}

// Native required/date constraints still prevent submission. Announce the
// first invalid field in the workspace language, even on a different OS locale.
document.addEventListener(
  'invalid',
  (event) => {
    const field = event.target
    if (!field.form?.dataset.form) return
    event.preventDefault()
    if (field !== field.form.querySelector(':invalid')) return
    showError(
      field.validity.customError
        ? field.validationMessage
        : tr(field.type === 'date' ? 'invalidDate' : 'required'),
      field,
    )
  },
  true,
)

function offline(key = '') {
  const message = document.querySelector('#offline')
  message.dataset.key = key
  message.textContent = key ? tr(key) : ''
}

async function api(route, body) {
  const r = await fetch('/api/' + route, {
    cache: 'no-store',
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await r.json()
  if (!r.ok)
    throw new Invalid(
      Object.hasOwn(messages, data.code) ? data.code : 'saveFailed',
      data.values || {},
    )
  return data
}
function local() {
  return load(prefs, null) || { ...seed(), revision: 0 }
}
const sample = { id: 'demo', scope: '*', staff: true }
async function read() {
  return shared ? api('state') : project(local(), sample)
}
export async function act(type, values = {}, msg = tr('saved'), after) {
  if (ui.busy) return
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
        throw new Invalid('demoConflict')
      }
      apply(state, type, values, sample)
      state.revision++
      save(prefs, state)
      ui.data = project(state, sample)
    }
    if (dialog.open) dialog.close()
    const oldRoute = location.hash
    if (after) after()
    if (location.hash === oldRoute) await draw(true)
    if (msg) notify(msg)
  } finally {
    ui.busy = false
  }
}
export function go(n) {
  location.hash = String(n)
}
export function draw(animate = false, route = false, preserveSettings = false) {
  const paint = () => {
    const focus = document.activeElement
    const prior =
      !route && main.contains(focus) && focus.name ? focus.name : null
    const trigger = !route && main.contains(focus) && focus.dataset.do
    const settings =
      preserveSettings &&
      main.querySelector('form[data-form="settings"][data-edited]')
    const names = labels()
    ui.page =
      /^#\d+$/.test(location.hash) && +location.hash.slice(1) < names.length
        ? +location.hash.slice(1)
        : 0
    document.title = names[ui.page] + ' · ' + document.body.dataset.name
    document.querySelector('nav').innerHTML = names
      .map(
        (name, i) =>
          `<a href="#${i}" ${i === ui.page ? 'aria-current="page"' : ''}>${icon(document.body.dataset.icons.split(',')[i], 18)}<span>${e(name)}</span></a>`,
      )
      .join('')
    const account = document.querySelector('#account')
    account.textContent = tr(
      shared ? (ui.data.staff ? 'logout' : 'staff') : 'demo',
    )
    account.dataset.do = shared ? (ui.data.staff ? 'logout' : 'login') : 'about'
    main.innerHTML = render()
    if (settings) {
      const next = main.querySelector('form[data-form="settings"]')
      for (const [name, value] of new FormData(settings))
        next.elements.namedItem(name).value = value
      next.dataset.edited = 'true'
    }
    if (trigger) {
      const replacement = [...main.querySelectorAll('[data-do]')].find(
        (node) =>
          node.dataset.do === trigger && node.dataset.id === focus.dataset.id,
      )
      replacement?.focus({ preventScroll: true })
    }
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
    return document.startViewTransition(paint).ready.catch((err) => {
      if (err.name !== 'AbortError') error(err)
    })
  else paint()
}
export function signIn() {
  modal(
    tr('staff'),
    form(
      'login',
      input(
        tr('key'),
        'key',
        'password',
        '',
        'required autocomplete="current-password"',
      ),
      tr('signIn'),
    ),
  )
}
function on(type, handler) {
  document.addEventListener(type, async (ev) => {
    if (type === 'submit' && ev.target.method === 'dialog') return
    if (type === 'submit') ev.preventDefault()
    if (type === 'input' && ev.target.form?.querySelector('[aria-invalid]'))
      clearFieldError()
    if (!document.querySelector('[aria-invalid]')) {
      document.querySelector('#problem').textContent = ''
      if (dialog.open) dialog.querySelector('.error').textContent = ''
    }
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
  if (cmd === 'login') return signIn()
  if (cmd === 'logout') {
    ui.data = await api('logout', {})
    ui.filter = {}
    go(0)
    return draw()
  }
  if (cmd === 'about')
    return modal(
      tr('about'),
      `<p>${e(tr('demoInfo'))}</p><p>${e(tr('install'))}</p>` +
        btn(tr('reset'), 'reset', '', 'secondary', 'rotate-ccw'),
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
  if (f.dataset.form === 'login') {
    ui.data = await api('login', d)
    dialog.close()
    draw(true)
    return
  }
  await submit(f.dataset.form, d, f.dataset.id)
})
on('change', (ev) => change(ev.target))
addEventListener('hashchange', () => {
  if (dialog.open) dialog.close()
  if (ui.data) draw(true, true)
})
async function refresh() {
  if (
    document.hidden ||
    ui.busy ||
    dialog.open ||
    document.activeElement?.matches('input,textarea,select') ||
    main.querySelector('form[data-edited]')
  )
    return
  try {
    const next = await read()
    if (
      !ui.data ||
      next.revision !== ui.data.revision ||
      next.staff !== ui.data.staff
    ) {
      const prev = ui.data
      ui.data = next
      draw()
      if (
        prev &&
        next.alerts?.[0]?.id &&
        next.alerts[0].id !== prev.alerts?.[0]?.id
      )
        notify(next.alerts[0].message)
    }
    offline()
  } catch {
    offline('offlineRead')
  }
}
on('input', (ev) => {
  if (ev.target.form) ev.target.form.dataset.edited = 'true'
})
addEventListener('storage', refresh)
addEventListener('online', refresh)
addEventListener('offline', () => {
  offline(shared ? 'offlineSave' : 'offlineDemo')
})
if (shared) setInterval(refresh, 5000)
if ('serviceWorker' in navigator)
  navigator.serviceWorker
    .register('/sw.js')
    .catch(() => notify(tr('offlineAccess')))
queueMicrotask(async () => {
  try {
    ui.data = await read()
    draw()
  } catch (err) {
    main.innerHTML = `<h1>${tr('loadFailed')}</h1><p>${tr('reconnect')}</p>`
    error(err)
  }
})
