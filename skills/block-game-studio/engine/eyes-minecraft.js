// Minecraft eyes: the pixels painted on the skin stay exactly as they are. They can blink, close to a thin lash line, and shine white. Only that line and the mouth are drawn, so the character can still act.
import { makeEyes } from './eyes.js';
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Finds the painted eyes on the front of the head (x 8..15, y 8..15): white pixels and the coloured one next to them. Returns the pixels of each row from the top, or [] when the skin has no eyes like that. */
export function findEyes(at, skin) {
  const white = (x, y) => { const p = at(x, y); return Math.min(p[0], p[1], p[2]) > 200 && Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]) < 26 && far(p, skin) > 32; }, rows = [];
  for (let y = 10; y < 15; y++) { const px = new Set(); for (const s of [0, 1]) { const X = i => s ? 15 - i : 8 + i; for (let i = 0; i < 4; i++) if (white(X(i), y)) { px.add(X(i)); const n = [i + 1, i - 1].find(j => j >= 0 && j < 4 && !white(X(j), y) && far(at(X(j), y), skin) > 32); /* the inner side first: on the outer one is often hair */ if (n !== undefined) px.add(X(n)); } } if (px.size) rows.push({ y, px: [...px] }); }
  return rows;
}

/** The mouth goes from the skin (a drawn one takes its place); everything else stays. */
export const mouthless = (at, skin, eyes) => (x, y) => { const p = at(x, y), eye = eyes.some(r => r.y >= y); if (y < 14 || y > 15 || x !== 11 && x !== 12 || eye || far(p, skin) < 28) return p; const X = x < 12 ? 10 : 13, e = eyes.some(r => r.y === y && r.px.includes(X)); return e ? [...skin.slice(0, 3), 255] : at(X, y); }; // the skin or beard beside it

export function makePixelEyes(head, { at, ...o }) {
  const E = makeEyes(head, { ...o, pix: 1 }), rows = findEyes(at, o.skin), set = E.set, right = [...new Set(rows.flatMap(r => r.px.map(x => x > 11 ? x : 23 - x)))]; E.show(true);
  if (rows.length) { const a = Math.min(...right), b = Math.max(...right) + 1, y0 = rows[0].y, low = 15 - rows.at(-1).y, top = 16 - y0, lum = p => (p[0] + p[1] + p[2]) / 3, tufts = [8, 9, 10, 11, 12, 13, 14, 15].map(x => at(x, 9));
    const px = rows[0].px.map(x => at(x, y0 - 1)), lashes = px.every(p => lum(p) < 130 && lum(o.skin) - lum(p) > 40) && px.some(p => tufts.every(h => far(p, h) > 24)); // painted lashes above the eyes: closed eyes cover them too
    E.line.set((a + b) / 2 - 12, low + .4 - Math.max(0, low - 1) * .55 /* high eyes close further down */, (b - a) / 2, 0); E.box.set(low, top, top + (lashes ? 1 : 0), 0); }
  E.set = (L, t, gz) => { E.line.w = L.cu || 0; set.call(E, L, t, gz); }; return E;
}
