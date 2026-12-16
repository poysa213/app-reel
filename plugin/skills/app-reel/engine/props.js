// Ready-made things to put in a scene. Each takes its parent first and returns a handle; move it with handle.root.position.
// Anything missing: build it from box, cyl, sph, tube and plane in kit.js. That is how these are made.
import * as THREE from 'three';
import { M, add, box, cyl, sph, tor, plane, group, tube, glow, clamp, lerp, smooth, easeIn } from './kit.js';
import { canvas, tex, rng, noiseOver, label, wood, tiles, plaster, wrap } from './textures.js';

const paint = (w, h, draw, options) => { const c = canvas(w, h); draw(c.getContext('2d'), w, h); return tex(c, options); };
const fit = (x, text, width, size, weight = 800, face = 'Bricolage') => { do { x.font = `${weight} ${size}px ${face}`; size -= 4; } while (x.measureText(text).width > width && size > 12); };

/** Loads a picture (for example '/reel/app/screen.png') as a texture. Await it in build(). */
export function picture(url) {
  return new Promise((ok, fail) => new THREE.TextureLoader().load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; ok(t); }, undefined, () => fail(new Error('Could not load ' + url))));
}

// ---- places ----------------------------------------------------------------
/** A room seen from the front: floor, back wall, two side walls, no ceiling. wall: 'plaster' | 'tiles' | 'brick' | 'wood'. */
export function room(p, { w = 8, h = 4, d = 6, color = '#c9b79a', wall = 'plaster', floor = '#8a5a35', trim = '#f1e8d6', sides = true } = {}) {
  const root = group(p);
  const skin = (span, kind = wall) => {
    const t = kind === 'tiles' ? tiles({ col: color, grout: shade(color, 0.6) }) : kind === 'brick' ? brick(color) : kind === 'wood' ? wood({ base: color, dark: shade(color, 0.6), light: shade(color, 1.25) }) : plaster({ col: color, blot: 0.35 });
    return M('#ffffff', { map: t.map, normal: t.normal, rep: [span / 3, h / 3], rough: 0.85, env: 0.12 });
  };
  const back = box(root, w, h, 0.2, skin(w), 0, h / 2, -d / 2 - 0.1, 0);
  if (sides) for (const s of [-1, 1]) box(root, 0.2, h, d, skin(d), s * (w / 2 + 0.1), h / 2, 0, 0);
  const f = wood({ base: floor, dark: shade(floor, 0.6), light: shade(floor, 1.25), planks: 6 });
  box(root, w, 0.1, d, M('#ffffff', { map: f.map, normal: f.normal, rep: [w / 4, d / 3], rough: 0.55, env: 0.25 }), 0, -0.04, 0, 0);
  box(root, w, 0.16, 0.05, M(trim, { rough: 0.6 }), 0, 0.09, -d / 2 + 0.02, 0.01);
  return { root, back, depth: d };
}
export const shade = (hex, k) => { const c = new THREE.Color(hex).convertLinearToSRGB(); return '#' + [c.r, c.g, c.b].map((v) => Math.round(clamp(v * k) * 255).toString(16).padStart(2, '0')).join(''); };
export function brick(color = '#9a5a40', seed = 5) {
  const map = paint(1024, 1024, (c, w, h) => {
    const r = rng(seed), bw = w / 8, bh = h / 16;
    c.fillStyle = shade(color, 0.45); c.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) for (let i = -1; i < 9; i++) { c.fillStyle = shade(color, 0.86 + r() * 0.3); c.fillRect((i + (j % 2) * 0.5) * bw + 3, j * bh + 3, bw - 6, bh - 6); }
    noiseOver(c.canvas, 12, seed);
  }, { repeat: true });
  return { map, normal: null };
}
/** One shop front or house in a street, facing +z with its wall at z = 0. awning and sign are optional. */
export function shop(p, { w = 5, h = 4.4, color = '#c96f4a', sign: text = null, signColor = '#17160f', signBg = '#fff6df', awning = null, lit = true, door = true, upstairs = true } = {}) {
  const root = group(p), b = brick(color), white = M('#f4ecdc', { rough: 0.6 }), dark = M('#2a2723', { rough: 0.5 });
  const pane = lit ? M('#ffe2a6', { rough: 0.2, emissive: '#ffcf80', ei: 0.55 }) : M('#33414f', { rough: 0.12, env: 1 });
  box(root, w, h, 1.6, M('#ffffff', { map: b.map, rep: [w / 2.6, h / 2.6], rough: 0.9, env: 0.1 }), 0, h / 2, -0.8, 0);
  box(root, w + 0.16, 0.2, 1.8, white, 0, h + 0.08, -0.8, 0.03);
  const dx = door ? -w / 2 + 0.95 : null, x0 = door ? -w / 2 + 1.7 : -w / 2 + 0.4, x1 = w / 2 - 0.4;
  if (door) { box(root, 1, 2.2, 0.1, white, dx, 1.1, 0.02, 0.02); const d = box(root, 0.82, 2.08, 0.08, M(shade(color, 0.5), { rough: 0.45 }), dx, 1.05, 0.06, 0.03); box(root, 0.52, 0.9, 0.04, pane, dx, 1.45, 0.1, 0.02); sph(root, 0.04, M('#e0b04a', { metal: 1, rough: 0.3 }), dx + 0.3, 1, 0.14); }
  box(root, x1 - x0 + 0.16, 1.66, 0.12, white, (x0 + x1) / 2, 1.35, 0.02, 0.03); box(root, x1 - x0, 1.5, 0.1, pane, (x0 + x1) / 2, 1.35, 0.05, 0.02);
  if (upstairs && h > 3.9) for (let i = 0, n = Math.max(2, Math.round(w / 1.8)); i < n; i++) { const x = -w / 2 + (w * (i + 0.5)) / n, y = h - 0.75; box(root, 0.86, 0.98, 0.1, white, x, y, 0.02, 0.02); box(root, 0.7, 0.82, 0.1, i % 2 ? dark : pane, x, y, 0.04, 0.01); }
  if (awning) { const n = Math.max(4, Math.round(w / 0.45)), s = M(awning, { rough: 0.8 }), k = M('#fff8ea', { rough: 0.8 }); for (let i = 0; i < n; i++) { const q = box(root, w / n, 0.05, 0.95, i % 2 ? k : s, -w / 2 + (w * (i + 0.5)) / n, 2.42, 0.48, 0.01); q.rotation.x = 0.38; } }
  const board = text ? sign(root, text, { w: Math.min(w - 0.4, 3.6), h: 0.62, bg: signBg, fg: signColor }) : null;
  if (board) board.root.position.set(0, awning ? 2.98 : 2.65, 0.1);
  return { root, sign: board };
}

