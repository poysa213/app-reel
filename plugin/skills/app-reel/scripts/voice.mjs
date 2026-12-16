// node voice.mjs <reel>                       ElevenLabs when ELEVENLABS_API_KEY is set, else a free draft voice
// node voice.mjs <reel> --draft                the free draft voice (macOS "say" or espeak-ng), to time and preview the reel
// node voice.mjs <reel> --audio me.mp3         your own recording of script.txt, one clear pause between lines
// Options: --voice <id> --model <id> --speed 1.05 --gap 0.22
// Writes audio/voice.wav and timeline.json (when each word starts and ends). Every shot hangs on those words.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SR, arg, fail, ffmpeg, length, parseScript, readAudio, reelDir, spread, writeWav } from './lib.mjs';

const loudAt = (x, i, n = 480) => { let s = 0; for (let k = i; k < Math.min(x.length, i + n); k++) s += x[k] * x[k]; return Math.sqrt(s / n); };
/** [start, end] in seconds of the part that is not silence. */
export function trim(x, from = 0, to = x.length / SR, floor = 0.012) {
  let a = Math.floor(from * SR), b = Math.min(x.length, Math.floor(to * SR));
  while (a < b && loudAt(x, a) < floor) a += 240;
  while (b > a && loudAt(x, b - 480) < floor) b -= 240;
  return a < b ? [a / SR, b / SR] : [from, to];
}
/** Cuts a recording at its silences, one piece per line. With several possible cuts it takes the ones that give each line about the time its words need. */
export function phrases(x, lines, floor = 0.012) {
  const n = Array.isArray(lines) ? lines.length : lines, need = Array.isArray(lines) ? lines.map(length) : Array(n).fill(1);
  const [a, b] = trim(x, 0, x.length / SR, floor), gaps = [];
  for (let t = a, start = null; t < b; t += 0.01) { const quiet = loudAt(x, Math.floor(t * SR)) < floor; if (quiet && start === null) start = t; if (!quiet && start !== null) { if (t - start > 0.12) gaps.push([start, t]); start = null; } }
  if (gaps.length < n - 1) return null;
  const from = [a, ...gaps.map((g) => g[1])], to = [...gaps.map((g) => g[0]), b], m = from.length;
  const speech = to.reduce((s, e, i) => s + e - from[i], 0), pace = speech / need.reduce((s, v) => s + v, 0);
  // best[k][j]: the cheapest way to say the first k lines in the first j pieces
  const best = [...Array(n + 1)].map(() => Array(m + 1).fill([Infinity, 0])); best[0][0] = [0, 0];
  for (let k = 1; k <= n; k++) for (let j = k; j <= m - (n - k); j++) for (let i = k - 1; i < j; i++) {
    if (best[k - 1][i][0] === Infinity) continue;
    const off = Math.log((to[j - 1] - from[i]) / (need[k - 1] * pace)), pause = j < m ? Math.min(0.8, from[j] - to[j - 1]) : 0, cost = best[k - 1][i][0] + off * off - pause;
    if (cost < best[k][j][0]) best[k][j] = [cost, i];
  }
  const out = []; for (let k = n, j = m; k > 0; k--) { const i = best[k][j][1]; out.unshift([from[i], to[j - 1]]); j = i; }
  return out;
}
/** ElevenLabs returns a time per letter; this turns it into a time per word, line by line. */
export function wordsFromLetters({ characters, character_start_times_seconds: s, character_end_times_seconds: e }) {
  const words = []; let w = null;
  characters.forEach((c, i) => { if (/\s/.test(c)) { w = null; return; } if (!w) words.push((w = { w: '', s: s[i], e: e[i] })); w.w += c; w.e = e[i]; });
  return words;
}
/** Lines up the phrases again with the pauses the script asks for. */
export function assemble(lines, { gap = 0.22, speed = 1 } = {}) {
  const total = lines.reduce((n, l) => n + (l.to - l.from) + (l.pause ?? gap) + 0.2, 0), out = new Float32Array(Math.ceil(total * SR)), words = []; let t = 0;
  lines.forEach((l, n) => {
    const a = Math.max(0, Math.floor((l.from - 0.02) * SR)), b = Math.min(l.x.length, Math.ceil((l.to + 0.05) * SR)), at = Math.floor(t * SR), f = 0.008 * SR;
    for (let i = a; i < b; i++) out[at + i - a] += l.x[i] * Math.min(1, (i - a) / f, (b - i) / f);
    for (const w of l.words) words.push({ w: w.w, l: n + 1, s: t + w.s - a / SR, e: t + w.e - a / SR });
    t += (b - a) / SR + (l.pause ?? gap);
  });
  const last = lines.at(-1), dur = t - (last.pause ?? gap), round = (v) => Math.round((v / speed) * 1000) / 1000;
  return { x: out.slice(0, Math.ceil(dur * SR)), words: words.map((w) => ({ w: w.w, l: w.l, s: Math.max(0, round(w.s)), e: round(w.e) })), dur: round(dur) };
}

