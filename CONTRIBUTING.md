# Contributing

Thank you for helping improve SiftShield. The project values accuracy, privacy, accessibility and clear explanations over aggressive detection claims.

## Before opening an issue

- Search existing issues first.
- Remove names, phone numbers, addresses, payment handles, account details and private URLs from examples.
- Describe the expected behaviour and actual behaviour.
- For detection changes, explain the false-positive and false-negative trade-offs.

## Development

1. Use Node.js 22+.
2. Install the exact dependencies with `npm ci` from the committed lockfile.
3. Run `npm run check` and `npm run build` before submitting.
4. Keep checks deterministic and explainable.
5. Add tests for every new detection rule, including a nearby legitimate example that should not trigger it.

## Pull request expectations

- Keep pull requests focused.
- Add or update tests and documentation.
- Do not add telemetry, analytics, automatic URL fetching or third-party API calls without an explicit design review.
- Do not store raw messages or full URLs in local history.
- Never present a heuristic score as a probability or guarantee.
- Respect keyboard navigation, screen readers, reduced-motion settings and mobile layouts.

## Commit messages

Use a clear imperative subject, for example `Add QR payment payload guidance` or `Improve lookalike domain tests`.
