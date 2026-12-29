// Malha de ruas: rotas do GPS, carros da cidade e pedestres nas calçadas
import { clamp } from "../jogo3d/base.js";

export function criaMalha(W) {
  const viz = new Map(), liga = (a, b, r) => { const l = viz.get(a); l ? l.push({ b, r }) : viz.set(a, [{ b, r }]); if (!viz.has(b)) viz.set(b, []); }, nos = W.nos, D = (a, b) => Math.hypot(nos[a][0] - nos[b][0], nos[a][1] - nos[b][1]);
  for (const r of W.ruas) if (r.carro) for (let i = 0; i + 1 < r.ids.length; i++) { liga(r.ids[i], r.ids[i + 1], r); if (!r.o) liga(r.ids[i + 1], r.ids[i], r); }
  function custos(alvos, inverso) {   // Dijkstra
    const d = new Map(), ant = new Map(), H = [], poe = (k, n) => { let i = H.push([k, n]) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, tira = () => { const t = H[0], u = H.pop(); if (H.length) { H[0] = u; let i = 0; for (;;) { let a = 2 * i + 1; if (a >= H.length) break; if (a + 1 < H.length && H[a + 1][0] < H[a][0]) a++; if (H[a][0] >= H[i][0]) break; [H[a], H[i]] = [H[i], H[a]]; i = a; } } return t; };
    const V = inverso || viz; for (const [n, c] of alvos) { d.set(n, c); poe(c, n); }
    while (H.length) { const [k, n] = tira(); if (k > d.get(n)) continue; for (const e of V.get(n) || []) { const f = k + D(n, e.b) * (e.r.k === "secondary" ? .8 : e.r.k === "service" ? 1.7 : e.r.c === 2 ? 1.5 : 1); if (f < (d.get(e.b) ?? 1e9)) { d.set(e.b, f); ant.set(e.b, n); poe(f, e.b); } } } return { d, ant };
  }
  const inv = new Map(); for (const [a, l] of viz) for (const e of l) { const m = inv.get(e.b); m ? m.push({ b: a, r: e.r }) : inv.set(e.b, [{ b: a, r: e.r }]); }
  // caminho de volta calculado a partir do destino: serve para qualquer posição do carro
  function destino(x, z) { const p = W.pertoRua(x, z, 160); if (!p) return null; const { r, i } = p.s, a = [[r.ids[i], Math.hypot(p.x - nos[r.ids[i]][0], p.z - nos[r.ids[i]][1])]]; if (!r.o) a.push([r.ids[i + 1], Math.hypot(p.x - nos[r.ids[i + 1]][0], p.z - nos[r.ids[i + 1]][1])]); const c = custos(a, inv); return { x: p.x, z: p.z, s: p.s, fx: x, fz: z, ...c }; }
  function rota(d, x, z) { const p = W.pertoRua(x, z, 80); if (!d || !p) return null; const { r, i } = p.s, A = r.ids[i], B = r.ids[i + 1]; if (p.s === d.s) return { p: [[p.x, p.z], [d.x, d.z]], m: Math.hypot(p.x - d.x, p.z - d.z) }; const cb = (d.d.get(B) ?? 1e9) + Math.hypot(p.x - nos[B][0], p.z - nos[B][1]), ca = r.o ? 1e9 : (d.d.get(A) ?? 1e9) + Math.hypot(p.x - nos[A][0], p.z - nos[A][1]); let n = cb <= ca ? B : A; if (Math.min(ca, cb) > 1e8) return null; const l = [[p.x, p.z]]; let g = 0; while (n !== undefined && g++ < 3000) { l.push(nos[n]); n = d.ant.get(n); } l.push([d.x, d.z]); let m = 0; for (let k = 1; k < l.length; k++) m += Math.hypot(l[k][0] - l[k - 1][0], l[k][1] - l[k - 1][1]); return { p: l, m }; }
  return { viz, nos, custos, destino, rota };
}

export function criaTransito(W, malha, frota, G, leve) {
  const NC = leve ? 7 : 15, NP = leve ? 12 : 32, carros = [], gente = [], arestas = []; const { viz, nos } = malha;
  for (const [a, l] of viz) for (const e of l) if (e.r.k !== "service" && e.r.c !== 2) arestas.push([a, e.b, e.r]);
  const praia = W.areiaP.length ? W.areiaP[Math.floor(W.areiaP.length / 2)] : [900, -900], dp = (n) => Math.hypot(nos[n][0] - praia[0], nos[n][1] - praia[1]);
  const lado = (a, b, r, o) => { const A = nos[a], B = nos[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [-(B[1] - A[1]) / L * o, (B[0] - A[0]) / L * o]; };
  const faixa = (c) => { const r = c.r; if (!r.e) return r.o ? 0 : r.w / 4 + .1; if (r.o) return r.meio + (c.dir ? 1 : -1) * r.pista / 4; const volta = r.ids.indexOf(c.a) > r.ids.indexOf(c.b); return (volta ? -r.meio : r.meio) + r.pista / 4; };
  const nova = (x, z, d0, d1, c) => { for (let t = 0; t < 60; t++) { const e = arestas[Math.floor(Math.random() * arestas.length)], n = nos[e[0]], m = nos[e[1]], u = Math.random(), px = n[0] + (m[0] - n[0]) * u, pz = n[1] + (m[1] - n[1]) * u, d = Math.hypot(px - x, pz - z); if (d > d0 && d < d1 && W.mar(px, pz) > 3) { c.a = e[0]; c.b = e[1]; c.r = e[2]; const o = lado(c.a, c.b, c.r, c.of()); c.x = px + o[0]; c.z = pz + o[1]; c.h = Math.atan2(m[0] - n[0], m[1] - n[1]); return true; } } return false; };
  const prox = (c, casa) => { const l = (viz.get(c.b) || []).filter((e) => e.b !== c.a && (casa || e.r.k !== "service")); if (!l.length) { const u = (viz.get(c.b) || []).find((e) => e.b === c.a); if (!u) return false; const a = c.a; c.a = c.b; c.b = a; return true; } let e; if (casa && Math.random() < .7) e = l.reduce((p, q) => dp(q.b) < dp(p.b) ? q : p); else { const pr = l.filter((q) => q.r.n && q.r.n === c.r.n); e = pr.length && Math.random() < .6 ? pr[0] : l[Math.floor(Math.random() * l.length)]; } c.a = c.b; c.b = e.b; c.r = e.r; return true; };
  const segue = (c, dt, adiante, giro) => { // persegue um ponto à frente na sua faixa
    let A = nos[c.a], B = nos[c.b], o = lado(c.a, c.b, c.r, c.of()), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || .1, ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, s = (c.x - A[0] - o[0]) * ux + (c.z - A[1] - o[1]) * uz; if (s > L - adiante * .55) { if (!prox(c, c.ped)) return 9; A = nos[c.a]; B = nos[c.b]; o = lado(c.a, c.b, c.r, c.of()); L = Math.hypot(B[0] - A[0], B[1] - A[1]) || .1; ux = (B[0] - A[0]) / L; uz = (B[1] - A[1]) / L; s = Math.max(0, (c.x - A[0] - o[0]) * ux + (c.z - A[1] - o[1]) * uz); }
    const t = Math.min(L, s + adiante), tx = A[0] + o[0] + ux * t, tz = A[1] + o[1] + uz * t; let e = Math.atan2(tx - c.x, tz - c.z) - c.h; e = Math.atan2(Math.sin(e), Math.cos(e)); c.h += clamp(e, -giro * dt, giro * dt); return Math.abs(e); };
  for (let i = 0; i < NC; i++) { const c = frota.sorteia(null, true); c.dv = 0; c.dir = i % 3 !== 0; c.of = () => faixa(c) - c.dv; c.on = false; c.vis = false; carros.push(c); }
  for (let i = 0; i < NP; i++) { const s = Math.random() < .5 ? 1 : -1, p = G.novo(G.ids[i % G.ids.length], 0, 0, 0, 0); p.ped = true; p.of = () => s * (p.r.w / 2 + 1.05); p.vis = false; p.vb = (.92 + Math.random() * .28) * G.tipos[p.id].seq.walk[3]; gente.push(p); }
  let ini = true; const T = {
    carros, gente, sustos: 0, extra: [],
    passo(dt, jog, carroJ) {
      const X = jog.x, Z = jog.z; for (const c of carros) {
        const d = c.on ? Math.hypot(c.x - X, c.z - Z) : 1e9; if (d > 270) { c.on = nova(X, Z, ini ? 35 : 110, 235, c); c.vis = c.on; if (c.on && carros.some((q) => q !== c && q.on && Math.hypot(q.x - c.x, q.z - c.z) < 11)) { c.on = c.vis = false; } c.v = 6; c.par = c.dv = c.imp = c.livre = 0; if (!c.on) continue; }
        const e = segue(c, dt, 5 + c.v * .45, .6 + c.v * .17), fx = Math.sin(c.h), fz = Math.cos(c.h); let vm = (c.r.k === "secondary" ? 11 : c.r.k === "tertiary" ? 9 : 6.8) * (1 - clamp(e * 1.1, 0, .72)), g = 99;
        const ve = (x, z, m) => { const dx = x - c.x, dz = z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > 0 && f < 24 && l < m) g = Math.min(g, f); }; 
        // carro do jogador parado na rua: os outros desviam. Cruzamento travado: passa um de cada vez
        { const dx = carroJ.x - c.x, dz = carroJ.z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx), des = Math.abs(carroJ.v || 0) < .5 && f > -7 && f < 22 && l < 5.5; c.dv += clamp((des ? 3.3 : 0) - c.dv, -1.6 * dt, 2.4 * dt); }
        if (c.par > 3) c.imp = 3.5; else c.imp = (c.imp || 0) - dt; if (c.par > 10) c.livre = 3; else c.livre = (c.livre || 0) - dt; const meu = carros.indexOf(c);
        for (let i = 0; i < carros.length; i++) { const q = carros[i]; if (q === c || !q.on || c.livre > 0) continue; if (c.imp > 0 && i > meu && Math.cos(q.h - c.h) < .75) continue; ve(q.x, q.z, 1.9); } for (const q of T.extra) ve(q.x, q.z, 2.3); ve(carroJ.x, carroJ.z, c.dv > 1.5 ? 1.45 : 2.1); if (jog !== carroJ) ve(X, Z, 1.6); if (d < 90) for (const p of gente) if (p.vis) ve(p.x, p.z, 1.3);
        vm = Math.min(vm, Math.max(0, (g - 5.6) * .75)); c.par = c.v < .3 ? c.par + dt : 0; if (c.par > 9 && d > 40) { c.on = c.vis = false; c.x = 1e6; continue; } c.v += clamp(vm - c.v, -9 * dt, 2.6 * dt); c.x += fx * c.v * dt; c.z += fz * c.v * dt; c.giro = (c.giro || 0) + c.v * dt / .33; W.assenta(c);
      }
      for (const p of gente) {
        if (p.queda) continue; const d = p.vis ? Math.hypot(p.x - X, p.z - Z) : 1e9; if (d > 135) { p.vis = nova(X, Z, ini ? 6 : 45, 115, p); if (!p.vis) continue; p.esp = 0; }
        let v = p.vb; if (p.foge > 0) { p.foge -= dt; p.esp = 0; v = 3.7; } const e = segue(p, dt, 2.2, 3.2); if (e > .9) v *= .5; if (p.esp > 0) { p.esp -= dt; v = 0; } else if (Math.random() < dt * .012) p.esp = 3 + Math.random() * 6;
        // devagar, todos desviam; em velocidade, só parte das pessoas consegue saltar a tempo
        const cx = p.x - carroJ.x, cz = p.z - carroJ.z, cd = Math.hypot(cx, cz), vv = Math.abs(carroJ.v || 0); if (cd > 22) p.agil = undefined; else p.agil ??= Math.random(); if (vv > 1.5 && cd < 3 + vv * .5 && (vv < 5.5 || p.agil < .4)) { const s = Math.sign(carroJ.v), f = (cx * Math.sin(carroJ.h) + cz * Math.cos(carroJ.h)) * s, l = cx * Math.cos(carroJ.h) - cz * Math.sin(carroJ.h); if (f > -1.5 && Math.abs(l) < 2) { const k = Math.sign(l) || 1, w = 5.4; p.x += Math.cos(carroJ.h) * k * w * dt; p.z -= Math.sin(carroJ.h) * k * w * dt; p.h = Math.atan2(Math.cos(carroJ.h) * k, -Math.sin(carroJ.h) * k); G.anda(p, 3.4); p.y = W.alt(p.x, p.z); if (cd < 2.6 && !(p.su > 0)) { p.su = 4; T.sustos++; } continue; } } p.su = (p.su || 0) - dt;
        p.x += Math.sin(p.h) * v * dt; p.z += Math.cos(p.h) * v * dt; const b = W.colide(p.x, p.z, .3); if (b) { p.x = b.x; p.z = b.z; } p.y = W.alt(p.x, p.z) + .02; G.anda(p, v);
      } ini = false;
    }, reinicia() { ini = true; for (const c of carros) { c.on = c.vis = false; } for (const p of gente) p.vis = false; },
  };
  return T;
}
