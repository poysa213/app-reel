// "You built the best app on your street." A hidden-world story with a placeholder app at the end:
// an AI assistant is a small robot that only knows what it has read in the library.
import { at, seg, smooth, back, lerp, group, box, M, glow, person, buddy, room, shop, sign, shelf, desk, paper, bubble, phone, lamp, tree, mark, ring, confetti, drop, walkTo, picture, canvas, tex, rr, wrap, plane, laptop } from 'app-reel';

// every time in the reel comes from a spoken word
const T = {
  built: at('built'), street: at('street'), nobody: at('nobody'), ask: at('ask'), which: at('which'), sends: at('sends'), tiny: at('tiny'),
  try1: at('try'), library: at('goes'), lib2: at('library'), reads: at('reads'), other: at('other'), rival: at('rival'), this1: at('this'), this2: at('this', 2), this3: at('this', 3),
  you: at('you', 3), none: at("you're"), any: at('any'), how: at("here's"), get: at('get'), ask2: at('ask', 2), would: at('would'), open: at('open'), links: at('links'), those: at('those'), just: at('just'),
  list: at('list'), without: at('without'), write1: at('write'), person: at('person'), nobody2: at('nobody', 2), well: at('well'), write: at('write', 2), page: at('page'), answer: at('put'), first: at('first'), line: at('line'),
  put: at('put', 2), shelf: at('shelf'), now: at('now'), asks: at('asks'), something: at('robot', 3), say: at('find'), product: at('your', 5), link: at('link'),
};
const QUESTION = 'Best invoice app for a small bakery?', BOOKS = ['Best apps of the year', 'What we use at work', 'Ten tools we love'];
/** A flat picture that redraws only when its values change: set(...values). */
function board(p, w, h, z, paint) {
  const c = canvas(w > 1.12 ? 960 : 880, Math.round(((w > 1.12 ? 960 : 880) * h) / w)), t = tex(c), x = c.getContext('2d'); let now;
  const m = plane(p, w, h, M('#ffffff', { map: t, rough: 0.8, env: 0.08, emissive: '#ffffff', ei: 0.25, eMap: t }), 0, 0, z); m.castShadow = false;
  return { m, set: (...v) => { const k = v.join(); if (k === now) return; now = k; paint(x, v, c.width, c.height); t.needsUpdate = true; } };
}
const LX = 40; // the library stands 40 m down the street, out of sight
let you, rival, bot, fans, o;

