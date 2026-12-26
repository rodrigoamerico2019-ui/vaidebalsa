// Embarcações reais do canal, modeladas a partir das imagens de drone de 23/12/2026
import { THREE, V, Montador, matAco, LISO, VIDRO, VIDRO_CLARO, texTela, manchas, granulado, placa, rnd, clamp } from "./base.js";
const AZ = 0x2850b0, AZ2 = 0x2c5fc0, AZC = 0x3f9be0, BR = 0xe4e5e1, FE = 0x6a3a22, LAR = 0xe8431d, AM = 0xf2c21a, ESC = 0x1b2028, VERM = 0x6d1f22;
const ACO = matAco({ ferrugem: 0.42 }), ACO_LIMPO = matAco({ ferrugem: 0.12 });

export function texConves(faixas, larg, comp, ferrugem) {
  return texTela(1024, 2048, (g, w, h) => {
    g.fillStyle = ferrugem ? "#a38b70" : "#b9b2a4"; g.fillRect(0, 0, w, h);
    manchas(g, w, h, 240, ferrugem ? ["134,104,76", "176,154,126", "120,92,70", "190,172,146"] : ["150,144,132", "202,196,184", "140,128,112"], 30, 190, 0.30);
    manchas(g, w, h, 150, ["72,54,42", "90,70,54"], 6, 34, 0.32); manchas(g, w, h, 60, ["226,214,192"], 20, 90, 0.25);
    const px = (x) => (x + larg / 2) / larg * w;
    for (const x of faixas) { g.fillStyle = "rgba(228,184,38,.86)"; const q = 0.52 / larg * w; g.fillRect(px(x) - q / 2, 0, q, h); }
    g.globalCompositeOperation = "source-over"; g.lineWidth = 2; g.strokeStyle = "rgba(70,52,40,.35)"; for (let y = 0; y < h; y += h / 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    // desgaste dos pneus sobre a tinta
    for (let i = 0; i < 900; i++) { const x = rnd(0, w), y = rnd(0, h); g.fillStyle = `rgba(${ferrugem ? "150,122,92" : "176,168,152"},${rnd(.15, .55)})`; g.beginPath(); g.ellipse(x, y, rnd(2, 12), rnd(6, 46), 0, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { const x = rnd(0, w), y = rnd(0, h); g.strokeStyle = "rgba(80,58,44,.45)"; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, 20, 26, 0, 0, 7); g.stroke(); }
    granulado(g, w, h, 26);
  });
}
function contorno(B, L, ch) { const s = new THREE.Shape(), b = B / 2, l = L / 2; s.moveTo(-b + ch, -l); s.lineTo(b - ch, -l); s.lineTo(b, -l + ch * 1.3); s.lineTo(b, l - ch * 1.3); s.lineTo(b - ch, l); s.lineTo(-b + ch, l); s.lineTo(-b, l - ch * 1.3); s.lineTo(-b, -l + ch * 1.3); s.closePath(); return s; }
function casco(M, B, L, ch, y0, y1, cor) { const g = new THREE.ExtrudeGeometry(contorno(B, L, ch), { depth: y1 - y0, bevelEnabled: false }); g.rotateX(Math.PI / 2); M.add(g, cor, 0, y1, 0); }
function bote(M, x, y, z, rx, ry, rz, cor = LAR, e = 1) {   // balsa salva-vidas quadrada com rede
  const t = new THREE.TorusGeometry(.78, .17, 8, 4); t.rotateZ(Math.PI / 4); const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(e); g.updateMatrix();
  M.addM(t, cor, g.matrix); const n = new THREE.PlaneGeometry(1.0, 1.0); M.addM(n, 0x2a2523, g.matrix); const n2 = n.clone().rotateY(Math.PI); M.addM(n2, 0x2a2523, g.matrix);
}
function boia(M, x, y, z, ry) { M.add(new THREE.TorusGeometry(.30, .075, 8, 20), 0xe2481f, x, y, z, 0, ry || 0, 0); }
function cabrestante(M, s, z, dir) {   // canto de amarração: cabeço, cabo, guarda-corpo, haste amarela
  const x = s * 6.95; M.cil(.16, .2, .5, 0x2a2320, x, .25, z - dir * .9); M.caixa(.6, .09, .12, 0x2a2320, x, .44, z - dir * .9);
  for (let i = 0; i < 4; i++) M.add(new THREE.TorusGeometry(.40 - i * .03, .05, 6, 18), 0x8d6a42, x + s * .1, .07 + i * .07, z - dir * 2.1, Math.PI / 2);
  M.guarda(V(s * 7.9, 0, z - dir * 3.4), V(s * 7.75, 0, z - dir * .4), 1.0, AZ2, 1.4, .05); M.guarda(V(s * 5.7, 0, z - dir * 2.6), V(s * 5.9, 0, z - dir * .6), .95, AZ2, 1.2, .06);
  M.tubo(V(s * 7.2, .1, z - dir * .2), V(s * 7.3, 1.25, z - dir * .5), .05, AM);
}

// ---------- FB-29: a balsa do jogador ----------
export function criaFB29() {
  const L = 54, B = 16, G = new THREE.Group(), M = new Montador(), F = new Montador();
  casco(M, B, L, 1.0, -2.6, -.42, AZ); casco(M, B + .24, L + .24, 1.0, -.42, -.10, FE); casco(M, B, L, 1.0, -.10, -.01, 0x5a4334);
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(B - .1, L - 2.4), new THREE.MeshStandardMaterial({ map: texConves([5.25, 2.6, 0, -2.6, -5.2], B - .1, L, true), roughness: .88 })); cv.rotation.x = -Math.PI / 2; cv.position.y = .012; cv.receiveShadow = true; G.add(cv);
  for (const d of [1, -1]) {   // extremidades: rampa, faixa amarela, batente enferrujado
    M.caixa(11.6, .16, 1.5, 0x77482c, 0, .02, d * 26.7, d * .06); M.caixa(11.6, .10, .22, AM, 0, .12, d * 25.85); M.caixa(12.6, .4, .3, FE, 0, -.2, d * 27.2); for (const x of [-4, 0, 4]) M.caixa(.3, .5, .4, 0x432214, x, -.25, d * 27.25);
    cabrestante(M, 1, d * 26.4, d); cabrestante(M, -1, d * 26.4, d);
  }
  // bombordo: amurada baixa com caixas de máquinas e corredor das motos
  M.caixa(.12, 1.15, 40, AZ2, 7.8, .57, 0); M.caixa(.18, .09, 40, FE, 7.8, 1.17, 0); for (let z = -19; z <= 19; z += 3.2) M.caixa(.24, 1.1, .1, AZ, 7.68, .55, z);
  for (const z of [21.4, -21.4]) { M.caixa(1.0, 1.9, 1.5, AZ, 7.3, .95, z); M.cil(.17, .17, 1.5, 0x191512, 7.3, 2.5, z); M.tubo(V(7.3, 3.2, z), V(7.62, 3.55, z + .1), .16, 0x191512, 10); }
  for (const [z, h] of [[15.5, 2.5], [-14.5, 2.5]]) { M.caixa(.8, h, 1.1, 0x6f7480, 7.35, h / 2, z); M.caixa(.84, .7, 1.14, FE, 7.35, h - .3, z); M.caixa(.7, 1.6, 1.2, AZ2, 7.35, .8, z - 1.5); }
  // boreste: passarela elevada
  const py = 2.95, xi = -5.35, xe = -7.95;
  M.caixa(2.6, .10, 45, 0xb9b1a2, (xi + xe) / 2, py, 0); M.caixa(.10, .38, 45, AZ, xi, py - .16, 0); M.caixa(.12, 2.95, 45, AZ, xe, 1.47, 0); M.caixa(.16, .4, 45, AZ, xe, py - .1, 0);
  for (let z = -21; z <= 21; z += 3.5) if (z < 4 || z > 11) M.caixa(.11, 2.9, .11, AZ2, xi, 1.45, z);
  M.caixa(1.9, 2.8, 7, 0x8e9298, -6.9, 1.4, -9); M.caixa(1.9, 2.8, 5, 0x8e9298, -6.9, 1.4, 17); M.caixa(.05, 2.0, 1.0, 0x23262b, -5.92, 1.05, -8);
  M.caixa(2.7, .12, 8, 0x5f3a28, (xi + xe) / 2, py + .06, -18.4);
  for (const [a, b] of [[-14.3, 3.2], [11.2, 22.4]]) { M.guarda(V(xi, py, a), V(xi, py, b), 1.05, AZ2, 1.9); M.guarda(V(xe, py, a), V(xe, py, b), 1.05, AZ2, 1.9); }
  for (const z of [14.2, 16.6, 19.0]) bote(M, -7.2, py + .82, z, 0, Math.PI / 2, .42, LAR, 1.02); for (const z of [-6.2, -9.6]) bote(M, -7.2, py + .82, z, 0, Math.PI / 2, .42, LAR, 1.05);
  M.caixa(1.3, 1.45, 1.7, AZC, -7.0, py + .78, 21.4); M.caixa(1.1, 1.7, 2.0, 0xf1f1ee, -7.0, py + .9, -13); 
  // torre e cabine
  const cz = 7.2, cy = py + .62; 
  M.caixa(2.5, 2.9, 3.4, BR, -6.72, 1.46, cz); M.caixa(2.9, .62, 3.9, BR, -6.75, py + .32, cz);
  M.caixa(.7, .1, .28, AM, -7.2, py + .2, cz - 2.55); M.caixa(.7, .1, .28, AM, -7.2, py + .42, cz - 2.25); M.guarda(V(-6.8, py + .05, cz - 2.7), V(-6.8, py + .5, cz - 2.1), .95, AZ2, 1);
  const cab = criaCabine(); cab.G.position.set(-6.75, cy, cz); G.add(cab.G);
  for (const [z, ry] of [[cz + .2, Math.PI / 2]]) { const p = placa("FB-29", { cor: "#59667a", tam: 150, w: 620, h: 180, lx: 2.6, ly: .75 }); p.position.set(-5.27, 2.85, z); p.rotation.y = ry; G.add(p); const q = placa("FB-29\nSÃO SEBASTIÃO", { cor: "#f2f2f2", tam: 58, w: 512, h: 150, lx: 3.4, ly: 1 }); q.position.set(-8.03, .9, 19); q.rotation.y = -Math.PI / 2; G.add(q); const q2 = q.clone(); q2.position.set(8.02, -.95, -15); q2.rotation.y = Math.PI / 2; G.add(q2); }
  // mastro vermelho, buzina azul, antenas
  const ty = cy + 2.42, mx = -6.7, mz = cz + .3; M.caixa(.75, .5, .75, VERM, mx, ty + .25, mz); M.tubo(V(mx, ty, mz), V(mx, ty + 5.6, mz), .10, VERM, 8); for (const [h, d] of [[1.5, .8], [2.6, .8], [3.7, .6]]) { M.caixa(d, .07, .28, VERM, mx + d / 2, ty + h, mz); M.cil(.10, .10, .24, 0x17191d, mx + d * .85, ty + h + .16, mz); } M.cil(.11, .11, .28, 0x5c1214, mx, ty + 5.7, mz); M.caixa(1.3, .12, .16, 0xf4f4f2, mx, ty + 4.4, mz + .12);
  M.cil(.36, .36, .34, AZC, mx + .55, ty + .72, mz - .95, 0, 0, Math.PI / 2, 18); M.caixa(.34, .5, .34, AZC, mx + .55, ty + .28, mz - .95); M.cil(.30, .30, .3, AZC, mx + .5, ty + .66, mz + 1.05, 0, 0, Math.PI / 2, 18);
  M.tubo(V(-7.9, ty, cz - 1.2), V(-7.9, ty + 3.3, cz - 1.2), .025, 0x24272b); M.tubo(V(-5.7, ty, cz + 1.1), V(-5.7, ty + 2.6, cz + 1.1), .025, 0x24272b);
  for (const h of [-.6, .1]) M.add(new THREE.TorusGeometry(.42, .025, 6, 14, Math.PI), AZ2, -8.0, ty - .2, cz + h, 0, Math.PI / 2, 0);
  M.tubo(V(mx, ty + 5, mz), V(-7.9, ty, cz + 1.6), .012, 0x333333); M.tubo(V(mx, ty + 5, mz), V(-5.6, ty, cz - 1.5), .012, 0x333333);
  boia(F, -6.2, cy + .35, cz - 2.02); F.caixa(.35, .5, .25, 0xc2181b, -5.55, .9, 2.6);
  for (let z = -17; z < 20; z += 5.2) { F.tubo(V(-5.3, 1.1, z), V(-5.3, .85, z + 2.6), .02, AM); F.tubo(V(-5.3, .85, z + 2.6), V(-5.3, 1.1, z + 5.2), .02, AM); }
  G.add(M.malha(ACO)); G.add(F.malha(LISO));
  return { G, L, B, cab, faixas: [3.95, 1.3, -1.3, -3.95], frente: 23.2, olho: V(-6.75 + .22, cy + 1.62, cz - .25), fumaca: [V(7.62, 3.7, 21.5), V(7.62, 3.7, -21.3)] };
}

// ---------- cabine 3D (volume, vidros e casaria conforme o drone; painel interno simplificado) ----------
export function criaCabine() {
  const G = new THREE.Group(), M = new Montador(), I = new Montador(), w = 1.42, d = 1.75, h = 2.3, b = .98, o = .22;   // vidros inclinados para fora
  M.caixa(2.9, .06, 3.6, 0x6e6a63, 0, .02, 0);
  for (const s of [-1, 1]) { M.caixa(.07, b, d * 2, BR, s * w, b / 2, 0); M.caixa(w * 2, b, .07, BR, 0, b / 2, s * d); }
  const cant = (sx, sz) => [V(sx * w, b, sz * d), V(sx * (w + o * .4), h, sz * (d + o))];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [p, q] = cant(sx, sz); M.tubo(p, q, .06, 0x2a4f9f, 4); }
  for (const sz of [-1, 1]) { M.tubo(V(0, b, sz * d), V(0, h, sz * (d + o)), .032, 0x23272e, 4); M.tubo(V(-w, b, sz * d), V(w, b, sz * d), .045, 0x23272e, 4); M.tubo(V(-w, h, sz * (d + o)), V(w, h, sz * (d + o)), .05, 0x23272e, 4); }
  for (const sx of [-1, 1]) { for (const z of [-.55, .6]) M.tubo(V(sx * w, b, z), V(sx * (w + o * .4), h, z), .035, 0x23272e, 4); M.tubo(V(sx * w, b, -d), V(sx * w, b, d), .045, 0x23272e, 4); }
  M.caixa(3.5, .14, 4.5, 0x2a4f9f, 0, h + .07, 0); M.caixa(3.4, .05, 4.4, 0xe9e4d8, 0, h + .16, 0); M.caixa(3.1, .03, 3.9, 0xcfd2d2, 0, h - .01, 0);
  const vg = (pts) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([pts[0], pts[1], pts[2], pts[0], pts[2], pts[3]].flatMap((p) => [p.x, p.y, p.z]), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, VIDRO_CLARO); m.renderOrder = 3; G.add(m); };
  for (const sz of [-1, 1]) vg([V(-w, b, sz * d), V(w, b, sz * d), V(w + .09, h, sz * (d + o)), V(-w - .09, h, sz * (d + o))]);
  for (const sx of [-1, 1]) vg([V(sx * w, b, -d), V(sx * w, b, d), V(sx * (w + .09), h, d + o), V(sx * (w + .09), h, -d - o)]);
  G.add(M.malha(matAco({ ferrugem: .16 })));
  // painel de comando
  const cz = 0xa9afb3, pr = 0x1a1d21; I.caixa(2.5, .78, .62, cz, 0, .43, 1.36); I.caixa(2.56, .05, .74, 0x5a4636, 0, .845, 1.30); I.caixa(2.2, .30, .36, 0x33383e, 0, .98, 1.50, .35);
  I.caixa(.52, .36, .10, pr, -.52, 1.14, 1.42, .22); I.caixa(.42, .34, .10, pr, .30, 1.13, 1.42, .22);
  for (let i = 0; i < 5; i++) { I.cil(.05, .05, .025, 0xe9ebec, .72 + (i % 3) * .14, 1.02 + Math.floor(i / 3) * .13, 1.33 + .04 * Math.floor(i / 3), Math.PI / 2 + .35, 0, 0, 16); I.cil(.055, .055, .02, 0x0c0d0e, .72 + (i % 3) * .14, 1.02 + Math.floor(i / 3) * .13, 1.342 + .04 * Math.floor(i / 3), Math.PI / 2 + .35, 0, 0, 16); }
  for (let i = 0; i < 8; i++) I.caixa(.03, .025, .03, [0x37c26b, 0xe8431d, 0xf2c21a, 0xe9ebec][i % 4], -1.0 + (i % 4) * .07, .885, 1.12 + Math.floor(i / 4) * .08);
  I.caixa(.26, .13, .20, pr, 1.12, 2.20, 1.3); I.caixa(.22, .07, .01, 0x2d6f8a, 1.12, 2.20, 1.195); I.tubo(V(1.2, 2.14, 1.2), V(1.22, 1.95, 1.2), .006, pr); I.caixa(.05, .11, .04, pr, 1.22, 1.90, 1.2); for (let i = 0; i < 5; i++) I.caixa(.007, .045, .008, 0xc5161b, .72 + (i % 3) * .14, 1.035 + Math.floor(i / 3) * .13, 1.312 + .04 * Math.floor(i / 3), .35, 0, i * .5 - 1);
  I.cil(.10, .12, .10, pr, 0, .93, 1.14); I.add(new THREE.SphereGeometry(.10, 16, 10, 0, 6.3, 0, 1.6), 0x0f1a22, 0, .97, 1.14);
  I.cil(.03, .04, .5, 0x3a3e43, -.02, .40, -.35); I.caixa(.5, .10, .5, 0x202327, -.02, .68, -.5); I.caixa(.5, .62, .09, 0x202327, -.02, 1.02, -.74, -.1);
  const mi = I.malha(LISO, false); G.add(mi);
  // timão e manetes
  const timao = new THREE.Group(), t = new Montador(); t.add(new THREE.TorusGeometry(.24, .02, 10, 36), 0x23262a); t.cil(.05, .05, .06, 0xb8bec4, 0, 0, 0, Math.PI / 2, 0, 0, 16); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; t.tubo(V(0, 0, 0), V(Math.cos(a) * .24, Math.sin(a) * .24, 0), .010, 0xb8bec4); } t.add(new THREE.SphereGeometry(.03, 10, 8), 0xe8431d, 0, .24, -.02);
  timao.add(t.malha(LISO, false)); timao.position.set(-.22, 1.03, 1.02); timao.rotation.x = .55; G.add(timao);
  const man = []; for (const x of [.42, .54]) { const g = new THREE.Group(), q = new Montador(); q.tubo(V(0, 0, 0), V(0, .24, 0), .013, 0xc3c8cd); q.caixa(.075, .055, .055, 0xc5161b, 0, .25, 0); g.add(q.malha(LISO, false)); g.position.set(x, .87, 1.10); G.add(g); man.push(g); }
  const bm = new Montador(); bm.caixa(.30, .07, .26, 0x2a2e33, .48, .885, 1.10); G.add(bm.malha(LISO, false));
  const telas = []; for (const [x, w0, h0] of [[-.52, .46, .30], [.30, .36, .28]]) { const c = document.createElement("canvas"); c.width = 384; c.height = 256; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w0, h0), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false })); m.position.set(x, 1.13 + .012, 1.362); m.rotation.set(.22, Math.PI, 0); G.add(m); telas.push({ c, tx }); }
  return { G, timao, man, telas };
}

