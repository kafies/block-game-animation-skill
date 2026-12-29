// Everything that belongs to the End: Endermen, purple motes, chorus plants; and quiet snow.
import { THREE, PX, V, clamp, lerp, ss, rng, mcImage, Swarm } from './core.js';
const { sin, cos, PI, floor, hypot, max, min } = Math;

// ---------- Endermen ----------
const TW = 64, TH = 32;
const cube = (w, h, d, u, v, g = 0, dv = 0) => { const e = new THREE.BoxGeometry((w + g) * PX, (h + g) * PX, (d + g) * PX), uv = e.attributes.uv, i = .04, R = [[u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d], [u + d + w, v, w, d], [u + d, v + d, w, h], [u + d * 2 + w, v + d, w, h]]; R.forEach(([x, y, a, b], f) => { if (f !== 2 && f !== 3) y += dv; const X = [x + i, x + a - i, x + i, x + a - i], Y = [y + i, y + i, y + b - i, y + b - i]; for (let k = 0; k < 4; k++) uv.setXY(f * 4 + k, X[k] / TW, 1 - Y[k] / TH); }); return e; };
const pic = (n, glow) => { const d = mcImage(n), c = document.createElement('canvas'); c.width = d.width; c.height = d.height; c.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
export class Endermen {
  constructor(S, n) {
    const body = new THREE.MeshStandardMaterial({ map: pic('entity/enderman/enderman'), roughness: .9, alphaTest: .3 }), eye = new THREE.MeshBasicMaterial({ map: pic('entity/enderman/enderman_eyes'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, color: new THREE.Color(5, 2.2, 6) });
    body.map.name = 'entity/enderman'; body.color.set('#8d86a0'); this.eye = eye; const G = { head: cube(8, 8, 8, 0, 0), jaw: cube(8, 8, 8, 0, 16, -.6), eyes: cube(8, 8, 8, 0, 0, .12), body: cube(8, 12, 4, 32, 16), limb: cube(2, 15.2, 2, 56, 0, 0), limb2: cube(2, 15.2, 2, 56, 0, -.02, 14.8) };
    const J = (p, x, y, z) => { const o = new THREE.Group(); o.position.set(x * PX, y * PX, z * PX); p.add(o); return o; }, N = (p, g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y * PX; o.castShadow = o.receiveShadow = m === body; p.add(o); return o; };
    this.all = Array.from({ length: n }, (_, i) => { const g = new THREE.Group(); g.name = 'enderman'; const tor = J(g, 0, 30, 0); N(tor, G.body, body, 6); const neck = J(tor, 0, 12, 0), jaw = N(neck, G.jaw, body, 4), head = J(neck, 0, 0, 0); N(head, G.head, body, 4); const ey = N(head, G.eyes, eye, 4); ey.renderOrder = 3;
      const two = (a, y) => { N(a, G.limb, body, y - 7.5); const k = J(a, 0, y - 15, 0); N(k, G.limb2, body, -7.5); a.k = k; return a; }, arm = s => two(J(tor, s * 5, 11, 0), 1), leg = s => two(J(g, s * 2, 30, 0), 0); /* every limb has an elbow or a knee */ S.add(g); return { g, tor, neck, head, jaw, aL: arm(1), aR: arm(-1), lL: leg(1), lR: leg(-1) }; });
  }
  begin() { this.n = 0; this.all.forEach(e => e.g.visible = false); }
  /** A posed Enderman, for fights: bent knees and elbows, weight, falls. Pixels and radians; feet are where the soles are, measured from its place.
   * p: { hip: [height, forward], lean, roll, turn (chest), look: [pitch, yaw], tilt, open, feet: [[forward, up], [..]] left and right, arms: [[pitch, elbow, out], [..]] } */
  pose(x, y, z, ry, p, o = {}) { const e = this.put(x, y, z, ry, 0, { open: p.open, look: p.look, tilt: p.tilt, s: o.s }); if (!e) return; const [hy, hz] = p.hip; e.g.rotation.set(0, ry, 0); e.tor.position.set(0, hy * PX, hz * PX); e.tor.rotation.set(p.lean, p.turn || 0, p.roll || 0, 'YXZ');
    [e.lL, e.lR].forEach((l, i) => { const [fz, fy] = p.feet[i], a = fz - hz, b = fy - hy, d = min(29.9, max(8, hypot(a, b))), th = Math.atan2(-a, -b), k = Math.acos(d / 30); l.position.set((i ? -2 : 2) * PX, hy * PX, hz * PX); l.rotation.set(th - k, 0, (p.wide || 0) * (i ? -1 : 1)); l.k.rotation.x = 2 * k; });
    [e.aL, e.aR].forEach((a, i) => { const [r, k, w = .1] = p.arms[i]; a.rotation.set(r, 0, i ? -w : w); a.k.rotation.x = -k; }); return e; }
  /** One Enderman. o: { walk phase, open jaw 0..1, reach 0..1, look [pitch, yaw], s size, lean, stride (radians, .5 is a walk, .9 a sprint), arms [left, right] pitch: + trails behind, - reaches forward, tilt of the head } */
  put(x, y, z, ry, t, o = {}) { const e = this.all[this.n++]; if (!e) return; const id = this.n, w = o.walk === undefined ? 0 : sin(o.walk) * (o.stride || .5), br = sin(t * 1.1 + id * 1.7) * .03; e.g.visible = true; e.g.position.set(x, y, z); e.g.rotation.set(0, ry, 0); e.g.scale.setScalar(o.s || 1); e.tor.rotation.set(o.lean || 0, 0, 0); e.head.rotation.set(o.look?.[0] || 0, o.look?.[1] || 0, 0); e.head.position.y = (o.open || 0) * 4 * PX;
    for (const l of [e.lL, e.lR, e.aL, e.aR]) l.k.rotation.x = 0; e.tor.position.set(0, 30 * PX, 0); e.lL.position.set(2 * PX, 30 * PX, 0); e.lR.position.set(-2 * PX, 30 * PX, 0); e.lL.rotation.set(w, 0, 0); e.lR.rotation.set(-w, 0, 0); const r = o.reach || 0; e.aL.rotation.set(-w * .8 - r * 1.35 + br, 0, .04 + br); e.aR.rotation.set(w * .8 - r * 1.35 - br, 0, -.04 - br); if (o.arms) { e.aL.rotation.set(o.arms[0], 0, .1); e.aR.rotation.set(o.arms[1], 0, -.1); } e.head.rotation.z = o.tilt || 0; return e; }
}

// ---------- snow: soft square flakes round the lens ----------
export class Snow {
  constructor(S, n = 5200) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), r = rng(17), q = new Float32Array(n * 4); g.index = b.index; g.attributes.position = b.attributes.position; for (let i = 0; i < n * 4; i++) q[i] = r(); g.setAttribute('q', new THREE.InstancedBufferAttribute(q, 4)); g.instanceCount = n;
    this.U = { t: { value: 0 }, cam: { value: V(0, 0, 0) }, k: { value: 1 }, wind: { value: V(.9, -1.15, -.35) }, col: { value: new THREE.Color('#dfe4ff') } };
    const m = new THREE.ShaderMaterial({ uniforms: this.U, transparent: true, depthWrite: false, vertexShader: `attribute vec4 q;uniform vec3 cam,wind;uniform float t,k;varying float a;void main(){vec3 B=vec3(34.,22.,34.);vec3 p=q.xyz*B+wind*t*(.7+.6*q.w);p.x+=sin(t*.9+q.w*40.)*.5;p.z+=cos(t*.7+q.w*60.)*.5;p=mod(p-cam,B)-B*.5+cam;float d=distance(p,cam);float s=mix(.028,.06,fract(q.w*13.));vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*s;a=smoothstep(1.1,2.8,d)*smoothstep(17.,11.,d)*step(q.w,k);gl_Position=projectionMatrix*v;}`, fragmentShader: 'varying float a;uniform vec3 col;void main(){gl_FragColor=vec4(col,a*.8);}' });
    this.m = new THREE.Mesh(g, m); this.m.name = 'fx'; this.m.frustumCulled = false; this.m.renderOrder = 7; S.add(this.m);
  }
  show(t, k = .5, wind = [.9, -1.15, -.35], col = '#dfe4ff') { this.m.visible = k > 0; this.U.t.value = t; this.U.k.value = k; this.U.wind.value.set(...wind); this.U.col.value.set(col); }
  end(cam) { this.U.cam.value.copy(cam.position); }
}

