import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed, apply, project } from '../public/model.js'
import { Invalid } from '../public/rules.js'

const member = {
  id: 'account-m',
  role: 'member',
  staff: false,
  scope: 'river',
  displayName: 'Morgan Lee',
  username: 'morgan-test',
}
const officer = {
  ...member,
  id: 'account-o',
  role: 'officer',
  staff: true,
  displayName: 'Robin Tan',
  username: 'robin-test',
}
const admin = { ...officer, id: 'account-a', role: 'admin', scope: '*' }
const chapter = {
  code: 'hills',
  name: 'Hills',
  country: 'Canada',
  currency: 'CAD',
}
const privateActions = {
  org: chapter,
  settings: chapter,
  project: {
    title: 'Literacy drive',
    area: 'Community impact',
    owner: 'Robin',
    budget: '800',
  },
  phase: { id: 'p1', stage: 'Completed' },
  ledger: {
    id: 'p1',
    memo: 'Printing',
    type: 'Expense',
    amount: '12.30',
    date: '2026-12-20',
  },
  member: { name: 'Taylor', status: 'Active', dues: 'Paid', role: 'Chair' },
  credit: { id: 'm1', activity: 'Meeting', what: 'Kickoff' },
}
const boardActions = {
  post: { text: 'Hello' },
  reply: { text: 'Hi', id: 'b1' },
}

function denied(state, user, org, actions) {
  const before = structuredClone(state)
  for (const [type, values] of Object.entries(actions)) {
    assert.throws(
      () => apply(state, type, { ...values, org }, user),
      Invalid,
      type,
    )
    assert.deepEqual(state, before, type)
  }
}

test('unassigned, expired or inconsistent grants expose no chapter data or writes', () => {
  const state = { ...seed(), revision: 7 }
  for (const user of [
    { id: null, role: 'guest', scope: '', staff: false },
    { ...member, role: 'applicant', scope: '' },
    { ...member, role: 'applicant' },
    { ...officer, role: 'unknown' },
    { ...officer, scope: 'missing' },
    { ...officer, scope: '*' },
    { ...member, scope: '*' },
    { ...member, staff: true },
    { ...member, id: null },
    { ...admin, staff: false },
    { ...admin, role: undefined },
  ]) {
    assert.deepEqual(project(state, user), {
      revision: 7,
      staff: false,
      root: false,
      orgs: [],
    })
    denied(state, user, 'river', { ...privateActions, ...boardActions })
  }
})

test('members see only chapter details, project summaries and board messages', () => {
  const state = seed()
  const river = state.orgs[0]
  river.members[0].log = [{ what: 'Private event', activity: 'Training' }]
  river.projects[0].notes = 'Private project notes'
  river.posts[0].notes = 'Private moderation notes'
  const view = project(state, member)
  assert.equal(view.staff, false)
  assert.equal(view.root, false)
  assert.deepEqual(view.orgs, [
    {
      id: 'river',
      name: 'River City',
      country: 'Philippines',
      projects: river.projects.map(({ id, title, area, stage }) => ({
        id,
        title,
        area,
        stage,
      })),
      posts: seed().orgs[0].posts,
    },
  ])
  denied(state, member, 'river', privateActions)
  denied(state, member, 'bay', { ...privateActions, ...boardActions })
})

test('board authors come from the signed-in account, including on replies', () => {
  const state = seed()
  const fields = {
    org: 'river',
    author: 'Impersonated',
    authorId: 'another-id',
    text: 'Meet\nFriday?',
    role: 'admin',
    staff: true,
    replies: [{ text: 'Unexpected' }],
  }
  apply(state, 'post', fields, member)
  const post = state.orgs[0].posts[0]
  assert.equal(post.author, member.displayName)
  assert.equal(post.authorId, member.id)
  assert.equal(post.text, 'Meet Friday?')
  assert.deepEqual(post.replies, [])
  apply(state, 'reply', { ...fields, id: post.id, text: 'Yes' }, officer)
  const reply = post.replies[0]
  assert.equal(reply.authorId, officer.id)
  for (const user of [member, officer, admin]) {
    assert.deepEqual(project(state, user).orgs[0].posts[0], {
      id: post.id,
      author: member.displayName,
      text: 'Meet Friday?',
      replies: [{ id: reply.id, author: officer.displayName, text: 'Yes' }],
    })
  }
  denied(state, member, 'river', {
    post: { text: '   ' },
    reply: { id: post.id, text: 'x'.repeat(501) },
  })
  denied(state, { ...member, scope: 'bay' }, 'bay', {
    reply: { id: post.id, text: 'Wrong chapter' },
  })
})

test('officers manage their assigned chapter while only admins create chapters', () => {
  const state = seed()
  const { org, ...management } = privateActions
  for (const [type, values] of Object.entries(management))
    apply(state, type, { ...values, org: 'river' }, officer)
  const view = project(state, officer)
  assert.equal(view.staff, true)
  assert.equal(view.root, false)
  assert.deepEqual(
    view.orgs.map((o) => o.id),
    ['river'],
  )
  const river = view.orgs[0]
  assert.equal(river.name, chapter.name)
  assert.equal(river.members[0].points, 9)
  assert.equal(river.members.at(-1).dues, 'Paid')
  assert.equal(river.projects[0].currency, 'CAD')
  assert.equal(river.projects[1].stage, 'Completed')
  assert.equal(river.projects[1].entries[0].amount, 1230)
  denied(state, officer, 'river', { org })
  denied(state, officer, 'bay', { ...management, ...boardActions })
  apply(state, 'org', org, admin)
  apply(state, 'member', { ...management.member, org: 'hills' }, admin)
  apply(state, 'post', { text: 'Welcome', org: 'bay' }, admin)
  const all = project(state, admin)
  assert.equal(all.root, true)
  assert.deepEqual(
    all.orgs.map((o) => o.id),
    ['river', 'bay', 'hills'],
  )
  assert.equal(all.orgs[2].members.length, 1)
  assert.equal(all.orgs[1].posts[0].author, admin.displayName)
  denied(state, admin, 'bay', {
    ledger: management.ledger,
    credit: management.credit,
    reply: boardActions.reply,
  })
})

test('standalone demo retains its sample admin identity', () => {
  const state = seed()
  const demo = { ...admin, id: 'demo', displayName: 'Demo administrator' }
  apply(state, 'post', { org: 'river', text: 'Demo' }, demo)
  const view = project(state, demo)
  assert.equal(view.root, true)
  assert.equal(view.orgs[0].posts[0].author, demo.displayName)
})
