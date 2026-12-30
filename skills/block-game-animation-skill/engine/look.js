// Look: how light behaves. Patches three's shaders (soft sun shadows, bounce light, leaves) and adds an air pass (contact shading, haze).
import { THREE, V } from './core.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const C = THREE.ShaderChunk, cut = (n, a, b, s) => { const t = C[n], i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw Error('three.js changed: ' + n); C[n] = t.slice(0, i) + s + t.slice(j); }, rep = (n, a, b) => { if (a.exec ? !a.test(C[n]) : !C[n].includes(a)) throw Error('three.js changed: ' + n); C[n] = C[n].replace(a, b); };

// Sun shadows: sharp where things touch, softer the further the shadow falls. light.shadow.radius carries depth range / width.
rep('shadowmap_pars_fragment', 'shadowCoord.z += shadowBias;', `shadowCoord.z += shadowBias;
  vec3 sdx = dFdx(shadowCoord.xyz), sdy = dFdy(shadowCoord.xyz); float sdet = sdx.x * sdy.y - sdx.y * sdy.x;
  vec2 sgr = abs(sdet) > 1e-14 ? vec2(sdy.y * sdx.z - sdx.y * sdy.z, sdx.x * sdy.z - sdy.x * sdx.z) / sdet : vec2(0.); sgr = clamp(sgr, -1.5, 1.5);`);
