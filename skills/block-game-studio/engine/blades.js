// The game's own swords as one solid piece with a closed outline, for fights seen from close by. Grip at the origin, blade along +y, edge along +x, like weapon() in fight.js.
import { THREE, V, mcImage } from './core.js';
export const FORGED = { slim_diamond: 'diamond_sword', slim_netherite: 'netherite_sword' };
export const forged = (name, len) => slim(FORGED[name], len);
/** The game's own sword picture in its own proportions, as one solid piece: as broad for its length as the item in the game. */
function slim(item, L) {
  const d = mcImage('item/' + item), P = [], N = [], C = [], c = new THREE.Color(), R2 = Math.SQRT2, cells = [], at = (x, y) => { const i = (y * 16 + x) * 4; return x >= 0 && y >= 0 && x < 16 && y < 16 && d.data[i + 3] > 100 ? [d.data[i], d.data[i + 1], d.data[i + 2]] : 0; };
  // seen along the blade: a = along, w = across, both in pixels from the fist; the handle keeps its size, only the blade is stretched
  const G = 4.6, TOP = 17.4, s = .054, k = (1.0125 - G * s) / (TOP - G), A = a => a < G ? a * s : G * s + (a - G) * k, W = (a, w) => w * s * (a < G ? .95 : 1.1), T = .034, pt = (x, y) => { const a = (x + y) / R2, w = (x - y) / R2; return [W(a, w), A(a)]; };
  const face = (q, n, col) => { c.setRGB(col[0] / 255, col[1] / 255, col[2] / 255, THREE.SRGBColorSpace); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(q[i][0] * L, q[i][1] * L, q[i][2] * L); N.push(...n); C.push(c.r, c.g, c.b); } };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const col = at(x, y); if (!col) continue; const X = x - 3, Y = 12.5 - y, q = [[X - .5, Y - .5], [X + .5, Y - .5], [X + .5, Y + .5], [X - .5, Y + .5]].map(p => pt(...p)); cells.push(pt(X, Y));
    face(q.map(p => [...p, T]), [0, 0, 1], col); face([...q].reverse().map(p => [...p, -T]), [0, 0, -1], col);
    [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([dx, dy], i) => { if (at(x + dx, y + dy)) return; const p = q[i], r = q[(i + 1) % 4], n = V(r[1] - p[1], p[0] - r[0], 0).normalize(); face([[...p, -T], [...r, -T], [...r, T], [...p, T]], [n.x, n.y, 0], col); }); }
  const geo = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .08 })); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(.01, .01, .01), new THREE.MeshStandardMaterial(), cells.length), M = new THREE.Matrix4(); cells.forEach(([x, y], i) => m.setMatrixAt(i, M.makeTranslation(x * L, y * L, 0))); m.visible = false; m.frustumCulled = false; // never drawn: points for the collision step
  const g = new THREE.Group(), r = new THREE.Group(); r.add(m, mesh); g.add(r); g.userData.tip = V(0, 1.0125 * L, 0); g.userData.base = V(0, .34 * L, 0); return g;
}
