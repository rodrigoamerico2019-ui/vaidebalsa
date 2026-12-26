// Capitão da Balsa 3D — VAIDEBALSA. Dois modos: capitão (cabine da FB-29) e motorista (fila, embarque, travessia, desembarque)
import { THREE, V, clamp, lerp, rnd, passo as suav, Montador, LISO } from "./base.js";
import { criaAmbiente, criaEsteira, CLIMAS } from "./ambiente.js";
import { caminhos } from "./caminhos.js";
import { criaCinema } from "./cinema.js";
import { criaFrota, motoGeo, CORES, DIM, luzCarro, cuboCarro, coatCarro } from "./carros.js";
import { criaInterior } from "./interior.js";
import { criaFB29, criaFB25, criaChata, criaPetroleiro, pessoa } from "./balsas.js";
import { criaLanchaConsole, criaLanchaCabine, criaTraineira, criaVeleiroReal, criaCatamaraReal, criaPassageiros, criaRebocador, ESPUMA } from "./barcos.js";
import { criaTerminal, alturaChao, Y_CONV, Y_RUA } from "./terminal.js";

const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search);
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const movel = matchMedia("(pointer:coarse)").matches || innerWidth < 760, leve = Q.get("q") === "leve" || (movel && Q.get("q") !== "alta");
const D = 1000, ATR = 68, RUMO = D - ATR, VMAX = 10, NOS = 1.1;

let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $("tela"), antialias: true, powerPreference: "high-performance" }); } catch (e) { $("carrega").innerHTML = '<p>Este aparelho não abre jogos em 3D.</p><a class="b sol" href="jogo-classico.html">Jogar a versão leve</a>'; throw e; }
let pr = Math.min(devicePixelRatio || 1, leve ? 1.5 : 1.75); renderer.setPixelRatio(pr); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .12, 7000); cam.rotation.order = "YXZ"; cena.add(cam);
const amb = criaAmbiente(cena, renderer, leve); amb.D = D;
const cine = criaCinema(renderer, leve), rtK = new THREE.WebGLCubeRenderTarget(leve ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), camK = new THREE.CubeCamera(.6, 6000, rtK); cena.add(camK); cuboCarro.value = rtK.texture; let faceK = 0;
import { criaSom } from "./som.js"; const som = criaSom();

// ---------- mundo ----------
const FB = criaFB29(), F25 = criaFB25(), CH = criaChata(), CAT = criaCatamaraReal(), PAS = criaPassageiros(), PET = criaPetroleiro(), PET2 = criaPetroleiro(0x1d2430);
for (const o of [FB, F25, CH, CAT, PAS]) { o.G.rotation.order = "YXZ"; cena.add(o.G); }
const TERM = { ss: criaTerminal("ss", leve), ib: criaTerminal("ib", leve) }; cena.add(TERM.ss.G, TERM.ib.G); amb.faixas.push(TERM.ss.faixa, TERM.ib.faixa);
PET.G.position.set(575, 0, 606); PET.G.rotation.y = -Math.PI / 2; PET2.G.position.set(1150, 0, 470); PET2.G.rotation.y = 1.62; TERM.ss.G.add(PET.G, PET2.G); { const r = criaRebocador(), q = criaRebocador(); r.G.position.set(418, 0, 640); r.G.rotation.y = 2.2; q.G.position.set(700, 0, 650); q.G.rotation.y = -2.6; TERM.ss.G.add(r.G, q.G); }
const frota = criaFrota(cena, 110, leve);
const lanchas = [criaLanchaCabine(), criaLanchaConsole({ dois: true, faixa: 0x1f4f8f }), criaVeleiroReal(), criaLanchaConsole({ faixa: 0xd8dde1, cor: 0xf6f7f8, toldo: 0x24497a, fundo: 0x7a1f24, gente: 0x2c8f6b }), criaTraineira()]; lanchas.forEach((l) => { l.G.rotation.order = "YXZ"; cena.add(l.G); });
const est = { fb: criaEsteira(cena, 13, 40), f25: criaEsteira(cena, 16, 34), ch: criaEsteira(cena, 13, 34), cat: criaEsteira(cena, 6, 22), pas: criaEsteira(cena, 4.6, 18), l: lanchas.map((l) => criaEsteira(cena, l.B * .95, l.bg ? 15 : 9)) };
// motos e gente a bordo
{ const cs = [0xb01219, 0x17191c, 0x1d3d78, 0xe9ebec, 0x17191c, 0xf0561a]; const M = new Montador(), e = new THREE.Matrix4(); cs.concat(cs).forEach((c, i) => { const g = motoGeo(c).geo(); e.makeRotationY(.5).setPosition(6.55, .02, 12 - i * 1.75); M.addM(g, null, e); }); FB.G.add(M.malha(LISO)); }
const pax = []; for (const [x, z, h, c] of [[2.6, 24.6, 0, 0xc8342c], [1.6, 24.9, .3, 0xf0f0ec], [-.2, 24.7, -.2, 0x3f7fc4], [5.6, 17, 1.4, 0xf0c94a], [5.7, 15.6, 1.8, 0x2c8f6b], [-2.7, 24.6, .1, 0x8e5bb0]]) { const p = pessoa({ camisa: c, calca: 0x32405a, bermuda: true, pele: [0xb98563, 0x8a5a3c, 0xd9a47f][pax.length % 3], cabelo: [0x2a1c14, 0x5a3a20, 0x15110f][pax.length % 3] }); p.G.position.set(x, .02, z); p.G.rotation.y = h; FB.G.add(p.G); pax.push(p); }
const paxCasa = pax.map((p) => p.G.position.clone()); const paxLado = (v) => pax.forEach((p, i) => { v ? p.G.position.set(5.75, .02, 19.5 - i * 1.5) : p.G.position.copy(paxCasa[i]); p.G.visible = true; });
const maru = pessoa({ camisa: 0xf1f2ee, calca: 0x2b2f38, capacete: 0x1fa66a, colete: true, luva: 0xf0561a }); cena.add(maru.G);
// fumaça das chaminés
const txF = new THREE.CanvasTexture((() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(40,40,42,.55)"); r.addColorStop(1, "rgba(40,40,42,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; })());
const fum = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: txF, transparent: true, depthWrite: false })); s.visible = false; cena.add(s); fum.push({ s, t: 9 }); } let fumI = 0, fumT = 0;
// guia no chão
const guia = new THREE.Group(); { const sh = new THREE.Shape(); sh.moveTo(-.9, -.4); sh.lineTo(0, .5); sh.lineTo(.9, -.4); sh.lineTo(.9, -.9); sh.lineTo(0, 0); sh.lineTo(-.9, -.9); sh.closePath(); const g = new THREE.ShapeGeometry(sh); g.rotateX(Math.PI / 2); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x27d3ff, transparent: true, opacity: .7, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.renderOrder = 4; guia.add(m); } }
const vaga = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.8).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float t;void main(){vec2 p=min(v,1.-v)*vec2(2.2,4.8);float b=1.-smoothstep(.06,.13,min(p.x,p.y));gl_FragColor=vec4(1.,.76,.03,b*.95+.16+.10*sin(t*4.));}" })); vaga.renderOrder = 4; cena.add(guia, vaga); guia.visible = vaga.visible = false;
const INT = criaInterior(leve); cena.add(INT.G); INT.G.visible = false;
const rtE = new THREE.WebGLRenderTarget(256, 72, { colorSpace: THREE.SRGBColorSpace }), camE = new THREE.PerspectiveCamera(17, 3.55, 1.5, 7000); if (!leve) INT.espelha(rtE.texture); else INT.espelhaCubo(cuboCarro);

// ---------- estado ----------
const S = { modo: "menu", fase: "menu", origem: "ss", ajuda: true, calmo: false, clima: "dia", mar: .3, t: 0, tf: 0, pts: 0, itens: [], cam: 0, pausa: false, vel: 1, buz: 0, avisos: {} };
const b = { x: 0, z: ATR, h: 0, v: 0, w: 0, alav: 0, leme: 0, rol: 0, arf: 0 };
const C = { x: 0, z: 0, h: 0, v: 0, est: 0, on: true, tipo: "hatch", cor: 0xb01219, c: null, bordo: false };
const pe = { on: false, x: 0, z: 0, h: 0, v: 0 }, olhar = { y: 0, p: 0, tq: 0 }, T = { esq: 0, dir: 0, gas: 0, re: 0 };
let carros = [], npc = {}, slot = null, terra = {}, tDica = 0;
const nome = (k) => k === "ss" ? "São Sebastião" : "Ilhabela", dest = () => S.origem === "ss" ? "ib" : "ss";

function aviso(t, tipo = "", d = 2.6) { const a = $("aviso"); a.textContent = t; a.className = "ver " + tipo; S.tAv = S.t0 + d; if (tipo) som.toque(tipo === "bom"); }
function obj(t, s = "") { if ($("obj-t").textContent !== t) $("obj-t").textContent = t; if ($("obj-s").textContent !== s) $("obj-s").textContent = s; }
function pt(t, n) { S.pts += n; S.itens.push([t, n]); const e = document.createElement("span"); e.className = "pop " + (n < 0 ? "neg" : ""); e.textContent = (n > 0 ? "+" : "") + n; $("pops").append(e); setTimeout(() => e.remove(), 1500); }
function uma(k, f) { if (!S.avisos[k]) { S.avisos[k] = 1; f(); } }
function acao(t, fn) { const e = $("b-acao"); e.hidden = !t; if (t) { if (e.textContent !== t) e.textContent = t; S.acao = fn; } }

