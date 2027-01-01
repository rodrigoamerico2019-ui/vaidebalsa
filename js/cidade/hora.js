// Passagem do dia: 30 minutos de jogo a cada 5 segundos (24 h em 4 minutos)
import { THREE, V, clamp, lerp, passo as suav } from "../jogo3d/base.js";
import { CLIMAS } from "../jogo3d/ambiente.js";
const CK = ["corSol", "zen", "hor", "chao", "corNuvem", "fundo", "raso", "nevoa", "serra"], NK = ["fSol", "amb", "nuvem", "expo", "dens", "estrela", "noite"];
const K = (b, o = {}) => { const s = { ...CLIMAS[b], estrela: b === "noite" ? 1 : 0, noite: b === "noite" ? 1 : 0, ...o }, r = {}; s.dens = Math.min(.0011, 1.9 / (o.d1 ?? s.dist[1])); for (const k of CK) r[k] = new THREE.Color(s[k]); for (const k of NK) r[k] = s[k]; r.g = REAL[o.g || b]; return r; };
// cor natural: contraste de filme, sem saturação artificial. [sombras, luzes, saturação, contraste, exposição, brilho, raios]
const REAL = { dia: [[.975, 1, 1.03], [1.03, 1, .955], .96, 1.12, 1.04, .26, .20], tarde: [[.95, .99, 1.06], [1.06, 1, .92], .97, 1.11, 1.03, .40, .48], noite: [[.92, .98, 1.08], [1.05, 1, .94], .92, 1.07, 1.05, .62, 0] };
export function criaHora(amb, W, leve) {
  const SR = 0xdfd6bd, MR = { raso: 0x2a6f70, fundo: 0x0b3a48 }, dia = K("dia", { d0: 380, d1: 4600, serra: SR, ...MR }), noite = K("noite", { amb: .95, expo: 1.55 }), azul = K("noite", { zen: 0x1a3566, hor: 0x5a6f9c, chao: 0x2a3550, nevoa: 0x44587f, corNuvem: 0x4a567a, amb: 1.25, expo: 1.35, fSol: .25, corSol: 0x9fb8e8, estrela: .25, noite: .75, serra: 0x5d6d90, fundo: 0x08243a, raso: 0x174556 }), ouro = K("tarde", { noite: .25, amb: 1.2 }), manha = K("tarde", { corSol: 0xffc18a, zen: 0x4a78b0, hor: 0xffd3a4, nevoa: 0xe6c3a0, noite: .1 }), quase = K("dia", { corSol: 0xffe0b4, zen: 0x3a78bf, hor: 0xd8dccf, nevoa: 0xcfd6d2, d0: 380, d1: 4600, serra: 0xe2cfb0, ...MR });
  const Q = [[0, noite], [4.6, noite], [5.5, azul], [6.3, manha], [7.6, quase], [9.5, dia], [15.5, dia], [17, quase], [18.1, ouro], [18.9, azul], [19.8, noite], [24, noite]];
  const c = {}; for (const k of CK) c[k] = new THREE.Color(); const g = [[1, 1, 1], [1, 1, 1], 1, 1, 1, 1, 0], d = V(); let tC = 0, tE = 0, n = 0; const mix = (a, b, f) => a.map((x, i) => Array.isArray(x) ? x.map((y, j) => lerp(y, b[i][j], f)) : lerp(x, b[i], f));
  const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  const H = { ceu: null, h: 9, dia: new Date().getDay(), noite: 0, nome: "dia", grade: g,
    passo(dt, t, ja) {
      H.h += dt * .1; if (H.h >= 24) { H.h -= 24; H.dia = (H.dia + 1) % 7; } let i = 0; while (i < Q.length - 2 && Q[i + 1][0] <= H.h) i++; const [ha, A] = Q[i], [hb, B] = Q[i + 1], f = suav(0, 1, (H.h - ha) / (hb - ha)); for (const k of CK) c[k].copy(A[k]).lerp(B[k], f); for (const k of NK) c[k] = lerp(A[k], B[k], f); H.grade = mix(A.g, B.g, f);
      const s = (H.h - 5.6) / 13 * Math.PI, dd = H.h > 5.6 && H.h < 18.6; if (dd) d.set(Math.cos(s), Math.max(.045, Math.sin(s)), .30 - .12 * Math.sin(s)).normalize(); else { const l = ((H.h + 24 - 18.6) % 24) / 11 * Math.PI; d.set(Math.cos(l) * .8, .28 + .6 * Math.sin(l), -.42).normalize(); }
      const bo = dd ? suav(0, .16, Math.sin(s)) : suav(0, .10, Math.sin(clamp(((H.h + 24 - 18.6) % 24) / 11, 0, 1) * Math.PI)); c.fSol *= .04 + .96 * bo; H.noite = c.noite; H.nome = H.h > 6.8 && H.h < 17.2 ? "dia" : H.h > 5.8 && H.h < 18.7 ? "tarde" : "noite"; n++;
      let r = 0; if (ja || (tC -= dt) < 0) { r = 1; tC = leve ? 1.1 : .5; } if (ja || (tE -= dt) < 0) { r = 2; tE = leve ? 7 : 3.5; } if (H.ceu) H.ceu(c, d, c.noite, r || ja); amb.livre(c, d, c.noite, .34, r); W.noite(suav(.15, .8, c.noite));
    },
    diaTxt: () => DIAS[H.dia], txt() { const m = Math.floor(H.h * 6) * 10; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }, icone() { return H.nome === "dia" ? "☀️" : H.nome === "tarde" ? "🌅" : "🌙"; },
  };
  return H;
}
