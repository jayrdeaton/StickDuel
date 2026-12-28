// Draws the app's icons and splash images (assets/images) with headless Chrome: `node scripts/generate-icons.mjs`.
// The archer is the game's own at full draw (engine/pose.ts, angle 0.5, draw 1), in world units.
import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const OUT = fileURLToPath(new URL('../assets/images/', import.meta.url))
const SIZE = 1024
const BLUE = '#2196F3'

const [ux, uy] = [Math.cos(0.5), -Math.sin(0.5)]
const hand = [24.6, -87.4]
const string = [-10.5, -68.2]
const tips = [1, -1].map((side) => [hand[0] - ux * 15 - uy * 24 * side, hand[1] - uy * 15 + ux * 24 * side])
const bellies = tips.map(([x, y]) => [(x + hand[0]) / 2 + ux * 9, (y + hand[1]) / 2 + uy * 9])
const at = (points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const point = [string[0] + ux * 58, string[1] + uy * 58]
const barbs = [1, -1].map((side) => [point[0] - ux * 8 - uy * 5 * side, point[1] - uy * 8 + ux * 5 * side])

const LEGS = 'M12,0 L8,-22 L0,-42 L-5,-20 L-12,0'
const archer = ({ body, wood, outline, legs = true }) => {
  // With the legs out of the picture, the body runs on down past its edge
  const limbs = `M1,-90 L0,-74 L0,${legs ? -42 : 40} M0,-74 L12.3,-80.7 L24.6,-87.4 M0,-74 L-14.6,-64.2 L-10.5,-68.2 ${legs ? LEGS : ''}`
  const line = `fill="none" stroke-linecap="round" stroke-linejoin="round"`
  return `
    ${outline ? `<path d="${limbs}" ${line} stroke="${outline}" stroke-width="11.5"/><circle cx="1" cy="-90" r="13.2" fill="${outline}"/>` : ''}
    <path d="${limbs}" ${line} stroke="${body}" stroke-width="7.4"/><circle cx="1" cy="-90" r="11.2" fill="${body}"/>
    <path d="M${at([tips[0]])} L${at([string])} L${at([tips[1]])}" ${line} stroke="${wood}" stroke-width="1.5"/>
    <path d="M${at([string])} L${at([point])} M${at([barbs[0]])} L${at([point])} L${at([barbs[1]])}" ${line} stroke="${wood}" stroke-width="3"/>
    <path d="M${at([tips[0]])} Q${at([bellies[0]])} ${at([hand])} Q${at([bellies[1]])} ${at([tips[1]])}" ${line} stroke="${wood}" stroke-width="4.8"/>`
}
const placed = (inside, scale, x, y) => `<g transform="translate(${SIZE / 2} ${SIZE / 2}) scale(${scale}) translate(${-x} ${-y})">${inside}</g>`
const sky = (colors, orb) => `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient></defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#sky)"/><circle cx="700" cy="370" r="300" fill="${orb}" opacity="0.16"/><circle cx="700" cy="370" r="215" fill="${orb}"/>`

const bust = (colors) => placed(archer({ ...colors, legs: false }), 9.3, 11, -78)
const whole = (colors) => placed(archer(colors), 7.4, 10, -52)
const images = {
  'icon-dark': [sky(['#12142F', '#43305E', '#C4614B'], '#FFE3B8') + bust({ body: BLUE, wood: '#2A1830', outline: '#FFFFFF' }), 'FFFFFFFF'],
  'icon-light': [sky(['#6FB7DE', '#BFE3EE', '#FCE8BE'], '#FFF6D8') + bust({ body: BLUE, wood: '#4A3524', outline: '#FFFFFF' }), 'FFFFFFFF'],
  // An adaptive icon shows its middle two thirds
  'android-icon-foreground': [placed(archer({ body: BLUE, wood: '#FFE3B8', outline: '#FFFFFF', legs: false }), 6.2, 11, -78), '00000000'],
  'android-icon-monochrome': [placed(archer({ body: '#FFFFFF', wood: '#FFFFFF', legs: false }), 6.2, 11, -78), '00000000'],
  'splash-dark': [whole({ body: BLUE, wood: '#E8D3B0' }), '00000000'],
  'splash-light': [whole({ body: BLUE, wood: '#4A3524' }), '00000000'],
  // Behind an update's restart, on either background
  'splash-icon': [whole({ body: BLUE, wood: '#A9855A' }), '00000000']
}

const work = mkdtempSync(join(tmpdir(), 'archeryduel-icons-'))
const run = promisify(execFile)
const draw = async ([name, [svg, background]]) => {
  const page = join(work, `${name}.html`)
  writeFileSync(page, `<style>*{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${svg}</svg>`)
  await run(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(work, name)}`, `--window-size=${SIZE},${SIZE}`, '--force-device-scale-factor=1', `--default-background-color=${background}`, `--screenshot=${join(OUT, `${name}.png`)}`, page], { timeout: 60000 })
}
// Three Chromes at a time
const waiting = Object.entries(images)
await Promise.all([1, 2, 3].map(async () => {
  while (waiting.length > 0) await draw(waiting.shift())
}))
rmSync(work, { recursive: true, force: true })
