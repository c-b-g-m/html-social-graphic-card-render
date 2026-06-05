# Contributing to html-social-graphic-card-render

Thanks for your interest. This is a **template repo** — most people will click "Use this template," fork it, and redesign the card for their own brand. Contributions that come back here should keep the **render engine** (`src/render.ts`) tiny, dependency-light, and predictable so every fork benefits.

## Before you start

Read the README. Two principles guide what gets merged:

- **The engine stays small and zero-runtime-dependency.** Its only external need is a Chrome/Chromium binary. New runtime dependencies are a hard sell.
- **The template layer is yours to change, not the engine's job.** Card design lives in `examples/template/`. The engine just fills `[[SLOT]]` placeholders and screenshots — it should know nothing about any specific brand.

## Setting up locally

1. Use the template (or fork and clone your fork).
2. Use Node 20+ — `nvm use` picks up the bundled `.nvmrc`.
3. Install dev tooling: `npm install`
4. Make sure a **Chrome or Chromium binary** is available. On macOS the default is auto-detected; elsewhere set `CHROME_BIN` (see the README).
5. Verify the toolchain:
   ```bash
   npm run demo        # renders examples/template/card.html -> out/demo.png
   npm test            # vitest
   npm run typecheck   # tsc --noEmit
   ```

## Making changes

1. Branch off `main`, named for the change: `fix/relative-ref-resolution`, `feat/jpeg-output`, `docs/clarify-chrome-setup`.
2. Keep commits small and focused. Use [Conventional Commits](https://www.conventionalcommits.org/) prefixes: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
3. Write commit messages that explain *why*, not just *what*.
4. Add or update tests for anything that touches engine behavior (`src/render.test.ts`).
5. Update `CHANGELOG.md` under `[Unreleased]` with a one-line summary.

## Opening a pull request

1. Push your branch and open a PR against `main`.
2. Fill out the PR template. Every item matters.
3. Make sure the GitHub Actions CI (typecheck, tests, real-Chromium render smoke test) passes.
4. Be ready to iterate.

## What gets merged

- Fixes a real problem or adds a capability the engine genuinely needs.
- Keeps the engine small and free of new runtime dependencies (a Chrome binary aside).
- Preserves the safety rails: every slot value is HTML-escaped at fill time, and `renderCard` **soft-fails** (returns `{ ok, reason }`) instead of throwing.
- Stays cross-platform (macOS / Linux / Windows) — no Unix-only assumptions in code.
- Is tested.
- Introduces no secrets, API keys, or environment-specific config into tracked files.

## What does not get merged

- New runtime dependencies without a strong, narrow justification.
- Removing the slot-escaping or any safety rail without an equivalent replacement.
- Changes that make `renderCard` throw instead of soft-fail.
- Baking a specific brand, font, or layout into the engine (that belongs in a template).
- Code that hardcodes credentials or secrets.
- AI-generated code that has not been reviewed against a `security-review --mode vibe` pass.

## Reporting security issues

Do not open a public issue for security vulnerabilities. See [SECURITY.md](SECURITY.md).

## Questions

Open a GitHub Discussion if enabled, or file an issue.
