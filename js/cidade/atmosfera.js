// Céu físico: espalhamento de Rayleigh (ar) e Mie (umidade) com ozônio, calculado numa tabela pequena (LUT) que acompanha o sol.
// A cor é física; o brilho é calibrado pela paleta de cada hora, para a exposição continuar a mesma do jogo.
import { THREE, V } from "../jogo3d/base.js";
const RG = 6360, RT = 6460, BR = [5.802e-3, 13.558e-3, 33.1e-3], BM = 5.2e-3, BME = 5.8e-3, BO = [.65e-3, 1.881e-3, .085e-3], MS = .034, G = .78;
const LUT = `varying vec2 q;uniform vec3 sol;uniform float E;
  const vec3 bR=vec3(${BR}),bO=vec3(${BO});const float RG=6360.,RT=6460.;
  float esf(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
  vec3 dens(vec3 p){float h=max(length(p)-RG,0.);return vec3(exp(-h/8.),exp(-h/1.2),max(0.,1.-abs(h-25.)/15.));}
  vec3 tr(vec3 m){return exp(-(bR*m.x+${BME}*m.y+bO*m.z));}
  vec3 luz(vec3 p){float L=esf(p,sol,RT);vec3 m=vec3(0.);for(int i=0;i<6;i++)m+=dens(p+sol*L*(float(i)+.5)/6.);return tr(m*L/6.);}
  void main(){float a=q.x*3.14159,y=q.y*q.y,c=sqrt(max(0.,1.-y*y));vec2 s=normalize(sol.xz+1e-5);vec3 d=vec3((s.x*cos(a)-s.y*sin(a))*c,y,(s.y*cos(a)+s.x*sin(a))*c),o=vec3(0.,RG+.02,0.);
    float L=esf(o,d,RT),mu=dot(d,sol),pR=.0596831*(1.+mu*mu),g=${G},pM=.1193662*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));vec3 m=vec3(0.),S=vec3(0.);float t0=0.;
    for(int i=0;i<18;i++){float t1=L*pow((float(i)+1.)/18.,2.),dt=t1-t0;vec3 p=o+d*(t0+dt*.5),n=dens(p);m+=n*dt*.5;vec3 T=tr(m)*luz(p);S+=T*dt*(bR*n.x*(pR+${MS})+${BM}*n.y*(pM+${MS}));m+=n*dt*.5;t0=t1;}
    gl_FragColor=vec4(S*E,1.);}`;
// o mesmo cálculo em JS, para poucas direções: cor do horizonte, do zênite e do sol
const esf = (o, d, r) => { const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], c = o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - r * r, h = b * b - c; return h < 0 ? 0 : -b + Math.sqrt(h); };
const dens = (p) => { const h = Math.max(Math.hypot(...p) - RG, 0); return [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)]; };
const tr = (m) => [0, 1, 2].map((i) => Math.exp(-(BR[i] * m[0] + BME * m[1] + BO[i] * m[2])));
const anda = (p, d, t) => [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
function luz(p, s) { const L = esf(p, s, RT), m = [0, 0, 0]; for (let i = 0; i < 6; i++) { const n = dens(anda(p, s, L * (i + .5) / 6)); for (let k = 0; k < 3; k++) m[k] += n[k] * L / 6; } return tr(m); }
function radiancia(d, s) {
  const o = [0, RG + .02, 0], L = esf(o, d, RT), mu = d[0] * s[0] + d[1] * s[1] + d[2] * s[2], pR = .0596831 * (1 + mu * mu), pM = .1193662 * (1 - G * G) * (1 + mu * mu) / ((2 + G * G) * Math.pow(1 + G * G - 2 * G * mu, 1.5)), m = [0, 0, 0], S = [0, 0, 0]; let t0 = 0;
  for (let i = 0; i < 12; i++) { const t1 = L * ((i + 1) / 12) ** 2, dt = t1 - t0, p = anda(o, d, t0 + dt / 2), n = dens(p); for (let k = 0; k < 3; k++) m[k] += n[k] * dt / 2; const T = tr(m), I = luz(p, s); for (let k = 0; k < 3; k++) { S[k] += T[k] * I[k] * dt * (BR[k] * n[0] * (pR + MS) + BM * n[1] * (pM + MS)); m[k] += n[k] * dt / 2; } t0 = t1; } return S;
}
const lum = (c) => c[0] * .2126 + c[1] * .7152 + c[2] * .0722;
export function criaAtmosfera(renderer) {
  const rt = new THREE.WebGLRenderTarget(96, 64, { type: THREE.HalfFloatType, depthBuffer: false }), cq = new THREE.Scene(), kq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), u = { sol: { value: V(0, 1, 0) }, E: { value: 10 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: LUT })); m.frustumCulled = false; cq.add(m);
  const A = { tex: rt.texture, hor: new THREE.Color(), zen: new THREE.Color(), sol: new THREE.Color(), halo: new THREE.Color(),
    // corHor = cor do horizonte na paleta: só o brilho dela é usado
    atualiza(dir, corHor) {
      const s = [dir.x, dir.y, dir.z], l = Math.hypot(s[0], s[2]) || 1, lado = [-s[2] / l, 0, s[0] / l], el = (a, y) => { const c = Math.sqrt(1 - y * y); return [a[0] * c, y, a[2] * c]; }, para = [s[0] / l, 0, s[2] / l], tras = [-para[0], 0, -para[2]];
      const a = radiancia(el(lado, .05), s), b = radiancia(el(tras, .05), s), h = a.map((v, i) => v * .6 + b[i] * .4), E = Math.min(60, lum([corHor.r, corHor.g, corHor.b]) / Math.max(1e-4, lum(h))), z = radiancia([0, 1, 0], s), T = luz([0, RG + .02, 0], s), M = Math.max(...T, 1e-4), f = radiancia(el(para, .05), s);
      A.hor.setRGB(...h.map((v) => v * E)); A.zen.setRGB(...z.map((v) => v * E)); A.sol.setRGB(...T.map((v) => v / M)); A.halo.setRGB(...f.map((v, i) => Math.min(3, Math.max(0, v - h[i]) * E)));
      u.sol.value.copy(dir); u.E.value = E; const r = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(cq, kq); renderer.setRenderTarget(r);
    } };
  return A;
}