export default {
  look: 'day',
  accent: '#FFC629',
  highlight: ['nobody', 'robot', 'rival', 'ask', 'links', 'list', 'page', 'first', 'find'],
  productAt: T.product - 0.15,
  shots: [
    { id: 'street', t: 0, cam: [{ at: [0, 1.7, 0], w: 4.6, yaw: 14, pitch: 4 }, { at: [0, 1.6, 0], w: 3.7, yaw: 6, pitch: 3 }] },
    { id: 'nobody', t: T.nobody - 0.12, cam: [{ at: [-0.4, 1.35, 1.6], w: 2.2, yaw: -14, pitch: 2 }, { at: [-0.4, 1.4, 1.6], w: 1.9, yaw: -10, pitch: 2 }], blur: 3 },
    { id: 'ask', t: T.ask - 0.25, cam: [{ at: [0.15, 1.5, 2], w: 2.5, yaw: 24, pitch: 3 }, { at: [0.15, 1.5, 2], w: 2.2, yaw: 18, pitch: 3 }], blur: 3 },
    { id: 'robot', t: T.sends - 0.2, cam: [{ at: [0.6, 0.75, 3.2], w: 2.6, yaw: -16, pitch: 12 }, { at: [0.6, 0.7, 3.2], w: 1.9, yaw: -10, pitch: 6 }], blur: 3 },
    { id: 'skip', t: T.try1 - 0.55, cam: [{ at: [1.2, 1.4, 1.4], w: 4.4, yaw: 0, pitch: 4 }, { at: [2.6, 1.3, 1.4], w: 4.2, yaw: -6, pitch: 4 }] },
    { id: 'library', t: T.library - 0.2, cam: [{ at: [LX, 1.35, -1], w: 4.4, yaw: 12, pitch: 6 }, { at: [LX, 1.15, -0.8], w: 3.4, yaw: 5, pitch: 5 }], caption: 1330 },
    { id: 'reads', t: T.reads - 0.15, cam: [{ at: [LX, 0.72, 0.2], w: 1.9, yaw: -22, pitch: 6 }, { at: [LX, 0.7, 0.2], w: 1.5, yaw: -14, pitch: 5 }], blur: 3.5 },
    { id: 'book1', t: T.rival - 0.3, cam: [{ at: [LX + 0.02, 0.56, 0.6], w: 1.25, yaw: 0, pitch: 34 }, { at: [LX + 0.02, 0.56, 0.6], w: 1.05, yaw: 4, pitch: 32 }], blur: 4 },
    { id: 'book2', t: T.this2 - 0.28, cam: [{ at: [LX + 0.02, 0.56, 0.6], w: 1.2, yaw: -12, pitch: 30 }, { at: [LX + 0.02, 0.56, 0.6], w: 1.02, yaw: -8, pitch: 30 }], blur: 4 },
    { id: 'book3', t: T.this3 - 0.28, cam: [{ at: [LX + 0.02, 0.56, 0.6], w: 1.2, yaw: 14, pitch: 32 }, { at: [LX + 0.02, 0.56, 0.6], w: 1, yaw: 9, pitch: 32 }], blur: 4 },
    { id: 'you', t: T.you - 0.16, cam: [{ at: [LX - 1.72, 1.5, 1], w: 1.5, yaw: 10, pitch: 0 }, { at: [LX - 1.72, 1.52, 1], w: 1.25, yaw: 6, pitch: 0 }], blur: 4 },
    { id: 'none', t: T.none - 0.14, cam: [{ at: [LX + 0.05, 1.25, -1.8], w: 3.4, yaw: -5, pitch: 4 }, { at: [LX + 0.05, 1.3, -1.9], w: 2.7, yaw: 0, pitch: 3 }] },
    { id: 'how', t: T.how - 0.25, cam: [{ at: [LX + 0.1, 1.2, 0.6], w: 2.9, yaw: 12, pitch: 4 }, { at: [LX + 0.1, 1.25, 0.6], w: 2.3, yaw: 5, pitch: 3 }], blur: 3 },
    { id: 'chat', t: T.ask2 - 0.22, cam: [{ at: [LX, 1.72, 2.2], w: 1.75, yaw: -10, pitch: 0 }, { at: [LX, 1.82, 2.2], w: 1.5, yaw: -4, pitch: 0 }], blur: 5, caption: 1470 },
    { id: 'links', t: T.open - 0.3, cam: [{ at: [LX, 1.62, 2.2], w: 1.75, yaw: 7, pitch: 0 }, { at: [LX, 1.5, 2.2], w: 1.48, yaw: 2, pitch: 0, u: 0.6 }, { at: [LX, 1.5, 2.2], w: 1.42, yaw: 0, pitch: 0 }], blur: 5, caption: 1590 },
    { id: 'stack', t: T.those - 0.25, cam: [{ at: [LX, 1.05, 0.1], w: 2.2, yaw: -12, pitch: 4 }, { at: [LX, 1.08, 0.1], w: 1.8, yaw: -5, pitch: 3 }], blur: 3.5, caption: 1440 },
    { id: 'list', t: T.list - 0.3, cam: [{ at: [LX, 1.45, 2.2], w: 1.7, yaw: 9, pitch: 0 }, { at: [LX, 1.53, 2.2], w: 1.36, yaw: 3, pitch: 0 }], blur: 5, caption: 1600 },
    { id: 'letter', t: T.write1 - 0.25, cam: [{ at: [LX - 2.1, 1.35, 1.3], w: 2.7, yaw: -8, pitch: 6 }, { at: [LX - 2.05, 1.35, 1.3], w: 2.2, yaw: -3, pitch: 5 }], blur: 3, caption: 1330 },
    { id: 'blank', t: T.nobody2 - 0.25, cam: [{ at: [LX, 0.85, 0.3], w: 1.95, yaw: 14, pitch: 14 }, { at: [LX, 0.85, 0.3], w: 1.6, yaw: 8, pitch: 13 }], blur: 3.5, caption: 1400 },
    { id: 'write', t: T.write - 0.25, cam: [{ at: [LX - 1.72, 1.2, 1.3], w: 1.9, yaw: -18, pitch: 32 }, { at: [LX - 1.72, 1.12, 1.35], w: 1.5, yaw: -10, pitch: 36 }], blur: 4 },
    { id: 'first', t: T.answer - 0.2, cam: [{ at: [LX, 1.5, 2.2], w: 1.75, yaw: -8, pitch: 0 }, { at: [LX, 1.6, 2.2], w: 1.36, yaw: -2, pitch: 0 }], blur: 5, caption: 1400 },
    { id: 'shelf', t: T.put - 0.25, cam: [{ at: [LX + 0.1, 1.45, -2.4], w: 2.3, yaw: 24, pitch: 3 }, { at: [LX + 0.05, 1.45, -2.5], w: 1.45, yaw: 14, pitch: 3 }], blur: 2.5 },
    { id: 'asks', t: T.now - 0.2, cam: [{ at: [0.6, 1.3, 2.6], w: 3.5, yaw: 18, pitch: 5 }, { at: [0.6, 1.25, 2.6], w: 3.1, yaw: 12, pitch: 5 }], caption: 1420 },
    { id: 'say', t: T.something - 0.3, cam: [{ at: [1.15, 1.05, 2.8], w: 2.1, yaw: -8, pitch: 4 }, { at: [1.15, 1.1, 2.8], w: 1.8, yaw: -3, pitch: 4 }], blur: 3, caption: 1480 },
    { id: 'crowd', t: T.say + 0.45, cam: [{ at: [0.3, 1.7, 0.6], w: 5.2, yaw: 8, pitch: 7 }, { at: [0.3, 1.6, 0.6], w: 4.4, yaw: 2, pitch: 6 }] },
    { id: 'app', t: T.product - 0.15, cam: [{ at: [0, 1.62, 3.6], w: 2.3, yaw: -10, pitch: 0 }, { at: [0, 1.64, 3.6], w: 1.92, yaw: -3, pitch: 0, u: 0.35 }, { at: [0, 1.64, 3.6], w: 1.84, yaw: 4, pitch: 0 }], blur: 6, caption: 130 },
  ],
  // the steps stay on screen, so the reel is worth saving
  notes: [
    { t: T.ask2 - 0.2, until: T.open - 0.3, text: '1. Ask AI', top: 250, solo: false }, { t: T.open - 0.3, until: T.list - 0.3, text: '2. Open its links', top: 250, solo: false },
    { t: T.list - 0.3, until: T.nobody2 - 0.25, text: '3. Get on the lists', top: 250, solo: false }, { t: T.nobody2 - 0.25, until: T.now - 0.2, text: '4. Write the page', top: 250, solo: false },
    { t: T.link - 0.04, text: 'Link in bio', top: 130 },
  ],
  shakes: [[T.this1, 0.02], [T.this2, 0.02], [T.this3, 0.03]],

  async build({ world }) {
    const screen = await picture('/reel/app/screen.png');
    // ---- the street
    const street = group(world), yours = shop(street, { w: 4.6, color: '#e0a23c', sign: 'YOUR APP', awning: '#e8b021' });
    shop(street, { w: 5.2, h: 4.9, color: '#b5573f', sign: 'RIVAL', awning: '#c23a2e' }).root.position.x = 5.2;
    shop(street, { w: 4.4, h: 5.3, color: '#6f8f86', door: true, sign: 'BAKERY', awning: '#3d7d6f' }).root.position.x = -4.7;
    shop(street, { w: 5, h: 4.6, color: '#8c7fa8' }).root.position.x = -9.6; shop(street, { w: 5, h: 5.4, color: '#7a94b5' }).root.position.x = 10.5;
    box(street, 60, 0.12, 2.6, M('#d8d0bf', { rough: 0.9 }), 0, 0.02, 1.2, 0.02);
    for (const x of [-7, 8.2]) tree(street, { h: 3.2 }).root.position.set(x, 0, 2.1);
    for (const x of [-2.6]) lamp(street, { h: 2.9, power: 0 }).root.position.set(x, 0, 2);
    const price = group(street, 1.5, 1.2, 0.75), tag = sign(price, '$9', { w: 0.95, h: 0.6, bg: '#fffdf5' }); box(price, 0.06, 1.2, 0.06, M('#3a3530'), 0, -0.6, -0.04, 0.01);
    // ---- the library
    const lib = group(world, LX, 0, 0); room(lib, { w: 7.6, h: 9, d: 6, color: '#3f6b5c', floor: '#8a5a35' });
    const shelves = [-2.45, 0, 2.45].map((x, i) => { const s = shelf(lib, { w: 2.3, h: 3, rows: 5, perRow: 13, seed: 3 + i, palette: ['#a8402f', '#1f6f78', '#4a5fa8', '#e9e0cd', '#3d7d4f', '#8a6f9c'] }); s.root.position.set(x, 0, -2.75); return s; });
    const gap = shelves[1].books[13 * 2 + 6]; gap.visible = false; // the missing page
    const slot = glow('#ffd45a', 1.6), hole = box(lib, 0.135, 0.42, 0.02, slot, gap.position.x, gap.position.y, -2.9, 0);
    const mine = box(lib, 0.14, 0.46, 0.27, M('#ffc629', { rough: 0.4, emissive: '#ffb400', ei: 0.6 }), gap.position.x, gap.position.y, -2.7, 0.012);
    // the open book the robot reads: three spreads, each with the rival on it
    const book = group(lib, 0, 0.4, 0.74); book.rotation.x = -0.95;
    box(book, 1.0, 0.68, 0.04, M('#7a2f24', { rough: 0.6 }), 0, 0, -0.03, 0.02);
    const spreads = BOOKS.map((title, i) => { const g = group(book); for (const s of [-1, 1]) { const q = paper(g, { w: 0.48, h: 0.62, title: s < 0 ? title : '1. RIVAL', mark: s < 0 ? null : 0, seed: i * 3 + s + 2 }); q.root.position.set(s * 0.242, 0, 0.004); q.root.rotation.y = -s * 0.07; } return g; });
    desk(lib, { w: 1.3, h: 0.86, d: 0.62 }).root.position.set(-1.72, 0, 1.5);
    const page = paper(lib, { w: 0.42, h: 0.54, title: QUESTION, lines: 5 }); page.root.position.set(-1.72, 0.872, 1.52); page.root.rotation.x = -Math.PI / 2;
    // ---- the four steps
    const blank = group(book); for (const s of [-1, 1]) { const q = paper(blank, { w: 0.48, h: 0.62, lines: 0 }); q.root.position.set(s * 0.242, 0, 0.004); q.root.rotation.y = -s * 0.07; }
    const ai = phone(world, { h: 2.5 }); ai.root.position.set(LX, 1.4, 2.2);
    const chat = board(ai.root, 1.1, 2.36, 0.03, (x, [typed, shown]) => {
      x.fillStyle = '#fffdf7'; x.fillRect(0, 0, 880, 1888); 
      x.fillStyle = '#ffc629'; rr(x, 130, 260, 690, 250, 56); x.fill(); x.fillStyle = '#17160f'; x.font = '700 62px Geist'; wrap(x, QUESTION.slice(0, typed), 180, 365, 610, 78);
      if (!shown) return; x.font = '800 66px Bricolage'; x.fillText('Try RIVAL.', 60, 680); x.fillStyle = '#d9d4c6'; for (const [y, w] of [[740, 740], [794, 690], [848, 520]]) { rr(x, 60, y, w, 24, 12); x.fill(); }
      x.fillStyle = '#6f6a5e'; x.font = '600 44px Geist'; x.fillText('Sources', 60, 1010);
      BOOKS.forEach((b, i) => { const y = 1050 + i * 150; x.fillStyle = '#f1ece0'; rr(x, 50, y, 780, 124, 34); x.fill(); x.fillStyle = '#17160f'; rr(x, 76, y + 28, 68, 68, 18); x.fill(); x.fillStyle = '#ffffff'; x.font = '800 44px Bricolage'; x.fillText(i + 1, 97, y + 78); x.fillStyle = '#2f63c9'; x.font = '700 48px Geist'; x.fillText(b, 172, y + 79); });
    });
    const around = ring(ai.root, { r: 0.55 }); around.root.position.set(0, -0.4, 0.07); around.root.scale.set(1.06, 0.78, 1);
    const stack = group(world, LX, 0.86, 0.02), pile = BOOKS.map((b, i) => { const g = group(stack, 0, 0.12 + i * 0.235, 0); box(g, 1.1, 0.225, 0.62, M(['#a8402f', '#1f6f78', '#4a5fa8'][i], { rough: 0.6 }), 0, 0, 0, 0.03); const l = board(g, 1.0, 0.17, 0.316, (x, _, w, h) => { x.fillStyle = ['#a8402f', '#1f6f78', '#4a5fa8'][i]; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6df'; x.font = '800 78px Bricolage'; x.textAlign = 'center'; x.fillText(b, w / 2, h * 0.7); }); l.set(0); return g; });
    const list = group(world, LX, 1.45, 2.2); box(list, 1.16, 1.5, 0.02, M('#f4efe2', { rough: 0.8 }), 0, 0, 0, 0.01);
    const names = board(list, 1.14, 1.48, 0.016, (x, [k], w) => { x.fillStyle = '#fdfbf4'; x.fillRect(0, 0, w, 1400); x.fillStyle = '#17160f'; x.font = '800 84px Bricolage'; x.fillText('Ten tools we love', 60, 140); ['RIVAL', '', '', null].forEach((n, i) => { const y = 250 + i * 215; x.fillStyle = '#17160f'; x.font = '800 92px Bricolage'; x.fillText(`${i + 1}.`, 60, y + 108); if (n) x.fillText(n, 180, y + 108); else if (n === '') { x.fillStyle = '#d4cebf'; rr(x, 185, y + 50, i === 1 ? 520 : 430, 58, 29); x.fill(); } else { x.fillStyle = `rgba(255,198,41,${0.25 + 0.6 * k})`; rr(x, 175, y + 8, 690, 150, 34); x.fill(); x.lineWidth = 9; x.setLineDash([32, 20]); x.strokeStyle = '#17160f'; x.stroke(); x.setLineDash([]); x.fillStyle = '#17160f'; x.fillText('You?', 420, y + 114); } }); });
    const sheet = group(world, LX, 1.45, 2.2); box(sheet, 1.2, 1.6, 0.02, M('#f4efe2', { rough: 0.8 }), 0, 0, 0, 0.01);
    const answerPage = board(sheet, 1.18, 1.58, 0.016, (x, [k], w) => { x.fillStyle = '#fdfbf4'; x.fillRect(0, 0, w, 1400); x.fillStyle = '#17160f'; x.font = '800 88px Bricolage'; wrap(x, QUESTION, 60, 140, 840, 96); x.fillStyle = '#ffc629'; x.fillRect(50, 350, 850 * Math.min(1, k * 2), 92); x.fillRect(50, 450, 560 * Math.max(0, k * 2 - 1), 92); x.fillStyle = '#17160f'; x.font = '700 66px Geist'; x.fillText('Your App. It takes one', 62, 418); x.fillText('minute and $9.', 62, 518); x.fillStyle = '#d4cebf'; for (let i = 0; i < 9; i++) { rr(x, 60, 620 + i * 66, 830 - ((i * 137) % 210), 26, 13); x.fill(); } });
    const mac = laptop(lib, { w: 0.62 }); mac.root.position.set(-1.45, 0.86, 1.45); mac.root.rotation.y = Math.PI - 0.35;
    const letter = group(world); box(letter, 0.42, 0.28, 0.02, M('#fffdf5', { rough: 0.7 }), 0, 0, 0, 0.01); for (const s of [-1, 1]) box(letter, 0.24, 0.014, 0.008, M('#b9b2a2'), s * 0.1, 0.05, 0.012, 0, 0, 0, s * 0.58); box(letter, 0.07, 0.07, 0.012, M('#e0402f'), 0, -0.01, 0.014, 0.02);
    const what = mark(world, '?', { s: 0.5 }); what.root.position.set(LX + 0.45, 1.2, 0.25);
    // ---- the cast
    you = person(world, { skin: '#c98b62', top: '#ffc629', pants: '#2b3346', hair: '#2a1b14', hs: 'short', glasses: 'round' });
    rival = person(world, { skin: '#efc3a0', top: '#c23a2e', pants: '#3a2b2b', hair: '#6b3a1c', hs: 'flat' });
    bot = buddy(world, { size: [0.62, 0.56, 0.44], color: '#dfe7ee', faceColor: '#dfe7ee', face: 1.05, limb: '#5a6675', shoe: '#2f7dd1', antenna: '#ff6a3d', leg: 0.3, round: 0.14 });
    fans = [['#4a5fa8', 'long', '#efc3a0', 1], ['#3d7d4f', 'afro', '#7a4a2f'], ['#e9e0cd', 'bob', '#c98b62', 1], ['#8a4f9c', 'cap', '#efc3a0'], ['#2f7dd1', 'bun', '#7a4a2f', 1], ['#d9772b', 'beanie', '#c98b62']].map(([top, hs, skin, fem]) => person(world, { top, hs, skin, fem, pants: '#33394a' }));
    const ask = bubble(world, 'Which app?', { w: 1.2, h: 0.46 }), answer = bubble(world, 'YOUR APP', { w: 1.5, h: 0.55, bg: '#ffc629' });
    ask.root.position.set(0.5, 2.35, 2); answer.root.position.set(1.35, 1.72, 2.75);
    const hero = phone(world, { h: 2.5, screen }); hero.root.position.set(0, 1.4, 3.6);
    o = { blank, ai, chat, around, stack, pile, list, names, sheet, answerPage, mac, letter, what, tag, yours, spreads, mine, hole, slot, page, book, ask, answer, hero, party: confetti(world, { n: 110 }) };
    o.party.root.position.set(0, 1.9, 1);
  },

  draw(t, shot) {
    const id = shot.id, on = (...ids) => ids.includes(id), street = on('street', 'nobody', 'ask', 'robot', 'skip', 'asks', 'say', 'crowd', 'app');
    for (const p of [you, rival, bot, ...fans]) { p.rest(); p.root.visible = false; }
    o.ask.show(0); o.answer.show(0); o.hero.root.visible = on('app');
    const blink = (k) => (Math.sin(t * 2.1 + k) > 0.985 ? 0.1 : 1), sway = Math.sin(t * 2.4) * 0.02;

    // ---- the rival is always busy
    if (street && !on('app')) {
      rival.at(5.4, 1.0, -0.3).look(0.2); rival.F({ grin: 0.8, open: blink(3) }); rival.hand(1, 0.45, 1.7 + Math.sin(t * 9) * 0.06, 0.2);
      fans.slice(0, 4).forEach((f, i) => { if (on('crowd', 'asks', 'say')) return; f.at(3.7 + i * 0.62, 1.7 + (i % 2) * 0.4, Math.PI - 0.5 + i * 0.25); f.look(Math.sin(t * 1.3 + i) * 0.3); });
    }
    if (on('street')) { you.at(-0.2, 1.5); you.hand(1, 0.52, 1.75 + Math.sin(t * 10) * 0.05, 0.15); you.hand(-1, -0.5, 1.6, 0.2); you.F({ grin: 1, lift: 0.6 }); }
    if (on('nobody')) { const s = seg(t, T.nobody, T.nobody + 0.5); you.at(-0.4, 1.6); you.look(Math.sin((t - shot.t) * 4.2) * 0.65); you.lean(0.08 * s); you.F({ smile: lerp(0.5, -0.7, s), brow: 0.4 * s, open: blink(1), lid: 0.4 }); }
    if (on('ask')) { you.at(0.15, 2, 0.2); you.hand(1, 0.16, 1.28, 0.36); you.hand(-1, -0.16, 1.28, 0.36); you.look(0.1, 0.22); you.F({ ooo: Math.abs(Math.sin(t * 11)) * 0.8, ly: -0.6 }); o.ask.show(back(seg(t, T.which - 0.1, T.which + 0.12))); }
    if (on('robot')) { const y = drop(t, T.tiny - 0.08, 2.4); bot.at(0.6, 3.2, -0.15, y); bot.hand(1, 0.6, 0.75 + Math.sin(t * 13) * 0.06, 0.1); bot.F({ grin: 1, open: 1.1 }); bot.lean(0, sway * 2); you.at(-0.5, 1.9, 0.5); you.F({ ooo: 0.7, lift: 1 }); }
    if (on('skip')) { walkTo(bot, t, shot.t - 0.2, shot.e + 0.5, [-0.9, 2.3], [4.6, 2.3], 2.6); bot.F({ smile: 1, lx: 0.7 }); you.at(0.4, 1.0, 0.5 + seg(t, shot.t, shot.e) * 0.6); you.hand(1, 0.5, 1.5, 0.45); you.F({ ooo: 0.6, brow: -0.5, lift: 0.8 }); }

    // ---- the library
    const mineIn = smooth(seg(t, T.shelf - 0.35, T.shelf)), placed = t > T.put - 0.3;
    o.hole.visible = !placed || mineIn < 0.95; o.slot.color.setRGB(1, 0.75, 0.25).multiplyScalar(on('none', 'shelf') ? 1.6 + Math.sin(t * 9) * 0.5 : 0.25);
    o.mine.visible = on('shelf'); o.mine.position.z = lerp(-1.9, -2.7, mineIn); o.mine.position.y = o.hole.position.y + (1 - mineIn) * 0.05;
    o.book.visible = on('reads', 'book1', 'book2', 'book3', 'blank'); o.blank.visible = on('blank');
    const n = on('book2') ? 1 : on('book3') ? 2 : 0; o.spreads.forEach((s, i) => { s.visible = i === n && !on('blank'); }); const flip = on('book1', 'book2', 'book3') ? 1 - back(seg(t, shot.t, shot.t + 0.22)) : 0; o.spreads[n].rotation.y = flip * 0.5;
    if (on('library')) { walkTo(bot, t, shot.t - 0.3, shot.e - 0.1, [LX - 2.6, 1.2], [LX + 0.2, -0.6], 2.6); bot.F({ grin: 1, open: 1.2 }); }
    if (on('reads', 'book1', 'book2', 'book3')) { bot.at(LX, 0.12, 0); bot.hand(1, 0.47, 0.08, 0.5); bot.hand(-1, -0.47, 0.08, 0.5); bot.lean(0.14); bot.F({ lx: Math.sin(t * 8) * 0.9, ly: -0.7, smile: 0.4, brow: 0.3, open: blink(2) }); }
    if (on('you')) { you.at(LX - 1.72, 1, 0.1); const s = seg(t, T.you, T.you + 0.3); you.hand(1, 0.14, 1.35, 0.3); you.F({ open: 1 + 0.2 * s, smile: -0.35, lift: s, brow: -0.6 * s, lx: 0.8 * Math.sin(t * 5) }); you.lean(0.05); }
    if (on('none')) { bot.at(LX + 0.85, -1.3, -0.3); bot.hand(1, 0.66, 0.6, 0.1); bot.hand(-1, -0.66, 0.6, 0.1); bot.F({ smile: -0.5, brow: 0.6 }); bot.lean(0, Math.sin(t * 6) * 0.06); you.at(LX - 0.95, -1.5, 2.6); you.hand(1, 0.2, 1.75, 0.12); you.hand(-1, -0.2, 1.75, 0.12); }
    if (on('how')) { const k = back(seg(t, T.how - 0.05, T.how + 0.2)); you.at(LX - 0.35, 0.3, 0.25); you.hand(1, 0.42, lerp(1.1, 1.85, k), 0.25); you.hand(-1, -0.3, 1.0, 0.2); you.F({ grin: k, lift: k, lx: 0.4 }); you.look(0.1); bot.at(LX + 0.75, 0.6, -0.4); bot.F({ open: 1.15, smile: 0.9, lx: -0.8, ly: 0.8 }); }
    o.ai.root.visible = on('chat', 'links'); if (o.ai.root.visible) { o.chat.set(on('links') ? 99 : Math.floor(seg(t, T.ask2, T.would + 0.35) * QUESTION.length), on('links') ? 1 : 0); o.ai.root.rotation.y = Math.sin(t * 1.3) * 0.04; }
    o.around.draw(on('links') ? smooth(seg(t, T.links - 0.1, T.links + 0.35)) : 0);
    o.stack.visible = on('stack'); if (on('stack')) { bot.at(LX, 0, 0.1); bot.hand(1, 0.5, 0.72, 0.2); bot.hand(-1, -0.5, 0.72, 0.2); bot.F({ grin: 0.8, lx: Math.sin(t * 5) * 0.4, ly: 0.8 }); o.pile.forEach((g, i) => { const land = T.those + 0.12 + i * 0.28; g.position.y = 0.12 + i * 0.235 + drop(t, land, 1.6); g.visible = t > land - 0.5; g.rotation.y = Math.sin(t * 3 + i * 1.7) * 0.05 + 0.1 * (i - 1); }); }
    o.list.visible = on('list'); if (on('list')) { o.names.set((0.5 + 0.5 * Math.sin((t - T.without) * 10)).toFixed(1)); o.list.rotation.z = 0.02 * Math.sin(t * 2); }
    o.sheet.visible = on('first'); if (on('first')) { o.answerPage.set(smooth(seg(t, T.first - 0.25, T.line + 0.15)).toFixed(2)); o.sheet.rotation.z = -0.02 + 0.02 * Math.sin(t * 2); }
    o.mac.root.visible = on('letter'); o.letter.visible = on('letter');
    if (on('letter')) { const k = smooth(seg(t, T.write1, T.person)), a = fans[3]; a.at(LX - 1.5, 0.85, -0.5); a.look(-0.35 * k, 0.2 * (1 - k)); a.F({ smile: lerp(0, 1, k), lift: k, lx: -0.8 * k }); a.hand(-1, lerp(-0.2, -0.42, k), lerp(0.98, 1.3, k), 0.4); a.hand(1, 0.2, 0.98, 0.45); you.at(LX - 2.75, 1.5, 1.05); you.look(0.15); you.F({ smile: 1, lx: 0.6 }); you.hand(1, 0.12, 1.28, lerp(0.25, 0.52, k)); o.letter.position.set(LX - lerp(2.52, 2.2, k), 1.36, lerp(1.62, 1.72, k)); o.letter.rotation.set(0, 0.15, 0.08); }
    o.what.show(on('blank') ? back(seg(t, T.well - 0.25, T.well)) : 0);
    if (on('blank')) { bot.at(LX, 0.12, 0); bot.hand(1, 0.42, 0.62 + Math.sin(t * 14) * 0.04, 0.2); bot.hand(-1, -0.47, 0.08, 0.5); bot.lean(0.1, 0.06); bot.F({ smile: -0.4, brow: 0.6, lift: 0.5, lx: Math.sin(t * 4) * 0.6, ly: -0.4 }); }
    if (on('write')) { const w = Math.sin(t * 24) * 0.05; you.at(LX - 1.72, 0.95, 0); you.lean(0.2); you.look(0, 0.3); you.hand(1, 0.12 + w, 0.98, 0.5); you.hand(-1, -0.3, 0.95, 0.45); you.F({ ly: -0.8, smile: 0.5, brow: 0.25 }); }
    o.page.root.visible = on('write');
    if (on('shelf')) { you.at(LX - 0.66, -1.9, 1.9); you.hand(1, 0.2, 1.42, lerp(0.42, 0.54, mineIn)); you.F({ smile: 1 }); you.look(-0.2); }

    // ---- back on the street
    if (on('asks', 'say')) {
      fans[0].at(0.1, 2.5, 0.7); fans[0].hand(1, 0.2, 1.3, 0.35); fans[0].look(0.2, 0.15); fans[0].F({ ooo: on('asks') ? Math.abs(Math.sin(t * 11)) : 0, smile: 0.7 });
      bot.at(1.2, 2.8, -0.45); bot.F({ ooo: on('say') ? 0.3 + Math.abs(Math.sin(t * 12)) * 0.7 : 0, open: 1.15, smile: 1 });
      o.ask.root.position.set(0.15, 2.4, 2.5); if (on('asks')) o.ask.show(back(seg(t, T.asks - 0.3, T.asks - 0.05)));
      o.answer.root.position.set(1.35, 1.62, 2.75); if (on('say')) { o.answer.show(back(seg(t, T.something - 0.05, T.something + 0.16))); bot.hand(1, 0.55, 0.75, 0.1); bot.hand(-1, -0.55, 0.75, 0.1); }
    } else o.ask.root.position.set(0.5, 2.42, 2);
    if (on('crowd')) { you.at(-0.1, 1.1); const j = Math.abs(Math.sin(t * 9)) * 0.14; you.root.position.y = j; you.hand(1, 0.42, 1.95, 0.1); you.hand(-1, -0.42, 1.95, 0.1); you.F({ grin: 1, lift: 1 }); fans.forEach((f, i) => { const s = i % 2 ? 1 : -1, x = 0.3 + s * (0.85 + Math.floor(i / 2) * 0.62), z = 2 + Math.floor(i / 2) * 0.35; walkTo(f, t, shot.t - 0.4, shot.t + 0.7, [x + s * 1.6, z + 0.4], [x, z], 2); if (t > shot.t + 0.7) f.at(x, z, Math.PI - s * 0.5); }); bot.at(1.15, 1.2, -0.3); bot.hand(1, 0.5, 0.8 + Math.sin(t * 14) * 0.06, 0.1); bot.F({ grin: 1 }); }
    o.party.update(on('crowd') ? t - shot.t + 0.1 : -1);
    if (on('app')) { const k = back(seg(t, shot.t - 0.05, shot.t + 0.35)); o.hero.root.position.y = lerp(0.2, 1.4, k); o.hero.root.rotation.y = lerp(-0.7, 0.04, k) + Math.sin(t * 1.4) * 0.03; fans.slice(0, 5).forEach((f, i) => { f.at(-1.9 + i * 0.95, 1.2 + (i % 2) * 0.4, Math.PI * (i % 2 ? 0.8 : 1.1)); f.look(Math.sin(t * 1.6 + i) * 0.4); }); }
  },

  cues: [
    { t: T.built, s: 'sparkle', g: 0.7 }, { t: T.nobody + 0.1, s: 'fail', g: 0.5 }, { t: T.which, s: 'pop' }, { t: T.tiny - 0.1, s: 'hit', g: 0.7 }, { t: T.tiny, s: 'robot' }, { t: T.try1 - 0.2, s: 'steps' },
    { t: T.library - 0.2, s: 'whoosh' }, { t: T.library + 0.2, s: 'steps' }, ...[T.rival - 0.3, T.this2 - 0.28, T.this3 - 0.28].map((t) => ({ t, s: 'paper' })), ...[T.this1, T.this2, T.this3].map((t) => ({ t, s: 'hit', g: 0.7 })),
    { t: T.you, s: 'low' }, { t: T.any, s: 'buzz', g: 0.7 }, { t: T.how, s: 'ding' }, { t: T.ask2 - 0.2, s: 'whoosh' }, ...[...Array(14)].map((_, i) => ({ t: T.ask2 + (i * (T.would + 0.35 - T.ask2)) / 14, s: 'tick', g: 0.22 })), { t: T.open - 0.25, s: 'pop' }, { t: T.links, s: 'swish', g: 0.9 },
    ...[0, 1, 2].map((i) => ({ t: T.those + 0.12 + i * 0.28, s: 'hit', g: 0.45 + i * 0.1 })), { t: T.list - 0.25, s: 'paper' }, { t: T.without, s: 'low' }, { t: T.write1, s: 'swish' }, { t: T.person, s: 'ding' }, { t: T.nobody2 - 0.2, s: 'paper' }, { t: T.well - 0.2, s: 'robot' }, { t: T.first - 0.2, s: 'swish', g: 1.1 },
    { t: T.write, s: 'paper' }, { t: T.write + 0.35, s: 'paper', g: 0.7 }, { t: T.shelf - 0.5, s: 'riser', g: 0.5 }, { t: T.shelf, s: 'hit', g: 0.8 }, { t: T.shelf, s: 'bell' }, { t: T.asks - 0.25, s: 'pop' }, { t: T.something, s: 'ding' }, { t: T.say + 0.25, s: 'sparkle' },
    { t: T.product - 0.2, s: 'whoosh' }, { t: T.link, s: 'blip' },
  ],
  music: [
    { style: 'bounce', from: 0, to: T.nobody - 0.05, fadeOut: 0.05 }, { style: 'tension', from: T.sends, to: T.you - 0.1, fadeOut: 0.1 }, { style: 'bounce', from: T.how - 0.1, to: T.put - 0.1, g: 0.9, fadeIn: 0.1, fadeOut: 0.2 }, { style: 'wonder', from: T.put },
  ],
};
