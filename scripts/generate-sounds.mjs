// Makes the games' own sounds (each one's sounds folder), so there's no license to trace: `node scripts/generate-sounds.mjs`.
// win.wav and loss.wav, in src/games/shared/sounds, are the fleet's soft set.
import { mkdirSync, writeFileSync } from 'node:fs'

const RATE = 44100

let seed = 1
const noise = () => {
  seed = (seed * 16807) % 2147483647
  return (seed / 2147483647) * 2 - 1
}
const samples = (seconds, at) => Float64Array.from({ length: Math.round(seconds * RATE) }, (_, i) => at(i / RATE, i))
const mix = (...parts) => samples(Math.max(...parts.map((p) => p.length)) / RATE, (_, i) => parts.reduce((sum, p) => sum + (p[i] ?? 0), 0))
const lowpass = (x, hz) => {
  const k = 1 - Math.exp((-2 * Math.PI * hz) / RATE)
  let y = 0
  return x.map((v) => (y += k * (v - y)))
}
const highpass = (x, hz) => {
  const low = lowpass(x, hz)
  return x.map((v, i) => v - low[i])
}
const hiss = (seconds, tau, low, high) => highpass(lowpass(samples(seconds, (t) => noise() * Math.exp(-t / tau)), high), low)
// A pitch falling from one frequency to another
const thud = (seconds, from, to, tau) => {
  let phase = 0
  return samples(seconds, (t) => {
    phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t / 0.03))) / RATE
    return Math.sin(phase) * Math.exp(-t / tau)
  })
}
const later = (x, seconds) => samples(x.length / RATE + seconds, (_, i) => x[i - Math.round(seconds * RATE)] ?? 0)
const louder = (x, by) => x.map((v) => v * by)

let out
function into(game) {
  out = new URL(`../src/games/${game}/sounds/`, import.meta.url)
  mkdirSync(out, { recursive: true })
}
function save(name, sound, peak) {
  const fade = 0.004 * RATE
  const top = Math.max(...sound.map(Math.abs))
  const data = Buffer.alloc(44 + sound.length * 2)
  data.write('RIFF', 0)
  data.writeUInt32LE(36 + sound.length * 2, 4)
  data.write('WAVEfmt ', 8)
  data.writeUInt32LE(16, 16)
  data.writeUInt16LE(1, 20)
  data.writeUInt16LE(1, 22)
  data.writeUInt32LE(RATE, 24)
  data.writeUInt32LE(RATE * 2, 28)
  data.writeUInt16LE(2, 32)
  data.writeUInt16LE(16, 34)
  data.write('data', 36)
  data.writeUInt32LE(sound.length * 2, 40)
  sound.forEach((v, i) => data.writeInt16LE(Math.round((v / top) * peak * Math.min(1, i / 40, (sound.length - i) / fade) * 32767), 44 + i * 2))
  writeFileSync(new URL(`${name}.wav`, out), data)
}

into('archery')
// Wood creaking as it bends: a run of small ticks, closer together as the string tightens
const creak = Array.from({ length: 13 }, (_, i) => later(louder(mix(thud(0.03, 420 + i * 22, 260 + i * 16, 0.006), hiss(0.02, 0.004, 500, 2600)), 0.4 + i * 0.05), 0.42 * (1 - (1 - i / 13) ** 1.5)))
save('draw', mix(...creak), 0.16)
// The string's twang and the arrow's rush away
const twang = samples(0.3, (t) => (Math.sin(2 * Math.PI * 196 * t + 2.2 * Math.sin(2 * Math.PI * 98 * t)) + 0.4 * Math.sin(2 * Math.PI * 392 * t)) * Math.exp(-t / 0.055))
save('loose', mix(twang, louder(hiss(0.34, 0.08, 900, 4200), 0.9)), 0.4)
save('ground', mix(thud(0.2, 210, 92, 0.05), louder(hiss(0.14, 0.025, 200, 1700), 0.8)), 0.4)
save('stone', mix(louder(thud(0.18, 1500, 1180, 0.03), 0.6), louder(thud(0.18, 2300, 1960, 0.02), 0.3), hiss(0.09, 0.014, 900, 5200)), 0.32)
save('hit', mix(thud(0.2, 330, 120, 0.045), louder(hiss(0.1, 0.018, 350, 2600), 1.2)), 0.5)
const fall = mix(later(thud(0.4, 130, 58, 0.11), 0.42), later(louder(hiss(0.24, 0.06, 90, 700), 1.3), 0.42), later(louder(thud(0.3, 110, 52, 0.07), 0.5), 0.62))
save('fall', fall, 0.5)

into('joust')
// One stride: four hooves, the last the heaviest
const hoof = (at, by) => later(louder(mix(thud(0.12, 170, 70, 0.028), louder(hiss(0.07, 0.014, 120, 1100), 0.7)), by), at)
save('hooves', mix(hoof(0, 0.6), hoof(0.07, 0.75), hoof(0.15, 0.7), hoof(0.23, 1)), 0.3)
// Two notes on a horn
const blow = (seconds, hz) => lowpass(samples(seconds, (t) => [1, 2, 3, 4, 5].reduce((sum, n) => sum + Math.sin(2 * Math.PI * hz * n * t) / n, 0) * Math.min(1, t / 0.03) * Math.min(1, (seconds - t) / 0.08)), 1500)
save('horn', mix(blow(0.2, 294), later(blow(0.5, 440), 0.2)), 0.22)
save('lance', mix(louder(hiss(0.24, 0.07, 500, 2600), 1), later(louder(thud(0.08, 420, 260, 0.02), 0.5), 0.2)), 0.26)
save('shield', mix(thud(0.09, 300, 180, 0.02), louder(hiss(0.05, 0.01, 600, 3000), 0.6)), 0.2)
// Wood giving way: a crack, then splinters
const splinters = Array.from({ length: 9 }, (_, i) => later(louder(hiss(0.03, 0.005, 900, 5200), 0.7 - i * 0.06), 0.03 + i * 0.026 + (i % 3) * 0.009))
save('crash', mix(thud(0.26, 260, 80, 0.06), louder(hiss(0.14, 0.03, 300, 4200), 1.4), ...splinters), 0.55)
// A shield ringing, its overtones off the note as metal's are
const ring = samples(0.6, (t) => [1, 2.76, 5.4].reduce((sum, n, i) => sum + (Math.sin(2 * Math.PI * 520 * n * t) * Math.exp((-t * (1 + i)) / 0.16)) / (i + 1), 0))
save('clang', mix(ring, louder(hiss(0.08, 0.012, 800, 6000), 0.9)), 0.36)
save('fall', fall, 0.5)