/** Purple motes, the way the game shows a teleport: small glowing squares that hang and drift. */
export class Motes {
  constructor(S, n = 2600) { this.N = n; this.L = []; this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n); this.m.name = 'fx'; this.m.frustumCulled = false; this.m.renderOrder = 6; this.m.setColorAt(0, new THREE.Color()); S.add(this.m); }
  begin() { this.L.length = 0; }
  put(x, y, z, s, c = 0, k = 3) { this.L.push([x, y, z, s, c, k]); }
  /** p: centre, a: seconds since. gather: 1 they come together instead of scattering (somebody is about to appear here). */
  burst(p, a, { n = 40, life = 1.1, r = [.5, 1.2, .5], seed = 1, sp = 1, gather = 0, size = .055, k = 3 } = {}) { if (a < 0 || a > life) return; const R = rng(seed * 131 + 7), u = a / life; for (let i = 0; i < n; i++) { const x = (R() - .5) * 2, y = (R() - .5) * 2, z = (R() - .5) * 2, q = gather ? 1 + 1.8 * (1 - u) * (1 - u) : 1 + sp * (1 - Math.exp(-2.5 * a)) * (.5 + R()), s = size * (.5 + R()) * (gather ? ss(0, .3, u) : 1 - u * u); this.put(p.x + x * r[0] * q, p.y + y * r[1] * (gather ? q : 1) + (gather ? 0 : a * .3), p.z + z * r[2] * q, s, R(), k); } }
  /** A steady drift in a box round p. */
  cloud(p, t, { n = 60, r = [6, 3, 6], up = .25, size = .05, seed = 3, k = 2.4 } = {}) { const R = rng(seed * 57 + 1); for (let i = 0; i < n; i++) { const x = R(), y = R(), z = R(), v = .5 + R(), q = ((y + t * up * v / (2 * r[1])) % 1 + 1) % 1; this.put(p.x + (x - .5) * 2 * r[0] + sin(t * .7 * v + i) * .25, p.y + (q - .5) * 2 * r[1], p.z + (z - .5) * 2 * r[2] + cos(t * .6 * v + i * 2) * .25, size * (.5 + R()) * sin(PI * q), R(), k * (.6 + .4 * sin(t * 3 * v + i))); } }
  end(cam) { const o = new THREE.Object3D(), c = new THREE.Color(), n = min(this.L.length, this.N); this.m.visible = n > 0; for (let i = 0; i < n; i++) { const [x, y, z, s, h, k] = this.L[i]; o.position.set(x, y, z); o.quaternion.copy(cam.quaternion); o.scale.setScalar(max(1e-4, s * ss(.7, 2.2, o.position.distanceTo(cam.position)))); // none may flash up right in front of the lens
    o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.m.setColorAt(i, c.set(h > .8 ? '#ff8cff' : h > .35 ? '#a040ff' : '#6a28e0').multiplyScalar(k)); } this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true; }
}

