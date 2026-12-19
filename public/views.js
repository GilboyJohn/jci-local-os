import {
  ui,
  save,
  e,
  icon,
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
  notify,
  act,
  go,
  draw,
  signIn,
} from './app.js'

import { areas, currencies, states, digits } from './model.js'
import { shore } from './art.js'
const locales = {
  en: ['Overview', 'Projects', 'Members', 'Board', 'Setup'],
  fil: ['Buod', 'Proyekto', 'Miyembro', 'Usapan', 'Ayos'],
  es: ['Resumen', 'Proyectos', 'Miembros', 'Foro', 'Ajustes'],
}
const lang = () =>
  Object.hasOwn(locales, ui.load('lang', 'en')) ? ui.load('lang', 'en') : 'en'
const tr = (a, b, c) => ({ en: a, fil: b, es: c })[lang()]
export function labels() {
  document.documentElement.lang = lang()
  return locales[lang()]
}
const current = () =>
  ui.data.orgs.find((o) => o.id === ui.load('org', '')) || ui.data.orgs[0]
const fmt = (n, c) =>
  new Intl.NumberFormat(lang(), { style: 'currency', currency: c }).format(
    n / 10 ** digits(c),
  )
const activity = (p, type) =>
  p.entries.filter((x) => x.type === type).reduce((a, x) => a + x.amount, 0)
const balance = (p) => activity(p, 'Income') - activity(p, 'Expense')
const orgFields = (o) =>
  input(
    tr('Organization', 'Organisasyon', 'Organización'),
    'name',
    'text',
    o?.name,
  ) +
  input(tr('Country', 'Bansa', 'País'), 'country', 'text', o?.country) +
  select(
    tr(
      'Currency for new projects',
      'Salapi sa bagong proyekto',
      'Moneda para proyectos nuevos',
    ),
    'currency',
    currencies,
    o?.currency,
  )
const projectCard = (p) =>
  `<article class="project"><div class="between">${tag(p.stage)}<small>${e(p.area)}</small></div><h3>${e(p.title)}</h3><p>${e(p.owner)}</p><progress value="${Math.min(activity(p, 'Expense'), p.budget)}" max="${p.budget}" aria-label="Expenses against budget"></progress><div class="between"><small>${fmt(activity(p, 'Expense'), p.currency)} / ${fmt(p.budget, p.currency)}</small>${btn(tr('Ledger', 'Talaan', 'Libro'), 'open', p.id, 'plain', 'wallet')}</div></article>`
const board = (b) =>
  `<article class="panel stack"><strong>${e(b.author)}</strong><p>${e(b.text)}</p>${b.replies.map((r) => `<blockquote><strong>${e(r.author)}</strong><br>${e(r.text)}</blockquote>`).join('')}<div>${btn(tr('Reply', 'Sagutin', 'Responder'), 'reply', b.id, 'secondary', 'message-circle')}</div></article>`
