// Carros modelados por seções (sem marca), desenhados em lote
import { THREE, V, Montador, clamp, rnd, tela } from "./base.js";
import MOD from "./modelos.js";

// ---- carroceria moldada pelo contorno das fotos, com a própria foto projetada (lado, cima, frente, traseira)
const ESP = { hatch: [.52, 1.09, .10, .075], seda: [.59, 1.11, .10, .075], suv: [.53, 1.19, .11, .085], picape: [.86, 1.33, .12, .10], van: [1.52, 1.46, .11, .17], bau: [2.87, 1.90, .10, .20] };   // retrovisor: z, y, meia largura, meia altura
export const DIM = { hatch: [1.74, 3.98], seda: [1.80, 4.55], suv: [1.84, 4.3], picape: [1.92, 5.05], van: [2.0, 5.5], bau: [2.2, 6.6] };
const maxi = (a) => a.reduce((x, y) => Math.max(x, y), 0);
function amostra(a, t) { const f = clamp(t, 0, 1) * (a.length - 1), i = Math.min(a.length - 2, Math.floor(f)); return a[i] + (a[i + 1] - a[i]) * (f - i); }
function malhaCarro(tipo, lo) {
  const m = MOD[tipo], L = m.L, H = m.H, mw = DIM[tipo][0] / 2, W = mw / maxi(m.f), wm = maxi(m.w), P = [], T = [], CE = [], ix = [], N0 = [];
  const larg = (y) => tipo === "bau" ? (y < 1.9 ? 1.01 : 1.01 - .10 * clamp((y - 1.9) / .75, 0, 1)) : W * amostra(m.f, Math.max(y, .42) / H);
  const vert = (x, y, z, t = 0, cz = 0, cy = 0) => { P.push(x, y, z); T.push(t); CE.push(cz, cy); return P.length / 3 - 1; };
  const quad = (a, b, c, d) => ix.push(a, b, c, a, c, d);
  // seções
  const nz = m.t.length, S = []; for (let i = 0; i < nz; i += lo ? 5 : 1) S.push(Math.min(i, nz - 1)); if (S[S.length - 1] !== nz - 1) S.push(nz - 1);
  const cabine = 1.42, cac = null, K = lo ? 4 : 9, sec = [];
  const linha = (z, yt, yb, ew) => {
    const cr = Math.min(.045, (yt - yb) * .12), r = Math.min(tipo === "van" ? .16 : .085, (yt - yb) * .3), q = []; q.push([0, yb], [larg(yb + .1) * ew * .86, yb]);
    for (let j = 0; j < K; j++) { const y = yb + .035 + (yt - cr - r - yb - .035) * j / (K - 1); q.push([larg(y) * ew, y]); } const xe = larg(yt - cr - r) * ew, ye = yt - cr - r;
    for (const a of lo ? [.8] : [.45, .95, 1.35]) q.push([xe - r * .95 * (1 - Math.cos(a)), ye + r * Math.sin(a)]); const x1 = xe - r * .95;
    for (const k of lo ? [0] : [.66, .33, 0]) q.push([x1 * k, yt - cr * k * k]); return q.map(([x, y]) => [x, y, z]);
  };
  for (const i of S) { const z = L / 2 - m.t[i] * L; if (tipo === "bau" && z < cabine) break; let yt = m.yt[i], yb = Math.min(m.yb[i], yt - .08); if (tipo === "bau") yb = Math.max(yb, .42); sec.push(linha(z, yt, yb, clamp(m.w[i] / wm, .2, 1) * (tipo === "bau" ? 1 / Math.max(.9, amostra(m.w, .15) / wm) : 1))); }
  if (tipo === "bau") sec.push(sec[sec.length - 1].map((p) => [p[0] * .98, p[1], cabine]));
  const np = sec[0].length;
  for (const s of [1, -1]) {
    const b0 = P.length / 3; for (const q of sec) for (const p of q) { let [x, y, z] = p; if (cac && z < cac[0] && z > cac[1] && y > 1.0 && x < mw - .13) y = cac[2]; vert(x * s, y, z); }
    for (let i = 0; i < sec.length - 1; i++) for (let k = 0; k < np - 1; k++) { const a = b0 + i * np + k, c = a + np; s < 0 ? quad(a, a + 1, c + 1, c) : quad(a, c, c + 1, a + 1); }
    for (const [i, d] of [[0, 1], [sec.length - 1, -1]]) { const q = sec[i], my = (q[0][1] + q[np - 1][1]) / 2, c = vert(0, my, q[0][2]), o = q.map((p) => vert(p[0] * s, p[1], p[2])); for (let k = 0; k < np - 1; k++) s * d > 0 ? ix.push(c, o[k], o[k + 1]) : ix.push(c, o[k + 1], o[k]); }
  }
  const caixa = (x0, x1, y0, y1, z0, z1, t = 0) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, 1, 1, 1), p = g.attributes.position, b = P.length / 3; for (let i = 0; i < p.count; i++) vert(p.getX(i) + (x0 + x1) / 2, p.getY(i) + (y0 + y1) / 2, p.getZ(i) + (z0 + z1) / 2, t); for (const i of g.index.array) ix.push(b + i); };
  if (tipo === "bau") { caixa(-1.1, 1.1, .99, 3.17, -3.29, 1.35); caixa(-.98, .98, .50, 1.0, -3.2, 1.45); }
  caixa(-mw + .30, mw - .30, .36, Math.min(.95, H * .5), -L / 2 + .55, L / 2 - .55, 2);
  // rodas com a foto real da roda
  const NR = lo ? 10 : 26, lr = lo ? .20 : .23;
  m.rod.forEach(([z, r], e) => { for (const s of [1, -1]) { const xf = s * (tipo === "bau" ? 1.0 : larg(.45) * .985), xd = xf - s * lr, c0 = vert(xf - s * .035, r, z, 1, z, r), a0 = P.length / 3;
    for (let i = 0; i <= NR; i++) { const a = i / NR * Math.PI * 2, y = Math.cos(a), w = Math.sin(a); vert(xf - s * .012, r + y * r * .70, z + w * r * .70, 1, z, r); vert(xf, r + y * r * .90, z + w * r * .90, 1, z, r); vert(xf - s * .03, r + y * r, z + w * r, 3, z, r); vert(xd, r + y * r, z + w * r, 3, z, r); }
    for (let i = 0; i < NR; i++) { const a = a0 + i * 4, b = a + 4; if (s > 0) { ix.push(c0, a, b); quad(a, a + 1, b + 1, b); quad(a + 1, a + 2, b + 2, b + 1); quad(a + 2, a + 3, b + 3, b + 2); } else { ix.push(c0, b, a); quad(a, b, b + 1, a + 1); quad(a + 1, b + 1, b + 2, a + 2); quad(a + 2, b + 2, b + 3, a + 3); } } } });
  if (!lo) for (const s of [1, -1]) { const [z, y, a, h] = ESP[tipo], x = s * (larg(y) + a * .75 + .02), g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position, b = P.length / 3, pt = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < p.count; i++) vert(x + pt(p.getX(i), .6) * a, y + pt(p.getY(i), .6) * h, z + pt(p.getZ(i), .6) * .055 + (p.getX(i) * s > 0 ? -.02 : .02), 4); for (const i of g.index.array) ix.push(b + i); caixa(Math.min(s * larg(y) * .9, x), Math.max(s * larg(y) * .9, x), y - h * .9, y - h * .5, z - .02, z + .02, 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aT", new THREE.Float32BufferAttribute(T, 1)); g.setAttribute("aC", new THREE.Float32BufferAttribute(CE, 2)); g.setIndex(ix); g.computeVertexNormals();
  { const n = g.attributes.normal, meio = P.length; for (let i = 0; i < n.count; i++) if (T[i] === 0 && Math.abs(P[i * 3]) < 1e-4) { const k = Math.hypot(n.getY(i), n.getZ(i)) || 1; n.setXYZ(i, 0, n.getY(i) / k, n.getZ(i) / k); } }
  return g;
}
export const luzCarro = { value: 0 }, cuboCarro = { value: null }, coatCarro = { value: 1 };
function matCarro(tipo, leve) {
  const m = MOD[tipo], tx = new THREE.TextureLoader().load("img/jogo3d/carro-" + tipo + ".webp"); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = leve ? 4 : 8; tx.premultiplyAlpha = false;
  const v = m.v, W = DIM[tipo][0] / 2 / maxi(m.f), kt = maxi(m.w) / (DIM[tipo][0] / 2), vec = (a, k = 1, j = -1) => new THREE.Vector4(a[0] * (j === 0 ? k : 1), a[1], a[2] * (j === 2 ? k : 1), a[3]);
  const u = { tC: { value: tx }, rL: { value: vec(v.lado) }, rT: { value: vec(v.topo, kt, 2) }, rF: { value: vec(v.frente, tipo === "bau" ? 1.29 / 1.1 * .985 : 1 / W, 0) }, rB: { value: vec(v.tras, tipo === "bau" ? 1.29 / 1.1 * .985 : 1 / W, 0) }, uH: { value: m.H }, uR: { value: new THREE.Vector4(m.rod[0][0], m.rod[0][1], m.rod[1][0], m.rod[1][1]) }, uN: luzCarro, tK: cuboCarro, uK: coatCarro };
  const mat = new THREE.MeshStandardMaterial({ metalness: .3, roughness: .3, envMapIntensity: 1.0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = "attribute float aT;attribute vec2 aC;attribute float aG;varying vec3 vQ;varying vec3 vK;varying float vT;\n" + s.vertexShader
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvK=objectNormal;vQ=position;vT=aT;float gC=cos(aG),gS=sin(aG);bool gi=aT>.5&&aT<1.5||aT>2.5&&aT<3.5;if(gi)objectNormal.yz=vec2(objectNormal.y*gC-objectNormal.z*gS,objectNormal.y*gS+objectNormal.z*gC);")
      .replace("#include <begin_vertex>", "vec3 transformed=position;if(gi){vec2 d=position.yz-aC.yx;transformed.yz=aC.yx+vec2(d.x*gC-d.y*gS,d.x*gS+d.y*gC);}");
    s.fragmentShader = `varying vec3 vQ;varying vec3 vK;varying float vT;uniform sampler2D tC;uniform vec4 rL,rT,rF,rB,uR;uniform float uH,uN,uK;uniform samplerCube tK;float coC;float rgC;float mtC;vec3 emC;\n` + s.fragmentShader
      .replace("#include <color_fragment>", `
        vec3 kn=normalize(vK);vec4 cx=vec4(.012,.013,.015,0.);rgC=.75;mtC=0.;emC=vec3(0.);coC=0.;
        if(vT<1.5||vT>3.5){
          if(vT<.5&&abs(vQ.x)>.3){if(length(vec2(vQ.z,vQ.y)-uR.xy)<uR.y*1.085||length(vec2(vQ.z,vQ.y)-uR.zw)<uR.w*1.085)discard;}
          vec3 a=abs(kn);a.y*=kn.y<0.?0.:1.;vec3 w=pow(a,vec3(7.));w.z*=1.25;if(vT>.5&&vT<1.5)w=vec3(1.,0.,0.);w/=max(w.x+w.y+w.z,1e-4);
          vec2 q=vec2(rL.x*vQ.z+rL.y,rL.z*vQ.y+rL.w);vec4 cl=texture2D(tC,q);
          vec4 ct=texture2D(tC,vec2(rT.x*vQ.z+rT.y,rT.z*vQ.x+rT.w));vec4 rz=kn.z>0.?rF:rB;vec4 cf=texture2D(tC,vec2(rz.x*vQ.x+rz.y,rz.z*vQ.y+rz.w));
          cx=cl*w.x+ct*w.y+cf*w.z;float lu=dot(cx.rgb,vec3(.3,.59,.11));
          vec3 pt=vColor.rgb*pow(clamp(lu/.50,.02,1.7),.85);float cla=smoothstep(.55,.9,max(vColor.r,max(vColor.g,vColor.b)));pt=mix(pt,min(pt,vec3(.92)),cla);
          float k=vT>3.5?(kn.z<-.6?0.:1.):cx.a;if(vT>3.5){pt=vColor.rgb;cx.rgb=vec3(.10,.13,.16);}
          float vd=(1.-k)*smoothstep(.55,.62,vQ.y/uH)*(1.-smoothstep(.20,.42,lu));
          cx.rgb=mix(cx.rgb,pt,k);rgC=mix(mix(.55,.06,vd),.24,k);mtC=.34*k+.12*vd;coC=max(k,vd);if(vT>.5&&vT<1.5){coC=.15;rgC=.42;mtC=.35*smoothstep(.1,.4,lu);}
          if(vT<.5){float ver=smoothstep(.10,.30,cx.r-1.9*max(cx.g,cx.b))*(1.-k);emC=cx.rgb*ver*(uN*2.6+.12)*step(vQ.z,0.);emC+=vec3(1.,.93,.8)*uN*2.2*(1.-k)*smoothstep(.28,.6,lu)*w.z*step(0.,kn.z)*step(abs(vQ.y/uH-.42),.09)*step(.45,abs(vQ.x));}
        }
         ${tipo === "picape" ? "if(vT<.5&&vQ.z<-1.12&&vQ.z>-2.36&&abs(vQ.x)<.80){float cb=smoothstep(.75,.93,kn.y);cx.rgb=mix(cx.rgb,vec3(.018)+.012*step(.93,fract(vQ.z*2.4)),cb);coC*=1.-cb;rgC=mix(rgC,.62,cb);mtC*=1.-cb;}" : ""}
        diffuseColor.rgb=cx.rgb;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=rgC;").replace("#include <metalnessmap_fragment>", "float metalnessFactor=mtC;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance+=emC;")
      .replace("#include <opaque_fragment>", `if(coC>.01){vec3 nv=normalize(vNormal),vd2=normalize(vViewPosition);float nk=clamp(dot(nv,vd2),0.,1.);vec3 rf=inverseTransformDirection(reflect(-vd2,nv),viewMatrix);
        float fr=min(.56,.10+.90*pow(1.-nk,4.2));if(uK>.5){vec3 ev=textureLod(tK,vec3(-rf.x,rf.yz),.6).rgb;outgoingLight=mix(outgoingLight,min(ev,vec3(9.)),min(1.,fr*1.2)*coC);}
        #if NUM_DIR_LIGHTS > 0
        float ls=max(0.,dot(reflect(-directionalLights[0].direction,nv),vd2));float lt=clamp(dot(reflectedLight.directDiffuse,vec3(2.))*3.,0.,1.);
        outgoingLight+=directionalLights[0].color*(pow(ls,900.)*14.+pow(ls,90.)*.34)*lt*coC;
        #endif
      }
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => "carro"; return mat;
}
export const CORES = [0xf2f3f4, 0xf2f3f4, 0xe9ebec, 0xb9bec4, 0xa4abb2, 0x5d6369, 0x3b4046, 0x15171a, 0x111215, 0x15171a, 0xb01219, 0x8e1016, 0x1d3d78, 0x24324a];
const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ"), _p = V(), U = V(1, 1, 1), Z = new THREE.Matrix4().makeScale(0, 0, 0);

export function criaFrota(cena, cap = 90, leve) {
  const lote = {}, vivos = new Set(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), esf = new THREE.Sphere(), S0 = new THREE.Matrix4(), LONGE = leve ? 260 : 420, PERTO = leve ? 26 : 55;
  const sombra = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tela(64, 128, (g) => { g.filter = "blur(7px)"; g.fillStyle = "#000"; g.fillRect(12, 12, 40, 104); })), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), cap * 2);
  sombra.frustumCulled = false; sombra.renderOrder = 1; sombra.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cena.add(sombra);
  const inst = (g, mat) => { const i = new THREE.InstancedMesh(g, mat, cap); i.frustumCulled = false; i.castShadow = i.receiveShadow = true; i.count = 0; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cena.add(i); return i; };
  for (const t of Object.keys(DIM)) { const mt = matCarro(t, leve), k = [inst(malhaCarro(t), mt), inst(malhaCarro(t, true), mt)]; for (const x of k) { x.setColorAt(0, new THREE.Color(1, 1, 1)); x.geometry.setAttribute("aG", new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage)); } lote[t] = { k }; }
  const calc = (c) => { c.m.compose(_p.set(c.x, c.y, c.z), _q.setFromEuler(_e.set(-c.pitch, c.h, c.rol)), U); if (c.pai) c.m.premultiply(c.pai.matrixWorld); };
  const F = {
    lote, vivos,
    novo(tipo, cor, pai) { const c = { tipo, cor: new THREE.Color(cor), m: new THREE.Matrix4(), x: 0, y: 0, z: 0, h: 0, pitch: 0, rol: 0, pai: pai || null, vis: true, fixo: false, w: DIM[tipo][0], l: DIM[tipo][1], v: 0, s: 0 }; vivos.add(c); return c; },
    sorteia(pai, leveSo) { const r = Math.random(), t = r < .30 ? "hatch" : r < .52 ? "seda" : r < .80 ? "suv" : r < .90 || leveSo ? "picape" : r < .95 ? "van" : "bau"; return F.novo(t, t === "bau" || t === "van" ? 0xf2f3f4 : CORES[Math.floor(Math.random() * CORES.length)], pai); },
    desenha(c) { if (c.vis) calc(c); },
    passo(cam) {   // só envia à placa de vídeo o que a câmera vê
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); const np = {}, nl = {}; let ns = 0; for (const t in lote) np[t] = nl[t] = 0;
      for (const c of vivos) {
        if (!c.vis) continue; if (!c.fixo) calc(c); esf.center.setFromMatrixPosition(c.m); const d = esf.center.distanceTo(cam.position); if (d > LONGE) continue; esf.radius = 11; if (!fr.intersectsSphere(esf)) continue;
        const l = lote[c.tipo].k[d < PERTO ? 0 : 1], i = d < PERTO ? np[c.tipo]++ : nl[c.tipo]++; if (i >= cap) continue; l.setMatrixAt(i, c.m); l.setColorAt(i, c.cor); l.geometry.attributes.aG.array[i] = (c.giro || 0) % 6.2832;
        if (ns < cap * 2) sombra.setMatrixAt(ns++, S0.makeScale(c.w * 1.45, 1, c.l * 1.22).setPosition(0, .035, 0).premultiply(c.m));
      }
      for (const t in lote) lote[t].k.forEach((k, i) => { k.count = Math.min(cap, (i ? nl : np)[t]); if (!k.count) return; k.instanceMatrix.needsUpdate = true; k.instanceColor.needsUpdate = true; k.geometry.attributes.aG.needsUpdate = true; }); sombra.count = ns; sombra.instanceMatrix.needsUpdate = true;
    },
    tira(c) { c.vis = false; vivos.delete(c); },
    limpa(f) { for (const c of [...vivos]) if (!f || f(c)) F.tira(c); },
  };
  return F;
}

export function motoGeo(cor) {
  const M = new Montador();
  for (const z of [.68, -.66]) { M.add(new THREE.TorusGeometry(.27, .065, 8, 18), 0x111214, 0, .33, z, 0, Math.PI / 2, 0); M.cil(.07, .07, .1, 0x9aa0a6, 0, .33, z, 0, 0, Math.PI / 2); }
  M.caixa(.24, .26, .46, cor, 0, .84, .20, .12); M.caixa(.26, .10, .66, 0x141517, 0, .84, -.34, -.08); M.caixa(.24, .30, .40, 0x3a3e43, 0, .50, .06); M.tubo(V(0, .33, .68), V(0, 1.02, .42), .035, 0x90969c); M.tubo(V(-.34, 1.06, .38), V(.34, 1.06, .38), .02, 0x151617);
  M.cil(.09, .09, .1, 0xe8eef2, 0, .90, .58, Math.PI / 2); M.tubo(V(.12, .36, -.05), V(.14, .42, -.72), .045, 0xa5abb1); M.caixa(.18, .06, .3, cor, 0, .80, -.66, .2); return M;
}

