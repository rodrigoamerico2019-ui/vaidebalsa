// Carros modelados por seções (sem marca), desenhados em lote
import { THREE, V, Montador, VIDRO, clamp, rnd, tela } from "./base.js";

function carroceria(est, vidros) {
  // est: [z, meiaLargura, yBase, yCintura, yTeto, meiaLargTeto]
  const sec = est.map(([z, w, b, c, t, wt]) => {
    const r = [[0, b], [w * 0.86, b], [w * 0.985, b + 0.10], [w, b + (c - b) * 0.5], [w * 0.975, c - 0.07], [w * 0.93, c], [Math.min(w * 0.90, wt + (w * 0.90 - wt) * 0.92), c + (t - c) * 0.10], [wt, t - (t - c) * 0.10], [wt * 0.84, t], [0, t + 0.018]];
    return r.map(([x, y]) => [x, y, z]);
  });
  const P = { tinta: [], vidro: [], preto: [] };
  const tri = (m, a, b, c) => { P[m].push(...a, ...b, ...c); };
  for (let j = 0; j < sec.length - 1; j++) for (let k = 0; k < 9; k++) {
    let m = "tinta"; const v = vidros[j] || "";
    if (k === 0 || k === 1) m = "preto"; else if (k === 6 && v.includes("l")) m = "vidro"; else if ((k === 7 || k === 8) && v.includes("t")) m = "vidro"; else if (k === 6 && v.includes("b")) m = "preto"; else if (k === 7 && v.includes("T")) m = "vidro"; else if (k === 8 && v.includes("T")) m = "vidro";
    const a = sec[j][k], b = sec[j][k + 1], c = sec[j + 1][k + 1], d = sec[j + 1][k], e = (p) => [-p[0], p[1], p[2]];
    tri(m, a, b, c); tri(m, a, c, d); tri(m, e(a), e(c), e(b)); tri(m, e(a), e(d), e(c));
  }
  for (const [s, dir] of [[sec[0], 1], [sec[sec.length - 1], -1]]) {
    const all = s.concat(s.slice(1, 9).reverse().map((p) => [-p[0], p[1], p[2]])), c = [0, (s[0][1] + s[9][1]) / 2, s[0][2]];
    for (let i = 0; i < all.length; i++) { const a = all[i], b = all[(i + 1) % all.length]; dir > 0 ? tri("tinta", c, a, b) : tri("tinta", c, b, a); }
  }
  const out = {}; for (const k in P) out[k] = suave(P[k], 0.62); return out;
}
function suave(p, lim) {   // normais suaves, preservando quinas
  const n = p.length / 9, fn = [], mapa = new Map(), ch = (i) => `${Math.round(p[i] * 500)},${Math.round(p[i + 1] * 500)},${Math.round(p[i + 2] * 500)}`;
  const a = V(), b = V(), c = V();
  // garante faces para fora (referência: eixo do carro)
  for (let f = 0; f < n; f++) {
    const i = f * 9; a.set(p[i], p[i + 1], p[i + 2]); b.set(p[i + 3], p[i + 4], p[i + 5]); c.set(p[i + 6], p[i + 7], p[i + 8]);
    const N = b.clone().sub(a).cross(c.clone().sub(a)); const cen = a.clone().add(b).add(c).multiplyScalar(1 / 3), ref = V(cen.x, cen.y - 0.72, Math.sign(cen.z) * Math.max(0, Math.abs(cen.z) - 1.5) * 0.9);
    if (N.dot(ref) < 0) { for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } N.negate(); }
    fn.push(N); for (let k = 0; k < 3; k++) { const h = ch(i + k * 3); if (!mapa.has(h)) mapa.set(h, []); mapa.get(h).push(f); }
  }
  const nn = new Float32Array(p.length), un = fn.map((v) => v.clone().normalize());
  for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) { const i = f * 9 + k * 3, s = V(); for (const o of mapa.get(ch(i))) if (un[o].dot(un[f]) > lim) s.add(fn[o]); s.normalize(); nn[i] = s.x; nn[i + 1] = s.y; nn[i + 2] = s.z; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nn, 3)); return g;
}
function roda(M, x, z, r, l, lo) {
  if (lo) { M.cil(r, r, l, 0x101113, x, r, z, 0, 0, Math.PI / 2, 9); M.cil(r * 0.62, r * 0.62, l + 0.012, 0x8b9197, x, r, z, 0, 0, Math.PI / 2, 7); return; }
  const s = Math.sign(x); M.cil(r, r, l, 0x101113, x, r, z, 0, 0, Math.PI / 2, 20); M.cil(r * 0.68, r * 0.68, l + 0.012, 0x24272b, x, r, z, 0, 0, Math.PI / 2, 18);
  M.cil(r * 0.18, r * 0.18, l + 0.04, 0xaab0b6, x, r, z, 0, 0, Math.PI / 2, 10);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; M.caixa(0.03, r * 0.56, r * 0.17, 0xb4bac0, x + s * (l / 2 + 0.004), r + Math.cos(a) * r * 0.38, z + Math.sin(a) * r * 0.38, a, 0, 0); }
  M.add(new THREE.TorusGeometry(r * 0.64, r * 0.045, 6, 20), 0xc4c9ce, x + s * (l / 2 + 0.004), r, z, 0, Math.PI / 2, 0);
}
function detalhes(M, d) {
  const lo = M.lo;
  const { L, W, h1, h2, r, ez, tz } = d, f = L / 2, w = W / 2;
  for (const s of [-1, 1]) {
    M.add(new THREE.CylinderGeometry(r * 1.17, r * 1.17, 0.02, 22), 0x08090a, s * (w * 0.992), r + 0.03, ez, 0, 0, Math.PI / 2); M.add(new THREE.CylinderGeometry(r * 1.17, r * 1.17, 0.02, 22), 0x08090a, s * (w * 0.992), r + 0.03, tz, 0, 0, Math.PI / 2);
    roda(M, s * (w - 0.10), ez, r, 0.21, lo); roda(M, s * (w - 0.10), tz, r, 0.21, lo); if (!lo) {
    // faróis e lanternas envolventes
    M.caixa(0.40, 0.13, 0.10, 0x15181b, s * (w * 0.70), h1, f - 0.10, 0, s * 0.42, 0); M.caixa(0.30, 0.075, 0.11, 0xf4f8ff, s * (w * 0.70), h1 + 0.005, f - 0.09, 0, s * 0.42, 0);
    M.caixa(0.34, 0.15, 0.09, 0xa40d12, s * (w * 0.74), h2, -f + 0.075, 0, -s * 0.30, 0); M.caixa(0.16, 0.05, 0.10, 0xffc9b8, s * (w * 0.70), h2, -f + 0.068, 0, -s * 0.30, 0);
    M.caixa(0.20, 0.13, 0.10, 0x16191c, s * (w + 0.12), d.ret[0], d.ret[1]);   // retrovisor
    for (const z of d.mac) M.caixa(0.02, 0.03, 0.17, 0x9aa1a8, s * (w * 0.985), d.cint - 0.12, z);
    for (const z of d.portas) M.caixa(0.012, d.cint - 0.42, 0.014, 0x0a0b0c, s * (w * 0.988), 0.36 + (d.cint - 0.42) / 2, z); }
  }
  M.caixa(W * 0.50, 0.17, 0.05, 0x0b0d0f, 0, h1 - 0.03, f - 0.005); M.caixa(W * 0.46, 0.015, 0.06, 0xa9afb5, 0, h1 + 0.02, f);
  M.caixa(W * 0.66, 0.15, 0.06, 0x0e1012, 0, 0.36, f - 0.02); M.caixa(0.42, 0.13, 0.03, 0xdfe5ea, 0, h1 - 0.17, f + 0.02); M.caixa(0.42, 0.025, 0.034, 0x1b3f9c, 0, h1 - 0.118, f + 0.021);
  M.caixa(W * 0.72, 0.16, 0.06, 0x0e1012, 0, 0.36, -f + 0.03); M.caixa(0.42, 0.13, 0.03, 0xdfe5ea, 0, d.placaT, -f - 0.005); M.caixa(0.42, 0.025, 0.034, 0x1b3f9c, 0, d.placaT + 0.052, -f - 0.006);
}
function modelo(tipo, lo) {
  const M = new Montador(); M.lo = lo; let c;
  if (tipo === "hatch") {
    c = carroceria([[-1.98, .70, .42, .92, 1.02, .52], [-1.93, .80, .30, .95, 1.10, .60], [-1.72, .855, .25, .97, 1.36, .60], [-1.35, .865, .23, .96, 1.465, .60], [-.32, .87, .22, .94, 1.50, .61], [-.22, .87, .22, .94, 1.50, .61], [.38, .87, .22, .93, 1.455, .60], [1.12, .86, .22, .92, .955, .70], [1.62, .84, .25, .84, .875, .66], [1.90, .77, .30, .74, .77, .60], [1.99, .62, .40, .64, .66, .50]], ["", "t", "", "l", "b", "l", "tl", "", "", ""]);
    detalhes(M, { L: 3.98, W: 1.74, h1: .66, h2: .90, r: .31, ez: 1.24, tz: -1.26, ret: [1.0, .72], mac: [.02, -.92], cint: .94, portas: [.78, -.27, -1.15], placaT: .72 });
  } else if (tipo === "seda") {
    c = carroceria([[-2.20, .70, .42, .92, .95, .52], [-2.12, .82, .30, .97, 1.0, .64], [-1.62, .875, .24, .98, 1.03, .66], [-.98, .885, .22, .96, 1.40, .60], [-.36, .89, .22, .94, 1.47, .61], [-.26, .89, .22, .94, 1.47, .61], [.38, .89, .22, .93, 1.43, .60], [1.18, .88, .22, .92, .95, .72], [1.75, .855, .25, .83, .86, .68], [2.10, .78, .30, .73, .76, .60], [2.21, .62, .40, .63, .65, .50]], ["", "", "t", "l", "b", "l", "tl", "", "", ""]);
    detalhes(M, { L: 4.42, W: 1.78, h1: .66, h2: .84, r: .32, ez: 1.38, tz: -1.32, ret: [1.0, .80], mac: [.0, -.88], cint: .94, portas: [.80, -.31, -1.18], placaT: .70 });
  } else if (tipo === "suv") {
    c = carroceria([[-2.14, .74, .46, 1.02, 1.12, .54], [-2.08, .86, .34, 1.08, 1.22, .64], [-1.88, .915, .30, 1.10, 1.56, .66], [-1.50, .925, .28, 1.09, 1.655, .67], [-.40, .93, .28, 1.07, 1.69, .68], [-.28, .93, .28, 1.07, 1.69, .68], [.44, .93, .28, 1.05, 1.64, .67], [1.06, .925, .28, 1.05, 1.08, .78], [1.70, .905, .30, .99, 1.02, .74], [2.04, .84, .34, .90, .93, .68], [2.15, .68, .44, .76, .79, .56]], ["", "t", "", "l", "bT", "lT", "tl", "", "", ""]);
    detalhes(M, { L: 4.30, W: 1.86, h1: .80, h2: 1.00, r: .36, ez: 1.32, tz: -1.32, ret: [1.13, .74], mac: [.02, -.96], cint: 1.07, portas: [.82, -.34, -1.24], placaT: .80 });
    for (const s of [-1, 1]) M.caixa(.035, .035, 1.9, 0x9aa1a8, s * .62, 1.715, -.62);
  } else if (tipo === "picape") {
    c = carroceria([[-2.62, .84, .52, 1.06, 1.08, .78], [-2.56, .915, .42, 1.09, 1.10, .84], [-.98, .93, .36, 1.09, 1.10, .84], [-.90, .93, .36, 1.09, 1.62, .66], [-.76, .93, .36, 1.08, 1.70, .66], [-.05, .93, .36, 1.07, 1.72, .67], [.05, .93, .36, 1.07, 1.72, .67], [.70, .93, .36, 1.06, 1.68, .66], [1.36, .925, .36, 1.05, 1.08, .78], [2.12, .91, .38, 1.00, 1.03, .76], [2.52, .85, .42, .92, .95, .70], [2.63, .70, .50, .80, .83, .58]], ["", "", "t", "", "l", "b", "l", "tl", "", "", ""]);
    detalhes(M, { L: 5.26, W: 1.86, h1: .82, h2: .90, r: .39, ez: 1.66, tz: -1.62, ret: [1.16, 1.06], mac: [.28, -.52], cint: 1.07, portas: [1.12, 0, -.82], placaT: .62 });
    M.caixa(1.46, .03, 1.52, 0x0c0d0f, 0, 1.125, -1.78);
  } else if (tipo === "van") {
    c = carroceria([[-2.72, .90, .42, 1.20, 2.26, .84], [-2.66, .97, .36, 1.20, 2.38, .88], [.80, .985, .32, 1.20, 2.42, .88], [.90, .985, .32, 1.20, 2.40, .88], [1.42, .98, .32, 1.18, 2.12, .84], [2.12, .97, .32, 1.16, 1.22, .84], [2.60, .92, .36, .98, 1.02, .78], [2.73, .76, .46, .84, .87, .62]], ["", "", "b", "l", "tl", "", ""]);
    detalhes(M, { L: 5.46, W: 1.97, h1: .84, h2: 1.12, r: .35, ez: 1.86, tz: -1.70, ret: [1.34, 1.66], mac: [.92, -.6], cint: 1.18, portas: [1.72, .84, -.52], placaT: .72 });
  } else {   // caminhão baú
    c = carroceria([[1.30, 1.0, .55, 1.32, 2.18, .90], [1.42, 1.02, .52, 1.32, 2.26, .92], [2.35, 1.02, .50, 1.30, 2.24, .92], [2.92, 1.01, .50, 1.26, 1.36, .90], [3.22, .95, .50, 1.05, 1.10, .82], [3.32, .84, .55, .92, .95, .70]], ["", "l", "tl", "", ""]);
    detalhes(M, { L: 6.64, W: 2.04, h1: .84, h2: .74, r: .42, ez: 2.30, tz: -2.10, ret: [1.55, 2.46], mac: [1.56], cint: 1.28, portas: [2.42, 1.40], placaT: .62 });
    M.caixa(2.20, 2.18, 4.44, 0xe9ecee, 0, 1.98, -1.08); M.caixa(2.24, .06, 4.48, 0xb9bec3, 0, .90, -1.08); M.caixa(2.24, .06, 4.48, 0xb9bec3, 0, 3.07, -1.08); M.caixa(.9, .28, 6.2, 0x17191c, 0, .68, -.1);
    for (const s of [-1, 1]) { M.caixa(.05, 2.1, .06, 0xa8adb2, s * 1.1, 1.98, -3.29); M.caixa(.04, 2.0, .05, 0x8e949a, s * .06, 1.98, -3.31); }
  }
  M.addM(c.preto, 0x0e1012, new THREE.Matrix4());
  return { tinta: c.tinta, vidro: c.vidro, det: M.geo() };
}
export const DIM = { hatch: [1.74, 3.98], seda: [1.78, 4.42], suv: [1.86, 4.3], picape: [1.86, 5.26], van: [1.97, 5.46], bau: [2.2, 6.6] };
export const CORES = [0xf2f3f4, 0xf2f3f4, 0xe9ebec, 0xb9bec4, 0xa4abb2, 0x5d6369, 0x3b4046, 0x15171a, 0x111215, 0x15171a, 0xb01219, 0x8e1016, 0x1d3d78, 0x24324a];
const TINTA = new THREE.MeshStandardMaterial({ metalness: 0.42, roughness: 0.26, envMapIntensity: 1.15 });
const DET = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 });
const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ"), _p = V(), U = V(1, 1, 1), Z = new THREE.Matrix4().makeScale(0, 0, 0);

