<p align="center"><img src="public/icon-192.png" width="68" height="68" alt=""></p>
<h1 align="center">Chapterdesk</h1>
<p align="center"><strong>Run local projects, track money, follow membership and share chapter news.</strong></p>
<p align="center"><a href="https://jci.tedxlanang.com">Open the demo</a> · <a href="#quickstart">Quickstart</a> · <a href="https://github.com/GilboyJohn/jci-local-os/releases/latest">Latest release</a> · <a href="CONTRIBUTING.md">Contribute</a></p>
<p align="center"><img src="https://github.com/GilboyJohn/jci-local-os/actions/workflows/verify.yml/badge.svg" alt="Verification status"> <img src="https://img.shields.io/badge/Node.js-24%2B-265c48" alt="Node 24 or newer"> <img src="https://img.shields.io/badge/license-MIT-205781" alt="MIT license"></p>
<p align="center"><img src="docs/preview.png" width="960" alt="Chapterdesk showing overview with fictional records"></p>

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

Open the **Mangrove restoration** ledger and enter an expense. Record training under **Members** and follow the ranking. Add a board post and a reply. Under **Setup**, create another organization, switch chapters and compare the two ledgers.

The public demo is isolated to this browser. **Demo → Reset demo data** clears the example records and preferences. Use your browser’s install menu to add the PWA to your home screen. Once cached, the demo shell works offline.

## Shared evaluation

The optional server provides a central SQLite workspace, server-side permissions, scoped data and revision checks. API responses stay out of the service worker cache. See the [operator guide](docs/OPERATIONS.md) for configuration, storage and data boundaries.

This independent JCI Davao member contribution by Gilbert John Maskariño has no official JCI endorsement or login integration. English, Filipino and Spanish cover navigation and core controls. Some forms, status names and error messages remain in English. The ledger records activity without moving money or performing foreign exchange.

## Contributing

Read the [workflow research](replica/recon.md), [feature matrix](replica/features.csv), [contributing guide](CONTRIBUTING.md) and [security policy](SECURITY.md). See [release notes](CHANGELOG.md) for changes.

## License

Original code and artwork are available under the [MIT license](LICENSE). Bundled fonts use the SIL Open Font License. Lucide icons retain their upstream licenses. See [third-party notices](NOTICE.md). No agency, partner or chapter endorsement is implied.