// ---------- montagem da viagem ----------
const vagas = () => { const l = []; for (let r = 0; r < 8; r++) FB.faixas.forEach((x, f) => l.push({ x, f, r, z: FB.frente - 2.4 - r * 5.75 })); return l; };
function posicionaTerminais() { terra = { a: TERM[S.origem], b: TERM[dest()] }; terra.a.G.position.set(0, 0, 0); terra.a.G.rotation.y = 0; terra.b.G.position.set(0, 0, D); terra.b.G.rotation.y = Math.PI; amb.orientar(S.origem, D); terra.a.G.updateMatrixWorld(true); terra.b.G.updateMatrixWorld(true); }
function carga(o, n, falha = .08) { for (let r = 0; r < n; r++) for (const x of o.faixas) if (Math.random() > falha) { const c = frota.sorteia(o.G, true); c.x = x; c.z = o.frente - 2.4 - r * 5.75; c.h = 0; c.carga = o; } }
function prepara() {
  frota.limpa(); carros = []; posicionaTerminais(); amb.aplicar(S.clima, S.mar); for (const k in TERM) { const n = S.clima === "noite", L = TERM[k].luzes; L.material.color.set(0xffe2a8).multiplyScalar(n ? 7 : 2.5); L.userData.poca.opacity = n ? .36 : .08; } farol.intensity = S.clima === "noite" ? 32 : S.clima === "chuva" ? 60 : 0; farol.visible = !leve && farol.intensity > 0; for (const k in TERM) TERM[k].luzes.visible = S.clima === "noite" || S.clima === "tarde";
  Object.assign(b, { x: 0, z: ATR, h: 0, v: 0, w: 0, alav: 0, leme: 0, rol: 0, arf: 0 });
  carga(F25, 10); carga(CH, 6);
  npc = { f25: { c: 37, l2: 10, x: 105, z: D - 260, h: Math.PI, v: 5.2 }, ch: { c: 24, l2: 13, x: -95, z: 300, h: 0, v: 4.4 }, cat: { c: 14, l2: 4.4, x: -260, z: 520, h: 1.25, v: 6 }, pas: { c: 9, l2: 3, x: 175, z: 215, h: -.16, v: 4.6 } };
  { const k = { noite: .13, tarde: .85, chuva: .82 }[S.clima] || 1; ESPUMA.color.setScalar(k); for (const e of [est.fb, est.f25, est.ch, est.cat, est.pas, ...est.l]) e.malha.material.uniforms.luz.value = k; }
  const n = S.calmo ? 3 : 5; lanchas.forEach((l, i) => { l.on = i < n; l.G.visible = l.on; const s = i % 2 ? 1 : -1; const h = -s * (Math.PI / 2) + (i - 1.5) * .09; Object.assign(l, { x: s * (150 + i * 36), z: 310 + i * 108, h, ha: h, g: 0, v: [7, 7.6, 3, 8.6, 3.4][i], esp: 0, perto: 0, bateu: 0, av: 0 }); });
  for (const k in est) (Array.isArray(est[k]) ? est[k] : [est[k]]).forEach((e) => e.limpar()); poeBarcos(0);
  // filas de carros parados nas ruas
  for (const [k, lado] of [[S.origem, 1], [dest(), -1]]) { const w = caminhos(k), v = w.fila || w.entrada, lat = w.fila ? [2.4, -2.4] : [3.5], d0 = w.fila ? 31 : 48; for (let i = 0; i < (leve ? 16 : 34); i++) { const c = frota.sorteia(null), p = v.pos(d0 + Math.floor(i / lat.length) * 7.5 + (i % 2) * 1.4, lat[i % lat.length] + rnd(-.18, .18)); c.x = lado * p.x; c.z = lado > 0 ? p.z : D - p.z; c.h = p.h + (lado > 0 ? 0 : Math.PI); c.y = Y_RUA + .03; c.fixo = true; frota.desenha(c); }
    if (lado < 0 || S.modo !== "motorista") for (let i = 0; i < (leve ? 8 : 16); i++) { const c = frota.sorteia(null), p = w.entrada.pos(26 + i * 7.6); c.x = lado * p.x; c.z = lado > 0 ? p.z : D - p.z; c.h = p.h + (lado > 0 ? 0 : Math.PI); c.y = Y_RUA + .03; c.fixo = true; frota.desenha(c); } }
  S.pts = 0; S.itens = []; S.avisos = {}; S.tf = 0; S.tv = 0; S.batidas = 0; S.vel = 1; pe.on = false; olhar.y = olhar.p = 0; S.cam = 0; acao(null); $("pops").textContent = "";
}
function iniciaCapitao() {
  S.modo = "capitao"; prepara(); carga(FB, 7, .06); S.fase = "partida"; C.c = null; INT.G.visible = false; paxLado(false);
  obj("Tudo pronto a bordo", `Destino: ${nome(dest())}. Toque em Soltar amarras.`); acao("⚓ Soltar amarras", () => { S.fase = "mar"; S.tf = 0; acao(null); som.buzina("balsa", S.calmo); aviso("Boa viagem, capitão!", "bom"); });
  painel("capitao"); ui(true);
}
function iniciaMotorista() {
  S.modo = "motorista"; prepara(); S.fase = "fila"; paxLado(false);
  const L = vagas(), fx = 1 + Math.floor(Math.random() * 2), r = Math.floor(Math.random() * 3); slot = L.find((s) => s.f === fx && s.r === r);
  const livres = L.filter((s) => !(s.f === fx && s.r >= r)), aFrente = livres.slice(-(S.calmo ? 5 : 7)), ja = livres.slice(0, livres.length - aFrente.length);
  for (const s of ja) { const c = frota.sorteia(FB.G, true); c.x = s.x; c.z = s.z; c.y = 0; c.slot = s; c.est = "bordo"; carros.push(c); }
  aFrente.forEach((s, i) => { const c = frota.sorteia(null, true); poeNaVia(c, -40 - i * 7.6, () => -3.1); c.y = Y_RUA; c.slot = s; c.est = "fila"; c.lib = 1.5 + i * 2.1; carros.push(c); });
  poeNaVia(C, -40 - aFrente.length * 7.6 - 1, () => -3.1); Object.assign(C, { v: 0, est: 0, on: true, bordo: false, bat: 0 });
  C.c = frota.novo(C.tipo, C.cor, null); C.c.jog = true;
  L.filter((s) => s.f === fx && s.r > r).slice(0, 5).forEach((s, i) => { const c = frota.sorteia(null, true); poeNaVia(c, C.s - 8 - i * 7.6, () => -3.1); c.y = Y_RUA; c.slot = s; c.est = "atras"; c.lib = 1e9; carros.push(c); });
  for (let i = 5; i < 20; i++) { const c = frota.sorteia(null); poeNaVia(c, C.s - 8 - i * 7.6, () => -3.1); c.y = Y_RUA + .03; c.fixo = true; frota.desenha(c); }
  INT.troca(C.tipo); obj("Siga o carro da frente", "Segure ACELERA para andar. Solte para frear."); painel("motorista"); ui(true);
}
const emPe = matchMedia("(orientation:portrait)"); let ficaEmPe = false;
function gira() { const v = movel && emPe.matches && !ficaEmPe && S.modo !== "menu" && S.fase !== "fim"; S.gira = v; $("gira").hidden = !v; if (v) for (const k in T) T[k] = 0; }
emPe.addEventListener("change", () => { ajusta(); gira(); });
async function deita() { if (!matchMedia("(pointer:coarse)").matches || !emPe.matches || ficaEmPe) return; try { await document.documentElement.requestFullscreen({ navigationUI: "hide" }); await screen.orientation.lock("landscape"); } catch (e) {} }
function ui(jogando) { setTimeout(gira, 0); $("menu").hidden = jogando; $("fim").hidden = true; $("hud").hidden = !jogando; document.body.classList.toggle("jogando", jogando); }
function painel(m) { $("p-cap").hidden = m !== "capitao"; $("p-mot").hidden = m !== "motorista"; camBotao(); }
const CAMS = { capitao: ["Cabine", "Atrás", "Drone"], motorista: ["Dentro", "Atrás", "Drone"] };
function camBotao() { const l = CAMS[S.modo]; if (l) $("b-cam").querySelector("b").textContent = l[S.cam % l.length]; }

