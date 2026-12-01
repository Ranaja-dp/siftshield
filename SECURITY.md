# Security Policy

## Supported versions

The `main` branch is the actively maintained development line. The 0.2.x releases are early MVP versions; they are not a security certification or a production fraud-detection guarantee.

## Reporting a vulnerability

Please do not publish exploitable security details in a public issue. Use GitHub's private vulnerability reporting for the repository when enabled, or contact the maintainers through a private channel listed in the repository profile.

Include the affected version/commit, a clear impact description, reproduction steps that do not expose other people's data, and any suggested mitigation.

## Security boundaries

SiftShield currently performs analysis in the browser and does not fetch submitted URLs. This avoids creating a server-side request forgery (SSRF) surface in the MVP. Do not add server-side URL fetching without a documented threat model, isolated execution, strict outbound network controls, redirect revalidation and tests for private, loopback, link-local and metadata IP ranges.

Do not submit real OTPs, passwords, CVVs, payment PINs, private conversations or personal data in issues, tests or screenshots. Use synthetic examples.

## Responsible use

SiftShield is for personal safety education and defensive inspection. It must not be used to harvest credentials, collect private messages, or automatically interact with suspicious sites.

## Browser security controls

Production builds include a Content Security Policy meta tag that limits scripts, connections and other resource types to the same origin while allowing local QR image processing. The policy is generated at build time so Vite's development server can retain its local hot-module connection. The HTML meta policy cannot enforce directives such as `frame-ancestors`; the `public/_headers` template provides additional response headers on hosts that support that convention. GitHub Pages does not apply `_headers` as response headers, so those host-level protections are not active on the GitHub Pages deployment.
