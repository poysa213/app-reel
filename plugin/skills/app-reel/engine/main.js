// The renderer: loads /reel/reel.js and draws any moment of it. window.setT(seconds) paints one finished frame.
// Each frame is the average of N samples, which gives real soft shadows, lens blur, motion blur and clean edges.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ENV, M, initMats, finishMaterials, plane, box, group, clamp, smooth, seg, back } from './kit.js';
import { canvas, tex, rng, noiseOver } from './textures.js';
import { WORDS, FPS, DUR } from './timing.js';

const LOOKS = {
  day: { sky: '#a9d8f5', fog: ['#cfe8f5', 30, 95], key: ['#fff0d2', 3.1], dome: ['#cfe2ff', 1.1], rim: ['#ffffff', 0.7], amb: ['#dcecff', '#b9a98c', 0.95], ground: '#b9b2a2', wet: false },
  night: { sky: '#0d1230', fog: ['#141a40', 22, 75], key: ['#ffe2bd', 2.1], dome: ['#a9bcff', 1.0], rim: ['#39c4ff', 1.5], amb: ['#8ea2ff', '#3a3560', 0.85], ground: '#3a4060', wet: true },
  studio: { sky: '#f2c14b', fog: null, key: ['#fff4e0', 3.0], dome: ['#ffffff', 1.1], rim: ['#ffffff', 0.8], amb: ['#ffffff', '#d9c9a8', 1.0], ground: null, wet: false },
  dark: { sky: '#07080d', fog: ['#07080d', 9, 34], key: ['#ffe6c2', 2.4], dome: ['#8fa4d8', 0.45], rim: ['#7fb4ff', 1.6], amb: ['#6d7a9c', '#1c1a18', 0.35], ground: '#2b2d38', wet: true },
};

await Promise.all(['Bricolage', 'Geist'].map((f) => document.fonts.load(`800 40px ${f}`)));
await document.fonts.ready;
const reel = (await import('/reel/reel.js')).default;
const look = { ...LOOKS[reel.look || 'day'], ...reel.lookOptions };

// ---- shots: hard cuts, each with its own little camera move
const shots = reel.shots.map((s, i) => ({ ...s, i, e: i + 1 < reel.shots.length ? reel.shots[i + 1].t : DUR + 0.01 }));
if (Math.abs(shots[0].t) > 0.001) throw new Error('The first shot must start at t: 0');
shots.forEach((s) => {
  if (!(s.e > s.t + 0.2)) throw new Error(`Shot "${s.id}" lasts ${(s.e - s.t).toFixed(2)} s. Shots must be in order and at least 0.2 s long.`);
  if (!s.cam?.length) throw new Error(`Shot "${s.id}" has no cam`);
});
const shotAt = (t) => shots.findLast((s) => t >= s.t - 1e-6) || shots[0];

function cameraAt(t, s) {
  const u = clamp((t - s.t) / (s.e - s.t));
  const keys = s.cam.map((k, i) => ({ yaw: 0, pitch: 3, w: 4, ...k, u: k.u ?? (s.cam.length > 1 ? i / (s.cam.length - 1) : 0) }));
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1].u) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  let v = b.u > a.u ? clamp((u - a.u) / (b.u - a.u)) : 0;
  v = keys.length === 2 ? 1 - (1 - v) ** 1.7 : smooth(v);
  const mix = (x, y) => x + (y - x) * v;
  const shake = (reel.shakes || []).reduce((y, [t0, g = 0.06]) => (t > t0 && t < s.e && t0 >= s.t - 0.05 ? y + g * Math.exp(-(t - t0) * 9) * Math.sin((t - t0) * 36) : y), 0);
  return { x: mix(a.at[0], b.at[0]), y: mix(a.at[1], b.at[1]) + shake, z: mix(a.at[2], b.at[2]), w: mix(a.w, b.w), yaw: (mix(a.yaw, b.yaw) * Math.PI) / 180, pitch: (mix(a.pitch, b.pitch) * Math.PI) / 180, blur: s.blur ?? 1.6, u };
}

