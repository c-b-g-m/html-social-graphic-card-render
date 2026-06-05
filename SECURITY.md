# Security Policy

## Supported versions

This is an early-stage template repository. Only the latest tagged release and `main` receive security fixes.

| Version | Supported |
| ------- | --------- |
| latest `main` | yes |
| most recent tagged release | yes |
| anything older | no |

## Reporting a vulnerability

**Do not open a public GitHub issue for security problems.**

Use GitHub's private vulnerability reporting (this repo's **Security** tab → **Report a vulnerability**), or email the maintainer at the address listed on the GitHub profile.

When reporting, include:

- A description of the issue and its impact
- Steps to reproduce
- Affected version or commit SHA
- Any proof-of-concept (a template + slot values that trigger it)
- Your preferred contact for follow-up

You should get an acknowledgment within 72 hours, and a fix or mitigation plan within 14 days for confirmed vulnerabilities.

## Scope

This project renders HTML to a PNG by screenshotting it with a headless `--no-sandbox` Chrome that has `file://` access. The security-relevant surfaces are:

- **Slot injection (XSS into the render).** Slot values are often user- or model-supplied. They are HTML-escaped at fill time (`escapeSlot`) so injected markup (`<script>`, `<img onerror=…>`) cannot execute in the rendered page. A way to bypass that escaping is in scope.
- **Untrusted templates reading local files.** A template's own `href`/`src` refs are rewritten to `file://` and loaded by a privileged browser, so a template could reference arbitrary local files. The intended boundary is: **templates are operator-authored and trusted; slot values are not.** A vulnerability that lets *slot data* (not the template) reach local files would be in scope.
- **The CI workflow** (`.github/workflows/ci.yml`) installs Chromium and runs a render. Misconfigurations that expand its permissions or let it run untrusted input are in scope.

## Out of scope

- Issues in third-party software (Chrome/Chromium, GitHub Actions, Node) — report to the respective vendors.
- Rendering a template *you authored* that reads your own local files — that's the documented, intended trust boundary, not a vulnerability.
- Missing best practices that don't create an exploitable issue.
- Self-inflicted misconfigurations.

## Secrets hygiene

This project handles **no API keys or secrets** and commits none. `.env*` files are gitignored. If you ever find a leaked credential in the git history, report it privately using the process above and rotate it immediately.