// ---------- FB-25 (5 faixas, cabine de teto azul-claro) ----------
export function criaFB25() {
  const L = 74, B = 20, G = new THREE.Group(), M = new Montador();
  casco(M, B, L, 1.6, -2.6, -.42, AZ); casco(M, B + .24, L + .24, 1.6, -.42, -.05, FE);
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(B - .3, L - 3), new THREE.MeshStandardMaterial({ map: texConves([6.6, 4, 1.35, -1.35, -4, -6.6], B, L, false), roughness: .9 })); cv.rotation.x = -Math.PI / 2; cv.position.y = .01; cv.receiveShadow = true; G.add(cv);
  for (const s of [-1, 1]) { M.caixa(2.0, 2.3, 58, AZ, s * 8.7, 1.15, 0); M.caixa(2.1, .16, 58, 0xefeee9, s * 8.7, 2.36, 0); for (let z = -25; z <= 25; z += 4.2) if (Math.abs(z - 4) > 4 || s < 0) bote(M, s * 8.7, 2.55, z, Math.PI / 2, 0, 0, Math.round(z) % 3 ? LAR : 0xf0dfb6, 1.0); for (const z of [28, -28]) M.caixa(1.5, 2.2, 1.7, 0xf1f1ee, s * 8.7, 3.4, z); for (const d of [1, -1]) { M.guarda(V(s * 9.7, 0, d * 29.5), V(s * 9.4, 0, d * 35), 1.1, AZ2, 1.6, .05); M.caixa(1.0, 1.9, 1.3, AZ, s * 9, .95, d * 30.6); } }
  for (const d of [1, -1]) { M.caixa(13, .16, 1.8, 0x77482c, 0, .02, d * 36.2); for (let x = -6; x < 6.1; x += .8) M.caixa(.4, .02, .5, AM, x, .11, d * 35.2, 0, .6); }
  M.caixa(3.4, 2.6, 4, BR, 8.6, 3.4, 4); M.caixa(4.2, .2, 5.0, AZC, 8.5, 7.1, 4); for (const x of [6.9, 10.1]) for (const z of [2.2, 5.8]) M.caixa(.14, 2.3, .14, AZ2, x, 5.9, z); M.caixa(3.2, .8, 3.6, BR, 8.5, 5.1, 4); M.caixa(.4, .5, .4, 0xf4f4f2, 8, 7.5, 3.4); M.tubo(V(8.7, 7, -26), V(8.7, 11.5, -26), .09, VERM); for (const z of [-27, -25]) M.tubo(V(8.7, 10, -26), V(8.7, 3, z * 1.02), .04, VERM);
  const vd = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.2, 3.5), VIDRO); vd.position.set(8.5, 6.2, 4); G.add(vd);
  for (const [x, ry] of [[10.07, Math.PI / 2], [-10.07, -Math.PI / 2]]) { const p = placa("FB-25\nS. SEBASTIÃO", { cor: "#dfe6f2", tam: 62, w: 512, h: 150, lx: 4.4, ly: 1.3 }); p.position.set(x, -.95, 28); p.rotation.y = ry; G.add(p); }
  G.add(M.malha(ACO)); return { G, L, B, faixas: [5.3, 2.65, 0, -2.65, -5.3], frente: 31 };
}

