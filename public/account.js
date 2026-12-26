import {
  modal,
  ui,
  e,
  btn,
  select,
  form,
  draw,
  notify,
  api,
  go,
} from './app.js'

const dialog = document.querySelector('dialog')
let page = 0,
  query = '',
  people = []
const heading = () =>
  '<p class="account-note">Shared staging · Use fictional data and a unique password.</p>'
const userField =
  '<label for="username">Username<input type="text" id="username" name="username" required minlength="3" maxlength="32" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></label>'
const passwordField = (fresh = false) => {
  const key = fresh ? 'newPassword' : 'password'
  return (
    '<label for="' +
    key +
    '">' +
    (fresh ? 'New password' : 'Password') +
    '<input type="password" id="' +
    key +
    '" name="' +
    key +
    '" required maxlength="128" ' +
    (fresh ? 'minlength="15" aria-describedby="password-help"' : '') +
    ' autocomplete="' +
    (fresh ? 'new' : 'current') +
    '-password" enterkeyhint="done"></label>' +
    (fresh ? '<small id="password-help">Use 15 to 128 characters.</small>' : '')
  )
}
const toggle =
  '<button type="button" class="plain password-toggle" data-do="reveal" aria-pressed="false">Show password</button>'
const action = (title, cmd, id = '') => btn(title, cmd, id, 'secondary')
const back = () => btn('Back to account', 'account', '', 'plain')
const authForm = (id, fields, label) =>
  form(id, fields, label).replace('<form ', '<form method="post" ')
export function login() {
  modal(
    'Sign in to ' + e(document.body.dataset.name),
    authForm('login', userField + passwordField() + toggle, 'Sign in') +
      '<div class="account-links">' +
      action('Create account', 'register') +
      btn('Forgot password?', 'recover', '', 'plain') +
      '</div>' +
      heading(),
  )
}
export function register() {
  modal(
    'Create account',
    heading() +
      authForm(
        'register',
        '<label for="display-name">Display name<input autocomplete="nickname" type="text" name="displayName" id="display-name" required maxlength="55"></label>' +
          userField +
          '<small>3–32 letters, numbers, dots, underscores or hyphens.</small>' +
          passwordField(true) +
          toggle,
        'Create account',
      ) +
      '<div class="account-links">' +
      btn('Already registered? Sign in', 'login', '', 'plain') +
      '</div>',
  )
}
function recovery() {
  modal(
    'Reset password',
    '<p>Use the recovery code you saved when creating your account or changing your password.</p>' +
      authForm(
        'recover',
        userField +
          '<label for="recovery-code">Recovery code<input type="password" autocomplete="off" id="recovery-code" name="code" required></label>' +
          passwordField(true) +
          toggle,
        'Reset password',
      ) +
      btn('Back to sign in', 'login', '', 'plain'),
  )
}
function recoveryCard(code) {
  modal(
    'Save your recovery code',
    '<p>Store this code with your password manager. You’ll need it to reset your password. It appears only once and replaces any older code.</p><label>Recovery code<textarea class="recovery" readonly spellcheck="false" rows="3" autocomplete="off">' +
      e(code) +
      '</textarea></label><div class="account-links">' +
      action('Copy code', 'copy-code') +
      btn('Done', 'done-account') +
      '</div>',
  )
}
const nameFor = (scope) =>
  ui.data.access.locations.find((x) => x.id === scope)?.name ||
  (scope === '*' ? 'All locations' : '')
const titleCase = (v) => v.slice(0, 1).toUpperCase() + v.slice(1)
const describe = (role, scope) =>
  e(titleCase(role) + (scope ? ' · ' + nameFor(scope) : ''))
const requested = (a) =>
  a.requestedRole
    ? '<p class="account-note">Requested ' +
      describe(a.requestedRole, a.requestedScope) +
      '</p>'
    : ''
