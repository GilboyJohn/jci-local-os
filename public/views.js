import {
  ui,
  save,
  e,
  btn,
  link,
  input,
  select,
  form,
  empty,
  tag,
  date,
  today,
  modal,
  act,
  go,
  draw,
  tr,
  locale,
  setLanguage,
} from './app.js'
import {
  areas,
  currencies,
  states,
  activities,
  stages,
  dues,
  entryTypes,
  formatMoney,
} from './model.js'
import { languages, codeLabel, amountInput } from './messages.js'
import { shore } from './art.js'

export const labels = () =>
  ['overview', 'projects', 'members', 'board', 'setup'].map((key) => tr(key))

const current = () =>
  ui.data.orgs.find((o) => o.id === ui.load('org', '')) || ui.data.orgs[0]

const fmt = (n, currency) => formatMoney(locale(), n, currency)
const status = (value) => codeLabel(locale(), value)
const options = (items) => items.map((value) => [value, status(value)])
const languageField = () =>
  select(tr('language'), 'language', languages, locale())
const activity = (p, type) =>
  p.entries.filter((x) => x.type === type).reduce((a, x) => a + x.amount, 0)
const balance = (p) => activity(p, 'Income') - activity(p, 'Expense')
const orgFields = (o) =>
  input(tr('organization'), 'name', 'text', o?.name) +
  input(tr('country'), 'country', 'text', o?.country) +
  select(tr('currency'), 'currency', currencies, o?.currency)

function projectCard(p) {
  const spent = activity(p, 'Expense')
  return `<article class="project">
    <div class="between">${tag(status(p.stage))}<small>${e(status(p.area))}</small></div>
    <h3>${e(p.title)}</h3><p>${e(p.owner)}</p>
    <progress value="${Math.min(spent, p.budget)}" max="${p.budget}" aria-label="${e(tr('spending'))}"></progress>
    <div class="between">
      <small>${fmt(spent, p.currency)} / ${fmt(p.budget, p.currency)}</small>
      ${btn(tr('ledger'), 'open', p.id, 'plain', 'wallet')}
    </div>
  </article>`
}

const board = (b) =>
  `<article class="panel stack"><strong>${e(b.author)}</strong><p>${e(b.text)}</p>
    ${b.replies.map((r) => `<blockquote><strong>${e(r.author)}</strong><br>${e(r.text)}</blockquote>`).join('')}
    <div>${btn(tr('reply'), 'reply', b.id, 'secondary', 'message-circle')}</div>
  </article>`

function memberRow(m, index, editing) {
  const role = m.role === 'Member' ? tr('memberRole') : m.role
  return `<div class="item">
    <div><strong>${index + 1}. ${e(m.name)}</strong>
      <p class="muted">${e(role)} · ${e(status(m.status))}</p>
      ${editing ? `<small>${tr('dues')} · ${e(status(m.dues))}</small>` : ''}
    </div>
    ${tag(tr(m.points === 1 ? 'point' : 'points', { count: m.points }))}
    ${
      editing
        ? btn(tr('edit'), 'member', m.id, 'secondary', 'pencil') +
          btn(tr('credit'), 'credit', m.id, 'primary', 'plus')
        : ''
    }
  </div>`
}

export function render() {
  const o = current()
  const p = ui.page
  if (!o)
    return `<div class="stack"><div class="orgbar">${languageField()}</div>
      <h1>${tr('organizations')}</h1><p>${tr('keyHint')}</p>
      <div>${btn(tr('staff'), 'login')}</div></div>`
  const members = [...o.members].sort((a, b) => b.points - a.points)
  const top = `<div class="between orgbar">${select(
    tr('chapter'),
    'orgSwitch',
    ui.data.orgs.map((x) => [x.id, x.name]),
    o.id,
  )}${languageField()}</div>`
  const cards = o.projects.map(projectCard).join('') || empty(tr('noProjects'))
  const membersList =
    members.map((m, i) => memberRow(m, i, p === 2)).join('') ||
    empty(tr('noMembers'))
  const add = btn(tr('newProject'), 'project', '', 'primary', 'plus')
  let view
  if (!p) {
    const count = o.projects.filter((x) => x.stage !== 'Completed').length
    const open = tr(count === 1 ? 'openOne' : 'openCount', { count })
    const people = tr(members.length === 1 ? 'memberOne' : 'memberCount', {
      count: members.length,
    })
    view = `<section class="banner">${shore()}<div class="stack">
      <h1>${e(o.name)}</h1><p>${open} · ${people} · ${e(o.country)}</p><div>${add}</div>
    </div></section>
    <div class="split"><section class="stack"><div class="between">
      <h2>${tr('projects')}</h2>${link(tr('all'), 1, 'plain', 'arrow-right')}
    </div>${cards}</section><aside class="stack">
      <h2>${tr('ranking')}</h2><div>${membersList}</div>
      <h2>${tr('board')}</h2>${o.posts.length ? board(o.posts[0]) : link(tr('openBoard'), 3)}
    </aside></div>`
  }
  if (p === 1)
    view = `<div class="between"><h1>${tr('projects')}</h1>${add}</div><div class="grid">${cards}</div>`
  if (p === 2)
    view = `<div class="between"><h1>${tr('members')}</h1>
      ${btn(tr('addMember'), 'member', '', 'primary', 'plus')}</div>
      <p>${tr('score')}</p><section class="panel">${membersList}</section>`
  if (p === 3)
    view = `<div class="between"><h1>${tr('board')}</h1>
      ${btn(tr('newPost'), 'post', '', 'primary', 'plus')}</div>
      ${o.posts.map(board).join('') || empty(tr('noPosts'))}`
  if (p === 4)
    view = `<div class="between"><h1>${tr('setup')}</h1>
      ${ui.data.root ? btn(tr('newOrg'), 'org', '', 'primary', 'plus') : ''}</div>
      <section class="panel stack"><h2>${e(o.name)} · ${e(o.id)}</h2>
      ${form('settings', orgFields(o), tr('saveChanges'))}<p>${tr('keepCurrency')}</p></section>`
  return `<div class="stack">${top}${view}</div>`
}

