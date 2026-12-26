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
  delete ui.filter.stage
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
const stageNames = [
  ['Planning', 'Pagpaplano', 'Planificación'],
  ['In progress', 'Isinasagawa', 'En curso'],
  ['Completed', 'Tapos', 'Completado'],
]
const stageName = (stage) => tr(...stageNames.find(([key]) => key === stage))
const stageClass = (stage) =>
  ['planning', 'working', 'complete'][
    stageNames.findIndex(([key]) => key === stage)
  ]
const areaName = (area) =>
  tr(
    area,
    [
      'Epekto sa komunidad',
      'Personal na pag-unlad',
      'Negosyo at pagnenegosyo',
      'Pandaigdigang pagtutulungan',
    ][areas.indexOf(area)],
    [
      'Impacto comunitario',
      'Desarrollo individual',
      'Empresa y emprendimiento',
      'Colaboración internacional',
    ][areas.indexOf(area)],
  )
const avatar = (name) =>
  `<span class="initials" aria-hidden="true">${e(
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join('')
      .toLocaleUpperCase(),
  )}</span>`
const stageLabel = (stage) =>
  `<span class="phase ${stageClass(stage)}">${stageName(stage)}</span>`
function projectFlow(projects) {
  if (!projects.length) return ''
  let offset = 0
  const n = projects.length
  const steps = stageNames.map((labels) => {
    const count = projects.filter((p) => p.stage === labels[0]).length
    const start = offset
    offset += count
    return {
      name: tr(...labels),
      key: stageClass(labels[0]),
      count,
      width: (count / n) * 100,
      start: (start / n) * 100,
    }
  })
  return `<figure class="project-flow">
    <svg viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">${steps.map((s) => `<rect class="${s.key}" width="${s.width}" height="4" x="${s.start}"/>`).join('')}</svg>
    <figcaption>${steps.map((s) => `<span class="${s.key}"><b>${s.count}</b> ${s.name}</span>`).join('')}</figcaption></figure>`
}
function budget(p) {
  const spent = activity(p, 'Expense')
  const ratio = spent / p.budget
  const percent = new Intl.NumberFormat(lang(), {
    style: 'percent',
    maximumFractionDigits: 1,
  }).format(ratio)
  return `<div class="budget${ratio > 1 ? ' over' : ''}">
    <div class="between"><span>${tr('Budget spent', 'Nagamit na badyet', 'Presupuesto usado')}</span><strong>${percent}</strong></div>
    <progress value="${Math.min(spent, p.budget)}" max="${e(p.budget)}" aria-label="${tr('Expenses against budget', 'Gastos at badyet', 'Gasto del presupuesto')} · ${e(p.title)}"></progress>
    <small>${fmt(spent, p.currency)} / ${fmt(p.budget, p.currency)}</small>
  </div>`
}
function projectCard(p) {
  const heading = ui.page === 1 ? 'h2' : 'h3'
  const label = tr('Ledger', 'Talaan', 'Libro')
  return `<article class="project">
    <div class="between"><small>${areaName(p.area)}</small>${stageLabel(p.stage)}</div>
    <${heading}>${e(p.title)}</${heading}>
    ${
      ui.data.staff
        ? `<div class="project-owner">${icon('user-round', 16)} ${e(p.owner)}</div>
      ${budget(p)}
      <div class="between totals"><span>${tr('Ledger balance', 'Balanse sa talaan', 'Saldo contable')} <strong>${fmt(balance(p), p.currency)}</strong></span>
      <button type="button" data-do="open" data-id="${e(p.id)}" class="secondary" aria-label="${label} · ${e(p.title)}">${icon('wallet', 17)}${label}</button></div>`
        : ''
    }
    </article>`
}
function ledger(p) {
  const income = tr('Income', 'Kita', 'Ingresos'),
    expense = tr('Expenses', 'Gastos', 'Gastos')
  return `<div class="ledger stack"><div class="between"><strong>${tr('Ledger balance', 'Balanse sa talaan', 'Saldo contable')} · ${fmt(balance(p), p.currency)}</strong>${stageLabel(p.stage)}</div>
    <div class="cash-flow">
      <div>${income}<strong>${fmt(activity(p, 'Income'), p.currency)}</strong></div>
      <div>${expense}<strong>${fmt(activity(p, 'Expense'), p.currency)}</strong></div>
    </div>
    ${budget(p)}
    <div class="row">${btn(tr('Add entry', 'Itala', 'Añadir asiento'), 'ledger', p.id, 'primary', 'plus')}${btn(tr('Change status', 'Palitan ang katayuan', 'Cambiar estado'), 'phase', p.id, 'secondary')}</div>
    <div>${p.entries.map((x) => `<div class="transfer"><div>${e(x.memo)}<br><small>${e(x.date || tr('Opening entry', 'Panimulang tala', 'Asiento inicial'))}</small></div><strong class="${x.type === 'Expense' ? 'debit' : 'credit'}">${x.type === 'Expense' ? '−' : '+'} ${fmt(x.amount, p.currency)}</strong></div>`).join('') || empty(tr('No entries yet.', 'Wala pang tala.', 'Aún no hay asientos.'))}</div></div>`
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
    <div class="row">${avatar(b.author)}<strong><bdi>${e(b.author)}</bdi></strong></div><p dir="auto">${e(b.text)}</p>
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
      'Follow local projects and join the conversation on your chapter board. Create an account to request access.',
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
  return `<div class="invitation">
    <section class="welcome">
      <div class="welcome-copy">
        <h1>${title}</h1><p>${copy}</p>
        <div class="row">${actions}</div>
      </div>
      ${shore()}
    </section>
    <div class="orgbar between">${language()}
    <details class="help"><summary>${tr('How chapter access works', 'Paano sumali sa sangay', 'Cómo funciona el acceso')}</summary>
    <p>${tr('Choose a chapter and role in your account. An administrator reviews the request. Once approved, sign in again to see your chapter.', 'Piliin ang sangay at tungkulin sa iyong account. Susuriin ito ng tagapangasiwa. Mag-sign in muli kapag naaprubahan na.', 'Elige el capítulo y el rol en tu cuenta. Un administrador revisará tu solicitud. Tras la aprobación, inicia sesión de nuevo.')}</p></details>
    </div></div>`
}
const rosterTerms = {
  Prospect: ['Kandidato', 'Aspirante'],
  Orientation: ['Oryentasyon', 'Orientación'],
  Inducted: ['Nanumpa', 'Incorporado'],
  Active: ['Aktibo', 'Activo'],
  Inactive: ['Hindi aktibo', 'Inactivo'],
  Pending: ['Hindi pa bayad', 'Pendiente'],
  Paid: ['Bayad na', 'Pagada'],
  Waived: ['May eksemsiyon', 'Exenta'],
  Training: ['Pagsasanay', 'Capacitación'],
  Meeting: ['Pulong', 'Reunión'],
  Project: ['Proyekto', 'Proyecto'],
}
const term = (key) => tr(key, ...rosterTerms[key])
const termOptions = (keys) => keys.map((key) => [key, term(key)])
function membership(o) {
  const name = ui.data.account.displayName
  return `<div class="membership">
      <section class="chapter-card">
        <div class="card-name">${avatar(name)}<h2><bdi>${e(name)}</bdi></h2></div>
        <p>${tr('Member', 'Miyembro', 'Miembro')}</p>
        <p><strong>${e(o.name)}</strong> · ${e(o.country)}</p>
        ${shore()}
      </section>
    <div class="stack"><h2>${tr('Chapter access', 'Pagpasok sa sangay', 'Acceso al capítulo')}</h2><p>${tr('You can follow projects, post updates and reply on the chapter board. Officers manage the roster and project finances.', 'Maaari mong subaybayan ang mga proyekto, mag-post at sumagot sa usapan. Mga opisyal ang namamahala sa talaan ng miyembro at pananalapi.', 'Puedes seguir proyectos, publicar y responder en el foro del capítulo. Los directivos gestionan la lista de miembros y las finanzas.')}</p>
    <div class="row">${accountButton()}${link(labels()[1], 1, 'secondary', 'folder-open')}</div></div></div>`
}
function memberList(o) {
  const roster = ui.page === 2
  const sorted = [...o.members].sort((a, b) => b.points - a.points)
  const highest = sorted[0]?.points || 1
  const edit = tr('Edit', 'Baguhin', 'Editar'),
    credit = tr('Log activity', 'Itala', 'Registrar')
  if (!sorted.length)
    return empty(
      tr(
        'Add your first member.',
        'Magdagdag ng miyembro.',
        'Añade un miembro.',
      ),
    )
  return `<ol class="people" role="list">${sorted
    .slice(0, roster ? sorted.length : 5)
    .map(
      (m, i) =>
        `<li>
      <span class="rank">${i + 1}</span>
      ${avatar(m.name)}
      <div class="member-info"><strong>${e(m.name)}</strong>
        <small>${e(m.role)}${roster ? ' · ' + term(m.status) : ''}</small>
        ${roster ? `<small>${tr('Dues', 'Bayarin', 'Cuotas')} · ${term(m.dues)}</small>` : ''}
        <svg viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true"><rect height="2" width="${(100 * m.points) / highest}"/></svg>
      </div>
      <strong class="points">${m.points} ${m.points === 1 ? tr('pt', 'puntos', 'pto') : tr('pts', 'puntos', 'pts')}</strong>
      ${roster ? `<div class="row"><button type="button" class="secondary" data-do="member" data-id="${e(m.id)}" aria-label="${edit} · ${e(m.name)}">${icon('pencil', 16)}${edit}</button><button type="button" class="primary" data-do="credit" data-id="${e(m.id)}" aria-label="${credit} · ${e(m.name)}">${icon('plus', 16)}${credit}</button></div>` : ''}
    </li>`,
    )
    .join('')}</ol>`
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
  const top = `<div class="between orgbar">${!root && !p ? `<strong>${icon(staff ? 'shield-check' : 'user-round', 17)} ${staff ? tr('Officer', 'Opisyal', 'Directivo') : tr('Member', 'Miyembro', 'Miembro')}</strong>` : organization}${language()}</div>`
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
    const ranking = staff
      ? `<section class="paper"><div class="between section-title"><h2>${tr('Member ranking', 'Ranggo ng miyembro', 'Clasificación')}</h2>${link(names[2], 2, 'plain', 'arrow-right')}</div>${memberList(o)}</section>`
      : ''
    const boardView = `<section class="paper board-preview"><div class="between section-title"><h2>${names[3]}</h2>${link(tr('View all', 'Lahat', 'Ver todos'), 3, 'plain', 'arrow-right')}</div>
      ${o.posts.length ? board(o.posts[0]) : empty(tr('No posts yet.', 'Wala pang post.', 'Aún no hay publicaciones.'))}</section>`
    view = `<div class="between desk-title"><div><h1>${e(o.name)}</h1><p class="muted">${icon('map-pin', 16)} ${e(o.country)}${staff ? ' · ' + o.members.length + ' ' + (o.members.length === 1 ? tr('member', 'miyembro', 'miembro') : names[2].toLowerCase()) : ''}</p></div>
      ${staff ? add : openBoard()}</div>
      <div class="desk-layout"><section class="paper project-list">
        <div class="between section-title"><h2>${names[1]} (${o.projects.length})</h2>${link(tr('View all', 'Lahat', 'Ver todos'), 1, 'plain', 'arrow-right')}</div>
        ${projectFlow(o.projects)}
        ${o.projects.length ? o.projects.slice(0, 3).map(projectCard).join('') : cards()}
      </section><aside class="stack">${ranking}${boardView}</aside></div>`
  }
  if (p === 1) {
    const filtered = stageNames.find(([key]) => key === ui.filter.stage)?.[0]
    const all = tr('All stages', 'Lahat', 'Todas las etapas')
    const options = [
      ['', all],
      ...stageNames.map((labels) => [labels[0], tr(...labels)]),
    ]
    const matches = filtered
      ? o.projects.filter((p) => p.stage === filtered)
      : o.projects
    view = `<div class="between desk-title"><h1>${names[1]}</h1>${add}</div>
      <div class="orgbar between">${select(tr('Stage', 'Yugto', 'Etapa'), 'stageFilter', options, filtered || '')}<strong>${matches.length} / ${o.projects.length}</strong></div>
      <div class="project-catalog">${!o.projects.length ? cards() : matches.map(projectCard).join('') || empty(tr('No projects at this stage.', 'Walang proyekto sa yugtong ito.', 'No hay proyectos en esta etapa.'))}</div>`
  }

  if (p === 2 && !staff) view = `<h1>${names[2]}</h1>${membership(o)}`
  if (p === 2 && staff)
    view = `<div class="between"><h1>${names[2]}</h1>${btn(tr('Add member', 'Magdagdag', 'Añadir miembro'), 'member', '', 'primary', 'plus')}</div><p>${tr('Local scoring awards one point per meeting or training and three per project.', 'Isang puntos sa pulong o pagsasanay at tatlo sa proyekto.', 'Un punto por reunión o curso y tres por proyecto.')}</p><section class="panel">${memberList(o)}</section>`
  if (p === 3)
    view = `<div class="between"><h1>${names[3]}</h1>${btn(tr('New post', 'Magsulat', 'Publicar'), 'post', '', 'primary', 'plus')}</div>${o.posts.map(board).join('') || empty(tr('No posts yet.', 'Wala pang post.', 'Aún no hay publicaciones.'))}`
  if (p === 4 && staff)
    view = `<div class="between"><h1>${names[4]}</h1>${root ? newOrg() : ''}</div><section class="panel stack"><h2>${e(o.name)} · ${e(o.id)}</h2>${form('settings', orgFields(o), tr('Save changes', 'I-save', 'Guardar'))}<p>${tr('Existing ledgers keep their currency. No exchange rates are applied.', 'Hindi magbabago ang salapi ng kasalukuyang talaan.', 'Los libros existentes conservan su moneda.')}</p></section>`
  return `<div class="chapter stack">${top}<div class="stack chapter-view page-${p}">${view}</div></div>`
}
export function change(el) {
  if (el.name === 'stageFilter') {
    ui.filter.stage = el.value
    draw(true)
    return
  }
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
      tr('Set up a chapter', 'Gumawa ng sangay', 'Crear capítulo'),
      form(
        t,
        input(
          tr(
            'Unique chapter code',
            'Natatanging code ng sangay',
            'Código único del capítulo',
          ),
          'code',
          'text',
          '',
          'required minlength="2" maxlength="30" autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="code-hint"',
        ) +
          '<small id="code-hint">' +
          tr(
            'Start with a lowercase letter. Use lowercase letters, numbers and hyphens.',
            'Magsimula sa maliit na titik. Gumamit ng maliliit na titik, numero at gitling.',
            'Empieza con una letra minúscula. Usa minúsculas, números y guiones.',
          ) +
          '</small>' +
          orgFields(),
        tr('Create workspace', 'Gumawa ng workspace', 'Crear espacio'),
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
      tr('New project', 'Bagong proyekto', 'Nuevo proyecto'),
      form(
        t,
        input(
          tr('Project title', 'Pangalan ng proyekto', 'Nombre del proyecto'),
          'title',
        ) +
          input(tr('Chair', 'Tagapangulo', 'Responsable'), 'owner') +
          select(
            tr('Area of opportunity', 'Larangan', 'Área de oportunidad'),
            'area',
            areas.map((area) => [area, areaName(area)]),
          ) +
          input(
            tr('Budget in ', 'Badyet sa ', 'Presupuesto en ') + o.currency,
            'budget',
            'text',
            '',
            'required inputmode="decimal"',
          ),
        tr('Create project', 'Lumikha ng proyekto', 'Crear proyecto'),
      ),
    )
  if (t === 'open') return modal(p.title, ledger(p))
  if (t === 'phase')
    return modal(
      tr('Project status', 'Katayuan ng proyekto', 'Estado del proyecto'),
      form(
        t,
        select(
          tr('Stage', 'Yugto', 'Etapa'),
          'stage',
          stageNames.map((labels) => [labels[0], tr(...labels)]),
          p.stage,
        ),
        tr('Update status', 'Baguhin ang katayuan', 'Actualizar estado'),
        id,
      ),
    )
  if (t === 'ledger')
    return modal(
      tr('Add ledger entry', 'Magdagdag ng tala', 'Añadir asiento'),
      form(
        t,
        select(tr('Type', 'Uri', 'Tipo'), 'type', [
          ['Expense', tr('Expense', 'Gastos', 'Gasto')],
          ['Income', tr('Income', 'Kita', 'Ingreso')],
        ]) +
          input(tr('Description', 'Paglalarawan', 'Descripción'), 'memo') +
          input(
            tr('Amount in ', 'Halaga sa ', 'Importe en ') + p.currency,
            'amount',
            'text',
            '',
            'required inputmode="decimal"',
          ) +
          input(
            tr('Entry date', 'Petsa', 'Fecha del asiento'),
            'date',
            'date',
            today(),
          ),
        tr('Record entry', 'Itala', 'Registrar asiento'),
        id,
      ),
    )
  if (t === 'member')
    return modal(
      m
        ? tr('Edit member', 'Baguhin ang miyembro', 'Editar miembro')
        : tr('Add member', 'Magdagdag ng miyembro', 'Añadir miembro'),
      form(
        t,
        input(
          tr('Member name', 'Pangalan ng miyembro', 'Nombre del miembro'),
          'name',
          'text',
          m?.name,
        ) +
          input(
            tr('Chapter role', 'Tungkulin', 'Cargo'),
            'role',
            'text',
            m?.role || 'Member',
            'required aria-describedby="role-hint"',
          ) +
          '<small id="role-hint">' +
          tr(
            'This roster title does not change account access.',
            'Hindi nito binabago ang access sa account.',
            'Este cargo no modifica el acceso de la cuenta.',
          ) +
          '</small>' +
          select(
            tr('Membership', 'Katayuan', 'Membresía'),
            'status',
            termOptions(states),
            m?.status,
          ) +
          select(
            tr('Annual dues', 'Taunang bayarin', 'Cuota anual'),
            'dues',
            termOptions(['Pending', 'Paid', 'Waived']),
            m?.dues,
          ),
        tr('Save member', 'I-save ang miyembro', 'Guardar miembro'),
        id,
      ),
    )
  if (t === 'credit' && m)
    return modal(
      tr(
        'Record participation',
        'Itala ang paglahok',
        'Registrar participación',
      ),
      form(
        t,
        `<p class="credit-name">${icon('award')} ${e(m.name)}</p>` +
          select(
            tr('Activity', 'Gawain', 'Actividad'),
            'activity',
            termOptions(['Training', 'Meeting', 'Project']),
          ) +
          input(
            tr(
              'Activity name and date',
              'Pangalan at petsa ng gawain',
              'Nombre y fecha de la actividad',
            ),
            'what',
          ),
        tr('Award points', 'Magbigay ng puntos', 'Asignar puntos'),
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
      if (t === 'project') delete ui.filter.stage
      if (t === 'org') {
        switchChapter(d.code.trim())
        go(0)
      }
    },
  )
  if (t === 'ledger' || t === 'phase') click('open', id)
}
