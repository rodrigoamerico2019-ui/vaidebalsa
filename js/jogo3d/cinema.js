// Acabamento de cinema: brilho, sombras de contato, raios de sol, desfoque de fundo e correção de cor
import { THREE, V, clamp } from "./base.js";

const VS = "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}";
// um pixel sem valor válido (borda distante) não pode se espalhar pelo brilho
const OK = "vec3 ok(vec3 c){float s=c.r+c.g+c.b;return (s>=0.&&s<2e5)?c:vec3(0.);}";
export const COR = {   // sombras, luzes, saturação, contraste, exposição, brilho, raios
  dia: [[.955, 1.0, 1.05], [1.065, 1.0, .925], 1.10, 1.10, 1.02, .55, .30], tarde: [[.93, .99, 1.08], [1.10, 1.0, .86], 1.14, 1.12, 1.0, .85, .75],
  chuva: [[.95, 1.0, 1.06], [1.0, 1.0, 1.0], .88, 1.10, 1.06, .5, 0], noite: [[.90, .98, 1.10], [1.07, 1.0, .91], 1.04, 1.08, 1.08, 1.0, 0],
};
export function criaCinema(renderer, leve, op = {}) {   // op.gtao: oclusão por horizonte (mais fiel)
  const HF = THREE.HalfFloatType, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o });
  const R = rt({ depthBuffer: true, samples: 2 }); if (!leve) { R.depthTexture = new THREE.DepthTexture(4, 4); R.depthTexture.type = THREE.UnsignedIntType; }
  const NB = leve ? 4 : 5, B = [...Array(NB)].map(() => rt()), AO = leve ? null : [rt(), rt()], RA = rt(), kq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), cq = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; cq.add(quad);
  const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: "varying vec2 q;" + OK + fs, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const T2 = () => new THREE.Vector2();
  const mBr = mat(`uniform sampler2D t;uniform vec2 p;uniform float lim;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(ok(texture2D(t,q+o*p).rgb),vec3(24.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(lim,lim+1.1,l),1.);}`, { t: null, p: T2(), lim: 1.0 });
  const mDn = mat(`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=ok(texture2D(t,q).rgb)*.25;c+=(ok(texture2D(t,q+p*vec2(1.5,1.5)).rgb)+ok(texture2D(t,q+p*vec2(-1.5,1.5)).rgb)+ok(texture2D(t,q+p*vec2(1.5,-1.5)).rgb)+ok(texture2D(t,q+p*vec2(-1.5,-1.5)).rgb))*.1875;gl_FragColor=vec4(c,1.);}`, { t: null, p: T2() });
  const mUp = mat(`uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,q).rgb*4.;c+=(texture2D(t,q+vec2(p.x,0.)).rgb+texture2D(t,q-vec2(p.x,0.)).rgb+texture2D(t,q+vec2(0.,p.y)).rgb+texture2D(t,q-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,q+p).rgb+texture2D(t,q-p).rgb+texture2D(t,q+vec2(p.x,-p.y)).rgb+texture2D(t,q-vec2(p.x,-p.y)).rgb;gl_FragColor=vec4(c/16.,1.);}`, { t: null, p: T2() }, { blending: THREE.AdditiveBlending, transparent: true });
  const mRa = mat(`uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-q)/26.*.92;vec2 u=q;float w=1.,z=0.;vec3 c=vec3(0.);for(int i=0;i<26;i++){c+=min(texture2D(t,u).rgb,vec3(6.))*w;z+=w;w*=.955;u+=d;}gl_FragColor=vec4(c/z,1.);}`, { t: null, s: T2() });
  const Z = "uniform sampler2D z;uniform vec2 nf;float lz(vec2 u){float d=texture2D(z,u).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}";
  const mAO = leve ? null : mat(`${Z}uniform vec2 fx,p;vec3 pv(vec2 u){float d=lz(u);return vec3((u*2.-1.)*fx*d,-d);}void main(){vec3 o=pv(q);float D=-o.z;if(D>420.||D<1.75){gl_FragColor=vec4(1.);return;}
      vec3 a=pv(q+vec2(p.x,0.))-o,b=o-pv(q-vec2(p.x,0.)),c=pv(q+vec2(0.,p.y))-o,e=o-pv(q-vec2(0.,p.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
      float r=clamp(.10*D,.45,3.2),k=0.,g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
      for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,t=g+float(i)*2.4;vec2 u=q+vec2(cos(t),sin(t))*sqrt(f)*r/D/fx*.5;vec3 v=pv(u)-o;float l=dot(v,v);k+=max(0.,dot(v,n)-.012*D*.12-.012)/(sqrt(l)+.02)*step(l,r*r*1.8);}
      gl_FragColor=vec4(vec3(mix(pow(clamp(1.-k/14.*2.3,0.,1.),1.25),1.,smoothstep(160.,420.,D))),1.);}`, { z: null, nf: T2(), fx: T2(), p: T2() });
  const mAOg = !op.gtao || leve ? null : mat(`${Z}uniform vec2 fx,p;vec3 pv(vec2 u){float d=lz(u);return vec3((u*2.-1.)*fx*d,-d);}void main(){vec3 o=pv(q);float D=-o.z;if(D>300.||D<1.75){gl_FragColor=vec4(1.);return;}
      vec3 a=pv(q+vec2(p.x,0.))-o,b=o-pv(q-vec2(p.x,0.)),c=pv(q+vec2(0.,p.y))-o,e=o-pv(q-vec2(0.,p.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e)),v=normalize(-o);
      float R=clamp(.09*D,.75,3.4),sr=min(R/D*.5,.16),g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),g2=fract(g*7.31+.37),vis=0.;
      for(int s=0;s<2;s++){float f=1.5708*(float(s)+g);vec2 w=vec2(cos(f),sin(f));vec3 dv=vec3(w,0.),or=dv-dot(dv,v)*v,ax=normalize(cross(dv,v)),pn=n-ax*dot(n,ax);float ln=max(length(pn),1e-4),cn=clamp(dot(pn,v)/ln,0.,1.),N=sign(dot(or,pn))*acos(cn),i0=cos(N+1.5708),i1=cos(N-1.5708),h0=i0,h1=i1;
        for(int i=0;i<4;i++){float t=(float(i)+g2)/4.;t=t*t*.96+.04;vec2 k=w/fx*sr*t;vec3 x=pv(q+k)-o,y=pv(q-k)-o;float lx=length(x),ly=length(y);h0=max(h0,mix(i0,dot(x,v)/lx-.02,clamp(1.25-lx*lx/(R*R),0.,1.)));h1=max(h1,mix(i1,dot(y,v)/ly-.02,clamp(1.25-ly*ly/(R*R),0.,1.)));}
        float A=-acos(clamp(h1,-1.,1.)),B=acos(clamp(h0,-1.,1.));A=N+clamp(A-N,-1.5708,1.5708);B=N+clamp(B-N,-1.5708,1.5708);vis+=ln*.25*(cn+2.*A*sin(N)-cos(2.*A-N)+cn+2.*B*sin(N)-cos(2.*B-N));}
      gl_FragColor=vec4(vec3(mix(pow(clamp(vis*.5,0.,1.),1.35),1.,smoothstep(120.,300.,D))),1.);}`, { z: null, nf: T2(), fx: T2(), p: T2() });
  const mAB = leve ? null : mat(`${Z}uniform sampler2D t;uniform vec2 p;void main(){float d=lz(q),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=q+p*float(i);float k=exp(-abs(lz(u)-d)/(.04*d+.05));s+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`, { t: null, z: null, nf: T2(), p: T2() });
  const mF = mat(`${leve ? "" : Z + "uniform sampler2D ao;uniform vec2 foco;"}uniform sampler2D t,b,bx,ra;uniform vec3 so,lu;uniform float sat,con,ex,kb,kr,tm,asp,gra,abe,bor,kao;uniform vec2 px;
      vec3 aces(vec3 v){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(O*v,0.,1.);}
      void main(){vec2 c=q-.5;float r2=dot(c*vec2(asp,1.)/max(asp,1.),c*vec2(asp,1.)/max(asp,1.));vec2 ca=c*mix(r2*.006,smoothstep(.13,.46,r2)*.0042,bor)*abe;
        vec3 h=vec3(ok(texture2D(t,q+ca).rgb).r,ok(texture2D(t,q).rgb).g,ok(texture2D(t,q-ca).rgb).b);
        ${leve ? "" : `vec3 v=(ok(texture2D(t,q+vec2(px.x,0.)).rgb)+ok(texture2D(t,q-vec2(px.x,0.)).rgb)+ok(texture2D(t,q+vec2(0.,px.y)).rgb)+ok(texture2D(t,q-vec2(0.,px.y)).rgb))*.25;h=max(h+clamp(h-v,-.07,.07)*.35,0.);
        float D=lz(q);if(foco.y>0.){float m=smoothstep(foco.x*1.6,foco.x*9.,D)*foco.y*(1.-step(2300.,D));h=mix(h,texture2D(bx,q).rgb,m);}float sb=texture2D(ao,q).r;sb=mix(sb,1.,bor*.45*smoothstep(.5,1.6,dot(h,vec3(.2126,.7152,.0722))));h*=mix(1.,sb,kao);`}
        h+=texture2D(b,q).rgb*kb+texture2D(ra,q).rgb*kr;h*=ex/.6;h=aces(h);
        h=mix(vec3(0.),h,1.);h=pow(h,vec3(1./2.2));float l=dot(h,vec3(.2126,.7152,.0722));h=mix(vec3(l),h,sat);h=mix(h*so,h*lu,smoothstep(.15,.8,l));h=clamp(h,0.,1.);h=mix(h,h*h*(3.-2.*h),(con-1.)*3.2);
        h*=1.-smoothstep(.16,.62,r2)*.42;h+=(fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*gra;gl_FragColor=vec4(h,1.);}`,
    { t: null, b: null, bx: null, ra: null, so: V(1, 1, 1), lu: V(1, 1, 1), sat: 1, con: 1, ex: 1, kb: .5, kr: 0, tm: 0, asp: 1, gra: .016, abe: 1, bor: 0, kao: .88, px: T2(), ...(leve ? {} : { z: null, ao: null, nf: T2(), foco: T2() }) });
  const borra = leve ? null : [rt(), rt()];
  const vai = (m, alvo) => { quad.material = m; renderer.setRenderTarget(alvo); renderer.render(cq, kq); }, w0 = V();
  let W = 0, H = 0; const o = {
    ao: true, lim: 1, fBri: 1, raios: true, gr: .016, ab: 1, borda: 0,   // ajustes finos (valores de sempre)
    on: true, foco: 0, dist: 8, esc: leve ? 1 : .85,
    tamanho() { const s = renderer.getDrawingBufferSize(new THREE.Vector2()).multiplyScalar(o.esc).floor(); if (s.x === W && s.y === H) return; W = s.x; H = s.y; R.setSize(W, H); let a = Math.max(2, W >> 1), b = Math.max(2, H >> 1); if (AO) AO.forEach((x) => x.setSize(a, b)); if (borra) { borra[0].setSize(a, b); borra[1].setSize(a >> 1, b >> 1); } B.forEach((x) => { x.setSize(a, b); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }); RA.setSize(Math.max(2, W >> 3), Math.max(2, H >> 3)); },
    desenha(cena, cam, clima, dirSol, tm = 0) {
      const ac = renderer.autoClear; if (!o.on) { renderer.setRenderTarget(null); renderer.render(cena, cam); return; }
      o.tamanho(); renderer.setRenderTarget(R); renderer.render(cena, cam); const g = Array.isArray(clima) ? clima : COR[clima] || COR.dia, n = renderer.info.render.triangles; o.tri = n; const sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      if (AO) { const f = Math.tan(cam.fov * Math.PI / 360); const mS = mAOg || mAO; for (const m of [mS, mAB, mF]) { m.uniforms.z.value = R.depthTexture; m.uniforms.nf.value.set(cam.near, cam.far); } if (o.ao) { mS.uniforms.fx.value.set(f * cam.aspect, f); mS.uniforms.p.value.set(1 / W, 1 / H); vai(mS, AO[0]); mAB.uniforms.t.value = AO[0].texture; mAB.uniforms.p.value.set(2 / W, 0); vai(mAB, AO[1]); mAB.uniforms.t.value = AO[1].texture; mAB.uniforms.p.value.set(0, 2 / H); vai(mAB, AO[0]); } mF.uniforms.ao.value = AO[0].texture; mF.uniforms.kao.value = o.ao ? .88 : 0; mF.uniforms.foco.value.set(o.dist, o.foco); }
      if (borra && o.foco > 0) { mDn.uniforms.t.value = R.texture; mDn.uniforms.p.value.set(1 / W, 1 / H); vai(mDn, borra[0]); mDn.uniforms.t.value = borra[0].texture; mDn.uniforms.p.value.set(2 / W, 2 / H); vai(mDn, borra[1]); mF.uniforms.bx.value = borra[1].texture; }
      const bri = o.fBri > 0; if (bri) { mBr.uniforms.lim.value = o.lim; mBr.uniforms.t.value = R.texture; mBr.uniforms.p.value.set(.5 / W, .5 / H); vai(mBr, B[0]);
      for (let i = 1; i < NB; i++) { mDn.uniforms.t.value = B[i - 1].texture; mDn.uniforms.p.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); vai(mDn, B[i]); } }
      let kr = 0; if (bri && o.raios && g[6] > 0) { w0.copy(dirSol).multiplyScalar(4000).add(cam.position).project(cam); const fr = V(0, 0, -1).applyQuaternion(cam.quaternion).dot(dirSol); if (fr > .15 && Math.abs(w0.x) < 1.7 && Math.abs(w0.y) < 1.7) { kr = g[6] * clamp((fr - .15) * 2.2, 0, 1); mRa.uniforms.t.value = B[1].texture; mRa.uniforms.s.value.set(w0.x * .5 + .5, w0.y * .5 + .5); vai(mRa, RA); } }
      renderer.autoClear = false; if (bri) for (let i = NB - 1; i > 0; i--) { mUp.uniforms.t.value = B[i].texture; mUp.uniforms.p.value.set(1 / B[i].width, 1 / B[i].height); vai(mUp, B[i - 1]); } renderer.autoClear = ac;
      const u = mF.uniforms; u.t.value = R.texture; u.b.value = B[0].texture; u.ra.value = RA.texture; u.so.value.set(...g[0]); u.lu.value.set(...g[1]); u.sat.value = g[2]; u.con.value = g[3]; u.ex.value = g[4] * renderer.toneMappingExposure; u.kb.value = bri ? g[5] / NB * o.fBri : 0; u.gra.value = o.gr; u.abe.value = o.ab; u.bor.value = o.borda; u.kr.value = kr; u.tm.value = tm % 7; u.asp.value = W / H; u.px.value.set(1 / W, 1 / H);
      vai(mF, null); renderer.shadowMap.autoUpdate = sa;
    },
  };
  return o;
}
