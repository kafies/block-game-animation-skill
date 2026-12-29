// Faces: eyes, brows and mouth drawn as clean ink lines on the front of the head. Everything is a pure function of time.
import { THREE, PX, V, clamp, lerp, ss } from './core.js';
import { OLD } from './eyes-old.js';
const old = n => Object.fromEntries(Object.entries(OLD[n] || OLD.neutral).map(([k, v]) => ['o_' + k, v])); // the same look for Steve's older face
const H = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
// lid: upper lid down (1 = shut), low: lower lid up, sl: outer corner down, cu: how a shut eye bends (+ happy arch, - calm droop), ir: iris size
// by/br: brow height and tilt (+ = inner end up), sh: dread, a shadow over the upper half of the face
// mw/mh: mouth width and height (over .5 it opens), mc: corners up (+) or down (-), sm: one corner up, gr: clenched teeth, fg: small fangs
const N0 = { lid: .16, low: .02, sl: 0, cu: 0, by: 0, br: 0, ir: 1, sh: 0, mw: 1.15, mh: .4, mc: .06, sm: 0, gr: 0, fg: 0, wv: 0, wk: 0, ...old('neutral') }; // wv: a small wavy mouth, wk: her right eye squeezed shut (dead: 1 only)
export const LOOKS = Object.fromEntries(Object.entries({
  neutral: {}, smile: { lid: .2, low: .1, by: .12, br: .04, mw: 1.35, mc: .34, sm: .1 }, smirk: { lid: .34, low: .06, sl: -.04, by: .05, br: -.08, mw: 1.3, mc: .2, sm: .42 },
  happy: { lid: .1, low: .12, by: .4, br: .06, ir: 1.05, mw: 1.7, mh: 1.0, mc: .36, fg: 1 }, joy: { lid: 1, cu: .8, low: .1, by: .45, br: .06, mw: 1.9, mh: 1.15, mc: .4, fg: 1 },
  sad: { lid: .32, low: .06, sl: .2, by: .16, br: .3, mw: .95, mc: -.3 }, plead: { lid: .12, low: .1, sl: .18, by: .34, br: .36, ir: 1.1, mw: .7, mh: .72, mc: -.2 }, dread: { lid: .3, sl: .08, by: -.05, br: .12, ir: .72, sh: 1, mw: .6, mh: .42, mc: -.22 },
  worry: { lid: .12, low: .05, sl: .16, by: .3, br: .36, ir: 1.04, mw: .8, mh: .42, mc: -.2 },
  wary: { lid: .1, low: .08, sl: -.12, by: -.16, br: -.16, ir: .88, mw: .8, mc: -.18 }, angry: { lid: .26, low: .12, sl: -.24, by: -.34, br: -.3, ir: .92, mw: 1.15, mc: -.3 }, grit: { lid: .28, low: .24, sl: -.28, by: -.4, br: -.36, ir: .84, mw: 1.7, mh: .86, mc: -.22, gr: 1 }, shout: { lid: .12, low: .06, sl: -.24, by: -.24, br: -.34, ir: .8, mw: 1.75, mh: 1.4, mc: -.12, fg: 1 },
  // the faces for `dead: 1`
  calm: { lid: .36, by: .1, mw: .95, mc: .12, wv: 1 }, sly: { lid: .36, by: 0, br: -.1, mw: 1.35, mc: .3, sm: .35 }, grin: { lid: .4, by: .06, br: -.14, mw: 2.05, mc: .17, gr: 1 }, hey: { lid: -.08, by: -.12, br: .02, ir: 1, mw: 1.75, mh: 1.12, mc: .1, sm: -.2, fg: 1 }, oh: { lid: .12, by: .22, br: .12, mw: .72, mh: .82, mc: 0 }, rest: { lid: 1, by: .22, mw: .75, mc: .1, wv: 1 }, fierce: { lid: .3, low: .14, sl: -.22, by: -.36, br: -.36, ir: .9, mw: .95, mc: -.24 }, tender: { lid: .26, sl: .12, by: .26, br: .26, mw: 1.05, mc: .3 }, weary: { lid: .78, sl: .06, by: .24, br: .22, mw: .75, mh: .8, mc: 0 },
  shock: { lid: 0, low: 0, by: .5, br: .12, ir: .66, mw: .8, mh: 1.0, mc: 0 }, pain: { lid: 1, cu: .25, sl: -.2, by: -.3, br: -.28, mw: 1.6, mh: .9, mc: -.42, gr: 1 },
  // hurt on the ground. A mouth in pain always has its corners DOWN; teeth on a straight or rising line read as a smile
  hurt: { lid: 1, sl: .14, by: -.05, br: .34, mw: 1.35, mh: .88, mc: -.42, gr: 1 }, wince: { lid: .34, low: .14, sl: .06, by: -.08, br: .22, ir: .95, mw: 1.4, mh: .9, mc: -.42, gr: 1, wk: 1 }, daze: { lid: .7, low: .05, sl: .12, by: .18, br: .3, mw: .7, mh: .74, mc: -.3 },
  nightmare: { lid: 1, cu: -.2, sl: .1, by: -.12, br: .4, mw: 1.3, mh: .84, mc: -.42, gr: 1 }, defy: { lid: .24, low: .16, sl: -.16, by: -.26, br: -.24, ir: .92, mw: 1.2, mh: .8, mc: -.4, gr: 1 }, gasp: { lid: .02, sl: .1, by: .42, br: .36, ir: .84, mw: .85, mh: 1.05, mc: -.3 }, blink: { lid: 1, cu: -.45, br: .06, mc: .1 },
}).map(([n, o]) => [n, { ...N0, ...o, ...old(n) }]));
export const mixLook = (a, b, k) => Object.fromEntries(Object.keys(N0).map(n => [n, lerp(LOOKS[a][n], LOOKS[b][n], k)]));

