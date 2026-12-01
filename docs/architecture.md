# Architecture

## Overview

SiftShield 0.2.1 is a client-side progressive web application. Its defining architectural choice is that submitted links, messages and QR payloads are analysed in the browser. The MVP has no analysis API and does not contact submitted destinations. The user can export a metadata-only CSV from local history.

```mermaid
flowchart TD
  U[User input] --> UI[React interface]
  Q[QR image file] --> D[Local jsQR decoder]
  D --> A[Deterministic analyzer]
  UI --> A
  A --> R[Evidence, score and next steps]
  R --> H[Metadata-only local history]
  UI --> SW[Service worker]
  SW --> C[App-shell cache]
```

## Application layers

- **Presentation:** React and TypeScript components in `src/App.tsx`; responsive styling in `src/styles.css`.
- **Analysis domain:** pure functions in `src/lib/analyzer.ts`. The analyzer has no network, storage or browser side effects, making it straightforward to test.
- **QR decoding:** `jsqr` reads PNG, JPEG and WebP images locally. The decoded payload is passed to the same analyzer; it is never opened automatically.
- **Local persistence:** browser `localStorage` stores only scan kind, timestamp, assessment band and numeric signal score. Raw input is not persisted.
- **PWA shell:** `public/manifest.webmanifest` and `public/sw.js` provide installation metadata and offline shell/resource caching. Cache cleanup is limited to SiftShield-owned cache names so caches belonging to other applications on the same origin are preserved.
- **Production browser policy:** the build adds a Content Security Policy meta tag that restricts scripts, connections and other resources to the same origin, while allowing the local QR image blob. The host header template provides additional response-header protections where supported.

## Assessment model

The analyzer uses deterministic, explainable rules. Each finding has an identifier, human-readable description, severity and heuristic weight. The total is clamped to 0–100 and mapped to a presentation band. The score is not a probability, calibrated confidence value or verified fraud classification.

A low score means only that this version did not find many of its configured local signals. No live reputation, page-content, sender-identity or redirect check is performed.

## Data flow and privacy

1. The user enters a URL/message or selects a QR image.
2. The browser parses it and runs deterministic checks.
3. Findings, limitations and next steps are rendered locally.
4. Only minimal scan metadata is written to local browser storage.

There is no telemetry, remote AI, external reputation lookup or backend in this version. The static hosting provider will still receive normal requests needed to serve the app, but scan content is not sent as part of the analysis flow.

## Future integration boundary

Any future remote reputation lookup must be a separate, explicit user action. Before enabling it, the UI must state which fields leave the device, which provider receives them, and what that provider's retention policy is. A future server-side URL-fetching feature must not be added to the main API without an isolated network boundary and a dedicated SSRF threat model.
