# Pull Request

## What does this change do?

Describe the change in one or two sentences. Explain *why*, not just *what*.

## Related issue

Closes #

## Type of change

- [ ] `feat` — new capability
- [ ] `fix` — bug fix
- [ ] `docs` — documentation only
- [ ] `refactor` — internal change, no behavior difference
- [ ] `test` — adding or improving tests
- [ ] `chore` — tooling, config, housekeeping

## Checklist

- [ ] Branch name describes the change (`fix/`, `feat/`, `docs/`, etc.)
- [ ] Commit messages follow Conventional Commits
- [ ] Tests added or updated for any behavior change
- [ ] `npm test` and `npm run typecheck` pass locally
- [ ] `npm run demo` still produces a valid PNG (if the engine changed)
- [ ] Slot escaping and soft-fail behavior preserved (no new throws, no unescaped slots)
- [ ] No new runtime dependencies (or justified in the description)
- [ ] `CHANGELOG.md` updated under `[Unreleased]`
- [ ] No secrets, API keys, or `.env` content committed
- [ ] README/docs updated if behavior or config changed
- [ ] AI-generated code (if any) reviewed against a `security-review --mode vibe` pass

## How was this tested?

Describe the tests you ran and any manual verification. Paste command output if useful.

## Screenshots or logs

For a rendering change, include before/after PNGs.

## Notes for the reviewer

Tradeoffs you considered, questions, parts that felt risky.