const GLSL = `varying vec2 vF; uniform vec2 gz; uniform vec4 L, B, M, K; uniform vec4 G; uniform vec3 iC, sC, ink; vec3 eEm; float aA;
  float aa(float d) { float w = max(fwidth(d), 1e-4); return smoothstep(w * .7, -w * .7, d); }
  float bx(vec2 p, vec2 h) { vec2 q = abs(p) - h; return aa(max(q.x, q.y)); }
  // a brush line over x, thick in the middle of its length and pointed at both ends
  float brush(float x, float y, float a, float b, float th, float peak) { float u = clamp((x - a) / (b - a), 0., 1.), k = u < peak ? u / peak : (1. - u) / (1. - peak); float t = th * (.3 + .7 * sqrt(clamp(k, 0., 1.))); return aa(length(vec2(max(max(a - x, x - b), 0.), y)) - t); }
  void put(inout vec4 o, vec3 c, float a) { a = clamp(a, 0., 1.); o.rgb = mix(o.rgb, c, a / max(1. - (1. - a) * (1. - o.a), 1e-4)); o.a = 1. - (1. - a) * (1. - o.a); }
  #if FLAT == 1 // the women: flat and blocky
  // a straight bar with stepped, blocky ends (lash and brow): x along it, a..b its ends, th its thickness
  #if DEAD == 1 && FACE == 0 // the wide open mouth, traced point by point: a fang on the peak at each corner, between them the upper lip is TWO sagging curves joined in a hump
  const vec2 LIP[66] = vec2[66](vec2(-0.995, -0.098), vec2(-0.989, -0.046), vec2(-0.968, 0.008), vec2(-0.943, 0.062), vec2(-0.920, 0.115), vec2(-0.892, 0.168), vec2(-0.856, 0.216), vec2(-0.799, 0.262), vec2(-0.733, 0.302), vec2(-0.686, 0.330), vec2(-0.623, 0.319), vec2(-0.534, 0.303), vec2(-0.448, 0.294), vec2(-0.377, 0.293), vec2(-0.309, 0.298), vec2(-0.242, 0.309), vec2(-0.174, 0.328), vec2(-0.106, 0.353), vec2(-0.041, 0.376), vec2(0.019, 0.397), vec2(0.076, 0.415), vec2(0.134, 0.428), vec2(0.195, 0.433), vec2(0.256, 0.433), vec2(0.314, 0.428), vec2(0.367, 0.416), vec2(0.418, 0.399), vec2(0.474, 0.381), vec2(0.541, 0.363), vec2(0.614, 0.343), vec2(0.686, 0.330), vec2(0.762, 0.328), vec2(0.838, 0.332), vec2(0.892, 0.335), vec2(0.917, 0.308), vec2(0.952, 0.268), vec2(0.979, 0.227), vec2(0.993, 0.185), vec2(0.999, 0.141), vec2(1.000, 0.103), vec2(0.996, 0.075), vec2(0.985, 0.053), vec2(0.969, 0.026), vec2(0.950, -0.007), vec2(0.924, -0.044), vec2(0.881, -0.093), vec2(0.814, -0.161), vec2(0.729, -0.240), vec2(0.644, -0.309), vec2(0.569, -0.361), vec2(0.493, -0.403), vec2(0.402, -0.438), vec2(0.286, -0.468), vec2(0.154, -0.490), vec2(0.021, -0.505), vec2(-0.114, -0.511), vec2(-0.250, -0.510), vec2(-0.371, -0.500), vec2(-0.468, -0.484), vec2(-0.550, -0.459), vec2(-0.634, -0.423), vec2(-0.733, -0.367), vec2(-0.834, -0.300), vec2(-0.912, -0.237), vec2(-0.959, -0.188), vec2(-0.985, -0.144));
  float lip(vec2 p) { float d = 9., s = 1.; for (int i = 0, j = 65; i < 66; j = i++) { vec2 e = LIP[j] - LIP[i], w = p - LIP[i], b = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.); d = min(d, dot(b, b)); bvec3 c = bvec3(p.y >= LIP[i].y, p.y < LIP[j].y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; } return s * sqrt(d); }
  float tri(vec2 p, vec2 a, vec2 b, vec2 c) { vec2 x = b - a, y = c - b, z = a - c; return max(max(dot(p - a, vec2(x.y, -x.x)) / length(x), dot(p - b, vec2(y.y, -y.x)) / length(y)), dot(p - c, vec2(z.y, -z.x)) / length(z)); }
  #endif
  float bar(float x, float y, float a, float b, float th) { float d = max(max(a + .13 - x, x - b + .12), abs(y) - th * .5); d = min(d, max(max(a + .34 - x, x - b), abs(y - th * .3) - th * .26)); d = min(d, max(max(a - x, x - b + .42), abs(y + th * .3) - th * .26)); return aa(d); }
  float lidY(float x, float lid, vec2 h) { float u = clamp(x / h.x, -1.25, 1.25); return mix(h.y, -h.y * .5, lid) - L.z * u * h.y * .8 + (DEAD == 1 ? 0. : .34) * K.x * lid * step(.75, lid) * (1. - u * u); }
  #if GRID == 1 // on the skin's own pixels: two by two, the colour in the inner half, the skin's shade over the upper half
  void eye(float s, vec2 h, inout vec4 o) { vec2 e = vec2(vF.x * s - G.x, vF.y - G.y); float open = 1. - L.x, yT = lidY(e.x, L.x, h), yB = -h.y + L.y * h.y * .8; float in_ = aa(max(abs(e.x) - h.x, max(e.y - yT, yB - e.y))) * smoothstep(.02, .1, open), up = aa(-e.y);
    float ir = aa(e.x - gz.x * s * .3 - (L.w - 1.) * .6); vec3 c = mix(mix(vec3(.88, .86, .85), gI, ir), mix(gS, gS * vec3(.36, .42, .5), ir), up); c = mix(c, vec3(1.), G2.y); put(o, c, in_); eEm += in_ * mix(c * .16 * (1. - up), vec3(.75, .86, 1.05), G2.y);
    float la = max(bx(e - vec2(.0, yT - .1), vec2(1.02, .13)), bx(e - vec2(1.2, yT - .26), vec2(.2, .2)) * step(L.x, .8)); put(o, ink, la); eEm *= 1. - la; }
  #else
  void eye(float s, vec2 h, inout vec4 o) { float lx = DEAD == 1 && s < 0. ? mix(L.x, 1., K.x) : L.x; vec2 e = vec2(vF.x * s - G.x, vF.y - G.y); float open = 1. - lx, yT = lidY(e.x, lx, h), yB = -h.y + L.y * h.y * 1.1; float in_ = aa(max(abs(e.x) - h.x, max(e.y - yT, yB - e.y))) * smoothstep(.02, .1, open);
    vec3 c = vec3(.97); // flat: white, one square of colour, one square pupil, no shine
    vec2 q = e - vec2(-.04, .06) * G.z - vec2(gz.x * s * .34, gz.y * .22) * G.z, r = (CUTE == 1 ? vec2(.7, .82) : MALE == 1 ? vec2(.64, .8) : vec2(.54, .72)) * L.w * G.z; float ir = bx(q, r), pu = bx(q - vec2(0., .1 * r.y), r * (MALE == 1 ? vec2(.62, .66) : vec2(.52, .54)));
    if (DEAD == 1) { // a nearly square iris near the nose, an even dark frame round a pure black pupil
      q = e - vec2(-.24, -.06) - vec2(gz.x * s * mix(.3, .66, smoothstep(.45, 1., abs(gz.x))), gz.y * mix(.12, .44, smoothstep(.35, 1., gz.y) + .7 * smoothstep(.6, 1., -gz.y))); /* a high look really lifts the pupil under the lid, a deep one lowers it */ r = vec2(.56, .67) * mix(1., L.w, .6); ir = bx(q, r); pu = bx(q, r * .6); { float v = q.y / r.y; c = mix(c, mix(mix(gB, gI, aa(-(v + .62) * r.y)), gT, aa(-(v - .12) * r.y)), ir); } /* the iris may have three tones: top, middle, bottom */ c = mix(c, pC, pu); }
    else { c = mix(c, iC * 1.7, ir); c = mix(c, iC * (.06 + G2.w * .5), pu); } c = mix(c, vec3(1.), G2.y); put(o, c, in_); eEm += in_ * G2.y * vec3(.75, .86, 1.05); eEm += in_ * (1. - G2.y) * ((1. - ir) * vec3(.1) + iC * ir * (1. - pu) * .25); eEm += in_ * ir * (1. - pu) * G2.w * vec3(.55, .06, 1.5);
    float lo = aa(max(max(-h.x - e.x, e.x - h.x * 1.12), abs(e.y - yB + .02) - mix(.03, .055, step(h.x * .55, e.x)))) * step(.12, open); put(o, ink, lo);
    float la = bar(e.x, e.y - yT - .08, -h.x * 1.1, h.x * 1.16, (DEAD == 1 ? .25 : .3) * mix(.8, 1., G.w)); if (WING == 1) la = max(la, max(bx(e - vec2(h.x * 1.2, yT + .3), vec2(.24, .15)), bx(e - vec2(h.x * 1.38, yT + .55), vec2(.13, .14)))); // a winged corner
    put(o, ink, la); eEm *= 1. - max(la, lo); }
  #endif
  void brow(float s, vec2 h, inout vec4 o) { vec2 e = vec2(vF.x * s - G.x, vF.y - G.y); float x = e.x, y = h.y + (DEAD == 1 ? .52 : .66) + B.x * .55 - B.y * .75 * x / G.z; if (CUTE == 1) { put(o, bC, bx(vec2(x - .1, e.y - y - .1), vec2(h.x * .62, .1))); return; } // small soft brows in the colour of the hair
    if (DEAD == 1) { put(o, ink, bar(x, e.y - y, -h.x * 1.02, s > 0. ? 1.2 : 1.6, .21)); return; } // its outer end tucks under the hair, nothing sticks out
    put(o, ink, bar(x, e.y - y, -h.x * 1.02, h.x * 1.22, (DEAD == 1 ? .21 : .3) * mix(.85, 1., G.w)));
    float fx = x - h.x * 1.22, fy = e.y - (h.y + .66 + B.x * .55 - B.y * .75 * h.x * 1.22 / G.z); float hk = max(aa(max(abs(fx - .1) - .17, abs(fy + .03) - .055)), aa(max(abs(fx - .22) - .06, abs(fy + .14) - .12))); put(o, ink, hk * K.w); }
  #else // everybody else: drawn anime eyes
  float lidY(float x, float lid, vec2 h) { float u = clamp(x / h.x, -1.25, 1.25); return mix(h.y, -h.y * .42, lid) - L.z * u * h.y * 1.15 + (.1 * (1. - lid) + .42 * K.x * lid) * (1. - u * u); }
  void eye(float s, vec2 h, inout vec4 o) { vec2 e = vec2(vF.x * s - G.x, vF.y - G.y); float open = 1. - L.x, yT = lidY(e.x, L.x, h), yB = -h.y + L.y * h.y * 1.1; float in_ = aa(max(abs(e.x) - h.x, max(e.y - yT, yB - e.y))) * smoothstep(.02, .1, open);
    vec3 c = mix(vec3(.93, .94, .97), vec3(.55, .58, .72), .75 * aa(yT - .27 - e.y));
    vec2 q = e - vec2(-.1, .06) * G.z - vec2(gz.x * s * .42, gz.y * .3) * G.z, r = vec2(.5, .74) * L.w * G.z; float ir = bx(q, r), pu = bx(q - vec2(0., .2 * r.y), r * vec2(.54, .66));
    c = mix(c, mix(iC, iC * 1.9 + .03, aa(q.y + r.y * .5)), ir); c = mix(c, iC * .05, pu); float ca = bx(q - vec2(-.25 * s, .4) * r, r * vec2(.2, .17)); c = mix(c, vec3(1.), ca * .85);
    c = mix(c, vec3(1.), G2.y); put(o, c, in_); eEm += in_ * G2.y * vec3(.75, .86, 1.05); eEm += in_ * (1. - G2.y) * ((1. - ir) * vec3(.05) + iC * ir * (1. - pu) * .3 + ca * .3); eEm += in_ * ir * (1. - pu * .6) * G2.w * vec3(1.5, .35, 2.6);
    float lo = brush(e.x, e.y - yB, -h.x * .35, h.x * 1.02, .055, .7) * step(.12, open); put(o, ink, lo * .85);
    float la = brush(e.x, e.y - yT - .07, -h.x * 1.04, h.x * 1.24, .2 * mix(1., .72, L.x) * G.w, .68); put(o, ink, la);
    float fx = e.x - h.x * 1.02, fl = brush(fx, e.y - lidY(h.x * 1.1, L.x, h) - .12 - fx * 1.05, 0., .42, .1, .25) * K.w; put(o, ink, fl); eEm *= 1. - max(la, fl); }
  void brow(float s, vec2 h, inout vec4 o) { vec2 e = vec2(vF.x * s - G.x, vF.y - G.y); float x = e.x, y = h.y + .52 + B.x * .85 - B.y * 1.05 * x / G.z + .1 * (1. - x * x / (h.x * h.x)); put(o, ink, brush(x, e.y - y, -h.x * .82, h.x * 1.28, .15 * mix(1., G.w, .6), .4)); float fx = x - h.x; put(o, ink, brush(fx, e.y - (h.y + .52 + B.x * .85 - B.y * 1.05 * x / G.z) + .16 + fx * .3, 0., .5, .06, .4) * K.w); }
  #endif`;
