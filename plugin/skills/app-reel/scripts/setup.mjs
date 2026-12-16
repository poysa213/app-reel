// node setup.mjs   checks the machine and installs what is missing inside the skill folder
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { SKILL } from './lib.mjs';

const has = (c, a = ['-version']) => !spawnSync(c, a, { stdio: 'ignore' }).error;
const sh = (c, a) => spawnSync(c, a, { cwd: SKILL, stdio: 'inherit', shell: process.platform === 'win32' }).status === 0;
let ok = true;
const line = (good, name, help = '') => { console.log(`${good ? '✓' : '✗'} ${name}${good || !help ? '' : '  ' + help}`); ok &&= good; };

line(+process.versions.node.split('.')[0] >= 20, `Node ${process.versions.node}`, 'needs Node 20 or newer: https://nodejs.org');
line(has('ffmpeg') && has('ffprobe'), 'ffmpeg', 'macOS: brew install ffmpeg · Linux: apt install ffmpeg · Windows: winget install ffmpeg');
if (!fs.existsSync(SKILL + '/node_modules/three')) { console.log('Installing three.js, Playwright and the fonts…'); sh('npm', ['ci', '--omit=dev', '--no-audit', '--no-fund']); }
line(fs.existsSync(SKILL + '/node_modules/three'), 'three.js, Playwright and fonts', `run "npm ci" in ${SKILL}`);
if (fs.existsSync(SKILL + '/node_modules/playwright')) {
  const { chromium } = await import('playwright');
  if (!fs.existsSync(chromium.executablePath())) { console.log('Downloading the browser that draws the video (about 150 MB)…'); sh('npx', ['playwright', 'install', 'chromium']); }
  line(fs.existsSync(chromium.executablePath()), 'Chromium', 'run "npx playwright install chromium" in the skill folder');
}
const voices = [process.env.ELEVENLABS_API_KEY && 'ElevenLabs', process.platform === 'darwin' && 'macOS draft voice', has('espeak-ng', ['--version']) && 'espeak draft voice'].filter(Boolean);
console.log(`${voices.length ? '✓' : '!'} Voice: ${voices.join(', ') || 'none found. Set ELEVENLABS_API_KEY, or record the script yourself and pass --audio'}`);
console.log(ok ? '\nReady.' : '\nFix the lines marked ✗, then run this again.');
process.exit(ok ? 0 : 1);
