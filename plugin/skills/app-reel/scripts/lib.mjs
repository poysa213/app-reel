// Shared by every command: paths, arguments, ffmpeg, audio in and out.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SR = 48000;

/** --name value, --name=value or a bare --flag */
export function arg(name, fallback) {
  const a = process.argv.slice(2);
  const i = a.findIndex((v) => v === '--' + name || v.startsWith('--' + name + '='));
  if (i < 0) return fallback;
  if (a[i].includes('=')) return a[i].slice(a[i].indexOf('=') + 1);
  return a[i + 1] === undefined || a[i + 1].startsWith('--') ? true : a[i + 1];
}
export function fail(message) { console.error('\n' + message + '\n'); process.exit(1); }

/** The reel folder: the first argument that is not an option. */
export function reelDir(need = 'reel.js') {
  const dir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : '.');
  if (need && !fs.existsSync(path.join(dir, need))) fail(`${dir} has no ${need}. Pass the reel folder first, for example: reels/my-app`);
  return dir;
}
export function run(cmd, args, options = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 30, ...options });
  if (r.error?.code === 'ENOENT') fail(`${cmd} is not installed. Run setup.mjs to see how to get it.`);
  if (r.status !== 0 && !options.loose) fail(`${cmd} failed:\n${String(r.stderr).slice(-1500)}`);
  return r;
}
export const ffmpeg = (args, o) => run('ffmpeg', ['-hide_banner', '-y', ...args], o);
export const seconds = (file) => +run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).stdout;

/** Any audio file -> mono samples at 48 kHz */
export function readAudio(file) {
  const { stdout } = ffmpeg(['-v', 'error', '-i', file, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { encoding: 'buffer' });
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + (stdout.length & ~3)));
}
/** When the pictures change. A sound track made for other cuts does not fit a rendered picture. */
export const cuts = (info) => JSON.stringify([info.dur, info.shots.map((s) => [s.id, +s.t.toFixed(3)])]);
/** Float channels -> 16-bit wav */
export function writeWav(file, channels) {
  const n = channels[0].length, c = channels.length, b = Buffer.alloc(44 + n * c * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * c * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(c, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * c * 2, 28); b.writeUInt16LE(c * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * c * 2, 40);
  for (let i = 0, p = 44; i < n; i++) for (let k = 0; k < c; k++, p += 2) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, channels[k][i])) * 32767), p);
  fs.writeFileSync(file, b);
}

/** script.txt -> [{ text, words, pause }]. One phrase per line. "[0.6]" at the end of a line is the silence after it; "#" starts a comment. */
export function parseScript(text) {
  return text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
    const m = l.match(/^(.*?)\s*\[(\d*\.?\d+)\]$/), t = (m ? m[1] : l).trim();
    return { text: t, words: t.split(/\s+/), pause: m ? +m[2] : null };
  });
}
const weigh = (w) => 1.6 + (w.match(/[aeiouyáéíóúàèùâêîôûäöü]+/gi) || ['']).length * 1.7 + w.replace(/[^\p{L}\p{N}]/gu, '').length * 0.45;
/** How long a line takes to say, in no particular unit. */
export const length = (words) => words.reduce((n, w) => n + weigh(w), 0);
/** Splits a spoken phrase into word times by how long each word takes to say. */
export function spread(words, start, end) {
  const weight = words.map(weigh), total = weight.reduce((a, b) => a + b, 0);
  let t = start;
  return words.map((w, i) => { const s = t; t += ((end - start) * weight[i]) / total; return { w, s, e: t }; });
}