const MAIN = `vec4 o = vec4(0.); eEm = vec3(0.); vec2 h = (GRID == 1 ? vec2(1.) : DEAD == 1 ? vec2(1.06, .84) : FLAT == 1 ? vec2(1.08, .94) : vec2(1.1, .88)) * G.z;
  #if FACE == 0
  #if PIX == 0 // Minecraft eyes stay as they are painted on the skin (eyes-minecraft.js)
  if (G2.z < .5) eye(-1., h, o); eye(1., h, o);
  #else // painted eyes: PE is the middle, line height and half width of the right one and the bend of the closed line, PF its lower edge, its upper edge and the upper edge with the painted lashes
  if (PE.z > .1) for (int i = 0; i < 2; i++) { vec2 e = vec2(vF.x * (i == 0 ? -1. : 1.) - PE.x, vF.y - PE.y); float r = abs(e.x) - PE.z - .04, shut = step(.62, L.x), half_ = step(.4, L.x) * step(1.5, PF.y - PF.x);
    float g = aa(max(r, max(PF.x - .04 - vF.y, vF.y - PF.y - .04))) * G2.y; put(o, vec3(1.), g); eEm += g * vec3(.75, .86, 1.05);
    float lid = step(max(r, max(mix(PF.x + 1., PF.x - .04, shut) - vF.y, vF.y - mix(PF.y, PF.z, shut) - .04)), 0.) * max(shut, half_); put(o, sC, lid); eEm *= 1. - lid;
    float u = clamp(e.x / PE.z, -1.25, 1.25); put(o, cC, shut * bx(e - vec2(0., .34 * PE.w * (1. - u * u) - L.z * u * .8), vec2(PE.z * 1.02, .13))); } // closed: one thin curved lash line, soft brown rather than black
  #endif
  { vec4 keep = o; vec2 m = vec2(vF.x, vF.y - K.y); if (DEAD == 1 && M.y > .8) { float c = cos(M.w), d = sin(M.w); m = vec2(m.x * c + m.y * d, m.y * c - m.x * d); } /* an open mouth may sit at a slant: M.w is its angle */ float hw = M.x * .5 * K.z, u = clamp(m.x / hw, -1.15, 1.15), op = smoothstep(.45, .8, M.y), ed = sqrt(max(0., 1. - u * u)); float y0 = (M.z * (u * u - .45) + M.w * .3 * u) * K.z * mix(1., .55, op), D = (M.y - .36) * 1.25 * K.z * op * mix(ed, pow(ed, .5), .5), y1 = y0 + D * .3, y2 = y0 - D * .7;
    float in_ = aa(max(abs(m.x) - hw, max(m.y - y1, y2 - m.y))) * step(.02, op); vec3 c = mix(vec3(.2, .012, .015), vec3(.72, .1, .06), aa(length((m - vec2(0., y0 - (M.y - .36) * .95 * K.z)) / vec2(hw * .8, (M.y - .36) * .62 * K.z + .01)) - 1.) * (1. - B.w));
    float tf = abs(abs(u) - .58), fang = aa(max(tf * hw - .13 * K.z + (y1 - m.y) * .55, y1 - m.y - .26 * K.z)); c = mix(c, vec3(.93), fang * G2.x); c = mix(c, mix(vec3(.86, .85, .84), vec3(.25, .12, .12), max(aa(abs(m.y - (y1 + y2) * .5) - .035), .6 * aa(abs(fract(u * 2.5) - .5) * hw / 2.5 - .02))), B.w); put(o, c, in_);
    #if MALE == 1 // the men and boys: a square mouth in steps, no curve and no lips
    { o = keep; hw *= 1.25; float st = .24 * K.z, a = abs(m.x), side = step(hw * .55, a) * sign(M.z) * step(.1, abs(M.z)) + step(hw * .3, m.x) * step(.15, M.w), yy = m.y - side * st; float hh = op * (M.y - .36) * .62 * K.z;
      float box = aa(max(a - hw, abs(m.y + hh * .3) - hh)) * step(.02, op), line = aa(max(a - hw - .02, abs(yy) - .13 * K.z)) * (1. - step(.02, op)), rim = aa(max(a - hw - .1 * K.z, abs(m.y + hh * .3) - hh - .1 * K.z)) * step(.02, op);
      vec3 q = mix(vec3(.16, .012, .015), vec3(.62, .1, .07), aa(max(a - hw * .6, m.y + hh * .75)) * (1. - B.w)); q = mix(q, vec3(.9), aa(max(a - hw * .82, hh * .45 - m.y - hh * .3)) * step(.9, M.y) * (1. - B.w)); q = mix(q, mix(vec3(.88), vec3(.25, .12, .12), aa(abs(m.y + hh * .3) - .035)), B.w);
      put(o, ink * .6, max(line, rim)); o.rgb = mix(o.rgb, q, box); }
    #else
    float ln = max(brush(m.x, m.y - y1, -hw, hw, .095 * mix(1., .8, op), .5), brush(m.x, m.y - y2, -hw, hw, .095 * mix(1., .8, op), .5));
    #if DEAD == 1 // thin ink: a small wave, or a smile that is broken in the middle; an open mouth is red, with a big tongue and no outline
    { o = keep; float st = step(.02, op), a = abs(m.x); float cy = mix(M.z * (u * u - .45) + M.w * .3 * u, .075 * cos(u * 4.9), G2.x * (1. - st)); float gap = 1. - (1. - G2.x) * step(.15, M.z) * aa(abs(u + .02) - .14);
      put(o, ink * .5, brush(m.x, m.y - cy, -hw, hw, .052, .5) * (1. - st) * (1. - B.w) * gap);
      { float g = B.w * (1. - st), k = abs(u), c = M.z * (u * u - .45 - .4 * (u * u * u - u)), le = .15 * K.z * pow(max(0., 1. - k / .66), 1.22), e = m.y - c, cut = aa(.022 - k); // a closed grin: ONE curve below, above it TWO curves that meet in a point in the middle; they run together into a dark stroke at each corner, and both are broken for a moment in the middle
        put(o, vec3(1., .985, .96), aa(max(-e, e - le)) * step(k, .64) * g * .42); put(o, ink * .7, max(aa(abs(e - le) - .0105), aa(abs(e) - .0105)) * step(a, hw) * g * .9 * cut); put(o, ink * .5, aa(max(abs(e) - .024 * mix(1., .6, smoothstep(.75, 1., k)), a - hw)) * smoothstep(.5, .68, k) * g); }
      float hh = (M.y - .36) * .62 + .001;
      if (st > 0. && M.x > 1.4 && B.w < .5) { vec2 k = vec2(1., hh / hw * 1.96), p = m / hw / k; float d = lip(p) * hw; put(o, ink * .6, aa(d - .026) * st); float t = p.x; vec3 q = mix(vec3(.085, .004, .004), vec3(.95, .075, .04), aa((p.y - .035 + .3 * t * t) * hw)); q = mix(q, vec3(.95), G2.x * max(aa(tri(p, vec2(-.68, .35), vec2(-.59, .235), vec2(-.52, .32)) * hw), aa(tri(p, vec2(.74, .35), vec2(.84, .225), vec2(.91, .34)) * hw))); put(o, q, aa(d) * st); }
      else { m.y -= 1.15 * min(M.z, 0.) * (min(u * u, 1.2) - .4); /* corners down */ float vy = m.y / hh * (m.y > 0. ? 1.75 : 1.), inn = aa((pow(abs(m.x) / hw, 2.8) + pow(abs(vy), 2.) - 1.) * hh * .4) * st; vec3 q = mix(vec3(.085, .004, .004), vec3(.9, .085, .045), aa(length((m - vec2(0., -hh * .85)) / vec2(hw * 1.05, hh * .92)) - 1.) * (1. - B.w));
      q = mix(q, vec3(.95), G2.x * step(1.2, M.x) * aa(max(abs(a - hw * .7) - .06, hh * .34 - m.y))); q = mix(q, mix(vec3(.9), vec3(.25, .12, .12), .3 * aa(abs(fract(u * 1.5) - .5) * hw / 1.5 - .014)), B.w); /* ONE row of teeth: a line across the middle reads as two rows stacked */ put(o, ink * .6, aa((pow(abs(m.x) / (hw + .035), 2.8) + pow(abs(m.y / (hh + .035) * (m.y > 0. ? 1.75 : 1.)), 2.) - 1.) * hh * .4) * st); put(o, q, inn); } }
    #endif
    #if DEAD == 0
    put(o, ink * .6, ln);
    #if MALE == 0 // in pain (teeth, corners down) all the girls have the same pale arch
    { float hurt = smoothstep(.35, .85, B.w) * smoothstep(.45, .6, M.y) * step(M.z, 0.), hh = ((M.y - .36) * .62 + .001) * K.z, y = m.y - 1.15 * min(M.z, 0.) * (min(u * u, 1.2) - .4) * K.z, up = y > 0. ? 1.75 : 1.; vec4 arch = keep;
      put(arch, ink * .6, aa((pow(abs(m.x) / (hw + .035), 2.8) + pow(abs(y / (hh + .035) * up), 2.) - 1.) * hh * .4)); put(arch, mix(vec3(.9), vec3(.25, .12, .12), .3 * aa(abs(fract(u * 1.5) - .5) * hw / 1.5 - .014)), aa((pow(abs(m.x) / hw, 2.8) + pow(abs(y / hh * up), 2.) - 1.) * hh * .4)); o = mix(o, arch, hurt); }
    #endif
    #endif
    #endif
    o = mix(o, keep, pm); // the mouth is painted on the skin
  }
  float dk = B.z * aa(G.y + .1 - vF.y) * .8; put(o, vec3(.012, .012, .02), dk); eEm *= 1. - dk;
  #else
  brow(-1., h, o); brow(1., h, o);
  #endif
  if (o.a < .004) discard; diffuseColor.rgb *= o.rgb; diffuseColor.a = o.a;`;

