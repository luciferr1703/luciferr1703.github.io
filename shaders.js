// Every shader of the scene: one shared sky, so haze, water and metal all reflect the same light,
// then the HDR picture: sun shafts, bloom, one tone map and a light grade.
import * as THREE from 'three';

const C = () => ({value: new THREE.Color()});
export const sky = {uT: {value: 0}, uGlow: {value: 1}, sTop: C(), sMid: C(), sHor: C(), sSun: C(), sDir: {value: new THREE.Vector3(0, 1, 0)}, sAmt: {value: 1}, hFar: {value: 170}, hY: {value: 24}};

const NOISE = `
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=0.,w=.5;for(int i=0;i<4;i++){a+=w*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;w*=.5;}return a;}`;
const SKY = `
uniform vec3 sTop,sMid,sHor,sSun,sDir;uniform float sAmt,hFar,hY,uT,uGlow;
vec3 skyBase(vec3 n){float y=max(n.y,0.);vec3 c=mix(sHor,sMid,smoothstep(0.,.24,y));c=mix(c,sTop,smoothstep(.12,.72,y));
float s=max(dot(n,sDir),0.);return c+sSun*sAmt*(pow(s,5.)*.2*exp(-y*1.6)+pow(s,48.)*.3);}
vec3 haze(vec3 c,vec3 p){vec3 v=p-cameraPosition;float D=length(v);float low=exp(-max(p.y-hY,0.)*.05);
float f=1.-exp(-pow(D/hFar*1.25,2.2)*(.4+.75*low));f=max(f,smoothstep(hFar*.72,hFar,D));return mix(c,skyBase(v/max(D,.001)),f);}`;

/* ---- surfaces: adds detail, rounded block edges, leaves that let light through, lamps and haze to a three.js material ---- */
export function skin(m, {glow = false, block = false, gloss = 0, blade = false} = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, sky);
    s.vertexShader = `varying vec3 vWP;uniform float uT;${glow ? 'attribute vec4 glow;varying vec4 vGlow;' : ''}${blade ? 'varying float vH;' : ''}\n` + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${glow ? 'vGlow=vec4(glow.rgb*2.,glow.a);if(abs(glow.a-.5)<.1){float w=position.x*.22+position.z*.19;transformed+=vec3(sin(uT*1.25+w),sin(uT*.9+w*1.7)*.5,cos(uT*1.05+w*.8))*.085;}' : ''}
        ${blade ? 'vH=position.y;vec3 r=instanceMatrix[3].xyz;float g=sin(uT*1.4+r.x*.21+r.z*.17)*.6+sin(uT*3.1+r.x*.9)*.18+.25;transformed+=vec3(g,0.,g*.5)*mat3(instanceMatrix)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz)*position.y*position.y*.32;' : ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=cameraPosition+mvPosition.xyz*mat3(viewMatrix);');
    if (blade) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
    s.fragmentShader = `varying vec3 vWP;${glow ? 'varying vec4 vGlow;' : ''}${blade ? 'varying float vH;' : ''}\n${NOISE}${SKY}\n` + s.fragmentShader
      .replace('#include <emissivemap_fragment>', `{
        vec3 Vw=cameraPosition-vWP;float far=length(Vw);Vw/=far;
        ${blade ? `normal=normalize(vNormal);diffuseColor.rgb*=mix(.42,1.3,vH);float thru=pow(max(dot(-Vw,sDir),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*sSun*sAmt*vH*(.1+.9*thru);` : ''}
        ${block || gloss ? `float k=1.-smoothstep(24.,58.,far);
        if(k>.01){vec3 p1=dFdx(vWP),p2=dFdy(vWP);vec2 u1=dFdx(vMapUv),u2=dFdy(vMapUv);float dt=u1.x*u2.y-u2.x*u1.y;
          if(abs(dt)>1e-9){vec3 T=normalize((p1*u2.y-p2*u1.y)*sign(dt)),Bt=normalize((p2*u1.x-p1*u2.x)*sign(dt));vec2 e=vMapUv-.5,b=smoothstep(.43,.5,abs(e))*sign(e)*.55;
          ${block ? 'float h0=texture2D(map,vMapUv).r;b-=vec2(texture2D(map,vMapUv+vec2(.0625,0.)).r-h0,texture2D(map,vMapUv+vec2(0.,.0625)).r-h0)*1.5;' : ''}
          normal=normalize(normal+mat3(viewMatrix)*(T*b.x+Bt*b.y)*k);}}` : ''}
        ${block ? 'float mac=vn(vWP.xz*.09+vWP.y*.07)*.65+vn(vWP.xz*.31+vWP.y*.2)*.35;diffuseColor.rgb*=mix(vec3(.84,.9,.98),vec3(1.13,1.07,.96),mac);' : ''}
        vec3 Nw=inverseTransformDirection(normal,viewMatrix);float nv=max(dot(Nw,Vw),0.);
        ${glow ? `float leaf=1.-smoothstep(.05,.1,abs(vGlow.a-.5)),snow=1.-smoothstep(.05,.1,abs(vGlow.a-.25)),emit=1.-smoothstep(.05,.1,abs(vGlow.a-.75)),turf=1.-smoothstep(.02,.08,vGlow.a);
        totalEmissiveRadiance+=diffuseColor.rgb*vGlow.rgb*uGlow*(1.+emit*2.4);
        float back=pow(max(dot(-Vw,sDir),0.),3.);totalEmissiveRadiance+=diffuseColor.rgb*sSun*sAmt*leaf*(.1+.75*back);
        diffuseColor.rgb*=1.+turf*.3*(vn(vWP.xz*.12-vec2(uT*.7,uT*.35))-.5);
        if(snow>.5){vec3 c=floor(vWP*11.);float r=h1(c.xz+c.y*1.7);totalEmissiveRadiance+=step(.982,r)*pow(abs(sin(r*931.+dot(Vw,vec3(31.,17.,23.)))),24.)*vec3(1.6,1.9,2.4)*(1.-smoothstep(14.,40.,far));}` : ''}
        totalEmissiveRadiance+=skyBase(reflect(-Vw,Nw))*${gloss ? `(${(gloss * .07).toFixed(3)}+${gloss.toFixed(2)}*pow(1.-nv,4.))` : '.10*pow(1.-nv,4.)'};
      }`)
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vWP);');
  };
  const key = ['skin', glow, block, gloss, blade].join(); m.customProgramCacheKey = () => key; return m;
}
export const flat = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, sky); s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP=cameraPosition+mvPosition.xyz*mat3(viewMatrix);'); s.fragmentShader = `varying vec3 vWP;${SKY}\n` + s.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb=haze(gl_FragColor.rgb,vWP);'); }; m.customProgramCacheKey = () => 'flat'; return m; };

