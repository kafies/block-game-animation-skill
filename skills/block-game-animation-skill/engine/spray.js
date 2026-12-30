// Dust and water that look real: thousands of soft or glassy particles in one draw call, lit by the sky and by the fires nearby. A pure function of time, like everything else.
import { THREE, V, ss, rng, lerp } from './core.js';
const { sin, cos, PI, max, min, hypot, sqrt, exp } = Math, G = 14;
export class Spray {
  constructor(S, n = 16000) {
    this.S = S; this.n = n; this.L = []; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.A = ['a', 'b', 'c'].map(k => { const q = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); return q; }); this.g = g;
    const U = this.U = { amb: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, dir: { value: V(0, 1, 0) }, hor: { value: new THREE.Color() }, fog: { value: 0 }, lp: { value: Array.from({ length: 4 }, () => V()) }, lc: { value: Array.from({ length: 4 }, () => V()) }, wy: { value: -99 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, vertexShader: `attribute vec4 a,b,c;uniform vec3 lp[4],lc[4],dir;varying vec2 u;varying vec4 k;varying vec3 w,near,ld;varying float D;
      void main(){vec4 m=viewMatrix*vec4(a.xyz,1.);vec3 v=(viewMatrix*vec4(b.xyz,0.)).xyz;vec2 ax=length(v.xy)>1e-4?normalize(v.xy):vec2(0.,1.);if(b.w<=0.){float r=c.z*6.283;ax=vec2(cos(r),sin(r));}float l=length(v),fs=l>1e-4?length(v.xy)/l:0.;
        m.xy+=(ax*position.y*(1.+b.w*fs)+vec2(ax.y,-ax.x)*position.x)*a.w;u=position.xy;k=c;D=-m.z;w=(inverse(viewMatrix)*m).xyz;near=vec3(0.);for(int i=0;i<4;i++){vec3 q=lp[i]-a.xyz;float d=dot(q,q);near+=lc[i]/(1.+d*.35);}ld=normalize((viewMatrix*vec4(dir,0.)).xyz);gl_Position=projectionMatrix*m;}`,
      fragmentShader: `uniform vec3 amb,sunC,hor;uniform float fog,wy;varying vec2 u;varying vec4 k;varying vec3 w,near,ld;varying float D;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.52+n(p*2.1+7.)*.27+n(p*4.3+3.)*.14+n(p*8.9)*.07;}
      void main(){float r=length(u);if(r>1.)discard;float A;vec3 c;vec3 N=normalize(vec3(u,.9*sqrt(1.-r*r)+.1));
        if(k.y<.5){float q=fb(u*1.7+k.z*91.);float e=.012;float gx=fb((u+vec2(.12,0.))*1.7+k.z*91.)-q,gy=fb((u+vec2(0.,.12))*1.7+k.z*91.)-q;N=normalize(N-vec3(gx,gy,0.)*3.2);A=smoothstep(.0,.55,(1.-r)*1.15-(1.-q)*.72+.12);c=mix(vec3(.2,.19,.2),vec3(.42,.4,.4),q)*(amb*(.55+.45*N.y)+sunC*max(dot(N,ld),0.)*.5+near*(.35+.3*N.z));}
        else if(k.y<1.5){float r2=r+(n(u*1.9+k.z*53.)-.5)*.75;A=smoothstep(.85,.4,r2);vec3 body=vec3(.62,.72,.84);float rim=.25;c=body*(amb*(.7+.5*rim)+sunC*.35+near*.75)+(amb+near)*smoothstep(.45,.0,length(u-vec2(-.15,.2)))*1.5;}
        else if(k.y>4.5){float z=k.z*6.283;vec2 o=vec2(cos(z),sin(z))*.42*(1.-k.w*.35);A=smoothstep(1.,.9,r)*smoothstep(k.w*1.5-.16,k.w*1.5+.02,length(u-o)+.0001);c=(vec3(.95,.93,.96)*(.55+.45*N.y)*(amb+sunC*.4+near*.6)+vec3(.5,.47,.46)*(1.-k.w))/max(k.w,.02);} // puff: k = how far it has hollowed out
        else if(k.y>3.5){A=smoothstep(1.,.2,r);c=mix(vec3(2.6,.28,.03),vec3(5.5,2.6,.8),k.w)/max(k.w,.05);} // ember: k = heat
        else if(k.y>2.5){vec2 o=u*1.25+k.z*91.;float q=fb(o+vec2(fb(o*1.3+3.),fb(o*1.3+11.))*1.1),T=clamp(k.w*(1.25-r*.7)+(q-.5)*1.5-.12,0.,1.);A=smoothstep(.02,.4,(1.-r)*1.2-(1.-q)*.55);
          c=mix(vec3(.045,.03,.035),vec3(.9,.07,.012),smoothstep(.08,.34,T));c=mix(c,vec3(2.7,.62,.06),smoothstep(.3,.6,T));c=mix(c,vec3(4.6,2.5,.75),smoothstep(.62,.95,T));c=c/max(k.w,.05);} // fire: k = heat; white-yellow heart, orange lobes, red rims, then soot
        else{float q=fb(vec2(u.x*3.6,u.y*1.3)+k.z*77.),t=fb(vec2(u.x*9.,u.y*2.6)+k.z*31.);A=smoothstep(.1,.62,(1.-r)*1.05+q*.75-.62)*(.45+.9*t);c=mix(vec3(.3,.39,.52),vec3(1.05,1.08,1.1),smoothstep(.3,.68,t))*(amb*(.8+.3*N.y)+sunC*.3+near*.85);}
        A*=k.x*smoothstep(wy-.05,wy+.22,w.y)*smoothstep(.35,1.6,D);float f=1.-exp(-fog*fog*D*D);gl_FragColor=vec4(mix(c*k.w,hor,f),clamp(A,0.,1.));if(A<.004)discard;}` }));
    this.m.name = 'fx'; this.m.frustumCulled = false; this.m.renderOrder = 6; S.add(this.m);
  }
  begin() { this.L.length = 0; }
  /** p: middle, size: half width, kind: 0 dust or mist, 1 drop, 2 white water, 3 fire, 4 ember, 5 puff; v: direction of flight, st: how much longer than wide. */
  put(x, y, z, size, kind, al, { v, st = 0, seed = 0, k = 1 } = {}) { this.L.push([x, y, z, size, v ? v[0] : 0, v ? v[1] : 0, v ? v[2] : 0, st, al, kind, seed, k]); }
  /** Dust cloud. a: age */
  dust(p, a, { n = 14, seed = 1, size = 1.1, life = 2.2, sp = 2.4, up = .5, fall = 0, spread = [1, .3, 1], al = .75, k = 1 } = {}) { if (a < 0 || a > life) return; const r = rng(seed * 97 + 13), u = a / life, e = 1 - exp(-a * 2.6); for (let i = 0; i < n; i++) { const th = r() * 2 * PI, v = sp * (.25 + r()), h = r(), s = size * (.5 + r() * .8) * (.4 + 1.25 * e); this.put(p.x + (r() - .5) * 2 * spread[0] + cos(th) * v * e / 1.6, p.y + (h - .5) * 2 * spread[1] + up * a * (.4 + h) - fall * a * a * (.3 + .5 * r()), p.z + (r() - .5) * 2 * spread[2] + sin(th) * v * e / 1.6, s, 0, al * ss(0, .09, a) * (1 - ss(.35, 1, u)), { seed: r(), k }); } }
  /** A ball of fire that boils up, cools from the rim inwards and ends as smoke. R: size in blocks. Volume, never a flat flash. */
  fire(p, a, { R = 2, n = 26, seed = 1, life = .85, up = 1.4, smoke = 1, dir } = {}) {
    if (a < 0 || a > life * 3.4) return; const r = rng(seed * 71 + 5); for (let i = 0; i < n; i++) { const th = r() * 6.28, el = r() * 2 - .6, c = sqrt(max(0, 1 - min(1, el * el))), v = r() ** 1.1, L = life * (.6 + .7 * r()), u = a / L, e = 1 - exp(-a * 7 / life * .8), s = R * (.26 + .3 * r()) * (.3 + .8 * e + .16 * u), q = r(), D = R * v * e * .85, x = p.x + cos(th) * c * D + (dir ? dir.x * e * R : 0), y = p.y + el * D * .8 + up * a * (.4 + q) + (dir ? dir.y * e * R : 0), z = p.z + sin(th) * c * D + (dir ? dir.z * e * R : 0);
      if (u < 1.25) this.put(x, y, z, s, 3, ss(0, .03, a) * (1 - ss(.75, 1.25, u)) * .95, { seed: q, k: max(.06, (1.05 - .25 * v) * (1 - u * .85)) }); if (smoke && u > .5 && i % 2) this.put(x, y + .2, z, s * 1.25, 0, .55 * smoke * ss(.5, 1.1, u) * (1 - ss(1.2, 3, u)), { seed: q, k: .5 }); }
  }
  /** Glowing embers: thrown out, slowed by the air, falling, cooling from yellow to red. */
  embers(p, a, { n = 60, seed = 1, sp = 7, up = 4, life = 1.3, g = 7, size = 1, spread = .4, dir } = {}) {
    if (a < 0 || a > life * 1.4) return; const r = rng(seed * 41 + 17); for (let i = 0; i < n; i++) { const th = r() * 6.28, el = r() * 2 - 1, c = sqrt(1 - el * el), v = sp * (.15 + r() ** 2), L = life * (.4 + r()), h = 1 - a / L, o = [r() - .5, r() - .5, r() - .5], s = r(), rise = r(); if (h < 0) continue; const d = 1.6, f = (1 - exp(-d * a)) / d, vx = cos(th) * c * v + (dir ? dir.x * v : 0), vz = sin(th) * c * v + (dir ? dir.z * v : 0), vy = el * v * .7 + up * (.3 + rise) + (dir ? dir.y * v : 0), G2 = g / d, w = sin(a * 7 + i) * .12 * a; const X = exp(-d * a), V3 = [vx * X, (vy + G2) * X - G2, vz * X], q = hypot(...V3);
      this.put(p.x + o[0] * 2 * spread + vx * f + w, p.y + o[1] * 2 * spread + (vy + G2) * f - G2 * a, p.z + o[2] * 2 * spread + vz * f - w, (.012 + .026 * s * s) * size, 4, ss(0, .25, h), { v: V3, st: min(6, q * .7), seed: s, k: max(.05, h) }); }
  }
  /** A small fire that keeps burning, with smoke that climbs and drifts. t: any running time, k: size in blocks, on: 0..1 how far it has caught. */
  burn(p, t, { k = .8, seed = 1, on = 1, smoke = 1 } = {}) {
    if (on <= 0) return; const r = rng(seed * 83 + 7), loop = (n, L, f) => { for (let i = 0; i < n; i++) { const o = r(), a = r(), b = r(), q = r(), x = t / L + o, u = x - Math.floor(x), w = Math.floor(x) * 2.4; f(u, a * 6.283 + w, b, (q + w) % 1); } };
    loop(9, .75, (u, th, d, q) => this.put(p.x + cos(th) * d * .45 * k * (1 - u * .7), p.y + (.1 + u * 1.35) * k, p.z + sin(th) * d * .45 * k * (1 - u * .7), k * on * (.42 - .26 * u), 3, on * ss(0, .12, u) * (1 - ss(.6, 1, u)), { seed: q, k: max(.08, .95 - .6 * u) }));
    if (smoke) loop(8, 3.4, (u, th, d, q) => this.put(p.x + cos(th) * .3 * k + u * u * 1.6, p.y + (1.1 + u * 4.6) * k, p.z + sin(th) * .3 * k, k * (.35 + 1.1 * u), 0, .3 * smoke * on * ss(0, .15, u) * (1 - ss(.45, 1, u)), { seed: q, k: .45 }));
    loop(3, 1.6, (u, th, d, q) => this.put(p.x + cos(th) * (.3 + u * .8) * k, p.y + (.6 + u * 3) * k, p.z + sin(th) * (.3 + u * .8) * k, .022, 4, on * (1 - u), { seed: q, k: 1 - .7 * u }));
  }
  /** The round pale puffs of a block-game explosion: they swell, hollow out into rings and sickles, and are gone. R: how far they spread. */
  puffs(p, a, { n = 9, R = 2.4, size = 1.1, seed = 1, life = .62, up = .8 } = {}) {
    const r = rng(seed * 61 + 31); for (let i = 0; i < n; i++) { const th = (i + r() * .7) / n * 6.283, el = r() * 1.5 - .45, d = .35 + .65 * r(), late = .02 + .12 * r(), L = life * (.65 + .5 * r()), s = size * (.5 + .7 * r()), q = r(), u = (a - late) / L; if (u <= 0 || u >= 1) continue; const e = 1 - (1 - u) ** 3, D = R * d * (.3 + .7 * e), c = cos(el);
      this.put(p.x + cos(th) * c * D, p.y + sin(el) * D + up * e, p.z + sin(th) * c * D, s * (.25 + .75 * e), 5, 1 - ss(.8, 1, u), { seed: q, k: max(.02, ss(.22, 1, u)) }); }
  }
  /** Shock wave: a flat ring of dust racing over the ground. */
  shock(p, a, { R = 7, n = 70, seed = 1, life = .9, size = .55, al = .5 } = {}) { if (a < 0 || a > life) return; const r = rng(seed * 19 + 23), u = a / life, D = R * (1 - (1 - u) ** 2.6); for (let i = 0; i < n; i++) { const th = (i + r()) / n * 6.28, k = .82 + r() * .22, s = size * (.4 + .7 * r()) * (.5 + 1.1 * u); this.put(p.x + cos(th) * D * k, p.y + s * .45 + r() * .5 * u, p.z + sin(th) * D * k, s, 0, al * ss(0, .06, a) * (1 - ss(.3, 1, u)), { seed: r(), k: .9 }); } }
  /**
   * Something falls into water at p. a: seconds since; k: size (1 = a person); q: how many drops (1 = seen from near).
   * A crown of fingers is thrown out, the hole closes and a column shoots up, everything falls back as rain, mist stays, foam and rings spread on the surface.
   */
  splash(p, a, { k = 1, q = 1, seed = 1, y = this.S.waterY } = {}) {
    if (a < 0 || a > 3.4) return; const r = rng(seed * 131 + 29), e = sqrt(k), S = this.S; S.drop?.(p.x, p.z, a, .26 * k, 1.0 * k);
    const fly = (vx, vy, vz, b, dr) => { const f = (1 - exp(-dr * b)) / dr, g = G / dr; return [vx * f, (vy + g) * f - g * b, vz * f, vx * exp(-dr * b), (vy + g) * exp(-dr * b) - g, vz * exp(-dr * b)]; };
    const jet = (th, el, v0, r0, drops, body, late, wide, fat) => { const c = cos(el), s = sin(el), dx = cos(th), dz = sin(th); for (let i = 0; i < drops + body; i++) { const isB = i >= drops, f = isB ? .12 + .78 * r() : .22 + .78 * r() ** .7, v = v0 * f, j = [r() - .5, r() - .5, r() - .5].map(x => x * v * wide), b = a - late - (1 - f) * .05, sz = r(), al = r(), sd = r(); if (b < 0) continue; /* every drop takes all its random numbers before it may be skipped, or all drops after it change shape from picture to picture */ const Q = fly(dx * c * v + j[0], s * v + j[1] * .6, dz * c * v + j[2], b, isB ? .9 : .25 + .7 * (1 - sz)), yy = y + Q[1]; if (yy < y - .15) continue; const V3 = Q.slice(3), sp = hypot(...V3);
      if (isB) /* a streak keeps the direction it was thrown in: one that follows its flight flips over at the top */ this.put(p.x + dx * r0 + Q[0], yy, p.z + dz * r0 + Q[2], fat * (.5 + .7 * sz) * (1 + b * 1.5), 2, (.2 + .5 * al) * ss(0, .03, b) * (1 - ss(.25, .95 * e, b)), { v: [dx * c, s, dz * c], st: 1.1 + min(2.2, v * .16), seed: sd });
      else this.put(p.x + dx * r0 + Q[0], yy, p.z + dz * r0 + Q[2], (.007 + .019 * sz ** 3) * lerp(1, e, .8), 1, .9 * (1 - ss(1.3 * e, 2 * e, b)), { v: V3, st: min(4.5, sp * sp * .09), seed: sd }); } };
    const N = Math.round(20 + 5 * k); for (let i = 0; i < N; i++) { const th = (i + r() * .8) / N * 2 * PI, big = r(); jet(th + (k > 1.8 ? (r() - .5) * .7 : 0), k > 1.8 ? lerp(.85, 1.5, r() ** .7) : lerp(.72, 1.28, r()), (3.6 + 3.8 * big * (k > 1.8 ? r() * 1.5 : 1)) * e, .42 * k, Math.round(84 * q * (.5 + big)), Math.round(13 * sqrt(q)), 0, .1, .17 * k); }
    for (let i = 0; i < (k > 1.8 ? 14 : 9); i++) { const big = r(); jet(r() * 6.28, lerp(1.36, 1.55, r()), (5 + 5.2 * big) * e, .1 * k * r(), Math.round(120 * q * (.4 + big)), Math.round(20 * sqrt(q)), .12 * e + .1 * r(), .075, .2 * k); }
    { const u = 1 - exp(-a * 7), z = 1 - ss(.35 * e, 1.15 * e, a); for (let i = 0; i < 34; i++) { const th = r() * 6.28, R = sqrt(r()) * (.35 + .75 * u) * k; this.put(p.x + cos(th) * R, y + .1 + r() * .55 * k * u * z, p.z + sin(th) * R, (.2 + .26 * r()) * k * (.5 + .6 * u), 2, .85 * z * ss(0, .04, a), { seed: r() + Math.floor(a * 0) }); } } // boiling white middle
    for (let i = 0; i < 26; i++) { const th = r() * 6.28, R = (.3 + r() * 1.5) * k * (1 - exp(-a * 2)), h = r(); this.put(p.x + cos(th) * R + a * .3, y + .25 + (h * 2.4 * e + .2) * (1 - exp(-a * 3)) - a * .25 * h, p.z + sin(th) * R, (.45 + r() * .7) * k * (.5 + a * .5), 0, .2 * ss(.05, .3, a) * (1 - ss(.8, 2.6, a)), { seed: r(), k: 2.0 }); }
  }
  end(cam) {
    const { L, S, U } = this, e = S.e, c = cam.position; this.m.visible = L.length > 0; if (!L.length) return; for (const q of L) q.d = (q[0] - c.x) ** 2 + (q[1] - c.y) ** 2 + (q[2] - c.z) ** 2; L.sort((a, b) => b.d - a.d); const n = min(this.n, L.length), o = L.length - n, [A, B, C] = this.A.map(q => q.array);
    for (let i = 0; i < n; i++) { const q = L[i + o]; for (let j = 0; j < 4; j++) { A[i * 4 + j] = q[j]; B[i * 4 + j] = q[j + 4]; C[i * 4 + j] = q[j + 8]; } } this.A.forEach(q => q.needsUpdate = true); this.g.instanceCount = n;
    U.amb.value.copy(e.sky).multiplyScalar(e.hi * .62).add(new THREE.Color(e.gnd).multiplyScalar(e.hi * .12)); U.sunC.value.copy(e.sun).multiplyScalar(e.si * .3); U.dir.value.copy(e.dir); U.hor.value.copy(e.hor); U.fog.value = e.fog; U.wy.value = S.waterOn ? S.waterY : -99; S.pool.slice(0, 4).forEach((l, i) => { U.lp.value[i].copy(l.position); U.lc.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(min(l.intensity, 26) * .16); });
  }
}
