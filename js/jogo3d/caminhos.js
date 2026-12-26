// Trajeto real dos carros nos dois terminais. Traçado das ruas: © colaboradores do OpenStreetMap (ODbL), conferido nos vídeos de drone.
// Medidas em metros, no referencial do terminal: z < 0 é terra, z > 0 é mar. "d" é a distância da beira da ponte para dentro da cidade.
import { THREE, V } from "./base.js";

const PTS = {
  ss: {
    entrada: [[-3.1, -14], [-5.8, -25], [-16, -38], [-33, -47.5], [-57.7, -61], [-73, -75], [-84, -95.9], [-95, -121.8], [-108, -147], [-121, -174], [-135, -224], [-150.4, -279]],
    saida: [[3.1, -14], [1, -28], [-11, -46.5], [-29, -61], [-47.5, -81], [-65.7, -114.6], [-76.6, -150.4], [-79, -194], [-79, -237]],
    fila: [[-7.5, -25], [-16, -31], [-29, -36], [-45, -36.8], [-62.6, -36.4], [-78, -41.5], [-92, -58], [-101, -79.5], [-109, -104], [-129, -160], [-147, -224], [-164, -286]],
  },
  ib: {
    entrada: [[-3.1, -14], [-2, -30], [2.5, -51], [6.5, -66.7], [10, -81.9], [10.6, -93.5], [2.6, -109.7], [-7.6, -121.4], [-18.1, -131.7], [-41.8, -155.3], [-62.4, -172.8], [-84, -186]],
    saida: [[3.1, -14], [6.5, -30], [13, -46], [18.5, -63], [24.5, -79], [40, -118], [50.4, -140], [55, -152], [59, -167], [58, -182.5], [55.3, -196]],
  },
};
function via(pts, x0) {
  const P = (x0 === undefined ? [] : [[x0, 0], [x0, -7]]).concat(pts), n = P.length, a = P[n - 2], b = P[n - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); P.push([b[0] + (b[0] - a[0]) / l * 120, b[1] + (b[1] - a[1]) / l * 120]);
  const c = new THREE.CatmullRomCurve3(P.map((p) => V(p[0], 0, p[1])), false, "centripetal"), L = Math.floor(c.getLength()); c.arcLengthDivisions = 900; c.updateArcLengths(); const q = c.getSpacedPoints(L), N = q.length;
  const em = (d) => { if (d <= 0) return [q[0].x, q[0].z - d]; const i = Math.min(N - 2, Math.floor(d)), t = Math.min(1, d - i); return [q[i].x + (q[i + 1].x - q[i].x) * t, q[i].z + (q[i + 1].z - q[i].z) * t]; };
  const o = { L: N - 1, em,
    pos(d, lat = 0) { const a = em(d + .6), b = em(d - .6), h = Math.atan2(b[0] - a[0], b[1] - a[1]), p = em(d); return { x: p[0] - Math.cos(h) * lat, z: p[1] + Math.sin(h) * lat, h }; },   // h aponta para o mar; lat > 0 é a direita de quem vai para o mar
    proj(x, z, dica) { let m = 1e9, k = 0; const i0 = dica === undefined ? 0 : Math.max(0, Math.floor(dica) - 14), i1 = dica === undefined ? N - 1 : Math.min(N - 1, Math.floor(dica) + 14); for (let i = i0; i <= i1; i++) { const e = (q[i].x - x) ** 2 + (q[i].z - z) ** 2; if (e < m) { m = e; k = i; } } const p = o.pos(k), dx = x - p.x, dz = z - p.z; return { d: k - (dx * Math.sin(p.h) + dz * Math.cos(p.h)), lat: -dx * Math.cos(p.h) + dz * Math.sin(p.h) }; },
    dist(x, z) { let m = 1e9; for (let i = 0; i < N; i += 4) m = Math.min(m, (q[i].x - x) ** 2 + (q[i].z - z) ** 2); return Math.sqrt(m); } };
  return o;
}
const memo = {};
export function caminhos(k) {
  if (memo[k]) return memo[k];
  const p = PTS[k], o = { entrada: via(p.entrada, -3.1), saida: via(p.saida, 3.1), fila: p.fila ? via(p.fila) : null };
  o.dist = (x, z) => Math.min(o.entrada.dist(x, z), o.saida.dist(x, z), o.fila ? o.fila.dist(x, z) : 1e9);
  return memo[k] = o;
}
// faixa de chão acompanhando a via
export function fitaVia(v, d0, d1, larg, lat, y, m = 6) {
  const p = [], u = [], ix = [], n = Math.max(1, Math.round((d1 - d0) / 2)); for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n, w = typeof larg === "function" ? larg(d) : larg; for (const s of [-1, 1]) { const q = v.pos(d, lat + s * w / 2); p.push(q.x, y, q.z); u.push((s * w / 2) / m, d / m); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); } return g;
}
