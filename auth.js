// This module runs only on the server. Store only verifiers, never passwords
// or bearer tokens. Pages additionally requires a separate per-site secret.
const bytes = (value) => new TextEncoder().encode(value)
const hex = (data) =>
  Array.from(new Uint8Array(data), (n) => n.toString(16).padStart(2, '0')).join(
    '',
  )
export const token = () => hex(crypto.getRandomValues(new Uint8Array(32)))
export const hash = async (value) =>
  hex(await crypto.subtle.digest('SHA-256', bytes(value)))
export async function passwordHash(password, salt, pepper) {
  const key = await crypto.subtle.importKey(
    'raw',
    bytes(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: bytes(salt),
      iterations: pepper ? 100000 : 600000,
    },
    key,
    256,
  )
  if (!pepper) return hex(bits)
  const signing = await crypto.subtle.importKey(
    'raw',
    bytes(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return hex(await crypto.subtle.sign('HMAC', signing, bits))
}

export function equal(a, b) {
  if (!a || !b || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
