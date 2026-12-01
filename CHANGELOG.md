# Changelog

All notable user-facing changes are documented here.

## 0.2.1 — 2026-12-01

- Scoped service-worker cache cleanup to SiftShield-owned caches so unrelated applications on the same origin are preserved.
- Added a production Content Security Policy for same-origin resources and local QR image processing.
- Improved search and social sharing metadata with a canonical URL, absolute Open Graph image, and a 1200 × 630 preview.
- Added a public sitemap and a prominent live-demo path in the repository documentation.
- Clarified which security headers GitHub Pages does not apply.

## 0.2.0 — 2026-12-01

- Added configurable input-size limits for URLs and messages.
- Added initial Hindi and Malayalam scam-pattern checks for credential requests, urgency, advance fees and prize bait.
- Added metadata-only CSV export for local scan history.
- Improved QR upload MIME filtering and result accessibility labels.
- Added installable PWA PNG icon sizes and a branded social preview.
- Strengthened CI to use the committed npm lockfile and retain the production build artifact.
- Expanded analyzer tests and documented detection methodology and privacy boundaries.

## 0.1.0 — Initial MVP

- Added local link, message and QR analysis.
- Added explainable findings, safer next steps and explicit limitations.
- Added local metadata-only history, privacy center and responsive PWA shell.
