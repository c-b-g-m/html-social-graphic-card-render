---
name: Bug report
about: Report something that's broken or not behaving as documented
title: "[bug] "
labels: bug
assignees: ''
---

## What happened

Describe the bug in one or two sentences.

## What you expected to happen

What should have happened instead?

## Steps to reproduce

1.
2.
3.

## Environment

- OS:
- Node version (`node -v`):
- Chrome/Chromium version, and how it's resolved (`CHROME_BIN` set, or macOS default):
- Commit SHA or tagged version:

## Minimal reproduction

The smallest template + `slots` that triggers it. If the output is wrong, attach the PNG **and** the `*.filled.html` the renderer wrote next to it (it shows the exact markup + rewritten asset paths).

```ts
// renderCard({ ... }) call
```

## Logs or error output

```
paste result.reason / console output here
```

## Anything else

Screenshots, related issues, workarounds you tried.
