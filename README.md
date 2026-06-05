# html-social-graphic-card-render

Render a slot-filled HTML template to a PNG social-graphic card via headless Chrome. **Text in, image out** — no design tool, no image model, no runtime dependencies beyond a Chrome/Chromium binary you already have.

![Example rendered card](examples/output-example.png)

*The card above was produced by `examples/template/card.html` + the demo text — swap in your own design.*

## Why

Social cards (LinkedIn/Instagram/OG images) are mostly the same layout with different text. Designing each one by hand is slow; a full image-generation model is overkill and unpredictable. This is the boring, deterministic middle: **you own an HTML/CSS template, the engine fills `[[SLOT]]` placeholders and screenshots it.** Same input → same pixels, every time. Ideal for automated pipelines that generate cards from a feed, a CMS, or an LLM's text output.

## This is a template — use it as your starting point

Click **“Use this template”** on GitHub (or clone). You get a complete, working repo; then you redesign the card in `examples/template/` to match your brand. You aren’t installing a black-box library — the whole repo *is* the product, and editing it is the point.

## Quick start

**Prerequisites**

- **Node 20+** (an `.nvmrc` is included — `nvm use` picks it up).
- A **Chrome or Chromium binary.** On macOS the default Google Chrome path is used automatically. On Linux/Windows (and in CI) set the `CHROME_BIN` environment variable:
  - Linux: `export CHROME_BIN=/usr/bin/chromium`
  - Windows (PowerShell): `$env:CHROME_BIN="C:\Program Files\Google\Chrome\Application\chrome.exe"`

**Run it**

```bash
npm install          # installs dev tooling (TypeScript, vitest, tsx) — not a published library
npm run demo         # fills examples/template/card.html -> out/demo.png
```

Open `out/demo.png`. That’s your clone-and-run proof: if you see the card, everything works. Then:

```bash
npm test             # 15 unit tests
npm run typecheck    # tsc --noEmit
```

## Make your own card

The renderer doesn’t care what your card looks like — it just fills `[[SLOT]]` placeholders in whatever HTML you give it and screenshots the result. To build your own:

1. **Copy the demo template** as a starting point (any way you like):
   ```bash
   cp -r examples/template examples/my-card          # macOS / Linux
   # Windows PowerShell: Copy-Item -Recurse examples/template examples/my-card
   ```
2. **Edit `examples/my-card/card.html`** — change the layout and put `[[SLOT]]` placeholders wherever text should be injected. A placeholder is any `[[UPPER_SNAKE]]` token, e.g. `[[HEADLINE]]`, `[[AUTHOR]]`. You choose the names; there is no fixed set.
3. **Edit `examples/my-card/card.css`** — your colors, fonts, spacing. Reference assets with normal relative paths (`href="card.css"`, `src="assets/logo.svg"`); the engine resolves them for you.
4. **Render it** — point `renderCard` at your template and pass a value for every placeholder:
   ```ts
   // examples/my-card/render.ts  — run with: npx tsx examples/my-card/render.ts
   import path from 'path'
   import { fileURLToPath } from 'url'
   import { renderCard } from '../../src/render.js'   // .js extension is the ESM/tsx convention, even though the file is render.ts

   const here = path.dirname(fileURLToPath(import.meta.url))
   const result = renderCard({
     templatePath: path.join(here, 'card.html'),
     slots: { HEADLINE: 'Your headline', AUTHOR: 'Your Name' },
     outPath: path.join(here, '..', '..', 'out', 'my-card.png'),
   })
   console.log(result.ok ? `wrote ${result.file}` : `failed: ${result.reason}`)
   ```

### Output dimensions

Default output is **1080×1080** (square). For non-square cards, pass `width`/`height` instead of `size`:

```ts
renderCard({ templatePath, slots, outPath, width: 1200, height: 630 })  // OG image
```

Common presets:

| Use | width × height |
|---|---|
| Instagram feed / square | `1080 × 1080` (the `size: 1080` default) |
| OpenGraph / Facebook / general link preview | `1200 × 630` |
| LinkedIn shared link | `1200 × 627` |
| X / Twitter summary-large-image | `1200 × 675` |
| Instagram / TikTok story (vertical) | `1080 × 1920` |

`width`/`height` set the Chrome viewport that gets screenshotted, so **your template’s CSS should fill that viewport.** The demo template uses `100vw`/`100vh`, so it adapts to any dimensions automatically — though a layout tuned for a square rarely looks ideal as a wide banner, so expect to adjust spacing/font sizes per aspect ratio.

### About the demo’s `QUOTE_LEAD` / `QUOTE_KEYWORD` / `QUOTE_TAIL`

The demo splits its pull-quote into **three** slots on purpose: the middle one (`QUOTE_KEYWORD`) is wrapped in `<span class="accent">` so one phrase renders in the accent color. `LEAD` is the text before it, `TAIL` the text after. It’s just a template-design choice — delete it and use a single `[[QUOTE]]` slot if you don’t want the highlight.

## The slot contract