// ---------- chorus plant, with the shapes of the game: a stem half a block thick, a flower with cut corners ----------
/** blocks: [[x, y, z, 1 for a flower], ...]. A stem reaches out to every chorus block beside it and to the ground under it. */
export function chorus(blocks, tex) {
  const all = new Set(blocks.map(b => b.slice(0, 3).join())), B = { chorus_plant: [[], [], []], chorus_flower: [[], [], []] };
  const F = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
  const box = (o, a, b, name = () => 'chorus_plant', skip = -1) => F.forEach(([ax, s], i) => { if (i === skip) return; const [p, n, u] = B[name(i)], [j, k] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1], q = [[a[j], a[k]], [b[j], a[k]], [b[j], b[k]], [a[j], b[k]]].map(([g, h]) => { const c = [0, 0, 0]; c[ax] = s > 0 ? b[ax] : a[ax]; c[j] = g; c[k] = h; return c; }); const flip = (ax === 2 ? 1 : -1) * s < 0; for (const m of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const c = q[m]; p.push(...c.map((v, d) => o[d] + v / 16)); n.push(ax === 0 ? s : 0, ax === 1 ? s : 0, ax === 2 ? s : 0); u.push(c[j] / 16, c[k] / 16); } });
  blocks.forEach(([x, y, z, fl], id) => { const o = [x, y, z]; if (fl) { box(o, [2, 0, 2], [14, 14, 14]); F.forEach(([ax, s], i) => { if (i === 3) return; const a = [2, 2, 2], b = [14, 14, 14]; if (s > 0) { a[ax] = 14; b[ax] = 16; } else { a[ax] = 0; b[ax] = 2; } box(o, a, b, k => k === i ? 'chorus_flower' : 'chorus_plant'); }); return; }
    box(o, [4, 4, 4], [12, 12, 12]); F.forEach(([ax, s], i) => { const c = [...o]; c[ax] += s; const on = all.has(c.join()) || (i === 3 && !blocks.some(b => b[0] === x && b[2] === z && b[1] < y) && !F.some(([a2, s2], i2) => { if (i2 === 2 || i2 === 3) return false; const d = [...o]; d[a2] += s2; return all.has(d.join()); })), a = [4, 4, 4], b = [12, 12, 12], l = on ? 4 : (id * 7 + i * 3) % 4 === 0 ? 1 : 0; if (!l) return; if (s > 0) { a[ax] = 12; b[ax] = 12 + l; } else { a[ax] = 4 - l; b[ax] = 4; } box(o, a, b); }); });
  const g = new THREE.Group(); for (const n in B) { const e = new THREE.BufferGeometry(); ['position', 'normal', 'uv'].forEach((k, i) => e.setAttribute(k, new THREE.Float32BufferAttribute(B[n][i], i === 2 ? 2 : 3))); const m = new THREE.Mesh(e, new THREE.MeshStandardMaterial({ map: tex(n), roughness: .95 })); m.castShadow = m.receiveShadow = true; g.add(m); } return g;
}

