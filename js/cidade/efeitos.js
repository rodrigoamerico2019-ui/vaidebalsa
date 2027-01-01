// Efeitos gráficos da cidade: cada um tem sua chave, para ligar, desligar e ajustar o desempenho.
// Só a cidade importa este arquivo; o jogo da balsa não muda.
import { THREE, V } from "../jogo3d/base.js";
import { coatCarro } from "../jogo3d/carros.js";
import { criaAtmosfera } from "./atmosfera.js";
import { criaMar } from "./mar.js";

export const CHAVES = [["ceu", "Céu físico"], ["nevoa", "Maresia"], ["cascata", "Sombras longas"], ["ao", "Sombra de contato"], ["mar", "Mar com ondas"], ["reflexo", "Reflexos"], ["molhado", "Asfalto úmido"], ["relevo", "Relevo das pedras"], ["brilho", "Brilho do sol"], ["filme", "Textura de filme"]];
export const NIVEIS = {
  leve: { ceu: 1, nevoa: 1, cascata: 0, ao: 0, mar: 0, reflexo: 1, molhado: 0, relevo: 0, brilho: 1, filme: 0 },
  equilibrado: { ceu: 1, nevoa: 1, cascata: 0, ao: 1, mar: 1, reflexo: 1, molhado: 1, relevo: 0, brilho: 1, filme: 1 },
  cinema: { ceu: 1, nevoa: 1, cascata: 1, ao: 1, mar: 1, reflexo: 1, molhado: 1, relevo: 1, brilho: 1, filme: 1 },
};
// valor único para todos os materiais: clone() devolve o próprio objeto
const unico = (v) => { v.clone = () => v; return v; };
export const uNev = { nevA: { value: unico(new THREE.Vector4(0, .022, 0, .72)) }, nevS: { value: unico(V(0, 1, 0)) }, nevC: { value: unico(V(0, 0, 0)) } };   // densidade, queda por metro, nível do mar, direção do Mie
export const uFx = { molh: { value: 0 }, pax: { value: 0 }, rfx: { value: 0 }, rfC: { value: V(0, 0, 0) } };   // umidade, paralaxe, reflexo local e centro do reflexo
const PARS = "uniform vec4 nevA;uniform vec3 nevS,nevC;";
// névoa que fica mais densa perto da água (integral exata ao longo do olhar) e acende na direção do sol (Mie)
const FUNC = `vec3 nevoaAlt(vec3 c,vec3 r,vec3 cor){if(nevA.x<=0.)return c;float D=length(r),k=nevA.y,y0=max(cameraPosition.y-nevA.z,0.),z=clamp(k*r.y,-30.,30.);float m=abs(z)<1e-3?1.:(1.-exp(-z))/z;
  float f=1.-exp(-nevA.x*exp(-k*y0)*D*m);f=min(f,.94);float u=dot(r/D,nevS),g=nevA.w;float p=(1.-g)*(1.-g)/pow(1.+g*g-2.*g*u,1.5)*(1.+g);return mix(c,cor+nevC*min(p,1.6),f);}`;
export const NEVOA_GLSL = PARS + FUNC;

