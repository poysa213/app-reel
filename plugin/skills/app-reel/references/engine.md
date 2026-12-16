# The scene file

`reel.js` is one module. It imports from `app-reel` and exports the reel. `examples/library/reel.js` in the repository is a complete one; `template/reel.js` is the smallest one.

Units are metres, y is up, characters face +z, and the camera looks from +z. A person is 1.9 m tall.

```js
import { at, seg, back, lerp, person, buddy, room, desk } from 'app-reel';
const T = { door: at('door'), runs: at('runs', 2) }; // second "runs" in the script
let you;

export default {
  look: 'day',                 // 'day' | 'night' (wet ground) | 'studio' (flat colour) | 'dark' (wet ground)
  lookOptions: {},             // override sky, ground, wet, ... e.g. { sky: '#ffd9c2' }
  accent: '#FFC629',           // colour of highlighted caption words: use the app's own colour
  highlight: ['door'],         // the words that carry the story, 4 to 8 in all
  productAt: T.app - 0.1,      // second at which the app first appears; check.mjs reads it
  shots: [ { id: 'open', t: 0, cam: [ {...}, {...} ], blur: 3, caption: 1225 } ],
  shakes: [[T.door, 0.05]],    // [second, strength]
  notes: [{ t: T.link, text: 'Link in bio', top: 130 }],
  build({ world, state, scene, renderer }) { you = person(world, { skin: '#c98b62', top: '#2f7dd1' }); },
  draw(t, shot, u) { you.rest(); you.root.visible = false; if (shot.id === 'open') you.at(0, 0); },
  cues: [{ t: T.door, s: 'hit', g: 0.8, pan: 0 }],
  music: [{ style: 'bounce', from: 0, to: T.door, g: 1, fadeIn: 0.4, fadeOut: 0.1 }],
};
```

**`at(word, n = 1)`** is the second at which a word is spoken for the nth time. Never type a time by hand: with words, a new voice re-times everything. For words that come up often, name the line of `script.txt` too: `at('you', 1, 8)` is the first "you" in line 8, and `line(8)` is the second that line starts (comment lines do not count). `WORDS`, `DUR` and `FPS` are exported too.

**`build`** runs once; put everything in `world`. It may be `async` (load pictures with `await picture('/reel/app/screen.png')`).

**`draw(t, shot, u)`** sets every pose for second `t`; `u` runs 0 to 1 through the shot. It is called many times per frame and out of order, so it must depend on `t` only: no counters, no `Math.random()`. Reset and hide everyone first, then place who is in the shot. `state.dark` (0 to 1) dims the lights and `state.flash` fires a camera flash; both reset every frame.

## Shots

- Hard cuts. A new shot every 1 to 3 seconds, starting 0.15 to 0.3 s before the word it belongs to.
- `cam` is a list of keys the camera eases through: `at` the point it looks at, `w` how many metres wide the picture is **at that point**, `yaw` and `pitch` in degrees, and optionally `u` (when, 0 to 1). The picture is 9:16, so it is 1.78 × `w` tall.
- Always move a little: 10 to 20% in or out, or a few degrees. A still camera looks like a still picture.
- Good widths: whole person 3.6, waist up 1.8, face 1, a hand or object 0.6, two people 3, a street 6.
- `blur` is the lens: 1.6 by default, 3 to 4 for close-ups. The focus is at `at`.
- `caption` is the height of the spoken word in pixels from the top (1225 by default), or `false`. Move it when it covers a face. Keep it between 220 and 1500: the app covers the rest with its own buttons.

## People and things with faces

`person(world, options)`: `skin`, `top`, `pants`, `shoe`, `hair` (colours), `hs` hair style (`short flat bob long bun curly afro bald beanie visor cap`), `hat`, `cut` (`shirt dress coat`), `glasses` (`true` or `'sun'`), `beard`, `fem` (lashes and lips), `blush`, `short` (short sleeves), `w` body width (1), `s` size (1; a child is 0.65).

`buddy(world, options)` is any object with a face, arms and legs, and is often the best character in the reel: `size: [w, h, d]`, `shape` (`box ball coin`), `color`, `limb`, `shoe`, `leg` (length), `round`, `face` (size), `faceY` (0 to 1), `faceColor`, `antenna` (colour), `metal`, or `body(group)` to build its body yourself.

Both have the same methods. Call `rest()` first, every time. (A buddy has no neck: `look` turns its whole body a little.)

| Method | What it does |
|---|---|
| `at(x, z, ry = 0, y = 0)` | stands there and becomes visible; `ry` in radians, `Math.PI` is back to camera |
| `hand(side, x, y, z)` | puts a hand at a point in body space; side 1 is screen right, -1 is left. Shoulder is y 1.33 on a person. Hip (0.27, 0.83, 0.06), wave (0.5, 1.75, 0.15), both on a desk (±0.2, 0.95, 0.45) |
| `look(yaw, pitch)`, `lean(forward, side)` | turns the head, tilts the body |
| `walk(phase)` | legs; easier with `walkTo` |
| `sit(seat = 0.45)` | people only: sits on something that is `seat` metres high, legs forward |
| `legs(false)` | hides the legs, for someone inside a box, a bin or a car |
| `F({...})` | face: `smile` (-1 to 1), `grin` (0 to 1, teeth), `ooo` (0 to 1, open mouth), `open` (eyes), `lx` `ly` (where the eyes look, -1 to 1), `brow` (+ worried, - angry), `lift` (brows up), `lid` (0 to 1, tired) |

