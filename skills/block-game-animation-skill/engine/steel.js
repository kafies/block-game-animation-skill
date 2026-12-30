// Steel on steel: a blade that is stopped bounces back the way it came and opens the body;
// at the point of contact a warm burst, a thin level streak and a ring live for a fifth of a second; the sparks fly up and fall for half a second more.
// Used by a Bout with `steel: true`. Hits with `parry: 1` throw the attacker's weapon wide open.
import { THREE, V, ss, rng, clamp } from './core.js';
const { sin, cos, PI, max, min, hypot } = Math, one = (x, c) => x <= 0 ? 0 : x / c * Math.exp(1 - x / c);
export const isSteel = h => h.b && (h.k === 'clash' || h.k === 'big') && h.dir;
/** World direction -> the chest's own axes of a pose. */
const local = (d, s) => { const r = -(s.ry + s.t[1]), c = cos(r), n = sin(r); return [d.x * c + d.z * n, d.y, d.z * c - d.x * n]; };
/** Bend a pose by the shock of a blow. a: seconds on screen since the blades met. */
export function shock(h, s, mine, a) {
  a -= h.lock || 0; if (a <= 0 || a > .7) return s; const P = h.parry ? 1.9 : 1, d = local(h.dir, s), jolt = one(a, .06), open = one(a, h.parry ? .16 : .1), m = mine ? -open * (h.k === 'big' ? .5 : 1) * P : jolt * .4 - (h.parry ? open * .8 : 0), i = h.fix && mine ? curve(h.fix, a / .02) * (1 - ss(.22, .3, a)) : 0;
  const k = m * (h.parry ? 5.4 : 4.4) - i; s.ar = s.ar.map((v, c) => v + d[c] * k); const l = hypot(...s.b) || 1; s.b = s.b.map((v, c) => v / l + d[c] * m * .62);
  if (mine) { { const q = h.parry ? 1.9 : .45; s.t = [s.t[0] - .13 * open * q, s.t[1] - d[0] * .2 * open * q, s.t[2] + d[0] * .06 * open * q]; }; s.h = [s.h[0] - .1 * jolt * (h.parry ? 1.5 : .4), s.h[1], s.h[2]]; if (h.parry) s.al = [s.al[0] + 3 * open, s.al[1] + 3.5 * open, s.al[2] - 2 * open]; } else s.t = [s.t[0] - .03 * jolt, s.t[1] + d[0] * .05 * jolt, s.t[2]];
  return s;
}
/** Once per hit: which way the blade came in, and how far it must be held back so that it never slides through the other one. */
export function solve(b, h, A, B) {
  const put = t => { B.apply(b.pose(h.b, t)); A.apply(b.pose(h.a, t)); }, near = () => { const [p, q] = A.blade(), [r, s] = B.blade(); let m = 9, o; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) { const x = q.clone().lerp(p, i / 10), y = s.clone().lerp(r, j / 10), l = x.distanceTo(y); if (l < m) { m = l; o = x.sub(y); } } return o; };
  A.apply(b.pose(h.a, h.t - .045)); const [p0] = A.blade(); A.apply(b.pose(h.a, h.t)); const [p1] = A.blade(); h.dir = p1.sub(p0); const f = B.chest().sub(A.chest()).setY(0).normalize(); h.dir.normalize().addScaledVector(f, .35).normalize();
  const need = []; let last = 0; for (let q = 0; q < .3; q += .02) { put(b.A(h.f + (h.lock || 0) + q + .001)); const s = near().dot(h.dir) * 16; last = clamp(max(last * .8, s > -.6 ? s + .6 : 0), 0, 7); need.push(last); } { const soft = need.map((_, i) => { let t = 0, n = 0; for (let j = -3; j <= 3; j++) { const w = 4 - Math.abs(j); t += w * (i + j < 0 ? 0 : need[min(need.length - 1, i + j)]); n += w; } return t / n; }); h.fix = [0, ...soft.slice(1)]; } h.dbg = need.map(v => +v.toFixed(1)); }