const OUT = '\n#include <colorspace_fragment>\n}';
/* ---- sky: three stop gradient, sun or moon, drifting high cloud, stars and northern lights ---- */
export const skyMat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {...sky, stars: {value: 0}, aur: {value: 0}, veil: {value: 1}},
  vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 v;uniform float stars,aur,veil;${NOISE}${SKY}
  void main(){vec3 n=normalize(v),c=skyBase(n);float s=max(dot(n,sDir),0.),up=smoothstep(.02,.2,n.y);
  if(stars>.01){vec3 a=abs(n);vec2 q=(a.y>a.x&&a.y>a.z?n.xz/a.y:a.x>a.z?n.yz/a.x:n.xy/a.z)*58.;vec2 i=floor(q),f=fract(q)-.5;float r=h1(i+3.1);f+=(vec2(h1(i+9.),h1(i+17.))-.5)*.6;float d=exp(-dot(f,f)*(60.+r*160.));float band=exp(-pow(dot(n,normalize(vec3(.5,.45,.62)))*3.4,2.));
    c+=step(.9-band*.12,r)*d*mix(vec3(.7,.85,1.),vec3(1.,.88,.7),h1(i+5.))*(.6+.4*sin(uT*(1.+r*3.)+r*90.))*2.6*stars*up;c+=band*fbm(n.xz*5.+n.y*3.)*vec3(.10,.17,.26)*stars*up;}
  if(aur>.01&&n.y>.02){vec3 g=vec3(0.);float j=h1(gl_FragCoord.xy)*.06;for(int k=0;k<12;k++){float l=float(k)/12.+j,hh=1.+l*.55;vec2 p=n.xz*hh/(n.y+.22);float w=vn(p*.7+vec2(uT*.035,-uT*.02));float r=1.-abs(vn(vec2(p.x*.95+w*2.6,p.y*.5+uT*.03))*2.-1.);
    r=smoothstep(.8,1.,r)*(.45+.55*vn(vec2(p.x*9.+w*5.,uT*.4)));g+=r*exp(-l*2.6)*mix(vec3(.10,1.,.62),vec3(.9,.28,.62),smoothstep(.25,1.,l));}c+=g*.17*aur*smoothstep(.03,.3,n.y)*(1.-smoothstep(.75,1.,n.y));}
  if(veil>.01&&n.y>.01){vec2 p=n.xz/(n.y+.14)*1.1+uT*.008;float w=fbm(p*1.2+3.);float m=smoothstep(.46,.86,fbm(p*vec2(.9,1.7)+w*1.5))*smoothstep(.02,.2,n.y)*veil;c=mix(c,mix(sMid,vec3(1.),.5)*.8+sSun*sAmt*(.3+.9*pow(s,6.)),m*.72);}
  vec3 u=normalize(cross(sDir,vec3(0.,1.,0.))),w=cross(u,sDir);vec2 q=vec2(dot(n,u),dot(n,w));float disc=s>.9?1.-smoothstep(.040,.043,max(abs(q.x),abs(q.y))):0.;c=mix(c,sSun*7.,disc*min(1.,sAmt*2.));
  c=max(c,0.);gl_FragColor=vec4(c,1.);${OUT}`});

/* ---- water: real mirror image, colour by depth, foam at the shore and sun on the waves ---- */
export const waterMat = (level, heights, deep, shallow) => new THREE.ShaderMaterial({transparent: true, uniforms: {...sky, refl: {value: null}, tm: {value: new THREE.Matrix4()}, bed: {value: heights}, lv: {value: level}, lit: {value: 1}, deep: {value: new THREE.Color(deep)}, shal: {value: new THREE.Color(shallow)}},
  vertexShader: 'varying vec3 w;varying vec4 r;uniform mat4 tm;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;r=tm*p;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;varying vec4 r;uniform sampler2D refl,bed;uniform float lv,lit;uniform vec3 deep,shal;${NOISE}${SKY}
  float hh(vec2 p){return vn(p*.55+vec2(uT*.42,uT*.25))*.6+vn(p*1.35-vec2(uT*.5,-uT*.38))*.28+vn(p*3.1+vec2(-uT*.7,uT*.8))*.12;}
  void main(){vec3 V=cameraPosition-w;float D=length(V);V/=D;vec2 p=w.xz;float e=.12,h=hh(p);vec2 g=vec2(hh(p+vec2(e,0.))-h,hh(p+vec2(0.,e))-h)/e*mix(.34,.07,smoothstep(10.,90.,D));vec3 N=normalize(vec3(-g.x,1.,-g.y));
  float dep=max(lv-texture2D(bed,vec2((w.x+64.)/128.,(40.-w.z)/600.)).r*255.,0.);float ab=1.-exp(-dep*.62);
  vec3 c=mix(shal,deep,ab)*lit;vec2 cq=p*.9+N.xz*2.;float ca=1.-abs(vn(cq+uT*.3)+vn(cq*1.7-uT*.35)-1.);c+=shal*pow(ca,9.)*(1.-ab)*.7*lit;
  vec2 ru=r.xy/r.w+N.xz*.09;vec3 m=texture2D(refl,clamp(ru,.002,.998)).rgb;float F=.03+.97*pow(1.-max(dot(N,V),0.),4.);F=min(F,.72);c=mix(c,m,F);
  vec3 R=reflect(-V,N);c+=sSun*sAmt*(pow(max(dot(R,sDir),0.),420.)*16.+pow(max(dot(R,sDir),0.),40.)*.22);
  float sh=dep+(h-.5)*.5,fo=(1.-smoothstep(.1,.5,sh))*.85+smoothstep(.72,.95,sin(dep*5.-uT*1.3+h*5.))*(1.-smoothstep(.5,1.9,dep))*.35;c=mix(c,vec3(.95,.99,1.)*(lit*1.05),clamp(fo,0.,1.));
  gl_FragColor=vec4(haze(c,w),clamp(max(max(ab*.95+.25,F),fo),0.,1.));${OUT}`});

