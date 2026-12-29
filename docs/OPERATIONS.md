# Run a shared evaluation

Start with a disposable local workspace and synthetic examples. The static demo at the public URL does not run the Node API.

1. Use Node 24 or newer. Set `SHARED=1` in the server process environment.
2. Supply `WORKSPACE_KEYS` as a JSON object. Each property name is a scope. Each value must be an independent, randomly generated secret of at least 32 characters. Keep keys out of source, client bundles, URLs and command arguments. The reserved scope `*` has network-wide access.
3. Run `npm start` from the repository root. Visit `http://127.0.0.1:4184` in a test browser. Choose **Staff sign in** and enter the matching key. Use separate browser profiles for staff and visitors.
4. Sessions end after eight hours for staff and thirty days for visitors. Signing in or out replaces the browser identity. Guest records remain in the database and cannot be recovered from an expired session.

`river` and `bay` are separate organization keys. Network administrators can create organizations. The language preference stays in the browser. The same local setting applies to shared sign-in. Changing it leaves persisted organization records and codes untouched. The API returns a stable validation code and numeric parameters alongside the English fallback so older clients still have a readable error.

Use a decimal point without digit grouping for API amounts. The Spanish form also accepts a decimal comma. A PHP amount of `300,00` is submitted as `300.00` and stored as `30000`. JPY and KRW amounts must be whole numbers.

Each ledger retains its original currency. Expenses are stored in minor units. The demonstration score gives one point for a meeting or training and three for a project. This is a local scoring example.

### Disposable local example

In a private terminal, run the following command to create a one-time local evaluation configuration and show its temporary administrator key. Do not use a recorded terminal or share the output.

```sh
node --input-type=module -e "import {randomUUID} from 'node:crypto'; import {createApp} from './server.js'; const k=randomUUID(); console.log(k); createApp({shared:true,keys:{'*':k}}).listen(4184,'127.0.0.1')"
```

This example stores state in memory until the process exits. For persistent evaluation use the environment variables above. The server writes `data/workspace.sqlite` in the current working directory. Back up that file while the process is stopped. Restore to a disposable installation and verify the contents before relying on a backup. Purge expired sessions and rotate scoped keys when access changes. Current sessions must also be revoked by clearing the sessions table while stopped.

### API and hosting

GET `/api/state` returns a projection for the current session. POST JSON to `/api/login` with a key to rotate the session. POST `/api/action` with the latest numeric revision, action type and values. A 409 response requires a fresh read before retry. POST `/api/logout` to discard access. Supply an exact same-origin Origin header on writes. Read `public/model.js` for allowed commands and fields. The static preview uses local storage instead.

The Node listener is loopback only. For a controlled HTTPS evaluation, configure `APP_ORIGIN` with the exact origin, preserve the Host header, isolate the server and data directory, and use a dedicated hostname. Keep the public demo and the shared server on separate origins. Session limits are per direct peer. One shared SQLite document is intended for small trials. Test capacity and concurrency before expansion.

### Before operational use

This independent JCI Davao member contribution by Gilbert John Maskariño has no official JCI endorsement or login integration. English, Filipino and Spanish cover the workspace, sign-in, forms, status labels and validation. Member names, project titles and free text stay as entered. The browser controls its own date picker. The ledger records activity without moving money or performing foreign exchange.

Replace shared keys with individually revocable accounts, add recovery and audit trails, agree on data retention and operator responsibilities, and exercise backup recovery. Verify permissions, consent, translations where applicable, accessible interaction and installed behavior on target devices.