async function elevenlabs(script, dir) {
  const voice = arg('voice', 'TX3LPaxmHKxFdv7VOQHJ'), model = arg('model', 'eleven_multilingual_v2'), base = process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io', text = script.map((l) => l.text).join('\n');
  console.log(`ElevenLabs: ${text.length} characters, voice ${voice}, ${model}`);
  const r = await fetch(`${base}/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ text, model_id: model }) });
  if (!r.ok) fail(`ElevenLabs answered ${r.status}: ${(await r.text()).slice(0, 400)}`);
  const body = await r.json(), file = path.join(dir, 'audio/take.mp3');
  fs.writeFileSync(file, Buffer.from(body.audio_base64, 'base64'));
  const x = readAudio(file), all = wordsFromLetters(body.alignment), need = script.reduce((n, l) => n + l.words.length, 0); let i = 0;
  if (all.length !== need) fail(`ElevenLabs timed ${all.length} words but the script has ${need}. The recording is saved in audio/take.mp3; run again with --audio audio/take.mp3.`);
  return script.map((l) => { const words = all.slice(i, (i += l.words.length)); return { x, from: words[0].s, to: words.at(-1).e, words, pause: l.pause }; });
}
function draft(script, dir) {
  const mac = process.platform === 'darwin', file = path.join(dir, 'audio/line.wav');
  console.log(`Draft voice (${mac ? 'macOS say' : 'espeak-ng'}). It is for timing and previews; use ElevenLabs or your own voice for the post.`);
  const out = script.map((l) => {
    const r = mac ? spawnSync('say', ['-r', '205', ...(arg('voice') ? ['-v', arg('voice')] : []), '-o', file, '--data-format=LEI16@22050', l.text]) : spawnSync('espeak-ng', ['-s', '175', '-w', file, l.text]);
    if (r.error || r.status !== 0) fail('No draft voice on this machine. Set ELEVENLABS_API_KEY, or pass your own recording with --audio.');
    const x = readAudio(file), [from, to] = trim(x);
    return { x, from, to, words: spread(l.words, from, to), pause: l.pause };
  });
  fs.rmSync(file, { force: true });
  return out;
}
function recording(script, file) {
  if (!fs.existsSync(file)) fail('No such recording: ' + file);
  const x = readAudio(file), cut = phrases(x, script.map((l) => l.words));
  if (!cut) fail(`The recording needs a clear pause after each of the ${script.length} lines in script.txt, and I could not find that many. Join short lines in script.txt, or record it again with longer pauses.`);
  console.log('Cut the recording at its pauses. Check that each line starts where you expect:');
  return script.map((l, i) => { const [from, to] = cut[i]; return { x, from, to, words: spread(l.words, from, to), pause: l.pause }; });
}

if (process.argv[1]?.endsWith('voice.mjs')) {
  const dir = reelDir('script.txt'), script = parseScript(fs.readFileSync(path.join(dir, 'script.txt'), 'utf8')), speed = +arg('speed', 1);
  if (!script.length) fail('script.txt is empty. One phrase per line.');
  fs.mkdirSync(path.join(dir, 'audio'), { recursive: true });
  const own = arg('audio');
  const lines = own ? recording(script, path.resolve(dir, own)) : !arg('draft') && process.env.ELEVENLABS_API_KEY ? await elevenlabs(script, dir) : draft(script, dir);
  const r = assemble(lines, { gap: +arg('gap', 0.22), speed }), raw = path.join(dir, 'audio/raw.wav');
  writeWav(raw, [r.x]);
  ffmpeg(['-v', 'error', '-i', raw, '-af', `${speed !== 1 ? `atempo=${speed},` : ''}loudnorm=I=-15:TP=-1.5,aresample=${SR}`, '-ac', '2', path.join(dir, 'audio/voice.wav')]);
  fs.rmSync(raw);
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({ source: own ? 'recording' : lines === undefined ? '' : !arg('draft') && process.env.ELEVENLABS_API_KEY ? 'elevenlabs' : 'draft', words: r.words, dur: r.dur }));
  let i = 0;
  for (const l of script) { const w = r.words.slice(i, (i += l.words.length)); console.log(w[0].s.toFixed(2).padStart(6), l.text); }
  console.log(`\n${r.dur.toFixed(1)} s, ${r.words.length} words, ${((r.words.length / r.dur) * 60).toFixed(0)} words a minute`);
}
