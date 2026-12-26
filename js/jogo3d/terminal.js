// Terminais: flutuante, pontes de acesso, ruas, prédios e vegetação
import { THREE, V, Montador, matAco, LISO, VIDRO, texTela, manchas, granulado, placa, rnd, clamp } from "./base.js";
import { pessoa, coneGeo } from "./balsas.js";
export const Y_RUA = 2.15, Y_CONV = 1.5, Z_FLUT0 = 12, Z_FLUT1 = 40, L_FLUT = 34;
const ACO = matAco({ ferrugem: .3 }), AM = 0xf2bf16, AZ = 0x2050b4;

let txFolha = null, matFolha = null;
function folhas() {
  if (matFolha) return matFolha;
  txFolha = texTela(256, 256, (g) => { g.clearRect(0, 0, 256, 256); for (let i = 0; i < 300; i++) { const a = rnd(0, 6.28), r = Math.sqrt(rnd()) * 108, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = rnd(13, 27), k = i / 300; g.save(); g.translate(x, y); g.rotate(rnd(0, 6.28)); const v = rnd(.6, 1.1) * (.6 + k * .55); g.fillStyle = `rgb(${70 * v | 0},${112 * v | 0},${36 * v | 0})`; g.beginPath(); g.ellipse(0, 0, l * .36, l * .62, 0, 0, 7); g.fill(); g.strokeStyle = `rgba(190,215,120,${.25 * k})`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -l * .5); g.lineTo(0, l * .5); g.stroke(); g.restore(); } });
  matFolha = new THREE.MeshStandardMaterial({ map: txFolha, alphaTest: .42, side: THREE.DoubleSide, roughness: .85, metalness: 0, vertexColors: true }); return matFolha;
}
function copaGeo(n, achat) {   // copa irregular: vários tufos de folhas com normais arredondadas
  const p = [], N = [], uv = [], c = [], a = V(), b = V(), q = V(), T = [[0, .30, 0, .62]]; for (let k = 0; k < 7; k++) { const f = k * 2.4 + rnd(-.3, .3), r = rnd(.42, .60); T.push([Math.cos(f) * r, rnd(-.30, .22), Math.sin(f) * r, rnd(.34, .50)]); }
  for (let i = 0; i < n; i++) {
    const t = T[i % T.length], y = 1 - 2 * (((i * .61803) % 1)), f = i * 2.39996, r = Math.sqrt(1 - y * y), d = V(Math.cos(f) * r, y, Math.sin(f) * r), o = V(t[0], t[1], t[2]).addScaledVector(d, t[3] * rnd(.7, 1)); o.y *= achat; const nn = o.clone().normalize().add(d.multiplyScalar(.8)).add(V(0, .3, 0)).normalize();
    a.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).cross(nn).normalize(); b.crossVectors(nn, a); const s = rnd(.26, .40) * (n < 50 ? 1.35 : 1), k = clamp(.62 + .42 * o.y / achat + rnd(-.12, .12) - (.7 - o.length()) * .35, .28, 1.12);
    const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => q.copy(o).addScaledVector(a, x * s).addScaledVector(b, z * s).clone());
    for (const j of [0, 1, 2, 0, 2, 3]) { p.push(v[j].x, v[j].y, v[j].z); N.push(nn.x, nn.y, nn.z); uv.push([0, 1, 1, 0][j], [0, 0, 1, 1][j]); c.push(k, k, k * .94); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function lote(G, geo, mat, L, sombra, cores, cel = 110) {   // lotes por região, para a câmera descartar o que não vê
  const R = new Map(), c = new THREE.Color(); L.forEach((o, i) => { const k = Math.floor(o[0] / cel) + "," + Math.floor(o[2] / cel); if (!R.has(k)) R.set(k, []); R.get(k).push([o, i]); });
  for (const l of R.values()) { const m = new THREE.InstancedMesh(geo, mat, l.length); let per = false; l.forEach(([o, i], j) => { m.setMatrixAt(j, _m.compose(V(o[0], o[1], o[2]), _q.setFromEuler(_e.set(0, o[4] ?? (o[4] = rnd(0, 6.28)), 0)), V(o[3], o[5] ?? o[3], o[3]))); if (cores) m.setColorAt(j, c.set(cores[i % cores.length])); if (Math.abs(o[0]) < 90 && o[2] > -120) per = true; }); m.castShadow = sombra && per; m.receiveShadow = sombra; m.computeBoundingSphere(); G.add(m); }
}
let matFronde = null;
function palmeiraGeo() {
  const M = new Montador(); for (let i = 0; i < 6; i++) M.cil(.13 - i * .008, .145 - i * .008, 1.25, i % 2 ? 0x9b8d78 : 0x8d7f6b, Math.sin(i * .25) * .22, .6 + i * 1.2, 0, 0, 0, 0, 8);
  matFronde ||= new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .7, alphaTest: .4, map: texTela(256, 512, (g) => { g.clearRect(0, 0, 256, 512); for (let i = 0; i < 74; i++) { const t = i / 74, y = 505 - t * 480, l = (26 + 100 * Math.sin(Math.PI * Math.min(1, .16 + t * .9))) * (1 - t * .25); for (const s of [-1, 1]) { const v = rnd(.75, 1.15); g.strokeStyle = `rgb(${92 * v | 0},${134 * v | 0},${44 * v | 0})`; g.lineWidth = 7.5 - t * 3; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * l * .5, y - 12, 128 + s * l, y - 34 - rnd(0, 10)); g.stroke(); } } g.strokeStyle = "#a9a85a"; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 26); g.stroke(); }) });
  const p = [], uv = [], ix = [], x0 = Math.sin(1.25) * .22; for (let k = 0; k < 15; k++) { const a = k * 2.4, inc = .95 - (k % 5) * .32, b = p.length / 3; for (let j = 0; j <= 6; j++) { const t = j / 6, r = Math.cos(inc * (1 - t * .6)) * t * 2.9, y = 7.2 + Math.sin(inc) * t * 2.2 - t * t * 1.9; for (const s of [-1, 0, 1]) { p.push(x0 + Math.cos(a) * r - Math.sin(a) * s * .62, y - Math.abs(s) * .22, Math.sin(a) * r + Math.cos(a) * s * .62); uv.push((s + 1) / 2, t); } } for (let j = 0; j < 6; j++) for (const s of [0, 1]) { const q = b + j * 3 + s; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return [M.geo(), g];
}
const texRua = () => texTela(1024, 1024, (g, w, h) => { g.fillStyle = "#97928a"; g.fillRect(0, 0, w, h); manchas(g, w, h, 120, ["120,115,108", "176,170,160", "96,90,84"], 40, 200, .28); g.lineWidth = 1.4; for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 32) { const v = 130 + rnd(-26, 24) | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 12},.42)`; g.fillRect(x + (y / 16 % 2) * 16, y, 30, 14); } manchas(g, w, h, 26, ["48,44,40"], 10, 60, .24); granulado(g, w, h, 18); }, true);
const texFlut = () => texTela(1024, 512, (g, w, h) => { g.fillStyle = "#bdb4a6"; g.fillRect(0, 0, w, h); manchas(g, w, h, 60, ["214,208,196"], 60, 210, .5); g.fillStyle = "rgba(92,78,74,.55)"; g.fillRect(w * .28, 0, w * .44, h); manchas(g, w, h, 150, ["104,84,72", "128,100,80", "84,72,70", "150,122,96"], 20, 130, .34); g.strokeStyle = "rgba(60,46,40,.4)"; g.lineWidth = 1.6; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 85) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(40,34,32,${rnd(.05, .22)})`; g.lineWidth = rnd(3, 9); const x = rnd(w * .3, w * .7); g.beginPath(); g.moveTo(x, rnd(0, h)); g.quadraticCurveTo(x + rnd(-50, 50), h / 2, x + rnd(-80, 80), rnd(0, h)); g.stroke(); } granulado(g, w, h, 22); });
const texChao = (ib) => texTela(1024, 1024, (g, w, h) => { g.fillStyle = ib ? "#5d7a3a" : "#6c7f45"; g.fillRect(0, 0, w, h); manchas(g, w, h, 260, ["74,102,44", "112,132,66", "92,116,52", "134,126,90"], 20, 130, .4); granulado(g, w, h, 34); }, true);

