// A cloth hood of block pixels. It hangs on the head and frames the face, as tight as a second skin.
import { THREE, PX, rng } from './core.js';
const { abs } = Math;
/** Cells of cloth -> one mesh with only its outer faces. */
function cells(set, tint) {
  const P = [], N = [], C = [], c = new THREE.Color(), has = (x, y, z) => set.has(x + ',' + y + ',' + z), D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const k of set.keys()) { const [x, y, z] = k.split(',').map(Number); c.setRGB(...tint(x, y, z), THREE.SRGBColorSpace);
    for (const d of D) { if (has(x + d[0], y + d[1], z + d[2])) continue; const a = d.findIndex(v => v), u = [0, 0, 0], v = [0, 0, 0]; u[(a + 1) % 3] = .5; v[(a + 2) % 3] = .5; const s = d[a], q = (i, j) => [x + .5 + d[0] * .5 + u[0] * i + v[0] * j, y + .5 + d[1] * .5 + u[1] * i + v[1] * j, z + .5 + d[2] * .5 + u[2] * i + v[2] * j], F = s > 0 ? [q(-1, -1), q(1, -1), q(1, 1), q(-1, -1), q(1, 1), q(-1, 1)] : [q(-1, -1), q(1, 1), q(1, -1), q(-1, -1), q(-1, 1), q(1, 1)];
      for (const p of F) { P.push(p[0] * PX, p[1] * PX, p[2] * PX); N.push(...d); C.push(c.r, c.g, c.b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.castShadow = m.receiveShadow = true; m.name = 'cowl'; return m;
}
/** A plain close hood: a box of cloth one pixel thick round the whole head, with an even rim round a square opening, also under the chin. */
export function cowl(f, { col = [33, 37, 54], rim = [36, 40, 56], seed = 5 } = {}) {
  const r = rng(seed), H = new Map(), patch = new Map(), soft = (x, y, z) => { const k = [x >> 1, y, z >> 1].join(); if (!patch.has(k)) patch.set(k, .86 + r() * .26); return patch.get(k); };
  for (let y = -1; y <= 8; y++) for (let z = -5; z <= 4; z++) for (let x = -5; x <= 4; x++) {
    const X = abs(x + .5); if (X < 4 && y >= 0 && y < 8 && z >= -4) continue; // the head and the opening
    if (y < 0 && z < 3) continue; // free of the shoulders
    H.set(x + ',' + y + ',' + z, z === 4 ? 1 : 0); }
  const h = cells(H, (x, y, z) => { const k = soft(x, y, z); return (H.get(x + ',' + y + ',' + z) ? rim : col).map(v => v * k / 255); }); h.scale.set(1.02, 1.01, 1.1); f.head.add(h); return { h };
}