// ---------- barcos ----------
function poe(o, n, y, dt, amp = 1) { const w = amb.alturaOnda(n.x, n.z, S.t) * amp, s = S.mar * amp; o.G.position.set(n.x, y + w * .5, n.z); o.G.rotation.set(Math.sin(S.t * .9 + n.x) * .012 * s, n.h, Math.sin(S.t * .7 + n.z * .01) * .018 * s); }
function poeBarcos(dt) {
  const doca = b.z < ATR + .5 || b.z > RUMO - .5, k = doca ? .12 : 1;
  FB.G.position.set(b.x, Y_CONV + amb.alturaOnda(b.x, b.z, S.t) * .35 * k, b.z); FB.G.rotation.set(b.arf + Math.sin(S.t * .8) * .010 * S.mar * k, b.h, b.rol + Math.sin(S.t * .62) * .015 * S.mar * k); FB.G.updateMatrixWorld(true);
  if (!npc.f25) return;
  for (const [o, n, y, e] of [[F25, npc.f25, Y_CONV, est.f25], [CH, npc.ch, Y_CONV, est.ch], [CAT, npc.cat, .1, est.cat], [PAS, npc.pas, .05, est.pas]]) {
    n.x += Math.sin(n.h) * n.v * dt; n.z += Math.cos(n.h) * n.v * dt; if (n.z < 130 && Math.cos(n.h) < 0) { n.v = Math.max(0, n.v - dt * .5); } if (n.z > D - 130 && Math.cos(n.h) > 0) n.v = Math.max(0, n.v - dt * .5); if (n.x > 360) n.h -= dt * .1; if (n.x < -330 && Math.sin(n.h) < 0) n.h += dt * .1;
    poe(o, n, y, dt, .5); o.G.updateMatrixWorld(true); const q = o.L / 2 - 1; e.passo(dt, n.x - Math.sin(n.h) * q, n.z - Math.cos(n.h) * q, n.h, n.v);
  }
  const grandes = [b, npc.f25, npc.ch, npc.cat, npc.pas];
  lanchas.forEach((l, i) => {
    if (!l.on) return; l.esp -= dt; let v = l.v * (l.esp > 0 ? 1.6 : 1);
    if (Math.abs(l.x) > 300 && l.x * Math.sin(l.ha) > 0) {   // volta em curva aberta, mirando a frente da balsa
      const zt = clamp(b.z + 170 + Math.random() * 190, 260, D - 190); l.ha = Math.atan2(-l.x, zt - l.z); l.perto = 0; l.bateu = 0; }
    if (l.z < 235 && Math.cos(l.ha) < 0 || l.z > D - 165 && Math.cos(l.ha) > 0) l.ha = Math.PI - l.ha;
    for (const o of grandes) { const ox = l.x - o.x, oz = l.z - o.z, hc = Math.cos(o.h), hs = Math.sin(o.h), fo = ox * hs + oz * hc, so = ox * hc - oz * hs, mc = (o.c || 27), fg = Math.hypot(Math.max(0, Math.abs(fo) - mc), so) - (o.l2 || 8);
      if (fg < (o !== b ? 24 : S.modo === "capitao" ? 10 : 36)) { const k = so < 0 ? -1 : 1; l.ha = Math.atan2(hc * k + hs * Math.sign(fo) * .5, -hs * k + hc * Math.sign(fo) * .5); v = l.v; continue; }   // abre para não encostar no casco
      if (o === b && !(l.esp > 0)) { if (fg < 42 && Math.abs(fo) < mc + 4 && -(ox * Math.sin(l.h) + oz * Math.cos(l.h)) > 0) v *= .12; continue; } const dx = o.x - l.x, dz = o.z - l.z, f = dx * Math.sin(l.h) + dz * Math.cos(l.h), s = dx * Math.cos(l.h) - dz * Math.sin(l.h); if (f > 0 && f < 75 && Math.abs(s) < 34) v *= clamp((f - 34) / 45, .12, 1); }   // dá passagem
    for (const o of lanchas) if (o !== l && o.on) { const dx = o.x - l.x, dz = o.z - l.z, f = dx * Math.sin(l.h) + dz * Math.cos(l.h); const dd = Math.hypot(dx, dz); if (dd < 38) { l.ha = Math.atan2(-dx, -dz); if (f > 0) v *= .55; } else if (f > 0 && dd < 60) v *= .6; }
    l.va = l.va === undefined || !dt ? v : l.va + clamp(v - l.va, -3 * dt, 2 * dt); v = l.va;
    const d = Math.atan2(Math.sin(l.ha - l.h), Math.cos(l.ha - l.h)), w = clamp(d * .9, -1, 1) * (l.bg ? .42 : .22); l.h += w * dt; l.g += (w - l.g) * Math.min(1, dt * 2);
    l.x += Math.sin(l.h) * v * dt; l.z += Math.cos(l.h) * v * dt; poe(l, l, .05, dt, l.bg ? 1.5 : 1.2); l.G.rotation.z -= l.g * (l.bg ? .55 : .1);
    if (l.bg) { const k = clamp(v / 8, 0, 1.15); l.G.rotation.x -= .075 * k + Math.sin(S.t * 5.2 + i * 2) * .012 * k; l.G.position.y += .10 * k + Math.abs(Math.sin(S.t * 2.6 + i)) * .07 * k; l.bg.visible = k > .35; l.bg.scale.set(1, k * (.85 + .2 * Math.sin(S.t * 13 + i)), 1); }
    est.l[i].passo(dt, l.x - Math.sin(l.h) * l.L * .46, l.z - Math.cos(l.h) * l.L * .46, l.h, v);
  });
  est.fb.passo(dt, b.x - Math.sin(b.h) * 26.5 * Math.sign(b.v || 1), b.z - Math.cos(b.h) * 26.5 * Math.sign(b.v || 1), b.h, Math.abs(b.v) + (b.alav && doca ? 1 : 0));
  // fumaça
  fumT -= dt; if (fumT < 0 && (Math.abs(b.alav) > .15 || S.modo === "menu")) { fumT = .16; const f = fum[fumI++ % fum.length], p = FB.fumaca[fumI % 2].clone().applyMatrix4(FB.G.matrixWorld); f.t = 0; f.p = p; f.s.visible = true; }
  for (const f of fum) if (f.t < 2.6) { f.t += dt; f.p.y += dt * 1.1; f.p.x += dt * .9; f.s.position.copy(f.p); f.s.scale.setScalar(.5 + f.t * 1.1); f.s.material.opacity = .42 * (1 - f.t / 2.6); if (f.t >= 2.6) f.s.visible = false; }
}
function moveBalsa(dt) {
  const alvo = b.alav * (b.alav < 0 ? VMAX * .5 : VMAX), ac = Math.abs(alvo) < Math.abs(b.v) || alvo * b.v < 0 ? .85 : .75; b.v += clamp((alvo - b.v) * .28, -ac * 1.3, ac) * dt;
  const wr = -b.leme * (.055 + .085 * Math.min(1, Math.abs(b.v) / 5)) * (b.v < -.3 ? -1 : 1); b.w += (wr - b.w) * dt * .9; b.h += b.w * dt;
  const cor = Math.sin(S.t * .05 + 1) * S.mar * .42 * suav(ATR + 20, ATR + 160, b.z) * (S.ajuda ? .5 : 1);
  b.x += (Math.sin(b.h) * b.v + cor) * dt; b.z += Math.cos(b.h) * b.v * dt; b.rol += (b.w * b.v * .045 - b.rol) * dt; b.arf += (clamp((b.v - alvo) * .0022, -.02, .02) - b.arf) * dt;
}

