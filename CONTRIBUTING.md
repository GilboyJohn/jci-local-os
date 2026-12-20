# Contributing to Chapterdesk

Try the example in the README and search open issues before opening a new one. Describe a concrete user task and a reproducible failure with fictional records. Discuss substantial changes before coding.

Fork the repository and use a focused branch. Run `npm run check`, then `npm start`. Exercise the changed flow with touch, keyboard, narrow screens, reduced motion and a disconnected network. Add a regression test for each behavior or authorization change. For a shell change, update the service worker cache version and asset list.

Submit a focused pull request with screenshots when helpful, test results, limitations and credit for actual contributors. Request review and resolve feedback. Keep personal data, private assets, secrets, restricted branding and unrelated changes out of the diff. Contributions must be compatible with MIT and include notices for any third-party work.

## Test currency precision and ledger limits across chapter changes

Change a chapter’s default currency and create a new project. The old project must keep its own precision, while a new yen budget uses whole units. The tests also exercise the ledger’s safe-integer limit.

Run just this scenario from the repository root with Node.js 24 or newer.

```sh
node --test test/currency-precision.test.js
```

Add another supported currency with a different precision and check the stored integer amount after switching the chapter default. Run `npm run check` before submitting a change.

Use [Discussions](https://github.com/GilboyJohn/jci-local-os/discussions) for questions about expected behavior. For a reproducible bug, include your Node.js version, the smallest failing example and the result you expected. Use the seeded chapters and fictional entries. Keep real membership and ledger information out of reports.
