import { handle } from '../../api.js'

export function onRequest({ request, env }) {
  if (
    !env.DB ||
    !env.APP_ORIGIN ||
    !env.PASSWORD_PEPPER ||
    env.PASSWORD_PEPPER.length < 32
  )
    return Response.json(
      { error: 'Configure the application bindings.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  return handle(request, {
    db: env.DB,
    origin: env.APP_ORIGIN,
    ip: request.headers.get('CF-Connecting-IP') || 'unknown',
    pepper: env.PASSWORD_PEPPER,
  })
}
