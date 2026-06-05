import { describe, it, expect, vi, afterEach } from 'vitest'
import path from 'path'
import { fileURLToPath } from 'url'
import { rmSync, writeFileSync, mkdirSync, readFileSync } from 'fs'
import {
  fillTemplate,
  escapeSlot,
  resolveChrome,
  chromeArgs,
  renderCard,
  DEFAULT_SIZE,
  type CardSlots,
} from './render.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(here, '..')
const DEMO_TEMPLATE = path.join(projectRoot, 'examples', 'template', 'card.html')

const SLOTS: CardSlots = {
  LOGO_LABEL: 'Your Brand',
  EYEBROW: 'Field Notes',
  QUOTE_LEAD: 'The hard part was never the tools —',
  QUOTE_KEYWORD: 'it was deciding',
  QUOTE_TAIL: ' what to build.',
  NAME: 'Alex Rivera',
  ROLE: 'Founder, Example Studio',
}

describe('escapeSlot', () => {
  it('escapes all five HTML-significant characters', () => {
    expect(escapeSlot(`<>&"'`)).toBe('&lt;&gt;&amp;&quot;&#39;')
  })
})

describe('resolveChrome', () => {
  it('prefers $CHROME_BIN', () => {
    expect(resolveChrome({ CHROME_BIN: '/usr/bin/chromium' } as any)).toBe('/usr/bin/chromium')
  })
  it('falls back to the macOS default', () => {
    expect(resolveChrome({} as any)).toMatch(/Google Chrome/)
  })
})

describe('fillTemplate', () => {
  it('rewrites same-dir and sub-dir relative refs against the template directory, and fills slots', () => {
    const tmpl = '<link href="card.css"><img src="assets/logo.svg">[[NAME]]'
    const out = fillTemplate(tmpl, { NAME: 'Alex' }, '/repo/examples/template')
    expect(out).toContain('href="file:///repo/examples/template/card.css"')
    expect(out).toContain('src="file:///repo/examples/template/assets/logo.svg"')
    expect(out).toContain('Alex')
    expect(out).not.toContain('[[NAME]]')
  })

  it('rewrites ../ parent refs relative to the template directory', () => {
    const out = fillTemplate('<link href="../shared/base.css">', {}, '/repo/examples/template')
    expect(out).toContain('href="file:///repo/examples/shared/base.css"')
  })

  it('leaves absolute, protocol, data:, and anchor refs untouched', () => {
    const tmpl = [
      '<img src="https://cdn.example.com/a.png">',
      '<img src="data:image/png;base64,AAAA">',
      '<link href="/abs/style.css">',
      '<img src="//cdn.example.com/b.png">',
      '<a href="#section">',
    ].join('')
    const out = fillTemplate(tmpl, {}, '/repo/examples/template')
    expect(out).toBe(tmpl) // nothing rewritten
  })

  it('leaves unknown slots visible (so a missing value is obvious)', () => {
    expect(fillTemplate('[[UNKNOWN]]', {}, '/x/y')).toContain('[[UNKNOWN]]')
  })

  it('HTML-escapes slot values so injected markup cannot execute in the rendered card', () => {
    const out = fillTemplate(
      '<div>[[NAME]]</div>',
      { NAME: '</div><img src=x onerror=alert(1)>' },
      '/x/y',
    )
    expect(out).not.toContain('<img src=x')
    expect(out).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })

  it('fills every named slot in the real demo template and rewrites its asset refs', () => {
    const tmpl = readFileSync(DEMO_TEMPLATE, 'utf-8')
    const out = fillTemplate(tmpl, SLOTS, path.dirname(DEMO_TEMPLATE))
    for (const key of Object.keys(SLOTS)) {
      expect(out).not.toContain(`[[${key}]]`) // each declared slot resolved
    }
    expect(out).toContain('Alex Rivera')
    expect(out).toContain('file://') // ../card.css + ../assets/logo.svg rewritten
  })
})

describe('chromeArgs', () => {
  it('includes the screenshot target, the file url, no-sandbox, and a font-load budget', () => {
    const args = chromeArgs('/t/in.html', '/t/out.png')
    expect(args).toContain('--screenshot=/t/out.png')
    expect(args).toContain('file:///t/in.html')
    expect(args).toContain('--no-sandbox')
    expect(args).toContain('--virtual-time-budget=6000')
    expect(args).toContain(`--window-size=${DEFAULT_SIZE},${DEFAULT_SIZE}`)
  })
  it('honors a single size as a square', () => {
    expect(chromeArgs('/t/in.html', '/t/out.png', 630)).toContain('--window-size=630,630')
  })
  it('honors distinct width and height (e.g. a 1200×630 OG image)', () => {
    expect(chromeArgs('/t/in.html', '/t/out.png', 1200, 630)).toContain('--window-size=1200,630')
  })
})

