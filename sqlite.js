import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

export function open(file) {
  const db = new DatabaseSync(file)
  db.exec('PRAGMA busy_timeout=3000')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  return {
    close: () => db.close(),
    prepare(sql) {
      const query = db.prepare(sql)
      let args = []
      return {
        bind(...values) {
          args = values
          return this
        },
        first() {
          return query.get(...args) ?? null
        },
        all() {
          return { results: query.all(...args) }
        },
        run() {
          return { meta: query.run(...args) }
        },
      }
    },
    batch(statements) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const result = statements.map((s) => s.run())
        db.exec('COMMIT')
        return result
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }
    },
  }
}
