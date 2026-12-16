// node new.mjs reels/my-app   starts a reel folder from the template
import fs from 'node:fs';
import path from 'node:path';
import { SKILL, fail } from './lib.mjs';
const dir = process.argv[2] && path.resolve(process.argv[2]);
if (!dir) fail('Usage: node new.mjs reels/my-app');
if (fs.existsSync(path.join(dir, 'reel.js'))) fail(`${dir} already has a reel.js. Pick another name.`);
fs.cpSync(path.join(SKILL, 'template'), dir, { recursive: true, force: false }); // keeps plan.md and app/ when they are already there
fs.writeFileSync(path.join(dir, '.gitignore'), 'out/\nframes/\naudio/\n');
console.log(`${dir}\n  plan.md     what the app does, the format and why\n  script.txt  the narration\n  reel.js     the scene and the shots`);
