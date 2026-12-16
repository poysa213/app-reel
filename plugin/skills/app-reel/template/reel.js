// The smallest reel that works. Replace the story; keep the shape. Everything you can use is in references/engine.md.
import { at, seg, smooth, back, lerp, person, buddy, crate, drop } from 'app-reel';

const T = { open: at('open'), box: at('box'), something: at('something'), and: at('and'), out: at('out') };
let you, thing, box;

export default {
  look: 'studio',
  accent: '#ffffff',
  highlight: ['inside', 'out'],
  productAt: null, // the second the app first appears, for example: at('myapp') - 0.1
  shots: [
    { id: 'wait', t: 0, cam: [{ at: [0, 1.2, 0], w: 3.4, yaw: 14, pitch: 6 }, { at: [0, 1.1, 0.2], w: 2.6, yaw: 6, pitch: 6 }] },
    { id: 'peek', t: T.something - 0.2, cam: [{ at: [0.1, 1, 0.6], w: 2, yaw: -16, pitch: 12 }, { at: [0.1, 1.1, 0.6], w: 1.6, yaw: -8, pitch: 10 }], blur: 3 },
    { id: 'out', t: T.and - 0.15, cam: [{ at: [0.2, 1.2, 0.5], w: 3.6, yaw: 6, pitch: 5 }, { at: [0.2, 1.2, 0.5], w: 3, yaw: 0, pitch: 5 }] },
  ],
  shakes: [[T.out, 0.05]],
  build({ world }) {
    you = person(world, { skin: '#8a5636', top: '#2f7dd1', hs: 'bun', fem: true });
    thing = buddy(world, { size: [0.5, 0.5, 0.4], color: '#e0402f', shape: 'ball' });
    box = crate(world, { s: 0.9 }); box.root.position.set(0.1, 0, 0.6);
  },
  draw(t, shot) {
    for (const p of [you, thing]) { p.rest(); p.root.visible = false; }
    if (shot.id === 'wait') { you.at(-0.1, -0.2); you.look(0.1, 0.45); you.hand(1, 0.3, 1.1, 0.4); you.hand(-1, -0.3, 1.1, 0.4); you.F({ smile: 0.6, ly: -0.8 }); }
    if (shot.id === 'peek') { const k = back(seg(t, T.something, T.something + 0.3)); thing.at(0.1, 0.6, 0, lerp(0.1, 0.9, k)); thing.F({ open: 1.1, lx: Math.sin(t * 6) }); }
    if (shot.id === 'out') { const k = smooth(seg(t, T.out - 0.2, T.out + 0.1)); thing.at(0.1 + k * 0.8, 0.6, 0, t > T.out ? drop(t, T.out + 0.25, 1) : 0.9); thing.F({ grin: 1 }); you.at(-0.75, -0.1, 0.4); you.lean(-0.15 * k); you.F({ ooo: k, lift: k }); you.hand(1, 0.5, 1.5, 0.3); }
  },
  cues: [{ t: T.something, s: 'pop' }, { t: T.out, s: 'whoosh' }, { t: T.out + 0.25, s: 'hit', g: 0.7 }],
  music: [{ style: 'bounce' }],
};