export function change(el) {
  if (el.name === 'language') {
    save('lang', el.value)
    setLanguage(el.value)
    draw(false, false, true)
  } else if (el.name === 'orgSwitch') {
    save('org', el.value)
    draw(true)
  }
}

function ledger(p) {
  const entries = p.entries
    .map(
      (x) => `<div class="between">
    <div>${e(x.memo)}<br><small>${e(x.date ? date(x.date) : tr('opening'))}</small></div>
    <strong>${x.type === 'Expense' ? '−' : '+'} ${fmt(x.amount, p.currency)}</strong>
  </div>`,
    )
    .join('')
  modal(
    p.title,
    `<div class="stack">
    <div class="between"><strong>${tr('balance')} · ${fmt(balance(p), p.currency)}</strong>
      ${tag(status(p.stage))}</div>
    <div class="row">${btn(tr('addEntry'), 'ledger', p.id, 'primary', 'plus')}
      ${btn(tr('changeStatus'), 'phase', p.id, 'secondary')}</div>
    ${entries || empty(tr('noEntries'))}</div>`,
  )
}

export function click(t, id) {
  const o = current()
  const m = o.members.find((x) => x.id === id)
  const p = o.projects.find((x) => x.id === id)
  const amount = (key, currency) =>
    input(
      tr(key, { currency }),
      key,
      'text',
      '',
      'required inputmode="decimal"',
    )
  if (t === 'org')
    return modal(
      tr('setUp'),
      form(
        t,
        input(
          tr('chapterCode'),
          'code',
          'text',
          '',
          `required placeholder="${e(tr('example'))}"`,
        ) + orgFields(),
        tr('createWorkspace'),
      ),
    )
  if (t === 'project')
    return modal(
      tr('newProject'),
      form(
        t,
        input(tr('title'), 'title') +
          input(tr('owner'), 'owner') +
          select(tr('area'), 'area', options(areas)) +
          amount('budget', o.currency),
        tr('createProject'),
      ),
    )
  if (t === 'open') return ledger(p)
  if (t === 'phase')
    return modal(
      tr('status'),
      form(
        t,
        select(tr('stage'), 'stage', options(stages), p.stage),
        tr('updateStatus'),
        id,
      ),
    )
  if (t === 'ledger')
    return modal(
      tr('ledgerEntry'),
      form(
        t,
        select(tr('type'), 'type', options(entryTypes)) +
          input(tr('description'), 'memo') +
          amount('amount', p.currency) +
          input(tr('date'), 'date', 'date', today()),
        tr('record'),
        id,
      ),
    )
  if (t === 'member')
    return modal(
      tr(m ? 'editMember' : 'addMember'),
      form(
        t,
        input(tr('memberName'), 'name', 'text', m?.name) +
          input(
            tr('role'),
            'role',
            'text',
            !m || m.role === 'Member' ? tr('memberRole') : m.role,
          ) +
          select(tr('membership'), 'status', options(states), m?.status) +
          select(tr('annualDues'), 'dues', options(dues), m?.dues),
        tr('saveMember'),
        id,
      ),
    )
  if (t === 'credit')
    return modal(
      tr('participation'),
      form(
        t,
        select(tr('activity'), 'activity', options(activities)) +
          input(tr('activityName'), 'what'),
        tr('award'),
        id,
      ),
    )
  if (['post', 'reply'].includes(t))
    return modal(
      tr(t === 'post' ? 'communityPost' : 'reply'),
      form(
        t,
        input(tr('author'), 'author') +
          `<label>${tr('message')}<textarea name="text" required maxlength="500" rows="4"></textarea></label>`,
        tr('publish'),
        id,
      ),
    )
}

export async function submit(t, d, id) {
  if (t === 'ledger') d.amount = amountInput(locale(), d.amount)
  if (t === 'project') d.budget = amountInput(locale(), d.budget)
  // The built-in default keeps its original value across language changes.
  // Custom job titles, including existing localized titles, remain user text.
  if (t === 'member' && d.role === tr('memberRole')) {
    const old = current().members.find((m) => m.id === id)
    if (!old || old.role === 'Member') d.role = 'Member'
  }
  await act(t, { ...d, org: current().id, id }, tr('saved'), () => {
    if (t === 'org') {
      save('org', d.code.trim())
      go(0)
    }
  })
  if (t === 'ledger' || t === 'phase') click('open', id)
}