// ---- things with words on them ----------------------------------------------
/** A flat board with text. set('New text') redraws it. */
export function sign(p, text, { w = 2, h = 0.6, bg = '#fff6df', fg = '#17160f', frame = '#2a2723', font = 800 } = {}) {
  const root = group(p), c = canvas(1024, Math.round((1024 * h) / w)), t = tex(c), x = c.getContext('2d');
  let now = null;
  const set = (s) => { if (s === now) return; now = s; x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, s, c.width * 0.9, c.height * 0.72, font); x.fillText(s, c.width / 2, c.height * 0.54); t.needsUpdate = true; };
  set(text);
  if (frame) box(root, w + 0.1, h + 0.1, 0.07, M(frame, { rough: 0.5 }), 0, 0, 0, 0.03);
  plane(root, w, h, M('#ffffff', { map: t, rough: 0.7, env: 0.1 }), 0, 0, 0.04);
  return { root, set };
}
/** A neon word. on(0..1) dims it. Looks best in the 'night' and 'dark' looks. */
export function neon(p, text, { w = 3, color = '#25d8ff', power = 2.3 } = {}) {
  const root = group(p), map = paint(2048, 512, (c, W, H) => {
    fit(c, text, W * 0.88, 330); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const [blur, width, style] of [[46, 15, color], [14, 15, color], [0, 4.5, '#ffffff']]) { c.shadowColor = color; c.shadowBlur = blur; c.strokeStyle = style; c.lineWidth = width; c.strokeText(text, W / 2, H / 2); }
  });
  const m = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1, 1, 1).multiplyScalar(power), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  plane(root, w, w / 4, m, 0, 0, 0.02);
  const light = new THREE.PointLight(color, 8, 10, 1.7); light.position.set(0, -0.2, 0.9); root.add(light);
  return { root, on: (k) => { m.color.setScalar(power * k); light.intensity = 8 * k; } };
}
/** A counter board: set('812'), tone colours the digits. */
export function counter(p, { w = 1.8, h = 0.8, title = null, fg = '#f5efe0' } = {}) {
  const root = group(p), c = canvas(1024, Math.round((1024 * h) / w)), t = tex(c), x = c.getContext('2d');
  let now = null;
  const set = (value, tone = fg) => {
    const k = value + tone; if (k === now) return; now = k;
    const W = c.width, H = c.height; x.fillStyle = '#15161c'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (title) { x.fillStyle = '#a7a9b4'; x.font = `600 ${H * 0.12}px Geist`; x.fillText(title, W / 2, H * 0.15); }
    x.fillStyle = tone; fit(x, String(value), W * 0.9, H * (title ? 0.66 : 0.8)); x.fillText(String(value), W / 2, H * (title ? 0.6 : 0.54)); t.needsUpdate = true;
  };
  set('0'); box(root, w + 0.14, h + 0.14, 0.12, M('#3a3c46', { rough: 0.4 }), 0, 0, -0.04, 0.05);
  plane(root, w, h, M('#ffffff', { map: t, rough: 0.5, emissive: '#ffffff', ei: 0.5, eMap: t }), 0, 0, 0.03);
  return { root, set };
}
/** A sheet of paper, a page or a photo. Give it lines of text, or a texture as image. */
export function paper(p, { w = 0.6, h = 0.8, title = '', lines = 7, image = null, bg = '#fdfbf4', mark = null, seed = 1 } = {}) {
  const root = group(p), map = image || paint(600, Math.round((600 * h) / w), (c, W, H) => {
    const r = rng(seed); c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = '#17160f'; c.textBaseline = 'top'; let y = 46;
    if (title) { c.font = '800 66px Bricolage'; y += wrap(c, title, 42, y, W - 70, 70, 3) * 70 + 26; }
    for (let i = 0; i < lines && y < H - 40; i++, y += 44) { c.fillStyle = mark === i ? '#ffc629' : '#cfc9bb'; c.fillRect(42, y, (W - 84) * (0.6 + r() * 0.4), 18); }
  });
  box(root, w, h, 0.012, M('#f4efe2', { rough: 0.8 }), 0, 0, 0, 0.004); plane(root, w, h, M('#ffffff', { map, rough: 0.8, env: 0.1 }), 0, 0, 0.008);
  return { root };
}
/** A speech bubble. say('text') redraws it, show(0..1) pops it. */
export function bubble(p, text = '', { w = 1.6, h = 0.7, bg = '#ffffff', fg = '#17160f' } = {}) {
  const root = group(p), c = canvas(1024, Math.round((1024 * h) / w)), t = tex(c), x = c.getContext('2d'); let now = null;
  const say = (s) => { if (s === now) return; now = s; x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, s, c.width * 0.86, c.height * 0.5); x.fillText(s, c.width / 2, c.height * 0.53); t.needsUpdate = true; };
  say(text); const m = M(bg, { rough: 0.6, env: 0.1 }); box(root, w + 0.16, h + 0.14, 0.09, m, 0, 0, 0, 0.16); cyl(root, 0.001, 0.12, 0.3, m, -w * 0.22, -h / 2 - 0.14, 0, Math.PI, 0, -0.3);
  plane(root, w * 0.94, h * 0.9, M('#ffffff', { map: t, rough: 0.6, env: 0.1 }), 0, 0, 0.05);
  return { root, say, show: (k) => { root.visible = k > 0.01; root.scale.setScalar(Math.max(0.01, k)); } };
}