/* ---- a sea of cloud under the floating servers ---- */
export const mistMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {...sky}, vertexShader: 'varying vec3 w;varying vec2 u;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;varying vec2 u;${NOISE}${SKY}void main(){vec2 p=w.xz*.035+vec2(uT*.012,uT*.02);float q=fbm(p+1.),a=fbm(p*1.3+q*1.9),b=fbm(p*1.3+q*1.9+sDir.xz*.16);float l=clamp(.55+(a-b)*3.2,0.,1.);
  vec3 c=mix(sMid*.55,mix(sHor,vec3(1.),.28),smoothstep(.2,.75,a))*(.5+.6*l)+sSun*sAmt*.28*l*smoothstep(.45,.8,a);float e=smoothstep(0.,.1,u.y)*smoothstep(1.,.9,u.y);gl_FragColor=vec4(haze(c,w),smoothstep(.16,.5,a)*.96*e);${OUT}`});

export const portalMat = new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {uT: sky.uT}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform float uT;${NOISE}void main(){vec2 p=(u-.5)*2.;float r=length(p),a=atan(p.y,p.x)+1.6/(r+.35)+uT*.45;vec2 q=vec2(cos(a),sin(a))*r*2.1;float f=fbm(q+fbm(q*1.4-uT*.25)*1.8);float v=pow(1.-abs(f*2.-1.),4.);
  vec3 c=mix(vec3(.0,.06,.10),vec3(.02,.55,.56),smoothstep(.2,.7,f));c+=vec3(.25,1.5,1.25)*v*1.5+vec3(1.5,1.9,1.7)*pow(v,5.)*1.3;float ed=max(abs(p.x),abs(p.y));c+=vec3(.15,1.6,1.3)*smoothstep(.78,1.,ed)*(1.1+.4*sin(uT*3.+ed*20.));gl_FragColor=vec4(c,.93);${OUT}`});

