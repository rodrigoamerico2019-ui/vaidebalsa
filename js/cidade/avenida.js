// Av. Princesa Isabel como nas fotos de rua: duas faixas de rodagem + a de estacionamento, meio-fio pintado, canteiro arborizado, base branca nos postes e muro de tijolo com bananeiras
import { THREE, V, texTela, rnd } from "../jogo3d/base.js";
import { pbr } from "./pbr.js";

export function criaAvenida(cena, W, leve) {
  const G = new THREE.Group(); cena.add(G); const nR = W.rel("reboco", 2.2), alt = W.alt, kb = [], kc = [];
  // percorre a rua de passo em passo; d > 0 fica à direita de quem segue
  const anda = (r, passo, f) => { let s = passo / 2; for (let i = 0; i + 1 < r.p.length; i++) { const a = r.p[i], b = r.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || .01, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (; s < L; s += passo) f((d) => [a[0] + ux * s - uz * d, a[1] + uz * s + ux * d], Math.atan2(ux, uz)); s -= L; } };
  const avs = W.ruas.filter((r) => r.e), outra = (r) => (q) => q.carro && q !== r && !(q.n === r.n && q.e);
  for (const r of avs) {
    const sg = Math.sign(r.e), feito = r.bb[0] < 0; let n = 0;
    if (!feito) anda(r, 1, (P, h) => { const [x, z] = P(-sg * (r.w / 2 + .12)); n++; if (!W.naPista(x, z, .1, outra(r)) && W.mar(x, z) > 2) kb.push({ x, z, h, c: !r.o ? 0xb4b0a6 : n % 2 ? 0xe9e7df : 0x232427 }); });
    anda(r, 3, (P, h) => { const [x, z] = P(sg * (r.w / 2 + .12)); if (W.naPista(x, z, .1, outra(r)) || W.mar(x, z) < 2) return; kc.push({ x, z, h, c: W.naPista(x, z, 7, outra(r)) ? 0xd9a21c : 0xaaa69c }); });
  }
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cor = new THREE.Color(), um = V(1, 1, 1), mat = pbr(new THREE.MeshStandardMaterial({ roughness: .9 }), { n: nR, esc: .8, forca: .4, rug: .3, suj: .7 });
  const inst = (l, g, y, m = mat) => { const cel = new Map(); for (const p of l) { const k = Math.floor(p.x / 260) + "," + Math.floor(p.z / 260); (cel.get(k) || cel.set(k, []).get(k)).push(p); } for (const c of cel.values()) { const o = new THREE.InstancedMesh(g, m, c.length); c.forEach((p, i) => { o.setMatrixAt(i, mt.compose(V(p.x, alt(p.x, p.z) + y, p.z), q.setFromEuler(e.set(0, p.h, 0)), um)); if (p.c !== undefined) o.setColorAt(i, cor.set(p.c)); }); o.receiveShadow = true; o.computeBoundingSphere(); G.add(o); } };
  inst(kb, new THREE.BoxGeometry(.2, .3, 1.01), .03); inst(kc, new THREE.BoxGeometry(.18, .28, 3.02), .02);
  inst(W.postes.filter((p) => p.av).map((p) => ({ x: p.x, z: p.z, h: 0, c: 0xe8e6de })), new THREE.CylinderGeometry(.185, .2, 1.9, 10), .95);
  // muro de tijolo pintado de vermelho desbotado, do lado direito de quem vai para o Perequê
  { const t = texTela(1024, 512, (g) => { g.fillStyle = "#a9605a"; g.fillRect(0, 0, 1024, 512); for (let y = 0, k = 0; y < 512; y += 21, k++) for (let x = k % 2 ? -26 : 0; x < 1024; x += 52) { g.fillStyle = `hsl(${rnd(2, 9)},${rnd(36, 50)}%,${rnd(46, 60)}%)`; g.fillRect(x + 1.5, y + 1.5, 49, 18); } for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${rnd(0, 1) < .55 ? "225,190,178" : "38,24,20"},${rnd(.02, .10)})`; g.beginPath(); g.ellipse(rnd(0, 1024), rnd(0, 512), rnd(8, 70), rnd(6, 34), 0, 0, 7); g.fill(); } const s = g.createLinearGradient(0, 350, 0, 512); s.addColorStop(0, "rgba(30,28,20,0)"); s.addColorStop(1, "rgba(30,28,20,.55)"); g.fillStyle = s; g.fillRect(0, 350, 1024, 162); for (let i = 0; i < 60; i++) { const x = rnd(0, 1024); g.fillStyle = `rgba(25,20,18,${rnd(.05, .2)})`; g.fillRect(x, 0, rnd(2, 9), rnd(40, 260)); } });
    t.wrapS = THREE.RepeatWrapping; const mm = pbr(new THREE.MeshStandardMaterial({ map: t, roughness: .93 }), { n: nR, esc: .5, forca: .7, rug: .3, suj: .8 }), l = []; const r = avs.find((a) => a.p[0][0] > 130 && a.p[0][0] < 142 && a.p.at(-1)[0] > 600); if (r) anda(r, 3, (P, h) => { const [x, z] = P(r.w / 2 + 3.1); if (x < 368 || x > 462 || W.colide(x, z, 1) || W.naPista(x, z, 1, outra(r))) return; l.push({ x, z, h }); const c = Math.sin(h) * 1.52, d = Math.cos(h) * 1.52, a = Math.cos(h) * .12, b = -Math.sin(h) * .12; W.obst([[x - c - a, z - d - b], [x + c - a, z + d - b], [x + c + a, z + d + b], [x - c + a, z - d + b]], alt(x, z) + 2.3); });
    const g = new THREE.BoxGeometry(.22, 2.4, 3.04), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * .55); inst(l, g, 1.1, mm); inst(l.map((p) => ({ ...p, c: 0x7a4a42 })), new THREE.BoxGeometry(.32, .08, 3.04), 2.33); }
  // vagas da terceira faixa ocupadas (devolve posições para o jogo estacionar os carros)
  const vagas = []; for (const r of avs) { const sg = Math.sign(r.e), f = (q) => outra(r)(q) && q.k !== "service"; anda(r, 6.4, (P, h) => { const [x, z] = P(sg * (r.w / 2 - 1.2)); if (r.bb[0] < 0 && (z < 193 || (z > 196 && z < 216) || z > 372)) return; if (W.naPista(x, z, 8, f) || W.colide(x, z, 1.3) || W.mar(x, z) < 3) return; if (z > 0 && ((x > 146 && x < 160) || (x > 186 && x < 243 && z > 405) || (x > 620 && x < 656 && z > 265))) return; vagas.push([x, z, h]); }); }
  G.traverse((o) => { if (o.isMesh) o.updateMatrix(); }); return { G, vagas };
}