// ---- renderer and world
const q = new URLSearchParams(location.search), W = 1080, H = 1920, N = +(q.get('n') || 20);
const R = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setSize(W, H, false);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.NoToneMapping;
R.localClippingEnabled = true;
ENV.map = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.03).texture;

const S = new THREE.Scene(), SKY = new THREE.Color(look.sky), world = group(S);
if (look.fog) S.fog = new THREE.Fog(...look.fog);
initMats();
const ground = group(S);
if (look.ground) {
  const gc = canvas(1024, 1024), c = gc.getContext('2d');
  c.fillStyle = '#d9d9d9'; c.fillRect(0, 0, 1024, 1024);
  const grit = tex(noiseOver(gc, 34, 8), { repeat: true });
  const opt = { rough: look.wet ? 0.62 : 0.92, env: look.wet ? 0.12 : 0.1, map: grit, rep: [50, 50] };
  if (look.wet) {
    const p = canvas(1024, 1024), x = p.getContext('2d'), r = rng(4);
    x.fillStyle = '#e2e2e2'; x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 70; i++) {
      const X = r() * 1024, Y = r() * 1024, d = 40 + r() * 130;
      for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) {
        const g = x.createRadialGradient(X + dx, Y + dy, 0, X + dx, Y + dy, d);
        g.addColorStop(0, 'rgba(120,120,120,.85)'); g.addColorStop(0.7, 'rgba(140,140,140,.6)'); g.addColorStop(1, 'rgba(170,170,170,0)');
        x.fillStyle = g; x.beginPath(); x.ellipse(X + dx, Y + dy, d * 1.5, d * 0.7, 0, 0, 7); x.fill();
      }
    }
    const alpha = tex(p, { repeat: true, srgb: false });
    alpha.repeat.set(48, 48);
    Object.assign(opt, { transparent: true, opacity: 1 });
    const m = M(look.ground, opt); m.alphaMap = alpha;
    plane(ground, 600, 600, m, 0, 0, 0, -Math.PI / 2).castShadow = false;
  } else plane(ground, 600, 600, M(look.ground, opt), 0, 0, 0, -Math.PI / 2).castShadow = false;
}

const C = new THREE.PerspectiveCamera(52, W / H, 0.1, 200), TAN = (Math.tan((26 * Math.PI) / 180) * W) / H;
const sun = ([color]) => {
  const l = new THREE.DirectionalLight(color, 1);
  l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.04; l.shadow.radius = 2;
  world.add(l, l.target);
  return l;
};
const key = sun(look.key), dome = sun(look.dome), rim = new THREE.DirectionalLight(look.rim[0], 1), amb = new THREE.HemisphereLight(look.amb[0], look.amb[1], 1);
world.add(rim, rim.target, amb);

/** Shared with reel.draw(): set state.dark (0..1) to dim the room, state.flash (0..1) for a camera flash. */
const state = { dark: 0, flash: 0 };
await reel.build({ world, state, scene: S, renderer: R });
finishMaterials();

// ---- sampling. The same low-discrepancy set in every frame, so nothing flickers.
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const SAMPLES = [...Array(N)].map((_, i) => ({ px: halton(i + 1, 2) - 0.5, py: halton(i + 1, 3) - 0.5, la: halton(i + 1, 5) * 6.2832, lr: Math.sqrt(halton(i + 1, 7)), da: i * 2.399963, dr: Math.sqrt((i + 0.5) / N), ts: ((i * 7) % N + 0.5) / N - 0.5 }));
const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const rt = new THREE.WebGLRenderTarget(W, H, half), acc = new THREE.WebGLRenderTarget(W, H, { ...half, type: THREE.FloatType, depthBuffer: false });
const b1 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { ...half, depthBuffer: false }), b2 = b1.clone();