export function criaFrota(cena, cap = 90, leve) {
  const lote = {}, vivos = new Set(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), esf = new THREE.Sphere(), S0 = new THREE.Matrix4(), LONGE = leve ? 260 : 420, PERTO = leve ? 26 : 55;
  const sombra = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tela(64, 128, (g) => { g.filter = "blur(7px)"; g.fillStyle = "#000"; g.fillRect(12, 12, 40, 104); })), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), cap * 2);
  sombra.frustumCulled = false; sombra.renderOrder = 1; sombra.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cena.add(sombra);
  const inst = (g, mat) => { const i = new THREE.InstancedMesh(g, mat, cap); i.frustumCulled = false; i.castShadow = i.receiveShadow = true; i.count = 0; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cena.add(i); return i; };
  for (const t of Object.keys(DIM)) { const m = modelo(t), k = [inst(m.tinta, TINTA), inst(m.vidro, VIDRO), inst(m.det, DET), inst(modelo(t, true).det, DET)]; k[0].setColorAt(0, new THREE.Color(1, 1, 1)); lote[t] = { k }; }
  const calc = (c) => { c.m.compose(_p.set(c.x, c.y, c.z), _q.setFromEuler(_e.set(-c.pitch, c.h, c.rol)), U); if (c.pai) c.m.premultiply(c.pai.matrixWorld); };
  const F = {
    lote, vivos,
    novo(tipo, cor, pai) { const c = { tipo, cor: new THREE.Color(cor), m: new THREE.Matrix4(), x: 0, y: 0, z: 0, h: 0, pitch: 0, rol: 0, pai: pai || null, vis: true, fixo: false, w: DIM[tipo][0], l: DIM[tipo][1], v: 0, s: 0 }; vivos.add(c); return c; },
    sorteia(pai, leveSo) { const r = Math.random(), t = r < .30 ? "hatch" : r < .52 ? "seda" : r < .80 ? "suv" : r < .90 || leveSo ? "picape" : r < .95 ? "van" : "bau"; return F.novo(t, t === "bau" || t === "van" ? 0xf2f3f4 : CORES[Math.floor(Math.random() * CORES.length)], pai); },
    desenha(c) { if (c.vis) calc(c); },
    passo(cam) {   // só envia à placa de vídeo o que a câmera vê
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); const n = {}, np = {}, nl = {}; let ns = 0; for (const t in lote) n[t] = np[t] = nl[t] = 0;
      for (const c of vivos) {
        if (!c.vis) continue; if (!c.fixo) calc(c); esf.center.setFromMatrixPosition(c.m); const d = esf.center.distanceTo(cam.position); if (d > LONGE) continue; esf.radius = 11; if (!fr.intersectsSphere(esf)) continue;
        const l = lote[c.tipo].k, t = c.tipo, i = n[t]++; if (i >= cap) { n[t]--; continue; } l[0].setMatrixAt(i, c.m); l[0].setColorAt(i, c.cor); l[1].setMatrixAt(i, c.m); d < PERTO ? l[2].setMatrixAt(np[t]++, c.m) : l[3].setMatrixAt(nl[t]++, c.m);
        if (ns < cap * 2) sombra.setMatrixAt(ns++, S0.makeScale(c.w * 1.45, 1, c.l * 1.22).setPosition(0, .035, 0).premultiply(c.m));
      }
      for (const t in lote) { const k = lote[t].k; k[0].count = k[1].count = n[t]; k[2].count = np[t]; k[3].count = nl[t]; for (const m of k) m.instanceMatrix.needsUpdate = true; if (k[0].instanceColor) k[0].instanceColor.needsUpdate = true; } sombra.count = ns; sombra.instanceMatrix.needsUpdate = true;
    },
    tira(c) { c.vis = false; vivos.delete(c); },
    limpa(f) { for (const c of [...vivos]) if (!f || f(c)) F.tira(c); },
  };
  return F;
}

