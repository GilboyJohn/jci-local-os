import {
  str,
  check,
  pick,
  day,
  item,
  allowed,
  requireScope,
  id,
} from './rules.js'

export const areas = [
  'Community impact',
  'Individual development',
  'Business & entrepreneurship',
  'International collaboration',
]
export const states = [
  'Prospect',
  'Orientation',
  'Inducted',
  'Active',
  'Inactive',
]
export const dues = ['Pending', 'Paid', 'Waived']
export const stages = ['Planning', 'In progress', 'Completed']
export const activities = ['Training', 'Meeting', 'Project']
export const entryTypes = ['Expense', 'Income']
export const currencies = [
  'PHP',
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'IDR',
  'INR',
  'SGD',
  'CAD',
  'AUD',
  'MYR',
  'THB',
  'ZAR',
  'MXN',
  'BRL',
  'NGN',
  'KES',
  'CHF',
  'KRW',
  'HKD',
  'TWD',
]
export const seed = () => ({
  orgs: [
    {
      id: 'river',
      name: 'River City',
      country: 'Philippines',
      currency: 'PHP',
      members: [
        {
          id: 'm1',
          name: 'Sam Rivera',
          role: 'Project chair',
          status: 'Active',
          dues: 'Paid',
          points: 8,
        },
        {
          id: 'm2',
          name: 'Alex Lim',
          role: 'Treasurer',
          status: 'Active',
          dues: 'Paid',
          points: 5,
        },
        {
          id: 'm3',
          name: 'Jo Cruz',
          role: 'Member',
          status: 'Orientation',
          dues: 'Pending',
          points: 1,
        },
      ],
      projects: [
        {
          id: 'p1',
          title: 'Mangrove restoration',
          area: areas[0],
          owner: 'Sam Rivera',
          budget: 4800000,
          currency: 'PHP',
          stage: 'In progress',
          entries: [
            { type: 'Income', memo: 'Sample sponsor grant', amount: 3750000 },
            { type: 'Expense', memo: 'Seedlings', amount: 1320000 },
          ],
        },
        {
          id: 'p2',
          title: 'Young leaders workshop',
          area: areas[1],
          owner: 'Alex Lim',
          budget: 1800000,
          currency: 'PHP',
          stage: 'Planning',
          entries: [],
        },
      ],
      posts: [
        {
          id: 'b1',
          author: 'Sam Rivera',
          text: 'Who can lead the shoreline survey on Saturday?',
          replies: [],
        },
      ],
    },
    {
      id: 'bay',
      name: 'Bay District',
      country: 'Canada',
      currency: 'CAD',
      members: [],
      projects: [],
      posts: [],
    },
  ],
})
export function project(s, u) {
  return {
    revision: s.revision,
    staff: u.staff,
    root: allowed(u, '*'),
    orgs: s.orgs.filter((o) => allowed(u, o.id)),
  }
}
export const digits = (currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits
// Format the integer and fractional parts separately so even a balance
// near MAX_SAFE_INTEGER keeps all its minor units when displayed.
export function formatMoney(locale, amount, currency) {
  const fmt = new Intl.NumberFormat(locale, { style: 'currency', currency })
  const n = fmt.resolvedOptions().maximumFractionDigits
  if (!n) return fmt.format(amount)
  const units = String(Math.abs(amount)).padStart(n + 1, '0')
  const sign = amount < 0 ? '-' : ''
  return fmt.format(sign + units.slice(0, -n) + '.' + units.slice(-n))
}
export function money(v, c) {
  const n = digits(c),
    text = str(v, 14)
  check(
    new RegExp(
      n ? '^[0-9]{1,9}([.][0-9]{1,' + n + '})?$' : '^[0-9]{1,9}$',
    ).test(text),
    n ? 'precision' : 'noDecimals',
    { digits: n },
  )
  const [a, b = ''] = text.split('.')
  const amount = Number(a) * 10 ** n + Number(b.padEnd(n, '0'))
  check(amount > 0, 'positive')
  return amount
}
export function apply(s, t, d, u) {
  if (t === 'org') {
    requireScope(u, '*')
    const code = str(d.code, 30)
    check(
      /^[a-z][a-z0-9-]+$/.test(code) && !s.orgs.some((o) => o.id === code),
      'unique',
    )
    s.orgs.push({
      id: code,
      name: str(d.name),
      country: str(d.country),
      currency: pick(d.currency, currencies),
      members: [],
      projects: [],
      posts: [],
    })
    return
  }
  requireScope(u, d.org)
  const o = item(s.orgs, d.org)
  if (t === 'settings') {
    Object.assign(o, {
      name: str(d.name),
      country: str(d.country),
      currency: pick(d.currency, currencies),
    })
    return
  }
  if (t === 'project') {
    o.projects.unshift({
      id: id(),
      title: str(d.title),
      area: pick(d.area, areas),
      owner: str(d.owner),
      budget: money(d.budget, o.currency),
      currency: o.currency,
      stage: 'Planning',
      entries: [],
    })
    return
  }
  if (t === 'ledger') {
    const p = item(o.projects, d.id)
    const entry = {
      amount: money(d.amount, p.currency),
      memo: str(d.memo, 150),
      type: pick(d.type, entryTypes),
      date: day(d.date),
    }
    check(
      Number.isSafeInteger(
        p.entries.reduce((sum, x) => sum + x.amount, entry.amount),
      ),
      'limit',
    )
    p.entries.unshift(entry)
    return
  }
  if (t === 'phase') {
    const p = item(o.projects, d.id)
    p.stage = pick(d.stage, stages)
    return
  }
  if (t === 'member') {
    const m = d.id ? item(o.members, d.id) : { id: id(), points: 0 }
    Object.assign(m, {
      name: str(d.name),
      role: str(d.role),
      dues: pick(d.dues, dues),
      status: pick(d.status, states),
    })
    if (!d.id) o.members.push(m)
    return
  }
  if (t === 'credit') {
    const m = item(o.members, d.id)
    const activity = pick(d.activity, activities)
    const log = (m.log ??= [])
    const what = str(d.what)
    check(
      !log.some((l) => l.what === what && l.activity === activity),
      'duplicate',
    )
    log.push({ what, activity })
    m.points += activity === 'Project' ? 3 : 1
    return
  }
  if (t === 'post' || t === 'reply') {
    const post = {
      id: id(),
      text: str(
        typeof d.text === 'string' ? d.text.replace(/[\r\n]+/g, ' ') : d.text,
        500,
      ),
      author: str(d.author),
    }
    if (t === 'post') o.posts.unshift({ ...post, replies: [] })
    else item(o.posts, d.id).replies.push(post)
    return
  }
  check(false)
}