// ---- full-screen passes: add a sample, bloom, grade
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), quadS = new THREE.Scene(), quadC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
quad.frustumCulled = false; quadS.add(quad);
const shader = (fragmentShader, uniforms, more = {}) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more });
const mAdd = shader('uniform sampler2D a;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(a,u).rgb,vec3(12.))*k,1.);}', { a: { value: rt.texture }, k: { value: 1 / N } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
const mBright = shader('uniform sampler2D a;void main(){vec3 c=texture2D(a,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.3,3.2,l),1.);}', { a: { value: acc.texture } });
const mBlur = shader('uniform sampler2D a;uniform vec2 d;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-14;i<=14;i++){float g=exp(-float(i*i)/70.);s+=texture2D(a,u+d*float(i)).rgb*g;w+=g;}gl_FragColor=vec4(s/w,1.);}', { a: { value: null }, d: { value: new THREE.Vector2() } });
const mGrade = shader(`uniform sampler2D a,b;uniform float tm;
vec3 neutral(vec3 c){float s=.76,d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float q=1.-s;float n=1.-q*q/(p+q-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+tm)*43758.5453);}
void main(){vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*.34;vec2 v=u-.5;c*=1.-.5*dot(v,v);c=neutral(max(c,0.));c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c=mix(c,c*c*(3.-2.*c),.16);c+=(h(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(c,1.);}`, { a: { value: acc.texture }, b: { value: b1.texture }, tm: { value: 0 } });
const pass = (m, target, clear = true) => { quad.material = m; R.setRenderTarget(target); R.autoClear = clear; R.render(quadS, quadC); R.autoClear = true; };

// ---- one sample
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function place(c, s) {
  const d = c.w / (2 * TAN), focus = V(c.x, c.y, c.z);
  C.position.copy(focus).addScaledVector(V(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)), d);
  C.up.set(0, 1, 0); C.lookAt(focus);
  C.near = Math.max(0.05, d * 0.04); C.far = d + 160;
  C.updateProjectionMatrix(); C.updateMatrixWorld();
  // lens blur: slide the camera on a disc and skew the view so the focus plane stays put
  const ap = d * 0.0032 * Math.min(1, 6 / c.w) * c.blur, lx = Math.cos(s.la) * s.lr * ap, ly = Math.sin(s.la) * s.lr * ap, e = C.projectionMatrix.elements;
  C.translateX(lx); C.translateY(ly); C.updateMatrixWorld();
  e[8] += (-lx / d) * e[0] + (s.px * 2) / W; e[9] += (-ly / d) * e[5] + (s.py * 2) / H;
  C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
  // lights follow the camera, and wander a little per sample for soft shadows
  const ext = Math.max(c.w * 1.25, 5), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
  const aim = (l, x, y, z) => {
    l.target.position.copy(focus); l.position.copy(focus).addScaledVector(V(x * cy + z * sy, y, -x * sy + z * cy).normalize(), 24);
    const k = l.shadow?.camera;
    if (k && l.castShadow) { k.left = k.bottom = -ext; k.right = k.top = ext; k.near = 1; k.far = 60; k.updateProjectionMatrix(); }
  };
  const r = s.dr, a = s.da, dim = 1 - 0.65 * state.dark;
  aim(key, -0.75 + 0.12 * Math.cos(a) * r, 0.95 + 0.12 * Math.sin(a) * r, 0.95);
  aim(dome, 0.5 + 1.4 * r * Math.cos(a), 0.7 + 0.95 * r * Math.sin(a) * 0.85, 1);
  aim(rim, 0.9, 0.7, -0.9);
  key.intensity = look.key[1] * (1 + 2.4 * state.flash) * (1 - 0.75 * state.dark);
  dome.intensity = look.dome[1] * (1 + 2.4 * state.flash) * dim;
  rim.intensity = look.rim[1]; amb.intensity = look.amb[2] * dim;
}
function sample(c, s) {
  place(c, s);
  R.setRenderTarget(rt);
  if (!look.wet) { S.background = SKY; R.render(S, C); return; }
  // wet ground: draw the world upside down first, then the real one under a see-through floor
  ground.visible = false;
  world.scale.set(1, -1, 1); world.rotation.set(0.022 * Math.cos(a1(s)) * s.dr, 0, 0.012 * Math.sin(a1(s)) * s.dr);
  const o = V(c.x, 0, c.z); world.position.copy(o).sub(o.clone().applyEuler(world.rotation));
  S.background = SKY; R.render(S, C);
  ground.visible = true; world.scale.set(1, 1, 1); world.rotation.set(0, 0, 0); world.position.set(0, 0, 0);
  S.background = null; R.autoClear = false; R.clearDepth(); R.render(S, C); R.autoClear = true;
}
const a1 = (s) => s.da * 1.7;

// ---- captions: one word at a time, in step with the voice
const cap = document.getElementById('cap'), note = document.getElementById('note');
const loud = new Set((reel.highlight || []).map((w) => w.toLowerCase()));
function captions(t, shot) {
  const w = WORDS.findLast((o) => t >= o.s - 0.02);
  // a word never stays on into the next picture
  if (w && t < w.e + 0.28 && w.e > shot.t + 0.04 && shot.caption !== false) {
    const s = w.w.replace(/[.,?!:;"“”]/g, '');
    cap.textContent = s[0].toUpperCase() + s.slice(1);
    cap.style.color = loud.has(w.k) ? reel.accent || '#FFC629' : '#fff';
    cap.style.top = (shot.caption ?? 1225) + 'px';
    cap.style.opacity = 1;
    cap.style.transform = `scale(${0.78 + 0.22 * back(w.s < 0.03 ? 1 : seg(t, w.s - 0.02, w.s + 0.09))})`;
  } else cap.style.opacity = 0;
  const n = (reel.notes || []).findLast((o) => t >= o.t && t < (o.until ?? DUR + 1));
  note.style.opacity = n ? Math.min(1, seg(t, n.t, n.t + 0.12) + (n.t === 0)) : 0;
  if (n) { note.textContent = n.text; note.style.top = (n.top ?? 130) + 'px'; note.style.transform = `scale(${0.8 + 0.2 * back(seg(t, n.t, n.t + 0.24))})`; if (n.solo !== false) cap.style.opacity = 0; }
}

window.setT = (t) => {
  const shot = shotAt(t + 1e-4);
  R.setRenderTarget(acc); R.setClearColor(0, 0); R.clear();
  for (const s of SAMPLES) {
    const tt = clamp(t + (s.ts * 0.55) / FPS, shot.t, Math.min(DUR, shot.e - 1e-4)), c = cameraAt(tt, shot);
    state.dark = state.flash = 0;
    reel.draw(tt, shot, c.u);
    sample(c, s); pass(mAdd, acc, false);
  }
  pass(mBright, b1);
  for (const k of [1, 2.4]) {
    mBlur.uniforms.a.value = b1.texture; mBlur.uniforms.d.value.set(k / (W >> 2), 0); pass(mBlur, b2);
    mBlur.uniforms.a.value = b2.texture; mBlur.uniforms.d.value.set(0, k / (H >> 2)); pass(mBlur, b1);
  }
  mGrade.uniforms.tm.value = (Math.round(t * FPS) % 97) * 0.37;
  pass(mGrade, null);
  captions(t, shot);
  const gl = R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // wait for the GPU
};
/** What the sound mixer and the checks need to know about the reel. */
window.reelInfo = () => ({ fps: FPS, dur: DUR, shots: shots.map(({ id, t, e }) => ({ id, t, e })), cues: reel.cues || [], music: reel.music || [], productAt: reel.productAt ?? null, triangles: R.info.render.triangles });
window.ready = true;
