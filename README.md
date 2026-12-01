<div align="center">
  <img src="docs/assets/brand-banner.svg" alt="SiftShield — Know before you click" width="100%" />

  <br />

  [![Live demo](https://img.shields.io/badge/Live%20demo-Open%20SiftShield-69ddb7.svg)](https://ranaja-dp.github.io/siftshield/)
  [![CI](https://github.com/Ranaja-dp/siftshield/actions/workflows/ci.yml/badge.svg)](https://github.com/Ranaja-dp/siftshield/actions/workflows/ci.yml)
  [![CodeQL](https://github.com/Ranaja-dp/siftshield/actions/workflows/codeql.yml/badge.svg)](https://github.com/Ranaja-dp/siftshield/actions/workflows/codeql.yml)
  [![License: MIT](https://img.shields.io/badge/License-MIT-8ee5d2.svg)](LICENSE)
  [![PWA](https://img.shields.io/badge/PWA-installable-70dce5.svg)](https://web.dev/learn/pwa/)
  [![Privacy](https://img.shields.io/badge/analysis-local--first-82ddbc.svg)](docs/privacy.md)

  **A private second opinion for suspicious links, messages and QR codes.**

  **[Launch SiftShield](https://ranaja-dp.github.io/siftshield/)** | [View source on GitHub](https://github.com/Ranaja-dp/siftshield)

  [Features](#what-it-does) · [How it works](#how-it-works) · [Run locally](#run-locally) · [Security](SECURITY.md) · [Roadmap](docs/roadmap.md)
</div>

---

> **Project status: active MVP.** SiftShield is an assistive, local-first checker—not an antivirus product, a verified fraud classifier or a guarantee of safety. Its rule set has not been calibrated against a representative real-world scam dataset.

## Try it online

**[Open the live SiftShield app](https://ranaja-dp.github.io/siftshield/)**. No account, installation or submitted-content upload is required.

- On desktop, open the link and paste a suspicious URL or message, or upload a QR-code image.
- On mobile, open the link in your browser and use its **Add to Home Screen** option to install the app.
- After the first successful load, the app shell and visited application assets are cached for offline use. The first visit still requires a connection.

SiftShield never opens the submitted destination automatically. Read the result as a set of heuristic warning signals, not a safety certificate.

## Why SiftShield

People receive suspicious messages and links every day: fake bank alerts, parcel-delivery notices, job offers, prize messages, payment requests and QR codes. Many tools require an account or send submitted content to a remote service. SiftShield takes a privacy-first starting point: inspect the content on the user's device, show the indicators behind each assessment and never open the destination automatically.

## What it does

| Capability | What happens | Privacy boundary |
|---|---|---|
| **Link inspector** | Checks hostname structure, embedded user-info, IP literals, Punycode, common shorteners, brand-name mismatches, unusual ports, selected TLDs and sensitive URL wording. | Parses the URL locally; does not visit or follow it. |
| **Message checker** | Looks for credential requests, urgency, prize bait, advance fees, job-fee patterns, remote-access requests, authority intimidation and secrecy pressure. | Pattern-matches text in the browser; does not upload it. |
| **QR scanner** | Decodes PNG, JPEG or WebP images locally and inspects the decoded payload. Includes UPI payment safety guidance. | Image is processed in browser memory; destination is never opened. |
| **Evidence-led result** | Shows findings, a heuristic signal score, safer next steps and explicit limitations. | No AI verdict or external reputation lookup. |
| **Local history** | Keeps up to 12 recent assessment summaries and timestamps. | Stores only scan type, date, score and level—not original input. |
| **History export** | Exports the local metadata as CSV. | The downloaded file does not include messages, URLs or QR payloads. |
| **Installable PWA** | Responsive app shell with offline caching and install metadata. | No account or server-side analysis required. |

### Example workflow

1. Copy a suspicious URL or message from a browser, SMS or messaging app.
2. Paste it into SiftShield—or upload a screenshot containing a QR code.
3. Review the signal, exact indicators and recommended next steps.
4. Verify important requests independently using an official app, bookmarked website or published phone number.

## Product principles

- **Private by default:** no scan content is transmitted to a SiftShield backend or third-party analyzer.
- **Explainable over opaque:** every detection rule has an identifiable reason; the app does not pretend to know more than it checked.
- **No automatic navigation:** submitted URLs are treated as data and are not fetched, redirected or opened.
- **Minimal retention:** local history does not retain original messages, full URLs or QR payloads.
- **Useful without an account:** the core checks work offline after the app shell is cached.
- **Accessible and responsive:** keyboard focus, mobile layouts, reduced-motion support and clear warnings are part of the product.

## How it works

```mermaid
flowchart TD
  A[Paste a link or message] --> C[Local deterministic analyzer]
  B[Select a QR image] --> D[Local QR decoder]
  D --> C
  C --> E[Explainable findings]
  E --> F[Heuristic signal band]
  F --> G[Safer next steps and limitations]
  F --> H[Metadata-only local history]
```

The app has no application API, database, analytics SDK or account service. Ordinary requests for static application files still reach the hosting provider; see the [privacy model](docs/privacy.md) for the exact boundary.

## Detection and scoring

The analyzer is deterministic and rule-based. Finding weights are summed and capped at 100. The score is a **heuristic signal strength**, not a probability, calibrated confidence score or fraud verdict.

The current rules cover selected URL structure signals and common message patterns in English, with an initial set of Hindi and Malayalam phrases. Language coverage is incomplete and rule lists can become outdated.

| Score | Display band |
|---:|---|
| 0–24 | No strong warning signs found |
| 25–49 | Needs a closer look |
| 50–74 | High-risk indicators |
| 75–100 | Critical warning |

A low score does not mean content is safe. New, targeted and context-dependent scams may pass these checks, and legitimate content may trigger a warning. See [Detection methodology](docs/detection-methodology.md) for rule families, input limits and the evaluation plan.

## Run locally

### Requirements

- Node.js **22.12 or newer**
- npm (bundled with Node.js)

### Install and start

```bash
git clone https://github.com/Ranaja-dp/siftshield.git
cd siftshield
npm ci
npm run dev
```

Open the local URL printed by Vite.

### Verify a release build

```bash
npm run check
npm run build
npm run preview
```

`npm run check` runs strict TypeScript checking and the analyzer test suite. `npm run build` creates the static production bundle in `dist/`.

## Deploy to GitHub Pages

The repository includes a GitHub Actions deployment workflow. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions**. Pushing to `main` then builds, tests and deploys the application. A manual deployment is also available through **Actions → Deploy to GitHub Pages → Run workflow**.

For other static hosts, deploy the `dist/` directory over HTTPS. The `public/_headers` file is a template understood by certain static hosts (including Netlify and Cloudflare Pages); GitHub Pages does not apply that file as response headers. Configure equivalent response headers at your host when supported.

## Repository map

```text
siftshield/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   ├── workflows/            # CI, CodeQL and GitHub Pages deployment
│   └── dependabot.yml
├── docs/
│   ├── assets/               # Project banner / social preview
│   ├── decisions/            # Architecture decision records
│   ├── architecture.md
│   ├── detection-methodology.md
│   ├── privacy.md
│   ├── roadmap.md
│   └── threat-model.md
├── public/                   # PWA icons, manifest, service worker, headers
├── src/
│   ├── lib/analyzer.ts       # Pure, testable analysis rules
│   ├── App.tsx               # Application interface and workflows
│   ├── main.tsx
│   └── styles.css
├── tests/
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
└── package.json
```

## Security and privacy

- Never enter an OTP, password, CVV, card PIN or UPI PIN into SiftShield.
- Do not use an assessment as the sole basis for financial or security decisions.
- Avoid posting real scam messages, phone numbers, personal URLs or payment handles in public issues.
- Do not add remote URL fetching without an isolated architecture and strict SSRF protections.
- Keep remote reputation and AI integrations opt-in, disclosed and disabled by default.

Read the [security policy](SECURITY.md), [threat model](docs/threat-model.md) and [privacy model](docs/privacy.md) before contributing changes to input processing or data handling.

## Roadmap

- [x] Browser-local link and message analysis
- [x] QR image decoding without opening the destination
- [x] Metadata-only scan history and CSV export
- [x] Initial Hindi and Malayalam patterns
- [x] PWA install metadata and offline shell
- [x] CI, CodeQL, Dependabot and GitHub Pages workflow
- [ ] Build a consented/synthetic labelled corpus and publish precision/recall by category
- [ ] Human-reviewed language expansion and accessibility audit
- [ ] Optional reputation checks with explicit per-check consent
- [ ] Native Android share integration after a platform privacy review

The detailed [roadmap](docs/roadmap.md) defines the validation and security gates for later releases.

## Contributing

Contributions are welcome—especially test cases for false positives, accessibility improvements, translations and better explanations. Read [CONTRIBUTING.md](CONTRIBUTING.md) and use synthetic examples with all personal information removed.

## Licence

MIT. See [LICENSE](LICENSE).

---

<div align="center">
  <sub>Built with care for people who want to make safer decisions online.</sub>
</div>
