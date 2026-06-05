import path from 'path'
import { fileURLToPath } from 'url'
import { renderCard, type CardSlots } from '../src/render.js'

/**
 * Runnable "hello world": fills the neutral demo template with sample slot values and writes
 * out/demo.png. Requires a Chrome/Chromium binary — set CHROME_BIN, or run on macOS where the
 * default path is used.
 *
 *   npm run demo
 *   CHROME_BIN=/usr/bin/chromium npm run demo
 */

const here = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(here, '..')

const templatePath = path.join(here, 'template', 'card.html')
const outPath = path.join(projectRoot, 'out', 'demo.png')

const slots: CardSlots = {
  LOGO_LABEL: 'Your Brand',
  EYEBROW: 'Field Notes',
  QUOTE_LEAD: 'The hard part was never the tools —',
  QUOTE_KEYWORD: 'it was deciding',
  QUOTE_TAIL: ' what to build.',
  NAME: 'Alex Rivera',
  ROLE: 'Founder, Example Studio',
}

const result = renderCard({ templatePath, slots, outPath })

if (result.ok) {
  console.log(`✓ rendered ${path.relative(projectRoot, result.file!)}`)
} else {
  console.error(`✗ render failed: ${result.reason}`)
  process.exit(1)
}
