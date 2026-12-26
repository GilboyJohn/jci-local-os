<p align="center"><img src="public/icon-192.png" width="68" height="68" alt=""></p>
<h1 align="center">Chapterdesk</h1>
<p align="center"><strong>Run local projects, track money, follow membership and share chapter news.</strong></p>
<p align="center"><a href="https://jci.tedxlanang.com">Open staging</a> · <a href="#quickstart">Quickstart</a> · <a href="https://github.com/GilboyJohn/jci-local-os/releases/latest">Latest release</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
<p align="center"><img src="https://github.com/GilboyJohn/jci-local-os/actions/workflows/verify.yml/badge.svg" alt="Verification status"> <img src="https://img.shields.io/badge/Node.js-24%2B-265c48" alt="Node 24 or newer"> <img src="https://img.shields.io/badge/license-MIT-205781" alt="MIT license"></p>
<p align="center"><img src="docs/preview.png" width="960" alt="Chapterdesk chapter access and sign-in page"></p>

A contribution by **Gilbert John Maskariño** as a member of JCI Davao. This early release is for evaluation with fictional records only.

## Quickstart

Use Node.js 24 or newer. There are no runtime packages to install.

```sh
git clone https://github.com/GilboyJohn/jci-local-os.git
cd jci-local-os
npm run check
npm start
```

Open [the local app](http://127.0.0.1:4184). You can also extract the release ZIP and run the last two commands in its folder. Node may show an experimental SQLite warning.

## Try the workflow

Choose **Sign in → Create account** and save your recovery code. Use fictional information only. The [operator guide](docs/OPERATIONS.md) explains local administrator setup and approval of role requests.

Request member access to River City and have an administrator approve it. Sign back in and post to the board. Compare the member view with the officer’s membership and project tools. An administrator can create a separate chapter under **Setup**.

## Install and navigate

Explore chapter activity, project stages, budgets and member participation. Each project distinguishes the ledger balance from the approved budget and expenses.

Choose **Install** in the header for installation or browser instructions. A phone uses bottom navigation with the same destinations as desktop. The PWA can open its offline screen without a connection. Shared records require connectivity.

Administrators can use **Account → Manage access** to find requests, review assigned roles, manage suspensions and inspect the activity log.

## Shared evaluation

The default server uses SQLite. Cloudflare Pages uses a separate D1 database with the same API. Sign in on a second device to continue. The installable PWA caches the application shell. Account data and shared updates require connectivity. Set `DEMO=1` on a separate local origin for a browser-only walkthrough with sample administrator access.

This independent JCI Davao member contribution by Gilbert John Maskariño has no official JCI endorsement or login integration. English, Filipino and Spanish cover navigation and core controls. Some forms, status names and error messages remain in English. The ledger records activity without moving money or performing foreign exchange.

## Contributing

Read the [workflow research](replica/recon.md), [feature matrix](replica/features.csv), [contributing guide](CONTRIBUTING.md) and [security policy](SECURITY.md). See [release notes](CHANGELOG.md) for changes.

## License

Original code and artwork are available under the [MIT license](LICENSE). Bundled fonts use the SIL Open Font License. Lucide icons retain their upstream licenses. See [third-party notices](NOTICE.md). No agency, partner or chapter endorsement is implied.