describe('renderCard (real demo template, mocked Chrome)', () => {
  const tmpDirs: string[] = []
  afterEach(() => {
    tmpDirs.forEach(d => rmSync(d, { recursive: true, force: true }))
    tmpDirs.length = 0
  })

  it('fills the template, writes filled HTML, invokes Chrome, returns the png path', () => {
    const outDir = path.join(projectRoot, 'out', '__test_ok__')
    tmpDirs.push(outDir)
    const outPath = path.join(outDir, 'card.png')

    // Mock Chrome by creating the PNG the renderer expects to find afterward.
    const runChrome = vi.fn((_chrome: string, args: string[]) => {
      const target = args.find(a => a.startsWith('--screenshot='))!.slice('--screenshot='.length)
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, 'PNGDATA')
    })

    const r = renderCard({
      templatePath: DEMO_TEMPLATE,
      slots: SLOTS,
      outPath,
      runChrome,
      env: { CHROME_BIN: '/bin/true' } as any,
    })

    expect(runChrome).toHaveBeenCalledOnce()
    expect(r.ok).toBe(true)
    expect(r.file).toBe(outPath)

    const filled = readFileSync(path.join(outDir, 'card.filled.html'), 'utf-8')
    expect(filled).toContain('Alex Rivera')
    expect(filled).toContain('file://')
  })

  it('applies the optional transform before filling', () => {
    const outDir = path.join(projectRoot, 'out', '__test_transform__')
    tmpDirs.push(outDir)
    const outPath = path.join(outDir, 'card.png')

    const runChrome = vi.fn((_c: string, args: string[]) => {
      const target = args.find(a => a.startsWith('--screenshot='))!.slice('--screenshot='.length)
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, 'PNGDATA')
    })

    renderCard({
      templatePath: DEMO_TEMPLATE,
      slots: SLOTS,
      outPath,
      // transform runs on the raw template (before fill) — placeholders still intact here.
      transform: html => html.replace('class="eyebrow"', 'class="eyebrow swapped"'),
      runChrome,
    })

    const filled = readFileSync(path.join(outDir, 'card.filled.html'), 'utf-8')
    expect(filled).toContain('eyebrow swapped')
  })

  it('passes width/height through to Chrome as the window size (non-square render)', () => {
    const outDir = path.join(projectRoot, 'out', '__test_dims__')
    tmpDirs.push(outDir)
    let capturedArgs: string[] = []
    const runChrome = vi.fn((_c: string, args: string[]) => {
      capturedArgs = args
      const target = args.find(a => a.startsWith('--screenshot='))!.slice('--screenshot='.length)
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, 'PNGDATA')
    })

    renderCard({
      templatePath: DEMO_TEMPLATE,
      slots: SLOTS,
      outPath: path.join(outDir, 'og.png'),
      width: 1200,
      height: 630,
      runChrome,
    })

    expect(capturedArgs).toContain('--window-size=1200,630')
  })

  it('treats `size` as a square shorthand', () => {
    const outDir = path.join(projectRoot, 'out', '__test_square__')
    tmpDirs.push(outDir)
    let capturedArgs: string[] = []
    const runChrome = vi.fn((_c: string, args: string[]) => {
      capturedArgs = args
      const target = args.find(a => a.startsWith('--screenshot='))!.slice('--screenshot='.length)
      mkdirSync(path.dirname(target), { recursive: true })
      writeFileSync(target, 'PNGDATA')
    })

    renderCard({ templatePath: DEMO_TEMPLATE, slots: SLOTS, outPath: path.join(outDir, 's.png'), size: 800, runChrome })

    expect(capturedArgs).toContain('--window-size=800,800')
  })

  it('soft-fails (no throw) when Chrome produces no PNG', () => {
    const outDir = path.join(projectRoot, 'out', '__test_nopng__')
    tmpDirs.push(outDir)
    const r = renderCard({
      templatePath: DEMO_TEMPLATE,
      slots: SLOTS,
      outPath: path.join(outDir, 'card.png'),
      runChrome: () => {}, // does nothing — no PNG written
      env: {} as any,
    })
    expect(r.ok).toBe(false)
    expect(r.reason).toMatch(/no PNG/)
  })

  it('soft-fails (no throw) when the template is missing', () => {
    const r = renderCard({
      templatePath: '/tmp/not-a-real-template-xyz.html',
      slots: SLOTS,
      outPath: '/tmp/should-not-exist/card.png',
      runChrome: () => {},
    })
    expect(r.ok).toBe(false)
    expect(r.reason).toMatch(/template not found/)
  })
})