export function render() {
  const o = current(),
    p = ui.page
  if (!o)
    return `<h1>Local organizations</h1><p>Use your chapter’s workspace key to continue.</p>${btn('Staff sign in', 'login')}`
  const members = [...o.members].sort((a, b) => b.points - a.points)
  const top = `<div class="between orgbar">${select(
    tr('Chapter', 'Sangay', 'Capítulo'),
    'orgSwitch',
    ui.data.orgs.map((x) => [x.id, x.name]),
    o.id,
  )}${select(
    'Language',
    'language',
    [
      ['en', 'English'],
      ['fil', 'Filipino'],
      ['es', 'Español'],
    ],
    lang(),
  )}</div>`
  const cards =
    o.projects.map(projectCard).join('') ||
    empty(
      tr(
        'Create a project to start tracking funds.',
        'Gumawa ng unang proyekto.',
        'Crea un proyecto.',
      ),
    )
  const membersList =
    members
      .map(
        (m, i) =>
          `<div class="item"><div><strong>${i + 1}. ${e(m.name)}</strong><p class="muted">${e(m.role)} · ${m.status}</p>${p === 2 ? `<small>${tr('Dues', 'Bayarin', 'Cuotas')} · ${m.dues}</small>` : ''}</div>${tag(m.points + ' pts')}${p === 2 ? btn(tr('Edit', 'Baguhin', 'Editar'), 'member', m.id, 'secondary', 'pencil') + btn(tr('Log activity', 'Itala', 'Registrar'), 'credit', m.id, 'primary', 'plus') : ''}</div>`,
      )
      .join('') ||
    empty(
      tr(
        'Add your first member.',
        'Magdagdag ng miyembro.',
        'Añade un miembro.',
      ),
    )
  const add = btn(
    tr('New project', 'Bagong proyekto', 'Nuevo proyecto'),
    'project',
    '',
    'primary',
    'plus',
  )
  let view
  if (!p)
    view = `<section class="banner">${shore()}<div class="stack"><h1>${e(o.name)}</h1><p>${o.projects.filter((x) => x.stage !== 'Completed').length} ${tr('open projects', 'aktibong proyekto', 'proyectos abiertos')} · ${members.length} ${labels()[2].toLowerCase()} · ${e(o.country)}</p><div>${add}</div></div></section>
 <div class="split"><section class="stack"><div class="between"><h2>${labels()[1]}</h2>${link(tr('View all', 'Lahat', 'Ver todos'), 1, 'plain', 'arrow-right')}</div>${cards}</section><aside class="stack"><h2>${tr('Member ranking', 'Ranggo ng miyembro', 'Clasificación')}</h2><div>${membersList}</div><h2>${labels()[3]}</h2>${o.posts.length ? board(o.posts[0]) : link(tr('Open board', 'Usapan', 'Abrir foro'), 3)}</aside></div>`
  if (p === 1)
    view = `<div class="between"><h1>${labels()[1]}</h1>${add}</div><div class="grid">${cards}</div>`
  if (p === 2)
    view = `<div class="between"><h1>${labels()[2]}</h1>${btn(tr('Add member', 'Magdagdag', 'Añadir miembro'), 'member', '', 'primary', 'plus')}</div><p>${tr('Local scoring awards one point per meeting or training and three per project.', 'Isang puntos sa pulong o pagsasanay at tatlo sa proyekto.', 'Un punto por reunión o curso y tres por proyecto.')}</p><section class="panel">${membersList}</section>`
  if (p === 3)
    view = `<div class="between"><h1>${labels()[3]}</h1>${btn(tr('New post', 'Magsulat', 'Publicar'), 'post', '', 'primary', 'plus')}</div>${o.posts.map(board).join('') || empty('No posts yet.')}`
  if (p === 4)
    view = `<div class="between"><h1>${labels()[4]}</h1>${ui.data.root ? btn(tr('New organization', 'Bagong organisasyon', 'Nueva organización'), 'org', '', 'primary', 'plus') : ''}</div><section class="panel stack"><h2>${e(o.name)} · ${e(o.id)}</h2>${form('settings', orgFields(o), tr('Save changes', 'I-save', 'Guardar'))}<p>${tr('Existing ledgers keep their currency. No exchange rates are applied.', 'Hindi magbabago ang salapi ng kasalukuyang talaan.', 'Los libros existentes conservan su moneda.')}</p></section>`
  return `<div class="stack">${top}${view}</div>`
}
export function change(el) {
  if (el.name === 'language' || el.name === 'orgSwitch') {
    save(el.name === 'language' ? 'lang' : 'org', el.value)
    draw(true)
  }
}
export async function click(t, id) {
  const o = current(),
    m = o.members.find((x) => x.id === id),
    p = o.projects.find((x) => x.id === id)
  if (t === 'org')
    return modal(
      'Set up a chapter',
      form(
        t,
        input(
          'Unique chapter code',
          'code',
          'text',
          '',
          'required placeholder="e.g. lakeside"',
        ) + orgFields(),
        'Create workspace',
      ),
    )
  if (t === 'project')
    return modal(
      'New project',
      form(
        t,
        input('Project title', 'title') +
          input('Chair', 'owner') +
          select('Area of opportunity', 'area', areas) +
          input(
            'Budget in ' + o.currency,
            'budget',
            'text',
            '',
            'required inputmode="decimal"',
          ),
        'Create project',
      ),
    )
  if (t === 'open')
    return modal(
      p.title,
      `<div class="stack"><div class="between"><strong>Balance · ${fmt(balance(p), p.currency)}</strong>${tag(p.stage)}</div><div class="row">${btn('Add entry', 'ledger', id, 'primary', 'plus')}${btn('Change status', 'phase', id, 'secondary')}</div>${p.entries.map((x) => `<div class="between"><div>${e(x.memo)}<br><small>${e(x.date || 'Opening entry')}</small></div><strong>${x.type === 'Expense' ? '−' : '+'} ${fmt(x.amount, p.currency)}</strong></div>`).join('') || empty('No entries yet.')}</div>`,
    )
  if (t === 'phase')
    return modal(
      'Project status',
      form(
        t,
        select(
          'Stage',
          'stage',
          ['Planning', 'In progress', 'Completed'],
          p.stage,
        ),
        'Update status',
        id,
      ),
    )
  if (t === 'ledger')
    return modal(
      'Add ledger entry',
      form(
        t,
        select('Type', 'type', ['Expense', 'Income']) +
          input('Description', 'memo') +
          input(
            'Amount in ' + p.currency,
            'amount',
            'text',
            '',
            'required inputmode="decimal"',
          ) +
          input('Entry date', 'date', 'date', today()),
        'Record entry',
        id,
      ),
    )
  if (t === 'member')
    return modal(
      m ? 'Edit member' : 'Add member',
      form(
        t,
        input('Member name', 'name', 'text', m?.name) +
          input('Role', 'role', 'text', m?.role || 'Member') +
          select('Membership', 'status', states, m?.status) +
          select('Annual dues', 'dues', ['Pending', 'Paid', 'Waived'], m?.dues),
        'Save member',
        id,
      ),
    )
  if (t === 'credit')
    return modal(
      'Record participation',
      form(
        t,
        select('Activity', 'activity', ['Training', 'Meeting', 'Project']) +
          input('Activity name and date', 'what'),
        'Award points',
        id,
      ),
    )
  if (['post', 'reply'].includes(t))
    return modal(
      t === 'post' ? 'Community post' : 'Reply',
      form(
        t,
        input('Display name', 'author') +
          '<label>Message<textarea name="text" required maxlength="500" rows="4"></textarea></label>',
        'Publish to board',
        id,
      ),
    )
}
export async function submit(t, d, id) {
  await act(
    t,
    { ...d, org: current().id, id },
    tr('Saved', 'Nai-save', 'Guardado'),
    () => {
      if (t === 'org') {
        save('org', d.code.trim())
        go(0)
      }
    },
  )
  if (t === 'ledger' || t === 'phase') click('open', id)
}