// ---------- capitão ----------
function passoCapitao(dt) {
  if (S.fase === "partida") { b.alav = 0; return; }
  if (S.fase === "mar") {
    S.tv += dt; let l = T.dir - T.esq; const dist = RUMO - b.z;
    if (S.ajuda && !l && b.v > .4) { const ha = clamp(-b.x * .016, -.32, .32); l = clamp(-(ha - b.h) * 2.4 + b.w * 7, -.75, .75); }
    b.leme += clamp(l - b.leme, -dt * 2.2, dt * 2.2); if (T.gas) alavanca(b.alav + dt * .55); if (T.re) alavanca(b.alav - dt * .7);
    moveBalsa(dt);
    // saída: não encostar de volta
    if (b.z < ATR) { b.z = ATR; if (b.v < 0) b.v = 0; }
    b.x = clamp(b.x, -300, 300); if (b.z < ATR + 25) { b.x = clamp(b.x, -4, 4); b.h = clamp(b.h, -.08, .08); }
    const lim = dist < 45 ? 2.2 : dist < 110 ? 4 : dist < 190 ? 6.5 : 99;
    if (dist > 700) obj("Ganhe velocidade", "Suba a alavanca. O leme demora a responder."); else if (dist > 190) obj(`Siga para ${nome(dest())}`, "Fique atento às lanchas. Buzine se chegarem perto."); else if (b.v > lim) obj("Reduza agora", `Máximo ${Math.round(lim * NOS)} nós neste trecho`); else obj("Alinhe com o flutuante", "Mantenha a proa no centro e chegue devagar");
    $("atraca").hidden = dist > 230; if (dist <= 230) { $("at-d").textContent = Math.max(0, Math.round(dist)) + " m"; $("at-m").style.left = clamp(50 + (-b.x - Math.sin(b.h) * dist * .0) * 3.2, 3, 97) + "%"; $("at-m").className = Math.abs(b.x) < 3 ? "ok" : ""; const v = $("at-v"); v.textContent = nos(b.v); v.className = b.v > lim ? "ruim" : "ok"; $("at-a").style.transform = `rotate(${(b.h * 57.3 * 2).toFixed(1)}deg)`; }
    if (dist < 110 && b.v > 6) uma("rap", () => { aviso("Muito rápido! Recue a alavanca", "ruim"); });
    // outros barcos
    lanchas.forEach((l) => { if (!l.on) return; const dx = l.x - b.x, dz = l.z - b.z, f = dx * Math.sin(b.h) + dz * Math.cos(b.h), s = dx * Math.cos(b.h) - dz * Math.sin(b.h), d = Math.hypot(Math.max(0, Math.abs(f) - 27), Math.max(0, Math.abs(s) - 8)); if (d < 90 && f > 0 && !l.av) { l.av = 1; aviso("Embarcação cruzando à frente!", "ruim", 2); } if (d > 150) l.av = 0; if (d < 1.8 && !l.bateu) { l.bateu = 1; l.ha = Math.atan2(dx, dz); l.va = 1; l.esp = 5; S.batidas++; pt("Encostou em uma embarcação", -30); b.v *= .5; tremor(.5); aviso("Batida! Observe quem cruza a proa", "ruim"); } else if (d < 9 && !l.perto && dist > 150) { l.perto = 1; pt("Passou perto demais", -8); } });
    for (const [n, L, B] of [[npc.f25, 37, 10], [npc.ch, 23, 14]]) if (Math.abs(n.x - b.x) < B + 8 && Math.abs(n.z - b.z) < L + 27) { const s = Math.sign(b.x - n.x) || 1; b.x += s * dt * 6; uma("b" + L, () => { S.batidas++; pt("Encostou em outra balsa", -30); tremor(.5); aviso("Cuidado com a outra balsa!", "ruim"); }); }
    if (Math.abs(b.w) * Math.abs(b.v) > .72) uma("curva" + (S.tv / 20 | 0), () => { pt("Curva brusca", -5); aviso("Suave no leme! Há carros a bordo", "ruim"); });
    if (dist <= 0) {
      const bom = Math.abs(b.x) < 3.4 && Math.abs(b.h) < .13;
      if (bom && b.v <= 4.6) { const v = b.v; S.vAt = v; S.xAt = Math.abs(b.x); S.fase = "atracou"; S.tf = 0; paxLado(true); b.alav = 0; alavanca(0); $("atraca").hidden = true; if (v > 2.7) { tremor(.35); aviso("Atracou, mas foi forte", "ruim"); } else aviso("Atracação perfeita!", "bom"); }
      else { b.z = RUMO - .4; b.v = -Math.max(1.4, Math.abs(b.v) * .4); alavanca(0); S.batidas++; pt(bom ? "Bateu no flutuante" : "Fora do alinhamento", -20); tremor(.6); aviso(bom ? "Rápido demais! Afaste e tente de novo" : "Desalinhado! Dê ré e corrija", "ruim"); }
    }
  }
  if (S.fase === "atracou") { b.v = 0; b.w = 0; b.x *= 1 - dt * 1.5; b.h *= 1 - dt * 1.5; b.leme *= 1 - dt * 2; b.z += (RUMO - b.z) * dt * 2; b.rol *= 1 - dt; obj("Desembarque liberado", "Os carros estão saindo"); if (S.tf > 1.5) uma("solta", () => { const l = [...frota.vivos].filter((c) => c.carga === FB).sort((p, q) => q.z - p.z || p.x - q.x); l.forEach((c, i) => { paraMundo(c); c.est = "sai"; c.lib = S.tf + i * 1.05; carros.push(c); }); }); if (S.tf > 13) fimCapitao(); }
}
function fimCapitao() {
  pt("Travessia completa", 60); const v = S.vAt; pt(v < 1.6 ? "Atracação suave" : v < 2.7 ? "Boa atracação" : "Atracação forte", v < 1.6 ? 30 : v < 2.7 ? 18 : 4); if (S.xAt < 1.2) pt("Alinhamento perfeito", 15); if (!S.batidas) pt("Nenhuma batida", 20); if (S.tv < 175 && !S.calmo) pt("Pontualidade", 10); fim("Atracou em " + nome(dest()) + "!");
}
function alavanca(v) { b.alav = clamp(v, -1, 1); if (Math.abs(b.alav) < .04) b.alav = Math.abs(v) < .04 ? 0 : b.alav; const y = (1 - (b.alav + .5) / 1.5) * 100; $("alav-b").style.top = clamp(y, 0, 100) + "%"; $("alav-t").textContent = b.alav > .04 ? "AVANTE " + Math.round(b.alav * 100) + "%" : b.alav < -.04 ? "RÉ " + Math.round(-b.alav * 100) + "%" : "NEUTRO"; }
const nos = (v) => (Math.abs(v) * NOS).toFixed(1).replace(".", ",") + " nós";
let trem = 0; function tremor(f) { if (!S.calmo) trem = Math.max(trem, f); }

// ---------- caminho dos carros ----------
// s = posição ao longo do trajeto: s < 0 na rua de quem embarca, 0..D no mar, s > D na rua de quem desembarca
const VIA = () => [caminhos(S.origem).entrada, caminhos(dest()).saida];
function noChao(s, lx) { const [E, X] = VIA(); if (s < -.5) return E.pos(-s, -(lx + 3.1)); if (s > D + .5) { const p = X.pos(s - D, -(lx + 3.1)); return { x: -p.x, z: D - p.z, h: p.h }; } return { x: lx, z: s, h: 0 }; }
function poeNaVia(c, s, fx) { const a = noChao(s + .7, fx(s + .7)), q = noChao(s - .7, fx(s - .7)), p = noChao(s, fx(s)); c.s = s; c.lx = fx(s); c.x = p.x; c.z = p.z; c.h = Math.atan2(a.x - q.x, a.z - q.z); }
function achaS(c) { if (c.z >= -.5 && c.z <= D + .5) { c.s = c.z; c.lx = c.x; return; } const [E, X] = VIA(), t = c.z < 0, p = t ? E.proj(c.x, c.z, -c.s) : X.proj(-c.x, D - c.z, c.s - D); c.s = t ? -Math.max(.51, p.d) : D + Math.max(.51, p.d); c.lx = -3.1 - p.lat; }
const xEnt = (z, x) => lerp(-3.1, x, suav(17, 42, z)), xSai = (z, x) => lerp(x, -3.1, suav(D - 43, D - 17, z));
function paraMundo(c) { c.pai = null; c.z += b.z; c.x += b.x; c.y = Y_CONV; c.s = c.z; c.lx = c.x; }
function yDe(z) { return z < D / 2 ? alturaChao(z) : alturaChao(D - z); }
function altura(c, z, l) { const e = l * .32, a = yDe(z + e), q = yDe(z - e); c.y = (a + q) / 2 + .01; c.pitch = Math.atan2(a - q, 2 * e); }
function livre(c, x, z, alcance) { let g = 99; for (const o of carros) { if (o === c || o.pai !== c.pai || !o.vis) continue; const dz = o.s - z; if (dz > 0 && dz < alcance && Math.abs(o.lx - x) < 1.9) g = Math.min(g, dz - (o.l + c.l) / 2); } if (C.c && C.c !== c && !C.bordo && c.pai === null) { const dz = C.s - z; if (dz > 0 && dz < alcance && Math.abs(C.lx - x) < 1.9) g = Math.min(g, dz - (C.c.l + c.l) / 2); } return g; }
function passoCarros(dt) {
  for (const c of carros) {
    if (c.est === "fila" || c.est === "atras") {
      const alvo = b.z + c.slot.z; if (S.tf < c.lib) { c.v = Math.max(0, c.v - dt * 4); } else { const g = livre(c, xEnt(c.s + 5, c.slot.x), c.s, 26), r = alvo - c.s; c.v += clamp(Math.min(5.2, Math.max(0, (g - 1.6) * .9), Math.max(0, r * .8 + .1)) - c.v, -7 * dt, 2.2 * dt); }
      c.giro = (c.giro || 0) + c.v * dt / .35; poeNaVia(c, c.s + c.v * dt, (q) => xEnt(q, c.slot.x)); altura(c, c.s, c.l);
      if (alvo - c.s < .25) { c.est = "bordo"; c.pai = FB.G; c.x = c.slot.x; c.z = c.slot.z; c.y = 0; c.h = 0; c.pitch = 0; c.v = 0; }
    } else if (c.est === "sai" && S.tf > c.lib) {
      const g = livre(c, xSai(c.s + 5, c.x0 ?? (c.x0 = c.x)), c.s, 26); c.v += clamp(Math.min(6.5, Math.max(0, (g - 1.8) * .9)) - c.v, -7 * dt, 2.4 * dt); c.giro = (c.giro || 0) + c.v * dt / .35; poeNaVia(c, c.s + c.v * dt, (q) => xSai(q, c.x0)); altura(c, c.s, c.l); if (c.s > D + 210) { c.vis = false; c.est = "foi"; frota.desenha(c); }
    }
  }
}

