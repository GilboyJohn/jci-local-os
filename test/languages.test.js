import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { createApp } from '../server.js'
import {
  languages,
  language,
  messages,
  translate,
  amountInput,
  codeLabel,
} from '../public/messages.js'
import {
  apply,
  seed,
  currencies,
  digits,
  money,
  formatMoney,
  areas,
  activities,
  dues,
  stages,
  states,
  entryTypes,
} from '../public/model.js'
import { str, num, day, pick } from '../public/rules.js'

const slots = (s) => s.match(/\{\w+\}/g)?.sort() || []
const read = (file) =>
  readFileSync(new URL('../' + file, import.meta.url), 'utf8')

test('every phrase has all translations and exactly matching variables', () => {
  assert.deepEqual(
    languages.map(([id]) => id),
    ['en', 'fil', 'es'],
  )
  for (const [id, row] of Object.entries(messages)) {
    assert.equal(row.length, languages.length, id)
    for (const text of row) {
      assert.ok(text?.trim(), id)
      assert.deepEqual(slots(text), slots(row[0]), id)
    }
  }
  for (const file of [
    'public/app.js',
    'public/views.js',
    'public/rules.js',
    'public/model.js',
    'server.js',
  ]) {
    for (const [, key] of read(file).matchAll(
      /(?:\btr\(|\boffline\(|new Invalid\(|fail\(\d+, )'([^']+)'/g,
    ))
      assert.ok(Object.hasOwn(messages, key), key + ' in ' + file)
  }
  assert.match(read('public/sw.js'), /'\/messages\.js'/)
  assert.throws(() => translate('en', 'missingPhrase'))
  assert.equal(language('constructor'), 'en')
  assert.equal(translate('other', 'projects'), 'Projects')
})

for (const [locale] of languages) {
  test(locale + ' labels are separate from stored codes and user text', () => {
    const state = seed()
    const before = JSON.stringify(state)
    for (const list of [areas, activities, dues, stages, states, entryTypes]) {
      for (const code of list) {
        const label = codeLabel(locale, code)
        assert.equal(label, translate(locale, 'code.' + code))
        assert.equal(label === code, locale === 'en')
        assert.equal(pick(code, list), code)
        if (label !== code) assert.throws(() => pick(label, list))
      }
    }
    assert.equal(codeLabel(locale, 'Future value'), 'Future value')
    assert.equal(JSON.stringify(state), before)
    const user = { staff: true, scope: 'river' }
    const title = 'Local test · 示例'
    apply(
      state,
      'project',
      { org: 'river', owner: 'Alex', title, area: areas[1], budget: '1.23' },
      user,
    )
    const p = state.orgs[0].projects[0]
    assert.equal(p.title, title)
    assert.equal(p.budget, 123)
    assert.equal(p.stage, 'Planning')
    assert.equal(p.area, areas[1])
  })

  test(
    locale +
      ' accepts only exact currency precision and preserves negative cents',
    () => {
      for (const currency of currencies) {
        const n = digits(currency)
        const amount = n ? '250.07' : '250'
        const units = n ? 25007 : 250
        assert.equal(money(amount, currency), units)
        assert.throws(() => money(n ? '1.001' : '1.0', currency))
        assert.throws(() => money('0', currency))
        const fmt = new Intl.NumberFormat(locale, {
          style: 'currency',
          currency,
        })
        assert.equal(
          formatMoney(locale, -units, currency),
          fmt.format(-Number(amount)),
        )
        if (n) {
          const expected = fmt
            .formatToParts(90071992547409)
            .map((part) => (part.type === 'fraction' ? '91' : part.value))
            .join('')
          assert.equal(
            formatMoney(locale, Number.MAX_SAFE_INTEGER, currency),
            expected,
          )
          assert.equal(formatMoney(locale, -7, currency), fmt.format(-0.07))
        }
      }
      assert.equal(
        amountInput(locale, ' 10,25 '),
        locale === 'es' ? '10.25' : '10,25',
      )
      for (const value of ['1,234.56', '1.234,56', '1,234'])
        assert.throws(() => money(amountInput(locale, value), 'PHP'))
    },
  )

  test(
    locale + ' validation messages include numbers and close every variable',
    () => {
      for (const call of [
        () => str('', 80),
        () => num('test', 1, 20),
        () => day('2025-02-29'),
        () => money('9.99', 'JPY'),
        () => money('9.999', 'USD'),
      ]) {
        assert.throws(call, (err) => {
          const message = translate(locale, err.code, err.values)
          for (const n of Object.values(err.values)) {
            if (n) assert.ok(message.includes(String(n)))
          }
          assert.equal(slots(message).length, 0)
          assert.equal(message === err.message, locale === 'en')
          return true
        })
      }
    },
  )
}

test('shared validation returns stable identifiers and the legacy fallback, never form content', async (t) => {
  const key = randomUUID()
  const server = createApp({ shared: true, keys: { river: key } })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const call = (path, data, cookie = '') =>
    fetch(origin + '/api/' + path, {
      method: 'POST',
      headers: { origin, 'Content-Type': 'application/json', cookie },
      body: JSON.stringify(data),
    })
  const wrong = await call('login', { key: 'fixture' })
  assert.equal((await wrong.json()).code, 'wrongKey')
  const login = await call('login', { key })
  const cookie = login.headers.get('set-cookie').split(';')[0]
  const r = await call(
    'action',
    {
      type: 'ledger',
      revision: 0,
      values: {
        org: 'river',
        id: 'p1',
        memo: 'private fixture',
        amount: '8.007',
      },
    },
    cookie,
  )
  assert.equal(r.status, 400)
  assert.deepEqual(await r.json(), {
    code: 'precision',
    error: 'Use a positive amount with up to 2 decimal places.',
    values: { digits: 2 },
  })
})
