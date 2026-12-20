// Local installation only. Run at the console after identifying the user
// by the account ID shown in their Account dialog.
import { open } from './sqlite.js'
const [username, id] = process.argv.slice(2)
if (!username || !id)
  throw Error('Usage: node admin.js <username> <account-id>')
const db = open('data/workspace.sqlite')
try {
  const row = db
    .prepare(
      "UPDATE accounts SET role='admin',scope='*',version=version+1,requested_role=NULL,requested_scope=NULL WHERE username=? AND id=? AND disabled=0 RETURNING username",
    )
    .bind(username, id)
    .first()
  if (!row) throw Error('No matching active account.')
  console.log('Access granted. Sign in again.')
} finally {
  db.close()
}