// ---------- motorista ----------
function valido(x, z) {
  const lx = x - b.x, lz = z - b.z; if (Math.abs(lz) < 28.6) { if (lx > -5.2 && lx < 5.9) { if (lz > 25.2 && b.z < D / 2) return false; if (lz < -25.2 && b.z > D / 2) return false; return true; } return false; }
  const f = z > D / 2, X = f ? -x : x, Z = f ? D - z : z; if (Z <= -.4) { if (Z > -13) return Math.abs(X) < 7.6; const [E, S2] = VIA(), p = f ? S2.proj(X, Z, C.s - D) : E.proj(X, Z, -C.s); return Math.abs(p.lat) < (f ? 4.6 : 4.3); } if (Z < 12.6) return Math.abs(X) > .65 && Math.abs(X) < 5.4; return Z < 40.2 ? Math.abs(X) < 32 : Math.abs(X) < 5.6;
}
const pontas = (x, z, h, l, w) => { const s = Math.sin(h), c = Math.cos(h), a = l / 2 - .35, q = w / 2 - .12; return [[a, q], [a, -q], [-a, q], [-a, -q]].map(([f, r]) => [x + s * f + c * r, z + c * f - s * r]); };
function bateCarro(x, z, h) { const s = Math.sin(h), c = Math.cos(h), a = C.c.l * .27, R = C.c.w / 2; for (const o of frota.vivos) { if (o === C.c || !o.vis || (o.carga && o.carga !== FB)) continue; let ox = o.x, oz = o.z; if (o.pai === FB.G) { ox += b.x; oz += b.z; } if (Math.abs(oz - z) > 7 || Math.abs(ox - x) > 5) continue; const so = Math.sin(o.h), co = Math.cos(o.h), e = o.l * .27, r = R + o.w / 2 - .16; for (const p of [-a, 0, a]) for (const q of [-e, 0, e]) { const dx = x + s * p - ox - so * q, dz = z + c * p - oz - co * q; if (Math.abs(dx) < r - .1 && Math.abs(dz) < e * .5 + a * .5 + R * .9 && dx * dx + dz * dz < r * r) return o; } } return null; }
function alvoX(z) { return S.fase === "desembarque" ? xSai(z, S.xs) : z < 60 ? xEnt(z, slot.x) : slot.x; }
function dirige(dt) {
  let man = T.esq - T.dir, gas = C.on ? T.gas : 0, re = T.re;
  if (S.ajuda && !man && Math.abs(C.v) > .15) { const re2 = C.v < 0, p = noChao(C.s + (re2 ? 1 : 5.5), alvoX(C.s + (re2 ? 1 : 5.5))), q = noChao(C.s, alvoX(C.s)), ha = re2 ? Math.atan2(p.x - q.x, p.z - q.z) : Math.atan2(p.x - C.x, p.z - C.z), e = Math.atan2(Math.sin(ha - C.h), Math.cos(ha - C.h)); man = clamp(e * 2.2, -1, 1) * (C.v < 0 ? -1 : 1); }
  const lim = .56 / (1 + Math.abs(C.v) * .09); C.est += clamp(man * lim - C.est, -dt * 1.5, dt * 1.5);
  const vm = C.s > 14 && C.s < D - 14 ? 4.2 : 9; if (gas) C.v += (C.v < vm ? 2.6 : -1) * dt; else if (re) C.v += (C.v > .1 ? -8 : C.on ? -1.8 : 0) * dt; else C.v -= Math.sign(C.v) * Math.min(Math.abs(C.v), 3.0 * dt); C.v = clamp(C.v, -2.2, 10);
  const nh = C.h + C.v / 2.6 * Math.tan(C.est) * dt, nx = C.x + Math.sin(nh) * C.v * dt, nz = C.z + Math.cos(nh) * C.v * dt; const o = bateCarro(nx, nz, nh), pr = !pontas(nx, nz, nh, C.c.l, C.c.w).every((p) => valido(p[0], p[1]));
  if ((o || pr) && Math.abs(C.v) > .01) { const f = Math.abs(C.v); if (f > .9 && S.t - C.bat > 1.2) { C.bat = S.t; S.batidas++; pt(o ? "Encostou em um carro" : "Raspou na lateral", o ? -15 : -6); tremor(.25); aviso(o ? "Batida! Mantenha distância" : "Cuidado com a lateral", "ruim"); } C.v *= -.25; if (Math.abs(C.v) < .2) C.v = 0; } else { C.x = nx; C.z = nz; C.h = nh; C.c.giro = (C.c.giro || 0) + C.v * dt / .35; achaS(C); }
}
function passoMotorista(dt) {
  const f = S.fase;
  if (f === "fila") {
    dirige(dt); const bz = b.z + slot.z, d = bz - C.s, dx = Math.abs(C.x - slot.x); const fr = carros.filter((c) => c.est === "fila").length;
    if (C.s < -2) obj("Siga o carro da frente", C.s < -75 && S.origem === "ss" ? "Passe entre as guaritas e siga a curva até as pontes" : fr > 2 ? "A fila está andando. Mantenha distância." : "Sua vez de embarcar!"); else if (C.s < 41) obj("Entre na balsa", "Siga as setas até a sua vaga"); else if (d > 1.2) obj("Pare na vaga amarela", `Faltam ${d.toFixed(0)} m`); else obj("Vaga certa!", "Pare e desligue o motor");
    if (C.s > -1) uma("ponte", () => pt("Entrou na ponte", 5)); if (C.s > 44) uma("conv", () => { pt("A bordo da FB-29", 10); });
    const ok = Math.abs(d) < 1.15 && dx < .75; acao(ok && Math.abs(C.v) < .35 ? "🔑 Desligar o motor" : null, () => { C.v = 0; C.on = false; acao(null); pt("Motor desligado", 15); pt(dx < .3 && Math.abs(d) < .6 ? "Vaga perfeita" : "Estacionou", dx < .3 && Math.abs(d) < .6 ? 20 : 10); S.fase = "espera"; S.tf = 0; carros.forEach((c) => { if (c.est === "atras") c.lib = .5 + carros.filter((q) => q.est === "atras").indexOf(c) * 1.8; }); C.x -= b.x; C.z -= b.z; C.bordo = true; C.c.pai = FB.G; aviso("Muito bem! Motor desligado a bordo", "bom"); });
  } else if (f === "espera") {
    obj("Aguarde a partida", "Os últimos carros estão embarcando"); if (S.tf > 3) acao(pe.on ? "🚗 Voltar ao carro" : "🚶 Sair do carro", andar);
    if (!carros.some((c) => c.est === "fila" || c.est === "atras") || S.tf > 26) { carros.forEach((c) => { if (c.est === "atras" || c.est === "fila") { c.vis = false; frota.desenha(c); c.est = "foi"; } }); S.fase = "viagem"; S.tf = 0; som.buzina("balsa", S.calmo); aviso("A FB-29 está saindo!", "bom"); $("b-vel").hidden = false; }
  } else if (f === "viagem") {
    const d = RUMO - b.z, va = Math.min(VMAX, Math.sqrt(Math.max(0, d) * .62) + .12); b.alav = clamp(va / VMAX + (va - b.v) * .25, -1, 1); b.leme *= .98; b.v += clamp(va - b.v, -1.2, .8) * dt; b.z += b.v * dt; b.arf = 0; S.tv += dt;
    obj(`A caminho de ${nome(dest())}`, dicas[(S.tf / 9 | 0) % dicas.length]); acao(d > 45 ? (pe.on ? "🚗 Voltar ao carro" : "🚶 Sair do carro") : null, andar); if (d < 45 && pe.on) andar();
    if (d < .25) { b.z = RUMO; b.v = 0; b.alav = 0; S.vel = 1; $("b-vel").hidden = true; $("b-vel").classList.remove("on"); S.fase = "chegou"; S.tf = 0; paxLado(true); C.x += b.x; C.z += b.z; C.s = C.z; C.lx = C.x; C.bordo = false; C.c.pai = null; S.xs = slot.x; C.h = 0; const l = carros.filter((c) => c.est === "bordo").sort((p, q) => p.slot.r - q.slot.r || p.slot.f - q.slot.f); let i = 0; S.minha = 0; for (const c of l) { paraMundo(c); const dep = c.slot.r > slot.r || (c.slot.r === slot.r && c.slot.f > slot.f); if (!dep) { c.est = "sai"; c.lib = 1.5 + i++ * 1.5; } else { c.est = "depois"; } } S.minha = 1.5 + i * 1.5 + .5; aviso(`Bem-vindo a ${nome(dest())}!`, "bom"); }
  } else if (f === "chegou") {
    obj("Atracamos!", S.tf < S.minha ? "Espere a sua vez de sair" : "Ligue o motor"); if (S.tf > S.minha) acao("🔑 Ligar o motor", () => { C.on = true; acao(null); S.fase = "desembarque"; S.tfs = 0; aviso("Pode sair!", "bom"); let i = 0; carros.filter((c) => c.est === "depois").sort((p, q) => q.z - p.z).forEach((c) => { c.est = "sai"; c.lib = S.tf + 9 + i++ * 1.6; }); });
  } else if (f === "desembarque") {
    dirige(dt); obj("Desembarque com calma", C.s > D + 12 ? "Siga a pista até a avenida" : "Siga as setas até a rua"); if (C.s > D + 118) { C.v = 0; pt("Travessia completa", 40); if (!S.batidas) pt("Nenhum arranhão", 25); fim(`Você chegou a ${nome(dest())}!`); }
  }
}
const dicas = ["Desligar o motor a bordo economiza e deixa o ar melhor.", "Toque em Sair do carro para andar pelo convés.", "Arraste a tela para olhar em volta.", "A serra à frente é a real, filmada por drone.", "A travessia tem cerca de 2,4 km."];
function andar() { pe.on = !pe.on; olhar.y = olhar.p = 0; if (pe.on) { pe.x = slot.x + 1.35; pe.z = C.z + .3; pe.h = 0; S.cam = 0; aviso("Use os botões para andar pelo convés", "", 3); } camBotao(); }
function passoPe(dt) {
  const v = T.gas ? 1.9 : T.re ? -1.2 : 0; pe.v += (v - pe.v) * dt * 7; pe.h += (T.esq - T.dir) * dt * 1.7; const nx = pe.x + Math.sin(pe.h + olhar.y) * pe.v * dt, nz = pe.z + Math.cos(pe.h + olhar.y) * pe.v * dt;
  const ok = (x, z) => { if (x < -5.0 || x > 6.0 || Math.abs(z) > 25.1) return false; for (const o of frota.vivos) if (o.pai === FB.G && o.vis && Math.abs(o.x - x) < o.w / 2 + .16 && Math.abs(o.z - z) < o.l / 2 + .16) return false; return true; }; if (ok(nx, pe.z)) pe.x = nx; if (ok(pe.x, nz)) pe.z = nz;
}

