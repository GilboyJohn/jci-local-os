# Operating a shared evaluation

Use synthetic records only. Each installation owns its accounts and database.

## Local quickstart

1. Use Node.js 24 or later. Run `npm run check` and `npm start` from the checkout. The default listener is http://127.0.0.1:4184. It creates `data/workspace.sqlite` on first use. Keep that directory private.
2. Choose **Sign in → Create account**. Use a unique username, a sample display name and a new password of 15–128 characters. Copy the single-use recovery code into a password manager. No email address is collected. **Forgot password?** requires both the username and code. Changing or resetting the password replaces the code and signs out other sessions.
3. To provision a local administrator, verify the user and account ID in **Account → Account ID**. In a second terminal in this checkout run `node admin.js USERNAME ACCOUNT_ID` with the verified values. Sign in again. No public registration can create an administrator.
4. With another browser profile, register an ordinary account and use **Account → Request access**. The administrator opens **Account → Manage access**, verifies the applicant and organization independently and reviews the request. Grant the appropriate role and organization, or decline. Changed access ends previous sessions. Suspending an account removes its role. Restoring it gives it the basic role only.

Applicants have no chapter access until approved. Members can participate on their own chapter’s board. Officers maintain one chapter’s roster, projects and finances. A roster title never confers account privileges.

For an isolated, browser-only walkthrough, set `DEMO=1` before starting the server on a different port. This mode gives the device full simulated access and persists fictional records locally. Use a different browser profile from the shared workspace. Shared staging never imports prior demo data, stores passwords in local storage or adds API responses to the offline shell. Shared records require connectivity.

## Cloudflare Pages

Create an isolated D1 database and apply `schema.sql`. Bind it under `DB` in the intended Pages environment. Configure `APP_ORIGIN` with the exact HTTPS origin, without a trailing slash. Add an independent high-entropy secret of at least 32 characters as `PASSWORD_PEPPER` in the provider secret store. Preserve this value securely with the backup plan. Losing or rotating it invalidates password verifiers. Never commit the secret, put it in frontend code or pass it to a command as an argument. Keep preview environments isolated.

Deploy `public` from the repository root with Pages Functions enabled. The `functions/api` entry point requires all three bindings and accepts the configured origin only. Confirm that `GET /api/state` returns a guest projection and that registration and sign-in work. Bootstrap an administrator from the private database console only after verifying the account in person. Substitute both verified identifiers in this statement and confirm exactly one affected row.

```sql
UPDATE accounts SET role='admin', scope='*', version=version+1,
  requested_role=NULL, requested_scope=NULL
WHERE id='VERIFIED_ACCOUNT_ID' AND username='VERIFIED_USERNAME' AND disabled=0;
```

## Boundaries and maintenance

- The server reads identity from an opaque HTTP-only session, validates the request origin and projects only the viewer’s data. Sessions expire after eight hours. Local password hashing uses salted PBKDF2-SHA256 with 600,000 iterations. Pages uses 100,000 iterations plus a separately keyed HMAC. See [Workers runtime limits](https://github.com/cloudflare/workerd/issues/1346) and [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). Treat the lower work factor as a staging limitation. Do not move verifiers between the two configurations.
- JSON writes require a matching Origin and application/json. The session routes are `/api/register`, `/api/login`, `/api/logout`, `/api/password` and `/api/recover`. Use `/api/request` for scoped access. Only administrators may list users or grant, decline, suspend and restore access. Administrative decisions are recorded in `access_history`.
- `POST /api/action` takes the most recent numeric revision, an action type and values. On conflict, read `/api/state` again before resubmission. The current single workspace document has a 1.8 MB write cap. Plan separate domain tables, capacity testing, backups, retention and monitoring before expanding beyond small trials.
- For upgrades, back up the stopped local database and test a restore on a disposable copy. Start a fresh evaluation database for 0.2. Previous shared-key sessions and guest records have no verified mapping to accounts. Archive them separately. The old key login is disabled.

## Before operational use

This independent JCI Davao member contribution by Gilbert John Maskariño has no official JCI endorsement or login integration. English, Filipino and Spanish cover navigation and core controls. Some forms, status names and error messages remain in English. The ledger records activity without moving money or performing foreign exchange.

Confirm responsible operators, independent identity verification, privacy and retention requirements, accessibility, language coverage, incident response and backup recovery. No external partner integration or authorization is implied.
