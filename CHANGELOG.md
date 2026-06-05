# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
-

### Changed
-

### Fixed
-

### Removed
-

### Security
-

---

## [0.1.0] - 2026-06-05

Initial public release — a template repo for rendering slot-filled HTML cards to PNG via headless Chrome.

### Added
- `renderCard()` engine (`src/render.ts`): `[[SLOT]]` fill, relative `href`/`src` → `file://` rewrite, fill-time HTML-escaping, injectable Chrome runner, soft-fail result.
- `width`/`height` support for non-square cards (OG 1200×630, link previews, stories); `size` retained as a square shorthand.
- Neutral, dimension-agnostic demo template (`examples/template/`) using `100vw`/`100vh`, plus a runnable `render-demo` script and a committed example PNG.
- Unit tests (vitest) with Chrome mocked via the injectable runner.
- GitHub Actions CI: typecheck, tests, and a real-Chromium render smoke test.
- Docs: slot contract, per-OS Chrome setup, "make your own card" walkthrough, output-dimension presets, troubleshooting, and a security note on the escaping chokepoint.

---

[Unreleased]: https://github.com/c-b-g-m/html-social-graphic-card-render/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/c-b-g-m/html-social-graphic-card-render/releases/tag/v0.1.0
