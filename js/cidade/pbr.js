// Materiais físicos: relevo (normal), micro-altura e rugosidade tirados das próprias fotos das texturas, sem downloads a mais.
// Mapa empacotado: RGB = normal, A = altura (a rugosidade sai da altura).
import { THREE } from "../jogo3d/base.js";
import { cuboCarro } from "../jogo3d/carros.js";
import { uFx } from "./efeitos.js";

export const ANISO = { v: 8 };   // filtro anisotrópico: o jogo põe aqui o máximo do aparelho

const cache = new Map();
export const mapaPlano = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 128]), 1, 1); t.needsUpdate = true; return t; })();
// lê a imagem quando ela chega e calcula altura -> normal, com emenda contínua
export function relevoDe(url, forca = 2.4, leve = false) {
  const k = url + forca; if (cache.has(k)) return cache.get(k);
  const N = leve ? 256 : 512, d = new Uint8Array(N * N * 4); for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 3] = 128; d[i + 2] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = ANISO.v; t.needsUpdate = true; cache.set(k, t);
  const im = new Image(); im.onload = () => {
    const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d", { willReadFrequently: true }); g.translate(0, N); g.scale(1, -1); g.drawImage(im, 0, 0, N, N);
    const p = g.getImageData(0, 0, N, N).data, L = new Float32Array(N * N); for (let i = 0; i < L.length; i++) L[i] = (p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11) / 255;
    const R = N >> 4, bor = (s, dx, dy) => { const o = new Float32Array(N * N); for (let a = 0; a < N; a++) { let v = 0; const q = (b) => { b = (b + N) % N; return dx ? a * N + b : b * N + a; }; for (let b = -R; b <= R; b++) v += s[q(b)]; for (let b = 0; b < N; b++) { o[q(b)] = v / (2 * R + 1); v += s[q(b + R + 1)] - s[q(b - R)]; } } return o; };
    const B = bor(bor(L, 1, 0), 0, 1); let v = 0; for (let i = 0; i < L.length; i++) { L[i] -= B[i]; v += L[i] * L[i]; } const dv = Math.sqrt(v / L.length) || 1, H = L.map((x) => Math.max(-2.6, Math.min(2.6, x / dv)));
    const e = forca * .16 * (512 / N === 1 ? 1 : .8), at = (x, y) => H[((y + N) % N) * N + (x + N) % N];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const nx = (at(x - 1, y) - at(x + 1, y)) * e, ny = (at(x, y - 1) - at(x, y + 1)) * e, l = 1 / Math.hypot(nx, ny, 1), i = (y * N + x) * 4; d[i] = (nx * l * .5 + .5) * 255; d[i + 1] = (ny * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 128 + at(x, y) * 48; }
    t.needsUpdate = true;
  }; im.src = url; return t;
}

export const RUIDO = `float hR(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vR(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hR(i),hR(i+vec2(1,0)),f.x),mix(hR(i+vec2(0,1)),hR(i+vec2(1,1)),f.x),f.y);}\n`;

// reflexo da rua em volta, guardado no cubo que acompanha o jogador (com Fresnel e correção de posição)
export const REFLEXO = `uniform samplerCube tKr;uniform float molh,pax,rfx;uniform vec3 rfC;
vec4 refl9(vec3 p,vec3 n,float c,float l){float d=distance(p,rfC),k=rfx*(1.-smoothstep(16.,38.,d));if(k<.01)return vec4(0.);vec3 r=reflect(normalize(p-cameraPosition),normalize((vec4(n,0.)*viewMatrix).xyz));r=normalize(r*16.+(p-rfC)*.8);r.x=-r.x;float f=.035+.965*pow(1.-c,5.);return vec4(min(textureLod(tKr,r,l).rgb,vec3(12.))*f,k);}\n`;

