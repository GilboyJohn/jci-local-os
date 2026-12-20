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
  today,
  modal,
  act,
  go,
  draw,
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
  const names = locales[lang()]
  if (!ui.data?.orgs.length)
    return [tr('Chapter access', 'Pagpasok sa sangay', 'Acceso al capítulo')]
  if (ui.data.staff) return names
  // Keep board links at #3 across role changes. Only staff have a setup tab.
  return [
    names[0],
    names[1],
    tr('Membership', 'Pagiging miyembro', 'Membresía'),
    names[3],
  ]
}
function current() {
  // A chapter switch in another tab must not redirect a pending form.
  const selected = ui.filter.org ?? ui.load('org', '')
  return ui.data.orgs.find((o) => o.id === selected) || ui.data.orgs[0]
}
function switchChapter(id) {
  save('org', id)
  ui.filter.org = id
}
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
function projectCard(p) {
  const heading = ui.page === 1 ? 'h2' : 'h3'
  const summary = `<div class="between">${tag(p.stage)}<small>${e(p.area)}</small></div>
    <${heading}>${e(p.title)}</${heading}>`
  if (!ui.data.staff) return `<article class="project">${summary}</article>`
  const spent = activity(p, 'Expense')
  return `<article class="project">${summary}<p>${e(p.owner)}</p>
    <progress value="${Math.min(spent, p.budget)}" max="${e(p.budget)}" aria-label="Expenses against budget"></progress>
    <div class="between"><small>${fmt(spent, p.currency)} / ${fmt(p.budget, p.currency)}</small>
    ${btn(tr('Ledger', 'Talaan', 'Libro'), 'open', p.id, 'plain', 'wallet')}</div></article>`
}
function board(b) {
  const reply = tr('Reply', 'Sagutin', 'Responder')
  const replies = b.replies
    .map(
      (r) =>
        `<li><strong><bdi>${e(r.author)}</bdi></strong><p dir="auto">${e(r.text)}</p></li>`,
    )
    .join('')
  return `<article class="panel thread">
    <strong><bdi>${e(b.author)}</bdi></strong><p dir="auto">${e(b.text)}</p>
    ${replies ? `<ol role="list">${replies}</ol>` : ''}
    <button type="button" class="secondary" data-do="reply" data-id="${e(b.id)}"
      aria-label="${reply} · ${e(b.author)} · ${e(b.text.slice(0, 48))}">${icon('message-circle')}${reply}</button>
    </article>`
}
const language = () =>
  select(
    tr('Language', 'Wika', 'Idioma'),
    'language',
    [
      ['en', 'English'],
      ['fil', 'Filipino'],
      ['es', 'Español'],
    ],
    lang(),
  )
const newOrg = () =>
  btn(
    tr('New organization', 'Bagong organisasyon', 'Nueva organización'),
    'org',
    '',
    'primary',
    'plus',
  )
const openBoard = () =>
  link(
    tr('Open board', 'Buksan ang usapan', 'Abrir foro'),
    3,
    'primary',
    'message-circle',
  )
const accountButton = () =>
  btn(tr('Open account', 'Buksan ang account', 'Abrir cuenta'), 'account')