/* ---- soft smoke and the light cone in front of the engine ---- */
export function smokeMesh(n) {
  const g = new THREE.InstancedBufferGeometry(); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.instanceCount = n;
  const a = g.attributes.aP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), b = g.attributes.aL = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {...sky, lit: {value: 1}}, vertexShader: `attribute vec4 aP;attribute vec2 aL;varying vec2 q,l;varying vec3 w,sv;void main(){q=position.xy;l=aL;float a=aL.y*6.28+aL.x*1.2,c=cos(a),s=sin(a);vec4 p=viewMatrix*vec4(aP.xyz,1.);p.xy+=q*aP.w;w=aP.xyz;q=mat2(c,s,-s,c)*q;sv=(viewMatrix*vec4(${'sDir'},0.)).xyz;sv.xy=mat2(c,s,-s,c)*sv.xy;gl_Position=projectionMatrix*p;}`.replace('attribute vec4 aP', 'uniform vec3 sDir;attribute vec4 aP'),
    fragmentShader: `varying vec2 q,l;varying vec3 w,sv;uniform float lit;${NOISE}${SKY}void main(){float r=length(q);if(r>1.)discard;float f=fbm(q*1.7+l.y*40.+l.x*.8);float a=smoothstep(1.,.25,r+(f-.5)*.9)*smoothstep(1.,.35,l.x)*smoothstep(0.,.06,l.x);vec3 n=vec3(q,sqrt(max(1.-r*r,0.)));float d=clamp(dot(n,sv)*.5+.5+(f-.5)*.7,0.,1.);vec3 c=mix(mix(sMid,vec3(.5),.45)*.7,vec3(1.05)+sSun*.25,d)*lit;gl_FragColor=vec4(haze(c,w),a*.72);${OUT}`}));
  m.frustumCulled = false; m.renderOrder = 3; return {m, a, b};
}
export function beamMesh() {
  const g = new THREE.CylinderGeometry(.3, 3.6, 17, 28, 1, true); g.translate(0, -8.5, 0); g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {uT: sky.uT, pow_: {value: 0}}, vertexShader: 'varying float z;varying vec3 n,v,w;void main(){z=-position.z/17.;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=p.xyz;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying float z;varying vec3 n,v,w;uniform float uT,pow_;${NOISE}void main(){float f=pow(clamp(abs(dot(normalize(n),normalize(v))),0.,1.),1.6);float d=.65+.7*vn(w.xy*.8+vec2(uT*.3,w.z*.6));gl_FragColor=vec4(vec3(1.,.76,.42)*f*pow(clamp(1.-z,0.,1.),1.7)*d*pow_*.42,1.);${OUT}`}));
}