`walkTo(who, t, t0, t1, [x, z], [x, z], steps)` walks between two points. `drop(t, t1, height)` returns the height of something that lands at `t1` with a bounce.

To fix something to a head (a hat, a note, a mustache), add it to `who.H`: the head is a ball of radius 0.2, brows sit at y 0.13, and the front of the face is at z 0.17. Use `hs: 'bald'` or `'short'` under your own hat.

Talking is `F({ ooo: Math.abs(Math.sin(t * 11)) * 0.8 })`. Emotions are read from brows and mouth, so push them: use 0.8, not 0.2.

## Places and props

Each takes the parent first, then options, and returns `{ root, ... }`. Move it with `root.position`.

| Prop | Notable options and methods |
|---|---|
| `room` | `w h d color wall ('plaster' 'tiles' 'brick' 'wood') floor`; make `h` large (8+) so the camera never sees over the wall |
| `shop` | `w h color sign awning door`; returns `sign` |
| `sign`, `counter`, `bubble`, `neon` | text boards; `set('...')`, `bubble.say` and `bubble.show(0..1)`, `neon.on(0..1)` |
| `paper` | `title`, `lines`, `image`, `mark` (the line drawn in gold) |
| `phone`, `laptop` | `screen` a texture from `picture()`, cropped to fit; `phone.scroll(0..1)` for a tall screenshot. Use `app/screen.png` first. Store pictures are often posters with a phone drawn inside: look first, and crop to the app itself with ffmpeg. At reel size only big text can be read, so fill the frame with the one part that matters |
| `desk`, `shelf` (`books[]`), `crate`, `button` (`press(0..1)`), `plant`, `lamp`, `tree` | |
| `ring` (`draw(0..1)`), `mark` (`'?' '!' '✓' '×'`, `show(0..1)`), `confetti` (`update(seconds)`) | pointing and celebrating |

Anything else is built from `box(parent, w, h, d, material, x, y, z, round)`, `cyl(parent, rTop, rBottom, h, material, x, y, z)`, `sph`, `tor`, `plane`, `tube(parent, points, radius, material)`, `group(parent, x, y, z)` with `M('#color', { rough, metal, emissive, ei })` or `glow('#color', strength)`. Ten boxes make a recognisable car, oven or cash register. `THREE` is exported for the rest. `label('text')` and `canvas`/`tex` draw your own textures.

Put separate places 40 m apart along x, up to about 250 m from the middle, and cut between them. Give each place its own `group` and show only the one in the shot (`place.visible = shot.id === ...`): big lawns and seas then never overlap. For another kind of ground, lay your own plane a little above y 0.

## Timing helpers

`seg(t, a, b)` is 0 before a, 1 after b, and straight in between. Wrap it: `smooth()` eases, `back()` overshoots (things that pop), `easeIn` and `easeOut`. `lerp(a, b, k)` mixes.

## Words on screen

Captions come from the voice on their own. `notes` adds a short line at `top` pixels (2 to 4 words fit on one line). `until` ends it, and `solo: false` keeps the captions on while it shows. Number the steps of anything the viewer can copy ("1. Ask AI"): people save a reel they can use. Keep the note's strip, about 250 to 360 pixels from the top, free of anything that must be read.

For a chat, a list or a page people should read, draw it yourself on a `canvas()`, turn it into a texture with `tex()` and put it on a `plane`. `board()` in `examples/library/reel.js` does this and can change while it plays. Few words, very large.

## Sounds

`hit boom whoosh swish pop blip tick ding bell low clank lock coin sparkle riser fail shutter paper crash steps buzz robot`. One on every cut that matters, `riser` about a second before a reveal. Music: `bounce tension club wonder`. Stop the music for half a second before the turn: silence is the strongest sound you have.

## What to look for in the sheet

- Does each picture say its line with the sound off?
- Is the subject in the middle third and large? Most first tries are too wide.
- Does a caption cover a face, a hand or the text the line is about?
- Is anything cut by the frame, inside something else, floating, or hidden behind a tree or a door?
- Can you see over a wall into the sky?
- Are neighbouring shots different in size or angle?
- Is the first frame odd enough to stop a thumb?
- Is there one colour that only the important thing has?

## When it fails

- `at('x', 2): the narration says "x" 1 time(s)`: the word is not in the script, or not that often.
- `Shot "x" lasts ...`: two shots start too close together or in the wrong order.
- Everything is black or slow: there is no graphics chip. It still works, a lot slower; use `--quality 8`.