// ajusta os trechos de shader da biblioteca. Precisa rodar antes de criar os materiais.
export function preparaShaders() {
  const C = THREE.ShaderChunk, troca = (k, a, b) => { if (!C[k].includes(a)) { console.error("trecho de shader mudou: " + k); return; } C[k] = C[k].replace(a, b); };
  for (const k of ["standard", "physical", "basic", "lambert", "phong", "toon", "sprite", "points"]) { const s = THREE.ShaderLib[k]; if (s && s.uniforms.fogColor) Object.assign(s.uniforms, uNev); }
  troca("fog_pars_vertex", "varying float vFogDepth;", "varying float vFogDepth;\n varying vec3 vNevR;");
  troca("fog_vertex", "vFogDepth = - mvPosition.z;", "vFogDepth = - mvPosition.z;\n vNevR = ( vec4( mvPosition.xyz, 0. ) * viewMatrix ).xyz;");
  troca("fog_pars_fragment", "varying float vFogDepth;", "varying float vFogDepth;\n varying vec3 vNevR;\n " + PARS + "\n " + FUNC);
  troca("fog_fragment", "gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );", "gl_FragColor.rgb = nevoaAlt( mix( gl_FragColor.rgb, fogColor, fogFactor ), vNevR, fogColor );");
  // cor de superfície real: nada é 100% preto nem 100% branco
  C.lights_physical_fragment = "diffuseColor.rgb = clamp( diffuseColor.rgb, vec3( .012 ), vec3( .88 ) );\n" + C.lights_physical_fragment;
  // cascata: o sol tem um mapa de sombra perto (nítido) e outro longe; a segunda luz só empresta o mapa
  const L = C.lights_fragment_begin, i = L.indexOf("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )"), f = L.indexOf("#if ( NUM_RECT_AREA_LIGHTS", i);
  if (i < 0 || f < 0) { console.error("trecho de luz mudou"); return; }
  C.lights_fragment_begin = L.slice(0, i) + `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2 && defined( RE_Direct )
  { DirectionalLight solA = directionalLights[ 0 ]; getDirectionalLightInfo( solA, directLight );
    if ( receiveShadow ) { vec3 cA = vDirectionalShadowCoord[ 0 ].xyz, cB = vDirectionalShadowCoord[ 1 ].xyz; vec2 eA = abs( cA.xy - .5 ), eB = abs( cB.xy - .5 ); float kA = smoothstep( .40, .49, max( eA.x, eA.y ) ), kB = smoothstep( .40, .495, max( eB.x, eB.y ) ), s1 = 1., s2 = 1.;
      if ( kA < 1. ) { DirectionalLightShadow q = directionalLightShadows[ 0 ]; s1 = getShadow( directionalShadowMap[ 0 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 0 ] ); }
      if ( kA > 0. && kB < 1. ) { DirectionalLightShadow q = directionalLightShadows[ 1 ]; s2 = mix( getShadow( directionalShadowMap[ 1 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 1 ] ), 1., kB ); }
      directLight.color *= mix( s1, s2, kA ); }
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
  #else
  ` + L.slice(i, f) + "#endif\n" + L.slice(f);
}