/* ---- the picture: HDR target, sun shafts through the shadow map, bloom, tone map, grade ---- */
export function picture(R, low) {
  const half = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'), type = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, {type, depthBuffer: false, ...o});
  const main = rt({depthBuffer: true, samples: 2}); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const mirror = rt({depthBuffer: true}), ray = rt(), ray2 = rt(), L = low ? 4 : 5, down = Array.from({length: L}, () => rt()), up = Array.from({length: L - 1}, () => rt());
  const S = new THREE.Scene(), cam = new THREE.Camera(), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const q = new THREE.Mesh(tri); q.frustumCulled = false; S.add(q);
  const pass = (uniforms, f, defs) => new THREE.ShaderMaterial({depthTest: false, depthWrite: false, uniforms, defines: defs || {}, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;\n' + f});
  const draw = (m, to) => { q.material = m; R.setRenderTarget(to); R.render(S, cam); }, V2 = () => ({value: new THREE.Vector2()}), T = () => ({value: null});
  const mDown = pass({t: T(), px: V2(), cut: {value: 0}}, `uniform sampler2D t;uniform vec2 px;uniform float cut;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(14.));if(cut>.5){float l=max(c.r,max(c.g,c.b)),k=clamp(l-1.15,0.,1.1);c*=max(k*k/2.2,l-1.7)/max(l,1e-4);}return max(c,0.);}
    void main(){gl_FragColor=vec4((g(vec2(0.))*4.+g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))/8.,1.);}`);
  const mUp = pass({t: T(), b: T(), px: V2()}, `uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(t,u+vec2(-2.,0.)*px).rgb+texture2D(t,u+vec2(2.,0.)*px).rgb+texture2D(t,u+vec2(0.,2.)*px).rgb+texture2D(t,u+vec2(0.,-2.)*px).rgb;c+=2.*(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(1.,-1.)*px).rgb+texture2D(t,u+vec2(-1.,1.)*px).rgb);gl_FragColor=vec4(c/12.*.85+texture2D(b,u).rgb,1.);}`);
  const mRay = pass({...sky, dep: T(), sh: T(), inv: {value: new THREE.Matrix4()}, sm: {value: new THREE.Matrix4()}, eye: {value: new THREE.Vector3()}, k: {value: 0}}, `#include <packing>
    uniform sampler2D dep,sh;uniform mat4 inv,sm;uniform vec3 eye,sSun,sDir;uniform float k,hY;
    void main(){vec4 p=inv*vec4(vec3(u,texture2D(dep,u).r)*2.-1.,1.);vec3 v=p.xyz/p.w-eye;float D=length(v);v/=D;D=min(D,74.);float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))),a=0.;
    for(int i=0;i<STEPS;i++){vec3 w=eye+v*D*(float(i)+j)/float(STEPS);vec4 s=sm*vec4(w,1.);vec3 c=s.xyz/s.w;float l=1.;if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.)l=step(c.z-.002,unpackRGBAToDepth(texture2D(sh,c.xy)));a+=l*exp(-max(w.y-hY,0.)*.055);}
    float m=dot(v,sDir),g=.62,ph=(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);gl_FragColor=vec4(sSun*a/float(STEPS)*D*.0022*(.25+ph)*k,1.);}`, {STEPS: low ? 10 : 18});
  const mSoft = pass({t: T(), px: V2()}, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int x=0;x<4;x++)for(int y=0;y<4;y++)c+=texture2D(t,u+(vec2(float(x),float(y))-1.5)*px).rgb;gl_FragColor=vec4(c/16.,1.);}');
  const mix_ = pass({t: T(), b: T(), r: T(), uT: sky.uT, warp: {value: 0}, rush: {value: 0}, asp: {value: 1}, glow: {value: .5}, cool: {value: new THREE.Color(1, 1, 1)}}, `uniform sampler2D t,b,r;uniform float uT,warp,rush,asp,glow;uniform vec3 cool;
    vec3 neutral(vec3 c){float s=.76,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float d=1.-s,n=1.-d*d/(p+d-s);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
    void main(){vec2 q=u-.5,a=q*vec2(asp,1.);float l=length(a);vec2 v=u;
      if(warp>.001){float w=warp*exp(-l*1.5);float s=w*2.4*sin(l*9.-uT*5.);v=.5+mat2(cos(s),sin(s),-sin(s),cos(s))*q*(1.-w*.35);}
      vec3 c=texture2D(t,v).rgb;if(rush>.01){for(int i=1;i<6;i++)c+=texture2D(t,v-q*float(i)*.011*rush*smoothstep(.15,.9,l)).rgb;c/=6.;}
      c+=texture2D(r,v).rgb;c+=texture2D(b,v).rgb*glow;c+=vec3(.25,1.25,1.1)*warp*warp*(.35+l);
      c=pow(max(c,0.)/.18,vec3(1.07))*.18;c*=mix(vec3(1.),cool,.5);c=neutral(c);
      float y=dot(c,vec3(.2126,.7152,.0722)),mx=max(c.r,max(c.g,c.b)),sa=(mx-min(c.r,min(c.g,c.b)))/max(mx,.001);c=clamp(mix(vec3(y),c,1.+.16*(1.-sa)),0.,1.);c*=1.-.26*smoothstep(.45,1.15,l);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`);
  return {main, mirror, mix: mix_.uniforms, ray: mRay.uniforms,
    size(w, h) { main.setSize(w, h); mirror.setSize(Math.max(2, w * .4 | 0), Math.max(2, h * .4 | 0)); const r = low ? 5 : 4; ray.setSize(Math.ceil(w / r), Math.ceil(h / r)); ray2.setSize(ray.width, ray.height); down.forEach((d, i) => d.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); up.forEach((d, i) => d.setSize(down[i].width, down[i].height)); mix_.uniforms.asp.value = w / h; },
    render(scene, view, sun) {
      R.setRenderTarget(main); R.render(scene, view);
      const on = mRay.uniforms.k.value > .01 && sun.shadow.map; R.setRenderTarget(ray2);
      if (on) { const v = mRay.uniforms; v.dep.value = main.depthTexture; v.sh.value = sun.shadow.map.texture; v.sm.value.copy(sun.shadow.matrix); v.inv.value.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse); v.eye.value.copy(view.position); draw(mRay, ray); mSoft.uniforms.t.value = ray.texture; mSoft.uniforms.px.value.set(1 / ray.width, 1 / ray.height); draw(mSoft, ray2); } else R.clear();
      let src = main; down.forEach((d, i) => { const v = mDown.uniforms; v.t.value = src.texture; v.px.value.set(.5 / d.width, .5 / d.height); v.cut.value = i ? 0 : 1; draw(mDown, d); src = d; });
      for (let i = L - 2; i >= 0; i--) { const v = mUp.uniforms; v.t.value = src.texture; v.b.value = down[i].texture; v.px.value.set(.5 / src.width, .5 / src.height); draw(mUp, up[i]); src = up[i]; }
      const v = mix_.uniforms; v.t.value = main.texture; v.b.value = src.texture; v.r.value = ray2.texture; draw(mix_, null);
    }};
}