- Placeholders are written `[[UPPER_SNAKE]]` — letters, digits, and underscores.
- The engine substitutes each from the `slots` object (`Record<string, string>`).
- **Unknown placeholders are left visible** in the output — a missing slot shows up as `[[FOO]]` in the card instead of failing silently, so you notice it.
- **Every slot value is HTML-escaped** at fill time (see [Security](#security)).
- **Relative `href`/`src` refs are rewritten** to absolute `file://` URLs resolved against the template file’s own directory, so `href="card.css"`, `src="assets/logo.svg"`, and `href="../shared/base.css"` all resolve no matter where the filled HTML is written. Absolute paths, `http(s):`, `data:`, protocol-relative (`//`), and `#anchor` refs are left untouched.

## Using it from a script or pipeline

`renderCard` is a plain function — call it from any script in this repo (LLM pipelines, batch jobs, a CMS hook). It returns a result object, never throws:

```ts
import { renderCard } from './src/render.js'

const result = renderCard({
  templatePath: '/abs/path/to/card.html',
  slots: { HEADLINE: 'Q3 results are in', AUTHOR: 'Data Team' },
  outPath: '/abs/path/to/out/card.png',
})

if (result.ok) console.log('wrote', result.file)
else console.error('render failed:', result.reason)   // handle, don't assume success
```

> **For AI agents:** everything you need is in this README — the slot contract above and the API table below are the contract. Note that this repo’s `CLAUDE.md`/`SOUL.md` are gitignored and won’t be present in a clone, so don’t rely on them; treat this README as the source of truth.

## API

```ts
renderCard(input: RenderCardInput): RenderCardResult
```

**`RenderCardInput`**

| field | type | default | notes |
|---|---|---|---|
| `templatePath` | `string` | — | absolute path to the template HTML |
| `slots` | `Record<string,string>` | — | values for `[[SLOT]]` placeholders |
| `outPath` | `string` | — | absolute path for the output PNG (dir auto-created) |
| `size` | `number` | `1080` | **square** shorthand — sets both axes |
| `width` | `number` | `size` | output width in px; overrides `size` |
| `height` | `number` | `size` | output height in px; overrides `size` |
| `transform` | `(html: string) => string` | identity | optional pure transform on the raw template **before** filling |
| `runChrome` | `(chrome, args) => void` | `execFileSync` | injectable — mock it in tests |
| `env` | `NodeJS.ProcessEnv` | `process.env` | used to resolve `CHROME_BIN` |

**`RenderCardResult`** — `{ ok: true, file }` or `{ ok: false, reason }`.

The lower-level pure functions (`fillTemplate`, `escapeSlot`, `chromeArgs`, `resolveChrome`) are exported too, if you want to compose your own flow.

### Soft-fail by design

`renderCard` **never throws** — a missing template, a Chrome error, or a no-PNG-produced outcome all return `{ ok: false, reason }`. That way a render problem can’t crash a larger pipeline that may have other artifacts to ship. Always check `result.ok`.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| **`render failed: ... Chrome` / nothing renders** | No browser found. Set `CHROME_BIN` to your Chrome/Chromium path (see Prerequisites). |
| **Blank white PNG, no styling** | Your CSS didn’t load. Use a **relative** ref to a file that actually exists next to (or under) the template — `href="card.css"`, not `href="/card.css"` or a wrong `../` path. Open the `*.filled.html` written next to the PNG and check the rewritten `file://` paths point at real files. |
| **`[[SOMETHING]]` visible in the card** | A placeholder had no matching key in `slots`. Add it (intentional — missing slots are shown, not hidden). |
| **Custom/Google fonts not applied** | The screenshot waits ~6s of virtual time for fonts; make sure the font `@import`/`<link>` is reachable and the `font-family` name matches. Self-hosting via a `file://` asset is most reliable. |
| **`result.ok` is false but no PNG error** | Check `result.reason` — `renderCard` never throws, so the reason string is where the failure is reported. |

## Security

The filled HTML is rendered by a `--no-sandbox` Chrome with `file://` access. If a slot value reached the page as live markup, an injected `<script>` or `<img onerror=…>` would execute in that privileged context — and slot values are often user- or model-supplied. So **every slot value is HTML-escaped at fill time** (`escapeSlot`), the single chokepoint that neutralizes injected markup. (`--no-sandbox` is used because most CI runners can’t sandbox; keep your *template’s own* asset refs trusted — don’t render templates submitted by untrusted users.)

## How it works

1. `fillTemplate` — rewrite relative asset refs to absolute `file://`, then substitute escaped slot values.
2. write the filled HTML next to the target PNG (kept for debugging the exact markup).
3. `runChrome` — headless screenshot to PNG; verify the file exists.

Unit tests mock Chrome via the injectable `runChrome`; CI additionally runs a **real Chromium render smoke test** so a true end-to-end path is proven on every push.

## Development

```bash
npm test          # unit tests (vitest)
npm run typecheck # tsc --noEmit
npm run demo      # real render -> out/demo.png (needs Chrome/Chromium)
```

## License

[MIT](LICENSE)
