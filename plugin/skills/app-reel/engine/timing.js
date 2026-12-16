// The narration is the clock. Nothing in a reel is timed by hand: every shot, move and sound hangs on a spoken word.
export const FPS = 30;
const timeline = await (await fetch('/reel/timeline.json')).json();
const key = (w) => w.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']/gu, '');

/** Every spoken word: { w: 'Nobody', k: 'nobody', s: start, e: end } */
export const WORDS = timeline.words.map((o) => ({ ...o, k: key(o.w) }));
/** Length of the reel: the narration plus a beat to read the last screen. */
export const DUR = Math.ceil((timeline.dur + 1.3) * FPS) / FPS;

/** Start time of the n-th time a word is said: at('nobody'), at('robot', 2). With a line of script.txt (from 1, comments not counted) it looks in that line only: at('you', 1, 8). */
export function at(word, n = 1, line = null) {
  const hits = WORDS.filter((o) => o.k === key(word) && (line === null || o.l === line));
  if (!hits[n - 1]) throw new Error(`at('${word}', ${n}${line === null ? '' : `, ${line}`}): ${line === null ? 'the narration' : `line ${line}`} says "${word}" ${hits.length} time(s)`);
  return hits[n - 1].s;
}
/** When a line of script.txt starts. */
export function line(n) {
  const w = WORDS.find((o) => o.l === n);
  if (!w) throw new Error(`line(${n}): script.txt has ${WORDS.at(-1).l} lines`);
  return w.s;
}