// ---------- chata empurrada pelo rebocador vermelho ----------
export function criaChata() {
  const L = 46, B = 14, G = new THREE.Group(), M = new Montador();
  casco(M, B, L, .4, -2.6, -.05, 0x20242e);
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(B - .3, L - 3), new THREE.MeshStandardMaterial({ map: texConves([4, 1.35, -1.35, -4], B, L, false), roughness: .9 })); cv.rotation.x = -Math.PI / 2; cv.position.y = .01; cv.receiveShadow = true; G.add(cv);
  M.caixa(1.5, 1.6, 40, 0x24305c, -6.1, .8, 0); for (let z = -17; z < 19; z += 5.4) bote(M, -6.1, 1.76, z, Math.PI / 2, 0, 0, LAR, 1); M.caixa(.12, 1.1, 40, 0x20242e, 6.8, .55, 0);
  for (const d of [1, -1]) for (let x = -4.6; x < 4.8; x += .62) M.caixa(.32, .03, 1.4, x * 10 % 2 ? AM : 0x1a1a1a, x, .05, d * 22.2, 0, .5);
  const T = new Montador(), s = new THREE.Shape(); s.moveTo(-3.2, -9); s.lineTo(3.2, -9); s.lineTo(3.3, 5); s.quadraticCurveTo(3, 8.6, 0, 9.6); s.quadraticCurveTo(-3, 8.6, -3.3, 5); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false }); g.rotateX(Math.PI / 2); T.add(g, 0x20283a, 0, .5, 0); const g2 = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }); g2.rotateX(Math.PI / 2); T.add(g2, 0x96484a, 0, .57, 0);
  T.caixa(4.0, 2.4, 6.4, BR, 0, 1.75, 2.0); T.caixa(3.4, 2.1, 3.0, BR, 0, 4.0, 3.0); T.caixa(4.0, .18, 3.8, 0xa04a4c, 0, 5.15, 2.9); for (const x of [-1.5, 1.5]) T.cil(.42, .42, 2.8, 0xeceae4, x, 3.6, -1.4); T.tubo(V(0, 5, 2.6), V(0, 8.6, 2.6), .08, 0xe9e9e6); T.caixa(1.4, .2, .2, 0xf4f4f2, 0, 7.4, 2.6); T.cil(.3, .4, .8, AM, .3, .9, -4.6);
  for (let i = 0; i < 9; i++) T.add(new THREE.TorusGeometry(.42, .17, 6, 12), 0x101010, 3.35, .1, -8 + i * 1.7, 0, Math.PI / 2, 0);
  const R = new THREE.Group(); R.add(T.malha(ACO_LIMPO)); const v = new THREE.Mesh(new THREE.BoxGeometry(3.46, .8, 3.06), VIDRO); v.position.set(0, 4.3, 3); R.add(v); R.position.set(10.6, .1, -12); G.add(R); G.add(M.malha(ACO_LIMPO));
  return { G, L, B, faixas: [4, 1.35, -1.35, -3.7], frente: 19 };
}