// acrescenta a um material: relevo e rugosidade em coordenadas do mundo, sujeira escorrida, cor de tinta real (menos saturada) e vidro que reflete o céu
export function pbr(m, o = {}) {
  const { n = mapaPlano, esc = .5, forca = 1, rug = .5, sat = .76, suj = .5, vidro = false, uv = false, macro = 1 } = o, ant = m.onBeforeCompile, chaveA = m.customProgramCacheKey?.() || "", id = [esc, forca, rug, sat, suj, vidro, uv, macro].join("|");
  m.onBeforeCompile = (s, r) => {
    if (ant) ant.call(m, s, r); s.uniforms.tPB = { value: n }; Object.assign(s.uniforms, uFx, { tKr: cuboCarro });
    s.vertexShader = "varying vec3 vPB;\n" + s.vertexShader.replace("#include <project_vertex>", "{vec4 w9=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw9=instanceMatrix*w9;\n#endif\nvPB=(modelMatrix*w9).xyz;}\n#include <project_vertex>");
    const am = uv ? "aPB=texture2D(tPB,vMapUv);" : "aPB=k9.y>.6?texture2D(tPB,vPB.xz*" + esc.toFixed(3) + "):k9.x>k9.z?texture2D(tPB,vPB.zy*" + esc.toFixed(3) + "):texture2D(tPB,vPB.xy*" + esc.toFixed(3) + ");";
    s.fragmentShader = "varying vec3 vPB;uniform sampler2D tPB;vec4 aPB;float glPB,sjPB;\n" + REFLEXO + RUIDO + s.fragmentShader
      .replace("#include <alphatest_fragment>", `#include <alphatest_fragment>
      {vec3 k9=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));${am}
       ${uv ? "" : `if(pax>.5&&length(vViewPosition)<22.){vec3 r9=normalize(vPB-cameraPosition);float h9=(aPB.a-.5)*.055;vec2 o9=k9.y>.6?r9.xz/max(abs(r9.y),.35):k9.x>k9.z?r9.zy/max(abs(r9.x),.35):r9.xy/max(abs(r9.z),.35);o9*=-h9;aPB=texture2D(tPB,((k9.y>.6?vPB.xz:k9.x>k9.z?vPB.zy:vPB.xy)+o9)*${esc.toFixed(3)});}`}
       vec2 q9=k9.y>.6?vPB.xz:vec2(vPB.x+vPB.z,vPB.y);float a9=vR(q9*vec2(.55,.22)),b9=vR(q9*vec2(3.1,.42)+7.),c9=vR(q9*.09);
       float l9=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));glPB=${vidro ? "smoothstep(.030,.012,l9)*(1.-step(.6,k9.y))" : "0."};
       diffuseColor.rgb=mix(vec3(l9),diffuseColor.rgb,${sat.toFixed(3)});sjPB=(a9*.45+b9*.55);
       diffuseColor.rgb*=mix(1.,(.80+.34*a9)*(.86+.24*c9),${(macro * .8).toFixed(3)})*mix(1.,.72+aPB.a*.56,${Math.min(1, forca * .55).toFixed(3)});
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.57,.50),smoothstep(.56,.86,sjPB)*${suj.toFixed(3)}*(1.-glPB));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.065,.072),glPB);}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+(.5-aPB.a)*${rug.toFixed(3)}+(sjPB-.5)*.22,.08,1.);roughnessFactor=mix(roughnessFactor,.07,glPB);`)
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.0,glPB);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {float d9=length(vViewPosition),f9=${forca.toFixed(3)}*(1.-glPB)*(1.-smoothstep(28.,120.,d9));${uv ? "" : `if(f9>.01){vec3 n9=inverseTransformDirection(normal,viewMatrix),k9=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));vec2 z9=aPB.xy*2.-1.;
       n9+=f9*(k9.y>.6?vec3(z9.x,0.,z9.y):k9.x>k9.z?vec3(0.,z9.y,z9.x):vec3(z9.x,z9.y,0.));normal=normalize((viewMatrix*vec4(n9,0.)).xyz);}`}}`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      if(glPB>.01){float c9=clamp(dot(normalize(vViewPosition),normal),0.,1.);reflectedLight.indirectSpecular*=mix(1.,1.+1.3*(1.-c9*.6),glPB);vec4 e9=refl9(vPB,normal,c9,1.5);reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,e9.rgb*1.15,e9.a*glPB*.85);}`);
  };
  m.customProgramCacheKey = () => chaveA + "pbr" + id; return m;
}
