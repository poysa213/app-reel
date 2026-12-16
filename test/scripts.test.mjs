import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { SR, parseScript, readAudio, spread, writeWav } from '../plugin/skills/app-reel/scripts/lib.mjs';
import { trackedLink } from '../plugin/skills/app-reel/scripts/link.mjs';
import { linkKind, readPage } from '../plugin/skills/app-reel/scripts/read-app.mjs';
import { SOUNDS, mixdown } from '../plugin/skills/app-reel/scripts/sound.mjs';
import { assemble, phrases, wordsFromLetters } from '../plugin/skills/app-reel/scripts/voice.mjs';

const root = path.resolve(import.meta.dirname, '..'), skill = path.join(root, 'plugin/skills/app-reel');
const beep = (seconds) => Float32Array.from({ length: seconds * SR }, (_, i) => 0.4 * Math.sin(i / 30));
const join = (...parts) => { const o = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; };

test('a script is one phrase per line, with pauses and comments', () => {
  const s = parseScript('# note\nYou open a shop. [0.5]\n\nNobody came.\n');
  assert.deepEqual(s.map((l) => [l.text, l.words.length, l.pause ?? null]), [['You open a shop.', 4, 0.5], ['Nobody came.', 2, null]]);
});
test('words are spread inside their phrase, in order', () => {
  const w = spread(['You', 'open', 'a', 'shop.'], 1, 2);
  assert.equal(w[0].s, 1); assert.ok(Math.abs(w.at(-1).e - 2) < 0.001);
  w.forEach((x, i) => { assert.ok(x.e > x.s); if (i) assert.ok(x.s >= w[i - 1].e - 1e-9); });
});
test('letter times become word times', () => {
  const text = 'Hi you.\nGo', at = [...text].map((_, i) => i / 10);
  assert.deepEqual(wordsFromLetters({ characters: [...text], character_start_times_seconds: at, character_end_times_seconds: at.map((v) => v + 0.1) }).map((w) => [w.w, w.s]), [['Hi', 0], ['you.', 0.3], ['Go', 0.8]]);
});
test('a recording is cut at its longest silences', () => {
  const x = join(new Float32Array(SR / 2), beep(1), new Float32Array(SR * 0.2), beep(1), new Float32Array(SR), beep(1));
  const p = phrases(x, 2);
  assert.ok(Math.abs(p[0][0] - 0.5) < 0.05 && Math.abs(p[0][1] - 2.7) < 0.05 && Math.abs(p[1][0] - 3.7) < 0.05, JSON.stringify(p));
  assert.equal(phrases(beep(2), 3), null);
});
test('a pause inside a line does not split that line', () => {
  // line 1 has a long breath in the middle, longer than the pause after it
  const x = join(beep(1), new Float32Array(SR * 0.4), beep(1), new Float32Array(SR * 0.3), beep(0.5));
  const p = phrases(x, [['Now', 'when', 'somebody', 'asks', 'the', 'robot', 'answers.'], ['With', 'you.']]);
  assert.ok(Math.abs(p[0][1] - 2.4) < 0.05 && Math.abs(p[1][0] - 2.7) < 0.05, JSON.stringify(p));
});
test('the script decides the pauses', () => {
  const x = beep(1), line = (pause) => ({ x, from: 0.1, to: 0.9, words: [{ w: 'a', s: 0.1, e: 0.9 }], pause });
  const r = assemble([line(1), line()], { gap: 0.2 });
  assert.ok(r.words[1].s - r.words[0].e > 0.95 && r.words[1].s - r.words[0].e < 1.15);
  assert.ok(Math.abs(assemble([line(1), line()], { speed: 2 }).dur - r.dur / 2) < 0.01);
});
test('links are recognised and tagged per reel', () => {
  assert.equal(linkKind('example.com').kind, 'website');
  assert.deepEqual([linkKind('https://apps.apple.com/de/app/x/id123').id, linkKind('https://apps.apple.com/de/app/x/id123').country], ['123', 'de']);
  assert.equal(linkKind('https://play.google.com/store/apps/details?id=a.b').id, 'a.b');
  assert.equal(trackedLink('https://example.com/?a=1', 'My Reel 1'), 'https://example.com/?a=1&utm_source=instagram&utm_medium=bio&utm_campaign=my-reel-1');
  assert.match(trackedLink('https://apps.apple.com/us/app/x/id1', 'r'), /ct=r&mt=8$/);
  assert.equal(new URL(trackedLink('https://play.google.com/store/apps/details?id=a.b', 'r')).searchParams.get('referrer'), 'utm_source=instagram&utm_medium=bio&utm_campaign=r');
});
test('a page is read for what it says', () => {
  const p = readPage('<title>A &amp; B</title><meta name="description" content="Does it."><body><h1>Split <b>bills</b></h1><script>$99</script><p>$5/month</p><a href="/pricing">x</a><a href="https://apps.apple.com/us/app/x/id9">y</a></body>', 'https://a.com/');
  assert.deepEqual([p.title, p.description, p.h1, p.prices, p.pages, p.appStore], ['A & B', 'Does it.', ['Split bills'], ['$5/month'], ['https://a.com/pricing'], 'https://apps.apple.com/us/app/x/id9']);
});
test('every sound is audible, finite and not clipped', () => {
  for (const [name, make] of Object.entries(SOUNDS)) { const x = make(), peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0); assert.ok(peak > 0.05 && peak <= 1.6, `${name} peaks at ${peak}`); }
  const [l, r] = mixdown({ dur: 2, cues: [{ t: 0.5, s: 'hit' }], music: [{ style: 'bounce' }] }, beep(1));
  assert.equal(l.length, 2 * SR); assert.ok([...l, ...r].every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
});
test('ElevenLabs: sends the script, uses the returned times, keeps the key out of the files', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-reel-')), text = 'You open it.\nGo now.'; let got;
  fs.writeFileSync(path.join(dir, 'script.txt'), 'You open it. [0.5]\nGo now.\n');
  writeWav(path.join(dir, 'voice-in.wav'), [beep(3)]);
  const server = http.createServer((q, a) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { got = { url: q.url, key: q.headers['xi-api-key'], body: JSON.parse(b) }; const t = [...text].map((_, i) => i * 0.12); a.end(JSON.stringify({ audio_base64: fs.readFileSync(path.join(dir, 'voice-in.wav')).toString('base64'), alignment: { characters: [...text], character_start_times_seconds: t, character_end_times_seconds: t.map((v) => v + 0.12) } })); }); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const child = spawn('node', [path.join(skill, 'scripts/voice.mjs'), dir], { env: { ...process.env, ELEVENLABS_API_KEY: 'test-key', ELEVENLABS_BASE_URL: `http://127.0.0.1:${server.address().port}` } });
  let out = ''; child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (out += d));
  const code = await new Promise((r) => child.on('close', r)); server.close();
  assert.equal(code, 0, out); assert.equal(got.body.text, text); assert.equal(got.key, 'test-key');
  const line = fs.readFileSync(path.join(dir, 'timeline.json'), 'utf8'), t = JSON.parse(line);
  assert.equal(t.source, 'elevenlabs'); assert.equal(t.words.length, 5); assert.ok(t.words[3].s - t.words[2].e > 0.45); assert.ok(!line.includes('test-key') && !out.includes('test-key'));
  assert.ok(Math.abs(readAudio(path.join(dir, 'audio/voice.wav')).length / SR - t.dur) < 0.1);
  fs.rmSync(dir, { recursive: true });
});
test('the guide names only commands, sounds and props that exist', () => {
  const md = ['SKILL.md', 'references/formats.md', 'references/engine.md'].map((f) => fs.readFileSync(path.join(skill, f), 'utf8')).join('\n');
  for (const [, f] of md.matchAll(/\$S\/([\w-]+\.mjs)/g)) assert.ok(fs.existsSync(path.join(skill, 'scripts', f)), f);
  for (const s of md.match(/^`(hit [\w ]+)`/m)[1].split(' ')) assert.ok(SOUNDS[s], s);
  const props = fs.readFileSync(path.join(skill, 'engine/props.js'), 'utf8');
  for (const p of 'room shop sign counter bubble neon paper phone laptop desk shelf crate button plant lamp tree ring mark confetti walkTo drop picture'.split(' ')) assert.ok(new RegExp(`export (function|const) ${p}\\b`).test(props), p);
});
