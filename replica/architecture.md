# Boundaries

The browser runs the same domain rules in a private synthetic sandbox that the optional shared server enforces on its own. Static hosting needs no credentials or data collection. The shared server uses Node 24 and SQLite on one host. Each write reloads current state inside a transaction, checks scope and revision and commits once. No external scripts or tracking pixels.

Read state via GET /api/state. Send one validated command via POST /api/action. Use POST /api/login for configured staff keys and POST /api/logout to rotate the session. Keep staff data out of public views. Use integer minor units for money and ISO dates for calendar events. Cache only allowlisted shell files.