// ---------- catamarã de passageiros, lancha, veleiro e petroleiro ----------
export function criaCatamara() {
  const G = new THREE.Group(), M = new Montador(); for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-1, -14); sh.lineTo(1, -14); sh.lineTo(1, 9); sh.lineTo(0, 15); sh.lineTo(-1, 9); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); g.rotateX(Math.PI / 2); M.add(g, 0xf2f4f6, s * 3, 1.2, 0); }
  M.caixa(8, 2.9, 22, 0xf4f6f8, 0, 2.6, -2); M.caixa(8.1, .5, 22.1, 0x2f86da, 0, 1.4, -2); M.caixa(8.3, .22, 23, 0xb7b9b8, 0, 4.15, -2.4); for (const s of [-1, 1]) M.guarda(V(s * 4, 4.2, -13), V(s * 4, 4.2, 4), 1, AZC, 3); M.caixa(7.4, 2.3, 4, 0x2f86da, 0, 5.2, 5.4); M.caixa(8, .2, 5.2, 0xc9cac8, 0, 6.5, 5.2);
  const pr = new THREE.BoxGeometry(7.6, .3, 9); M.add(pr, 0xf4f6f8, 0, 2.9, 11, .30); M.caixa(7.8, .3, 5, 0x3f9be0, 0, 3.75, 8.6, .32); for (const z of [-9, -6.6, -4.2]) for (const x of [-2.4, 2.4]) bote(M, x, 4.4, z, Math.PI / 2, 0, 0, 0xd7202a, .95); M.tubo(V(0, 6.4, 4), V(0, 9, 4), .08, 0xf2f2f2);
  G.add(M.malha(ACO_LIMPO)); const v = new THREE.Mesh(new THREE.BoxGeometry(8.06, 1.1, 20), VIDRO); v.position.set(0, 3.05, -2); const v2 = new THREE.Mesh(new THREE.BoxGeometry(7.46, .9, 4.06), VIDRO); v2.position.set(0, 5.6, 5.42); G.add(v, v2); return { G, L: 30, B: 8.4 };
}
export function criaLancha(cor = 0xf5f6f7) {
  const G = new THREE.Group(), g = new THREE.BoxGeometry(2.6, 1.3, 8.4, 6, 4, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const t = clamp((z + 1) / 5.2, 0, 1); x *= (1 - t * t * .97) * (y < 0 ? .72 + y * -.0 : 1); if (y < 0) y *= 1 - t * .75; y += t * t * .42; p.setXYZ(i, x, y, z); } g.computeVertexNormals();
  const M = new Montador(); M.add(g, cor, 0, .55, 0); M.caixa(1.7, .12, 3.2, 0xb99468, 0, 1.12, -1.9); M.caixa(1.7, .5, .7, 0xe9e4da, 0, 1.4, -3.4); M.caixa(1.5, .55, .6, 0xe9e4da, 0, 1.4, -.6); M.caixa(2.0, .08, 2.3, 0xf5f6f7, 0, 2.95, -1.0); for (const s of [-1, 1]) { M.tubo(V(s * .9, 1.2, .1), V(s * .8, 2.95, -.4), .035, 0xc9ced3); M.tubo(V(s * .9, 1.2, -2.1), V(s * .8, 2.95, -1.9), .035, 0xc9ced3); } M.caixa(.6, 1.0, .7, 0x17191c, 0, .95, -4.4); G.add(M.malha(LISO));
  const v = new THREE.Mesh(new THREE.BoxGeometry(1.9, .55, .08), VIDRO); v.position.set(0, 1.65, .62); v.rotation.x = -.7; G.add(v); return { G, L: 8.6, B: 2.6 };
}
export function criaVeleiro() {
  const l = criaLancha(), G = new THREE.Group(), M = new Montador(); M.tubo(V(0, 1, .6), V(0, 12.5, .6), .06, 0xdadfe3); M.tubo(V(0, 2, .6), V(0, 1.9, -3.7), .05, 0xdadfe3); G.add(M.malha(LISO)); const h = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.0, 9.6), new THREE.MeshStandardMaterial({ color: 0xf4f4f1 })); const p = h.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) p.setX(i, p.getX(i) * .08); h.geometry.computeVertexNormals(); h.position.y = .55; G.add(h);
  const m = new THREE.MeshStandardMaterial({ color: 0xf7f6f0, side: THREE.DoubleSide, roughness: .9 }); for (const q of [[0, 2.2, .5, 0, 12.2, .5, .7, 2.1, -3.6], [0, 1.4, 4.6, 0, 11, .7, -.7, 1.6, .3]]) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); const v = new THREE.Mesh(g, m); v.castShadow = true; G.add(v); } return { G, L: 10, B: 2.6 };
}
export function criaPetroleiro(cor = 0xb3202a) {
  const G = new THREE.Group(), M = new Montador(), s = new THREE.Shape(); s.moveTo(-19, -115); s.lineTo(19, -115); s.lineTo(19, 88); s.quadraticCurveTo(16, 112, 0, 122); s.quadraticCurveTo(-16, 112, -19, 88); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 15, bevelEnabled: false }); g.rotateX(Math.PI / 2); M.add(g, cor, 0, 12.5, 0);
  M.caixa(37, .5, 200, 0x8d3a34, 0, 12.7, -8); M.caixa(1.4, 1.2, 170, 0xc9a08a, 0, 14, 6); M.caixa(16, 1.2, 1.4, 0xc9a08a, 0, 15, 10); for (const x of [-8, 8]) { M.cil(.5, .6, 12, 0xe8e6e0, x, 19, 10); M.tubo(V(x, 24, 10), V(x, 20, 26), .35, 0xe8e6e0); }
  M.caixa(30, 14, 15, 0xf1f1ee, 0, 20, -88); M.caixa(24, 5, 11, 0xf1f1ee, 0, 29, -86); M.caixa(36, 2.6, 8, 0xf1f1ee, 0, 32.5, -84); M.caixa(9, 12, 9, 0x20386e, 0, 28, -104); M.tubo(V(0, 33, -84), V(0, 44, -84), .5, 0xe8e6e0); for (let y = 15; y < 27; y += 3) M.caixa(28, .9, .2, 0x20262c, 0, y, -80.4); M.caixa(34, 1.3, .2, 0x20262c, 0, 32.7, -79.9);
  G.add(M.malha(ACO_LIMPO, false)); return { G, L: 240, B: 38 };
}

