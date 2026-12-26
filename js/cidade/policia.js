// Atropelamento (sem sangue: a pessoa cai, os outros correm e ela se levanta) e perseguição policial com nível de procurado
import { THREE, V, clamp, lerp, Montador, texTela } from "../jogo3d/base.js";

const ang = (e) => Math.atan2(Math.sin(e), Math.cos(e));
export function criaPolicia({ cena, W, malha, frota, G, leve, fala, multa, preso }) {
  const NV = leve ? 2 : 4, carros = [], gl = { r: new THREE.MeshStandardMaterial({ color: 0x7a0f12, emissive: 0xff1a12, emissiveIntensity: 0, roughness: .25 }), b: new THREE.MeshStandardMaterial({ color: 0x0d2a80, emissive: 0x1a50ff, emissiveIntensity: 0, roughness: .25 }) };
  // adesivos e giroflex da viatura (viatura genérica, sem brasão oficial)
  const txt = (w, h, fn) => { const t = texTela(w, h, fn); t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, roughness: .45, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 }); };
  const mLado = txt(768, 128, (g) => { g.clearRect(0, 0, 768, 128); g.fillStyle = "#14161a"; g.beginPath(); g.moveTo(0, 84); g.lineTo(768, 46); g.lineTo(768, 78); g.lineTo(0, 116); g.fill(); g.fillStyle = "#b3141c"; g.beginPath(); g.moveTo(0, 116); g.lineTo(768, 78); g.lineTo(768, 90); g.lineTo(0, 128); g.fill(); g.font = "900 62px Montserrat,Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#14161a"; g.fillText("POLÍCIA", 384, 34); });
  const mTeto = txt(256, 128, (g) => { g.clearRect(0, 0, 256, 128); g.font = "900 58px Montserrat,Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#14161a"; g.fillText("POLÍCIA", 128, 64, 240); });
  const TIPO = "suv", barra = new Montador(); barra.caixa(1.16, .05, .34, 0x15171a, 0, 0, 0); barra.caixa(.2, .1, .26, 0xd9dde0, 0, .07, 0);
  const gBar = barra.geo(), gLuz = new THREE.BoxGeometry(.46, .12, .28), mBar = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }), halo = texTela(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.25, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  for (let i = 0; i < NV; i++) {
    const c = frota.novo(TIPO, 0xf1f2f0); c.vis = false; c.on = false; c.v = 0; const k = new THREE.Group(); k.matrixAutoUpdate = false; k.visible = false; const H = 1.62;
    const b = new THREE.Mesh(gBar, mBar); b.position.set(0, H, -.12); k.add(b); c.ls = []; for (const [s, m, cor] of [[-1, gl.r, 0xff2a1c], [1, gl.b, 0x2a62ff]]) { const l = new THREE.Mesh(gLuz, m); l.position.set(s * .35, H + .09, -.12); k.add(l); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: cor, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); h.position.set(s * .4, H + .14, -.12); h.scale.setScalar(1.6); k.add(h); c.ls.push(h); }
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.3, .38), mLado); p.position.set(s * (c.w / 2 + .012), .86, -.06); p.rotation.y = s * Math.PI / 2; k.add(p); }
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(1, .5).rotateX(-Math.PI / 2), mTeto); cp.position.set(0, 1.17, 1.42); cp.rotation.x = .15; cp.rotation.order = "YXZ"; k.add(cp);
    k.traverse((o) => { if (o.isMesh) o.castShadow = false; }); cena.add(k); c.k = k; carros.push(c);
  }
  let alvo = null, tA = 0, tP = 0, perto = 1e9, detido = 0, some = 0, ultimo = -99, T = 0, visto = false, busca = 0;
  const S = { nivel: 0, vitimas: 0, carros, get perto() { return perto; }, get fuga() { return S.nivel ? clamp(some / S.tempoFuga, 0, 1) : 0; }, get tempoFuga() { return 10 + S.nivel * 3; } };
  const derruba = (p, C) => {
    const s = Math.sign(C.v) || 1, v = Math.abs(C.v), fx = Math.sin(C.h) * s, fz = Math.cos(C.h) * s, l = (p.x - C.x) * Math.cos(C.h) - (p.z - C.z) * Math.sin(C.h);
    p.queda = { t: 0, vx: fx * v * .62 + Math.cos(C.h) * l * .9, vz: fz * v * .62 - Math.sin(C.h) * l * .9, vy: 1.2 + v * .13, y: 0, dir: Math.cos(p.h - C.h) * s > 0 ? 1 : -1, dur: 5.5 + Math.random() * 3 }; G.anda(p, 0);
    for (const q of G.vivos) if (q !== p && q.ped && !q.queda && Math.hypot(q.x - p.x, q.z - p.z) < 26) q.foge = 5 + Math.random() * 3;
  };
  // encosta do carro numa pessoa
  const bate = (C, eu) => { const v = Math.abs(C.v); if (v < 2.2) return; const s = Math.sin(C.h), k = Math.cos(C.h); for (const p of G.vivos) { if (!p.vis || p.queda || p === eu) continue; const dx = p.x - C.x, dz = p.z - C.z; if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue; const f = dx * s + dz * k, l = dx * k - dz * s; if (Math.abs(f) < C.l / 2 + .32 && Math.abs(l) < 1.12) { derruba(p, C); C.v *= .86; S.vitimas++; ultimo = T; S.sobe(); multa(p); } } };
  const cai = (dt) => { for (const p of G.vivos) { const q = p.queda; if (!q) continue; q.t += dt; if (q.t < 1.6) { const a = Math.exp(-2.6 * dt); const nx = p.x + q.vx * dt, nz = p.z + q.vz * dt, b = W.colide(nx, nz, .4); if (b) { p.x = b.x; p.z = b.z; q.vx = q.vz = 0; } else { p.x = nx; p.z = nz; } if (q.y <= 0 && q.vy < 0) { q.y = 0; q.vx *= a; q.vz *= a; } else { q.vy -= 9.8 * dt; q.y = Math.max(0, q.y + q.vy * dt); } }
      const de = clamp(q.t / .42, 0, 1), le = clamp((q.t - q.dur) / 1.5, 0, 1); p.tomba = q.dir * Math.PI / 2 * .97 * (de * de * (3 - 2 * de)) * (1 - le * le * (3 - 2 * le)); p.y = W.alt(p.x, p.z) + .02 + q.y + .13 * Math.abs(Math.sin(p.tomba)); if (le >= 1) { p.queda = null; p.tomba = 0; p.y = W.alt(p.x, p.z) + .02; } } };
  const nasce = (c, j) => { for (let t = 0; t < 40; t++) { const a = Math.random() * 6.283, d = 75 + Math.random() * (75 + t * 5), r = W.pertoRua(j.x + Math.sin(a) * d, j.z + Math.cos(a) * d, 40, (q) => q.carro && !q.c && q.k !== "service"); if (!r || Math.hypot(r.x - j.x, r.z - j.z) < 60 || W.mar(r.x, r.z) < 4 || W.colide(r.x, r.z, 1.4) || carros.some((o) => o !== c && o.on && Math.hypot(o.x - r.x, o.z - r.z) < 14)) continue; const m = alvo && malha.rota(alvo, r.x, r.z); if (!m || m.m > 420 + t * 14) continue; const p = m.p[1] || [j.x, j.z]; c.x = r.x; c.z = r.z; c.h = Math.atan2(p[0] - r.x, p[1] - r.z); c.v = 9; c.on = c.vis = true; c.rota = m.p; c.tr = 0; c.pr = 0; c.re = 0; return true; } return false; };
  const segue = (c, dt, j, aPe) => {
    const dx = j.x - c.x, dz = j.z - c.z, d = Math.hypot(dx, dz); if ((c.tr -= dt) < 0) { c.tr = .45 + Math.random() * .2; c.rota = alvo ? malha.rota(alvo, c.x, c.z)?.p : null; }
    let tx = j.x, tz = j.z; if (d > 24 && c.rota && c.rota.length > 1) { let r = 7 + c.v * .55; for (let i = 1; i < c.rota.length; i++) { const a = i === 1 ? [c.x, c.z] : c.rota[i - 1], b = c.rota[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); tx = b[0]; tz = b[1]; if (L >= r) { tx = a[0] + (b[0] - a[0]) * r / L; tz = a[1] + (b[1] - a[1]) * r / L; break; } r -= L; } } else { const vj = j.v || 0; tx += Math.sin(j.h) * vj * .35; tz += Math.cos(j.h) * vj * .35; }
    const e = ang(Math.atan2(tx - c.x, tz - c.z) - c.h), vmx = 13.5 + S.nivel * 2.2; let vm = vmx * (1 - clamp(Math.abs(e) * .75, 0, .72)); const pare = aPe ? 5.5 : 6.2; if (d < 26) vm = Math.min(vm, Math.max(Math.abs(j.v || 0) * 1.06 + (d - pare) * .85, d < pare ? 0 : 2.4)); if (d < pare && Math.abs(j.v || 0) < 1.5) vm = 0;
    if (c.re > 0) { c.re -= dt; c.v += clamp(-4.5 - c.v, -10 * dt, 10 * dt); c.h -= clamp(e, -1, 1) * .9 * dt; } else { c.v += clamp(vm - c.v, -11 * dt, 6.2 * dt); c.h += clamp(e, -1, 1) * clamp(Math.abs(c.v) * .32, 0, 2.3) * dt; if (Math.abs(c.v) < 1 && vm > 2) { c.pr += dt; if (c.pr > 1.1) { c.pr = 0; c.re = 1.1; } } else c.pr = 0; }
    c.x += Math.sin(c.h) * c.v * dt; c.z += Math.cos(c.h) * c.v * dt; const s = Math.sin(c.h), k = Math.cos(c.h); for (const o of [1.35, -1.35]) { const x = c.x + s * o, z = c.z + k * o, b = W.colide(x, z, .95); if (b) { c.x += b.x - x; c.z += b.z - z; c.v *= .86; } } if (W.mar(c.x, c.z) < 1.5) { c.x -= s * c.v * dt * 1.5; c.z -= k * c.v * dt * 1.5; c.v *= .3; }
    return d;
  };
  Object.assign(S, {
    bate, cai,
    sobe(n = 1) { const a = S.nivel; S.nivel = Math.min(5, S.nivel + n); some = 0; if (!a) { visto = false; busca = 0; alvo = null; tA = 0; tP = 1.2; } return a; },
    zera() { S.nivel = 0; some = detido = 0; perto = 1e9; for (const c of carros) { c.on = c.vis = false; c.k.visible = false; } },
    limpaRua() { S.zera(); S.vitimas = 0; for (const p of G.vivos) if (p.queda) { p.queda = null; p.tomba = 0; } },
    passo(dt, j, C, aPe, outros, t) {
      T = t; if (!aPe) bate(C, null); cai(dt); perto = 1e9; if (!S.nivel) return; if ((tA -= dt) < 0) { tA = 1.1; alvo = malha.destino(j.x, j.z) || alvo; }
      const n = Math.min(NV, S.nivel + (leve ? 0 : 1)); if ((tP -= dt) < 0 && some === 0) { tP = 1.6; const l = carros.slice(0, n).find((c) => !c.on); if (l) nasce(l, j); }
      busca += dt; if (perto < 110 || carros.some((c) => c.on && Math.hypot(c.x - j.x, c.z - j.z) < 110)) visto = true;
      for (const c of carros) { if (!c.on) continue; const d = segue(c, dt, j, aPe); perto = Math.min(perto, d); if (d > 260) { c.on = c.vis = false; continue; }
        for (const o of carros) if (o !== c && o.on) { const x = c.x - o.x, z = c.z - o.z, q = Math.hypot(x, z); if (q < 3.4 && q > .01) { c.x += x / q * (3.4 - q) * .5; c.z += z / q * (3.4 - q) * .5; } } for (const l of outros) for (const o of l) if (o.vis && Math.abs(o.x - c.x) < 4 && Math.abs(o.z - c.z) < 4) { const x = c.x - o.x, z = c.z - o.z, q = Math.hypot(x, z); if (q < 2.5 && q > .01) { c.x += x / q * (2.5 - q); c.z += z / q * (2.5 - q); c.v *= 1 - 1.2 * dt; } }
        c.giro = (c.giro || 0) + c.v * dt / .33; W.assenta(c); }
      // fugir: ficar longe das viaturas por um tempo. Prisão: parar com a viatura encostada.
      const longe = perto > (aPe ? 40 : 65); if (longe && (visto || busca > 40)) { some += dt; if (some > S.tempoFuga) { S.zera(); fala("Você despistou a polícia", "bom"); return; } } else some = Math.max(0, some - dt * 2);
      if (perto < (aPe ? 7.5 : 8.5) && Math.abs(j.v || 0) < (aPe ? 6 : 1.7)) { detido += dt; if (detido > (aPe ? 1.4 : 2.2)) { const nv = S.nivel; S.limpaRua(); preso(nv); } } else detido = Math.max(0, detido - dt * 1.5);
    },
    desenha(t, noite) { const f = (t * 2.6) % 1, a = f < .5 && (f * 8) % 1 < .6, b = f >= .5 && (f * 8) % 1 < .6; gl.r.emissiveIntensity = a ? 9 : .25; gl.b.emissiveIntensity = b ? 11 : .25; for (const c of carros) { c.k.visible = c.on && c.vis; if (!c.k.visible) continue; frota.desenha(c); c.k.matrix.copy(c.m); c.k.matrixWorldNeedsUpdate = true; c.ls[0].material.opacity = a ? .35 + noite * .65 : 0; c.ls[1].material.opacity = b ? .4 + noite * .6 : 0; const e = 1.1 + noite * 1.3; c.ls[0].scale.setScalar(e); c.ls[1].scale.setScalar(e); } },
    mapa(g, t) { for (const c of carros) if (c.on) { g.fillStyle = (t * 4) % 1 < .5 ? "#ff2a1c" : "#2a62ff"; g.beginPath(); g.arc(c.x, c.z, 7, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); } },
  });
  return S;
}