function accessView() {
  let title, copy, actions
  if (ui.data.root) {
    title = tr(
      'Set up your first chapter',
      'Gumawa ng unang sangay',
      'Crea tu primer capítulo',
    )
    copy = tr(
      'Choose a chapter code, country and currency.',
      'Pumili ng code, bansa at salapi.',
      'Elige un código, país y moneda.',
    )
    actions = newOrg()
  } else if (ui.data.account?.requestedRole) {
    const requested = ui.data.access?.locations.find(
      (loc) => loc.id === ui.data.account.requestedScope,
    )
    title = tr(
      'Request pending',
      'Naghihintay ng pag-apruba',
      'Solicitud pendiente',
    )
    copy =
      (requested ? `<bdi>${e(requested.name)}</bdi> · ` : '') +
      tr(
        'Sign in again after an administrator approves your request. You can review or change the request in your account.',
        'Mag-sign in muli kapag inaprubahan na ang kahilingan. Maaari mo itong tingnan o baguhin sa iyong account.',
        'Vuelve a iniciar sesión cuando un administrador apruebe tu solicitud. Puedes consultarla o cambiarla en tu cuenta.',
      )
    actions = accountButton()
  } else if (ui.data.account) {
    title = tr(
      'Request chapter access',
      'Humiling ng access sa sangay',
      'Solicita acceso al capítulo',
    )
    copy = tr(
      'Open your account to request member or officer access. Sign in again after approval.',
      'Buksan ang account para humiling ng access bilang miyembro o opisyal. Mag-sign in muli pagkatapos maaprubahan.',
      'Abre tu cuenta para solicitar acceso como miembro o directivo. Vuelve a iniciar sesión tras la aprobación.',
    )
    actions = accountButton()
  } else {
    title = tr(
      'Join your chapter',
      'Sumali sa iyong sangay',
      'Únete a tu capítulo',
    )
    copy = tr(
      'Sign in to follow chapter projects and join the discussion. New here? Create an account to request access.',
      'Mag-sign in para subaybayan ang mga proyekto at makisali sa usapan. Gumawa ng account para humiling ng access.',
      'Inicia sesión para seguir los proyectos y participar en el foro. Crea una cuenta para solicitar acceso.',
    )
    actions =
      btn(tr('Sign in', 'Mag-sign in', 'Iniciar sesión'), 'login') +
      btn(
        tr('Create account', 'Gumawa ng account', 'Crear cuenta'),
        'register',
        '',
        'secondary',
      )
  }
  return `<div class="stack"><div class="orgbar row">${language()}</div>
    <section class="banner access">${shore()}<div class="stack">
      <h1>${title}</h1><p>${copy}</p><div class="row">${actions}</div>
    </div></section></div>`
}
function membership(o) {
  return `<section class="panel stack"><h2>${e(o.name)} · ${e(o.country)}</h2>
    <p><strong><bdi>${e(ui.data.account.displayName)}</bdi></strong> · ${tr('Member', 'Miyembro', 'Miembro')}</p>
    <p>${tr('You can follow projects, post updates and reply on the chapter board. Officers manage the roster and project finances.', 'Maaari mong subaybayan ang mga proyekto, mag-post at sumagot sa usapan. Mga opisyal ang namamahala sa talaan ng miyembro at pananalapi.', 'Puedes seguir proyectos, publicar y responder en el foro del capítulo. Los directivos gestionan la lista de miembros y las finanzas.')}</p>
    <div>${accountButton()}</div></section>`
}
function memberList(o) {
  const p = ui.page
  return (
    [...o.members]
      .sort((a, b) => b.points - a.points)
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
  )
}
export function render() {
  const o = current(),
    p = ui.page
  if (!o) return accessView()
  ui.filter.org = o.id
  const { staff, root, orgs } = ui.data
  const names = labels()
  const organization = root
    ? select(
        tr('Chapter', 'Sangay', 'Capítulo'),
        'orgSwitch',
        orgs.map((x) => [x.id, x.name]),
        o.id,
      )
    : `<strong><bdi>${e(o.name)}</bdi> · ${staff ? tr('Officer', 'Opisyal', 'Directivo') : tr('Member', 'Miyembro', 'Miembro')}</strong>`
  const top = `<div class="between orgbar">${organization}${language()}</div>`
  const cards = () =>
    o.projects.map(projectCard).join('') ||
    empty(
      staff
        ? tr(
            'Create a project to start tracking funds.',
            'Gumawa ng unang proyekto.',
            'Crea un proyecto.',
          )
        : tr(
            'No projects yet.',
            'Wala pang proyekto.',
            'Aún no hay proyectos.',
          ),
    )
  const add = staff
    ? btn(
        tr('New project', 'Bagong proyekto', 'Nuevo proyecto'),
        'project',
        '',
        'primary',
        'plus',
      )
    : ''
  let view
  if (!p) {
    const open = o.projects.filter((x) => x.stage !== 'Completed').length
    const projects =
      open === 1
        ? tr('open project', 'aktibong proyekto', 'proyecto abierto')
        : tr('open projects', 'aktibong proyekto', 'proyectos abiertos')
    const count = staff
      ? ` · ${o.members.length} ${o.members.length === 1 ? tr('member', 'miyembro', 'miembro') : names[2].toLowerCase()}`
      : ''
    const ranking = staff
      ? `<h2>${tr('Member ranking', 'Ranggo ng miyembro', 'Clasificación')}</h2><div>${memberList(o)}</div>`
      : ''
    view = `<section class="banner">${shore()}<div class="stack"><h1>${e(o.name)}</h1>
      <p>${open} ${projects}${count} · ${e(o.country)}</p><div>${staff ? add : openBoard()}</div></div></section>
      <div class="split"><section class="stack">
        <div class="between"><h2>${names[1]}</h2>${link(tr('View all', 'Lahat', 'Ver todos'), 1, 'plain', 'arrow-right')}</div>
        ${cards()}</section><aside class="stack">${ranking}<h2>${names[3]}</h2>
        ${o.posts.length ? board(o.posts[0]) : staff ? openBoard() : empty(tr('No posts yet.', 'Wala pang post.', 'Aún no hay publicaciones.'))}</aside></div>`
  }
  if (p === 1)
    view = `<div class="between"><h1>${names[1]}</h1>${add}</div><div class="grid">${cards()}</div>`
  if (p === 2 && !staff) view = `<h1>${names[2]}</h1>${membership(o)}`
  if (p === 2 && staff)
    view = `<div class="between"><h1>${names[2]}</h1>${btn(tr('Add member', 'Magdagdag', 'Añadir miembro'), 'member', '', 'primary', 'plus')}</div><p>${tr('Local scoring awards one point per meeting or training and three per project.', 'Isang puntos sa pulong o pagsasanay at tatlo sa proyekto.', 'Un punto por reunión o curso y tres por proyecto.')}</p><section class="panel">${memberList(o)}</section>`
  if (p === 3)
    view = `<div class="between"><h1>${names[3]}</h1>${btn(tr('New post', 'Magsulat', 'Publicar'), 'post', '', 'primary', 'plus')}</div>${o.posts.map(board).join('') || empty(tr('No posts yet.', 'Wala pang post.', 'Aún no hay publicaciones.'))}`
  if (p === 4 && staff)
    view = `<div class="between"><h1>${names[4]}</h1>${root ? newOrg() : ''}</div><section class="panel stack"><h2>${e(o.name)} · ${e(o.id)}</h2>${form('settings', orgFields(o), tr('Save changes', 'I-save', 'Guardar'))}<p>${tr('Existing ledgers keep their currency. No exchange rates are applied.', 'Hindi magbabago ang salapi ng kasalukuyang talaan.', 'Los libros existentes conservan su moneda.')}</p></section>`
  return `<div class="stack">${top}${view}</div>`
}
export function change(el) {
  if (el.name === 'language' || el.name === 'orgSwitch') {
    if (el.name === 'language') save('lang', el.value)
    else switchChapter(el.value)
    draw(true)
  }
}
export async function click(t, id) {
  const o = current()
  if (t === 'org' && ui.data.root)
    return modal(
      'Set up a chapter',
      form(
        t,
        input(
          'Unique chapter code',
          'code',
          'text',
          '',
          'required minlength="2" maxlength="30" autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="code-hint"',
        ) +
          '<small id="code-hint">Start with a lowercase letter. Use lowercase letters, numbers and hyphens.</small>' +
          orgFields(),
        'Create workspace',
      ),
    )
  if (!o) return
  if (t === 'post' || t === 'reply') {
    const post = t === 'reply' && o.posts.find((b) => b.id === id)
    if (t === 'reply' && !post) return
    const author = ui.shared
      ? ui.data.account.displayName
      : 'Demo administrator'
    const context = post
      ? `<blockquote><strong><bdi>${e(post.author)}</bdi></strong><p dir="auto">${e(post.text)}</p></blockquote>`
      : ''
    return modal(
      post
        ? tr('Reply', 'Sagutin', 'Responder')
        : tr('Community post', 'Mag-post', 'Publicación'),
      form(
        t,
        `${context}<div class="stack tight">
          <label for="board-text">${tr('Message', 'Mensahe', 'Mensaje')}</label>
          <small id="board-audience">${tr('Posting as', 'Magpo-post bilang', 'Publicas como')} <bdi>${e(author)}</bdi> · <bdi>${e(o.name)}</bdi></small>
          <textarea id="board-text" name="text" required maxlength="500" rows="4" dir="auto" aria-describedby="board-audience board-limit"></textarea>
          <small id="board-limit">${tr('Up to 500 characters', 'Hanggang 500 karakter', 'Hasta 500 caracteres')}</small>
        </div>`,
        post
          ? tr('Post reply', 'Ipadala ang sagot', 'Enviar respuesta')
          : tr('Publish to board', 'I-post sa usapan', 'Publicar en el foro'),
        id,
      ),
    )
  }
  if (!ui.data.staff) return
  const m = o.members.find((x) => x.id === id)
  const p = o.projects.find((x) => x.id === id)
  if (['open', 'phase', 'ledger'].includes(t) && !p) return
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
          input(
            'Chapter role',
            'role',
            'text',
            m?.role || 'Member',
            'required aria-describedby="role-hint"',
          ) +
          '<small id="role-hint">This roster title does not change account access.</small>' +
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
}
export async function submit(t, d, id) {
  const o = current()
  if (
    t === 'org'
      ? !ui.data.root
      : !o || (!ui.data.staff && t !== 'post' && t !== 'reply')
  )
    return
  await act(
    t,
    { ...d, org: o?.id, id },
    tr('Saved', 'Nai-save', 'Guardado'),
    () => {
      if (t === 'org') {
        switchChapter(d.code.trim())
        go(0)
      }
    },
  )
  if (t === 'ledger' || t === 'phase') click('open', id)
}
