// Embarcações do canal, modeladas pelos vídeos do drone (23/12) e fotos do terminal
import { THREE, V, Montador, matAco, LISO, VIDRO, texTela, passo, lerp, rnd } from "./base.js";
const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
import { pessoa } from "./balsas.js";
const ACO = matAco({ ferrugem: .16 }), INOX = 0xd3d9de, LAR = 0xe8431d;
export const GEL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .04, side: THREE.DoubleSide, envMapIntensity: 1.1 });
const LONA = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide });

function fita(M, A, B, cor) {   // superfície entre duas linhas
  const p = [], ix = [], n = A.length; for (let i = 0; i < n; i++) p.push(A[i].x, A[i].y, A[i].z, B[i].x, B[i].y, B[i].z);
  for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); M.add(g, cor); return M;
}
export function rb(w, h, d, r = .08) {   // caixa de cantos arredondados
  r = Math.min(r, w * .45, h * .45, d * .45); const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r, q = r * .9;
  s.moveTo(-x - r + q, -y - r); s.lineTo(x + r - q, -y - r); s.quadraticCurveTo(x + r, -y - r, x + r, -y - r + q); s.lineTo(x + r, y + r - q); s.quadraticCurveTo(x + r, y + r, x + r - q, y + r); s.lineTo(-x - r + q, y + r); s.quadraticCurveTo(-x - r, y + r, -x - r, y + r - q); s.lineTo(-x - r, -y - r + q); s.quadraticCurveTo(-x - r, -y - r, -x - r + q, -y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: -r * .5, bevelOffset: 0, bevelThickness: r * .5, bevelSegments: 2, curveSegments: 3 }); g.translate(0, 0, -(d - r) / 2); return g;
}
// casco com quilha, quina, faixa pintada, borda, convés de proa e cockpit
function casco(M, o) {
  const { L, B, calado: K, borda: S, proa: P, rake: R = 1.1, fundo = 0x20303f, cor = 0xf6f7f8, faixa = cor, cv = 0xf1efe9, piso = 0xd9cfbc, t1 = .58, cheio = .62, fl = .32 } = o, N = 26;
  const at = (t) => { const b = B / 2 * (t < cheio ? lerp(.9, 1, passo(0, cheio, t)) : Math.pow(Math.max(0, 1 - Math.pow((t - cheio) / (1 - cheio), 2.3)), .62)), s = S + P * t * t, h = .04 + P * .55 * passo(.5, 1, t), c = b * .88 * (1 - Math.pow(passo(.36, .90, t), 1.25)), k = lerp(-K, s * .80, Math.pow(clamp01((t - .42) / .58), 1.9)), z = (f) => -L / 2 + L * t - R * (1 - f) * passo(.55, 1, t); return { b, s, k: V(0, k, z(.45)), c: V(c, lerp(Math.max(h, k), k, passo(.55, .90, t)), z(lerp(.3, .45, passo(.55, .90, t)))), f: V(lerp(c, b, .74), lerp(lerp(Math.max(h, k), k, passo(.55, .90, t)), s, .70), z(.78)), g: V(b, s, z(1)), z: z(1) }; };
  const T = Array.from({ length: N + 1 }, (_, i) => at(i / N)), m = (v, l) => V(v.x * l, v.y, v.z);
  // piso interno: nunca mais largo que o casco naquela altura
  const dentro = (q) => { const y = Math.max(fl, q.k.y + .06), P = [q.k, q.c, q.f, q.g]; let x = 0; for (let i = 0; i < 3; i++) { const a = P[i], b = P[i + 1]; if (y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y) + 1e-4) { x = lerp(a.x, b.x, Math.abs(b.y - a.y) < 1e-4 ? 1 : (y - a.y) / (b.y - a.y)); break; } if (y > b.y) x = b.x; } return [Math.max(0, Math.min(x - .07, q.b - .22)), y]; };
  for (const l of [1, -1]) {
    fita(M, T.map((q) => m(q.k, l)), T.map((q) => m(q.c, l)), fundo); fita(M, T.map((q) => m(q.c, l)), T.map((q) => m(q.f, l)), cor); fita(M, T.map((q) => m(q.f, l)), T.map((q) => m(q.g, l)), faixa);
    const D = T.filter((_, i) => i / N <= t1 + .03), e = (q, d) => V(Math.max(0, q.b - d) * l, q.s, q.z);
    fita(M, D.map((q) => e(q, -.04)), D.map((q) => e(q, .17)), 0xfafafa); fita(M, D.map((q) => e(q, .17)), D.map((q) => { const [x, y] = dentro(q); return V(x * l, y, q.z - .02); }), 0xe9e6df);
    fita(M, D.map((q) => { const [x, y] = dentro(q); return V(x * l, y, q.z - .02); }), D.map((q) => V(0, dentro(q)[1], q.z - .02)), piso);
    const F = T.filter((_, i) => i / N >= t1); fita(M, F.map((q) => m(q.g, l)), F.map((q) => V(0, q.s + q.b * .10, q.z)), cv);
    if (o.verdugo) for (let i = 0; i < N; i++) M.tubo(m(T[i].g, l), m(T[i + 1].g, l), .045, o.verdugo, 5);
  }
  const a = T[0], P0 = [a.k, a.c, a.f, a.g]; fita(M, P0.map((v) => m(v, 1)), P0.map((v) => m(v, -1)), cor);
  const j = Math.ceil(t1 * N), q = T[j]; const [ax, ay] = dentro(q), bx = Math.max(.05, q.b - .1); fita(M, [V(-bx, q.s, q.z), V(bx, q.s, q.z)], [V(-ax, ay, q.z), V(ax, ay, q.z)], 0xe9e6df);
  return { at, L, B };
}
function gente(M, op, x, y, z, h = 0, brac = 0) {
  const p = pessoa(op); if (brac) p.bra.forEach((b) => { b.rotation.x = -brac; }); p.G.position.set(x, y, z); p.G.rotation.y = h; p.G.updateMatrixWorld(true); p.G.traverse((o) => { if (o.isMesh) M.addM(o.geometry, null, o.matrixWorld); });
}
const PELE = [0xb98563, 0x8a5a3c, 0xd9a47f];
function motorPopa(M, x, z, y = .95, cor = 0x17191d) { M.add(rb(.46, .62, .78, .17), cor, x, y + .18, z - .16, .06); M.add(rb(.48, .10, .80, .05), 0xc7ccd1, x, y - .10, z - .16, .06); M.caixa(.20, 1.15, .34, 0x22252a, x, y - .62, z - .22, .05); M.caixa(.30, .07, .56, 0x22252a, x, y - 1.0, z - .28); M.caixa(.34, .5, .2, 0x2a2e33, x, y - .22, z + .22); }
function guardaMancebo(M, C, t0, t1, h, passoT = .09) {   // balaústre de inox na proa
  let ant = {}; for (let t = t0; t <= t1 + .001; t += passoT) for (const l of [1, -1]) { const q = C.at(Math.min(t, .985)), b = V(Math.max(.04, q.b - .1) * l, q.s, q.z - .06), a = b.clone().add(V(0, h, .05)); M.tubo(b, a, .017, INOX, 5); if (ant[l]) { M.tubo(ant[l][0], a, .021, INOX, 5); } ant[l] = [a]; }
  M.tubo(ant[1][0], ant[-1][0], .021, INOX, 5);
}
function parabrisa(G, pts, y0, y1, rec) {   // vidro em volta, inclinado para trás
  const M = new Montador(); fita(M, pts.map(([x, z]) => V(x, y0, z)), pts.map(([x, z]) => V(x * .86, y1, z - rec)), 0xffffff); const v = new THREE.Mesh(M.geo(), VID2); G.add(v); return pts.map(([x, z]) => V(x * .86, y1, z - rec));
}
const VID2 = new THREE.MeshStandardMaterial({ color: 0x1b2b36, roughness: .05, metalness: .7, transparent: true, opacity: .72, side: THREE.DoubleSide, envMapIntensity: 1.4 });