/* ---- camera for the mirror image, with its near plane laid on the water ---- */
const P = new THREE.Plane(), N = new THREE.Vector3(0, 1, 0), c4 = new THREE.Vector4(), q4 = new THREE.Vector4(), at = new THREE.Vector3();
export function mirrorCamera(out, cam, level, tm) {
  cam.updateMatrixWorld(); cam.getWorldDirection(at).add(cam.position); out.position.set(cam.position.x, 2 * level - cam.position.y, cam.position.z); at.y = 2 * level - at.y;
  out.up.set(0, 1, 0).applyQuaternion(cam.quaternion).reflect(N); out.lookAt(at); out.far = cam.far; out.updateMatrixWorld(); out.projectionMatrix.copy(cam.projectionMatrix); out.projectionMatrix.elements[8] *= -1; // a mirror swaps left and right
  tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(out.projectionMatrix).multiply(out.matrixWorldInverse);
  P.set(N, -level).applyMatrix4(out.matrixWorldInverse); c4.set(P.normal.x, P.normal.y, P.normal.z, P.constant); const e = out.projectionMatrix.elements;
  q4.set((Math.sign(c4.x) + e[8]) / e[0], (Math.sign(c4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c4.multiplyScalar(2 / c4.dot(q4)); e[2] = c4.x; e[6] = c4.y; e[10] = c4.z + 1 - .003; e[14] = c4.w; out.projectionMatrixInverse.copy(out.projectionMatrix).invert();
}