export function makeEyes(head, { iris, skin, hair, lips, id = 0, big = 1, kid = 0, lash = 0, one = 0, flat = 0, male = 0, front = .5, grid = null, tones, cute = 0, soft = 0, wing = 0, dead = 0, pix = 0 }) {
  const col = c => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace), I = col(iris), hs = {}; I.getHSL(hs); I.setHSL(hs.h, Math.min(.7, hs.s), clamp(hs.l * 1.2, .09, .2));
  const v4 = () => ({ value: new THREE.Vector4() }), U = { gz: { value: new THREE.Vector2() }, L: v4(), B: v4(), M: v4(), K: v4(), G: v4(), G2: v4(), PE: v4(), PF: v4(), pm: { value: 0 }, cC: { value: col(skin).multiply(new THREE.Color(.07, .038, .04)) },  iC: { value: I }, sC: { value: col(skin) }, ink: { value: col(hair).multiplyScalar(.035) }, lp: { value: lips ? col(lips) : col(skin).multiply(new THREE.Color(.5, .2, .19)) } };
  U.bC = { value: col(hair) }; if (cute) U.ink.value = col(hair).multiplyScalar(.1);
  U.pC = { value: tones?.[2] ? col(tones[2]) : new THREE.Color(.003, .003, .003) }; U.gT = { value: col(tones?.[0] || iris) }; U.gB = { value: col(tones?.[1] || iris) }; U.gI = { value: col(grid?.iris || iris) }; U.gS = { value: col(grid?.shade || iris) }; if (grid) U.ink.value = col(grid.lash).multiplyScalar(.3); // grid: { iris, shade, lash } read from the skin
  U.G.value.set(...(grid ? [2, 2] : dead ? [1.97, 2.32] : flat ? [1.98, 2.8] : kid ? [2.08, 3.05] : [2, 3.3]), kid ? 1.16 : Math.max(1, big * .98), lash ? 1 : .8);
  const layer = (n, z) => { const m = new THREE.MeshStandardMaterial({ roughness: .75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); m.defines = { ...m.defines, FACE: n, FLAT: flat || male ? 1 : 0, MALE: male ? 1 : 0, CUTE: cute ? 1 : 0, WING: wing ? 1 : 0, DEAD: dead ? 1 : 0, GRID: grid ? 1 : 0, PIX: pix ? 1 : 0 }; m.customProgramCacheKey = () => 'face' + n + (pix ? 'pix' : '') + (dead ? 'dead' : wing ? 'wing' : cute ? 'cute' : grid ? 'grid' : male ? 'male' : flat ? 'flat' : '');
    m.onBeforeCompile = q => { Object.assign(q.uniforms, U); q.vertexShader = 'varying vec2 vF;\n' + q.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvF = position.xy / ${PX.toFixed(6)} + vec2(0., 4.);`); q.fragmentShader = GLSL.replace('vec3 iC,', 'vec4 G2, PE, PF; uniform float pm; uniform vec3 cC, bC, lp, gI, gS, gT, gB, pC, iC,') + '\n' + q.fragmentShader.replace('#include <map_fragment>', MAIN).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += eEm;'); };
    const e = new THREE.Mesh(new THREE.PlaneGeometry((n ? dead ? 10 : 9 : 8) * PX, 8 * PX), m); e.position.set(0, 4 * PX, (4 + z) * PX); e.receiveShadow = true; e.userData.face = 1; e.renderOrder = n + 1; head.add(e); return e; };
  const f0 = layer(0, .03), f1 = layer(1, dead ? dead < 1 ? dead : .6 : front + .12);
  const wander = t => { const q = t / 1.25 + id * .37, n = Math.floor(q), k = ss(0, .06, q - n), at = i => [(H(i + id * 9) - .5) * .9, (H(i * 1.7 + id * 5) - .5) * .4]; const a = at(n - 1), b = at(n); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
  const blink = t => { const P = 3.3 + H(id + 3) * .9, n = Math.floor(t / P + id * .31), u = (t / P + id * .31 - n) * P - H(n + id) * 1.4; return u > 0 && u < .19 ? Math.sin(Math.PI * u / .19) ** .6 : 0; };
  return { /** what blender/faces.py needs to draw the same face from shapes; no style: that one stays a picture */ face: { style: grid || cute || wing ? '' : pix ? 'painted' : dead ? 'girl' : male ? 'boy' : flat ? 'woman' : '', mouth: dead ? 'girl' : male ? 'boy' : 'woman', kid, G: U.G.value, K: U.K.value, inks: U, browZ: f1.position.z - f0.position.z }, /** the coloured part shines violet by itself */ shine: 0, /** 0..1: eyes without pupils that shine white */ glow: 0, /** 1: no drawn mouth, the skin shows its own */ quiet(v) { U.pm.value = v; if (v) this.face.mouth = ''; }, haunt(k) { this.glow = k; U.G2.value.y = k; }, mats: [f0.material, f0.material, f1.material], tint() {}, /** where Minecraft eyes are painted */ line: U.PE.value, box: U.PF.value, show: v => { f0.visible = v; f1.visible = v && !pix; },
    /** L: numbers from LOOKS; gz: [x, y] in -1..1, or null to look around on its own. */
    set(L, t, gz) { if (wing) L = { ...L, lid: L.lid > .8 ? L.lid : Math.min(.6, L.lid + .13), sl: L.sl - .07, sm: L.sm + (L.mc >= 0 && L.mh < .5 ? .22 : 0) }; /* heavy lids, corners up, half a smirk */ const g = gz || wander(t), bl = L.still ? 0 : blink(t), lid = Math.max(grid || cute ? clamp((L.lid - .16) / .84) : L.lid, bl); U.L.value.set(clamp(lid + Math.max(0, -g[1]) * .14 * (1 - lid), dead ? -.2 : 0, 1), L.low, L.sl, L.ir); U.B.value.set(L.by - bl * .08 + g[1] * .08, L.br, L.sh, L.gr); U.M.value.set(L.mw, L.mh, L.mc, L.sm); U.K.value.set(dead ? L.wk || 0 : L.lid > .8 ? L.cu : -.4, kid ? 1.02 : grid ? .74 : dead ? .74 : flat ? 1.08 : 1.38, kid ? .85 : grid ? .7 : 1, lash); U.G2.value.set(dead ? Math.max(L.wv || 0, L.mh > .5 ? L.fg : 0) : L.fg * (cute || soft ? 0 : kid ? .6 : 1), this.glow || 0, one, this.shine || 0); U.gz.value.set(clamp(g[0], -1, 1), clamp(g[1], -1, 1)); },
    /** Turn the eyes to a point in the world; call after the head is posed. */
    aim(p, wide = .62) { const q = head.worldToLocal(p.clone()).divideScalar(PX); q.y -= grid || dead ? 2 : flat ? 2.8 : 3.4; const d = Math.max(2, q.z); return [clamp(Math.atan2(q.x, d) / wide, -1, 1), clamp(Math.atan2(q.y, Math.hypot(q.x, d)) / .5, -1, 1)]; } };
}

/** Hair with real thickness: every hair pixel of the head stands out a little, strand by strand. at(x, y) reads the skin, hair(rgb) says what counts. */
export function makeHair(head, at, hair, layer = 0, fringe = 9, dye, flat) {
  const P = [], C = [], NN = [], c = new THREE.Color(); let front = 0; const uo = layer ? 32 : 0;
  const cube = (o, X, Y, Z, w, d, rgb) => { c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace); const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const q = V().copy(o).addScaledVector(X, p.getX(i) * w[0]).addScaledVector(Y, p.getY(i) * w[1]).addScaledVector(Z, (p.getZ(i) + .5) * (d + .2) - .2); P.push(q.x * PX, q.y * PX, q.z * PX); const m = V().addScaledVector(X, n.getX(i)).addScaledVector(Y, n.getY(i)).addScaledVector(Z, n.getZ(i)); NN.push(m.x, m.y, m.z); C.push(c.r, c.g, c.b); } };
  const sides = [[8, 8, V(1, 0, 0), V(0, 0, 1), 0], [24, 8, V(-1, 0, 0), V(0, 0, -1), 1], [0, 8, V(0, 0, 1), V(-1, 0, 0), 2], [16, 8, V(0, 0, -1), V(1, 0, 0), 3]], up = V(0, 1, 0);
  for (const [u, v, X, Z, k] of sides) for (let i = 0; i < 8; i++) { let run = 1; for (let j = 0; j < 8; j++) { let px = at(u + uo + i, v + j); if (dye && !k && j > 2 && px[3] >= 100 && Math.max(px[0], px[1], px[2]) < 60) px = [...dye, 255]; /* an eye painted on the skin becomes hair */ if (px[3] < 100 || !hair(px)) { run = 0; continue; } if (!layer && at(u + 32 + i, v + j)[3] >= 100) { run = 1; continue; } if (!layer && !k && j > 2 && i > 0 && i < 7) continue; if (layer && !k && j >= fringe && (flat || j < 7) && i > 0 && i < 7) continue; // the eyes and brows need this part of the face
 if (!run && !layer) continue; let d; const st = H((i >> 1) + k * 7.3); d = (layer ? .66 : .34) + .42 * st + (j < 2 ? .1 : 0) - (k && j > 5 ? .12 : 0); const low = flat && !k && j > 1; if (low) d = (layer ? .34 : .16) + .1 * st; /* flat around the eyes, so nothing hides them and the brows sit close */ if (!k && !(flat && j < 2)) front = Math.max(front, d); const o = V().addScaledVector(X, i - 3.5).addScaledVector(Z, 4).add(V(0, 7.5 - j, 0)); cube(o, X, up, Z, [1.001, 1.001], d, px); } }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const px = at(8 + uo + i, j); if (px[3] < 100 || !hair(px) || !layer && at(40 + i, j)[3] >= 100) continue; cube(V(i - 3.5, 8, j - 3.5), V(1, 0, 0), V(0, 0, 1).negate(), up, [1.001, 1.001], (layer ? .6 : .3) + .4 * H((i >> 1) + (j > 4 ? 3 : 9)), px); }
  if (!P.length) return null; const g = new THREE.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', NN], ['color', C]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })); m.castShadow = m.receiveShadow = true; head.add(m); m.userData.front = front; return m;
}