// ---------- fim ----------
function fim(t) {
  S.fase = "fim"; acao(null); $("atraca").hidden = true; $("b-vel").hidden = true; $("fim-t").textContent = t; const ul = $("fim-l"); ul.textContent = ""; const ag = {}; for (const [k, n] of S.itens) { ag[k] = ag[k] || [0, 0]; ag[k][0] += n; ag[k][1]++; } for (const k in ag) { const li = document.createElement("li"), a = document.createElement("span"), c = document.createElement("b"); a.textContent = k + (ag[k][1] > 1 ? ` (${ag[k][1]}×)` : ""); c.textContent = (ag[k][0] > 0 ? "+" : "") + ag[k][0]; c.className = ag[k][0] < 0 ? "neg" : ""; li.append(a, c); ul.append(li); }
  const max = S.modo === "capitao" ? 135 : 115, e = S.pts >= max * .82 ? 3 : S.pts >= max * .5 ? 2 : 1; $("fim-e").innerHTML = [1, 2, 3].map((i) => `<i class="${i <= e ? "on" : ""}">★</i>`).join(""); $("fim-p").textContent = Math.max(0, S.pts); const k = "vdb-3d-" + S.modo, r = Math.max(+(ls(k) || 0), S.pts); ls(k, r); $("fim-r").textContent = "Seu recorde neste modo: " + r; S.tf = 0; som.toque(true); setTimeout(() => { $("fim").hidden = false; $("hud").hidden = true; }, 900);
}
function irMenu() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); S.modo = "menu"; S.fase = "menu"; S.pausa = false; $("g-ori").querySelectorAll("button").forEach((e) => e.setAttribute("aria-pressed", e.dataset.v === S.origem)); S.clima = S.clima === "chuva" ? "dia" : S.clima; prepara(); carga(FB, 8, .05); C.c = null; b.z = 430; b.v = 6; INT.G.visible = false; ui(false); $("pausa").hidden = true; const a = ls("vdb-3d-capitao"), m = ls("vdb-3d-motorista"); $("rec-c").textContent = a ? "Recorde " + a : ""; $("rec-m").textContent = m ? "Recorde " + m : ""; }

// ---------- câmeras ----------
const pv = V(), at = V(), pa = V(0, 20, 0), aa = V(); let corte = true, ultCam = "";
function camera(dt) {
  const m = S.modo, ret = cam.aspect < 1; let fov = 58, k = 1, foco = null, raio = 60; const ck = m + S.fase.slice(0, 2) + S.cam + pe.on; const ch = Math.sin(olhar.y), cc = Math.cos(olhar.y); let livreCam = false, dof = 0, ddof = 8; INT.G.visible = false; if (C.c) C.c.vis = true;
  if (m === "menu") { const t = S.t * .05 + 2.5; foco = FB.G.position; pv.set(b.x + Math.cos(t) * 52, 15 + Math.sin(t * 1.3) * 6, b.z + Math.sin(t) * 58 + 6); at.set(b.x, 3, b.z + 6); fov = ret ? 66 : 46; raio = 48; }
  else if (m === "capitao" || (m === "motorista" && S.cam === 2)) {
    foco = FB.G.position;
    if (m === "capitao" && S.cam === 0) { livreCam = true; pv.copy(FB.olho).applyMatrix4(FB.G.matrixWorld); cam.position.copy(pv); cam.quaternion.copy(FB.G.quaternion); cam.rotateY(Math.PI + olhar.y - .12 + (ret ? -.04 : 0)); cam.rotateX((ret ? -.02 : -.10) + olhar.p); fov = ret ? 76 : 62; raio = 40; }
    else if (S.cam === 1) { const h = b.h + olhar.y; pv.set(b.x - Math.sin(h) * 62, 21 + olhar.p * -30, b.z - Math.cos(h) * 62); at.set(b.x + Math.sin(b.h) * 22, 3, b.z + Math.cos(b.h) * 22); fov = ret ? 68 : 52; k = .06; }
    else { const h = b.h + olhar.y + .35, z = S.modo === "motorista" && !C.bordo ? C.z : b.z, x = S.modo === "motorista" && !C.bordo ? C.x : b.x; pv.set(x - Math.sin(h) * 48, 54 + olhar.p * -40, z - Math.cos(h) * 48); at.set(x, 1, z + 14); fov = ret ? 66 : 50; k = .06; raio = 62; }
  } else if (pe.on) { livreCam = true; pv.set(pe.x, 1.68 + (Math.abs(pe.v) > .3 && !S.calmo ? Math.sin(S.t * 9) * .025 : 0), pe.z).applyMatrix4(FB.G.matrixWorld); cam.position.copy(pv); cam.quaternion.copy(FB.G.quaternion); cam.rotateY(Math.PI + pe.h + olhar.y); cam.rotateX(olhar.p - .03); foco = pv; raio = 32; fov = ret ? 74 : 64; }
  else {
    C.c.x = C.x; C.c.z = C.z; C.c.h = C.h; C.c.pitch = 0; if (C.bordo) C.c.y = 0; else altura(C.c, C.s, C.c.l); foco = V(C.x, 1.5, C.z); if (C.bordo) foco.applyMatrix4(FB.G.matrixWorld); raio = 38;
    if (S.cam === 0) { livreCam = true; C.c.vis = false; const G = INT.G; G.visible = true; G.position.set(C.x, C.c.y , C.z); G.rotation.set(-C.c.pitch, C.h, 0, "YXZ"); if (C.bordo) { G.updateMatrix(); G.matrix.premultiply(FB.G.matrixWorld); G.matrix.decompose(G.position, G.quaternion, G.scale); } G.updateMatrixWorld(true); INT.vira(C.est, amb.clima); cam.position.copy(INT.olho).applyMatrix4(G.matrixWorld); cam.quaternion.copy(G.quaternion); cam.rotateY(Math.PI + clamp(olhar.y, -1.5, 1.5) - .075); cam.rotateX(clamp(olhar.p, -.35, .35) + (ret ? -.06 : -.085)); fov = ret ? 80 : 61; }
    else { const h = C.h + olhar.y; const rr = 4.5 + C.c.l * .24; pv.set(C.x - Math.sin(h) * rr, C.c.y + 1.55 - olhar.p * 5, C.z - Math.cos(h) * rr); if (pv.y < C.c.y + .45) pv.y = C.c.y + .45; at.set(C.x + Math.sin(C.h) * 1.6, C.c.y + 1.05, C.z + Math.cos(C.h) * 1.6); if (C.bordo) { pv.applyMatrix4(FB.G.matrixWorld); at.applyMatrix4(FB.G.matrixWorld); } fov = ret ? 66 : 54 + Math.abs(C.v) * .7; k = .12; dof = .75; ddof = rr; }
  }
  if (S.modo === "motorista" && C.c && (S.cam === 2 || pe.on)) { C.c.x = C.x; C.c.z = C.z; C.c.h = C.h; if (C.bordo) C.c.y = 0; else altura(C.c, C.s, C.c.l); }
  if (!livreCam) { if (ultCam !== ck || S.modo === "menu") { pa.copy(pv); aa.copy(at); } const q = 1 - Math.pow(1 - k, dt * 60); pa.lerp(pv, q); aa.lerp(at, q); if (S.modo === "motorista" && S.fase === "viagem") { pa.z += b.v * dt * (1 - q); aa.z += b.v * dt * (1 - q); } cam.position.copy(pa); cam.lookAt(aa); }
  ultCam = ck; if (trem > 0) { trem = Math.max(0, trem - dt); cam.rotation.z += Math.sin(S.t * 60) * trem * .02; cam.position.y += Math.sin(S.t * 47) * trem * .06; }
  if (m === "menu") { dof = .45; ddof = 34; } cine.foco = dof; cine.dist = ddof;
  if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  if (!olhar.at && S.t0 - olhar.tq > 1.6 && ((m === "motorista" && Math.abs(C.v) > .6 && !C.bordo) || (m === "capitao" && S.cam === 0 && S.t0 - olhar.tq > 4))) { olhar.y *= 1 - dt * 2.5; olhar.p *= 1 - dt * 2.5; }
  cam.updateMatrixWorld(); amb.passo(dt, S.t, cam, foco || cam.position, raio);
}

