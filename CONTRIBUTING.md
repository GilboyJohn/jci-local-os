# Contributing to Chapterdesk

Start with the [worked example](README.md#try-the-workflow) and the [code of conduct](CODE_OF_CONDUCT.md).
Corrections to confusing instructions, reproducible bug reports, accessibility improvements and focused tests are welcome.

## Choose a task

Check that switching chapters and returning to the first one preserves each project’s balance. Check [issues](https://github.com/GilboyJohn/jci-local-os/issues) and [open pull requests](https://github.com/GilboyJohn/jci-local-os/pulls) for related work. Add evidence to an existing thread when it describes the same problem. Agree on scope with a maintainer before a series of pull requests or changes to chapter access, scoring, currencies or ledger calculations.

## Report a problem or propose a change

Use [the matching issue template](https://github.com/GilboyJohn/jci-local-os/issues/new/choose). Describe the user’s goal, the shortest steps you actually tried, what happened and why you expected a different result. Include your version or commit, browser, device and whether you used the browser demo or shared mode. Identify the sample chapter, interface language, project currency and action. Use fictional entries only.

Partial reports help. Mark untested steps and suspected causes. For a documentation issue, link the passage and explain what you tried to follow. For an idea, describe the desired outcome and how someone could check it. Use [Discussions](https://github.com/GilboyJohn/jci-local-os/discussions) for questions.

Keep member lists, real dues, sponsor records or bank details out of reports, screenshots, logs and commits. Never attach workspace keys, session data or a database. Follow the [security policy](SECURITY.md) to arrange private disclosure.

## Run and verify the change

Fork the project, create a focused branch and follow the [Node.js 24+ setup](README.md#quickstart). Run these commands from your checkout.

```sh
npm run check
npm start
```

- **Behavior.** For a fix, reproduce the original failure and add a regression that catches it. Start with [workflow tests](test/workflow.test.js) for [business rules](public/model.js) and [server tests](test/server.test.js) for sessions and writes.
- **Shared permissions.** Use separate sessions and a disposable [shared workspace](docs/OPERATIONS.md). A chapter can read its own ledger. Check that another chapter cannot see it, and that changing the currency for future projects leaves existing entries intact. The browser demo exposes sample roles on one device, so it cannot establish server permissions.
- **Interface and offline use.** Exercise the affected path with a keyboard and touch, at narrow widths and with reduced motion. Try the cached demo without a network. For a shell change, update the cache version and asset list in [the service worker](public/sw.js) and check the [shell tests](test/shell.test.js). API records must stay out of the cache.
- **Documentation.** Render the changed Markdown, follow relative links and compare screenshots with the checkout. For a new capture, reset a disposable local demo, follow the documented steps and use only fictional data. Include enough context to identify the action, descriptive alt text and a caption stating the result.

The [verification workflow](.github/workflows/verify.yml) checks JavaScript syntax and runs the tests. State which manual checks you performed separately.

## Pull request ownership and readiness

Keep one user problem per pull request. Link related work and explain the observable change, affected roles, edge cases and any compatibility impact. Show the relevant commands and results, a minimal example or before-and-after screenshots for a visible change. List gaps and failed checks explicitly.

A human author owns the entire change, including AI-assisted work. Review the final diff and supporting evidence before completing the [readiness checklist](.github/pull_request_template.md). Leave work in draft while questions remain. Request maintainer review when ready and respond to feedback.

Credit actual contributors. Submit only work compatible with the [MIT license](LICENSE), preserve [third-party notices](NOTICE.md) and exclude private assets and restricted branding.
