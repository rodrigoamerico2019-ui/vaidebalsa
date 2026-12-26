// Céu real: estrelas do catálogo Yale Bright Star (5ª ed.), giradas para o Canal de São Sebastião na data e hora de agora
import { THREE, V } from "./base.js";
const G = Math.PI / 180, LAT = -23.814 * G, LON = -45.388, RUMO_SS = 119.7;   // rumo real São Sebastião → Ilhabela
export function criaCeuReal(leve) {
  const grupo = new THREE.Group(); grupo.visible = false;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, pr: { value: 1 }, br: { value: 1 } },
    vertexShader: `attribute float mag,bv;uniform float t,pr,br;varying vec3 c;varying float f;void main(){vec4 m=modelMatrix*vec4(position,1.);vec3 d=normalize(m.xyz-modelMatrix[3].xyz);
      float L=pow(10.,-.4*(mag-1.6)),ex=smoothstep(.015,.22,d.y),ci=1.+(1.-ex)*.35*sin(t*7.+position.x*3.1)+.16*sin(t*4.3+position.z*2.7);
      float s=clamp(1.7+2.9*pow(L,.36),1.9,9.);c=mix(mix(vec3(.62,.76,1.),vec3(1.),smoothstep(-.3,.35,bv)),vec3(1.,.70,.42),smoothstep(.35,1.7,bv));
      f=clamp(2.6*pow(L,.50),.22,14.)*ci*mix(.12,1.,ex)*step(.005,d.y)*br;gl_PointSize=s*pr;gl_Position=projectionMatrix*viewMatrix*m;}`,
    fragmentShader: "varying vec3 c;varying float f;void main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;gl_FragColor=vec4(c*f*pow(1.-r,2.2)*1.7,1.);}" });
  fetch("img/jogo3d/estrelas.bin").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => {
    const d = new DataView(b), lim = leve ? 5.4 : 9, p = [], m = [], v = [];
    for (let i = 0; i + 6 <= b.byteLength; i += 6) { const mg = d.getUint8(i + 4) / 28 - 2; if (mg > lim) break; const ra = d.getUint16(i, true) / 65535 * 6.283185, de = d.getInt16(i + 2, true) / 32767 * 1.570796; p.push(Math.cos(de) * Math.cos(ra) * 5000, Math.cos(de) * Math.sin(ra) * 5000, Math.sin(de) * 5000); m.push(mg); v.push(d.getUint8(i + 5) / 100 - .4); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("mag", new THREE.Float32BufferAttribute(m, 1)); g.setAttribute("bv", new THREE.Float32BufferAttribute(v, 1));
    const s = new THREE.Points(g, mat); s.frustumCulled = false; s.renderOrder = -9; s.matrixAutoUpdate = false; grupo.add(s); o.pts = s; s.matrix.copy(o.M);
  }).catch(() => {});
  const eq = (ra, de) => V(Math.cos(de * G) * Math.cos(ra * G), Math.cos(de * G) * Math.sin(ra * G), Math.sin(de * G));
  const o = { G: grupo, M: new THREE.Matrix4(), polo: V(), centro: V(), lua: V(), pts: null, brilho(v) { mat.uniforms.br.value = v; },
    // de dia o jogo mostra o céu das 23h; à noite, o céu deste exato momento
    hora() { const n = new Date(), h = (n.getUTCHours() + 21 + n.getUTCMinutes() / 60) % 24; if (h >= 19.5 || h < 4.5) return n; const q = new Date(n); q.setUTCHours(26 - 24, 0, 0, 0); return q; },
    orienta(origem) {
      const jd = o.hora().getTime() / 864e5 + 2440587.5, d = jd - 2451545, lst = (280.46062 + 360.98564737 * d + LON) * G, B = (RUMO_SS + (origem === "ib" ? 180 : 0)) * G;
      // equatorial → leste, norte, zênite → eixos do jogo (z = rumo da travessia, x = esquerda dele)
      const cl = Math.cos(lst), sl = Math.sin(lst), cf = Math.cos(LAT), sf = Math.sin(LAT), E = [-sl, cl, 0], N = [-sf * cl, -sf * sl, cf], Z = [cf * cl, cf * sl, sf], cb = Math.cos(B), sb = Math.sin(B);
      const X = E.map((e, i) => -(e * cb - N[i] * sb)), F = E.map((e, i) => e * sb + N[i] * cb); o.M.set(X[0], X[1], X[2], 0, Z[0], Z[1], Z[2], 0, F[0], F[1], F[2], 0, 0, 0, 0, 1);
      o.polo.copy(eq(192.859, 27.128)).applyMatrix4(o.M); o.centro.copy(eq(266.405, -28.936)).applyMatrix4(o.M);
      const Lm = (218.316 + 13.176396 * d), Mm = (134.963 + 13.064993 * d) * G, Fm = (93.272 + 13.22935 * d) * G, la = (Lm + 6.289 * Math.sin(Mm)) * G, be = 5.128 * Math.sin(Fm) * G, ep = 23.439 * G, x = Math.cos(be) * Math.cos(la), y = Math.cos(be) * Math.sin(la), z = Math.sin(be);
      o.lua.set(x, y * Math.cos(ep) - z * Math.sin(ep), y * Math.sin(ep) + z * Math.cos(ep)).applyMatrix4(o.M).normalize(); if (o.pts) { o.pts.matrix.copy(o.M); o.pts.matrixWorldNeedsUpdate = true; }
    },
    passo(t) { mat.uniforms.t.value = t; mat.uniforms.pr.value = Math.max(1, Math.min(2, devicePixelRatio || 1)); } };
  o.orienta("ss"); return o;
}
