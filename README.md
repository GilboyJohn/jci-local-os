<p align="center"><img src="public/icon-192.png" width="84" height="84" alt=""></p>
<h1 align="center">Chapterdesk</h1>
<p align="center"><strong>Run chapter projects, track spending and recognize member activity in one workspace.</strong></p>

<p align="center">
  <a href="https://github.com/GilboyJohn/jci-local-os/actions/workflows/verify.yml"><img src="https://github.com/GilboyJohn/jci-local-os/actions/workflows/verify.yml/badge.svg" alt="Verification status"></a>
  <a href="#quickstart"><img src="https://img.shields.io/badge/Node.js-24%2B-265c48?style=flat-square" alt="Node.js 24 or newer"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1449aa?style=flat-square" alt="MIT license"></a>
  <a href="https://github.com/GilboyJohn/jci-local-os/stargazers"><img src="https://img.shields.io/github/stars/GilboyJohn/jci-local-os?style=flat-square&amp;logo=github" alt="GitHub stars"></a>
</p>

<p align="center">
  <a href="https://jci.tedxlanang.com"><strong>Open the demo</strong></a> ·
  <a href="#quickstart">Quickstart</a> ·
  <a href="#try-the-workflow">Try the workflow</a> ·
  <a href="https://github.com/GilboyJohn/jci-local-os/releases/latest">Latest release</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="docs/preview.png"><img src="docs/preview.png" width="1000" alt="River City overview showing the mangrove project budget, member ranking and chapter and language selectors."></a><br>
  <sub>The fictional River City chapter has two open projects. Expenses appear against each project’s budget.</sub>
</p>

## What Chapterdesk does

Chapter officers can record project income and expenses, credit member activity and post updates. Each organization has its own workspace and ledger.

[Gilbert John Maskarino](https://github.com/GilboyJohn) contributed Chapterdesk as a member of JCI Davao and maintains the project. This early release is for evaluation with fictional records only.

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

### Find a chapter ledger

Select **River City** and open **Projects** to compare budgets. Choose **Ledger** next to Mangrove restoration to see its entries.

<p align="center">
  <a href="docs/navigation-feedback.png"><img src="docs/navigation-feedback.png" width="310" alt="Chapterdesk highlights Projects and shows budgets for Mangrove restoration and Young leaders workshop."></a><br>
  <sub>Each project has a separate Ledger link beside its budget.</sub>
</p>

Switch sections with a tap or use **Tab** and **Enter**. The selected icon lifts slightly while its label stays in place. With reduced motion enabled, the icon stays still. The underline marks the current section and the focus ring follows the keyboard.

### Record an expense for the mangrove project

On the **River City** overview, choose **Ledger** under **Mangrove restoration**. The sample grant of ₱37,500 less ₱13,200 for seedlings leaves ₱24,300.

<p align="center">
  <a href="docs/mangrove-ledger.png"><img src="docs/mangrove-ledger.png" width="800" alt="Mangrove restoration ledger with the sponsor grant, the seedling expense and a balance of ₱24,300 before another entry."></a><br>
  <sub>The ledger balance uses actual entries. The overview separately tracks expenses against the ₱48,000 project budget.</sub>
</p>

1. Select **Add entry**, keep **Expense**, enter `Work gloves` and `300`, then choose **Record entry**.
2. The ledger balance drops to **₱24,000**. Close it and check the project card. Expenses have risen to **₱13,500**.
3. Log training under **Members** and check the ranking. Try a post and reply on **Board**. Under **Setup**, create a second organization and switch chapters to compare their ledgers.

The screenshots show the local demo with fictional records. The [hosted demo](https://jci.tedxlanang.com) may run a newer build.
**Demo → Reset demo data** clears sample records and preferences in this browser. Use your browser’s install menu to add the app to your home screen. The demo shell works offline after caching.

## Shared evaluation

The optional server provides a central SQLite workspace, server-side permissions, scoped data and revision checks. API responses stay out of the service worker cache. See the [operator guide](docs/OPERATIONS.md) for configuration, storage and data boundaries.

This independent JCI Davao member contribution by Gilbert John Maskariño has no official JCI endorsement or login integration. English, Filipino and Spanish cover navigation and core controls. Some forms, status names and error messages remain in English. The ledger records activity without moving money or performing foreign exchange.

## Documentation

- [Operator guide](docs/OPERATIONS.md) · [Workflow research](replica/recon.md) · [Feature matrix](replica/features.csv)
- [Release notes](CHANGELOG.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security policy](SECURITY.md)

## Contributing

Check that switching chapters and returning to the first one preserves each project’s balance. If you spot a problem, [search existing reports](https://github.com/GilboyJohn/jci-local-os/issues) before [opening an issue](https://github.com/GilboyJohn/jci-local-os/issues/new/choose). Use fictional data only.

The [contributing guide](CONTRIBUTING.md) covers local checks, screenshots and review. Ask general questions in [Discussions](https://github.com/GilboyJohn/jci-local-os/discussions). Report security concerns [privately](SECURITY.md).

## License

Original code and artwork are available under the [MIT license](LICENSE). Bundled fonts use the SIL Open Font License. Lucide icons retain their upstream licenses. See [third-party notices](NOTICE.md). No agency, partner or chapter endorsement is implied.
