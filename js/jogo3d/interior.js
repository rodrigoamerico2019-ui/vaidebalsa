// Interior do carro: imagem de referência do painel de cada modelo, projetada do banco do motorista, com instrumentos, volante e espelhos vivos
import { THREE, V, clamp } from "./base.js";
const F = 564, CX = 672, CY = 378, OLHO = { hatch: [1.24, .05], seda: [1.20, .05], suv: [1.42, .05], picape: [1.50, .35] };
const TOM = { hatch: [[.070, .072, .078], [.36, .34, .31]], seda: [[.42, .37, .30], [.36, .34, .31]], suv: [[.20, .115, .075], [.36, .34, .31]], picape: [[.075, .078, .082], [.30, .29, .27]] };
export function criaInterior(leve) {
  const G = new THREE.Group(), foto = new THREE.Group(), tl = new THREE.TextureLoader(), guard = {}; foto.rotation.order = "YXZ"; foto.rotation.set(-.155, Math.PI - .11, 0); G.add(foto);
  const luz = { value: new THREE.Color(1, 1, 1) }, basico = (o) => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, fog: false, ...o }); return m; };
  const em = (x, y, w, h, d, mat, or) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w / F * d, h / F * d), mat); m.position.set((x - CX) / F * d, (CY - y) / F * d, -d); m.renderOrder = or; m.frustumCulled = false; foto.add(m); return m; };
  const casca = new THREE.Mesh(new THREE.SphereGeometry(1.4, 48, 32), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, luz }, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;uniform vec3 a,b,luz;void main(){vec3 v=normalize(d);if(v.z<0.&&abs(v.x/-v.z)<${(671 / F).toFixed(4)}&&abs(v.y/-v.z)<${(377 / F).toFixed(4)})discard;float y=atan(v.x,-v.z),e=asin(v.y);float lo,hi;
      if(y<0.){lo=mix(-.248,-.17,smoothstep(-.86,-1.5,y));hi=mix(.40,.62,smoothstep(-.80,-1.15,y));}else{lo=mix(-.064,-.12,smoothstep(.86,1.5,y));hi=mix(.163,.30,smoothstep(.86,1.4,y));}
      float ab=abs(y),jan=smoothstep(lo-.004,lo+.004,e)*(1.-smoothstep(hi-.004,hi+.004,e))*step(.70,ab)*(1.-smoothstep(1.62,1.63,ab));float bor=smoothstep(lo-.05,lo-.01,e)*step(e,.5*(lo+hi));
      vec3 c=e<.5*(lo+hi)?a*(.55+.45*smoothstep(-.9,-.2,e))*(1.-.5*bor):b*(.75+.25*smoothstep(.2,1.2,e));if(ab>1.62)c*=.55;if(jan>.98)discard;gl_FragColor=vec4(c*luz,1.-jan);}` })); casca.renderOrder = 900; casca.frustumCulled = false; foto.add(casca);
  const me = basico({ color: 0x8fa6b5 }), mi = basico({ color: 0x9fb4c2 }), esps = [em(128, 419, 158, 104, 1.02, me, 901), em(1249, 377, 90, 70, 1.02, me, 901)];
  const mf = basico({ alphaTest: .02 }); mf.onBeforeCompile = (s) => { s.uniforms.luz = luz; s.fragmentShader = "uniform vec3 luz;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb=pow(diffuseColor.rgb,vec3(.92))*luz;"); };
  const painel = em(CX, CY, 1344, 756, 1, mf, 902);
  const forma = new THREE.Shape(); { const w = 178 / F / 2, h = 46 / F / 2, r = h * .75; forma.moveTo(-w + r, -h); forma.lineTo(w - r, -h); forma.quadraticCurveTo(w, -h, w, 0); forma.quadraticCurveTo(w, h, w - r, h); forma.lineTo(-w + r, h); forma.quadraticCurveTo(-w, h, -w, 0); forma.quadraticCurveTo(-w, -h, -w + r, -h); }
  const gi = new THREE.ShapeGeometry(forma, 8); { const p = gi.attributes.position, u = gi.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 - p.getX(i) / (178 / F), .5 + p.getY(i) / (46 / F)); }
  const esp = new THREE.Mesh(gi, mi); esp.position.set((880 - CX) / F, (CY - 213) / F, -1); esp.renderOrder = 903; esp.frustumCulled = false; foto.add(esp);
  // instrumentos vivos
  const cp = document.createElement("canvas"); cp.width = 512; cp.height = 248; const tp = new THREE.CanvasTexture(cp); tp.colorSpace = THREE.SRGBColorSpace; em(587, 455, 178, 84, 1, basico({ map: tp, blending: THREE.AdditiveBlending }), 903);
  const cc = document.createElement("canvas"); cc.width = 384; cc.height = 288; const tc = new THREE.CanvasTexture(cc); tc.colorSpace = THREE.SRGBColorSpace; const mc = basico({ map: tc }), tel = em(846, 416, 114, 82, 1, mc, 903);
  // volante
  const vb = new THREE.Group(), vol = new THREE.Group(); vb.position.set((592 - CX) / F, (CY - 556) / F, -1); vb.scale.y = .93; vb.add(vol); foto.add(vb); const mv = basico({ alphaTest: .02 }); mv.onBeforeCompile = mf.onBeforeCompile; mv.customProgramCacheKey = mf.customProgramCacheKey = () => "painel"; const pv = new THREE.Mesh(new THREE.PlaneGeometry(420 / F, 420 / F), mv); pv.renderOrder = 904; pv.frustumCulled = false; vol.add(pv); mv.map = tl.load("img/jogo3d/volante.webp"); mv.map.colorSpace = THREE.SRGBColorSpace;
  const LZ = { dia: [1, 1, 1], tarde: [.86, .66, .50], chuva: [.62, .66, .70], noite: [.10, .12, .17] }; let tipo = "", ua = "";
  const I = { G, vol, olho: V(.36, 1.24, .05),
    troca(t) { if (t === tipo) return; tipo = t; if (!guard[t]) { guard[t] = tl.load("img/jogo3d/painel-" + t + ".webp"); guard[t].colorSpace = THREE.SRGBColorSpace; guard[t].anisotropy = 4; } mf.map = guard[t]; mf.needsUpdate = true; const o = OLHO[t] || OLHO.hatch, c = TOM[t] || TOM.hatch; I.olho.set(.36, o[0], o[1]); foto.position.copy(I.olho); casca.material.uniforms.a.value.setRGB(...c[0]); casca.material.uniforms.b.value.setRGB(...c[1].map((v) => v * .42)); },
    vira(e, clima) { vol.rotation.z = e * 4.2; if (clima !== ua) { ua = clima; luz.value.setRGB(...(LZ[clima] || LZ.dia)); } },
    espelha(tx) { mi.map = me.map = tx; mi.color.set(0xffffff); me.color.set(0xffffff); mi.needsUpdate = me.needsUpdate = true; for (const m of esps) { const u = m.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - (.25 + u.getX(i) * .5)); } },
    espelhaCubo(cubo) { const m = new THREE.ShaderMaterial({ depthFunc: THREE.AlwaysDepth, transparent: true, uniforms: { tK: cubo }, vertexShader: "varying vec3 d;void main(){d=mat3(modelMatrix)*vec3(position.x*3.4,position.y*2.6-.02,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 d;uniform samplerCube tK;void main(){gl_FragColor=vec4(min(textureLod(tK,vec3(-d.x,d.yz),0.).rgb,vec3(3.))*.9,1.);}" }); esp.material = m; for (const e of esps) e.material = m; },
    tela(v, ligado, msg) {
      const g = cp.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 512, 248); const k = v * 3.6, giro = ligado ? .8 + Math.min(4, (k % 22) * .13 + (k > 1 ? .5 : 0)) : 0;
      for (const [cx, val, max, n, vm] of [[128, k, 180, 9, 0], [384, giro, 8, 8, 6]]) {
        const cy = 128, r = 104; g.strokeStyle = "rgba(120,160,200,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 2.35, 7.07); g.stroke();
        for (let i = 0; i <= n * 2; i++) { const a = 2.35 + 4.72 * i / (n * 2), m = i % 2 === 0, q = vm && i / 2 >= vm; g.strokeStyle = q ? "#ff3b30" : "#e8f1f8"; g.lineWidth = m ? 5 : 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r - (m ? 16 : 9)), cy + Math.sin(a) * (r - (m ? 16 : 9))); g.stroke(); if (m) { g.fillStyle = q ? "#ff5a4d" : "#cfe0ec"; g.font = "600 19px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(Math.round(max * i / (n * 2)), cx + Math.cos(a) * (r - 32), cy + Math.sin(a) * (r - 32)); } }
        const a = 2.35 + 4.72 * clamp(val / max, 0, 1); g.strokeStyle = "#ff4a26"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(cx - Math.cos(a) * 14, cy - Math.sin(a) * 14); g.lineTo(cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20)); g.stroke(); g.fillStyle = "#28323b"; g.beginPath(); g.arc(cx, cy, 13, 0, 7); g.fill(); g.lineCap = "butt";
        g.fillStyle = "#fff"; g.font = "700 34px Arial"; g.fillText(vm ? "" : Math.round(k), cx, cy + 58); g.font = "15px Arial"; g.fillStyle = "#9fb4c2"; g.fillText(vm ? "x1000" : "km/h", cx, cy + (vm ? 58 : 84));
      }
      g.font = "700 20px Arial"; g.fillStyle = ligado ? "#43d17c" : "#ff5a4d"; g.fillText(ligado ? "D" : "P", 256, 210); tp.needsUpdate = true;
      const q = cc.getContext("2d"), gr = q.createLinearGradient(0, 0, 0, 288); gr.addColorStop(0, "#0c335f"); gr.addColorStop(1, "#061a31"); q.fillStyle = gr; q.fillRect(0, 0, 384, 288); q.fillStyle = "#ffc107"; q.font = "italic 900 40px Montserrat, Arial"; q.textAlign = "center"; q.textBaseline = "alphabetic"; q.fillText("VAIDEBALSA", 192, 84); q.fillStyle = "#fff"; q.font = "600 32px Arial"; (msg || "").split("|").forEach((s, i) => q.fillText(s, 192, 158 + i * 46)); tc.needsUpdate = true;
    } };
  I.troca("hatch"); return I;
}
