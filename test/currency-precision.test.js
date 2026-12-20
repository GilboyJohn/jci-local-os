import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apply, money, seed } from '../public/model.js'
import { Invalid } from '../public/rules.js'

const officer = { id: 'reviewer', role: 'officer', staff: true, scope: 'river' }
const entry = { org: 'river', type: 'Expense', memo: 'Sample paper', date: '2030-03-01' }

test('minor units are exact and unsupported precision is rejected, never rounded', () => {
  assert.equal(money('0.29', 'PHP'), 29)
  assert.equal(money('12.3', 'PHP'), 1230)
  assert.equal(money('999999999.99', 'PHP'), 99999999999)
  assert.equal(money('123', 'KRW'), 123)
  for (const [text, currency] of [['0.00', 'PHP'], ['1.005', 'PHP'], ['2.0', 'JPY'], ['0.1', 'KRW']]) {
    assert.throws(() => money(text, currency), Invalid)
  }
})

test('a chapter can log peso and yen expenses without reinterpreting prior amounts', () => {
  const s = seed()
  const chapter = s.orgs.find((org) => org.id === officer.scope)
  const peso = chapter.projects.find((p) => p.currency === 'PHP')
  const original = structuredClone(peso)
  apply(s, 'settings', {
    org: chapter.id, name: chapter.name, country: chapter.country, currency: 'JPY',
  }, officer)
  apply(s, 'project', {
    org: chapter.id, title: 'Exchange', area: 'Community impact', owner: 'Alex', budget: '300',
  }, officer)
  const yen = chapter.projects.find((p) => p.title === 'Exchange')
  assert.equal(yen.currency, 'JPY')
  assert.equal(yen.budget, 300)
  assert.deepEqual(peso, original)
  const record = (project, amount) =>
    apply(s, 'ledger', { ...entry, id: project.id, amount }, officer)
  assert.throws(() => record(yen, '1.25'), Invalid)
  assert.deepEqual(yen.entries, [])
  record(yen, '125')
  record(peso, '1.25')
  assert.equal(yen.entries[0].amount, 125)
  assert.equal(peso.entries[0].amount, 125)
  assert.equal(peso.currency, 'PHP')
  assert.deepEqual(peso.entries.slice(1), original.entries)
})

test('the last safe minor unit is accepted and the next entry leaves the ledger intact', () => {
  const s = seed()
  const project = s.orgs.find((o) => o.id === officer.scope).projects[0]
  project.entries = [{ type: 'Income', memo: 'Synthetic boundary', amount: Number.MAX_SAFE_INTEGER - 1 }]
  const cent = { ...entry, id: project.id, amount: '0.01' }
  apply(s, 'ledger', cent, officer)
  const before = structuredClone(project.entries)
  assert.throws(() => apply(s, 'ledger', cent, officer), Invalid)
  assert.deepEqual(project.entries, before)
})
