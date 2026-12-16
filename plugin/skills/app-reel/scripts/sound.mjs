// node sound.mjs <reel> [--draft] [--mb 9.6]
// Makes every sound effect and the music bed from scratch (no samples, so nothing to license), mixes them under the voice,
// and writes out/reel.mp4: 1080x1920, -14 LUFS, small enough for Instagram.
import fs from 'node:fs';
import path from 'node:path';
import { SR, arg, cuts, fail, ffmpeg, readAudio, reelDir, seconds, writeWav } from './lib.mjs';

// ---- a small synthesizer
let seed = 5;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const buf = (d, f) => Float64Array.from({ length: Math.round(d * SR) }, (_, i) => f(i / SR, i));
const noise = (d) => buf(d, () => rnd() * 2 - 1);
function biquad(x, type, f, q = 0.707) {
  const w = (2 * Math.PI * Math.min(f, SR * 0.45)) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const [b0, b1, b2] = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : type === 'hp' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [al, 0, -al];
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x.map((v) => { const y = (b0 * v + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = y; return y; });
}
const lp = (x, f) => biquad(x, 'lp', f), hp = (x, f) => biquad(x, 'hp', f), band = (x, lo, hi) => lp(hp(x, lo), hi);
const fade = (x, a = 0.005, b = 0.04) => x.map((v, i) => v * Math.min(1, i / (a * SR), (x.length - i) / (b * SR)));
const mix = (...parts) => { const o = new Float64Array(Math.max(...parts.map((p) => p.length))); for (const p of parts) for (let i = 0; i < p.length; i++) o[i] += p[i]; return o; };
const gain = (x, g) => x.map((v) => v * g);
const thump = (f = 58, d = 0.5, k = 9) => { let p = 0; return buf(d, (t) => { p += (2 * Math.PI * (f + 110 * Math.exp(-t * 34))) / SR; return Math.sin(p) * Math.exp(-t * k); }); };
const bell = (f, d = 1.4, k = 3.4) => buf(d, (t) => (Math.sin(2 * Math.PI * f * t) + 0.42 * Math.sin(2 * Math.PI * f * 2.01 * t) * Math.exp(-t * 3) + 0.18 * Math.sin(2 * Math.PI * f * 3.98 * t) * Math.exp(-t * 7)) * Math.exp(-t * k));
const metal = (fs = [420, 1130, 1870, 2740], d = 0.35, k = 16) => buf(d, (t) => fs.reduce((s, f, i) => s + (Math.sin(2 * Math.PI * f * t + i) * Math.exp(-t * (k + i * 7))) / (i + 1), 0));
const pop = (f = 520, d = 0.14) => { let p = 0; return buf(d, (t) => { p += (2 * Math.PI * f * (1 + 0.9 * Math.exp(-t * 40))) / SR; return Math.sin(p) * Math.exp(-t * 26); }); };
const tick = (d = 0.03) => fade(hp(noise(d), 1800).map((v, i) => v * Math.exp((-i / SR) * 190)), 0.0005, 0.005);
function whoosh(d = 0.3, lo = 250, hi = 2800, peak = 0.6) {
  const x = noise(d), env = x.map((_, i) => { const u = i / x.length; return u < peak ? (u / peak) ** 2 : ((1 - u) / (1 - peak)) ** 1.6; }), out = new Float64Array(x.length);
  for (let b = 0; b < 5; b++) { const y = band(x, lo * (hi / lo) ** (b / 5), lo * (hi / lo) ** ((b + 1.4) / 5)); for (let i = 0; i < y.length; i++) out[i] += y[i] * Math.exp(-((env[i] * 4.6 - b) ** 2) / 1.3) * env[i] * 1.5; }
  return fade(out, 0.01, 0.05);
}
const glide = (a, b, d, shape = (t) => 1) => { let p = 0; return fade(buf(d, (t) => { p += (2 * Math.PI * a * (b / a) ** (t / d)) / SR; return (Math.sin(p) + 0.25 * Math.sin(2 * p)) * shape(t / d); }), 0.01, 0.06); };

/** Every sound a reel can ask for: cues: [{ t: at('word'), s: 'hit', g: 1, pan: 0 }] */
export const SOUNDS = {
  hit: () => mix(gain(thump(), 0.62), gain(fade(lp(noise(0.22), 700).map((v, i) => v * Math.exp((-i / SR) * 20)), 0.001, 0.03), 0.9)),
  boom: () => mix(gain(thump(40, 1.1, 4), 0.95), gain(fade(lp(noise(0.8), 260).map((v, i) => v * Math.exp((-i / SR) * 6)), 0.002, 0.2), 1.6)),
  whoosh: () => gain(whoosh(), 0.3), swish: () => gain(whoosh(0.2, 600, 4200, 0.5), 0.24),
  pop: () => gain(pop(), 0.3), blip: () => gain(pop(880, 0.1), 0.2), tick: () => gain(tick(), 0.55),
  ding: () => gain(bell(1175, 1, 5), 0.14), bell: () => gain(bell(660, 1.8, 2.6), 0.15), low: () => gain(bell(196, 2, 2.2), 0.2),
  clank: () => gain(metal(), 0.2), lock: () => mix(gain(metal([900, 1500, 2300], 0.18, 26), 0.22), gain(tick(), 0.5)),
  coin: () => { const a = bell(1568, 0.5, 9), b = bell(2093, 0.8, 6), o = new Float64Array(a.length + b.length); o.set(a); for (let i = 0; i < b.length; i++) o[i + Math.round(0.07 * SR)] += b[i]; return gain(o, 0.1); },
  sparkle: () => { const o = new Float64Array(Math.round(1.6 * SR)); for (let i = 0; i < 11; i++) { const b = bell(2093 * 2 ** ([0, 4, 7, 11, 12, 16][i % 6] / 12), 0.9, 6), a = Math.round(i * 0.055 * SR); for (let k = 0; k < b.length && a + k < o.length; k++) o[a + k] += b[k]; } return gain(o, 0.045); },
  riser: () => gain(mix(glide(180, 900, 1.1, (u) => u * u), gain(hp(noise(1.1), 2500).map((v, i, x) => v * (i / x.length) ** 3), 0.5)), 0.12),
  fail: () => { const o = new Float64Array(Math.round(1.3 * SR)); [[311, 0], [294, 0.22], [277, 0.44], [262, 0.66]].forEach(([f, t], i) => { const n = glide(f, f * (i === 3 ? 0.9 : 0.99), i === 3 ? 0.6 : 0.2), a = Math.round(t * SR); for (let k = 0; k < n.length && a + k < o.length; k++) o[a + k] += n[k]; }); return gain(lp(o, 1400), 0.22); },
  shutter: () => mix(gain(tick(0.04), 0.9), gain(fade(band(noise(0.3), 2000, 9000).map((v, i) => v * Math.exp((-i / SR) * 12)), 0.002, 0.05), 0.2)),
  paper: () => gain(fade(band(noise(0.26), 1400, 6500).map((v, i) => v * (0.5 + 0.5 * Math.sin(i / 900)) * Math.exp((-i / SR) * 8)), 0.01, 0.06), 0.35),
  crash: () => { const o = new Float64Array(SR); for (let i = 0; i < 26; i++) { const m = metal([500 + rnd() * 900, 1400 + rnd() * 1800, 3300], 0.2, 22), a = Math.round(rnd() ** 1.6 * 0.6 * SR); for (let k = 0; k < m.length && a + k < o.length; k++) o[a + k] += m[k] * (0.3 + rnd() * 0.5); } return mix(gain(o, 0.16), SOUNDS.hit()); },
  steps: () => { const o = new Float64Array(Math.round(0.9 * SR)); for (let i = 0; i < 5; i++) { const s = thump(150, 0.08, 46), a = Math.round(i * 0.17 * SR); for (let k = 0; k < s.length && a + k < o.length; k++) o[a + k] += s[k]; } return gain(o, 0.28); },
  buzz: () => gain(fade(buf(0.35, (t) => Math.sign(Math.sin(2 * Math.PI * 118 * t)) * 0.5), 0.005, 0.03), 0.16), robot: () => gain(mix(pop(740, 0.1), (() => { const o = new Float64Array(Math.round(0.34 * SR)); [988, 660, 1175].forEach((f, i) => { const p = buf(0.07, (t) => Math.sign(Math.sin(2 * Math.PI * f * t)) * 0.3), a = Math.round((0.02 + i * 0.1) * SR); for (let k = 0; k < p.length; k++) o[a + k] += p[k]; }); return lp(o, 3200); })()), 0.2),
};
/** Music beds, quiet and simple on purpose. */
const BEDS = {
  bounce: { bpm: 104, kick: 0.35, hat: 0.12, bass: [98, 98, 130.8, 110], pluck: [392, 494, 587, 494, 440, 523, 659, 523], tone: 900 },
  tension: { bpm: 84, kick: 0.5, hat: 0.1, bass: [55, 55, 58.3, 51.9], pluck: [220, 0, 0, 233, 0, 0, 208, 0], tone: 520 },
  club: { bpm: 122, kick: 0.9, hat: 0.2, bass: [55, 55, 65.4, 49], pluck: [], tone: 330 },
  wonder: { bpm: 92, kick: 0, hat: 0, bass: [65.4, 49, 55, 43.7], pluck: [523, 784, 659, 988, 880, 659, 784, 587], tone: 1600 },
};
function bed(name, d) {
  const b = BEDS[name]; if (!b) fail(`Unknown music "${name}". Use ${Object.keys(BEDS).join(', ')}.`);
  const o = new Float64Array(Math.round(d * SR)), beat = 60 / b.bpm, put = (s, t, g) => { const a = Math.round(t * SR); for (let k = 0; k < s.length && a + k < o.length; k++) o[a + k] += s[k] * g; };
  for (let i = 0; i * beat < d; i++) {
    const root = b.bass[Math.floor(i / 4) % b.bass.length];
    if (b.kick) put(thump(52, 0.3, 13), i * beat, b.kick);
    if (b.hat) put(tick(0.04), (i + 0.5) * beat, b.hat);
    put(fade(buf(beat * 0.8, (t) => (Math.sin(2 * Math.PI * root * t) + 0.3 * Math.sin(4 * Math.PI * root * t)) * Math.exp(-t * 3.5)), 0.01, 0.06), (i + (b.kick ? 0.5 : 0)) * beat, 0.4);
    for (const h of [0, 0.5]) { const f = b.pluck.length && b.pluck[(i * 2 + h * 2) % b.pluck.length]; if (f) put(bell(f, 0.7, 7), (i + h) * beat, 0.13); }
  }
  return lp(o, b.tone * 2);
}
function reverb(x, delays) { // four combs and two all-passes
  const o = new Float64Array(x.length);
  for (const d of delays.slice(0, 4)) { const n = Math.round(d * SR), b = new Float64Array(n); let p = 0, low = 0; for (let i = 0; i < x.length; i++) { const y = b[p]; low = y * 0.65 + low * 0.35; b[p] = x[i] + low * 0.74; o[i] += y * 0.25; p = (p + 1) % n; } }
  for (const d of delays.slice(4)) { const n = Math.round(d * SR), b = new Float64Array(n); let p = 0; for (let i = 0; i < o.length; i++) { const y = b[p]; const v = o[i] + y * 0.5; b[p] = v; o[i] = y - v * 0.5; p = (p + 1) % n; } }
  return o;
}
export function mixdown(info, voice) {
  const n = Math.round(info.dur * SR), L = new Float64Array(n), R = new Float64Array(n), wet = new Float64Array(n);
  const put = (s, t, g = 1, pan = 0, w = 0.16) => { const a = Math.round(t * SR), l = Math.cos(((pan + 1) * Math.PI) / 4) * 1.414, r = Math.sin(((pan + 1) * Math.PI) / 4) * 1.414; for (let i = Math.max(0, -a); i < s.length && a + i < n; i++) { L[a + i] += s[i] * g * l; R[a + i] += s[i] * g * r; wet[a + i] += s[i] * g * w; } };
  for (const c of info.cues) { if (!SOUNDS[c.s]) fail(`Unknown sound "${c.s}". Use ${Object.keys(SOUNDS).join(', ')}.`); put(SOUNDS[c.s](), c.t, c.g ?? 1, c.pan ?? 0); }
  put(lp(noise(info.dur), 380), 0, 0.02, 0, 0); // room tone, so silences are not dead
  for (const m of info.music) { const from = m.from ?? 0, to = m.to ?? info.dur, x = bed(m.style || 'bounce', to - from); put(fade(x, m.fadeIn ?? 0.4, m.fadeOut ?? 0.5), from, 0.2 * (m.g ?? 1), 0, 0.06); }
  const rl = reverb(wet, [0.0297, 0.0371, 0.0411, 0.0437, 0.005, 0.0017]), rr = reverb(wet, [0.0309, 0.0353, 0.0429, 0.0451, 0.0047, 0.0019]), left = new Float64Array(n), right = new Float64Array(n);
  let env = 0;
  for (let i = 0; i < n; i++) { const v = voice[i] || 0; env = Math.max(Math.abs(v), env * 0.99985); const duck = 1 - 0.45 * Math.min(1, env / 0.16); left[i] = Math.tanh(v + 0.85 * duck * (L[i] + rl[i])); right[i] = Math.tanh(v + 0.85 * duck * (R[i] + rr[i])); }
  return [left, right];
}

if (process.argv[1]?.endsWith('sound.mjs')) {
  const dir = reelDir('info.json'), p = (f) => path.join(dir, f), draft = !!arg('draft'), picture = p(draft ? 'out/draft.mp4' : 'out/picture.mp4');
  if (!fs.existsSync(picture)) fail(`No ${path.basename(picture)} yet. Run render.mjs${draft ? ' --draft' : ''} first.`);
  const info = JSON.parse(fs.readFileSync(p('info.json'))), wav = p('audio/mix.wav');
  const made = picture.replace('.mp4', '.json');
  if (fs.existsSync(made) && fs.readFileSync(made, 'utf8') !== cuts(info)) fail('The shots changed after this picture was rendered. Run render.mjs again, then sound.mjs.');
  writeWav(wav, mixdown(info, readAudio(p('audio/voice.wav'))));
  const comp = 'acompressor=threshold=-22dB:ratio=2:attack=12:release=220:makeup=2', m = JSON.parse(ffmpeg(['-i', wav, '-af', `${comp},loudnorm=I=-14:TP=-2:LRA=9:print_format=json`, '-f', 'null', '-']).stderr.match(/\{[\s\S]*?\}/g).at(-1));
  const master = `${comp},loudnorm=I=-14:TP=-2:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset},alimiter=limit=0.8:level=false,aresample=${SR}`;
  if (draft) { const out = p('out/draft-sound.mp4'); ffmpeg(['-v', 'error', '-i', picture, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', master, '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]); console.log(out); process.exit(0); }
  const out = p('out/reel.mp4'), kbps = Math.min(8000, Math.floor((+arg('mb', 9.6) * 8000 * 0.985) / seconds(picture) - 130)), log = p('out/pass');
  const video = ['-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-maxrate', `${kbps * 2}k`, '-bufsize', `${kbps * 4}k`, '-pix_fmt', 'yuv420p', '-passlogfile', log, '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
  ffmpeg(['-v', 'error', '-i', picture, '-an', ...video, '-pass', '1', '-f', 'null', '-']);
  ffmpeg(['-v', 'error', '-i', picture, '-i', wav, '-map', '0:v', '-map', '1:a', ...video, '-pass', '2', '-af', master, '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]);
  for (const f of fs.readdirSync(p('out'))) if (f.startsWith('pass')) fs.rmSync(p('out/' + f));
  console.log(`${out}  ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
}
