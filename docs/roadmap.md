# Product roadmap

This roadmap is prioritised around user trust and measurable utility, not feature count. Items are proposals until validated with users.

## 0.2.0 — Local-first MVP hardening

- [x] Responsive PWA shell and privacy center
- [x] Explainable URL structure checks
- [x] Message pattern checks in English and initial Hindi/Malayalam coverage
- [x] Local QR image decoding and UPI safety guidance
- [x] Metadata-only local history, CSV export and clear-history action
- [x] Input-size limits and initial analyzer test suite
- [x] CI, CodeQL, Dependabot and GitHub Pages deployment workflow

## 0.3 — Accuracy and accessibility

- [ ] Build a labelled synthetic and consented corpus with benign lookalikes and representative scam patterns
- [ ] Measure false-positive and false-negative rates by rule category and language
- [ ] Improve internationalised-domain and homograph handling
- [ ] Expand language support with human review
- [ ] Complete keyboard, screen-reader and small-screen accessibility checks
- [ ] Add privacy-safe feedback that never uploads full source messages by default

**Release gate:** publish the test methodology and known limitations; do not increase detection claims without evidence.

## 0.4 — Optional intelligence and everyday workflows

- [ ] Add opt-in reputation checks with a clear disclosure before submitting a domain or hash
- [ ] Add provider selection and document data retention/terms
- [ ] Cache reputation results with visible timestamps and expiry
- [ ] Add Android share integration that passes content directly to local analysis
- [ ] Add an explicit user-triggered browser extension check

**Release gate:** privacy review, provider terms review, threat model update and tests for data minimisation.

## 1.0 — Public release

- [ ] Independent security and privacy review
- [ ] Verified dependency lockfile and release automation
- [ ] Published accessibility and detection-evaluation reports
- [ ] Documented support policy and incident response process
- [ ] User testing across Android devices, desktop browsers and low-bandwidth connections

## Product metrics

- Time from paste/upload to assessment.
- Completion rate for each scan type.
- User-rated usefulness of individual findings.
- False-positive and false-negative rates on a held-out test set.
- Percentage of users who understand that a low score is not proof of safety.
- Retention without collecting message or URL content.
