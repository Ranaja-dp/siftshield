# Threat model

## Scope

This document covers SiftShield 0.2.0: a browser-local URL/message analyzer, local QR image decoder, minimal local history and static PWA shell. It is not a certification of security or a complete formal risk assessment.

## Assets

- User-provided message text and URLs while they are in browser memory.
- QR image files selected for local decoding.
- Minimal local scan metadata in browser storage.
- Integrity of the JavaScript, CSS and PWA assets served to users.
- Correctness and non-misleading presentation of analyzer findings.

## Trust boundaries

- **Untrusted user input:** every URL, message and QR payload is untrusted. It is parsed as data and is never automatically opened or fetched.
- **Browser runtime:** analysis happens on the user's device. A compromised browser, malicious extension or compromised hosting origin remains outside this application's protection boundary.
- **Local storage:** scan metadata is stored on the device. Other people or extensions with access to the browser profile may be able to inspect or alter it.
- **Static hosting:** the host serves the app shell and may log ordinary web requests. It does not receive raw scan content through the current analysis flow.

## Threats and controls

| Threat | Current control | Residual risk |
|---|---|---|
| Malicious URL causes server-side request forgery | No backend URL fetching exists | A future remote checker could reintroduce SSRF if designed carelessly |
| Link opens a malicious site during analysis | The analyzer never opens or follows submitted URLs | The user may independently open the original link outside the app |
| Message or URL leaks to a third-party scanner | No external reputation lookup or AI request exists | Static host receives normal app requests; future integrations need explicit consent |
| Script injection through scanned text | React renders untrusted strings as text; no HTML injection API is used | Browser/app supply-chain compromise remains possible |
| Malicious QR file overloads memory | Raster image MIME allowlist, 10 MB file limit and 1800 px processing cap | Browser decoder bugs or unusual image files remain possible |
| Local history exposes scanned content | Only type, time, score and band are stored | Metadata still reveals that a check happened; browser profile access exposes it |
| False reassurance from a low score | UI and result include explicit limitations; score described as heuristic signal strength | Rules can miss new scams and produce false positives |
| Compromised static assets | CI, CodeQL, restrictive CSP/header template and dependency updates | Host configuration and release integrity still matter |

## Required controls before production scale

- Commit a lockfile and enable dependency review/audit in CI.
- Test against a labelled, privacy-safe corpus and publish precision/recall by category before making detection claims.
- Conduct an independent application security review and accessibility review.
- Configure host-level CSP and security headers; do not assume all static hosts honour `public/_headers`.
- Add a versioned privacy notice and retention controls before introducing accounts, sync or external APIs.
- If remote URL inspection is added, isolate it, deny private/loopback/link-local/metadata address ranges, revalidate DNS after every redirect and enforce strict egress policy.

## Out of scope

SiftShield does not inspect SMS in the background, monitor calls or notifications, intercept transactions, provide antivirus protection, authenticate senders, or guarantee scam detection.
