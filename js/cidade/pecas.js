// Peças modeladas no Blender (_interno/blender/pecas.py): sombra de contato já calculada na cor dos vértices.
// Perto do jogador entra a peça detalhada; longe fica a versão leve que o mundo já desenha.
import { THREE, V } from "../jogo3d/base.js";
const URL = "img/cidade/pecas";
export async function carregaPecas(cena) {
  let idx, buf; try { [idx, buf] = await Promise.all([fetch(URL + ".json?v=1").then((r) => { if (!r.ok) throw 0; return r.json(); }), fetch(URL + ".bin?v=1").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })]); } catch (e) { return null; }   // sem o arquivo, o jogo segue com as peças simples
  const geo = {}, a4 = (n) => (n + 3) & ~3, lin = new Float32Array(256).map((_, i) => (i / 255) ** 2.2);
  for (const n in idx) {
    const { v, i, e, o } = idx[n], p = new Int16Array(buf, o, v * 3), o2 = o + a4(v * 6), nr = new Int8Array(buf, o2, v * 3), o3 = o2 + a4(v * 3), c = new Uint8Array(buf, o3, v * 3), ix = new Uint16Array(buf, o3 + a4(v * 3), i), P = new Float32Array(v * 3), C = new Float32Array(v * 3); for (let k = 0; k < v * 3; k++) { P[k] = p[k] / 32767 * e; C[k] = lin[c[k]]; }
    const g = geo[n] = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nr.slice(), 3, true)); g.setAttribute("color", new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(ix.slice(), 1)); if (n.startsWith("poste")) g.rotateY(Math.PI); g.computeBoundingSphere();
  }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05 }), lona = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide }), folha = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, side: THREE.DoubleSide, envMapIntensity: .55 }), casca = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), K = { geo, mat, lona, uT: { value: 0 } }, grupos = [];
  // vento, normal única dos dois lados e luz que atravessa a folha
  folha.onBeforeCompile = (s) => { s.uniforms.uT = K.uT; s.vertexShader = "uniform float uT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat fz=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17,al=position.y*.115;transformed.x+=sin(uT*1.3+fz)*.05*al*al*al+sin(uT*3.1+position.x*2.+position.z)*.018*length(position.xz);transformed.y+=sin(uT*2.3+position.z*1.7+fz)*.020*length(position.xz);");
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n{float tr=pow(max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.2,1.25,.5)*directionalLights[0].color*(.05+.34*tr);}\n#endif"); };
  const mDe = (n) => n.endsWith("_folha") ? folha : n.endsWith("_tronco") || n.endsWith("_coco") ? casca : mat, zero = new THREE.Matrix4().makeScale(0, 0, 0), _c = new THREE.Color(), _m = new THREE.Matrix4();
  K.perto = (nomes, max, raio) => {
    const ms = nomes.map((n) => { const m = new THREE.InstancedMesh(geo[n], mDe(n), max); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.layers.set(1); if (n.endsWith("_folha")) m.setColorAt(0, _c.set(0xffffff)); cena.add(m); return m; }), L = []; let dentro = new Set();
    const g = { junta(far, i, p, e = 1) { const M = new THREE.Matrix4(); far.getMatrixAt(i, M); L.push({ far, i, x: p.x, z: p.z, M, cor: p.cor, m: M.clone().compose(V(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.h, 0)), V(e, e, e)) }); },
      passo(x, z) {
        const r2 = raio * raio, q = []; for (const o of L) { o.d = (o.x - x) ** 2 + (o.z - z) ** 2; if (o.d < (dentro.has(o) ? r2 * 1.15 : r2)) q.push(o); } if (q.length > max) { q.sort((a, b) => a.d - b.d); q.length = max; } const novo = new Set(q); if (novo.size === dentro.size && q.every((o) => dentro.has(o))) return;
        for (const o of dentro) if (!novo.has(o)) { o.far.setMatrixAt(o.i, o.M); o.far.instanceMatrix.needsUpdate = true; } for (const o of novo) if (!dentro.has(o)) { o.far.setMatrixAt(o.i, zero); o.far.instanceMatrix.needsUpdate = true; } dentro = novo;
        for (const m of ms) { q.forEach((o, k) => { m.setMatrixAt(k, o.m); if (m.instanceColor && o.cor) m.setColorAt(k, _c.setRGB(...o.cor)); }); m.count = q.length; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      } }; grupos.push(g); return g;
  };
  K.passo = (x, z) => { for (const g of grupos) g.passo(x, z); };
  return K;
}