// ---------- instrumentos ----------
function radar(g, w, h, esc, fundo) {
  g.fillStyle = fundo || "#0b3b52"; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h * .62, P = (x, z) => { const dx = x - b.x, dz = z - b.z; return [cx - dx * esc, cy - dz * esc]; };
  g.fillStyle = "#4b6b38"; let p = P(0, 0); if (p[1] < h) g.fillRect(0, p[1], w, h); p = P(0, D); if (p[1] > 0) g.fillRect(0, 0, w, p[1]); g.fillStyle = "#d9c9a5"; for (const z of [12, D - 40]) { const q = P(34, z + 28); g.fillRect(q[0], q[1], 68 * esc, 28 * esc); }
  g.setLineDash([4, 5]); g.strokeStyle = "rgba(255,193,7,.75)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...P(0, ATR)); g.lineTo(...P(0, RUMO)); g.stroke(); g.setLineDash([]);
  const barco = (x, z, r, l, a, cor) => { const q = P(x, z); g.save(); g.translate(q[0], q[1]); g.rotate(-r); g.fillStyle = cor; const L = Math.max(l * esc, 6), B = Math.max(a * esc, 3.4); g.beginPath(); g.moveTo(0, -L / 2); g.lineTo(B / 2, -L / 4); g.lineTo(B / 2, L / 2); g.lineTo(-B / 2, L / 2); g.lineTo(-B / 2, -L / 4); g.fill(); g.restore(); };
  if (npc.f25) { barco(npc.f25.x, npc.f25.z, npc.f25.h, 74, 20, "#9fc2ff"); barco(npc.ch.x, npc.ch.z, npc.ch.h, 46, 20, "#9fc2ff"); barco(npc.cat.x, npc.cat.z, npc.cat.h, 30, 9, "#dfe9f2"); barco(npc.pas.x, npc.pas.z, npc.pas.h, 18, 6, "#dfe9f2"); } for (const l of lanchas) if (l.on) barco(l.x, l.z, l.h, 9, 3, "#ff6a5a"); barco(b.x, b.z, b.h, 54, 16, "#ffc107");
}
function pedais() { const a = S.modo === "motorista" && C.bordo && !pe.on; if ($("p-mot").classList.contains("so") !== a) $("p-mot").classList.toggle("so", a); const t = pe.on ? "ANDAR" : "ACELERA", r = pe.on ? "VOLTAR" : "FREIA RÉ"; if ($("m-gas").textContent !== t) { $("m-gas").textContent = t; $("m-re").textContent = r; } }
let tI = 0; const mp = $("mapa"), mg = mp.getContext("2d");
function instrumentos(dt) {
  tI -= dt; if (tI > 0 || S.modo === "menu") return; tI = .12; const cap = S.modo === "capitao"; pedais();
  $("vel").innerHTML = cap || C.bordo ? `<b>${(Math.abs(b.v) * NOS).toFixed(0)}</b> nós` : `<b>${Math.round(Math.abs(C.v) * 3.6)}</b> km/h`; const d = Math.max(0, Math.round((RUMO - b.z) * 2.4 / .865 / 10) * 10); $("dist").textContent = b.z > RUMO - 1 ? "Atracada" : d >= 1000 ? (d / 1000).toFixed(1).replace(".", ",") + " km" : d + " m"; $("pts").textContent = S.pts; $("leme-b").style.transform = `rotate(${b.leme * 130}deg)`;
  if (cap || C.bordo) { mp.hidden = false; radar(mg, mp.width, mp.height, .30); } else mp.hidden = true;
  if (cap && S.cam === 0) { FB.cab.timao.rotation.z = b.leme * 2.4; FB.cab.man.forEach((g) => { g.rotation.x = b.alav * .75; }); const [a, q] = FB.cab.telas, g = a.c.getContext("2d"); radar(g, 384, 256, .42); g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, 384, 40); g.fillStyle = "#fff"; g.font = "700 24px Arial"; g.textAlign = "left"; g.fillText(nos(b.v), 12, 28); g.textAlign = "right"; g.fillText($("dist").textContent, 372, 28); a.tx.needsUpdate = true; const r = q.c.getContext("2d"); r.fillStyle = "#04140c"; r.fillRect(0, 0, 384, 256); r.strokeStyle = "#1c6b43"; for (let i = 1; i < 5; i++) { r.beginPath(); r.arc(192, 128, i * 29, 0, 7); r.stroke(); } const an = S.t * 2.2; r.strokeStyle = "#5dff9f"; r.lineWidth = 3; r.beginPath(); r.moveTo(192, 128); r.lineTo(192 + Math.sin(an) * 118, 128 - Math.cos(an) * 118); r.stroke(); r.lineWidth = 1.5; r.fillStyle = "#5dff9f"; for (const o of [npc.f25, npc.ch, npc.cat, npc.pas, ...lanchas.filter((l) => l.on)]) { const dx = -(o.x - b.x) * .32, dz = -(o.z - b.z) * .32; if (Math.hypot(dx, dz) < 118) { r.beginPath(); r.arc(192 + dx, 128 + dz, 5, 0, 7); r.fill(); } } q.tx.needsUpdate = true; }
  if (INT.G.visible) INT.tela(C.v, C.on, C.bordo ? "Travessia|" + $("dist").textContent : S.fase === "fila" ? "Fila da balsa|FB-29" : nome(dest()));
}
function guias() {
  const g = S.modo === "motorista" && (S.fase === "fila" || S.fase === "desembarque"); guia.visible = g; vaga.visible = g && S.fase === "fila"; vaga.material.uniforms.t.value = S.t; if (!g) return; if (vaga.visible) vaga.position.set(b.x + slot.x, Y_CONV + .06, b.z + slot.z); const f = (S.t * 3) % 3.6; guia.children.forEach((m, i) => { const z = C.s + 5 + i * 3.6 + f - 1.8, p = noChao(z, alvoX(z)), p2 = noChao(z + 1, alvoX(z + 1)); m.position.set(p.x, yDe(z) + .07, p.z); m.rotation.y = Math.atan2(p2.x - p.x, p2.z - p.z); m.material.opacity = .72 * (1 - i / 9); m.visible = S.fase !== "fila" || z < b.z + slot.z - 2.4; });
}
function gente(dt) { const t = S.t; maru.G.visible = S.modo === "motorista"; if (maru.G.visible) { const z = S.fase === "desembarque" || S.fase === "chegou" ? D - 30 : 38; maru.G.position.set(z > 500 ? 1.5 : slot && slot.x < 0 ? 2.8 : -5, Y_CONV, z); maru.G.rotation.y = z > 500 ? Math.PI : Math.PI; const v = C.v > .2 || S.fase === "fila"; maru.bra[0].rotation.x = v ? -2.2 + Math.sin(t * 5) * .5 : -.1; maru.bra[1].rotation.x = v ? -1.4 : -.1; } pax.forEach((p, i) => { p.G.rotation.y += Math.sin(t * .4 + i * 2) * dt * .10; p.bra[i % 2].rotation.x = i % 3 === 0 ? -1.9 + Math.sin(t + i) * .1 : Math.sin(t * .8 + i) * .08; }); for (const k in TERM) TERM[k].eq.forEach((p, i) => { p.bra[0].rotation.x = -.9 + Math.sin(t * 2.2 + i) * .5; }); }