cut('shadowmap_pars_fragment', '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', '#elif defined( SHADOWMAP_TYPE_VSM )', `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  float blk = max(shadowRadius - 1.3, .02) / 129., tx = 1. / shadowMapSize.x, zb = 0., nb = 0., R0 = max(.24 * blk, 1.5 * tx);
  for (int i = 0; i < 24; i++) { float r = sqrt((float(i) + .5) / 24.), a = float(i) * 2.399963; vec2 o = vec2(cos(a), sin(a)) * r * R0; float d = unpackRGBAToDepth(textureLod(shadowMap, shadowCoord.xy + o, 0.)), z = shadowCoord.z + dot(sgr, o); if (d < z) { zb += d; nb += 1.; } }
  if (nb > 0.) { float pen = clamp(.042 * (shadowCoord.z - zb / nb) * shadowRadius, 1.3 * tx, R0), s = 0.;
    for (int i = 0; i < 40; i++) { float r = sqrt((float(i) + .5) / 40.), a = float(i) * 2.399963; vec2 o = vec2(cos(a), sin(a)) * r * pen; s += step(shadowCoord.z + dot(sgr, o), unpackRGBAToDepth(textureLod(shadowMap, shadowCoord.xy + o, 0.))); }
    shadow = s / 40.; }
`);
// Bounce light from the ground, a faint sky edge on every body, and sun shining through leaves and grass.
C.lights_fragment_end += `
#if defined( STANDARD ) && NUM_HEMI_LIGHTS > 0
  { float up = dot(geometryNormal, hemisphereLights[0].direction), edge = pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 3.);
    reflectedLight.indirectDiffuse += material.diffuseColor * hemisphereLights[0].skyColor * edge * .16;
    #if NUM_DIR_LIGHTS > 0
      reflectedLight.indirectDiffuse += material.diffuseColor * directionalLights[0].color * (.5 - .5 * up) * .045;
      #ifdef LEAFY
        reflectedLight.indirectDiffuse += material.diffuseColor * directionalLights[0].color * vec3(1.05, 1., .55) * pow(saturate(dot(-geometryViewDir, directionalLights[0].direction)), 3.) * .22;
      #endif
    #endif
  }
#endif`;
// Edge light: hemisphere light 1 is not ambient. It is a coloured light behind the actors (materials with the RIM define), placed from the camera, so hair and shoulders stand out from the background.
rep('lights_fragment_begin', /#pragma unroll_loop_start\s*for \( int i = 0; i < NUM_HEMI_LIGHTS; i \+\+ \) \{[^}]*\}\s*#pragma unroll_loop_end/, 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ 0 ], geometryNormal );');
C.lights_fragment_end += `
#if defined( RIM ) && NUM_HEMI_LIGHTS > 1
  { float rl = saturate(dot(geometryNormal, hemisphereLights[1].direction)); reflectedLight.directDiffuse += (material.diffuseColor * .8 + .035) * hemisphereLights[1].skyColor * rl; }
#endif`;
// One pixel without a value would spread through the glow as a black block.
C.opaque_fragment += `
  if (!(gl_FragColor.r + gl_FragColor.g + gl_FragColor.b < 1e4)) gl_FragColor = vec4(0., 0., 0., 1.);
`;
// The holes in leaves show dark leaves behind them instead of sparkling sky.
C.alphatest_fragment = `#if defined( LEAF_FILL ) && defined( USE_MAP )
  if (diffuseColor.a < alphaTest) { vec4 la = textureLod(map, vMapUv, 3.); diffuseColor = vec4(la.rgb * vColor * .34, 1.); }
#endif
` + C.alphatest_fragment;

const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', LIN = 'float lin(float z){z=z*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}';
/** Contact shading from the depth picture, then haze that takes the colour of the sky behind it and glows towards the sun. */
export class Air {
  constructor(w, h) {
    const T = { type: THREE.HalfFloatType, depthBuffer: false }; this.ao = new THREE.WebGLRenderTarget(w, h, { ...T, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.out = new THREE.WebGLRenderTarget(w, h, T);
    const U = this.u = { t: { value: null }, d: { value: null }, a: { value: this.ao.texture }, nf: { value: new THREE.Vector2(.05, 1500) }, res: { value: new THREE.Vector2(w, h) }, tn: { value: new THREE.Vector2() }, fog: { value: 0 }, sunV: { value: V() }, upV: { value: V() }, sunC: { value: null }, top: { value: null }, hor: { value: null }, disc: { value: 0 }, cs: { value: 0 }, time: { value: 0 }, cw: { value: new THREE.Matrix4() }, k: { value: 1 } }, mk = f => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, depthTest: false, depthWrite: false, fragmentShader: f }));
    this.q1 = mk(`uniform sampler2D d;uniform vec2 nf,res,tn;varying vec2 u;${LIN}
      vec3 P(vec2 q){float z=lin(texture2D(d,q).r);return vec3((q*2.-1.)*tn*z,-z);}
      void main(){vec3 p=P(u);if(-p.z>90.){gl_FragColor=vec4(1.);return;}vec2 e=1./res;vec3 r=P(u+vec2(e.x,0.))-p,l=p-P(u-vec2(e.x,0.)),t=P(u+vec2(0.,e.y))-p,b=p-P(u-vec2(0.,e.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));vec2 g=mod(gl_FragCoord.xy,4.);float rot=mod(g.x*5.+g.y*g.y*3.+g.y*7.+g.x*g.y*2.,16.)/16.*6.2831853,s=0.,s2=0.;
        for(int i=0;i<18;i++){float k=(float(i)+.5)/18.,a=float(i)*2.399963+rot;float R=i%2==0?.95:.28;vec2 o=vec2(cos(a),sin(a))*k*R/(tn*2.*-p.z);vec3 v=P(u+o)-p;float vv=dot(v,v),vn=dot(v,n)-.012-.0012*-p.z;float f=max(1.-vv/(R*R),0.);float c=f*max(vn/sqrt(vv+1e-4),0.);if(i%2==0)s+=c;else s2+=c;}
        gl_FragColor=vec4(clamp(1.-s/9.*2.3,0.,1.)*clamp(1.-s2/9.*1.5,0.,1.),-p.z,0.,1.);}`);
    this.q2 = mk(`uniform sampler2D t,d,a;uniform vec2 nf,res,tn;uniform float fog,disc,k,cs,time;uniform mat4 cw;float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}uniform vec3 sunV,upV,sunC,top,hor;varying vec2 u;${LIN}
      void main(){vec4 c4=texture2D(t,u);vec3 c=c4.rgb;float z=lin(texture2D(d,u).r);if(z>950.){gl_FragColor=vec4(c,1.);return;}
        float s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=texture2D(a,u+(vec2(x,y)+.5)/res).rg;float m=max(0.,1.-abs(q.y-z)/(.04*z+.02))+1e-4;s+=q.x*m;w+=m;}float ao=mix(1.,s/w,clamp(c4.a,0.,1.));/* spray and dust lower alpha: the shade of what is behind them must not lie on top */
        float F=1.-exp(-fog*fog*z*z),l=max(c.r,max(c.g,c.b));ao=mix(1.,ao,k*(1.-F)*(1.-smoothstep(.9,2.,l)));c*=mix(vec3(ao),pow(vec3(ao),vec3(.86,1.,.9)),.6);
        if(cs>0.){vec3 W=(cw*vec4(vec3((u*2.-1.)*tn*z,-z),1.)).xyz;vec2 q=W.xz/52.+vec2(time*.035,time*.012);float n=vn(q)*.68+vn(q*2.7+4.)*.32;c*=mix(vec3(1.),vec3(.5,.56,.7),smoothstep(.46,.62,n)*smoothstep(12.,34.,z)*cs*(1.-F));} // shadows of clouds drifting over the land
        vec3 v=normalize(vec3((u*2.-1.)*tn,-1.));float y=max(dot(v,upV),0.),sd=max(dot(v,sunV),0.);vec3 sky=mix(hor,top,pow(smoothstep(0.,.62,y),.62));
        F*=clamp(c4.a,0.,1.);c+=(sky-hor)*F*.8+sunC*disc*(pow(sd,5.)*.16+pow(sd,24.)*.2)*F;gl_FragColor=vec4(max(c,0.),1.);}`);
  }
  render(r, tex, depth, cam, e) {
    const U = this.u, ty = Math.tan(cam.fov * Math.PI / 360), q = cam.quaternion.clone().invert(); U.t.value = tex; U.d.value = depth; U.tn.value.set(ty * cam.aspect, ty); U.fog.value = e.fog; U.sunV.value.copy(e.dir).applyQuaternion(q); U.upV.value.set(0, 1, 0).applyQuaternion(q); U.sunC.value = e.sun; U.top.value = e.top; U.hor.value = e.hor; U.disc.value = e.disc; U.cs.value = e.cs || 0; U.time.value = this.time || 0; U.cw.value.copy(cam.matrixWorld);
    r.setRenderTarget(this.ao); this.q1.render(r); r.setRenderTarget(this.out); this.q2.render(r); return this.out.texture;
  }
}
