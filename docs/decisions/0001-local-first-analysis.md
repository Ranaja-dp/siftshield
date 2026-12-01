# ADR 0001: Keep analysis local in the first release

- **Status:** Accepted
- **Date:** 2026-12-01

## Context

SiftShield inspects content that may include private messages, payment links, personal identifiers or one-time passwords. Sending every submitted item to an API or AI provider by default would create a significant privacy cost and a new backend attack surface.

## Decision

The 0.1.0 release performs URL and message analysis in the browser and decodes QR images locally. It does not fetch submitted URLs, call external threat-intelligence services, upload message text or store raw scan content in history.

## Consequences

### Benefits

- Scan content is not disclosed to SiftShield servers during analysis.
- No server-side URL-fetching or SSRF surface is required.
- Analysis works without an account or network connection after the app shell is cached.
- Deterministic domain logic can be tested independently.

### Trade-offs

- No live malicious-domain reputation data is available.
- The rule engine can miss novel attacks and can flag legitimate content.
- Cross-device history and automatic cloud sync are unavailable.

## Revisit when

A validated user need justifies a remote reputation integration or cloud feature. Any such feature must be explicit, opt-in, documented and separately threat-modelled. Local-only analysis must remain available.