// ---------- how Endermen move ----------
const T2 = PI * 2, SPRINT = 8, AIR = [[-10, 0], [-18, 9], [-7, 15], [9, 10], [15, 3], [12, 0]];
/** Blocks run after a seconds at a dead run from standing. */
export const ran = a => a <= 0 ? 0 : SPRINT * (a - .1 * (1 - Math.exp(-a / .1)));
/** A pose at a dead run for pose(): long strides with real knees, a foot always lands before the body passes over it, arms trailing. d: blocks run so far. */
export const enderRun = d => {
  const c = d * 16 / 67.2, duty = .33, w = cos((c - .1) * T2);
  const curve = (q, j) => { const x = q * 5, i = min(4, floor(x)), f = x - i, g = n => AIR[clamp(n, 0, 5)][j]; return .5 * (2 * g(i) + (g(i + 1) - g(i - 1)) * f + (2 * g(i - 1) - 5 * g(i) + 4 * g(i + 1) - g(i + 2)) * f * f + (3 * g(i) - g(i - 1) - 3 * g(i + 1) + g(i + 2)) * f ** 3); };
  const foot = o => { const q = (((c + o) % 1) + 1) % 1, u = (q - duty) / (1 - duty); return q < duty ? [lerp(12, -10, q / duty), 0] : [curve(u, 0), max(0, curve(u, 1))]; };
  return { hip: [27 - cos((c - duty / 2) * 2 * T2) * 1.1, 2], lean: .42, turn: -w * .14, roll: 0, look: [-.38, w * .1], tilt: 0, open: 1, feet: [foot(0), foot(.5)], arms: [[.8 + w * .35, .55, .14], [.8 - w * .35, .55, .14]] };
};
/** Between two poses, and through a list of [second, pose, 'in' | 'out']. */
export const enderMix = (a, b, k) => { const m = (p, q) => Array.isArray(p) ? p.map((v, i) => m(v, q[i])) : lerp(p, q, k); return Object.fromEntries(Object.keys(a).map(n => [n, m(a[n], b[n])])); };
export const enderTrack = (K, t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q, e] = K[i + 1], k = clamp((t - a) / (b - a)); return enderMix(p, q, e === 'in' ? k * k : e === 'out' ? 1 - (1 - k) ** 2 : k * k * (3 - 2 * k)); };
export const ENDER = {
  stand: { hip: [30, 0], lean: .04, turn: 0, roll: 0, look: [.05, 0], tilt: 0, open: 0, feet: [[1, 0], [-1, 0]], arms: [[-.05, .1, .08], [.05, .1, .08]] },
  scream: { hip: [30, 0], lean: .1, turn: 0, roll: 0, look: [-.16, 0], tilt: .16, open: 1, feet: [[2, 0], [-2, 0]], arms: [[-.35, .8, .35], [-.35, .8, .35]] },
  crouch: { hip: [26, 0], lean: .3, turn: 0, roll: 0, look: [-.16, 0], tilt: 0, open: 1, feet: [[4, 0], [-5, 0]], arms: [[.35, .8, .3], [.35, .8, .3]] },
  hit: { hip: [25.5, -2], lean: .95, turn: .3, roll: 0, look: [-.1, 0], tilt: 0, open: 1, feet: [[11, 0], [-8, 5]], arms: [[-1.3, .3, .2], [-1.5, .4, .3]] },
  knees: { hip: [15.6, 8], lean: .3, turn: 0, roll: .03, look: [.35, 0], tilt: .08, open: .25, feet: [[-3, 1.5], [-6, 1.5]], arms: [[.35, .7, .16], [.3, .8, .16]] },
  down: { hip: [4.4, 21], lean: 1.5, turn: 0, roll: .04, look: [-.12, .3], tilt: 0, open: 0, feet: [[-8, 1.2], [-8.4, 1.2]], arms: [[-2.5, .2, .3], [-.25, .35, .35]] },
};
