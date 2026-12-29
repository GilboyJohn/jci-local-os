import { translate } from './messages.js'

// Keep a readable fallback for older API clients alongside a stable code.
export class Invalid extends Error {
  constructor(code, values = {}) {
    super(translate('en', code, values))
    this.code = code
    this.values = values
  }
}

export function check(ok, code = 'unavailable', values) {
  if (!ok) throw new Invalid(code, values)
}
export function str(value, max = 80) {
  check(
    typeof value === 'string' &&
      value.trim() &&
      value.trim().length <= max &&
      !/[\x00-\x1f]/.test(value),
    'length',
    { max },
  )
  return value.trim()
}
export function num(value, min, max) {
  check(
    /^\d{1,10}$/.test(String(value)) && +value >= min && +value <= max,
    'whole',
    { min, max },
  )
  return Number(value)
}
export function pick(value, list) {
  check(list.includes(value), 'option')
  return value
}
export function day(value) {
  check(
    typeof value === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().startsWith(value),
    'invalidDate',
  )
  return value
}
export function item(list, id) {
  const x = list.find((v) => v.id === id)
  check(x, 'missing')
  return x
}
export const allowed = (user, scope) =>
  user.staff && (user.scope === '*' || user.scope === scope)
export function requireScope(user, scope) {
  check(allowed(user, scope), 'scope')
}
export const id = () => crypto.randomUUID()