// ---- screens -----------------------------------------------------------------
const screenFace = (image, aspect) => { if (!image) return M('#20242c', { rough: 0.2 }); const t = image.clone(), a = image.image.width / image.image.height; t.repeat.set(Math.min(1, aspect / a), Math.min(1, a / aspect)); t.offset.set((1 - t.repeat.x) / 2, 1 - t.repeat.y); t.needsUpdate = true; const m = new THREE.MeshBasicMaterial({ map: t }); m.toneMapped = false; return m; };
/** A phone, standing upright, screen facing +z, 1.5 m tall by default so it reads as the hero. screen: a texture from picture(). scroll(0..1) moves a tall screenshot. */
export function phone(p, { h = 1.5, screen = null, frame = '#23252b' } = {}) {
  const root = group(p), w = h * 0.485, r = w * 0.13, sw = w * 0.93, sh = h * 0.965;
  const shape = (W, H, R) => { const s = new THREE.Shape(); s.moveTo(-W / 2 + R, -H / 2); s.lineTo(W / 2 - R, -H / 2); s.absarc(W / 2 - R, -H / 2 + R, R, -Math.PI / 2, 0); s.lineTo(W / 2, H / 2 - R); s.absarc(W / 2 - R, H / 2 - R, R, 0, Math.PI / 2); s.lineTo(-W / 2 + R, H / 2); s.absarc(-W / 2 + R, H / 2 - R, R, Math.PI / 2, Math.PI); s.lineTo(-W / 2, -H / 2 + R); s.absarc(-W / 2 + R, -H / 2 + R, R, Math.PI, Math.PI * 1.5); return s; };
  const body = new THREE.ExtrudeGeometry(shape(w, h, r), { depth: w * 0.07, bevelEnabled: true, bevelSize: w * 0.014, bevelThickness: w * 0.014, bevelSegments: 4, curveSegments: 20 }); add(root, body, M(frame, { rough: 0.3, metal: 0.8, env: 1 }), 0, 0, -w * 0.07);
  const g = new THREE.ShapeGeometry(shape(sw, sh, r * 0.82), 20), pos = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sh + 0.5);
  const face = screenFace(screen, sw / sh), s = add(root, g, face, 0, 0, w * 0.0175); s.castShadow = false;
  return { root, scroll: (k) => { const m = face.map; if (m) m.offset.y = (1 - m.repeat.y) * (1 - clamp(k)); }, setScreen: (t) => { s.material = screenFace(t, sw / sh); } };
}
/** An open laptop on its base, screen facing +z. */
export function laptop(p, { w = 1.1, screen = null, color = '#b9bdc4' } = {}) {
  const root = group(p), metal = M(color, { rough: 0.35, metal: 0.7, env: 0.8 }), h = w * 0.64;
  box(root, w, 0.035, w * 0.68, metal, 0, 0.018, 0, 0.015); box(root, w * 0.86, 0.006, w * 0.28, M('#2a2d34', { rough: 0.6 }), 0, 0.038, -w * 0.08, 0.002);
  const lid = group(root, 0, 0.03, -w * 0.33); lid.rotation.x = -0.22; box(lid, w, h, 0.025, metal, 0, h / 2, 0, 0.012); const s = plane(lid, w * 0.95, h * 0.93, screenFace(screen, (w * 0.95) / (h * 0.93)), 0, h / 2, 0.015); s.castShadow = false;
  return { root, lid, setScreen: (t) => { s.material = screenFace(t, (w * 0.95) / (h * 0.93)); } };
}

