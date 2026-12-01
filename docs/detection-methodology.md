# Detection methodology

## Current approach

SiftShield uses deterministic client-side heuristics. Each rule emits a stable finding identifier, an explanation, severity and a weight. Weights are summed and capped at 100, then mapped to a display band. The score is a prioritisation signal—not a probability, model confidence, verified fraud label or calibrated risk estimate.

## Input limits

- URL: 2,048 characters.
- Message: 8,000 characters.
- QR image: PNG, JPEG or WebP, maximum 10 MB, resized to a maximum 1,800 pixels on the longest edge before decoding.
- A message can contribute at most three extracted URLs to the local URL analysis.

## Rule families

### URLs

- User-info credentials before the `@` marker.
- IPv4 and IPv6 literal hosts.
- Punycode labels.
- Known URL-shortening services.
- Configured brand-name/domain mismatches.
- Unusually deep subdomain names.
- Selected uncommon TLDs (weak signal only).
- Sensitive account/payment wording in path or query.
- Non-standard web ports and plain HTTP.

### Messages

- Requests for OTPs, passwords, UPI PINs, CVVs and similar secrets.
- Urgency and account-loss threats.
- Prize/reward bait.
- Advance-fee and job-fee patterns.
- Remote-access or screen-sharing requests.
- Authority impersonation/intimidation patterns.
- Secrecy pressure.
- Initial Hindi and Malayalam phrases for selected credential, urgency, fee and prize patterns.
- Up to three extracted URLs are analysed using the URL rules.

## Known limitations

Rules cannot authenticate senders, inspect the actual destination page, resolve redirects, query current reputation feeds or understand all social context. Language coverage is incomplete. Brand-domain lists and shortener lists can become outdated. Some legitimate messages will match a rule and some scams will not. Scores have not been calibrated against a representative, independently labelled real-world dataset.

## Evaluation requirements before stronger claims

1. Build a consented or synthetic corpus that contains benign and malicious examples across languages, sectors and scam techniques.
2. Deduplicate and split by campaign/domain so near-duplicate samples do not leak between development and test sets.
3. Have examples labelled by at least two reviewers, with disagreements adjudicated.
4. Report precision, recall, false-positive rate and false-negative rate by category and language; include confidence intervals.
5. Keep a held-out test set and publish rule-set version, dataset construction method and known sampling bias.
6. Do not describe the tool as detecting all scams or guaranteeing safety.
