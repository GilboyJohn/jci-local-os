import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seed, apply, project } from '../public/model.js'
const admin = { id: 'a1', role: 'admin', staff: true, scope: '*' },
  guest = { id: null, role: 'guest', staff: false, scope: '' }
test('chapters are isolated, currency change preserves the ledger', () => {
  const s = seed(),
    one = { id: 'o1', role: 'officer', scope: 'river', staff: true }
  assert.deepEqual(
    project(s, one).orgs.map((x) => x.id),
    ['river'],
  )
  assert.deepEqual(project(s, guest).orgs, [])
  assert.throws(() =>
    apply(s, 'post', { org: 'bay', author: 'A', text: 'test' }, one),
  )
  apply(
    s,
    'settings',
    { org: 'river', name: 'Sample', country: 'PH', currency: 'JPY' },
    one,
  )
  const d = {
    org: 'river',
    id: 'p1',
    amount: '2.05',
    type: 'Expense',
    memo: 'Sample',
    date: '2026-12-20',
  }
  apply(s, 'ledger', d, one)
  const p = s.orgs[0].projects[0]
  assert.equal(p.currency, 'PHP')
  assert.equal(p.entries[0].amount, 205)
  assert.throws(() => apply(s, 'ledger', { ...d, amount: '-1' }, one))
})
test('activity cannot be credited twice', () => {
  const s = seed(),
    d = { org: 'river', id: 'm1', activity: 'Project', what: 'Tree day' }
  apply(s, 'credit', d, admin)
  assert.equal(s.orgs[0].members[0].points, 11)
  assert.throws(() => apply(s, 'credit', d, admin))
})