// ---------- laço ----------
let ant = 0, qn = 0, qt = 0, nq = 0, nqd = 0;
function simula(dt) {
  S.t += dt; S.tf += dt; if (S.modo === "menu") { b.z += b.v * dt; b.alav = .7; if (b.z > 720) { b.z = 260; est.fb.limpar(); } } else if (S.modo === "capitao") { if (S.fase !== "fim") passoCapitao(dt); } else { if (S.fase !== "fim") passoMotorista(dt); if (pe.on) passoPe(dt); }
  passoCarros(dt); poeBarcos(dt);
}
function quadro(ts) {
  requestAnimationFrame(quadro); const dr = Math.min(.1, (ts - ant) / 1000 || .016); ant = ts; if (document.hidden) return; if (S.manual) return; tick(dr);
  qn++; qt += dr; if (qt > 1.5) { const f = qn / qt; S.fps = f; qn = qt = 0; if (S.pausa) return;   // mantém a fluidez: mexe primeiro na resolução interna, por último na sombra
    if (f < 29) { if (cine.esc > .56) cine.esc = Math.max(.55, cine.esc - (f < 20 ? .18 : .08)); else if (nq < 1) { nq = 1; amb.sol.shadow.mapSize.setScalar(1024); amb.sol.shadow.map?.dispose(); amb.sol.shadow.map = null; } else if (nq < 2 && pr > 1) { nq = 2; pr = 1; renderer.setPixelRatio(pr); ajusta(); } } else if (f > 54 && cine.esc < 1) cine.esc = Math.min(1, cine.esc + .04); }
}
function tick(dr) {
  S.t0 = (S.t0 || 0) + dr; if (S.tAv && S.t0 > S.tAv) { $("aviso").className = ""; S.tAv = 0; }
  const n = S.pausa || S.gira ? 0 : S.vel; for (let i = 0; i < n; i++) simula(dr);
  camera(S.pausa || S.gira ? 0 : dr); cam.updateMatrixWorld(); frota.passo(cam); guias(); gente(dr); instrumentos(dr);
  const cp = S.modo === "capitao" || C.bordo || S.modo === "menu"; som.motor(cp ? "balsa" : "carro", cp ? Math.abs(b.alav) : clamp(Math.abs(C.v) / 9 + (T.gas ? .15 : 0), 0, 1), S.pausa || S.gira || S.modo === "menu" || S.fase === "fim" ? 0 : cp ? .10 + .05 * Math.abs(b.alav) : C.on ? .055 : 0, S.modo === "menu" ? .02 : .05 + S.mar * .05);
  if (!leve && INT.G.visible && (renderer.info.render.frame % 5 === 0)) { INT.G.visible = false; camE.position.copy(V(0, 1.45, -1.2)).applyMatrix4(INT.G.matrixWorld); camE.quaternion.copy(INT.G.quaternion); const sa = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rtE); renderer.render(cena, camE); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = sa; INT.G.visible = true; }
  const par = (nqd = nqd + 1) % 2 === 0; if (!par || faceK < 6 || leve) reflexo(); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = par || S.manual || S.modo === "menu" || nqd < 4; cine.desenha(cena, cam, amb.clima, amb.dirSol, S.t0);
}
const farol = new THREE.SpotLight(0xfff0d2, 0, 60, .55, .8, 1.15); if (!leve) cena.add(farol, farol.target); farol.visible = false;
function luzFarol() { if (leve || !farol.intensity) return; const c = S.modo === "motorista" && C.c; if (!c) { farol.position.set(0, -50, 0); return; } farol.position.set(C.x + Math.sin(C.h) * 1.9, C.c.y + .8, C.z + Math.cos(C.h) * 1.9); farol.target.position.set(C.x + Math.sin(C.h) * 14, C.c.y - .5, C.z + Math.cos(C.h) * 14); if (C.bordo) { farol.position.applyMatrix4(FB.G.matrixWorld); farol.target.position.applyMatrix4(FB.G.matrixWorld); } farol.target.updateMatrixWorld(); }
function reflexo() { luzFarol();   // o cenário em volta refletido na lataria: uma face do cubo por vez
  luzCarro.value = amb.clima === "noite" ? 1 : amb.clima === "chuva" ? .35 : 0; coatCarro.value = 1; const n = renderer.info.render.frame; if (leve && faceK > 5 && Math.floor(S.t0 * 60) % 5) return;
  const p = S.modo === "motorista" && C.c ? V().setFromMatrixPosition(C.c.m) : V(FB.G.position.x, 2, FB.G.position.z - 6); if (S.modo === "motorista" && C.c && C.bordo) p.set(C.x, 1, C.z).applyMatrix4(FB.G.matrixWorld);
  p.y += 1.6; camK.position.copy(p); camK.updateMatrixWorld(true); if (camK.coordinateSystem !== renderer.coordinateSystem) { camK.coordinateSystem = renderer.coordinateSystem; camK.updateCoordinateSystem(); }
  const iv = INT.G.visible, sa = renderer.shadowMap.autoUpdate; INT.G.visible = false; coatCarro.value = 0; renderer.shadowMap.autoUpdate = false; const todas = faceK === 0 ? 6 : 1; for (let i = 0; i < todas; i++) { const f = faceK % 6; rtK.texture.generateMipmaps = f === 5; renderer.setRenderTarget(rtK, f); renderer.render(cena, camK.children[f]); faceK++; } renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = sa; INT.G.visible = iv; coatCarro.value = 1;
}
function ajusta() { const e = $("palco"), w = e.clientWidth, h = e.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener("resize", ajusta);

// ---------- controles ----------
for (const [id, k] of [["c-esq", "esq"], ["c-dir", "dir"], ["m-esq", "esq"], ["m-dir", "dir"], ["m-gas", "gas"], ["m-re", "re"]]) { const e = $(id), on = (v) => (ev) => { ev.preventDefault(); T[k] = v; e.classList.toggle("on", !!v); if (v) { som.inicia(); try { e.setPointerCapture(ev.pointerId); } catch (x) {} } }; e.addEventListener("pointerdown", on(1)); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) e.addEventListener(t, on(0)); e.addEventListener("contextmenu", (x) => x.preventDefault()); }
{ const e = $("alav"); let at = false; const mv = (ev) => { const r = e.getBoundingClientRect(); alavanca(1 - clamp((ev.clientY - r.top) / r.height, 0, 1) * 1.5); if (Math.abs(b.alav) < .08) alavanca(0); }; e.addEventListener("pointerdown", (ev) => { at = true; som.inicia(); try { e.setPointerCapture(ev.pointerId); } catch (x) {} mv(ev); }); e.addEventListener("pointermove", (ev) => at && mv(ev)); for (const t of ["pointerup", "pointercancel"]) e.addEventListener(t, () => { at = false; }); }
{ const e = $("tela"); let p = null; e.addEventListener("pointerdown", (v) => { p = [v.clientX, v.clientY]; olhar.at = true; try { e.setPointerCapture(v.pointerId); } catch (x) {} }); e.addEventListener("pointermove", (v) => { if (!p) return; olhar.y = clamp(olhar.y + (v.clientX - p[0]) * .0045, -2.8, 2.8); olhar.p = clamp(olhar.p + (v.clientY - p[1]) * .0035, -.7, .6); p = [v.clientX, v.clientY]; olhar.tq = S.t0; }); for (const t of ["pointerup", "pointercancel"]) e.addEventListener(t, () => { p = null; olhar.at = false; olhar.tq = S.t0; }); }
const TEC = { ArrowLeft: "esq", a: "esq", ArrowRight: "dir", d: "dir", ArrowUp: "gas", w: "gas", ArrowDown: "re", s: "re" };
addEventListener("keydown", (e) => { const k = TEC[e.key] || TEC[e.key.toLowerCase()]; if (S.modo === "menu") return; if (k) { T[k] = 1; e.preventDefault(); } else if (!e.repeat) { if (e.key === "c" || e.key === "C") trocaCam(); if (e.key === "b" || e.key === "B" || e.key === "h") buzina(); if (e.key === "Escape" || e.key === "p") pausa(); if ((e.key === "Enter" || e.key === " ") && !$("b-acao").hidden && document.activeElement !== $("b-acao")) { e.preventDefault(); S.acao && S.acao(); } } });
addEventListener("keyup", (e) => { const k = TEC[e.key] || TEC[e.key.toLowerCase()]; if (k) T[k] = 0; }); addEventListener("blur", () => { for (const k in T) T[k] = 0; });
function trocaCam() { if (pe.on) return; S.cam = (S.cam + 1) % 3; olhar.y = olhar.p = 0; camBotao(); }
function buzina() { const cp = S.modo === "capitao"; som.buzina(cp ? "balsa" : "carro", S.calmo); if (cp) { let n = 0; for (const l of lanchas) if (l.on && !(l.esp > 0) && Math.hypot(l.x - b.x, l.z - b.z) < 210) { l.esp = 7; const ff = Math.sign((l.x - b.x) * Math.sin(l.h)); if (ff < 0 && Math.abs(l.x - b.x) < 120) l.ha = Math.atan2(Math.sign(l.x - b.x) || 1, .35); n++; } if (n) uma("bz" + (S.tv / 25 | 0), () => { pt("Alertou com a buzina", 5); aviso("A lancha viu você e abriu caminho", "bom"); }); } }
function pausa(v) { if (S.modo === "menu" || S.fase === "fim") return; S.pausa = v ?? !S.pausa; $("pausa").hidden = !S.pausa; }
$("b-cam").onclick = trocaCam; $("b-buz").onclick = buzina; $("b-pausa").onclick = () => pausa(); $("b-volta").onclick = () => pausa(false); $("b-menu").onclick = $("f-menu").onclick = irMenu; $("b-acao").onclick = () => S.acao && S.acao(); $("b-som").onclick = $("b-som2").onclick = () => { som.liga(!som.on); for (const i of ["b-som", "b-som2"]) $(i).textContent = som.on ? "🔊 Som ligado" : "🔇 Som desligado"; };
$("g-pe").onclick = () => { ficaEmPe = true; gira(); };
$("b-vel").onclick = () => { S.vel = S.vel === 1 ? 4 : 1; $("b-vel").classList.toggle("on", S.vel > 1); }; $("f-outra").onclick = () => { S.origem = dest(); comeca(S.modo); };
const grupo = (id, fn) => $(id).querySelectorAll("button").forEach((e) => e.addEventListener("click", () => { $(id).querySelectorAll("button").forEach((q) => q.setAttribute("aria-pressed", q === e)); fn(e.dataset.v); }));
grupo("g-ori", (v) => { S.origem = v; posicionaTerminais(); }); grupo("g-cli", (v) => { S.cli = v; if (v !== "real") { S.clima = v; amb.aplicar(v, S.mar); } }); grupo("g-car", (v) => { C.tipo = v; }); grupo("g-cor", (v) => { C.cor = +v; });
async function climaReal() { const [a, m] = await Promise.all([fetch("https://api.open-meteo.com/v1/forecast?latitude=-23.81&longitude=-45.40&current=precipitation,is_day,cloud_cover&timezone=America%2FSao_Paulo").then((r) => r.json()), fetch("https://marine-api.open-meteo.com/v1/marine?latitude=-23.78&longitude=-45.36&current=wave_height").then((r) => r.json()).catch(() => null)]); const c = a.current, h = +c.time.slice(11, 13), o = m?.current?.wave_height ?? .4; return { clima: c.precipitation > .1 ? "chuva" : !c.is_day ? "noite" : h >= 17 ? "tarde" : "dia", mar: clamp(.18 + o * .45, .2, .85) }; }
async function comeca(m) {
  som.inicia(); deita(); S.calmo = $("o-calmo").checked; S.ajuda = $("o-ajuda").checked; S.pausa = false; $("pausa").hidden = true; S.mar = S.calmo ? .14 : S.clima === "chuva" ? .62 : .32;
  if (S.cli === "real") { try { const r = await Promise.race([climaReal(), new Promise((_, n) => setTimeout(n, 3500))]); S.clima = r.clima; S.mar = S.calmo ? .14 : r.mar; } catch (e) { S.clima = "dia"; } }
  for (const k in T) T[k] = 0; alavanca(0); m === "capitao" ? iniciaCapitao() : iniciaMotorista(); $("b-vel").hidden = true; $("atraca").hidden = true;
}
$("j-cap").onclick = () => comeca("capitao"); $("j-mot").onclick = () => comeca("motorista");
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (S.modo !== "menu") pausa(true); som.suspende(); } else som.volta(); });

ajusta(); irMenu(); tick(.016); $("carrega").hidden = true; requestAnimationFrame(quadro);
window.J3D = { S, b, C, T, pe, olhar, cam, tick, comeca, irMenu, renderer, frota, alavanca, trocaCam, carros: () => carros, slot: () => slot, lanchas, npc: () => npc, amb, cena, simula, cine, INT, reflexo };
