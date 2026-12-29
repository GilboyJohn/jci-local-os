// Run from the repository root with Playwright Core and a local browser.
// This test only starts temporary in-memory services on loopback.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const { chromium, webkit } = require('playwright-core')
const { createApp } = require('../server.js')
const { translate, codeLabel, languages } = require('../public/messages.js')

const output = process.argv[2]
const server = createApp()
const key = randomUUID()
const shared = createApp({ shared: true, keys: { river: key } })
async function start(app) {
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  return 'http://127.0.0.1:' + app.address().port
}

async function check(browser, demo, staff, code) {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 940 },
    reducedMotion: 'reduce',
    locale: 'en-US',
  })
  const t = (id, values) => translate(code, id, values)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(15000)
  const field = (name) => page.locator('[name="' + name + '"]')
  const btn = (action) => page.locator('[data-do="' + action + '"]').first()
  const press = (key) => page.keyboard.press(key)
  const focused = (selector) => page.locator(selector + ':focus').waitFor()
  const shot = async (name) => {
    if (!output) return
    await page.locator('#notice:empty').waitFor({ state: 'attached' })
    await page.evaluate(() => {
      window.scrollTo(0, 0)
      return document.fonts.ready
    })
    await page.screenshot({
      path: path.join(output, name + '.png'),
      animations: 'disabled',
      fullPage: name === 'preview',
    })
  }
  const width = async (w) => {
    await page.setViewportSize({ width: w, height: w > 700 ? 940 : 844 })
    const overflow = await page.evaluate(() => {
      const sections = document.querySelectorAll(
        'html, header, nav, main, .project, .orgbar, .item, dialog[open], form[data-form]',
      )
      return [...sections]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName + '.' + el.className)
    })
    assert.deepEqual(overflow, [], code + ' at ' + w + 'px ' + overflow)
  }
  const switchTo = async (locale) => {
    await field('language').focus()
    if (process.env.WEBKIT) await field('language').selectOption(locale)
    else {
      await press('Home')
      if (locale === 'fil') await press('ArrowDown')
      if (locale === 'es') await press('End')
    }
    await page.locator('html[lang="' + locale + '"]').waitFor()
    await focused('[name=language]')
  }
  const go = async (n) => {
    await page.locator('nav a').nth(n).focus()
    await press('Enter')
    await focused('main')
    assert.equal(
      await page.locator('nav [aria-current]').getAttribute('href'),
      '#' + n,
    )
  }
  const open = async (action, first) => {
    await btn(action).focus()
    await press('Enter')
    await focused('dialog ' + first)
  }
  const dismiss = async () => {
    await press('Escape')
    await page.locator('dialog').waitFor({ state: 'hidden' })
  }
  const text = async (selector, value) =>
    assert.equal(
      (await page.locator(selector).first().textContent()).trim(),
      value,
    )
  try {
    await page.goto(demo, { waitUntil: 'domcontentloaded', timeout: 90000 })
    await field('language').waitFor()
    // WebKit on some hosts skips links unless full keyboard access is enabled.
    if (process.env.WEBKIT) await page.locator('.skip').focus()
    else await press('Tab')
    await focused('.skip')
    await press('Enter')
    await focused('main')
    await press('Tab')
    await focused('[name=orgSwitch]')
    await press('Tab')
    await focused('[name=language]')
    await switchTo(code)
    await text('h1', 'River City')
    await text('nav a', t('overview'))
    await text('.tag', codeLabel(code, 'In progress'))
    assert.equal(
      await page.locator('progress').first().getAttribute('aria-label'),
      t('spending'),
    )
    if (code === 'en') {
      await field('language').blur()
      await shot('preview')
    }
    for (const w of [320, 390, 768, 901, 1024, 1366]) await width(w)
    await open('open', '.close')
    await text('dialog .tag', codeLabel(code, 'In progress'))
    if (code === 'en') await shot('mangrove-ledger')
    await press('Tab')
    await focused('[data-do=ledger]')
    await press('Enter')
    await focused('[name=type]')
    await text('#dialog-title', t('ledgerEntry'))
    await press('Tab')
    await focused('[name=memo]')
    await field('memo').fill('Sample')
    await press('Tab')
    await focused('[name=amount]')
    await field('amount').fill(code === 'es' ? '300,001' : '300.001')
    await press('Enter')
    await page.locator('#dialog-error:not(:empty)').waitFor()
    await text('#dialog-error', t('precision', { digits: 2 }))
    await focused('[name=amount][aria-invalid=true]')
    await width(320)
    await width(390)
    if (code === 'es') await shot('ledger-es')
    await field('amount').fill(code === 'es' ? '300,00' : '300.00')
    await press('Enter')
    await btn('phase').waitFor()
    await dismiss()
    await focused('[data-do=open]')
    const state = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('workspace-v1')),
    )
    const entry = state.orgs[0].projects[0].entries[0]
    assert.equal(entry.type, 'Expense')
    assert.equal(entry.amount, 30000)
    await go(1)
    if (code === 'en') {
      await page.locator('main').blur()
      await shot('navigation-feedback')
    }
    await open('open', '.close')
    await open('phase', '[name=stage]')
    await text('#dialog-title', t('status'))
    await field('stage').selectOption('Completed')
    await press('Tab')
    await press('Enter')
    await btn('phase').waitFor()
    await text('dialog .tag', codeLabel(code, 'Completed'))
    await dismiss()
    await open('project', '[name=title]')
    await press('Enter')
    await text('#dialog-error', t('required'))
    await focused('[name=title][aria-invalid=true]')
    await field('title').fill('Sample')
    await press('Tab')
    await press('Tab')
    await focused('[name=area]')
    await field('area').selectOption('International collaboration')
    await width(320)
    await dismiss()
    await focused('[data-do=project]')
    await go(2)
    await open('member', '[name=name]')
    await text('#dialog-title', t('addMember'))
    assert.equal(await field('role').inputValue(), t('memberRole'))
    await text('[name=status] option', codeLabel(code, 'Prospect'))
    await width(390)
    if (code === 'fil') await shot('member-fil')
    await field('name').fill('Pat Example')
    await field('status').selectOption('Active')
    await field('dues').selectOption('Waived')
    await press('Tab')
    await press('Enter')
    await page.getByText('4. Pat Example', { exact: true }).waitFor()
    const member = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('workspace-v1')).orgs[0].members.at(-1),
    )
    assert.equal(member.role, 'Member')
    assert.equal(member.status, 'Active')
    assert.equal(member.dues, 'Waived')
    await open('credit', '[name=activity]')
    await text('#dialog-title', t('participation'))
    await dismiss()
    await go(3)
    await open('post', '[name=author]')
    await press('Tab')
    await focused('[name=text]')
    await dismiss()
    await go(4)
    await width(320)
    const name = 'North Shore '.repeat(6).trim()
    await field('name').fill(name)
    await switchTo(code === 'en' ? 'es' : 'en')
    await switchTo(code)
    assert.equal(await field('name').inputValue(), name)
    await field('name').press('Enter')
    await page.getByText(name + ' · river', { exact: true }).waitFor()
    await go(0)
    for (const w of [320, 390, 768, 901, 1366]) await width(w)
    await page.reload()
    await field('language').waitFor()
    await text('h1', name)
    assert.equal(await field('language').inputValue(), code)
    await page.goto(staff)
    await switchTo(code)
    await open('login', '[name=key]')
    await field('key').fill('fictional')
    await press('Enter')
    await page.locator('#dialog-error:not(:empty)').waitFor()
    await text('#dialog-error', t('wrongKey'))
    await field('key').fill(key)
    await press('Enter')
    await field('orgSwitch').waitFor()
    await text('#account', t('logout'))
    await width(320)
    await width(901)
    assert.deepEqual(errors, [])
    console.log(
      code +
        ': keyboard, forms, precision, stored values, login and narrow layouts passed',
    )
  } catch (err) {
    console.error(
      code,
      errors,
      await page
        .evaluate(() => ({
          title: document.title,
          dialog: document.querySelector('#dialog-title')?.textContent,
          notice: document.querySelector('#problem')?.textContent,
          focus: document.activeElement.name || document.activeElement.tagName,
        }))
        .catch(() => null),
    )
    throw err
  } finally {
    await page.close()
  }
}

async function run() {
  if (output) fs.mkdirSync(output, { recursive: true })
  const engine = process.env.WEBKIT ? webkit : chromium
  const browser = await engine.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
    headless: true,
    args: engine === chromium ? ['--disable-gpu'] : [],
  })
  try {
    const demo = await start(server)
    const staff = await start(shared)
    for (const [code] of languages) await check(browser, demo, staff, code)
  } finally {
    server.close()
    shared.close()
    await browser.close()
  }
}

run().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