// ---- furniture and small things ------------------------------------------------
export function desk(p, { w = 1.8, h = 0.78, d = 0.8, color = '#a8703f' } = {}) { const root = group(p), t = wood({ base: color, dark: shade(color, 0.6), light: shade(color, 1.25) }), m = M('#ffffff', { map: t.map, rep: [1, 0.5], rough: 0.5 }); box(root, w, 0.07, d, m, 0, h - 0.035, 0, 0.02); for (const x of [-1, 1]) for (const z of [-1, 1]) box(root, 0.08, h - 0.07, 0.08, m, x * (w / 2 - 0.1), (h - 0.07) / 2, z * (d / 2 - 0.1), 0.015); return { root, top: h }; }
/** A bookcase. Every book is in books[], in reading order, so one can slide out or light up. */
export function shelf(p, { w = 2, h = 2.4, d = 0.36, rows = 4, perRow = 12, color = '#7a4a2a', seed = 3, palette = ['#c8452e', '#1f6f78', '#e2b04a', '#4a5fa8', '#e9e0cd', '#3d7d4f'] } = {}) {
  const root = group(p), m = M(color, { rough: 0.6 }), r = rng(seed), books = [];
  for (const s of [-1, 1]) box(root, 0.06, h, d, m, s * (w / 2 - 0.03), h / 2, 0, 0.01); box(root, w, h, 0.03, M(shade(color, 0.6), { rough: 0.8 }), 0, h / 2, -d / 2, 0);
  for (let j = 0; j <= rows; j++) box(root, w, 0.05, d, m, 0, (h - 0.05) * (1 - j / rows) + 0.025, 0, 0.01);
  const gap = (h - 0.05) / rows, bw = (w - 0.2) / perRow;
  for (let j = 0; j < rows; j++) for (let i = 0; i < perRow; i++) { const H = gap * (0.62 + r() * 0.2), b = box(root, bw * 0.86, H, d * 0.72, M(palette[Math.floor(r() * palette.length)], { rough: 0.7 }), -w / 2 + 0.1 + bw * (i + 0.5), (h - 0.05) * (1 - (j + 1) / rows) + 0.05 + H / 2, 0.02, 0.012); books.push(b); }
  return { root, books };
}
export function crate(p, { s = 0.7, color = '#b98a52' } = {}) { const root = group(p), t = wood({ base: color, dark: shade(color, 0.6), light: shade(color, 1.2), planks: 4 }), m = M('#ffffff', { map: t.map, rough: 0.8 }), e = M(shade(color, 0.75), { rough: 0.8 }); box(root, s * 0.94, s * 0.94, s * 0.94, m, 0, s / 2, 0, 0.01); for (const a of [-1, 1]) for (const b of [-1, 1]) { box(root, s, s * 0.1, s * 0.1, e, 0, s / 2 + a * s * 0.45, b * s * 0.45, 0.01); box(root, s * 0.1, s, s * 0.1, e, a * s * 0.45, s / 2, b * s * 0.45, 0.01); box(root, s * 0.1, s * 0.1, s, e, a * s * 0.45, s / 2 + b * s * 0.45, 0, 0.01); } return { root }; }
/** A big push button on a stand. press(0..1) */
export function button(p, { text = 'PUSH', color = '#e0402f', h = 0.9 } = {}) { const root = group(p); cyl(root, 0.4, 0.46, h, M('#2b2d35', { rough: 0.5 }), 0, h / 2, 0); cyl(root, 0.44, 0.44, 0.08, M('#d9dbe0', { rough: 0.3, metal: 0.8 }), 0, h + 0.03, 0); const cap = group(root, 0, h + 0.08, 0), d = sph(cap, 0.34, M(color, { rough: 0.25, env: 0.7 }), 0, 0, 0); d.scale.y = 0.6; const s = sign(root, text, { w: 0.6, h: 0.2, frame: null }); s.root.position.set(0, h * 0.55, 0.43); return { root, press: (k) => { cap.position.y = h + 0.08 - 0.11 * clamp(k); } }; }
export function plant(p, { h = 1, pot = '#c9704a', leaf = '#3f8a4f' } = {}) { const root = group(p), r = rng(7), m = M(leaf, { rough: 0.7 }); cyl(root, h * 0.2, h * 0.15, h * 0.3, M(pot, { rough: 0.8 }), 0, h * 0.15, 0); for (let i = 0; i < 11; i++) { const a = i * 2.4, o = group(root, 0, h * 0.3, 0); o.rotation.set(0, a, 0); const l = sph(o, 1, m, 0, h * (0.26 + r() * 0.14), h * 0.13); l.scale.set(h * 0.05, h * 0.3, h * 0.02); l.rotation.x = 0.35 + r() * 0.3; } return { root }; }
export function lamp(p, { h = 3, color = '#ffd08a', power = 12 } = {}) { const root = group(p), m = M('#23262e', { rough: 0.5 }); cyl(root, 0.045, 0.07, h, m, 0, h / 2, 0); cyl(root, 0.18, 0.2, 0.08, m, 0, 0.04, 0); sph(root, 0.16, glow(color, 2.4), 0, h + 0.1, 0).castShadow = false; const l = new THREE.PointLight(color, power, 12, 1.7); l.position.set(0, h, 0.35); root.add(l); return { root, light: l }; }
export function tree(p, { h = 3, leaf = '#5d9a4c', trunk = '#7a5233' } = {}) { const root = group(p), m = M(leaf, { rough: 0.9, env: 0.1 }); cyl(root, h * 0.035, h * 0.05, h * 0.5, M(trunk, { rough: 0.9 }), 0, h * 0.25, 0); for (const [x, y, z, r] of [[0, 0.72, 0, 0.24], [-0.16, 0.6, 0.06, 0.17], [0.17, 0.62, -0.03, 0.18], [0.03, 0.88, 0.02, 0.15]]) sph(root, 1, m, x * h, y * h, z * h).scale.setScalar(r * h); return { root }; }
/** A red marker ring drawn around something, flat on the xy plane. draw(0..1) */
export function ring(p, { r = 0.4, color = '#e8321f' } = {}) { const root = group(p), g = new THREE.TorusGeometry(r, r * 0.055, 10, 90, Math.PI * 2.08), n = g.index.count, o = add(root, g, M(color, { rough: 0.6, emissive: color, ei: 0.35 })); o.castShadow = false; o.scale.y = 0.92; return { root, draw: (k) => { root.visible = k > 0; /* index runs tube-first, so hide by scale of arc */ o.geometry.setDrawRange(0, n); o.rotation.z = -1.2 * (1 - clamp(k)); o.scale.set(lerp(1.5, 1, clamp(k)), lerp(1.4, 0.92, clamp(k)), 1); } }; }
/** A thought or status mark over a head: '?', '!', '✓', '×'. show(0..1) */
export function mark(p, text = '?', { color = '#ffc629', s = 0.4 } = {}) { const root = group(p), map = paint(256, 256, (c) => { c.font = '800 220px Bricolage'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 26; c.strokeStyle = '#14130d'; c.strokeText(text, 128, 138); c.fillStyle = color; c.fillText(text, 128, 138); }); const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }); plane(root, s, s, m, 0, 0, 0).castShadow = false; return { root, show: (k) => { root.visible = k > 0.01; root.scale.setScalar(Math.max(0.01, k)); } }; }

