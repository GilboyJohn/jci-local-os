export class Invalid extends Error {}
export function check(ok, reason = 'This action is unavailable.') {
  if (!ok) throw new Invalid(reason)
}
export function str(value, max = 80) {
  check(
    typeof value === 'string' &&
      value.trim() &&
      value.trim().length <= max &&
      !/[\x00-\x1f]/.test(value),
    'Enter between 1 and ' + max + ' characters.',
  )
  return value.trim()
}
export function num(value, min, max) {
  check(
    /^\d{1,10}$/.test(String(value)) && +value >= min && +value <= max,
    'Enter a whole number from ' + min + ' to ' + max + '.',
  )
  return Number(value)
}
export function pick(value, list) {
  check(list.includes(value), 'Choose an available option.')
  return value
}
export function day(value) {
  check(
    typeof value === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().startsWith(value),
    'Enter a valid date.',
  )
  return value
}
export function item(list, id) {
  const x = list.find((v) => v.id === id)
  check(x, 'Record unavailable.')
  return x
}
export const allowed = (user, scope) =>
  user.staff && (user.scope === '*' || user.scope === scope)
export function requireScope(user, scope) {
  check(allowed(user, scope), 'Staff access is required for this office.')
}
export const id = () => crypto.randomUUID()
