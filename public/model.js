import { str, check, pick, day, item, id } from './rules.js'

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

// Only the authenticated account determines access. Directory titles and dues
// describe a chapter's roster and never grant privileges to a login.
function access(s, u) {
  const none = { root: false, staff: false, orgs: [] }
  if (!u?.id || !u.scope) return none
  if (u.scope === '*')
    return u.staff === true && u.role === 'admin'
      ? { root: true, staff: true, orgs: s.orgs }
      : none
  const officer = u.role === 'officer' && u.staff === true
  const member = u.role === 'member' && u.staff === false
  if (!officer && !member) return none
  const org = s.orgs.find((o) => o.id === u.scope)
  return org ? { root: false, staff: officer, orgs: [org] } : none
}

// Keep stable account IDs in storage only, including for replies.
const message = ({ id, author, text }) => ({ id, author, text })
export function project(s, u) {
  const { root, staff, orgs } = access(s, u)
  return {
    revision: s.revision,
    staff,
    root,
    orgs: orgs.map((o) => {
      const posts = o.posts.map((post) => ({
        ...message(post),
        replies: post.replies.map(message),
      }))
      if (staff) return { ...o, posts }
      return {
        id: o.id,
        name: o.name,
        country: o.country,
        projects: o.projects.map(({ id, title, area, stage }) => ({
          id,
          title,
          area,
          stage,
        })),
        posts,
      }
    }),
  }
}

export const digits = (currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits
export function money(v, c) {
  const n = digits(c),
    text = str(v, 14)
  check(
    new RegExp(
      n ? '^[0-9]{1,9}([.][0-9]{1,' + n + '})?$' : '^[0-9]{1,9}$',
    ).test(text),
    'Use a positive amount with up to ' + n + ' decimal places.',
  )
  const [a, b = ''] = text.split('.')
  const amount = Number(a) * 10 ** n + Number(b.padEnd(n, '0'))
  check(amount > 0, 'Enter an amount above zero.')
  return amount
}
export function apply(s, t, d, u) {
  const { root, staff, orgs } = access(s, u)
  if (t === 'org') {
    check(root, 'Only an administrator can create a chapter.')
    const code = str(d.code, 30)
    check(
      /^[a-z][a-z0-9-]+$/.test(code) && !s.orgs.some((o) => o.id === code),
      'Choose a unique lowercase chapter code.',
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
  const o = item(orgs, d.org)
  if (t === 'post' || t === 'reply') {
    const post = {
      id: id(),
      text: str(
        typeof d.text === 'string' ? d.text.replace(/[\r\n]+/g, ' ') : d.text,
        500,
      ),
      author: str(u.displayName),
      authorId: u.id,
    }
    if (t === 'post') o.posts.unshift({ ...post, replies: [] })
    else item(o.posts, d.id).replies.push(post)
    return
  }
  check(staff, 'Officer access is required for this chapter.')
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
      type: pick(d.type, ['Income', 'Expense']),
      date: day(d.date),
    }
    check(
      Number.isSafeInteger(
        p.entries.reduce((sum, x) => sum + x.amount, entry.amount),
      ),
      'Ledger limit reached.',
    )
    p.entries.unshift(entry)
    return
  }
  if (t === 'phase') {
    const p = item(o.projects, d.id)
    p.stage = pick(d.stage, ['Planning', 'In progress', 'Completed'])
    return
  }
  if (t === 'member') {
    const m = d.id ? item(o.members, d.id) : { id: id(), points: 0 }
    Object.assign(m, {
      name: str(d.name),
      role: str(d.role),
      dues: pick(d.dues, ['Pending', 'Paid', 'Waived']),
      status: pick(d.status, states),
    })
    if (!d.id) o.members.push(m)
    return
  }
  if (t === 'credit') {
    const m = item(o.members, d.id)
    const activity = pick(d.activity, ['Training', 'Meeting', 'Project'])
    const what = str(d.what)
    const log = (m.log ??= [])
    check(
      !log.some((l) => l.what === what && l.activity === activity),
      'Already recorded.',
    )
    log.push({ what, activity })
    m.points += activity === 'Project' ? 3 : 1
    return
  }
  check(false)
}
