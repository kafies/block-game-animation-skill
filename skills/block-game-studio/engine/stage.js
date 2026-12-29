// Stage: sky, sea, lights, post-processing and the per-frame driver.
import { THREE, V, clamp, lerp, ss, rng, Swarm, glow, pixTex, mcImage } from './core.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { WIND } from './world.js';
import { Air } from './look.js';

/** Lens: depth of field and light shafts, done on the raw frame before bloom so bright points open into soft discs. */
class Lens extends Pass {
  constructor(w, h) { super(); this.air = new Air(w, h); this.u = { t: { value: null }, d: { value: null }, nf: { value: new THREE.Vector2(.05, 1500) }, res: { value: new THREE.Vector2(w, h) }, foc: { value: 10 }, ap: { value: 0 }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, sh: { value: 0 } };
    this.q = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D t,d;uniform vec2 nf,res;uniform float foc,ap,sh;uniform vec3 sun,sunC;varying vec2 u;
      float lin(float z){z=z*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
      float coc(float z){return min(ap*abs(z-foc)/z,.026)*res.x;}
      void main(){vec3 c=texture2D(t,u).rgb;if(ap>0.){float z0=lin(texture2D(d,u).r),c0=coc(z0);vec3 a=c;float n=1.;float R=.026*res.x;for(int i=0;i<72;i++){float r=sqrt((float(i)+.5)/72.)*R,g=float(i)*2.399963;vec2 q=u+vec2(cos(g),sin(g))*r/res;float z=lin(texture2D(d,q).r),k=coc(z);if(z>z0)k=min(k,c0*2.);float m=smoothstep(r-1.5,r+1.5,k);a+=mix(a/n,min(texture2D(t,q).rgb,vec3(9.)),m);n+=1.;}c=a/n;}if(!(c.r+c.g+c.b<1e4&&min(c.r,min(c.g,c.b))>-1e4))c=vec3(0.);c=max(c,vec3(0.));
        if(sh>0.&&sun.z>0.){vec2 v=(sun.xy-u)/36.,p=u;float s=0.,w=1.;for(int i=0;i<36;i++){p+=v;if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.)s+=step(.99995,texture2D(d,p).r)*w;w*=.965;}float f=length((sun.xy-u)*vec2(res.x/res.y,1.));c+=sunC*sh*s/22.*exp(-f*2.1);}
        gl_FragColor=vec4(min(c,vec3(1e3)),1.);}` })); }
  render(r, w, b) { this.u.t.value = this.air.render(r, b.texture, b.depthTexture, this.cam, this.env); this.u.d.value = b.depthTexture; r.setRenderTarget(this.renderToScreen ? null : w); this.q.render(r); }
}

export const ENV = {
  //        zenith        horizon        fog density  sun colour/int      sun dir           ambient sky/ground/int       sea deep/shallow      wave stars cloud
  dusk:  { top: '#2b3f86', hor: '#ff9350', fog: .0045, sun: '#ffb070', si: 3.0, dir: [.22, .16, 1], sky: '#8fa0e0', gnd: '#7a5a50', hi: 1.15, deep: '#15264d', shal: '#2f5d86', wave: .10, stars: .25, cloud: .8, disc: 1 },
  day:   { top: '#3f86dd', hor: '#bfe2f7', fog: .0040, sun: '#fff0d0', si: 3.4, dir: [.6, .8, .5], sky: '#bcd8ff', gnd: '#8a8468', hi: 1.3, deep: '#1b5c96', shal: '#3f9fc4', wave: .10, stars: 0, cloud: 1, disc: 1 },
  dawn:  { top: '#5f8fdc', hor: '#ffc890', fog: .0055, sun: '#ffd09a', si: 3.2, dir: [-.42, .26, 1], sky: '#b9c8f5', gnd: '#8f7462', hi: 1.3, deep: '#25507f', shal: '#5c98b0', wave: .08, stars: 0, cloud: 1, disc: 1 },
  night: { top: '#04060f', hor: '#101c36', fog: .0060, sun: '#8fb0ff', si: 1.1, dir: [-.5, .7, -.3], sky: '#45599a', gnd: '#181c28', hi: 1.05, deep: '#040a18', shal: '#0c1c33', wave: .09, stars: 1, cloud: .25, disc: 0 },
  storm: { top: '#06080d', hor: '#1d2733', fog: .0160, sun: '#8aa0c0', si: 1.3, dir: [.5, .6, .8], sky: '#6b80a6', gnd: '#20242c', hi: 1.7, deep: '#060c14', shal: '#1a2b38', wave: .55, stars: 0, cloud: .9, disc: 0 },
  black: { top: '#020308', hor: '#060a15', fog: .0060, sun: '#7f9cf0', si: .8, dir: [-.6, .6, .5], sky: '#42558f', gnd: '#10131d', hi: 1.0, deep: '#02050d', shal: '#071020', wave: .07, stars: .35, cloud: .1, disc: 0 },
  moonlit: { top: '#0b1638', hor: '#25406e', fog: .0125, sun: '#a9c4ff', si: 1.9, dir: [-.45, .7, .75], sky: '#6f8ed0', gnd: '#2a3040', hi: 1.35, deep: '#071a33', shal: '#1d4a63', wave: .03, stars: 1, cloud: .3, disc: 0 },
  dread: { top: '#04060d', hor: '#101a2b', fog: .022, sun: '#7f9ad0', si: .9, dir: [-.45, .7, .6], sky: '#465a88', gnd: '#141820', hi: .95, deep: '#050d18', shal: '#122a38', wave: .03, stars: .5, cloud: .2, disc: 0 },
  morning: { top: '#5c95e4', hor: '#f6dcb4', fog: .0065, sun: '#ffe2b0', si: 3.4, dir: [.55, .5, .8], sky: '#c4d8ff', gnd: '#8d7d62', hi: 1.35, deep: '#1a5a80', shal: '#49a5ad', wave: .03, stars: 0, cloud: .9, disc: 1 },
};
const COL = ['top', 'hor', 'sun', 'sky', 'gnd', 'deep', 'shal'];
const parse = e => { const o = { ...e }; COL.forEach(k => o[k] = new THREE.Color(e[k])); o.dir = V(...e.dir).normalize(); return o; };
export function env(a, b, k = 0) { const A = parse(ENV[a]); if (!b) return A; const B = parse(ENV[b]); for (const n in A) COL.includes(n) ? A[n].lerp(B[n], k) : n === 'dir' ? A.dir.lerp(B.dir, k).normalize() : typeof A[n] === 'number' && (A[n] = lerp(A[n], B[n] ?? A[n], k)); return A; }

const NL = 64;
const NOISE = `float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;

export class Stage {
  constructor(w, h) {
    this.w = w; this.h = h;
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.3;
    document.body.append(r.domElement);
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.FogExp2(0, .005);
    this.cam = new THREE.PerspectiveCamera(50, w / h, .05, 1500);
    this.hemi = new THREE.HemisphereLight(); this.rim = new THREE.HemisphereLight(); s.add(this.hemi, this.rim);
    const d = this.sun = new THREE.DirectionalLight(); d.castShadow = true; d.shadow.mapSize.set(4096, 4096); d.shadow.bias = -.00003; d.shadow.normalBias = .003; /* tiny on purpose: larger values cut the shadow away from the feet in low sun */ s.add(d, d.target);
    this.pool = Array.from({ length: 6 }, (_, i) => { const p = new THREE.PointLight('#fff', 0, 20, 1.7); if (i === 0) { p.castShadow = true; p.shadow.mapSize.set(1024, 1024); p.shadow.bias = -.004; p.shadow.camera.near = .25; } s.add(p); return p; });
    this.makeSky(); this.makeSea();
    this.rain = new Swarm(1400, new THREE.MeshBasicMaterial({ color: '#9fb6d6', transparent: true, opacity: .34 }), [.018, .75, .018]); s.add(this.rain.m);
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
    const c = this.comp = new EffectComposer(r, rt); c.setSize(w, h);
    c.addPass(new RenderPass(s, this.cam)); c.addPass(this.lens = new Lens(w, h)); c.addPass(this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), .55, .7, .95)); c.addPass(new OutputPass());
    c.addPass(this.grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, fade: { value: 0 }, flash: { value: 0 }, zoom: { value: 0 }, zc: { value: new THREE.Vector2(.5, .5) }, ink: { value: 0 }, sat: { value: 1.36 }, inkA: { value: new THREE.Color('#07060c') }, inkB: { value: new THREE.Color('#ffffff') }, inkT: { value: .4 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float time,fade,flash,zoom,ink,inkT,sat;uniform vec2 zc;uniform vec3 inkA,inkB;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+time)*43758.5);}
        void main(){vec3 c=texture2D(tDiffuse,u).rgb;if(zoom>.004){float q=h(u*733.),far=smoothstep(.06,.55,length((u-zc)*vec2(.62,1.)));vec3 s=vec3(0.);for(int i=0;i<16;i++)s+=texture2D(tDiffuse,mix(u,zc,(float(i)+q)/16.*zoom*far)).rgb;c=s/16.;}float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat)*1.09;c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.58);c+=vec3(-.006,.0,.014)*(1.-l)*(1.-l)+vec3(.012,.004,-.012)*l*l;
        c*=1.-.28*pow(length((u-.5)*vec2(.9,1.15))*1.25,2.6);c+=(h(u*901.)-.5)*.018;c=mix(c,vec3(.93,.96,1.),flash);if(ink>.01){float d=dot(c,vec3(.36,.5,.14));c=mix(c,mix(inkA,inkB,smoothstep(inkT-.035,inkT+.035,d)),ink);}gl_FragColor=vec4(c*(1.-fade),1.);}` }));
    this.actors = [];
  }
  makeSky() {
    this.skyU = { top: { value: null }, hor: { value: null }, sunC: { value: null }, dir: { value: null }, stars: { value: 0 }, cloud: { value: 0 }, disc: { value: 0 }, time: { value: 0 }, moonD: { value: V(0, 1, 0) }, moonK: { value: 0 }, moonT: { value: pixTex(32, 32, (x, y) => { const d = mcImage('environment/celestial/moon/full_moon'), i = (Math.floor(y * d.height / 32) * d.width + Math.floor(x * d.width / 32)) * 4; return [d.data[i], d.data[i + 1], d.data[i + 2], d.data[i + 3]]; }) } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,hor,sunC,dir;uniform float stars,cloud,disc,time,moonK;uniform vec3 moonD;uniform sampler2D moonT;${NOISE}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.62));
        float sd=max(dot(v,dir),0.);c+=sunC*(pow(sd,9.)*.12+pow(sd,60.)*.28)*disc;
        vec2 g=floor(v.xy/(abs(v.z)+.35)*150.);float s=step(.9965,h2(g+step(0.,v.z)*77.));c+=vec3(.8,.9,1.)*s*stars*(.4+.6*h2(g+3.))*(.7+.3*sin(time*2.+h2(g)*40.))*smoothstep(.02,.25,v.y);
        vec3 a=normalize(cross(vec3(0,1,0),dir)),b=cross(dir,a);vec2 q=vec2(dot(v,a),dot(v,b));
        if(dot(v,dir)>0.){float m=max(abs(q.x),abs(q.y));vec2 px=floor(q*90.);c=mix(c,(sunC*1.5+.6)*(1.6+.25*h2(px)),disc*step(m,.085));c+=sunC*disc*.35*step(m,.12)*(1.-step(m,.085));}
        if(moonK>0.&&dot(v,moonD)>.5){vec3 ma=normalize(cross(vec3(0,1,0),moonD)),mb=cross(moonD,ma);vec2 m=vec2(dot(v,ma),dot(v,mb))/.26;if(max(abs(m.x),abs(m.y))<.5){vec4 mt=texture2D(moonT,m+.5);c+=mt.rgb*mt.a*moonK*1.5;}c+=vec3(.35,.5,.9)*pow(max(dot(v,moonD),0.),40.)*.22*moonK;}
        if(v.y>.03){vec2 p=v.xz/v.y*3.2+vec2(time*.05,0.);vec2 k=floor(p*1.6);float n=vn(k*.23)*.65+vn(k*.6+9.)*.35;float f=step(.56,n)*smoothstep(.03,.16,v.y)*cloud;
          float lh=dot(hor,vec3(.33));vec3 cc=mix(hor*1.5+.004,vec3(.92),.5*smoothstep(.06,.5,lh))+sunC*pow(sd,6.)*.35*disc;c=mix(c,cc*(.88+.12*h2(k)),f*.62);}
        gl_FragColor=vec4(c,1.);}` })); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
  }
  /** Water: planar reflection + depth-based refraction + summed directional waves. Height is S.waterY. */
  makeSea() {
    const { w, h } = this, T = { type: THREE.HalfFloatType, samples: 4 };
    this.reflRT = new THREE.WebGLRenderTarget(w, h, T); this.refrRT = new THREE.WebGLRenderTarget(w, h, { ...T, depthTexture: new THREE.DepthTexture(w, h, THREE.FloatType) });
    this.mirror = new THREE.PerspectiveCamera(); const V4 = () => new THREE.Vector4(), V3 = () => new THREE.Vector3();
    const U = this.seaU = { deep: { value: null }, shal: { value: null }, hor: { value: null }, sunC: { value: null }, dir: { value: null }, sunI: { value: 1 }, time: { value: 0 }, wave: { value: .1 }, freq: { value: 1 }, fog: { value: 0 }, clear: { value: 1 }, Y: { value: 0 }, refl: { value: this.reflRT.texture }, refr: { value: this.refrRT.texture }, dep: { value: this.refrRT.depthTexture }, tm: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(w, h) }, nf: { value: new THREE.Vector2(.05, 1500) }, L: { value: Array.from({ length: NL }, V4) }, C: { value: Array.from({ length: NL }, V3) }, nL: { value: 0 }, dr: { value: Array.from({ length: 12 }, V4) }, nd: { value: 0 } };
    // Sharp-crested waves: each octave drags the next one, which is what makes water look like water instead of noise.
    const WAVES = `uniform float time,wave,freq;float waves(vec2 p,int n){p*=freq;float it=0.,f=.55,sp=1.15,wt=1.,sv=0.,sw=0.;for(int i=0;i<24;i++){if(i>=n)break;vec2 d=vec2(sin(it),cos(it));float x=dot(d,p)*f+time*sp,q=exp(sin(x)-1.),dx=-q*cos(x);p+=d*dx*wt*.36;sv+=q*wt;sw+=wt;wt*=.80;f*=1.19;sp*=1.075;it+=1232.399963;}return sv/sw-.42;}
      uniform vec4 dr[12];uniform float nd;float rip(vec2 p){float h=0.;for(int i=0;i<12;i++){if(float(i)>=nd)break;vec4 d=dr[i];float s=sqrt(abs(d.w)*4.),r=length(p-d.xy),x=r-d.z*2.7*s-.3*s;h+=d.w*cos(x*5.2/s)*exp(-x*x/(.5*s*s+d.z*.7))*exp(-d.z*.75)*smoothstep(0.,.1,d.z)/(1.+r*.35);}return h;}`; // rings from whatever fell in
    const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `${WAVES} varying vec3 w;varying float hh;void main(){vec4 q=modelMatrix*vec4(position,1.);float k=1.-smoothstep(80.,125.,length(position.xz));hh=waves(q.xz,9)*k;q.y+=hh*wave*2.4+rip(q.xz);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
      fragmentShader: `${WAVES} uniform vec3 deep,shal,hor,sunC,dir;uniform float sunI,fog,clear,Y;uniform sampler2D refl,refr,dep;uniform mat4 tm;uniform vec2 res,nf;uniform vec4 L[${NL}];uniform vec3 C[${NL}];uniform int nL;varying vec3 w;varying float hh;
      float lin(float z){z=z*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
      float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float v1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fo3(vec2 p){return v1(p)*.55+v1(p*2.07+5.)*.28+v1(p*4.3+1.7)*.17;}
      float lobe(vec3 n,vec3 v,vec3 l,float r){vec3 h=normalize(v+l);float a=r*r,d=max(dot(n,h),0.);float q=d*d*(a*a-1.)+1.;return a*a/(3.14159*q*q)*max(dot(n,l),0.);}
      void main(){vec3 E=cameraPosition-w;float D=length(E);vec3 v=E/D;float e=.03+D*.0025;int oct=D<25.?24:D<70.?17:12;
        float h0=waves(w.xz,oct),hx=waves(w.xz+vec2(e,0.),oct),hz=waves(w.xz+vec2(0.,e),oct);float k=wave*2.4+.075;
        vec3 n;if(nd>0.){float r0=rip(w.xz),q=.04;n=normalize(vec3(-(hx-h0)/e*k-(rip(w.xz+vec2(q,0.))-r0)/q,1.,-(hz-h0)/e*k-(rip(w.xz+vec2(0.,q))-r0)/q));}else n=normalize(vec3(-(hx-h0)/e*k,1.,-(hz-h0)/e*k));n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(20.,260.,D)*.72));
        float cosv=max(dot(n,v),.02),F=.02+.98*pow(1.-cosv,5.);F=min(F,.92);
        // what lies under the surface, bent by the waves and tinted by the depth of water in the way
        vec2 sc=gl_FragCoord.xy/res;float zs=lin(gl_FragCoord.z),z0=lin(texture2D(dep,sc).r);vec2 off=n.xz*.09*min(1.,(z0-zs)*.8)/(1.+D*.06);
        float z1=lin(texture2D(dep,sc+off).r);if(z1<zs){off=vec2(0.);z1=z0;}float thick=max(z1-zs,0.);vec3 under=texture2D(refr,sc+off).rgb;
        vec3 T=exp(-thick*vec3(.62,.22,.16)*clear);vec3 body=mix(shal,deep,1.-exp(-thick*.28*clear));body*=.75+.6*smoothstep(-.15,.45,h0);vec3 c=under*T+body*(1.-T);
        // the mirrored scene; far water smears it vertically like a real sea does
        vec4 rp=tm*vec4(w.x,Y,w.z,1.);vec2 ru=rp.xy/rp.w;ru+=vec2(n.x*.10,-abs(n.z)*.05+n.z*.10)/(1.+D*.018);float sm=(.004+.05*wave)*smoothstep(4.,70.,D);vec3 R=vec3(0.);float ws=0.;
        for(int i=0;i<7;i++){float t=float(i)/3.-1.,q=1.-abs(t)*.6;R+=min(texture2D(refl,clamp(ru+vec2(0.,t*sm),.001,.999)).rgb,vec3(6.))*q;ws+=q;}c=mix(c,R/ws,F);
        // glints from the sun or moon and from every lantern
        float r=.16+.22*smoothstep(10.,150.,D);float steep=mix(.05,1.,smoothstep(.93,.5,max(v.y,0.)));/* straight down water hardly mirrors: without this firelight looks like gravel */vec3 g=sunC*sunI*lobe(n,v,dir,r)*.04;
        for(int i=0;i<${NL};i++){if(i>=nL)break;vec3 l=L[i].xyz-w;float q=length(l);g+=C[i]*L[i].w*(lobe(n,v,l/q,r)*.03/(1.+q*.012)+.04/(1.+q*q*.12))*steep;}c+=g/(1.+.5*max(g.r,max(g.g,g.b)));
        // foam at the shore and on breaking crests
        float fo=smoothstep(.34,.02,thick/(1.+D*.02))*smoothstep(-.12,.25,h0)*.55*step(thick,2.);fo+=smoothstep(.42,.56,h0)*smoothstep(.25,.5,wave)*.5;c=mix(c,(hor*.7+sunC*sunI*.12+.02),clamp(fo,0.,1.)*.8);
        for(int i=0;i<12;i++){if(float(i)>=nd)break;vec4 d=dr[i];float s=d.w*4.,r=length(w.xz-d.xy),R=(.5+1.7*(1.-exp(-d.z*1.7)))*s;if(r>R*1.5)continue;vec2 o=(w.xz-d.xy)/(1.+d.z*.35)+d.x;float z=fo3(o*1.7+vec2(fo3(o*2.3),fo3(o*2.3+9.))*1.1),z2=fo3(o*6.5+z*2.);float lim=.34+min(.34,d.z*.2)+.16*smoothstep(R*.4,R*1.1,r)-.3*exp(-d.z*3.),q=smoothstep(lim,lim+.2,z*.62+z2*.42)*(.4+.75*z2)*smoothstep(R*1.2,R*.6,r)*exp(-d.z*.38);vec3 lit=hor*.5+vec3(.12,.15,.2);for(int j=0;j<${NL};j++){if(j>=nL)break;vec3 l=L[j].xyz-w;lit+=C[j]*L[j].w*.34/(1.+dot(l,l)*.16);}c=mix(c,lit,clamp(q,0.,.9));} // a torn net of foam
        float f=1.-exp(-fog*fog*D*D);c=mix(c,hor,f);gl_FragColor=vec4(c,1.);}` });
    const geo = new THREE.PlaneGeometry(260, 260, 420, 420); geo.rotateX(-Math.PI / 2); this.sea = new THREE.Mesh(geo, mat); this.sea.frustumCulled = false;
    const far = new THREE.RingGeometry(125, 1000, 96, 1); far.rotateX(-Math.PI / 2); this.farSea = new THREE.Mesh(far, mat); this.farSea.frustumCulled = false; this.scene.add(this.sea, this.farSea);
    this.waterY = 0; this.waterOn = true; this.waveScale = 1; this.waveK = 1; this.clarity = 1;
  }
  /** Something hit the water at (x, z) `a` seconds ago: rings and foam. amp: height of the first ring in blocks. */
  drop(x, z, a, amp) { const U = this.seaU; if (U.nd.value < 12) U.dr.value[U.nd.value++].set(x, z, a, amp); }
  /** Render the two views the water shader needs: the scene mirrored in the surface, and the scene without water. */
  waterPasses() {
    const { r, scene, cam, mirror: m, waterY: Y } = this, U = this.seaU; this.sea.visible = this.farSea.visible = false; cam.updateMatrixWorld();
    const p = cam.position, f = V(0, 0, -1).applyQuaternion(cam.quaternion), u = V(0, 1, 0).applyQuaternion(cam.quaternion); m.position.set(p.x, 2 * Y - p.y, p.z); m.up.set(u.x, -u.y, u.z); m.lookAt(p.x + f.x, m.position.y - f.y, p.z + f.z);
    m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse); m.updateMatrixWorld();
    // the mirrored up vector turns the view 180 degrees about its axis, so flip both screen axes back when sampling
    U.tm.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    r.shadowMap.autoUpdate = true; r.setRenderTarget(this.refrRT); r.clear(); r.render(scene, cam); r.shadowMap.autoUpdate = false;
    r.clippingPlanes = [new THREE.Plane(V(0, 1, 0), -Y + .02)]; const sp = this.sky.position.clone(); this.sky.position.copy(m.position); this.sky.updateMatrixWorld(); r.setRenderTarget(this.reflRT); r.clear(); r.render(scene, m); this.sky.position.copy(sp); this.sky.updateMatrixWorld(); r.clippingPlanes = []; r.setRenderTarget(null);
    this.sea.visible = this.farSea.visible = true;
  }
  add(o) { const g = o.g || o.m || o; g.traverse(m => { if (m.isMesh && !m.isInstancedMesh && m.material.isMeshStandardMaterial && !m.material.transparent) m.receiveShadow = true; }); this.scene.add(g); this.actors.push(g); g.visible = false; return o; }
  /** Point light that also reflects in the sea. */
  light(p, col, i, dist = 18) { const l = this.pool[this.li]; if (l && (i > .001 || !this.li)) { /* the first lamp of a shot throws the shadows, also while it is still off: otherwise the next lamp takes over and its shadows pop away when the first goes on */ l.position.copy(p); l.color.set(col); l.intensity = Math.max(0, i); l.distance = dist; this.li++; } this.shine(p, col, i * .28); }
  shine(p, col, i) { const U = this.seaU; if (this.si >= NL || i <= .001) return; U.L.value[this.si].set(p.x, p.y, p.z, i); const c = new THREE.Color(col); U.C.value[this.si++].set(c.r, c.g, c.b); }
  begin(t, e) {
    this.t = t; this.li = this.si = this.seaU.nd.value = 0; this.actors.forEach(a => a.visible = false); this.rain.m.visible = false;
    this.pool.forEach(p => p.intensity = 0); this.e = e; this.grade.uniforms.fade.value = 0; this.grade.uniforms.flash.value = this.grade.uniforms.zoom.value = this.grade.uniforms.ink.value = 0; this.zoomAt = null; this.caption = ''; this.moon = 0; this.shaft = 0; this.late = null; WIND.t.value = t; WIND.k.value = 1; this.shake = 0; this.kick = 0; this.pre = null; this.zero = null; this.focus = V(0, 2, 2); this.ext = 24; this.bloom.strength = .55; this.bloom.threshold = .95;
  }
  doRain(k = 1) {
    const c = this.cam.position, r = rng(5), t = this.t; this.rain.m.material.opacity = .34 * k;
    this.rain.each(o => { const x = r() * 24, z = r() * 24, y = r() * 16, s = 15 + r() * 6; const wrap = (v, c0, n) => ((v - c0) % n + n) % n + c0 - n / 2; o.position.set(wrap(x, c.x, 24), wrap(y - t * s, c.y, 16), wrap(z, c.z, 24)); if (o.position.distanceTo(c) < 3.2) o.position.y = -99; o.rotation.z = .12; });
  }
  render(cam) {
    const e = this.e, S = this.skyU, U = this.seaU, t = this.t, c = this.cam;
    c.position.set(...cam.p); c.fov = cam.fov || 46; c.updateProjectionMatrix(); c.up.set(Math.sin(cam.roll || 0), Math.cos(cam.roll || 0), 0); c.lookAt(...cam.l); if (cam.dutch) c.rotateZ(cam.dutch * Math.PI / 180);
    if (globalThis.STUDIO?.shake === 'off') this.shake = this.kick = 0; // the user's switch: no jolts, only the slow drift
    const n = f => Math.sin(t * f) * .6 + Math.sin(t * f * 1.73 + 1) * .4; // hand-held drift plus impact shake
    c.rotateX(n(.9) * .0022 + n(47) * this.shake * .013 - (this.kick || 0) * .008); c.rotateY(n(.7) * .0028 + n(53) * this.shake * .013);
    c.updateMatrixWorld(); if (this.zoomAt) { const q = this.zoomAt.clone().project(c); this.grade.uniforms.zc.value.set(clamp(q.x * .5 + .5, .1, .9), clamp(q.y * .5 + .5, .15, .85)); } this.late?.(c); // things that must follow the lens, such as snow
    if (this.wantRain) this.doRain(this.wantRain); this.wantRain = 0;
    S.top.value = e.top; S.hor.value = U.hor.value = e.hor; S.sunC.value = U.sunC.value = e.sun; S.dir.value = U.dir.value = e.dir; S.moonK.value = this.moon || 0; if (this.moonDir) S.moonD.value.set(...this.moonDir).normalize(); S.stars.value = e.stars; S.cloud.value = e.cloud; S.disc.value = e.disc; U.sunI.value = e.si; S.time.value = U.time.value = t;
    U.deep.value = e.deep; U.shal.value = e.shal; U.wave.value = e.wave * this.waveK; U.freq.value = this.waveScale; U.clear.value = this.clarity; U.Y.value = this.waterY; U.fog.value = e.fog; U.nL.value = this.si; this.sky.position.copy(c.position);
    const g = 260 / 420; this.sea.position.set(Math.round(c.position.x / g) * g, this.waterY, Math.round(c.position.z / g) * g); this.farSea.position.y = this.waterY - .1; this.farSea.position.x = this.sea.position.x; this.farSea.position.z = this.sea.position.z;
    this.scene.fog.color.copy(e.hor); this.scene.fog.density = e.fog;
    this.hemi.color.copy(e.sky); this.hemi.groundColor.copy(e.gnd); this.hemi.intensity = e.hi; this.rim.color.set(e.rim || '#fff'); this.rim.groundColor.set(0); this.rim.intensity = e.ri || 0; this.rim.position.set((e.rs ?? 1) * .75, .55, -1).applyQuaternion(c.quaternion); this.grade.uniforms.sat.value = e.sat ?? 1.36;
    const d = this.sun; d.color.copy(e.sun); d.intensity = e.si; d.target.position.copy(this.focus); d.position.copy(this.focus).addScaledVector(e.dir, 60 + this.ext);
    const x = this.ext, sc = d.shadow.camera; if (sc.right !== x) { sc.left = sc.bottom = -x; sc.right = sc.top = x; sc.near = 1; sc.far = 130 + x * 2.6; sc.updateProjectionMatrix(); } d.shadow.radius = (sc.far - sc.near) / (2 * x);
    const L = this.lens.u, sp = e.dir.clone().multiplyScalar(500).add(c.position); c.updateMatrixWorld(); sp.project(c); L.sun.value.set(sp.x * .5 + .5, sp.y * .5 + .5, e.dir.dot(V(0, 0, -1).applyQuaternion(c.quaternion)) > .1 ? 1 : 0); L.sunC.value.copy(e.sun); L.sh.value = this.shaft; L.ap.value = cam.ap || 0; L.foc.value = cam.f || 10; this.lens.air.time = t; this.lens.cam = c; this.lens.env = e;
    this.grade.uniforms.time.value = t % 7; if (this.waterOn) this.waterPasses(); else { this.sea.visible = this.farSea.visible = false; this.r.shadowMap.autoUpdate = true; } this.pre?.(c); this.comp.render(); this.r.shadowMap.autoUpdate = true;
  }
}
export { ss, clamp, lerp, glow };
