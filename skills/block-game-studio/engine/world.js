// A real landscape: a height field about 2 km wide, meshed in rings of growing block size, that fades into haze before it ends.
import { THREE, PX, clamp, lerp, ss, rng, tex, tintTex, blockMat, plantGeo, plantMat, Voxels } from './core.js';
const hash = (x, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
export const fbm = (x, z, o = 4) => { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x + i * 17.3, z - i * 9.1); n += a; a *= .5; x *= 2.03; z *= 2.03; } return s / n; };
export const ridge = (x, z, o = 5) => { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(noise(x + i * 31.7, z + i * 11.9) * 2 - 1)); n += a; a *= .5; x *= 2.1; z *= 2.1; } return s / n; };

// ---------- wind: plants and leaves move, driven only by film time ----------
export const WIND = { t: { value: 0 }, k: { value: 1 } };
function windy(m, amp, rooted) {
  m.onBeforeCompile = s => { s.uniforms.uT = WIND.t; s.uniforms.uK = WIND.k; s.vertexShader = 'uniform float uT,uK;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 wq=position; \n#ifdef USE_INSTANCING\n wq=(instanceMatrix*vec4(position,1.)).xyz;\n#endif\n float ww=sin(uT*1.6+wq.x*.35+wq.z*.27)+.5*sin(uT*3.7+wq.x*.9-wq.z*.7); transformed.x+=ww*${amp.toFixed(3)}*uK${rooted ? '*position.y' : ''}; transformed.z+=ww*${(amp * .6).toFixed(3)}*uK${rooted ? '*position.y' : ''};`); };
  m.customProgramCacheKey = () => 'wind' + amp + rooted; return m;
}

// ---------- seasons ----------
const LOOK = {
  spring: { grass: [146, 214, 98], leaf: [122, 190, 84], pine: [97, 153, 97], cherry: 0 }, summer: { grass: [122, 192, 78], leaf: [92, 160, 58], pine: [90, 145, 88], cherry: [104, 170, 70] },
  autumn: { grass: [196, 176, 86], leaf: [232, 132, 44], pine: [96, 140, 84], cherry: [236, 112, 58] }, winter: { grass: 0, leaf: [206, 216, 226], pine: [176, 198, 200], cherry: null },
};
export class Land {
  /** H(x,z): top surface height. top(x,z,h): block on top ('grass' 'path' 'sand' 'stone' 'snow' 'field'). center: where the finest blocks are. */
  constructor(S, { H, top, center = [0, 0], near = 144, rings, mats = {} }) {
    this.S = S; this.H = H; this.g = new THREE.Group(); this.g.name = 'land'; this.g.userData.vox = { has: (x, y, z) => { const h = H(x, z); return y < h && y >= h - 5; } }; S.add(this.g);
    const M = (n, o = {}) => new THREE.MeshStandardMaterial({ map: tex(n), vertexColors: true, roughness: 1, ...o });
    this.mat = { grass: M('grassTop'), side: M('grassSide'), dirt: M('dirt'), stone: M('stone'), sand: M('sand'), path: M('dirt_path_top'), snow: M('snow'), field: M('farmland_moist') }; for (const n in mats) this.mat[n] = M(mats[n]); // further block tops: { name: texture }
    const [cx, cz] = center, big = rings || [[near, 1, 48], [336, 2, 96], [1008, 6, 336]]; let inner = 0;
    for (const [R, s, C] of big) { for (let x = -R; x < R; x += C) for (let z = -R; z < R; z += C) { if (x >= -inner && x + C <= inner && z >= -inner && z + C <= inner) continue; this.chunk(cx + x, cz + z, C, s, top); } inner = R; }
    this.cache = {};
  }
  chunk(x0, z0, C, s, top) {
    const n = C / s, w = n + 2, h = new Float32Array(w * w), B = {}, { H } = this;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) h[j * w + i] = H(x0 + (i - 1) * s + (s >> 1), z0 + (j - 1) * s + (s >> 1));
    const quad = (m, P, N, U, L) => { const b = B[m] ??= { p: [], n: [], u: [], c: [], i: [] }, k = b.p.length / 3; for (let q = 0; q < 4; q++) { b.p.push(...P[q]); b.n.push(...N); b.u.push(...U[q]); b.c.push(L[q], L[q], L[q]); } L[0] + L[2] >= L[1] + L[3] ? b.i.push(k, k + 1, k + 2, k, k + 2, k + 3) : b.i.push(k + 1, k + 2, k + 3, k + 1, k + 3, k); };
    for (let j = 1; j <= n; j++) for (let i = 1; i <= n; i++) {
      const y = h[j * w + i], x = x0 + (i - 1) * s, z = z0 + (j - 1) * s, up = (a, b) => h[(j + b) * w + i + a] > y ? 1 : 0, ao = (a, b) => [1, .82, .68, .56][up(a, 0) + up(0, b) + up(a, b)], t = top(x + (s >> 1), z + (s >> 1), y), u = x - x0, v = z - z0;
      const L = s < 3 ? [ao(-1, 1), ao(1, 1), ao(1, -1), ao(-1, -1)] : [1, 1, 1, 1];
      quad(t, [[x, y, z + s], [x + s, y, z + s], [x + s, y, z], [x, y, z]], [0, 1, 0], [[u, -v - s], [u + s, -v - s], [u + s, -v], [u, -v]], L);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const edge = i + dx < 1 || i + dx > n || j + dz < 1 || j + dz > n; let lo = h[(j + dz) * w + i + dx]; if (edge && s > 1 || edge && Math.abs(x0) + C >= 96) lo = Math.min(lo, y - s * 3); if (lo >= y) continue;
        const A = dx ? [x + (dx > 0 ? s : 0), z + (dx > 0 ? s : 0)] : [x + (dz > 0 ? 0 : s), z + (dz > 0 ? s : 0)], E = dx ? [A[0], A[1] - dx * s] : [A[0] + dz * s, A[1]];
        let a = y; const cap = t === 'grass' || t === 'path' || t === 'field' ? 'side' : t; for (const [m, dep] of [[cap, 1], [t === 'sand' || t === 'stone' || t === 'snow' ? 'stone' : t.startsWith('end') ? t : 'dirt', 3], ['stone', 999]]) { const b = Math.max(lo, a - dep); if (b >= a) break; const l0 = b === lo ? .62 : .9; quad(m, [[A[0], b, A[1]], [E[0], b, E[1]], [E[0], a, E[1]], [A[0], a, A[1]]], [dx, 0, dz], [[0, b - y], [s, b - y], [s, a - y], [0, a - y]], [l0, l0, .95, .95]); a = b; }
      }
    }
    for (const m in B) { const b = B[m], e = new THREE.BufferGeometry(); for (const [k, d, q] of [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]]) e.setAttribute(k, new THREE.Float32BufferAttribute(d, q)); e.setIndex(b.i); const o = new THREE.Mesh(e, this.mat[m]); o.receiveShadow = true; o.castShadow = s === 1; this.g.add(o); }
  }
  /** Instanced copies grouped in square cells, so cells out of view cost nothing. list: [x,y,z,ry,scale] */
  scatter(parts, list, cell = 64, shadow = true) {
    const G = new THREE.Group(), by = {}, o = new THREE.Object3D(); for (const q of list) (by[Math.floor(q[0] / cell) + ',' + Math.floor(q[2] / cell)] ??= []).push(q);
    for (const k in by) for (const [geo, mat] of parts) { const L = by[k], m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([x, y, z, r = 0, s = 1], i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); m.castShadow = shadow; m.receiveShadow = true; G.add(m); }
    G.name = 'scatter'; this.S.add(G); return G;
  }
  season(n) {
    if (this.now === n) return; this.now = n; const L = LOOK[n], T = (k, f) => this.cache[k] ??= f(), leaf = (c, k) => T('leaf' + k + n, () => tintTex('oak_leaves', c));
    this.mat.grass.map = L.grass ? T('g' + n, () => tintTex('grass_block_top', L.grass)) : tex('snow'); this.mat.side.map = L.grass ? T('s' + n, () => tintTex('grass_block_side_overlay', L.grass, 'grass_block_side')) : tex('grass_block_snow');
    blockMat('leaf').map = leaf(L.leaf, 'o'); blockMat('sleaf').map = T('pine' + n, () => tintTex('spruce_leaves', L.pine)); blockMat('cherry_leaves').map = L.cherry === 0 ? tex('cherry_leaves') : leaf(L.cherry || L.leaf, 'c');
    const g = L.grass ? T('p' + n, () => tintTex('short_grass', L.grass)) : null; if (g) this.grassMat.map = g; this.snow = n === 'winter'; this.mat.path.map = tex(this.snow ? 'snow' : 'dirt_path_top'); for (const k in this.mat) this.mat[k].needsUpdate = false;
  }
  /** Trees everywhere that rule(x,z,h) returns a kind ('oak' 'pine' 'birch'): full models near, simple ones far. */
  plant(rule, near = 170) {
    const r = rng(41), full = {}, low = {}, model = f => f.mesh().children.map(m => [m.geometry, m.material]); windy(blockMat('leaf'), .035, 0); windy(blockMat('sleaf'), .03, 0); windy(blockMat('cherry_leaves'), .04, 0);
    const oak = (h, bark, lf = 'leaf') => { const v = new Voxels(); v.box(0, 0, 0, 0, h - 1, 0, bark); for (let y = h - 3; y <= h + 1; y++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const R = y >= h ? 1.2 : 2.6; if (Math.hypot(a, b) <= R && (a || b || y >= h)) v.set(a, y, b, lf); } return v; };
    const pine = h => { const v = new Voxels(); v.box(0, 0, 0, 0, h - 1, 0, 'slog'); for (let y = 2; y <= h; y++) { const R = y === h ? 0 : [1.1, 2.3, 1.6][(h - y) % 3] * (y > h - 3 ? .7 : 1); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if ((a || b || y === h) && Math.hypot(a, b) <= R) v.set(a, y, b, 'sleaf'); } return v; };
    const F = { oak: [oak(5, 'log'), oak(6, 'log'), oak(7, 'log')], pine: [pine(8), pine(10), pine(12)], birch: [oak(6, 'birch_log'), oak(7, 'birch_log'), oak(8, 'birch_log')], cherry: [oak(5, 'cherry_log', 'cherry_leaves'), oak(6, 'cherry_log', 'cherry_leaves'), oak(7, 'cherry_log', 'cherry_leaves')] }, box = (w, h, y, m) => { const g = new THREE.BoxGeometry(w, h, w); g.translate(.5, y, .5); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * h); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(u.count * 3).fill(.9), 3)); return [g, m]; };
    const Q = { oak: [box(5, 3, 4.5, blockMat('leaf')), box(1, 3, 1.5, blockMat('log'))], pine: [box(4.4, 3, 3.5, blockMat('sleaf')), box(3, 3, 6.5, blockMat('sleaf')), box(1.4, 3, 9.5, blockMat('sleaf'))], birch: [box(4.6, 4, 5.5, blockMat('leaf')), box(1, 4, 2, blockMat('birch_log'))], cherry: [box(5, 3, 4.5, blockMat('cherry_leaves')), box(1, 3, 1.5, blockMat('cherry_log'))] };
    for (let gx = -640; gx < 640; gx += 5) for (let gz = -640; gz < 640; gz += 5) { const x = Math.floor(gx + r() * 5), z = Math.floor(gz + r() * 5), q = r(), h = this.H(x, z), k = rule(x, z, h); if (!k) continue; const d = Math.hypot(x, z - 50); d < near ? (full[k + ',' + Math.floor(q * 3)] ??= []).push([x, h, z]) : (d < 330 || q < .6) && (low[k] ??= []).push([x, h - .2, z, 0, 1 + q * .35]); }
    this.trees = []; for (const k in full) { const [n, i] = k.split(','); this.trees.push(this.scatter(model(F[n][i]), full[k], 64)); } for (const k in low) this.trees.push(this.scatter(Q[k], low[k], 160, false));
  }
  /** Tufts and flowers around the places the camera visits. */
  meadow(spots, rule) {
    this.grassMat = windy(plantMat('short_grass'), .16, 1); const geo = plantGeo(), kinds = [['short_grass', this.grassMat, .30], ['dandelion', windy(plantMat('dandelion'), .1, 1), .012], ['oxeye_daisy', windy(plantMat('oxeye_daisy'), .1, 1), .016], ['cornflower', windy(plantMat('cornflower'), .1, 1), .012]], L = kinds.map(() => []), seen = new Set(), r = rng(9);
    for (const [cx, cz, R] of spots) for (let x = Math.floor(cx - R); x < cx + R; x++) for (let z = Math.floor(cz - R); z < cz + R; z++) { const k = x * 5000 + z; if (seen.has(k)) continue; seen.add(k); let q = r(); const a = r(), b = r(); if (Math.hypot(x - cx, z - cz) > R || !rule(x, z)) continue; q /= .35 + fbm(x / 9, z / 9, 2) * 1.5; for (let i = 0; i < kinds.length; i++) { if (q < kinds[i][2]) { L[i].push([x + .5 + a * .3 - .15, this.H(x, z), z + .5 + b * .3 - .15, a * 6, .85 + b * .3]); break; } q -= kinds[i][2]; } }
    this.tufts = kinds.map(([, m], i) => this.scatter([[geo, m]], L[i], 32, false));
  }
  /** Red flowers that spread from a point, one more ring each year. show(n) sets how many are out. */
  poppies(cx, cz, N, rule) {
    const list = []; for (let i = 0; list.length < N && i < N * 4; i++) { const a = i * 2.399963, d = 2.2 + Math.sqrt(i) * .62, x = cx + Math.cos(a) * d + (hash(i, 3) - .5) * .5, z = cz + Math.sin(a) * d + (hash(i, 7) - .5) * .5; if (rule(x, z)) list.push([x, z]); }
    const m = new THREE.InstancedMesh(plantGeo(), windy(plantMat('poppy'), .13, 1), list.length), o = new THREE.Object3D(); list.forEach(([x, z], i) => { o.position.set(x, this.H(Math.floor(x), Math.floor(z)), z); o.rotation.set(0, i, 0); o.scale.setScalar(.62 + hash(i, 1) * .25); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; m.receiveShadow = true; m.name = 'poppies'; this.S.add(m); this.pop = m; return { list, show: n => { m.visible = n > 0; m.count = Math.min(n, list.length); } };
  }
  show(season = 'spring') { this.season(season); this.g.visible = true; this.trees.forEach(t => t.visible = true); this.tufts?.forEach((t, i) => t.visible = !this.snow && (i === 0 || season !== 'autumn')); }
}
