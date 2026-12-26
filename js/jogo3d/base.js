// Base: materiais, texturas geradas e montador de geometria
import * as THREE from "three";
export { THREE };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const passo = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let sem = 7;
export const rnd = (a = 0, b = 1) => { sem = (sem * 16807) % 2147483647; return a + (b - a) * (sem / 2147483647); };

export function tela(w, h, fn) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); return c;
}
export function texTela(w, h, fn, rep) {
  const t = new THREE.CanvasTexture(tela(w, h, fn)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
export function manchas(g, w, h, n, cores, rmin, rmax, a) {
  for (let i = 0; i < n; i++) {
    const x = rnd(0, w), y = rnd(0, h), r = rnd(rmin, rmax), c = cores[Math.floor(rnd(0, cores.length))];
    for (const dx of [0, w, -w]) for (const dy of [0, h, -h]) {
      if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
}
export function granulado(g, w, h, f) {
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (rnd() - 0.5) * f; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
}

// normais de água que repetem sem emenda (soma de senos inteiros)
export function texNormais(N = 256, ondas = 46, fmax = 13, forca = 1.6) {
  const w = []; for (let i = 0; i < ondas; i++) { const kx = Math.round(rnd(-fmax, fmax)), ky = Math.round(rnd(-fmax, fmax)); const k = Math.hypot(kx, ky) || 1; w.push([kx, ky, rnd(0, 6.283), 1 / Math.pow(k, 1.15)]); }
  const d = new Uint8Array(N * N * 4), c = Math.PI * 2 / N;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0; for (const o of w) { const s = Math.cos((o[0] * x + o[1] * y) * c + o[2]) * o[3]; dx += s * o[0]; dy += s * o[1]; }
    const nx = -dx * forca * 0.05, ny = -dy * forca * 0.05, l = 1 / Math.hypot(nx, ny, 1), i = (y * N + x) * 4;
    d[i] = (nx * l * 0.5 + 0.5) * 255; d[i + 1] = (ny * l * 0.5 + 0.5) * 255; d[i + 2] = l * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// aço pintado com ferrugem e sujeira calculadas no próprio brilho (sem textura)
export function matAco(op = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: op.rug ?? 0.62, metalness: op.met ?? 0.15, side: op.lado ?? THREE.FrontSide });
  const f = op.ferrugem ?? 0.35;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPL=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vPL;
      float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n31(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      {float a=n31(vPL*vec3(1.3,.55,1.3)),b=n31(vPL*vec3(6.,2.2,6.)),c=n31(vPL*19.);
       float q=a*.5+b*.35+c*.15; float fe=smoothstep(${(0.78 - f * 0.34).toFixed(3)},${(0.88 - f * 0.26).toFixed(3)},q);
       diffuseColor.rgb*=.84+.28*b; diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.23,.095,.04),vec3(.40,.19,.08),c),fe*.85);}`);
  };
  m.customProgramCacheKey = () => "aco" + f;
  return m;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), UM = V(1, 1, 1);
export class Montador {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, esc) {
    _m.compose(V(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), esc || UM); return this.addM(geo, cor, _m);
  }
  addM(geo, cor, mat) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(mat);
    const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color && cor == null ? g.attributes.color.array : null;
    _c.set(cor ?? 0xffffff);
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length; i += 3) if (C) this.c.push(C[i], C[i + 1], C[i + 2]); else this.c.push(_c.r, _c.g, _c.b);
    return this;
  }
  caixa(w, h, d, cor, x, y, z, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), cor, x, y, z, rx, ry, rz); }
  cil(r1, r2, h, cor, x, y, z, rx, ry, rz, seg = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), cor, x, y, z, rx, ry, rz); }
  tubo(a, b, r, cor, seg = 6) {
    const d = b.clone().sub(a), l = d.length(); if (l < 1e-4) return this;
    _m.compose(a.clone().add(b).multiplyScalar(0.5), _q.setFromUnitVectors(V(0, 1, 0), d.normalize()), UM);
    return this.addM(new THREE.CylinderGeometry(r, r, l, seg), cor, _m);
  }
  guarda(a, b, h, cor, vao = 2.2, r = 0.035, barras = 2) {   // guarda-corpo tubular
    const n = Math.max(1, Math.round(a.distanceTo(b) / vao));
    for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); this.tubo(p, p.clone().add(V(0, h, 0)), r, cor); }
    for (let k = 1; k <= barras; k++) this.tubo(a.clone().add(V(0, h * k / barras, 0)), b.clone().add(V(0, h * k / barras, 0)), r, cor);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); return g;
  }
  malha(mat, sombra = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = sombra; return m; }
}
export const LISO = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.02 });
export const VIDRO = new THREE.MeshStandardMaterial({ color: 0x0b141c, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.2 });
export const VIDRO_CLARO = new THREE.MeshStandardMaterial({ color: 0xbfd6e4, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide });

export function placa(txt, op = {}) {   // letreiro pintado
  const w = op.w || 512, h = op.h || 128;
  const t = texTela(w, h, (g) => {
    if (op.fundo) { g.fillStyle = op.fundo; g.fillRect(0, 0, w, h); }
    g.fillStyle = op.cor || "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; const L = txt.split("\n");
    L.forEach((s, i) => { g.font = `${op.peso || 700} ${op.tam || 90}px Arial`; g.fillText(s, w / 2, h * (i + 0.5) / L.length + 3); });
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(op.lx || 2, op.ly || 0.5), new THREE.MeshStandardMaterial({ map: t, transparent: !op.fundo, roughness: 0.7, alphaTest: op.fundo ? 0 : 0.1, polygonOffset: true, polygonOffsetFactor: -2 }));
  return m;
}
