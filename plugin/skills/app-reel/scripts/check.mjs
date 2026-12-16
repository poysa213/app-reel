// node check.mjs <reel>   measures out/reel.mp4 before you post it, and draws a contact sheet to look at
import fs from 'node:fs';
import path from 'node:path';
import { ffmpeg, fail, reelDir, run } from './lib.mjs';

const dir = reelDir('info.json'), file = path.join(dir, 'out/reel.mp4');
if (!fs.existsSync(file)) fail('No out/reel.mp4 yet. Run render.mjs, then sound.mjs.');
const info = JSON.parse(fs.readFileSync(path.join(dir, 'info.json'))), probe = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]).stdout);
const v = probe.streams.find((s) => s.codec_type === 'video'), a = probe.streams.find((s) => s.codec_type === 'audio'), dur = +probe.format.duration, mb = probe.format.size / 1e6;
const log = ffmpeg(['-i', file, '-vf', 'freezedetect=n=-58dB:d=0.7,blackdetect=d=0.1:pix_th=0.05', '-af', 'ebur128=peak=true', '-f', 'null', '-']).stderr;
const lufs = +log.match(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s+-?[\d.]+ LUFS)/)?.[1], peak = +log.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1], freezes = [...log.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => (+m[1]).toFixed(1)), blacks = [...log.matchAll(/black_start:([\d.]+)/g)].map((m) => (+m[1]).toFixed(1));
const timeline = JSON.parse(fs.readFileSync(path.join(dir, 'timeline.json'))), long = info.shots.slice(0, -1).filter((s) => s.e - s.t > 4), product = info.productAt, tail = product === null ? null : dur - product;
let bad = 0; const say = (ok, text, fix = '') => { if (!ok) bad++; console.log(`${ok ? '✓' : '✗'} ${text}${ok || !fix ? '' : '  → ' + fix}`); };
say(v.width === 1080 && v.height === 1920, `${v.width}x${v.height}`, 'Reels are 1080x1920');
say(dur >= 15 && dur <= 60, `${dur.toFixed(1)} s`, 'aim for 20 to 45 s');
say(mb <= 10, `${mb.toFixed(1)} MB`, 'lower it with sound.mjs --mb 9');
say(a && Math.abs(lufs + 14) <= 1.2, `${lufs} LUFS`, 'should be about -14');
say(peak <= -0.8, `peak ${peak} dB`, 'too close to clipping');
say(!freezes.length, freezes.length ? `picture stands still at ${freezes.join(', ')} s` : 'nothing stands still', 'give that shot a moving camera or character');
say(!blacks.length, blacks.length ? `black frames at ${blacks.join(', ')} s` : 'no black frames');
say(!long.length, long.length ? `slow shots: ${long.map((s) => `${s.id} (${(s.e - s.t).toFixed(1)} s)`).join(', ')}` : `${info.shots.length} shots, ${(dur / info.shots.length).toFixed(1)} s each on average`, 'cut every 1 to 3 s');
if (tail === null) say(false, 'productAt is not set', 'set productAt in reel.js to the second the product first appears');
else say(product / dur >= 0.4, `the product first appears at ${product.toFixed(1)} s, ${tail.toFixed(1)} s before the end`, 'too early: it will feel like an ad');
if (timeline.source === 'draft') say(false, 'this is the draft voice', 'record it with ElevenLabs or your own voice before posting');
const sheet = path.join(dir, 'out/contact-sheet.jpg'), n = 40;
ffmpeg(['-v', 'error', '-i', file, '-vf', `fps=${n / dur},scale=216:-2,tile=10x4:padding=4:color=white`, '-frames:v', '1', '-update', '1', sheet]);
console.log(`\n${bad ? `${bad} thing${bad > 1 ? 's' : ''} to look at.` : 'All good.'} Now look at ${sheet}, and listen to the reel once: nothing here can hear it.`);
