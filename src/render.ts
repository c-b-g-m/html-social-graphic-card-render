import path from 'path'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { execFileSync } from 'child_process'

/**
 * Render a slot-filled HTML template to a PNG via headless Chrome. Text in, image out.
 *
 * The pipeline is three pure steps plus one impure screenshot:
 *   1. fillTemplate() — substitute [[SLOT]] placeholders (HTML-escaped) and rewrite the template's
 *      `../` relative refs to absolute file:// URLs so its CSS/assets resolve from anywhere.
 *   2. write the filled HTML next to the output PNG.
 *   3. runChrome() — screenshot the filled HTML to PNG (injectable, so the engine is unit-testable
 *      without launching a browser).
 *
 * Everything except the Chrome invocation is a pure function, exported for testing.
 */

/** Default edge length in CSS pixels when no size is given (1080×1080 square). */
export const DEFAULT_SIZE = 1080

/** Slot values to substitute into the template. Keys match `[[KEY]]` placeholders (UPPER_SNAKE). */
export type CardSlots = Record<string, string>

/**
 * Resolve the Chrome/Chromium binary to screenshot with: `$CHROME_BIN` if set, else the macOS
 * default path (handy for local runs on a Mac). On CI/Linux, set `CHROME_BIN`.
 */
export function resolveChrome(env: NodeJS.ProcessEnv = process.env): string {
  return env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
}

/**
 * HTML-escape a slot value. **Security-critical:** slot values are typically user/model-supplied,
 * and the filled HTML is rendered by a `--no-sandbox` Chrome with `file://` access — so an
 * unescaped `<script>` or `<img onerror=...>` in a slot would execute in that privileged context.
 * Escaping at fill time is the single chokepoint that neutralizes injected markup.
 */
export function escapeSlot(s: string): string {
  return s
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/** True for refs the rewriter must leave untouched: absolute paths, protocol/protocol-relative
 *  URLs (http:, https:, data:, file:, //cdn...), and in-page anchors. */
function isAbsoluteRef(ref: string): boolean {
  return ref.startsWith('/') || ref.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith('//')
}

/**
 * Fill `[[SLOT]]` placeholders (HTML-escaping each value) and rewrite the template's *relative*
 * `href`/`src` refs to absolute `file://` URLs resolved against the template's own directory
 * (standard HTML semantics) — so `card.css`, `assets/x.png`, and `../shared/y.css` all resolve no
 * matter where the filled HTML is written. Absolute paths and protocol/`data:` URLs are left alone.
 * Pure — exported for tests.
 *
 * @param template    raw template HTML
 * @param slots       values keyed by placeholder name
 * @param templateDir directory the template file lives in; relative refs resolve against it
 * @returns filled HTML with absolute asset refs
 */
export function fillTemplate(template: string, slots: CardSlots, templateDir: string): string {
  const withAbsoluteRefs = template.replace(
    /(href|src)="([^"]*)"/g,
    (whole, attr, ref) =>
      isAbsoluteRef(ref) ? whole : `${attr}="file://${path.resolve(templateDir, ref)}"`,
  )
  // Leave unknown placeholders visible — they make a missing slot obvious in the rendered card.
  return withAbsoluteRefs.replace(/\[\[([A-Z0-9_]+)\]\]/g, (m, key) =>
    key in slots ? escapeSlot(slots[key]) : m,
  )
}

/**
 * Chrome headless screenshot args. `--virtual-time-budget` gives webfonts/layout time to settle
 * before the shot; `--no-sandbox` is required on most CI runners; the transparent default
 * background lets a template with rounded corners or padding composite cleanly. `height` defaults
 * to `width` so a single dimension renders a square.
 */
export function chromeArgs(
  filledHtmlPath: string,
  pngPath: string,
  width = DEFAULT_SIZE,
  height = width,
): string[] {
  return [
    '--headless', '--disable-gpu', '--hide-scrollbars',
    '--no-sandbox',
    `--window-size=${width},${height}`,
    '--force-device-scale-factor=1',
    '--virtual-time-budget=6000',
    '--default-background-color=00000000',
    `--screenshot=${pngPath}`,
    `file://${filledHtmlPath}`,
  ]
}

export interface RenderCardInput {
  /** Absolute path to the template HTML file. */
  templatePath: string
  /** Slot values to substitute. */
  slots: CardSlots
  /** Absolute path for the output PNG. Its directory is created if missing. */
  outPath: string
  /**
   * Square render size in px (default 1080) — a shorthand that sets both axes. For non-square
   * cards (OG images, link previews, stories) use `width`/`height`, which take precedence per axis.
   */
  size?: number
  /** Output width in px. Overrides `size`. Defaults to `size`, else 1080. */
  width?: number
  /** Output height in px. Overrides `size`. Defaults to `size`, else 1080. */
  height?: number
  /**
   * Optional pure transform applied to the raw template before filling — e.g. swap an element or
   * inject markup per call. Default is identity. Runs before `fillTemplate`, so it sees `[[SLOT]]`
   * placeholders and `../` refs intact.
   */
  transform?: (html: string) => string
  /** Injectable Chrome runner; defaults to execFileSync against the resolved binary. */
  runChrome?: (chromePath: string, args: string[]) => void
  /** Environment, for Chrome resolution. Defaults to process.env. */
  env?: NodeJS.ProcessEnv
}

export interface RenderCardResult {
  ok: boolean
  /** Output PNG path, present when ok. */
  file?: string
  /** Failure reason, present when not ok. */
  reason?: string
}

/**
 * Render the card. **Soft-fails** — returns `{ ok: false, reason }` instead of throwing, so a
 * render problem (missing template, Chrome error, no PNG produced) never crashes a larger pipeline
 * that may have other successful artifacts to commit. Inspect `result.ok` at the call site.
 */
export function renderCard(input: RenderCardInput): RenderCardResult {
  const { templatePath, slots, outPath, env = process.env } = input
  // width/height take precedence per axis; size is the square shorthand; else default.
  const width = input.width ?? input.size ?? DEFAULT_SIZE
  const height = input.height ?? input.size ?? DEFAULT_SIZE
  const transform = input.transform ?? ((html: string) => html)
  const run = input.runChrome ?? ((chrome, args) => execFileSync(chrome, args, { stdio: 'ignore' }))
  try {
    if (!existsSync(templatePath)) {
      return { ok: false, reason: `template not found: ${templatePath}` }
    }
    const raw = readFileSync(templatePath, 'utf-8')
    const filled = fillTemplate(transform(raw), slots, path.dirname(templatePath))

    const outDir = path.dirname(outPath)
    mkdirSync(outDir, { recursive: true })
    // The filled HTML is written alongside the PNG (useful for debugging the exact rendered markup).
    const filledHtmlPath = outPath.replace(/\.png$/i, '') + '.filled.html'
    writeFileSync(filledHtmlPath, filled)

    run(resolveChrome(env), chromeArgs(filledHtmlPath, outPath, width, height))

    if (!existsSync(outPath)) {
      return { ok: false, reason: 'Chrome ran but no PNG was produced' }
    }
    return { ok: true, file: outPath }
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err) }
  }
}
