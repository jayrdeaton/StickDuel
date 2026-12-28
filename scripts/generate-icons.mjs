// Draws the app's icons and splash images (assets/images) with headless Chrome: `node scripts/generate-icons.mjs`.
// An archer and a lancer face each other. The archer is Archery's own at full draw (engine/pose.ts, angle 0.5, draw 1), and
// the lancer is the same figure with a lance, both in Archery's world units.
import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const OUT = fileURLToPath(new URL('../assets/images/', import.meta.url))
const SIZE = 1024
const [BLUE, RED] = ['#2196F3', '#F44336']
const LINE = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'

const [ux, uy] = [Math.cos(0.5), -Math.sin(0.5)]
const hand = [24.6, -87.4]
const string = [-10.5, -68.2]
const tips = [1, -1].map((side) => [hand[0] - ux * 15 - uy * 24 * side, hand[1] - uy * 15 + ux * 24 * side])
const bellies = tips.map(([x, y]) => [(x + hand[0]) / 2 + ux * 9, (y + hand[1]) / 2 + uy * 9])
const at = (points) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const point = [string[0] + ux * 58, string[1] + uy * 58]
const barbs = [1, -1].map((side) => [point[0] - ux * 8 - uy * 5 * side, point[1] - uy * 8 + ux * 5 * side])

const LEGS = 'M12,0 L8,-22 L0,-42 L-5,-20 L-12,0'
const figure = (limbs, { body, outline }) => `
    ${outline ? `<path d="${limbs}" ${LINE} stroke="${outline}" stroke-width="11.5"/><circle cx="1" cy="-90" r="13.2" fill="${outline}"/>` : ''}
    <path d="${limbs}" ${LINE} stroke="${body}" stroke-width="7.4"/><circle cx="1" cy="-90" r="11.2" fill="${body}"/>`
// With the legs out of the picture, the body runs on down past its edge
const spine = (legs) => `M1,-90 L0,-74 L0,${legs ? -42 : 60} ${legs ? LEGS : ''}`
const archer = ({ wood, legs, ...colors }) => `${figure(`${spine(legs)} M0,-74 L12.3,-80.7 L24.6,-87.4 M0,-74 L-14.6,-64.2 L-10.5,-68.2`, colors)}
    <path d="M${at([tips[0]])} L${at([string])} L${at([tips[1]])}" ${LINE} stroke="${wood}" stroke-width="1.5"/>
    <path d="M${at([string])} L${at([point])} M${at([barbs[0]])} L${at([point])} L${at([barbs[1]])}" ${LINE} stroke="${wood}" stroke-width="3"/>
    <path d="M${at([tips[0]])} Q${at([bellies[0]])} ${at([hand])} Q${at([bellies[1]])} ${at([tips[1]])}" ${LINE} stroke="${wood}" stroke-width="4.8"/>`
// Both hands on the lance: a long taper, with its guard ahead of the front hand
const lancer = ({ wood, legs, ...colors }) => `${figure(`${spine(legs)} M0,-74 L11,-66 L22,-78 M0,-74 L-6,-60 L8,-60`, colors)}
    <g transform="translate(8 -60) rotate(-52)" fill="${wood}" stroke="${wood}" stroke-width="1.6" stroke-linejoin="round">
      <path d="M-15,-2.6 L26,-2.6 L76,-0.4 L76,0.4 L26,2.6 L-15,2.6 Z"/><path d="M28,-8 Q37,-4 40,0 Q37,4 28,8 Z"/>
    </g>`
// Apart by enough that the arrow and the lance only just miss
const APART = 43
const pair = ({ wood, outline, legs = false, mono }) => `
  <g transform="translate(${APART} 0) scale(-1 1)">${lancer({ body: mono ?? RED, wood, outline, legs })}</g>
  <g transform="translate(${-APART} 0)">${archer({ body: mono ?? BLUE, wood, outline, legs })}</g>`
const placed = (inside, scale, x, y) => `<g transform="translate(${SIZE / 2} ${SIZE / 2}) scale(${scale}) translate(${-x} ${-y})">${inside}</g>`
const sky = (colors, orb) => `
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${colors.map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`).join('')}</linearGradient></defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#sky)"/><circle cx="512" cy="400" r="330" fill="${orb}" opacity="0.16"/><circle cx="512" cy="400" r="240" fill="${orb}"/>`

const busts = (colors) => placed(pair(colors), 7.4, 0, -72)
const whole = (colors) => placed(pair({ ...colors, legs: true }), 7.2, 0, -60)
const images = {
  'icon-dark': [sky(['#12142F', '#43305E', '#C4614B'], '#FFE3B8') + busts({ wood: '#2A1830', outline: '#FFFFFF' }), 'FFFFFFFF'],
  'icon-light': [sky(['#6FB7DE', '#BFE3EE', '#FCE8BE'], '#FFF6D8') + busts({ wood: '#4A3524', outline: '#FFFFFF' }), 'FFFFFFFF'],
  // An adaptive icon shows its middle two thirds
  'android-icon-foreground': [placed(pair({ wood: '#FFE3B8', outline: '#FFFFFF' }), 4.7, 0, -78), '00000000'],
  'android-icon-monochrome': [placed(pair({ wood: '#FFFFFF', mono: '#FFFFFF' }), 4.7, 0, -78), '00000000'],
  'splash-dark': [whole({ wood: '#E8D3B0' }), '00000000'],
  'splash-light': [whole({ wood: '#4A3524' }), '00000000'],
  // Behind an update's restart, on either background
  'splash-icon': [whole({ wood: '#A9855A' }), '00000000']
}

const work = mkdtempSync(join(tmpdir(), 'stickduel-icons-'))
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
