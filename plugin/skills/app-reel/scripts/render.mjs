// node render.mjs <reel> --stills            one picture per shot -> frames/sheet.jpg (look at this before every render)
// node render.mjs <reel> --at 3.2,7.5        exact moments, full size -> frames/
// node render.mjs <reel> --draft             fast preview video -> out/draft.mp4
// node render.mjs <reel>                     the finished picture -> out/picture.mp4, then sound.mjs adds the sound
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SKILL, arg, cuts, fail, ffmpeg, reelDir } from './lib.mjs';

const dir = reelDir(), draft = !!arg('draft'), stills = arg('stills'), moments = arg('at');
if (!fs.existsSync(path.join(dir, 'timeline.json'))) fail('No timeline.json yet. Run voice.mjs first: the words set the timing.');
if (!fs.existsSync(path.join(SKILL, 'node_modules/playwright'))) fail('Not set up yet. Run setup.mjs first.');
const { chromium } = await import('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const quality = +arg('quality', stills || moments ? 10 : draft ? 5 : 22);

async function open() {
  const browser = await chromium.launch({ args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } }), errors = [];
  page.on('pageerror', (e) => errors.push(`${e.message}\n${(e.stack || '').split('\n').filter((l) => l.includes('reel.js')).slice(0, 3).join('\n')}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 600)); });
  // the page is served from disk, and can reach nothing else
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url()); if (u.protocol === 'data:' || u.protocol === 'blob:') return r.continue();
    if (u.host !== 'reel.local') return r.abort();
    const p = decodeURIComponent(u.pathname), root = p.startsWith('/reel/') ? dir : SKILL, file = path.resolve(root, '.' + (root === dir ? p.slice(5) : p));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  await page.goto(`http://reel.local/engine/index.html?n=${quality}`);
  const ready = page.waitForFunction('window.ready===true', null, { timeout: 120000 }).then(() => true, () => false);
  while (!(await Promise.race([ready, new Promise((r) => setTimeout(r, 200, null))]))) if (errors.length) break;
  if (errors.length) { await browser.close(); fail('reel.js has a problem:\n' + errors.slice(0, 3).join('\n')); }
  const frame = async (t) => { await page.evaluate((v) => window.setT(v), t); if (errors.length) { await browser.close(); fail(`Drawing ${t.toFixed(2)} s failed:\n` + errors[0]); } return page.screenshot({ type: 'jpeg', quality: 95 }); };
  return { browser, frame, info: await page.evaluate(() => window.reelInfo()) };
}

const { browser, frame, info } = await open();
fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info, null, 1));

if (stills || moments) {
  const out = path.join(dir, 'frames'); fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) if (/^(s_\d+|at_.*)\.jpg$/.test(f)) fs.rmSync(path.join(out, f));
  if (moments) { for (const t of String(moments).split(',').map(Number)) { const f = path.join(out, `at_${t.toFixed(2)}.jpg`); fs.writeFileSync(f, await frame(t)); console.log(f); } }
  else {
    const u = stills === true ? [0.6] : String(stills).split(',').map(Number), list = info.shots.flatMap((s) => u.map((k) => [s.id, s.t + (s.e - s.t) * k]));
    for (const [i, [, t]] of list.entries()) fs.writeFileSync(path.join(out, `s_${String(i).padStart(3, '0')}.jpg`), await frame(t));
    const cols = Math.min(8, list.length), rows = Math.ceil(list.length / cols);
    ffmpeg(['-v', 'error', '-i', path.join(out, 's_%03d.jpg'), '-vf', `scale=${+arg('width', 270)}:-2,tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', '-update', '1', path.join(out, 'sheet.jpg')]);
    console.log(list.map(([id, t], i) => `${i + 1}. ${id} ${t.toFixed(2)}s`).join('   ')); console.log(path.join(out, 'sheet.jpg'));
  }
  await browser.close(); process.exit(0);
}

const out = path.join(dir, 'out', draft ? 'draft.mp4' : 'picture.mp4'), step = draft ? 2 : 1, total = Math.round(info.fps * info.dur);
fs.mkdirSync(path.dirname(out), { recursive: true });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(info.fps / step), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', draft ? '24' : '14', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', `${draft ? 'scale=540:-2:' : 'scale='}out_color_matrix=bt709:out_range=tv`, out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = 0, done = 0; f < total; f += step, done++) {
  if (!ff.stdin.write(await frame(f / info.fps))) await new Promise((r) => ff.stdin.once('drain', r));
  if (done === 10) console.log(`${Math.ceil(total / step)} frames, about ${Math.max(1, Math.round((((Date.now() - t0) / 11) * total) / step / 60000))} min`);
  if (done && done % 150 === 0) console.log(`${Math.round((f / total) * 100)}%`);
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await browser.close();
fs.writeFileSync(out.replace('.mp4', '.json'), cuts(info));
console.log(`${out}  (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