// ---------- pessoas e cones ----------
export function pessoa(op = {}) {
  const M = new Montador(), pe = op.pele ?? 0xb98563, ca = op.camisa ?? 0xf2f2f0, sh = op.calca ?? 0x20242c, G = new THREE.Group(), cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);
  for (const s of [-1, 1]) { M.add(cap(.075, .32), op.bermuda ? pe : sh, s * .095, .30, 0); M.add(cap(.088, .30), sh, s * .092, .68, 0); M.caixa(.10, .08, .25, 0x1b1c1e, s * .095, .04, .03); }
  M.add(cap(.165, .34), ca, 0, 1.17, 0, 0, 0, 0, V(1.12, 1, .74)); M.cil(.05, .06, .1, pe, 0, 1.50, 0); M.add(new THREE.SphereGeometry(.108, 14, 12), pe, 0, 1.63, .005, 0, 0, 0, V(.92, 1.14, 1));
  if (op.capacete) { M.add(new THREE.SphereGeometry(.128, 14, 8, 0, 6.3, 0, 1.55), op.capacete, 0, 1.655, 0); M.cil(.155, .155, .015, op.capacete, 0, 1.665, .02, 0, 0, 0, 16); } else M.add(new THREE.SphereGeometry(.116, 14, 10, 0, 6.3, 0, 1.7), op.cabelo ?? 0x2a1c14, 0, 1.655, -.018);
  if (op.colete) { M.caixa(.39, .05, .27, 0xf2f0a0, 0, 1.12, 0); M.caixa(.05, .4, .272, 0xf2f0a0, .1, 1.2, 0); M.caixa(.05, .4, .272, 0xf2f0a0, -.1, 1.2, 0); }
  G.add(M.malha(LISO));
  const bra = []; for (const s of [-1, 1]) { const b = new THREE.Group(), q = new Montador(); q.add(cap(.052, .22), ca, 0, -.14, 0); q.add(cap(.043, .24), pe, 0, -.41, .02, -.1); q.add(new THREE.SphereGeometry(.05, 8, 8), op.luva ?? pe, 0, -.58, .04); b.add(q.malha(LISO)); b.position.set(s * .225, 1.38, 0); b.rotation.z = s * .12; G.add(b); bra.push(b); }
  return { G, bra };
}
export function coneGeo(M, x, y, z) { M.caixa(.38, .04, .38, 0xd84a16, x, y + .02, z); M.cil(.035, .15, .68, 0xf0561a, x, y + .38, z, 0, 0, 0, 14); M.cil(.082, .107, .13, 0xf4f4f2, x, y + .42, z, 0, 0, 0, 14); M.cil(.052, .070, .09, 0xf4f4f2, x, y + .57, z, 0, 0, 0, 14); }