export function criaEfeitos({ cena, renderer, amb, cine, leve, ls, url }) {
  const atm = criaAtmosfera(renderer), sol = amb.sol, longe = new THREE.DirectionalLight(0xffffff, 1e-6), RL = 170, sl = longe.shadow;
  longe.castShadow = true; longe.visible = false; sl.mapSize.setScalar(2048); sl.radius = 1.4; sl.bias = -.0006; sl.normalBias = .30; sl.autoUpdate = false; Object.assign(sl.camera, { left: -RL, right: RL, top: RL, bottom: -RL, near: 1, far: 700 }); cena.add(longe, longe.target);
  sol.shadow.bias = -.00022; sol.shadow.normalBias = .035;
  let salvo = {}; try { salvo = JSON.parse(ls("solto-graficos") || "{}"); } catch (e) {}
  const padrao = leve ? "leve" : "cinema", nivel = NIVEIS[salvo.nivel] ? salvo.nivel : padrao, E = { nivel, on: { ...NIVEIS[nivel], ...(salvo.nivel === "meu" ? { ...NIVEIS[padrao], ...salvo.on } : {}) }, corte: new Set() };
  if (salvo.nivel === "meu") E.nivel = "meu"; if (NIVEIS[url.get("g")]) { E.nivel = url.get("g"); E.on = { ...NIVEIS[E.nivel] }; } for (const p of (url.get("fx") || "").split(",")) { const [k, v] = p.split(":"); if (k in NIVEIS.cinema) E.on[k] = +v; }
  const vale = (k) => !!E.on[k] && !E.corte.has(k), p0 = V(1e9, 0, 0), d0 = V(), _a = new THREE.Color(); let mar = null, n = 0;
  E.vale = vale;
  E.aplica = () => {
    amb.u.fAtm.value = 0; longe.visible = vale("cascata"); p0.x = 1e9; if (vale("mar") && !mar) mar = E.malhaMar = criaMar(cena, amb, leve); if (mar) mar.visible = vale("mar"); amb.mar.visible = !vale("mar");
    cine.ao = vale("ao"); cine.fBri = vale("brilho") ? 1 : 0; cine.raios = vale("brilho"); cine.gr = vale("filme") ? .012 : 0; cine.ab = vale("filme") ? 1 : 0; cine.borda = 1; uFx.molh.value = vale("molhado") ? 1 : 0; uFx.pax.value = vale("relevo") ? 1 : 0; uFx.rfx.value = coatCarro.value = vale("reflexo") ? 1 : 0; E.sujo = true;
  };
  E.guarda = () => ls("solto-graficos", JSON.stringify({ nivel: E.nivel, on: E.on }));
  E.poe = (k, v) => { E.on[k] = v ? 1 : 0; E.corte.delete(k); E.nivel = "meu"; E.aplica(); E.guarda(); };
  E.escolhe = (q) => { E.nivel = q; E.on = { ...NIVEIS[q] }; E.corte.clear(); E.aplica(); E.guarda(); };
  // chamado pelo ajuste automático quando o aparelho não dá conta: corta o mais caro que ainda estiver ligado
  E.alivia = () => { for (const k of ["relevo", "ao", "mar", "cascata"]) if (vale(k)) { E.corte.add(k); E.aplica(); return true; } return false; };
  E.solta = () => { if (E.corte.size) { E.corte.clear(); E.aplica(); } };
  E.raio = () => vale("cascata") ? 34 : leve ? 36 : 54;
  // cores da hora: troca a paleta pela atmosfera física durante o dia. Chamado pela passagem do dia, antes de aplicar a luz
  E.ceu = (c, dir, noite, refaz) => {
    const baixo = 1 - THREE.MathUtils.smoothstep(dir.y, .08, .55), w = vale("ceu") ? 1 - THREE.MathUtils.smoothstep(noite, .2, .8) : 0; amb.u.fAtm.value = w;
    if (w > 0) { if (refaz || E.sujo) { atm.atualiza(dir, c.hor); amb.u.tAtm.value = atm.tex; E.sujo = false; } c.zen.lerp(atm.zen, w * .8); c.hor.lerp(atm.hor, w * (.8 - .35 * baixo)); c.nevoa.lerp(_a.copy(atm.hor), w * (.7 - .35 * baixo)); c.corSol.lerp(atm.sol, w * .45); }
    uNev.nevA.value.set(vale("nevoa") ? (.00032 + .00042 * baixo) * (1 - .25 * noite) : 0, .021, 0, .72); uNev.nevS.value.copy(dir); const k = (.10 + .55 * baixo) * (1 - noite); uNev.nevC.value.set(c.corSol.r * k, c.corSol.g * k, c.corSol.b * k); cine.lim = 2.3 - 1.25 * noite;
  };
  // segundo mapa de sombra: cobre 170 m e só é refeito quando preciso
  E.passo = (foco, y) => {
    if (!longe.visible) return; n++; const d = amb.dirSol; if (Math.hypot(foco.x - p0.x, foco.z - p0.z) < 22 && d.distanceToSquared(d0) < 4e-5 && n % 90) return; if (!renderer.shadowMap.needsUpdate) { n = 89; return; }
    const q = RL * 2 / 2048 * 4; p0.set(foco.x, 0, foco.z); d0.copy(d); longe.target.position.set(Math.round(foco.x / q) * q, y || 0, Math.round(foco.z / q) * q); longe.position.copy(longe.target.position).addScaledVector(d, 340); longe.target.updateMatrixWorld(); longe.updateMatrixWorld(); sl.needsUpdate = true;
  };
  E.aplica(); return E;
}

// painel simples: três níveis prontos e, para quem quiser, chave por chave
export function painelEfeitos(E, $) {
  const g = $("g-niv"), l = $("g-fx"), mostra = () => { g.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === E.nivel)); l.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", !!E.on[b.dataset.k])); };
  for (const b of g.querySelectorAll("button")) b.onclick = () => { E.escolhe(b.dataset.v); mostra(); };
  for (const [k, t] of CHAVES) { const b = document.createElement("button"); b.type = "button"; b.dataset.k = k; b.textContent = t; b.onclick = () => { E.poe(k, !E.on[k]); mostra(); }; l.append(b); }
  mostra(); return mostra;
}