// água levantada pela proa quando a lancha plana
export const ESPUMA = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: texTela(256, 128, (g) => { g.clearRect(0, 0, 256, 128); for (let i = 0; i < 2600; i++) { const x = rnd(0, 256), k = 1 - x / 256, y = 128 - rnd(0, 1) ** 1.7 * 116 * Math.sin(Math.PI * Math.min(1, .12 + x / 256)), r = rnd(1.2, 5.5); g.fillStyle = `rgba(255,255,255,${rnd(.18, .65) * (.35 + k * .65) * Math.min(1, x / 46)})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }) });
function bigode(G, B, z0, comp, alt) {
  const p = [], uv = [], ix = []; for (const l of [1, -1]) { const b0 = p.length / 3; for (let i = 0; i <= 8; i++) { const t = i / 8, x = B * (.20 + .33 * Math.sqrt(t)) + t * .9, z = z0 - comp * t, h = alt * Math.sin(Math.PI * Math.min(1, .15 + t * .85)); p.push(l * (x - .1), -.10, z, l * (x + .12 + h * 1.5), h, z - .5); uv.push(t, 0, t, 1); } for (let i = 0; i < 8; i++) { const a = b0 + i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, ESPUMA); m.renderOrder = 3; m.frustumCulled = true; G.add(m); return m;
}
const fecha = (G, H, M) => { G.add(H.malha(GEL)); if (M) G.add(M.malha(LISO)); };

// lancha aberta de console central com T-top
export function criaLanchaConsole(op = {}) {
  const G = new THREE.Group(), H = new Montador(), M = new Montador(), e = op.estofado ?? 0xf2eee6, C = casco(H, { L: 8.2, B: 2.6, calado: .42, borda: .92, proa: .52, t1: .73, cor: op.cor ?? 0xf6f7f8, faixa: op.faixa ?? op.cor ?? 0xf6f7f8, fundo: op.fundo ?? 0x1c2f45, verdugo: 0x25292e });
  H.add(rb(.92, 1.05, 1.0, .12), 0xf5f6f7, 0, .85, .15); M.caixa(.74, .34, .05, 0x15181c, 0, 1.30, -.36, .5); M.add(new THREE.TorusGeometry(.19, .024, 8, 20), 0x1b1d20, 0, 1.12, -.46, .5);
  parabrisa(G, [[-.47, .1], [-.40, .56], [0, .68], [.40, .56], [.47, .1]], 1.36, 1.86, .24);
  H.add(rb(1.05, .55, .62, .1), 0xf5f6f7, 0, .60, -1.15); H.add(rb(1.02, .16, .60, .07), e, 0, .95, -1.15); H.add(rb(1.02, .5, .14, .06), e, 0, 1.24, -1.44);
  H.add(rb(1.9, .42, .5, .1), 0xf5f6f7, 0, .54, -3.4); H.add(rb(1.86, .14, .5, .06), e, 0, .80, -3.4); H.add(rb(.9, .46, .7, .1), 0xf5f6f7, 0, .55, 1.15); H.add(rb(.88, .12, .7, .05), e, 0, .84, 1.15);
  H.add(rb(1.95, .09, 2.3, .04), op.toldo ?? 0xf7f8f9, 0, 2.62, -.35); for (const s of [-1, 1]) { M.tubo(V(s * .62, .35, .45), V(s * .80, 2.6, .35), .030, INOX); M.tubo(V(s * .62, .35, -.85), V(s * .80, 2.6, -.95), .030, INOX); M.tubo(V(s * .66, 1.45, .42), V(s * .78, 2.55, -.9), .022, INOX); for (let i = 0; i < 2; i++) M.tubo(V(s * (.3 + i * .35), 2.6, -1.45), V(s * (.32 + i * .42), 3.5, -2.0), .014, 0x1a1c1f, 4); }
  M.tubo(V(.7, 2.65, .2), V(.72, 4.6, -.3), .010, 0xf2f2f2, 4); guardaMancebo(M, C, .66, .98, .34, .08); for (const s of [-1, 1]) M.add(new THREE.CapsuleGeometry(.11, .38, 4, 8), 0x1d2a3a, s * 1.35, .62, -2.0);
  motorPopa(M, op.dois ? -.36 : 0, -4.35); if (op.dois) motorPopa(M, .36, -4.35);
  gente(M, { camisa: 0xf3f3f0, calca: 0x27364d, bermuda: true, pele: PELE[0] }, 0, .33, -.78, 0, .9); gente(M, { camisa: op.gente ?? 0xe0563f, calca: 0x2c3340, bermuda: true, pele: PELE[2], cabelo: 0x6a4524 }, .62, .33, -2.1, -.6);
  fecha(G, H, M); const bg = bigode(G, 2.6, 1.3, 5.0, .62); return { G, L: 8.8, B: 2.6, bg };
}
// lancha cabinada de passeio
export function criaLanchaCabine(op = {}) {
  const G = new THREE.Group(), H = new Montador(), M = new Montador(), C = casco(H, { L: 10.6, B: 3.3, calado: .5, borda: 1.12, proa: .62, rake: 1.6, t1: .56, cor: 0xf7f8f9, faixa: 0xf7f8f9, fundo: op.fundo ?? 0x14253c, verdugo: 0xb9c0c6, fl: .5 });
  for (const l of [1, -1]) { const T = []; for (let t = .10; t <= .71; t += .04) T.push(C.at(t)); fita(H, T.map((q) => V((q.c.x + .012 + (q.f.x - q.c.x) * .08) * l, lerp(q.c.y, q.f.y, .08), lerp(q.c.z, q.f.z, .08))), T.map((q) => V((lerp(q.c.x, q.f.x, .30) + .02) * l, lerp(q.c.y, q.f.y, .30), lerp(q.c.z, q.f.z, .30))), op.risca ?? 0x1b4f9c); }
  const vs = new Montador(); for (const l of [1, -1]) { const T = []; for (let t = .52; t <= .80; t += .035) T.push([C.at(t), Math.sin(Math.PI * Math.min(1, (t - .5) / .30))]); fita(vs, T.map(([q]) => V((q.f.x + .012) * l, q.f.y - .13, q.f.z)), T.map(([q, k]) => V((lerp(q.f.x, q.g.x, .3) + .014) * l, q.f.y - .12 + .24 * k, q.f.z)), 0xffffff); } G.add(new THREE.Mesh(vs.geo(), VID2));
  H.add(rb(2.0, .34, 2.4, .16), 0xf7f8f9, 0, 1.52, 1.75, .07); H.add(rb(1.4, .09, 1.7, .05), 0xe7e0d2, 0, 1.73, 1.8, .07); M.add(rb(.55, .05, .55, .02), 0x20262c, 0, 1.72, 3.1, .09);
  const tp = parabrisa(G, [[-1.42, -.7], [-1.34, .05], [-.8, .72], [0, .92], [.8, .72], [1.34, .05], [1.42, -.7]], 1.38, 2.12, .72); for (let i = 0; i < tp.length - 1; i++) M.tubo(tp[i], tp[i + 1], .022, INOX, 5);
  for (const s of [-1, 1]) { H.add(rb(.16, 1.5, .62, .06), 0xf7f8f9, s * 1.40, 2.02, -1.55, .28); } H.add(rb(2.9, .13, .95, .06), 0xf7f8f9, 0, 2.78, -1.35); H.add(rb(2.6, .07, 1.9, .03), op.toldo ?? 0x1b2b44, 0, 2.80, -.3, .05); M.add(new THREE.SphereGeometry(.24, 14, 8), 0xf4f4f4, 0, 3.0, -1.45, 0, 0, 0, V(1, .6, 1)); M.tubo(V(.9, 2.85, -1.5), V(.95, 4.7, -2.1), .011, 0xf2f2f2, 4);
  H.add(rb(1.25, .6, .55, .1), 0xf3f1ec, .62, 1.05, -.25); M.add(new THREE.TorusGeometry(.19, .024, 8, 20), 0x1b1d20, .62, 1.36, -.60, .6);
  for (const x of [-.65, .62]) { H.add(rb(.62, .5, .55, .08), 0xefe8da, x, .8, -1.25); H.add(rb(.60, .62, .13, .06), 0xefe8da, x, 1.25, -1.52); } H.add(rb(2.5, .46, .62, .1), 0xefe8da, 0, .76, -3.1); H.add(rb(2.5, .42, .14, .06), 0xefe8da, 0, 1.12, -3.42); H.add(rb(2.5, .16, 1.15, .07), 0xe7e0d2, 0, 1.18, -4.25); H.add(rb(2.6, .10, .9, .04), 0xa77f56, 0, .22, -5.65);
  guardaMancebo(M, C, .60, .98, .46, .075); for (const s of [-1, 1]) for (const z of [-2.6, .2]) M.add(new THREE.CapsuleGeometry(.13, .42, 4, 8), 0xf1f1ee, s * 1.72, .72, z);
  gente(M, { camisa: 0x2f6bb0, calca: 0xe6e2d8, bermuda: true, pele: PELE[2] }, .62, .52, -1.05, 0, .9); gente(M, { camisa: 0xf2c14a, calca: 0x3a5a8a, bermuda: true, pele: PELE[0], cabelo: 0x3a2416 }, -.7, .16, -3.0, .4); gente(M, { camisa: 0xffffff, calca: 0xc8505a, bermuda: true, pele: PELE[1] }, .3, .16, -3.05, -.3);
  fecha(G, H, M); const bg = bigode(G, 3.3, 1.8, 6.2, .74); return { G, L: 11.4, B: 3.3, bg };
}
// barco de pesca de madeira, colorido, com toldo de lona
export function criaTraineira(op = {}) {
  const G = new THREE.Group(), H = new Montador(), M = new Montador(), C = casco(M, { L: 10, B: 3.2, calado: .7, borda: 1.0, proa: 1.05, rake: .8, t1: .76, cheio: .5, cor: op.cor ?? 0xf0eee6, faixa: op.faixa ?? 0xd9572b, fundo: op.fundo ?? 0x7a2c22, cv: 0xb9a37f, piso: 0xa58c66, verdugo: 0x4a3626, fl: .55 });
  M.add(rb(1.9, 1.9, 1.9, .06), 0xf2f0e8, 0, 1.45, .9); M.caixa(2.25, .10, 2.5, op.faixa ?? 0xd9572b, 0, 2.46, .85); const v = new Montador(); v.caixa(1.94, .52, 1.4, 0xffffff, 0, 1.92, .95); v.caixa(1.5, .52, 1.94, 0xffffff, 0, 1.92, .9); G.add(v.malha(VIDRO, false)); for (const x of [-.27, .27]) M.caixa(.07, .56, 1.98, 0xf2f0e8, x, 1.92, .9);
  const t = new Montador(), A = [], B = []; for (let i = 0; i <= 8; i++) { const a = i / 8, x = (a - .5) * 2.9, y = 2.62 + .30 * Math.sin(Math.PI * a); A.push(V(x, y, -.4)); B.push(V(x, y - .04, -4.3)); } fita(t, A, B, op.lona ?? 0xe57a35); G.add(t.malha(LONA)); for (const s of [-1, 1]) for (const z of [-.5, -2.4, -4.25]) M.tubo(V(s * 1.38, 1.0, z), V(s * 1.42, 2.62, z), .035, 0xcfc8b8);
  M.tubo(V(0, 2.4, .5), V(0, 5.6, .4), .05, 0xe8e4d8); M.tubo(V(0, 5.4, .4), V(0, 2.1, 4.6), .012, 0x333333, 4); M.tubo(V(0, 5.4, .4), V(0, 2.6, -4.2), .012, 0x333333, 4); for (const s of [-1, 1]) for (const z of [-3, -1, 1.2]) M.add(new THREE.TorusGeometry(.27, .10, 6, 12), 0x17181a, s * 1.68, .72, z, 0, Math.PI / 2, 0);
  M.caixa(.7, .4, .5, 0x3e7fb5, -.6, .76, -3.4); M.caixa(.7, .4, .5, 0xe9e6dd, .4, .76, -3.5); M.add(new THREE.TorusGeometry(.26, .07, 6, 16), LAR, 1.0, 1.7, .9, 0, Math.PI / 2, 0); guardaMancebo(M, C, .74, .96, .5, .1);
  if (!op.vazio) gente(M, { camisa: 0x7d8f9c, calca: 0x2f3a33, pele: PELE[1], capacete: 0xd9cfa5 }, .5, .56, -1.6, .5); G.add(M.malha(LONA)); return { G, L: 10, B: 3.2 };
}
// veleiro com velas cheias de vento
export function criaVeleiroReal() {
  const G = new THREE.Group(), I = new THREE.Group(), H = new Montador(), M = new Montador(), C = casco(H, { L: 11, B: 3.3, calado: .6, borda: .98, proa: .28, rake: 1.3, t1: .24, cheio: .45, cor: 0xf6f6f3, faixa: 0xf6f6f3, fundo: 0x1a3357, cv: 0xe9e4d8, verdugo: 0x7a5636, fl: .5 });
  H.add(rb(1.75, .46, 4.0, .16), 0xf6f6f3, 0, 1.28, .2, .02); const v = new Montador(); for (const s of [-1, 1]) v.caixa(.03, .16, 2.5, 0xffffff, s * .885, 1.32, .2); I.add(v.malha(VIDRO, false));
  M.tubo(V(0, 1.1, 1.0), V(0, 14.2, .8), .075, 0xdde2e6, 8); M.tubo(V(0, 2.25, .95), V(0, 2.15, -4.2), .06, 0xdde2e6, 8); for (const s of [-1, 1]) { M.tubo(V(s * 1.5, 1.1, .7), V(s * .75, 7.6, .9), .012, 0x9aa2a8, 4); M.tubo(V(s * .75, 7.6, .9), V(0, 13.8, .8), .012, 0x9aa2a8, 4); M.tubo(V(0, 7.6, .9), V(s * .75, 7.6, .9), .03, 0xdde2e6, 5); } M.tubo(V(0, 1.3, 5.4), V(0, 13.6, .85), .012, 0x9aa2a8, 4); M.tubo(V(0, 1.1, -5.3), V(0, 14.1, .8), .012, 0x9aa2a8, 4);
  const vela = (a, b, c, bar) => { const p = [], uv = [], ix = [], n = 10; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = i / n, w = j / n, q = a.clone().lerp(c, u), r = b.clone().lerp(c, u), k = q.lerp(r, w); k.x += bar * Math.sin(Math.PI * Math.pow(w, .8)) * (1 - u) ** .6 * (.3 + u); p.push(k.x, k.y, k.z); uv.push(w, u); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = i * (n + 1) + j; ix.push(s, s + 1, s + n + 1, s + 1, s + n + 2, s + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, VELA); m.castShadow = true; I.add(m); };
  vela(V(0, 2.4, .85), V(.5, 2.3, -4.1), V(0, 13.9, .78), 1.15); vela(V(0, 1.6, 5.25), V(.7, 1.9, .3), V(0, 12.8, 1.1), 1.0);
  M.add(new THREE.TorusGeometry(.42, .022, 6, 22), INOX, 0, 1.35, -4.2); guardaMancebo(M, C, .06, .97, .55, .13); gente(M, { camisa: 0x274b7a, calca: 0xe6e2d8, pele: PELE[0] }, .1, .52, -4.6, 0, .9); gente(M, { camisa: 0xf1f1ee, calca: 0x4a5a6a, bermuda: true, pele: PELE[2] }, -.9, .15, -3.4, .8);
  I.add(H.malha(GEL)); I.add(M.malha(LISO)); I.rotation.z = -.13; G.add(I); return { G, L: 11, B: 3.3 };
}
const VELA = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .9, map: texTela(256, 512, (g, w, h) => { g.fillStyle = "#f7f5ee"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(150,150,140,.45)"; g.lineWidth = 1.5; for (let i = 1; i < 9; i++) { g.beginPath(); g.moveTo(0, i * h / 9); g.quadraticCurveTo(w / 2, i * h / 9 + 14, w, i * h / 9 + 4); g.stroke(); } g.strokeStyle = "rgba(90,100,120,.5)"; g.lineWidth = 3; for (const y of [.3, .55, .78]) { g.beginPath(); g.moveTo(w * .45, y * h); g.lineTo(w, y * h + 6); g.stroke(); } }) });

// lateral pintada: perfil (z,y) extrudado, com textura nos dois lados
function perfil(G, pts, larg, tex, z0, z1, y0, y1, cor = 0xf5f7f9) {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath(); const M = new Montador(), g = new THREE.ExtrudeGeometry(s, { depth: larg, bevelEnabled: false }); g.rotateY(-Math.PI / 2); M.add(g, cor, larg / 2, 0, 0); G.add(M.malha(GEL));
  for (const l of [1, -1]) { const f = new THREE.ShapeGeometry(s), p = f.attributes.position, uv = f.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - z0) / (z1 - z0), (p.getY(i) - y0) / (y1 - y0)); f.rotateY(-Math.PI / 2); const m = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ map: tex, roughness: .34, side: THREE.DoubleSide })); m.position.x = l * (larg / 2 + .015); if (l > 0) { m.geometry.computeVertexNormals(); } G.add(m); }
}
function balsaVida(M, x, y, z, e = 1) { const q = .62 * e; for (const [a, b, c, d] of [[0, q, 1.5, .26], [0, -q, 1.5, .26], [q, 0, .26, 1.5], [-q, 0, .26, 1.5]]) M.add(rb(c * e, .26, d * e, .11), 0xe0291f, x + a, y, z + b); M.caixa(1.0 * e, .03, 1.0 * e, 0xd6d2c4, x, y, z); }

// catamarã de passageiros azul e branco (visto de cima no vídeo do terminal)
export function criaCatamaraReal() {
  const G = new THREE.Group(), M = new Montador(), B = 7.6; for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-1.05, -14); sh.lineTo(1.05, -14); sh.lineTo(1.05, 8); sh.quadraticCurveTo(.8, 13, 0, 15); sh.quadraticCurveTo(-.8, 13, -1.05, 8); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: false }); g.rotateX(Math.PI / 2); M.add(g, 0xf3f5f7, s * 2.7, 1.5, 0); M.caixa(2.14, .4, 22, 0x17324f, s * 2.7, -.05, -3); }
  const tx = texTela(1024, 256, (g, w, h) => { const X = (z) => (z + 15) / 30 * w, Y = (y) => h - y / 7 * h; g.fillStyle = "#f5f7f9"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f7fd6"; g.beginPath(); g.moveTo(0, Y(2.1)); g.bezierCurveTo(X(-4), Y(2.5), X(2), Y(1.3), X(15), Y(3.4)); g.lineTo(X(15), Y(2.6)); g.bezierCurveTo(X(4), Y(.9), X(-4), Y(1.7), 0, Y(1.2)); g.fill(); g.fillStyle = "#1c56a8"; g.fillRect(0, Y(4.3), X(4.3), 6); g.fillStyle = "#0e1a24"; for (let z = -13.2; z < 2.6; z += 1.62) { g.beginPath(); g.roundRect(X(z), Y(3.75), X(z + 1.38) - X(z), Y(2.7) - Y(3.75), 7); g.fill(); g.fillStyle = "rgba(150,190,220,.28)"; g.fillRect(X(z) + 5, Y(3.65), 12, 12); g.fillStyle = "#0e1a24"; } g.beginPath(); g.roundRect(X(4.4), Y(5.95), X(6.4) - X(4.4), Y(5.0) - Y(5.95), 6); g.fill(); g.fillStyle = "#9aa1a6"; g.fillRect(X(-14), Y(3.4), 6, Y(1.6) - Y(3.4)); });
  perfil(G, [[-14, 1.4], [-14, 4.3], [3.8, 4.3], [4.1, 6.35], [6.5, 6.35], [8.3, 4.75], [14.4, 2.9], [15, 2.0], [14, 1.3]], B, tx, -15, 15, 0, 7);
  M.caixa(B - .1, .05, 17.8, 0xa9a7a0, 0, 4.33, -5.1); M.caixa(B + .2, .10, 3.1, 0xb3b0a8, 0, 6.42, 5.2); for (const x of [-3.5, -1.15, 1.15, 3.5]) M.caixa(.20, .14, 17.6, 0x2464c4, x, 4.42, -5.1); for (let z = -12; z < 3; z += 2) M.caixa(B - .4, .01, .05, 0x807e78, 0, 4.365, z);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) balsaVida(M, s * 2.3, 4.56, 1.6 - i * 1.7, 1); M.add(rb(1.1, .5, .8, .1), 0xf3f3f0, s * 2.4, 4.6, -7.2); M.add(rb(1.1, .5, .8, .1), 0xf3f3f0, 0, 4.6, -8.8 - s * 1.6); M.guarda(V(s * 3.7, 4.35, -14), V(s * 3.7, 4.35, -9), .9, 0x2464c4, 1.6, .03); }
  const fr = (z0, y0, z1, y1, mat, tex) => { const l = Math.hypot(z1 - z0, y1 - y0), m = new THREE.Mesh(new THREE.PlaneGeometry(B - .08, l), mat || new THREE.MeshStandardMaterial({ map: tex, roughness: .3 })); m.rotation.x = -Math.atan2(z1 - z0, y0 - y1); m.position.set(0, (y0 + y1) / 2 + .025, (z0 + z1) / 2 + .02); m.receiveShadow = true; G.add(m); };
  fr(6.55, 6.3, 8.25, 4.8, VIDRO); for (let i = 0; i < 6; i++) M.tubo(V(-3.8 + i * 1.52, 6.36, 6.55), V(-3.8 + i * 1.52, 4.8, 8.36), .055, 0xf5f7f9);
  fr(8.3, 4.76, 14.4, 2.92, null, texTela(256, 256, (g, w, h) => { g.fillStyle = "#f6f8fa"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f7fd6"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, 66); g.quadraticCurveTo(w / 2, 128, 0, 66); g.fill(); g.beginPath(); g.moveTo(0, 214); g.bezierCurveTo(70, 256, 100, 190, 128, 206); g.bezierCurveTo(160, 190, 190, 256, 256, 214); g.lineTo(256, 256); g.lineTo(0, 256); g.fill(); g.strokeStyle = "rgba(120,130,140,.4)"; g.beginPath(); g.moveTo(128, 90); g.lineTo(128, 200); g.stroke(); }));
  M.caixa(1.5, .10, 1.3, 0xf4f4f2, 0, 6.6, 5.0); M.tubo(V(0, 6.5, 5), V(0, 9.4, 4.6), .07, 0xf2f2f2); M.caixa(1.5, .08, .08, 0xf2f2f2, 0, 8.4, 4.75); M.caixa(1.6, .12, .16, 0x22262b, 0, 7.6, 5.2); for (const s of [-1, 1]) M.tubo(V(s * .9, 6.5, 4.4), V(s * .95, 10.2, 4), .014, 0xf2f2f2, 4);
  G.add(M.malha(ACO)); return { G, L: 30, B: 8.4 };
}
// barco de passageiros de dois andares, visto cruzando o canal
export function criaPassageiros() {
  const G = new THREE.Group(), H = new Montador(), M = new Montador(); casco(H, { L: 18, B: 5.4, calado: .9, borda: 1.35, proa: .8, rake: 1.4, t1: .02, cheio: .7, cor: 0xf4f5f4, faixa: 0xf4f5f4, fundo: 0x1c3a66, cv: 0xc9c6bd, verdugo: 0x1f4f98, fl: 1.1 }); G.add(H.malha(GEL));
  const tx = texTela(512, 128, (g, w, h) => { g.fillStyle = "#f4f5f4"; g.fillRect(0, 0, w, h); g.fillStyle = "#101a22"; for (let i = 0; i < 9; i++) { g.beginPath(); g.roundRect(12 + i * 55, 28, 44, 52, 5); g.fill(); } g.fillStyle = "#1f4f98"; g.fillRect(0, 104, w, 9); });
  const cx = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.15, 12.6), [0, 0, 1, 1, 2, 2].map((k) => k === 0 ? new THREE.MeshStandardMaterial({ map: tx, roughness: .4 }) : new THREE.MeshStandardMaterial({ color: k === 1 ? 0xdad8d0 : 0xf4f5f4, roughness: .5 }))); cx.position.set(0, 2.45, -1.6); cx.castShadow = cx.receiveShadow = true; G.add(cx);
  M.caixa(4.9, .12, 13.4, 0xe9e7df, 0, 3.58, -1.7); for (const s of [-1, 1]) { M.guarda(V(s * 2.35, 3.62, -8.2), V(s * 2.35, 3.62, 1.6), .95, 0xf0f0ee, 1.4, .025, 3); for (let z = -8; z < 2; z += 2.4) M.tubo(V(s * 2.3, 3.6, z), V(s * 2.3, 5.9, z), .05, 0xf0f0ee); for (const z of [-6.8, -4.4, -2, .4]) M.add(new THREE.TorusGeometry(.32, .085, 7, 16), LAR, s * 2.42, 4.15, z, 0, Math.PI / 2, 0); }
  M.caixa(4.9, .14, 10.8, 0xf4f5f4, 0, 5.95, -2.9); M.caixa(4.2, .10, 8, 0xd9643a, 0, 6.06, -3.2); M.add(rb(3.4, 2.1, 2.5, .2), 0xf4f5f4, 0, 4.65, 3.1); const v = new Montador(); v.caixa(3.0, .85, 2.56, 0xffffff, 0, 5.0, 3.1); v.caixa(3.46, .85, 1.9, 0xffffff, 0, 5.0, 3.1); G.add(v.malha(VIDRO, false)); M.caixa(3.9, .12, 3.2, 0xf4f5f4, 0, 5.78, 3.1); M.tubo(V(0, 5.8, 2.6), V(0, 8.4, 2.4), .05, 0xeeeeee); M.caixa(1.2, .1, .14, 0x23272c, 0, 6.8, 2.6);
  const cs = [0xe0563f, 0x3f7fc4, 0xf0c94a, 0xffffff, 0x2c8f6b, 0x8e5bb0, 0x222831, 0xf3a7b5]; for (let i = 0; i < 13; i++) { const x = (i % 4 - 1.5) * 1.05, z = -7.4 + Math.floor(i / 4) * 2.3 + (i % 3) * .3; M.caixa(.8, .08, .45, 0xc9b48a, x, 4.05, z); M.add(new THREE.CapsuleGeometry(.17, .34, 3, 7), cs[i % 8], x, 4.4, z); M.add(new THREE.SphereGeometry(.12, 8, 7), PELE[i % 3], x, 4.86, z); M.add(new THREE.SphereGeometry(.125, 8, 6, 0, 6.3, 0, 1.6), 0x2a1c14, x, 4.88, z - .01); }
  G.add(M.malha(LISO)); return { G, L: 18, B: 5.4 };
}
// rebocador portuário que acompanha o navio-tanque
export function criaRebocador() {
  const G = new THREE.Group(), M = new Montador(); casco(M, { L: 26, B: 9, calado: 1.6, borda: 2.2, proa: 1.7, rake: 1.2, t1: .02, cheio: .62, cor: 0x18202c, faixa: 0x18202c, fundo: 0x7a2326, cv: 0x8c4036, verdugo: 0x0d0f12, fl: 1.6 });
  M.add(rb(6, 2.6, 9, .2), 0xeeece4, 0, 4.2, 2.2); M.add(rb(4.6, 2.4, 5.2, .25), 0xeeece4, 0, 6.7, 3.0); M.caixa(5.4, .2, 6, 0xc9552f, 0, 8.0, 3.0); for (const s of [-1, 1]) { M.cil(.5, .55, 3.2, 0x1c4d8c, s * 1.9, 7, -1.6); M.cil(.52, .52, .5, 0x111417, s * 1.9, 8.7, -1.6); } M.tubo(V(0, 8, 2.6), V(0, 13.5, 2.2), .12, 0xeeece4); M.caixa(2.6, .14, .14, 0xeeece4, 0, 11.4, 2.3); M.cil(.7, .9, 1.4, 0xf2c21a, 0, 3.0, -6.5);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) M.add(new THREE.TorusGeometry(.6, .24, 6, 12), 0x0f1012, s * 4.55, 1.5, -11 + i * 1.7, 0, Math.PI / 2, 0); G.add(M.malha(GEL)); const v = new Montador(); v.caixa(4.66, 1.0, 4.6, 0xffffff, 0, 7.0, 3.0); v.caixa(4.0, 1.0, 5.26, 0xffffff, 0, 7.0, 3.0); v.caixa(6.04, .7, 7.6, 0xffffff, 0, 4.6, 2.2); G.add(v.malha(VIDRO, false)); return { G, L: 26, B: 9 };
}
// porto: cais, navio boiadeiro (cinco conveses vazados), guindastes
export function criaPorto() {
  const G = new THREE.Group(), M = new Montador(), F = new Montador(), Y = 2.6;
  const cv = texTela(512, 128, (g, w, h) => { g.fillStyle = "#c9c1b2"; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${rnd(90, 150) | 0},${rnd(80, 130) | 0},${rnd(70, 110) | 0},.18)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(4, 60), rnd(2, 14)); } }), ch = new THREE.Mesh(new THREE.PlaneGeometry(290, 34), new THREE.MeshStandardMaterial({ map: cv, roughness: .95 })); ch.rotation.x = -Math.PI / 2; ch.position.set(-275, Y + .02, 78); G.add(ch);
  F.caixa(290, 4.4, 34, 0x8b8478, -275, Y - 2.2, 78); F.caixa(290.4, .7, 34.4, 0x5f5a52, -275, Y - .5, 78); F.caixa(34, 4.4, 64, 0x8b8478, -403, Y - 2.25, 30); for (let x = -412; x < -132; x += 9) for (const z of [60.7, 95.3]) { F.cil(.9, .9, 1.7, 0x151617, x, .9, z, 0, 0, 0, 8); }
  F.add(rb(7, 9.5, 5, .2), 0xeef0f1, -252, Y + 4.7, 72); F.caixa(7.1, .8, 5.1, 0x2456b6, -252, Y + .4, 72); F.add(rb(18, 3.6, 7, .2), 0xeef0f1, -238, Y + 1.8, 71); F.caixa(19, .5, 8, 0xd7dadc, -238, Y + 3.8, 71); F.caixa(6, 2.6, 2.4, 0xf1f1ee, -266, Y + 1.3, 72); F.caixa(6, 2.6, 2.4, 0x2a9a86, -222, Y + 1.3, 72); for (let i = 0; i < 9; i++) F.caixa(6, 2.6, 2.4, [0x9c3b2a, 0x2c5c93, 0x6e7478, 0xc88b2d][i % 4], -345 + (i % 5) * 6.4, Y + 1.3 + (i > 4 ? 2.6 : 0), 68);
  // guindastes móveis com lança treliçada
  for (const [x, cor, a, l] of [[-196, 0xe0a21d, .9, 30], [-300, 0xb5302a, .75, 34], [-214, 0xe0a21d, 2.2, 26]]) { F.caixa(9, 1.4, 3, cor, x, Y + 1.7, 82); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) F.cil(.7, .7, .6, 0x17181a, x - 3.4 + i * 2.2, Y + .7, 82 + s * 1.5, Math.PI / 2); F.caixa(3.6, 2.2, 2.8, cor, x, Y + 3.4, 82); const p = V(x, Y + 4, 82), q = V(x + Math.cos(a) * l, Y + 4 + Math.sin(a) * l, 90), n = 12; for (const [dx, dy] of [[.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5]]) F.tubo(p.clone().add(V(dx, dy, dx)), q.clone().add(V(dx * .4, dy * .4, dx * .4)), .10, cor, 4); for (let i = 0; i < n; i++) F.tubo(p.clone().lerp(q, i / n).add(V(.4, .4, .4)), p.clone().lerp(q, (i + 1) / n).add(V(-.4, -.4, -.4)), .06, cor, 4); F.tubo(q, V(q.x, Y + 7, q.z), .05, 0x222222, 4); }
  // navio boiadeiro
  const N = new THREE.Group(), LN = 118, tl = texTela(2048, 512, (g, w, h) => { g.fillStyle = "#eceae2"; g.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) { const y = 40 + r * 88; g.fillStyle = "#2b231d"; g.fillRect(0, y, w, 52); for (let i = 0; i < 420; i++) { const v = rnd(50, 130); g.fillStyle = `rgba(${v + 18 | 0},${v | 0},${v * .8 | 0},.5)`; g.fillRect(rnd(0, w), y + rnd(8, 36), rnd(5, 18), rnd(6, 16)); } g.fillStyle = "#d6d2c6"; for (let x = 0; x < w; x += 13) g.fillRect(x, y, 3.4, 52); g.fillRect(0, y + 24, w, 4); } g.fillStyle = "#eceae2"; for (let x = 0; x < w; x += 170) g.fillRect(x, 0, 16, h); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(150,96,60,${rnd(.08, .3)})`; g.fillRect(rnd(0, w), rnd(80, h), rnd(2, 5), rnd(20, 80)); } });
  const cx = new THREE.Mesh(new THREE.BoxGeometry(17.6, 14, 88), [0, 0, 1, 1, 1, 1].map((k) => new THREE.MeshStandardMaterial(k ? { color: 0xe6e4db, roughness: .8 } : { map: tl, roughness: .8 }))); cx.position.set(0, 12, 6); N.add(cx);
  const s = new THREE.Shape(); s.moveTo(-9, -58); s.lineTo(9, -58); s.lineTo(9, 42); s.quadraticCurveTo(7, 56, 0, 62); s.quadraticCurveTo(-7, 56, -9, 42); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: false }); g.rotateX(Math.PI / 2); M.add(g, 0x1c2a4a, 0, 5.6, 0); M.caixa(18.1, .4, 100, 0xeceae2, 0, 5.4, -8);
  M.add(rb(17.4, 22, 11, .3), 0xf0efe8, 0, 16, -48); M.add(rb(19, 3.2, 7, .3), 0xf0efe8, 0, 28.4, -45); M.caixa(5.4, 11, 6, 0xf0efe8, 0, 32, -53); M.caixa(5.5, 2.2, 6.1, 0x1c2a4a, 0, 36.6, -53); M.tubo(V(0, 30, -45), V(0, 42, -45), .3, 0xf0efe8); M.caixa(6, .25, .25, 0xf0efe8, 0, 38, -45); for (let z = -30; z < 48; z += 9) for (const x of [-5.5, 5.5]) { M.cil(.9, .9, 2.2, 0xf4f3ec, x, 20.2, z, 0, 0, 0, 8); M.cil(1.4, 1.4, .5, 0xf4f3ec, x, 21.4, z, 0, 0, 0, 8); } M.tubo(V(0, 5, 56), V(0, 17, 53), .3, 0xf0efe8); M.tubo(V(0, 19, 8), V(7, 34, 20), .28, 0xe9e7de);
  N.add(M.malha(ACO, false)); const v = new Montador(); v.caixa(19.1, 1.3, 6, 0xffffff, 0, 28.8, -44.9); v.caixa(18, 1.3, 7.1, 0xffffff, 0, 28.8, -45); for (let y = 9; y < 26; y += 3.2) v.caixa(17.5, .8, 8, 0xffffff, 0, y, -48); N.add(v.malha(VIDRO, false)); N.position.set(-232, 0, 106); N.rotation.y = Math.PI / 2; N.scale.setScalar(.92); G.add(N); G.add(F.malha(LISO, false));
  return G;
}
// píer do terminal de petróleo: passarela sobre estacas e dolfins
export function criaPier() {
  const G = new THREE.Group(), M = new Montador(); M.caixa(7, 1, 600, 0xb9b3a6, 560, 6.5, 275); for (const s of [-1, 1]) M.caixa(.5, .5, 600, 0x8a9299, 560 + s * 2.4, 7.4, 275); M.caixa(1.2, .7, 600, 0x77808a, 561, 7.5, 275);
  for (let z = -10; z < 575; z += 22) for (const s of [-1, 1]) M.cil(.7, .7, 7.5, 0x6d675e, 560 + s * 2.6, 2.6, z, 0, 0, 0, 7); M.caixa(70, 1.4, 20, 0xb9b3a6, 560, 6.6, 570); for (const x of [-30, -15, 0, 15, 30]) for (const z of [563, 577]) M.cil(1, 1, 7.5, 0x6d675e, 560 + x, 2.6, z, 0, 0, 0, 7);
  for (const x of [-90, -55, 55, 90]) { M.caixa(9, 3, 9, 0xb9b3a6, 560 + x, 5.6, 566); for (const a of [-3, 3]) for (const b of [-3, 3]) M.cil(.6, .6, 6, 0x6d675e, 560 + x + a, 2, 566 + b, 0, 0, 0, 6); } for (const x of [-9, -3, 3, 9]) { M.cil(.5, .7, 11, 0xd9722b, 560 + x, 12.5, 575); M.tubo(V(560 + x, 18, 575), V(560 + x, 13, 586), .4, 0xd9722b); } M.caixa(8, 5, 7, 0xeeeee8, 545, 9.8, 566); for (const x of [-32, 32]) M.cil(.2, .3, 20, 0x8a9299, 560 + x, 17, 564);
  G.add(M.malha(LISO, false)); return G;
}