// ---- motion helpers -------------------------------------------------------------
/** Height of something that falls from h and lands at time t1, with two small bounces. drop(t, t1, 3) */
export const drop = (t, t1, h = 3, fall = 0.35) => (t < t1 ? h * (1 - easeIn((t - t1 + fall) / fall)) : h * 0.08 * Math.abs(Math.sin(Math.min(1, (t - t1) / 0.36) * Math.PI * 2)) * (1 - clamp((t - t1) / 0.36)));
/** Walks a person() or buddy() from a to b between two times, facing the way it goes. a and b are [x, z]. */
export function walkTo(who, t, t0, t1, a, b, steps = 2.2) { const k = clamp((t - t0) / (t1 - t0)), x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), dist = Math.hypot(b[0] - a[0], b[1] - a[1]); const moving = k > 0 && k < 1; who.at(x, z, Math.atan2(b[0] - a[0], b[1] - a[1])); who.walk(moving ? k * dist * steps * Math.PI : 0, moving ? 0.6 : 0); return k; }
/** Scatters n small flat pieces from a point. Call update(seconds since the start). */
export function confetti(p, { n = 60, colors = ['#ffc629', '#e8432f', '#2f7dd1', '#39a85b', '#ffffff'], seed = 2 } = {}) { const root = group(p), r = rng(seed), bits = [...Array(n)].map((_, i) => ({ o: box(root, 0.1, 0.065, 0.008, M(colors[i % colors.length], { rough: 0.7 }), 0, 0, 0, 0), v: [(r() - 0.5) * 4, 2.6 + r() * 2.8, (r() - 0.3) * 2.4], s: r() * 9 })); return { root, update: (t) => { root.visible = t > 0 && t < 3; for (const { o, v, s } of bits) { const d = (1 - Math.exp(-1.6 * t)) / 1.6; o.position.set(v[0] * d, v[1] * d - 1.5 * t * t * 0.6, v[2] * d); o.rotation.set(s + t * 7, s * 2 + t * 5, s); } } }; }