const curve = (L, x) => { const i = min(L.length - 1, Math.floor(x)), f = x - Math.floor(x), k = f * f * (3 - 2 * f); return L[i] * (1 - k) + L[min(L.length - 1, i + 1)] * k; };
let quad;
/** The light where two blades meet. p: point, a: age in seconds, k: size. */
export class Burst {
  constructor(S, n = 4) {
    quad ||= new THREE.PlaneGeometry(2, 2); this.S = S; this.i = 0; this.L = Array.from({ length: n }, () => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { a: { value: 0 }, c: { value: new THREE.Color() }, s: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform float a,s;uniform vec3 c;float H(float n){return fract(sin(n*91.7+s)*4375.3);}
      void main(){vec2 p=u*2.6;float r=length(p),th=atan(p.y,p.x)*7./6.2831853*2.,g=1.-smoothstep(.07,.2,a),i=floor(th),q=abs(fract(th)-.5)*2.;
        float ray=pow(1.-q,3.)*smoothstep(.25+H(i)*.75+a*3.,0.,r)*(.35+.65*H(i+3.));float core=exp(-r*r*(26.-60.*a))*1.5;
        float st=exp(-abs(p.y)*46.)*smoothstep(2.5*(1.-a*2.2),0.,abs(p.x))*.9*(1.-smoothstep(.05,.17,a));
        float R=.18+.82*(1.-pow(1.-min(a/.2,1.),2.)),ring=exp(-pow((r-R)*17.,2.))*.26*(1.-smoothstep(.1,.2,a))*smoothstep(.02,.06,a);
        gl_FragColor=vec4(c*((core+ray*.9)*g+st)+c*vec3(1.,.72,.5)*ring,1.);}` }), q = new THREE.Mesh(quad, m); q.name = 'fx'; q.renderOrder = 40; q.frustumCulled = false; q.visible = false; S.add(q); return q; }); }
  begin() { this.i = 0; for (const q of this.L) q.visible = false; }
  put(p, a, { k = 1, col = '#ff9a45', gain = 2.4, seed = 1 } = {}) { if (a < 0 || a > .21 || this.i >= this.L.length) return; const q = this.L[this.i++], U = q.material.uniforms; q.visible = true; q.position.copy(p); q.scale.setScalar(1.25 * k); U.a.value = a; U.s.value = seed; U.c.value.set(col).multiplyScalar(gain); this.live ||= []; }
  end(cam) { for (const q of this.L) if (q.visible) q.quaternion.copy(cam.quaternion); }
}
/** Sparks thrown off the edge: up and away from the blow, then down; they bounce once on the floor. */
export function shower(fx, p, a, dir, { n = 34, seed = 1, floor = 0, sp = 6.4, life = .62, col = '#ff9c48' } = {}) {
  if (a < 0 || a > life) return; const r = rng(seed * 71 + 5), side = V(-dir.z, 0, dir.x).normalize();
  for (let i = 0; i < n; i++) { const L = life * (.35 + .65 * r()), v = V(0, 0, 0).addScaledVector(dir, (r() - .62) * 1.3).addScaledVector(side, (r() - .5) * 1.7).add(V(0, .15 + r() * 1.05, 0)).normalize().multiplyScalar(sp * (.3 + r() * .9)); if (a > L) continue; const g = 13, q = p.clone().addScaledVector(v, a * (1 - .28 * a / L)); q.y -= g * a * a / 2; let vy = v.y - g * a; if (q.y < floor + .02) { q.y = floor + .02 + (floor + .02 - q.y) * .3; vy = -vy * .3; } const d = V(v.x, vy, v.z), l = d.length(), u = a / L; fx.spark.L.push([q, d.normalize(), [.8, .8, .05 + .24 * (1 - u) * min(1, l / 6)], i % 4 ? col : '#ffd9a0', 3.2 * (1 - u) ** .8]); }
}
