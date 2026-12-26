// Pessoas: modelos Microsoft Rocketbox (MIT) desenhados em lote, com o movimento guardado numa textura de ossos
import { THREE, V, clamp } from "../jogo3d/base.js";
const IMG = "img/cidade/";

export async function criaGente(cena, leve, quais) {
  const lista = (await fetch(IMG + "gente.json").then((r) => r.json())).filter((g) => !quais || quais.includes(g.id));
  const tl = new THREE.TextureLoader(), CAP = [leve ? 10 : 18, leve ? 30 : 70], tipos = {};
  await Promise.all(lista.map(async (g) => {
    const b = await fetch(IMG + g.id + ".bin").then((r) => r.arrayBuffer()), [nv, nA, nB, NB, rows] = new Uint32Array(b, 0, 5); let o = 20;
    const pos = new Float32Array(b, o, nv * 3); o += nv * 12; const nor = new Int8Array(b, o, nv * 3); o += Math.ceil(nv * 3 / 4) * 4; const uv = new Uint16Array(b, o, nv * 2); o += nv * 4; const si = new Uint8Array(b, o, nv * 4); o += nv * 4; const sw = new Uint8Array(b, o, nv * 4); o += nv * 4;
    const ix = new Uint16Array(b, o, nA + nB); o += (nA + nB) * 2; if (o % 4) o += 2; const os = new Uint16Array(b, o, rows * NB * 12);
    const tb = new THREE.DataTexture(os, NB * 3, rows, THREE.RGBAFormat, THREE.HalfFloatType); tb.minFilter = tb.magFilter = THREE.NearestFilter; tb.needsUpdate = true;
    const map = tl.load(IMG + g.id + ".webp"); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const osso = (s) => { s.uniforms.tB = { value: tb }; s.vertexShader = `attribute vec4 skI;attribute vec4 skW;attribute vec3 aF;uniform highp sampler2D tB;
      void ossos(out vec4 A,out vec4 B,out vec4 C){A=B=C=vec4(0.);int f0=int(aF.x+.5),f1=int(aF.y+.5);for(int i=0;i<4;i++){float w=skW[i];if(w<.004)continue;int b=int(skI[i]+.5)*3;A+=w*mix(texelFetch(tB,ivec2(b,f0),0),texelFetch(tB,ivec2(b,f1),0),aF.z);B+=w*mix(texelFetch(tB,ivec2(b+1,f0),0),texelFetch(tB,ivec2(b+1,f1),0),aF.z);C+=w*mix(texelFetch(tB,ivec2(b+2,f0),0),texelFetch(tB,ivec2(b+2,f1),0),aF.z);}}\n` + s.vertexShader
        .replace("#include <beginnormal_vertex>", "vec4 oA,oB,oC;ossos(oA,oB,oC);vec3 objectNormal=vec3(dot(oA.xyz,normal),dot(oB.xyz,normal),dot(oC.xyz,normal));")
        .replace("#include <begin_vertex>", (s.vertexShader.includes("#include <beginnormal_vertex>") ? "" : "vec4 oA,oB,oC;ossos(oA,oB,oC);") + "vec4 p4=vec4(position,1.);vec3 transformed=vec3(dot(oA,p4),dot(oB,p4),dot(oC,p4));"); };
    const mat = new THREE.MeshStandardMaterial({ map, alphaTest: .45, side: THREE.DoubleSide, roughness: .78, envMapIntensity: .7 }); mat.onBeforeCompile = osso; mat.customProgramCacheKey = () => "gente";
    const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .45, side: THREE.DoubleSide }); dep.onBeforeCompile = (s) => { s.uniforms.tB = { value: tb }; const v = s.vertexShader; osso(s); if (v.includes("#ifdef USE_DISPLACEMENTMAP") && v.includes("#include <beginnormal_vertex>")) { s.vertexShader = s.vertexShader.replace(/vec4 oA,oB,oC;ossos\(oA,oB,oC\);vec3 objectNormal=[^;]*;/, "vec3 objectNormal=normal;").replace("vec4 p4=", "vec4 oA,oB,oC;ossos(oA,oB,oC);vec4 p4="); } }; dep.customProgramCacheKey = () => "genteS";
    const lotes = [0, 1].map((l) => { const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.BufferAttribute(pos, 3)); ge.setAttribute("normal", new THREE.BufferAttribute(nor, 3, true)); ge.setAttribute("uv", new THREE.BufferAttribute(uv, 2, true)); ge.setAttribute("skI", new THREE.BufferAttribute(si, 4)); ge.setAttribute("skW", new THREE.BufferAttribute(sw, 4, true)); ge.setIndex(new THREE.BufferAttribute(l ? ix.slice(nA) : ix.slice(0, nA), 1)); const aF = new THREE.InstancedBufferAttribute(new Float32Array(CAP[l] * 3), 3).setUsage(THREE.DynamicDrawUsage); ge.setAttribute("aF", aF);
      const m = new THREE.InstancedMesh(ge, mat, CAP[l]); m.customDepthMaterial = dep; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cena.add(m); return { m, aF }; });
    tipos[g.id] = { ...g, lotes, rows };
  }));
  const vivos = new Set(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, "YXZ"), Y = V(0, 1, 0), U = V(1, 1, 1), P = V(), fr = new THREE.Frustum(), pm = new THREE.Matrix4(), esf = new THREE.Sphere(V(), 1.5), LONGE = leve ? 75 : 150, PERTO = leve ? 7 : 13;
  const linha = (t, p) => { const s = t.seq[p.seq], f = ((p.t / s[2]) % 1 + 1) % 1 * s[1], a = Math.floor(f); return [s[0] + a % s[1], s[0] + (a + 1) % s[1], f - a]; };
  return {
    ids: lista.map((g) => g.id), tipos, vivos,
    novo(id, x, y, z, h) { const p = { id, x, y, z, h, seq: "idle", t: Math.random() * 8, v: 0, vis: true, mu: 1, de: 0 }; vivos.add(p); return p; }, tira(p) { vivos.delete(p); },
    anda(p, v) { const w = tipos[p.id].seq, s = v < .15 ? "idle" : v < 2.35 ? "walk" : "run"; if (s !== p.seq) { p.de = linha(tipos[p.id], p)[0]; p.mu = 0; p.seq = s; } p.v = v; p.k = s === "idle" ? 1 : v / w[s][3]; },
    passo(dt, cam) {
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); const n = {}; for (const k in tipos) n[k] = [0, 0];
      for (const p of vivos) {
        p.t += dt * (p.k || 1); if (p.mu < 1) p.mu = Math.min(1, p.mu + dt * 5); if (!p.vis) continue; const d = Math.hypot(p.x - cam.position.x, p.y - cam.position.y, p.z - cam.position.z); p.d = d; if (d > LONGE) continue; esf.center.set(p.x, p.y + .9, p.z); if (d > 6 && !fr.intersectsSphere(esf)) continue;
        const t = tipos[p.id]; let l = d < PERTO ? 0 : 1; if (n[p.id][l] >= CAP[l]) { l = 1 - l; if (n[p.id][l] >= CAP[l]) continue; } const i = n[p.id][l]++, L = t.lotes[l]; M.compose(P.set(p.x, p.y, p.z), p.tomba ? q.setFromEuler(eu.set(p.tomba, p.h, 0)) : q.setFromAxisAngle(Y, p.h), U); L.m.setMatrixAt(i, M); const f = linha(t, p); if (p.mu < 1) L.aF.setXYZ(i, p.de, f[0], p.mu); else L.aF.setXYZ(i, f[0], f[1], f[2]);
      }
      for (const k in tipos) tipos[k].lotes.forEach((L, l) => { L.m.count = n[k][l]; if (n[k][l]) { L.m.instanceMatrix.needsUpdate = true; L.aF.needsUpdate = true; } });
    },
  };
}
