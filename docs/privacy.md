# Privacy model

SiftShield 0.2.1 is a browser-local utility. It has no application backend, account system, analytics SDK, remote AI service or automatic threat-intelligence lookup.

## What is processed

- Link text is parsed in the current browser tab.
- Message text is pattern-matched in the current browser tab.
- QR images are decoded in browser memory using `jsQR`.
- The decoded QR payload is passed to the same local analyzer.

## What is stored

The optional local scan history stores only the scan category, assessment level, numeric signal score and timestamp in `localStorage`. It does not save the original message, URL, QR image or decoded QR payload. The history can be cleared in the Privacy Center.

## What leaves the device

The application does not send scan content to SiftShield infrastructure or a third-party analysis provider. Like any website, the static hosting provider receives normal requests for the application files and may retain ordinary server logs such as IP address, user agent and requested asset paths. Do not interpret “local analysis” as “the website makes no network requests at all.”

## Browser and device considerations

Browser extensions, malware, other people using the same device, developer tools and operating-system backups may access browser data or files outside SiftShield's control. Clearing SiftShield history does not remove browser cache, screenshots or copies a user may have made elsewhere.

## Future integrations

Any optional reputation lookup must be separately initiated, disabled by default, explain the exact data sent and identify the provider before the user confirms. The local-only path must remain fully useful. Remote URL fetching from a SiftShield server is out of scope until an isolated service, strict egress policy, redirect revalidation and SSRF security tests exist.