function profile() {
  const a = ui.data.account
  if (!a) return login()
  modal(
    'My account',
    '<div class="identity"><strong>' +
      e(a.displayName) +
      '</strong><span>@' +
      e(a.username) +
      '</span><span>' +
      describe(a.role, a.scope) +
      '</span></div>' +
      requested(a) +
      '<div class="stack tight">' +
      (a.role === 'admin'
        ? btn('Manage access', 'directory')
        : action(
            a.requestedRole ? 'Update access request' : 'Request access',
            'request-access',
          )) +
      action('Change password', 'change-password') +
      action('Sign out', 'logout') +
      '<details><summary>Account ID</summary><small>' +
      e(a.id) +
      '</small></details></div>',
  )
}
function fields(a, admin) {
  const { scopedRoles, baseRole, locations } = ui.data.access
  const roles = admin ? [baseRole, ...scopedRoles] : scopedRoles
  return (
    select(
      'Role',
      'role',
      roles.map((r) => [r, titleCase(r)]),
      a.requestedRole || a.role,
    ) +
    select(
      {
        Himbing: 'Office',
        Daloy: 'Facility',
        Ampon: 'Shelter',
        Chapterdesk: 'Chapter',
      }[document.body.dataset.name] || 'Organization',
      'scope',
      locations.map((o) => [o.id, o.name]),
      a.requestedScope || a.scope,
    )
  )
}
function requestAccess() {
  modal(
    'Request access',
    '<p>An administrator reviews each request. Sign back in after approval.</p>' +
      authForm('role-request', fields(ui.data.account, false), 'Send request') +
      back(),
  )
}
let tab = 'all',
  version = 0,
  latest,
  failed = false