export function criaTerminal(kind, leve) {
  const G = new THREE.Group(), ib = kind === "ib", M = new Montador(), F = new Montador();
  // chão, orla e rua
  const tc = texChao(ib); tc.repeat.set(70, 40); const chao = new THREE.Mesh(new THREE.PlaneGeometry(2600, 900), new THREE.MeshStandardMaterial({ map: tc, roughness: 1 })); chao.rotation.x = -Math.PI / 2; chao.position.set(0, Y_RUA - .06, -450); chao.receiveShadow = true; G.add(chao);
  F.caixa(2600, 4, 1.2, 0x7d766b, 0, Y_RUA - 2.05, -.2);
  const tr = texRua(); tr.repeat.set(3, 40); const rua = new THREE.Mesh(new THREE.PlaneGeometry(18, 270), new THREE.MeshStandardMaterial({ map: tr, roughness: .93 })); rua.rotation.x = -Math.PI / 2; rua.position.set(0, Y_RUA, -135); rua.receiveShadow = true; G.add(rua);
  const tr2 = tr.clone(); tr2.repeat.set(10, 5); const pat = new THREE.Mesh(new THREE.PlaneGeometry(64, 34), new THREE.MeshStandardMaterial({ map: tr2, color: 0xe3ddd2, roughness: .95 })); pat.rotation.x = -Math.PI / 2; pat.position.set(ib ? 10 : -14, Y_RUA - .02, -17); pat.receiveShadow = true; G.add(pat);
  for (const s of [-1, 1]) { F.caixa(.3, .18, 236, 0xbcb7ad, s * 9.1, Y_RUA + .06, -152); F.caixa(2.0, .10, 236, 0xa9a49a, s * 10.2, Y_RUA + .04, -152); }
  for (let z = -264; z < -4; z += 7) { F.caixa(.14, .012, 3, 0xece9e0, -5.1, Y_RUA + .008, z); F.caixa(.14, .012, 3, 0xece9e0, 5.1, Y_RUA + .008, z); }
  F.caixa(1.1, .22, 216, 0x8f8a80, 0, Y_RUA + .08, -152); F.caixa(.9, .1, 215, 0x567a30, 0, Y_RUA + .18, -152);
  for (let i = 0; i < 9; i++) { F.caixa(.5, .012, 3.2, 0xf1eee6, -8 + i * 2, Y_RUA + .01, -34); }

  // pontes de acesso (réguas de aço e guarda amarela)
  const inc = Math.atan2(Y_RUA - Y_CONV, 13);
  for (const x of [-3.1, 3.1]) { M.caixa(5.0, .3, 13.4, 0x6f665c, x, (Y_RUA + Y_CONV) / 2 - .16, 6, inc); for (let i = 0; i < 24; i++) { const z = -.3 + i * .54; M.caixa(4.8, .05, .16, 0x9a8f80, x, Y_RUA + (Y_CONV - Y_RUA) * clamp((z + .5) / 13, 0, 1) + .012, z, inc); } }
  for (const x of [-5.75, -.35, .35, 5.75]) { const a = V(x, Y_RUA, -.6), b = V(x, Y_CONV, 12.6); M.guarda(a, b, .72, AM, 1.6, .06); M.tubo(a, b, .10, AM); }
  F.cil(.05, .05, 2.4, 0x6c7076, 0, Y_RUA + 1.2, -.8); F.cil(.34, .34, .04, 0xf2f2f0, 0, Y_RUA + 2.4, -.8, Math.PI / 2, 0, 0, 24); F.cil(.27, .27, .05, 0x2b57b8, 0, Y_RUA + 2.4, -.8, Math.PI / 2, 0, 0, 24);
  // flutuante
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(L_FLUT * 2, Z_FLUT1 - Z_FLUT0), new THREE.MeshStandardMaterial({ map: texFlut(), roughness: .92 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, Y_CONV + .012, (Z_FLUT0 + Z_FLUT1) / 2); fl.receiveShadow = true; G.add(fl);
  M.caixa(L_FLUT * 2, 2.6, Z_FLUT1 - Z_FLUT0, 0x1c1714, 0, Y_CONV - 1.31, (Z_FLUT0 + Z_FLUT1) / 2); M.caixa(L_FLUT * 2 + .2, .22, .5, AM, 0, Y_CONV - .06, Z_FLUT1 - .2); for (const s of [-1, 1]) M.caixa(.5, .22, Z_FLUT1 - Z_FLUT0, AM, s * L_FLUT, Y_CONV - .04, (Z_FLUT0 + Z_FLUT1) / 2);
  for (const x of [-31, -22, -11, 11, 22, 31]) { M.cil(.2, .24, .55, AM, x, Y_CONV + .28, Z_FLUT1 - 1); M.caixa(.8, .12, .16, 0x3a3027, x, Y_CONV + .5, Z_FLUT1 - 1); }
  for (const [a, b] of [[-32, -7], [7, 32]]) M.guarda(V(a, Y_CONV, Z_FLUT0 + .4), V(b, Y_CONV, Z_FLUT0 + .4), 1.0, AM, 2, .05);
  for (const x of [-15, 15]) { M.caixa(4.4, 3, 4, 0x8c8a84, x, Y_CONV - .4, 7.5); M.caixa(3.0, 1.2, 2.6, 0x5b93b8, x, Y_CONV + 1.6, 7.5); for (let i = 0; i < 6; i++) M.caixa(.5, .5, .06, i % 2 ? AM : 0x15161a, x - 1.6 + i * .64, Y_CONV + .6, 9.55); }
  for (const z of [22, 25, 28]) coneGeo(F, 14, Y_CONV, z); for (const x of [-16, -14.5, -13]) coneGeo(F, x, Y_CONV, 18); for (let z = -12; z > -40; z -= 5) coneGeo(F, .0, Y_RUA + .2, z);
  // passarela de pedestres e placa
  const px = 21; M.caixa(3.2, .25, 14, 0xc9b98f, px, (Y_RUA + Y_CONV) / 2 - .05, 6, inc); for (const s of [-1, 1]) M.guarda(V(px + s * 1.6, Y_RUA, -.6), V(px + s * 1.6, Y_CONV, 12.6), 1.0, AZ, 2);
  const pv = placa("PEDESTRES  →\nCICLISTAS  →\n↑  VEÍCULOS", { fundo: "#0f6b43", tam: 62, w: 512, h: 256, lx: 2.9, ly: 1.5 }); pv.position.set(9.6, Y_RUA + 2.5, -.4); pv.rotation.y = Math.PI; G.add(pv); F.cil(.05, .05, 2.6, 0x6c7076, 8.6, Y_RUA + 1.2, -.36); F.cil(.05, .05, 2.6, 0x6c7076, 10.6, Y_RUA + 1.2, -.36);
  const pv2 = placa(ib ? "BEM-VINDO A ILHABELA" : "BEM-VINDO A SÃO SEBASTIÃO", { fundo: "#1746a0", tam: ib ? 74 : 60, w: 1024, h: 150, lx: 9, ly: 1.35 }); pv2.position.set(0, Y_RUA + 5.6, -46); G.add(pv2); const pv3 = placa(ib ? "BALSA · SÃO SEBASTIÃO" : "BALSA · ILHABELA", { fundo: "#1746a0", tam: 80, w: 1024, h: 150, lx: 9, ly: 1.35 }); pv3.position.set(0, Y_RUA + 5.6, -46.1); pv3.rotation.y = Math.PI; G.add(pv3);
  for (const s of [-1, 1]) F.cil(.10, .12, 6.4, 0x8c9196, s * 9.6, Y_RUA + 3.2, -46.05); F.caixa(19.2, .14, .14, 0x8c9196, 0, Y_RUA + 6.36, -46.05); F.caixa(19.2, .14, .14, 0x8c9196, 0, Y_RUA + 4.85, -46.05);

  // prédio branco e azul do terminal
  const bx = -23, vd = []; const ed = (w, h, d, x, y, z, cor) => F.caixa(w, h, d, cor, x, y, z);
  if (!ib) {
    ed(22, 5, 9, bx, Y_RUA + 2.5, -15, 0xe9edf2); ed(22.2, 1.1, 9.2, bx, Y_RUA + .55, -15, 0x2456b6); ed(8.4, 4.2, 8.2, bx + 7, Y_RUA + 7, -15, 0xe9edf2); ed(8.8, .3, 8.6, bx + 7, Y_RUA + 9.2, -15, 0xd4d9de); ed(22.4, .25, 9.4, bx, Y_RUA + 5.05, -15, 0x7e858c);
    vd.push([8.44, 1.5, 6.6, bx + 7, Y_RUA + 7.1, -15], [7, 1.5, 8.24, bx + 7, Y_RUA + 7.1, -15]); for (let i = 0; i < 8; i++) vd.push([.7, 1.9, 9.04, bx - 9.4 + i * 2.3, Y_RUA + 3.0, -15]); for (let i = 0; i < 6; i++) ed(.12, 1.5, 8.3, bx + 3.6 + i * 1.36, Y_RUA + 7.1, -15, 0xe9edf2);
    ed(30, .25, 10, -48, Y_RUA + 4.4, -26, 0x6c6962); for (let i = 0; i < 6; i++) ed(.25, 4.3, .25, -61 + i * 5, Y_RUA + 2.1, -22, 0x2456b6);
    ed(12, 2.6, 2.44, -47, Y_RUA + 1.3, -8, 0x8d9498); ed(12.1, .12, 2.5, -47, Y_RUA + 2.6, -8, 0x6d7478); for (let i = 0; i < 24; i++) ed(.1, 2.4, 2.5, -52.8 + i * .5, Y_RUA + 1.3, -8, 0x7d8488);
    // galpões do porto
    for (const [x, z, L] of [[-48, -120, 110], [-92, -118, 120], [-60, -240, 90]]) { ed(34, 8, L, x, Y_RUA + 4, z, 0x343a42); const n = Math.round(L / 6); for (let i = 0; i < n; i++) for (const s of [-1, 1]) F.caixa(18.2, .25, L / n + .02, i % 2 ? 0xe8eaeb : 0x868c92, x + s * 8.9, Y_RUA + 10, z - L / 2 + (i + .5) * L / n, 0, 0, -s * .245); for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(-17, 0); t.lineTo(17, 0); t.lineTo(0, 4.3); t.closePath(); F.add(new THREE.ShapeGeometry(t), 0x343a42, x, Y_RUA + 8, z + s * L / 2, 0, s > 0 ? 0 : Math.PI, 0); } }
    ed(.15, 2.4, 170, -13, Y_RUA + 1.2, -140, 0x8fa9c4);
  } else {
    ed(16, 3.8, 8, -22, Y_RUA + 1.9, -14, 0xf0ece2); vd.push([14, 1.4, 8.05, -22, Y_RUA + 2.3, -14]); for (const s of [-1, 1]) F.caixa(18.5, .28, 6.2, 0xa9502f, -22, Y_RUA + 5.05, -14 + s * 2.7, s * .42);
  }
  // tenda branca de pedestres
  const t = new THREE.ConeGeometry(8.6, 3, 4, 1); t.rotateY(Math.PI / 4); F.add(t, 0xf5f5f2, 24, Y_RUA + 5.2, -9, 0, 0, 0, V(1.15, 1, .8)); for (const x of [17, 31]) for (const z of [-13, -5]) F.cil(.1, .1, 3.8, 0x2456b6, x, Y_RUA + 1.9, z); for (let i = 0; i < 4; i++) F.caixa(9, .08, .45, 0x9b7a55, 24, Y_RUA + .5, -12 + i * 2);
  // guaritas, postes, fios
  for (const x of ib ? [13] : [-13.5, 13]) { F.caixa(2.4, 2.7, 2.4, 0xf0f1f2, x, Y_RUA + 1.35, -56); F.caixa(2.44, .9, 2.44, 0x2456b6, x, Y_RUA + .45, -56); const c = new THREE.ConeGeometry(2.3, 1, 4); c.rotateY(Math.PI / 4); F.add(c, 0x8d6a52, x, Y_RUA + 3.2, -56); vd.push([2.46, .8, 1.5, x, Y_RUA + 1.8, -56]); }
  const luz = []; for (let z = -20; z > -260; z -= 34) for (const s of [1]) { F.cil(.09, .15, 9, 0x8d8a84, s * 11.8, Y_RUA + 4.5, z); F.tubo(V(s * 11.8, Y_RUA + 8.9, z), V(s * 9.2, Y_RUA + 9.3, z), .06, 0x8d8a84); F.caixa(.7, .14, .3, 0xdedbd2, s * 9.0, Y_RUA + 9.3, z); luz.push([s * 9.0, Y_RUA + 9.2, z]); F.tubo(V(s * 11.8, Y_RUA + 8.6, z), V(s * 11.8, Y_RUA + 8.6, z - 34), .02, 0x222222, 4); F.tubo(V(s * 11.8, Y_RUA + 8.0, z), V(s * 11.8, Y_RUA + 8.0, z - 34), .02, 0x222222, 4); }
  for (const x of [-30, 30]) { F.cil(.09, .14, 8, 0x8d8a84, x, Y_CONV + 4, 14); luz.push([x, Y_CONV + 8, 14]); }
  const bul = new THREE.Mesh(new THREE.SphereGeometry(.24, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 })); const lz = new THREE.InstancedMesh(bul.geometry, bul.material, luz.length); luz.forEach((p, i) => lz.setMatrixAt(i, _m.makeTranslation(...p))); lz.visible = false; G.add(lz);
  // casario
  const nc = leve ? 60 : 150, casas = []; for (let i = 0; i < nc; i++) { const x = rnd(-560, 560), z = rnd(ib ? -110 : -330, ib ? -420 : -560); if (Math.abs(x) < 26) continue; if (!ib && x < 30 && z > -320) continue; casas.push([x, Y_RUA + (ib ? Math.max(0, -z - 130) * .13 : 0), z, rnd(5, 9), Math.floor(rnd(0, 4)) * 1.57 + rnd(-.2, .2), rnd(3, 6)]); }
  const cb = new THREE.BoxGeometry(1, 1, 1.2); cb.translate(0, .5, 0); lote(G, cb, new THREE.MeshStandardMaterial({ roughness: .9 }), casas, false, [0xf0ece2, 0xe3d6c0, 0xd9dde0, 0xe8c9a0, 0xf4f2ee]); const tl = new THREE.ConeGeometry(.86, .42, 4); tl.rotateY(Math.PI / 4); tl.translate(0, 1.2, 0); lote(G, tl, new THREE.MeshStandardMaterial({ roughness: .9 }), casas, false, [0xa9502f, 0xb4603c, 0x8f4329, 0x99938a]);
  if (ib) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 420, 60, 18), new THREE.MeshStandardMaterial({ map: tc, color: 0x8fae78, roughness: 1 })); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), d = p.getY(i) + 210; p.setXYZ(i, x, d * .13 + Math.sin(x * .02) * d * .03 - .4, -130 - d); } m.geometry.computeVertexNormals(); m.receiveShadow = true; G.add(m); }

  // vegetação
  const arv = [], arv2 = [], pal = [], ped = [];
  const mata = (n, x0, x1, z0, z1, a, b) => { for (let i = 0; i < n; i++) { const x = rnd(x0, x1), z = rnd(z0, z1); arv.push([x, Y_RUA + (ib && z < -130 ? (-z - 130) * .13 : 0), z, rnd(a, b)]); } };
  const q = leve ? .45 : 1;
  mata(150 * q | 0, 15, 120, -150, -26, 2.6, 4.6); mata(90 * q | 0, 36, 200, -34, -5, 2.4, 4.0); mata(130 * q | 0, 120, 560, -120, -6, 3, 5.4); mata(120 * q | 0, -560, -110, -110, -6, 3, 5.4); mata(120 * q | 0, -500, 500, -330, -170, 3.4, 6); if (ib) { mata(120 * q | 0, -110, -14, -150, -32, 2.6, 4.8); mata(240 * q | 0, -560, 560, -520, -140, 4, 7); }
  arv2.push([ib ? 40 : -21, Y_RUA, ib ? -38 : -34, 6.4], [-38, Y_RUA, -5.5, 3.4], [-13.6, Y_RUA, -7, 2.2], [15, Y_RUA, -22, 3.6], [-13, Y_RUA, -72, 3.4]); if (ib) arv2.push([-14, Y_RUA, -40, 5], [15, Y_RUA, -52, 5]);
  const cA = copaGeo(leve ? 40 : 64, .85), cB = copaGeo(leve ? 96 : 200, .62), mf = folhas(), tons = [0xffffff, 0xe4f0cc, 0xcfe0b4, 0xf4efc9, 0xbfd3a8];
  const alt = (L, k) => L.map((o) => [o[0], o[1] + o[3] * k, o[2], o[3]]); lote(G, cA, mf, alt(arv.filter((o) => !(Math.abs(o[0]) < 13)), 1.05), true, tons); lote(G, cB, mf, alt(arv2, 1.3), true, tons);
  const tg = new THREE.CylinderGeometry(.045, .075, 1.1, 7); tg.translate(0, .5, 0); lote(G, tg, new THREE.MeshStandardMaterial({ color: 0x5d4a38, roughness: 1 }), arv2.concat(arv.filter((o) => !(Math.abs(o[0]) < 13))), true);
  for (const [x, z] of [[13, -4.5], [38, -4], [-12.8, -50], [-13.6, -58], [-12.6, -64], [13.4, -64], [13, -80], [-13, -88], [-34, -30], [-70, -6], [60, -5], [90, -7], [-100, -6]]) pal.push([x, Y_RUA, z, rnd(.9, 1.35)]); if (ib) for (let i = 0; i < 26; i++) pal.push([rnd(-260, 260), Y_RUA, rnd(-14, -4), rnd(.8, 1.4)]);
  const [pt, pf] = palmeiraGeo(), pl = pal.filter((p) => Math.abs(p[0]) > 11); const rot = pl.map(() => rnd(0, 6.28)); pl.forEach((p, i) => { p[4] = rot[i]; }); lote(G, pt, LISO, pl, true); lote(G, pf, matFronde, pl, true);
  const pg = new THREE.IcosahedronGeometry(1, 1), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const k = 1 + .22 * Math.sin(pp.getX(i) * 5 + pp.getY(i) * 7 + pp.getZ(i) * 3); pp.setXYZ(i, pp.getX(i) * k, pp.getY(i) * k * .7, pp.getZ(i) * k); } pg.computeVertexNormals();
  for (let i = 0; i < (leve ? 160 : 420); i++) { const x = rnd(-420, 420); if (Math.abs(x) < 7.5 || (x > 18 && x < 24) || Math.abs(Math.abs(x) - 15) < 3) continue; ped.push([x, rnd(-.2, 1.2), rnd(.3, 3.4), rnd(.6, 1.7)]); } lote(G, pg, new THREE.MeshStandardMaterial({ roughness: .95 }), ped, true, [0x6f685f, 0x877e72, 0x5a544d, 0x948b7d]);
  if (ib) { F.caixa(2600, .5, 6, 0xd9c79c, 0, .1, 3); }
  // vidros
  const vm = new Montador(); vd.forEach((o) => vm.caixa(o[0], o[1], o[2], 0xffffff, o[3], o[4], o[5])); const vv = vm.malha(VIDRO, false); G.add(vv);
  G.add(M.malha(ACO)); G.add(F.malha(LISO));
  // equipe
  const eq = []; for (const [x, z, h] of [[-8.6, 24, 1.2], [8.2, 32, -1.2], [-7.0, 2, 1.5]]) { const p = pessoa({ camisa: 0xf0f1ee, calca: 0x2b2f38, capacete: 0x1fa66a, colete: true }); p.G.position.set(x, z < 3 ? Y_RUA : Y_CONV, z); p.G.rotation.y = h; G.add(p.G); eq.push(p); }
  for (const [x, z, c] of [[22, -8, 0xd0452f], [23.2, -7.4, 0x3f7fc4], [25, -9, 0xf0c94a], [21, 4, 0x9b59b6]]) { const p = pessoa({ camisa: c, calca: 0x39445c, bermuda: true, pele: [0xb98563, 0x8a5a3c, 0xd9a47f][Math.floor(rnd(0, 3))] }); p.G.position.set(x, Y_RUA - (z > 0 ? .25 : 0), z); p.G.rotation.y = rnd(0, 6); G.add(p.G); }
  return { G, eq, luzes: lz, kind };
}
export function alturaChao(z) {   // no referencial do terminal
  if (z <= -.5) return Y_RUA; if (z >= Z_FLUT0 + .5) return Y_CONV; return Y_RUA + (Y_CONV - Y_RUA) * (z + .5) / 13;
}
