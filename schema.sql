-- The legacy key-only session table is never consulted.
CREATE TABLE IF NOT EXISTS workspace (
  id INTEGER PRIMARY KEY CHECK(id=1),
  body TEXT NOT NULL CHECK(json_valid(body)),
  revision INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL,
  salt TEXT NOT NULL, verifier TEXT NOT NULL, recovery_hash TEXT,
  role TEXT NOT NULL, scope TEXT NOT NULL DEFAULT '',
  requested_role TEXT, requested_scope TEXT, disabled INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS logins (
  digest TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  version INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS logins_expiry ON logins(expires);
CREATE INDEX IF NOT EXISTS logins_user ON logins(account);
CREATE TABLE IF NOT EXISTS attempts (
  bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS attempts_expiry ON attempts(expires);
CREATE TABLE IF NOT EXISTS access_history (
  id INTEGER PRIMARY KEY, actor TEXT NOT NULL, subject TEXT NOT NULL,
  action TEXT NOT NULL, role TEXT NOT NULL, scope TEXT NOT NULL, at INTEGER NOT NULL
);