const tabs = {
  all: 'All',
  pending: 'Requests',
  assigned: 'Assigned',
  suspended: 'Suspended',
  history: 'Activity',
}
const accountName = (name) => (name ? '@' + e(name) : 'Removed account')
function accountRow(a) {
  const state = a.disabled
    ? 'Suspended'
    : a.requestedRole
      ? 'Requested'
      : 'Active'
  return `<tr><th scope="row"><span class="directory-name"><span class="directory-initial" aria-hidden="true">${e(a.displayName.slice(0, 1).toUpperCase())}</span><span>${e(a.displayName)}<small>@${e(a.username)}</small></span></span></th>
 <td data-label="Current role">${describe(a.role, a.scope)}</td>
 <td data-label="Access"><span class="access-state state-${state}">${state}</span>${a.requestedRole ? '<small>' + describe(a.requestedRole, a.requestedScope) + '</small>' : ''}</td>
 <td>${a.role === 'admin' ? '<span class="muted">' + (a.id === ui.data.account.id ? 'You' : 'Administrator') + '</span>' : '<button type="button" data-do="review-user" data-id="' + e(a.id) + '" class="secondary" aria-label="Review @' + e(a.username) + '">Review</button>'}</td></tr>`
}
function activityRow(h) {
  const action = {
    assign: 'Assigned role',
    decline: 'Declined request',
    suspend: 'Suspended',
    restore: 'Restored',
  }[h.action]
  return `<tr><th scope="row">${accountName(h.subject)}</th><td data-label="Action">${e(action)}<small>${describe(h.role, h.scope)}</small></td><td data-label="Administrator">${accountName(h.reviewer)}</td><td data-label="When"><time datetime="${new Date(h.at).toISOString()}">${e(new Date(h.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))}</time></td></tr>`
}
function content() {
  const history = tab === 'history',
    rows = history ? latest.history : latest.users
  if (!rows.length)
    return (
      '<div class="access-blank"><h2>' +
      (query
        ? 'No matching accounts'
        : tab === 'pending'
          ? 'All requests reviewed'
          : history
            ? 'No activity yet'
            : 'No accounts here') +
      '</h2><p>' +
      (query
        ? 'Try a different search.'
        : history
          ? 'Role decisions will appear here.'
          : 'Choose another view to see more accounts.') +
      '</p>' +
      action(query ? 'Clear search' : 'Show everyone', 'clear-directory') +
      '</div>'
    )
  const columns = history
    ? ['Account', 'Decision', 'Administrator', 'When']
    : ['Account', 'Current role', 'Access', 'Review']
  return `<div class="access-table" role="region" aria-label="${tabs[tab]}" tabindex="0"><table>
 <thead><tr>${columns.map((c) => '<th scope="col">' + c + '</th>').join('')}</tr></thead>
 <tbody>${rows.map(history ? activityRow : accountRow).join('')}</tbody></table></div>`
}
function directoryBody() {
  if (failed)
    return (
      '<div class="access-blank"><h2>Couldn’t load accounts</h2><p>Check your connection, then reload the directory.</p>' +
      action('Try again', 'refresh-directory') +
      '</div>'
    )
  if (!latest)
    return '<p class="access-busy" role="status">Loading accounts…</p>'
  const counts = latest.counts
  return `<div class="directory-tabs" aria-label="Filter accounts" role="group">${Object.entries(
    tabs,
  )
    .map(
      ([key, title]) =>
        '<button type="button" aria-pressed="' +
        (key === tab) +
        '" data-do="access-tab" data-id="' +
        key +
        '">' +
        title +
        (key !== 'history'
          ? '<span>' + counts[key === 'all' ? 'total' : key] + '</span>'
          : '') +
        '</button>',
    )
    .join('')}</div>
 <div class="access-shell">
 <form class="directory-search" data-form="find-users" method="post" role="search"><label><span class="sr-only">Find accounts</span><input name="query" maxlength="32" type="search" autocomplete="off" placeholder="${tab === 'history' ? 'Username' : 'Name or username'}" value="${e(query)}"></label><button class="primary">Search</button>${query ? action('Clear', 'clear-directory') : ''}</form>
 ${content()}
 ${page || latest.more ? '<div class="between access-pages">' + (page ? action('Previous', 'prev-users') : '') + '<span>Page ' + (page + 1) + '</span>' + (latest.more ? action('Next', 'next-users') : '') + '</div>' : ''}</div>`
}
export function renderDirectory() {
  if (ui.data?.account?.role !== 'admin') return ''
  if (!latest && !failed) queueMicrotask(directory)
  return (
    '<section class="access-directory"><div class="between access-heading"><div><h1>Manage access</h1><p class="muted">Review requests and manage who can work in ' +
    e(document.body.dataset.name) +
    '.</p></div>' +
    action('Refresh', 'refresh-directory') +
    '</div><div role="status" id="access-feedback"></div><div id="access-results">' +
    directoryBody() +
    '</div></section>'
  )
}
async function directory() {
  const panel = document.querySelector('#access-results')
  if (!panel || ui.data.account?.role !== 'admin') return
  const seq = ++version
  panel.setAttribute('aria-busy', 'true')
  try {
    const result = await api('users', { tab, query, offset: page * 10 })
    if (seq !== version || !panel.isConnected) return
    if (page > 0 && !result.users?.length && !result.history?.length) {
      page--
      return directory()
    }
    latest = result
    people = result.users || []
    failed = false
  } catch {
    if (seq !== version || !panel.isConnected) return
    failed = true
    latest = null
    people = []
  }
  const focus = panel.contains(document.activeElement)
    ? document.activeElement
    : null
  panel.innerHTML = directoryBody()
  panel.removeAttribute('aria-busy')
  if (focus) {
    const next = focus.matches('[data-do="access-tab"]')
      ? panel.querySelector('[aria-pressed=true]')
      : panel.querySelector('input')
    next?.focus({ preventScroll: true })
  }
}
function review(a) {
  if (!a) return
  modal(
    '@' + e(a.username),
    '<p>' +
      e(a.displayName) +
      ' · ' +
      (a.disabled ? 'Suspended' : describe(a.role, a.scope)) +
      '</p>' +
      requested(a) +
      '<p class="account-note">Verify the person and organization first. Changing access signs the user out. Suspending removes assigned access.</p>' +
      (a.disabled
        ? ''
        : authForm('assign', fields(a, true), 'Save role').replace(
            'data-id=""',
            'data-id="' + e(a.id) + '"',
          )) +
      '<div class="account-links">' +
      (a.requestedRole
        ? action('Decline request', 'decline-access', a.id)
        : '') +
      action(
        a.disabled ? 'Restore account' : 'Suspend account',
        a.disabled ? 'restore' : 'suspend',
        a.id,
      ) +
      action('Back', 'back-users') +
      '</div>',
  )
  toggleScope()
}
export function toggleScope() {
  const f = dialog.querySelector('[data-form="assign"]')
  if (!f) return
  const off = f.elements.role.value === ui.data.access.baseRole
  f.elements.scope.disabled = off
  f.elements.scope.parentElement.hidden = off
}
async function update(id, action, values = {}) {
  const person = people.find((p) => p.id === id)
  if (!person) return
  const { version, requestedRole, requestedScope } = person
  await api('access', {
    id,
    version,
    requestedRole,
    requestedScope,
    action,
    ...values,
  })
  dialog.close()
  await directory()
  const status = document.querySelector('#access-feedback')
  if (status) status.textContent = 'Access updated.'
}
export function clearDirectory() {
  version++
  tab = 'all'
  latest = null
  failed = false
  people = []
  query = ''
  page = 0
}
function replaceSession(data) {
  clearDirectory()
  ui.filter = {}
  ui.data = data
  dialog.close()
  draw()
}
export async function accountClick(cmd, id, b) {
  switch (cmd) {
    case 'account':
      profile()
      break
    case 'login':
      login()
      break
    case 'register':
      register()
      break
    case 'recover':
      recovery()
      break
    case 'request-access':
      requestAccess()
      break
    case 'done-account':
      dialog.close()
      break
    case 'change-password':
      modal(
        'Change password',
        authForm(
          'password',
          '<input type="hidden" name="username" autocomplete="username" value="' +
            e(ui.data.account.username) +
            '">' +
            passwordField() +
            passwordField(true) +
            toggle,
          'Change password',
        ) + back(),
      )
      break
    case 'logout':
      replaceSession(await api('logout', {}))
      go(0)
      notify('Signed out')
      break
    case 'copy-code': {
      const field = dialog.querySelector('.recovery')
      field.select()
      try {
        await navigator.clipboard.writeText(field.value)
        b.textContent = 'Copied'
      } catch {
        notify('Copy the selected code')
      }
      break
    }
    case 'reveal': {
      const show = b.getAttribute('aria-pressed') === 'false'
      for (const field of b.form.querySelectorAll(
        '[name="password"],[name="newPassword"]',
      ))
        field.type = show ? 'text' : 'password'
      b.setAttribute('aria-pressed', String(show))
      b.textContent = show ? 'Hide password' : 'Show password'
      break
    }
    case 'directory':
      dialog.close()
      if (location.hash === '#access') await directory()
      else go('access')
      break
    case 'refresh-directory':
      await directory()
      break
    case 'access-tab':
      if (!Object.hasOwn(tabs, id)) break
      page = 0
      tab = id
      await directory()
      break
    case 'clear-directory':
      if (!query) tab = 'all'
      query = ''
      page = 0
      await directory()
      break
    case 'back-users':
      dialog.close()
      break
    case 'prev-users':
      page--
      await directory()
      break
    case 'next-users':
      page++
      await directory()
      break
    case 'review-user':
      review(people.find((p) => p.id === id))
      break
    case 'suspend':
      modal(
        'Suspend account?',
        '<p>This ends active sessions and removes this account’s assigned role.</p><div class="account-links">' +
          btn('Confirm suspension', 'confirm-suspend', id) +
          action('Cancel', 'review-user', id) +
          '</div>',
      )
      break
    case 'confirm-suspend':
      await update(id, 'suspend')
      break
    case 'decline-access':
      await update(id, 'decline')
      break
    case 'restore':
      await update(id, cmd)
      break
    default:
      return false
  }
  return true
}
export async function accountSubmit(kind, d, id) {
  if (kind === 'find-users') {
    query = d.query
    page = 0
    await directory()
    return true
  }
  if (kind === 'assign') {
    await update(id, 'assign', d)
    return true
  }
  if (
    !['login', 'register', 'recover', 'password', 'role-request'].includes(kind)
  )
    return false
  if (kind === 'role-request') kind = 'request'
  if (kind === 'register') {
    d.password = d.newPassword
    delete d.newPassword
  }
  const { recovery, ...data } = await api(kind, d)
  replaceSession(data)
  if (recovery) recoveryCard(recovery)
  else notify(kind === 'request' ? 'Request sent' : 'Signed in')
  return true
}
