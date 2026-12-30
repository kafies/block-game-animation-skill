// Sunlight that falls through a hole in a wall and shows in the dusty air. The rays are parallel, so the shape of the light is the shape of the hole: every point in the room looks back towards the sun and asks whether the wall is open there.
// Whoever stands in the light throws a dark shaft through the dust, read from the shadows of the sun.
import { THREE, V } from './core.js';
const { max, min } = Math, N = 144;
export class Beam {
  /** room: [x0, y0, z0, x1, y1, z1], the air inside; wall: [z0, z1], its inner and outer face, with the sun beyond z1; open(x, y): is the wall gone at this block? */
  constructor(S, { room, wall, open }) {
    const [x0, y0, , x1, y1] = room, w = x1 - x0, h = y1 - y0, R = 8, d = new Uint8Array(w * R * h * R * 4); for (let j = 0; j < h * R; j++) for (let i = 0; i < w * R; i++) { const k = (j * w * R + i) * 4; d[k] = d[k + 1] = d[k + 2] = open(x0 + Math.floor(i / R), y0 + Math.floor(j / R)) ? 255 : 0; d[k + 3] = 255; }
    const map = new THREE.DataTexture(d, w * R, h * R); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    const p = [], ix = []; for (let i = 0; i < N; i++) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x, y, N - 1 - i); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } // slices across the view, the farthest first
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    this.u = { map: { value: map }, lo: { value: V(...room.slice(0, 3)) }, hi: { value: V(...room.slice(3)) }, wall: { value: new THREE.Vector2(...wall) }, dir: { value: V(0, .2, 1) }, col: { value: new THREE.Color() }, k: { value: 0 }, t: { value: 0 }, near: { value: .3 }, dz: { value: .2 }, sh: { value: null }, sm: { value: null }, body: { value: 1 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `uniform float near,dz;varying vec3 P;void main(){float d=near+(position.z+.5)*dz;vec4 v=vec4(position.x*d/projectionMatrix[0][0]*1.02,position.y*d/projectionMatrix[1][1]*1.02,-d,1.);P=(inverse(viewMatrix)*v).xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `#include <packing>
uniform sampler2D map,sh;uniform mat4 sm;uniform float body;uniform vec3 lo,hi,dir,col;uniform vec2 wall;uniform float k,t,dz;varying vec3 P;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float at(float z){vec2 q=(P+dir*((z-P.z)/dir.z)).xy;vec2 s=(q-lo.xy)/(hi.xy-lo.xy);if(s.x<0.||s.y<0.||s.x>1.||s.y>1.)return 0.;return texture2D(map,s).r;}
float lit(vec2 o){vec4 q=sm*vec4(P,1.);return q.z>1.?1.:step(q.z-.0006,unpackRGBAToDepth(texture2D(sh,q.xy+o)));}
void main(){if(any(lessThan(P,lo))||any(greaterThan(P,hi))||P.z>wall.x)discard;float a=at(wall.x)*at(wall.y);if(a<.004)discard;
if(body>0.){const float e=.0007;a*=mix(1.,.25*(lit(vec2(e,e))+lit(vec2(-e,e))+lit(vec2(e,-e))+lit(vec2(-e,-e))),body);}
float dust=.55+.9*n(P*vec3(1.1,1.1,.8)+vec3(t*.12,-t*.07,t*.05))*n(P*2.7-vec3(t*.1,t*.05,0.));gl_FragColor=vec4(col*a*dust*k*dz*exp(-(wall.x-P.z)*.05),1.);}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.name = 'beam'; S.add(this.m); this.m.onBeforeRender = () => { const q = S.sun.shadow; this.u.sh.value = q.map?.texture || null; this.u.sm.value = q.matrix; this.m.material.uniformsNeedUpdate = true; }; this.S = S; this.wall = wall; this.room = room;
  }
  /** k: how strong the beam is; far: how deep the view is filled with it; body: how dark the shafts behind people are (0 = none). The direction and the colour are those of the sun of the shot. */
  frame(t, k = 1, far = 14, body = .85) { const e = this.S.e; this.m.visible = k > .003; this.u.k.value = k * .11; this.u.t.value = t; this.u.body.value = body; this.u.dir.value.copy(e.dir); this.u.col.value.copy(e.sun); this.u.dz.value = far / N; }
}
