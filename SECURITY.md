# Security Policy

## Supported versions

The `main` branch is the actively maintained development line. Version 0.2.0 is an early MVP release; it is not a security certification or a production fraud-detection guarantee.

## Reporting a vulnerability

Please do not publish exploitable security details in a public issue. Use GitHub's private vulnerability reporting for the repository when enabled, or contact the maintainers through a private channel listed in the repository profile.

Include the affected version/commit, a clear impact description, reproduction steps that do not expose other people's data, and any suggested mitigation.

## Security boundaries

SiftShield currently performs analysis in the browser and does not fetch submitted URLs. This avoids creating a server-side request forgery (SSRF) surface in the MVP. Do not add server-side URL fetching without a documented threat model, isolated execution, strict outbound network controls, redirect revalidation and tests for private, loopback, link-local and metadata IP ranges.

Do not submit real OTPs, passwords, CVVs, payment PINs, private conversations or personal data in issues, tests or screenshots. Use synthetic examples.

## Responsible use

SiftShield is for personal safety education and defensive inspection. It must not be used to harvest credentials, collect private messages, or automatically interact with suspicious sites.

## Browser security controls

The application includes a restrictive Content Security Policy in `index.html` and a host-level header template in `public/_headers`. If your hosting provider does not support the `_headers` convention, configure equivalent response headers at the hosting layer. Do not loosen the policy to load third-party scripts, analytics, fonts or scanners without reviewing the privacy and security impact.