export function motoGeo(cor) {
  const M = new Montador();
  for (const z of [.68, -.66]) { M.add(new THREE.TorusGeometry(.27, .065, 8, 18), 0x111214, 0, .33, z, 0, Math.PI / 2, 0); M.cil(.07, .07, .1, 0x9aa0a6, 0, .33, z, 0, 0, Math.PI / 2); }
  M.caixa(.24, .26, .46, cor, 0, .84, .20, .12); M.caixa(.26, .10, .66, 0x141517, 0, .84, -.34, -.08); M.caixa(.24, .30, .40, 0x3a3e43, 0, .50, .06); M.tubo(V(0, .33, .68), V(0, 1.02, .42), .035, 0x90969c); M.tubo(V(-.34, 1.06, .38), V(.34, 1.06, .38), .02, 0x151617);
  M.cil(.09, .09, .1, 0xe8eef2, 0, .90, .58, Math.PI / 2); M.tubo(V(.12, .36, -.05), V(.14, .42, -.72), .045, 0xa5abb1); M.caixa(.18, .06, .3, cor, 0, .80, -.66, .2); return M;
}

// painel do motorista (visto por dentro)
export function criaInterior() {
  const G = new THREE.Group(), M = new Montador(), pr = 0x2a2d31, ci = 0x3d4147;
  M.add(new THREE.CylinderGeometry(.24, .30, 1.52, 24, 1), pr, 0, .86, .62, 0, 0, Math.PI / 2, V(1, 1, 1.35)); M.caixa(1.52, .30, .30, ci, 0, .72, .52); M.caixa(1.56, .05, .62, pr, 0, 1.035, .84, .05);
  M.caixa(.30, .52, .60, pr, -.02, .50, .30, .25); M.caixa(.27, .16, .025, 0x07090b, -.02, 1.06, .285, .2); M.caixa(1.5, .05, .02, 0x8d949b, 0, .90, .365); for (const x of [-.20, .16]) { M.caixa(.09, .08, .03, 0x0b0c0e, x, .95, .355); for (let i = 0; i < 4; i++) M.caixa(.085, .006, .035, 0x6d737a, x, .925 + i * .017, .35); }
  for (const x of [-.60, .64]) { M.cil(.055, .055, .03, 0x0b0c0e, x, .93, .355, Math.PI / 2); M.add(new THREE.TorusGeometry(.056, .008, 6, 18), 0x80878d, x, .93, .345); }
  for (const s of [-1, 1]) {
    M.tubo(V(s * .74, 1.0, 1.06), V(s * .61, 1.50, .36), .038, 0x2b2e33, 8); M.tubo(V(s * .61, 1.50, .36), V(s * .60, 1.52, -.9), .045, 0x2b2e33, 8);
    M.caixa(.08, .40, 1.5, ci, s * .80, .78, -.15); M.caixa(.05, .05, 1.5, pr, s * .78, 1.0, -.15); M.caixa(.05, .55, .11, 0x2b2e33, s * .70, 1.25, -.62, 0, 0, s * .22);
    M.caixa(.20, .14, .10, 0x17191c, s * .98, 1.09, .70); M.caixa(.175, .115, .01, 0x9db4c4, s * .98, 1.09, .645, 0, s * .2); 
  }
  M.caixa(1.24, .03, 1.5, 0xb7b6b0, 0, 1.545, -.40); M.caixa(1.22, .06, .05, 0x2b2e33, 0, 1.505, .36);
  for (const x of [.36, -.36]) { M.caixa(.32, .07, .16, 0xb2b1ab, x, 1.485, .27, -.35); }
  M.caixa(.04, .09, .04, pr, 0, 1.50, .32); M.caixa(.27, .085, .03, pr, 0, 1.42, .30, .05);
  M.caixa(.09, .04, .5, 0x101113, -.02, .60, -.10); M.tubo(V(-.02, .60, .02), V(-.02, .78, .06), .015, 0xa5abb1); M.add(new THREE.SphereGeometry(.032, 12, 10), 0x0a0b0c, -.02, .79, .06);
  const casco = M.malha(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }), false); G.add(casco);
  // capô
  const capo = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.0, 14, 10), new THREE.MeshStandardMaterial({ color: 0xb01219, metalness: .4, roughness: .24 })); { const a = capo.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) / .78, y = (a.getY(i) + .5); a.setXYZ(i, x * (.78 - .07 * y * y), .965 - .035 * x * x * x * x - .02 * Math.exp(-Math.pow((Math.abs(x) - .55) / .12, 2)) * -1 - y * y * .13, 1.08 + y * .86 - .10 * x * x); } capo.geometry.computeVertexNormals(); capo.material.side = THREE.DoubleSide; } G.add(capo);
  // volante
  const vol = new THREE.Group(), mv = new Montador(); mv.add(new THREE.TorusGeometry(.185, .019, 12, 40), 0x0f1012); mv.cil(.062, .07, .04, 0x1b1d20, 0, 0, 0, Math.PI / 2, 0, 0, 20); for (const a of [0, Math.PI, -Math.PI / 2]) mv.caixa(.13, .032, .018, 0x202327, Math.cos(a) * .115, Math.sin(a) * .115, .004, 0, 0, a);
  const mvv = mv.malha(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), false); vol.add(mvv); vol.position.set(.36, .925, .15); vol.rotation.x = .38; G.add(vol);
  // quadro de instrumentos e central
  const cp = document.createElement("canvas"); cp.width = 512; cp.height = 200; const tp = new THREE.CanvasTexture(cp); tp.colorSpace = THREE.SRGBColorSpace;
  const pn = new THREE.Mesh(new THREE.PlaneGeometry(.33, .13), new THREE.MeshBasicMaterial({ map: tp, toneMapped: false })); pn.position.set(.36, 1.06, .30); pn.rotation.set(.22, Math.PI, 0); G.add(pn);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(.38, .02, .07), casco.material.clone()); cap.material.vertexColors = false; cap.material.color.set(0x1c1e21); cap.position.set(.36, 1.135, .345); G.add(cap);
  const cc = document.createElement("canvas"); cc.width = 320; cc.height = 180; const tc = new THREE.CanvasTexture(cc); tc.colorSpace = THREE.SRGBColorSpace;
  const cen = new THREE.Mesh(new THREE.PlaneGeometry(.23, .13), new THREE.MeshBasicMaterial({ map: tc, toneMapped: false })); cen.position.set(-.02, 1.06, .268); cen.rotation.set(.2, Math.PI, 0); G.add(cen);
  const esp = new THREE.Mesh(new THREE.PlaneGeometry(.25, .07), new THREE.MeshBasicMaterial({ color: 0x9fb4c2 })); esp.position.set(0, 1.42, .282); esp.rotation.set(.05, Math.PI, 0); esp.scale.x = -1; esp.material.side = THREE.DoubleSide; G.add(esp);
  const ab = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .025, side: THREE.DoubleSide, depthWrite: false })); ab.position.set(0, 1.27, .71); ab.rotation.x = -.95; G.add(ab);
  return { G, vol, capo, espelho: esp,
    olho: V(.36, 1.30, -.20),
    tela(v, ligado, msg) {
      const g = cp.getContext("2d"); g.fillStyle = "#05070a"; g.fillRect(0, 0, 512, 200); const k = v * 3.6;
      for (const [cx, val, max, un] of [[120, k, 120, "km/h"], [392, ligado ? 9 + k * .9 : 0, 80, "rpm"]]) {
        g.lineWidth = 7; g.strokeStyle = "#24313d"; g.beginPath(); g.arc(cx, 112, 78, 2.35, 7.07); g.stroke(); g.strokeStyle = ligado ? "#ffc107" : "#333"; g.beginPath(); g.arc(cx, 112, 78, 2.35, 2.35 + 4.72 * clamp(val / max, 0, 1)); g.stroke();
        g.fillStyle = ligado ? "#fff" : "#444"; g.textAlign = "center"; g.font = "700 50px Arial"; g.fillText(un === "rpm" ? (ligado ? (0.8 + k * .05).toFixed(1) : "0") : Math.round(k), cx, 126); g.font = "20px Arial"; g.fillText(un === "rpm" ? "x1000" : un, cx, 156);
      }
      g.font = "700 24px Arial"; g.fillStyle = ligado ? "#43d17c" : "#ff5a4d"; g.fillText(ligado ? "LIGADO" : "DESLIGADO", 256, 60); tp.needsUpdate = true;
      const q = cc.getContext("2d"); q.fillStyle = "#0a2c52"; q.fillRect(0, 0, 320, 180); q.fillStyle = "#ffc107"; q.font = "italic 900 32px Montserrat, Arial"; q.textAlign = "center"; q.fillText("VAIDEBALSA", 160, 52); q.fillStyle = "#fff"; q.font = "600 23px Arial"; (msg || "").split("|").forEach((s, i) => q.fillText(s, 160, 98 + i * 32)); tc.needsUpdate = true;
    } };
}
