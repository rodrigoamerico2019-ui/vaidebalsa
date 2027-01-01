// Céu, sol, mar, serras reais, chuva
import { criaCeuReal } from "./estrelas.js";
import { THREE, V, clamp, lerp, rnd, passo, texNormais } from "./base.js";

export const CLIMAS = {
  dia:   { nome: "Dia de sol", sol: [0.45, 0.80, -0.35], corSol: 0xfff1da, fSol: 3.3, zen: 0x2f73c4, hor: 0xbcd9ee, chao: 0x8fa9b5, amb: 0.75, nuvem: 0.42, corNuvem: 0xffffff, fundo: 0x0a3d50, raso: 0x267d86, nevoa: 0xb4d0e2, dist: [500, 5200], expo: 0.92, serra: 0xffffff },
  tarde: { nome: "Pôr do sol", sol: [-0.80, 0.17, 0.50], corSol: 0xffa65a, fSol: 3.2, zen: 0x35557f, hor: 0xffb673, chao: 0x7a5a50, amb: 1.25, nuvem: 0.52, corNuvem: 0xffc79a, fundo: 0x0b2c3c, raso: 0x1e5a63, nevoa: 0xe0a47c, dist: [400, 4600], expo: 1.18, serra: 0xe8bda6 },
  chuva: { nome: "Chuva", sol: [0.3, 0.9, -0.2], corSol: 0xcfd9e0, fSol: 0.9, zen: 0x6f7f8b, hor: 0xaab6bd, chao: 0x6c777c, amb: 1.0, nuvem: 0.95, corNuvem: 0x98a3aa, fundo: 0x163b45, raso: 0x2f646a, nevoa: 0xa3b0b7, dist: [120, 1500], expo: 0.95, serra: 0x9aa6ac },
  noite: { nome: "Noite", sol: [-0.4, 0.62, 0.45], corSol: 0x9fb8e8, fSol: 0.75, zen: 0x01040d, hor: 0x13233d, chao: 0x0d1626, amb: 0.8, nuvem: 0.10, corNuvem: 0x101a2e, fundo: 0x03131f, raso: 0x08303d, nevoa: 0x14243b, dist: [300, 3600], expo: 1.5, serra: 0x3c4c6a },
};

export function criaAmbiente(cena, renderer, leve) {
  const sol = new THREE.DirectionalLight(0xffffff, 3), hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 0.5);
  sol.castShadow = true; sol.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  const sc = sol.shadow.camera; sc.near = 1; sc.far = 260; sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.05;
  cena.add(sol, sol.target, hemi);
  const u = { solDir: { value: V(0, 1, 0) }, corSol: { value: new THREE.Color() }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, chao: { value: new THREE.Color() }, corN: { value: new THREE.Color() }, nuv: { value: 0.4 }, t: { value: 0 }, noite: { value: 0 }, gP: { value: V(0, 1, 0) }, gC: { value: V(1, 0, 0) }, lua: { value: 0 }, tAtm: { value: null }, fAtm: { value: 0 } };   // tAtm/fAtm: céu físico opcional (usado pela cidade)
  const CEU = `
    uniform vec3 solDir,corSol,zen,hor,chao,corN;uniform float nuv,t,noite,lua;uniform vec3 gP,gC;uniform sampler2D tAtm;uniform float fAtm;
    float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
    float n21(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n21(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
    vec3 ceuFis(vec3 d){float a=acos(clamp(dot(normalize(d.xz+1e-5),normalize(solDir.xz+1e-5)),-1.,1.))/3.14159;return texture2D(tAtm,vec2(a,clamp(sqrt(max(d.y,0.)),.01,.99))).rgb;}
    vec3 ceuBase(vec3 d){float y=max(d.y,0.);vec3 c=mix(hor,zen,pow(clamp(y*1.25,0.,1.),.52));float s=max(dot(d,solDir),0.);c+=corSol*(pow(s,6.)*.10+pow(s,60.)*.22)*(noite>.5?.16:1.);if(fAtm>.001)c=mix(c,ceuFis(d),fAtm);return d.y<0.?mix(fAtm>.001?c:hor,chao,clamp(-d.y*5.,0.,1.)):c;}`;
  const domo = new THREE.Mesh(new THREE.SphereGeometry(5600, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;${CEU}
      void main(){vec3 D=normalize(d);vec3 c=ceuBase(D);
        if(D.y>.01){vec2 p=D.xz/(D.y+.16);float a=fbm(p*vec2(1.1,2.1)+t*.004),b=fbm(p*3.6+a*2.-t*.006);float m=smoothstep(1.-nuv*1.05,1.32-nuv*.62,a*.72+b*.46+.10);
          m*=smoothstep(.01,.16,D.y);vec3 cn=mix(corN*.72,corN*1.08,clamp(b*1.4-.1,0.,1.))+corSol*pow(max(dot(D,solDir),0.),8.)*.25;c=mix(c,cn,m*.88);
          if(noite>.5){float b=dot(D,gP),cx=dot(D,gC),sy=dot(D,cross(gP,gC)),l=atan(sy,cx);vec2 q=vec2(l*3.2,b*7.);float n=fbm(q+7.),n2=fbm(q*2.7+n*1.6+3.),nu=.5+.5*cos(l);float w=mix(.08,.17,nu*nu);float f=exp(-b*b/(w*w))*(.30+.95*nu*nu+.30*smoothstep(.55,.95,cos(l+1.25)));float po=smoothstep(.42,.72,n2)*exp(-b*b/.006)*.85;float br=f*(.12+1.9*n*n)*(1.-po);c+=(mix(vec3(.62,.72,1.),vec3(1.,.82,.62),nu*.8)*br*.085+vec3(.5,.10,.22)*f*smoothstep(.62,.80,n2)*.05)*(1.-m)*smoothstep(.0,.30,D.y);}}
        float s=dot(D,solDir);c+=corSol*(noite>.5?smoothstep(.99984,.99990,s)*lua*3.2:smoothstep(.99955,.9998,s)*7.);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  const rtC = new THREE.WebGLRenderTarget(leve ? 1024 : 2048, leve ? 512 : 1024, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, depthBuffer: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: domo.material.fragmentShader.replace("varying vec3 d;", "varying vec2 q;").replace("vec3 D=normalize(d);", "float e=(q.y*1.1-.1)*1.5708,g=q.x*6.28319;vec3 D=vec3(cos(e)*cos(g),sin(e),cos(e)*sin(g));").replace("#include <tonemapping_fragment>", "").replace("#include <colorspace_fragment>", "") })); quad.frustumCulled = false;
  const cq = new THREE.Scene(), kq = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); cq.add(quad);
  const ceuLeve = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { m: { value: rtC.texture } }, vertexShader: domo.material.vertexShader, fragmentShader: `varying vec3 d;uniform sampler2D m;void main(){vec3 D=normalize(d);float e=asin(clamp(D.y,-1.,1.))/1.5708;float g=atan(D.z,D.x)/6.28319;vec2 q=vec2(g,clamp((e+.1)/1.1,.002,.998));gl_FragColor=vec4(textureLod(m,q,0.).rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const ceu = criaCeuReal(leve); cena.add(ceu.G);
  const pleno = domo.material; domo.renderOrder = -10; domo.frustumCulled = false; cena.add(domo);

  // ---- mar: grade radial que acompanha a câmera ----
  const NR = leve ? 90 : 150, NA = leve ? 90 : 150, pos = [], idx = [];
  for (let r = 0; r <= NR; r++) { const R = r === 0 ? 0 : 1.2 * Math.pow(5600 / 1.2, r / NR); for (let a = 0; a <= NA; a++) { const g = a / NA * Math.PI * 2; pos.push(Math.cos(g) * R, 0, Math.sin(g) * R); } }
  for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const i = r * (NA + 1) + a; idx.push(i, i + 1, i + NA + 1, i + 1, i + NA + 2, i + NA + 1); }
  const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gm.setIndex(idx);
  const um = Object.assign({ cen: { value: new THREE.Vector2() }, nm: { value: texNormais(256) }, fundo: { value: new THREE.Color() }, raso: { value: new THREE.Color() }, mar: { value: 0.3 }, nev: { value: new THREE.Color() }, nd: { value: new THREE.Vector2() }, costa: { value: new THREE.Vector2(0, 1000) }, fSol: { value: 1 }, tSD: { value: null }, oSD: { value: V(0, 0, 0) } }, u);
  const ONDA = `uniform float t2;`;
  const mar = new THREE.Mesh(gm, new THREE.ShaderMaterial({
    uniforms: um,
    vertexShader: `uniform vec2 cen;uniform float t,mar;varying vec3 w;varying float cr;
      float on(vec2 p,vec2 d,float l,float a,float v){return a*sin(dot(p,d)*6.2832/l+t*v);}
      void main(){vec2 p=position.xz+cen;float R=length(position.xz);float k=mar*(1.-smoothstep(120.,520.,R));
        float y=on(p,vec2(.8,.6),21.,.16,1.5)+on(p,vec2(-.5,.86),12.5,.09,2.1)+on(p,vec2(.98,-.2),7.3,.05,2.8)+on(p,vec2(.2,-.98),4.1,.025,3.7);
        cr=y*k;w=vec3(p.x,y*k,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying vec3 w;varying float cr;uniform sampler2D nm,tSD;uniform vec3 fundo,raso,nev,oSD;uniform float mar,fSol;uniform vec2 nd,costa;${CEU}
      void main(){vec3 vv=cameraPosition-w;float D=length(vv);vec3 v=vv/D;
        vec2 a=texture2D(nm,w.xz*.047+t*vec2(.010,.014)).xy*2.-1.,b=texture2D(nm,w.xz*.16+t*vec2(-.026,.018)).xy*2.-1.,c=texture2D(nm,w.zx*.0085+t*vec2(.0035,-.003)).xy*2.-1.,e=texture2D(nm,w.xz*.55+t*vec2(.05,-.04)).xy*2.-1.;
        float lod=1./(1.+D*.0045);
        vec2 s=(a*.55+b*.5*lod+e*.32*lod*lod)*(.30+.62*mar)+c*.24;s*=mix(.36,1.,lod);
        vec3 n=normalize(vec3(s.x*.62,1.,s.y*.62));
        float nv=max(dot(n,v),0.);float F=.02+.98*pow(1.-nv,5.);F=min(F,.86);
        vec3 r=reflect(-v,n);r.y=abs(r.y)+.02;vec3 sk=ceuBase(normalize(r));
        float rs=1.-smoothstep(0.,95.,min(abs(w.z-costa.x),abs(w.z-costa.y)));float sd=-99.;if(oSD.z>0.){vec2 us=(w.xz-oSD.xy)*oSD.z;if(us.x>0.&&us.x<1.&&us.y>0.&&us.y<1.)sd=texture2D(tSD,us).r*127.5-64.;rs=1.-smoothstep(2.,62.,-sd);}
        vec3 ag=mix(fundo,raso,clamp(.22+.5*rs+cr*1.5+(c.x+a.y)*.18+pow(max(v.y,0.),1.4)*.32,0.,1.));
        ag*=.62+.5*max(solDir.y,.15);
        vec3 h=normalize(solDir+v);float sp=pow(max(dot(n,h),0.),380.)*3.2+pow(max(dot(n,h),0.),70.)*.10;
        vec3 col=mix(ag,sk,F)+corSol*sp*fSol*.5;
        float esp=smoothstep(.62,.95,mar)*smoothstep(.55,.85,a.x*b.y*3.+cr*2.2);col=mix(col,vec3(.85,.9,.92),esp*.45*lod);
        if(sd>-26.){float nz=a.x*b.y*2.+c.x,q=sd*.42+t*.55+nz*1.1,lin=smoothstep(.80,.99,sin(q)*.5+.5)*smoothstep(-24.,-5.,sd)*(.45+.55*smoothstep(-.3,.4,b.x+a.y));lin=max(lin,smoothstep(-2.6+nz*1.5,-.2,sd+sin(t*.8+w.x*.05)*1.1)*.85);col=mix(col,vec3(.92,.96,.97)*(.25+.75*clamp(fSol*.33,0.,1.)),clamp(lin,0.,1.)*.8);col=mix(col,raso*1.25*(.3+.7*clamp(fSol*.33,0.,1.)),smoothstep(-16.,0.,sd)*.35);}float f=nd.x<0.?1.-exp(-nd.x*nd.x*D*D):smoothstep(nd.x,nd.y,D);col=mix(col,nev,f*.92);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  mar.frustumCulled = false; cena.add(mar);

  // ---- serras reais (fotos do drone) ----
  const L = new THREE.TextureLoader(), serras = {};
  function serra(url, ang, alt, rep) {
    const tx = L.load(url); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; if (rep) { tx.wrapS = THREE.RepeatWrapping; tx.repeat.x = rep; tx.offset.x = .25 - rep / 2; }
    const R = 2400, g = new THREE.CylinderGeometry(R, R, alt, 72, 1, true, -ang / 2, ang); g.translate(0, alt / 2 - 3, 0); { const q = g.attributes.position, w = g.attributes.uv; for (let i = 0; i < q.count; i++) { const u = w.getX(i); q.setY(i, -3 + (q.getY(i) + 3) * passo(0, .16, u) * passo(0, .16, 1 - u)); } }
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, alphaTest: 0.35, side: THREE.BackSide, fog: false }));
    m.scale.x = -1; m.material.side = THREE.BackSide; m.renderOrder = -5; return m;   // vista de dentro, sem espelhar
  }
  serras.ib = serra("img/jogo3d/serra-ilhabela.webp", 2.9, 600); serras.ss = serra("img/jogo3d/serra-saosebastiao.webp", 2.9, 470, 1.3);
  cena.add(serras.ib, serras.ss);

  // ---- chuva ----
  const nG = leve ? 700 : 1600, pg = new Float32Array(nG * 6);
  for (let i = 0; i < nG; i++) { const x = rnd(-22, 22), y = rnd(0, 20), z = rnd(-22, 22); pg.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(pg, 3));
  const chuva = new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xcddbe4, transparent: true, opacity: 0.28 })); chuva.frustumCulled = false; chuva.visible = false; cena.add(chuva);

  const pm = new THREE.PMREMGenerator(renderer), cenaEnv = new THREE.Scene(); let env = null;
  const amb = {
    ceu, texCeu: rtC.texture,
    sol, hemi, mar, serras, faixas: [], u, um, D: 1000, clima: null, dirSol: V(0, 1, 0),
    aplicar(nome, forcaMar) {
      const c = CLIMAS[nome]; amb.clima = nome; amb.dirSol.set(...c.sol).normalize(); ceu.G.visible = nome === "noite"; if (nome === "noite") { u.gP.value.copy(ceu.polo); u.gC.value.copy(ceu.centro); u.lua.value = ceu.lua.y > .12 ? 1 : 0; if (u.lua.value) amb.dirSol.copy(ceu.lua); }
      u.solDir.value.copy(amb.dirSol); u.corSol.value.set(c.corSol); u.zen.value.set(c.zen); u.hor.value.set(c.hor); u.chao.value.set(c.chao); u.corN.value.set(c.corNuvem); u.nuv.value = c.nuvem; u.noite.value = nome === "noite" ? 1 : 0;
      um.fundo.value.set(c.fundo); um.raso.value.set(c.raso); um.nev.value.set(c.nevoa); um.nd.value.set(c.dist[0], c.dist[1]); um.mar.value = forcaMar; um.fSol.value = c.fSol;
      sol.color.set(c.corSol); sol.intensity = c.fSol; hemi.color.set(c.zen).lerp(new THREE.Color(0xffffff), 0.45); hemi.groundColor.set(c.chao); hemi.intensity = c.amb;
      cena.fog = new THREE.Fog(c.nevoa, c.dist[0], c.dist[1]); renderer.toneMappingExposure = c.expo;
      for (const k in serras) serras[k].material.color.set(c.serra); for (const f of amb.faixas) f.material.color.set(c.serra);
      chuva.visible = nome === "chuva";
      const mk = domo.clone(); mk.material = pleno; { const ra = renderer.getRenderTarget(); renderer.setRenderTarget(rtC); renderer.render(cq, kq); renderer.setRenderTarget(ra); domo.material = ceuLeve; } cenaEnv.clear(); cenaEnv.add(mk); if (env) env.dispose(); env = pm.fromScene(cenaEnv, 0.02, 1, 6000); cena.environment = env.texture; cena.environmentIntensity = nome === "noite" ? 0.8 : 0.75;
    },
    // hora livre: cores já misturadas (usado pela cidade, com o dia passando)
    livre(c, dir, noite, forcaMar, refaz) {
      amb.dirSol.copy(dir); u.solDir.value.copy(dir); for (const [k, v] of [["corSol", c.corSol], ["zen", c.zen], ["hor", c.hor], ["chao", c.chao], ["corN", c.corNuvem]]) u[k].value.copy(v); u.nuv.value = c.nuvem; u.noite.value = noite; u.lua.value = noite;
      ceu.G.visible = c.estrela > .01; ceu.brilho(c.estrela); u.gP.value.copy(ceu.polo); u.gC.value.copy(ceu.centro); um.fundo.value.copy(c.fundo); um.raso.value.copy(c.raso); um.nev.value.copy(c.nevoa); um.nd.value.set(-(c.dens ?? 1.9 / c.d1), 0); um.mar.value = forcaMar; um.fSol.value = c.fSol;
      sol.color.copy(c.corSol); sol.intensity = c.fSol; hemi.color.copy(c.zen).lerp(new THREE.Color(0xffffff), .45); hemi.groundColor.copy(c.chao); hemi.intensity = c.amb; if (!cena.fog?.isFogExp2) cena.fog = new THREE.FogExp2(0, .0004); cena.fog.color.copy(c.nevoa); cena.fog.density = c.dens ?? 1.9 / c.d1; renderer.toneMappingExposure = c.expo; for (const k in serras) serras[k].material.color.copy(c.serra);
      if (refaz) { const ra = renderer.getRenderTarget(); renderer.setRenderTarget(rtC); renderer.render(cq, kq); renderer.setRenderTarget(ra); domo.material = ceuLeve; }
      if (refaz > 1) { const mk = domo.clone(); mk.position.set(0, 0, 0); cenaEnv.clear(); cenaEnv.add(mk); const a = env; env = pm.fromScene(cenaEnv, 0.02, 1, 6000); cena.environment = env.texture; if (a) a.dispose(); } cena.environmentIntensity = .75 + noite * .05;
    },
    orientar(origem, D) { ceu.orienta(origem);   // põe cada serra atrás da sua margem
      const dest = origem === "ss" ? "ib" : "ss"; um.costa.value.set(0, D);
      serras[dest].position.set(0, 0, D * 0.5 - 420); serras[dest].rotation.y = 0;
      serras[origem].position.set(0, 0, D * 0.5 + 420); serras[origem].rotation.y = Math.PI;
    },
    alturaOnda(x, z, t) {
      const k = um.mar.value, s = (dx, dz, l, a, v) => a * Math.sin((x * dx + z * dz) * 6.2832 / l + t * v);
      return k * (s(.8, .6, 21, .16, 1.5) + s(-.5, .86, 12.5, .09, 2.1));
    },
    passo(dt, t, cam, foco, raio) {
      u.t.value = t; um.cen.value.set(cam.position.x, cam.position.z); mar.position.set(0, 0, 0); domo.position.copy(cam.position); ceu.G.position.copy(cam.position); ceu.passo(t);
      const R = raio, p = foco; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.updateProjectionMatrix();
      const q = R * 2 / sol.shadow.mapSize.x * 2; sol.target.position.set(Math.round(p.x / q) * q, amb.y0 || 0, Math.round(p.z / q) * q); sol.position.copy(sol.target.position).addScaledVector(amb.dirSol, 130);
      if (chuva.visible) { chuva.position.set(cam.position.x, cam.position.y - 9, cam.position.z); const a = gg.attributes.position.array; for (let i = 0; i < a.length; i += 6) { let y = a[i + 1] - dt * 17; if (y < 0) y += 20; a[i + 1] = y; a[i + 4] = y + 0.55; } gg.attributes.position.needsUpdate = true; }
    },
  };
  return amb;
}

// ---- esteira real: fita que segue o rastro ----
let texEsp = null;
export function criaEsteira(cena, larg, vida = 34, desl = 0) {
  if (!texEsp) { texEsp = new THREE.TextureLoader().load("img/jogo3d/espuma.webp"); texEsp.wrapS = texEsp.wrapT = THREE.RepeatWrapping; }
  const N = 60, p = new Float32Array((N + 1) * 9), uv = new Float32Array((N + 1) * 6), al = new Float32Array((N + 1) * 3), ix = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("al", new THREE.BufferAttribute(al, 1)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { m: { value: texEsp }, luz: { value: 1 } },
    vertexShader: "attribute float al;varying float a;varying vec2 v;void main(){a=al;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying float a;varying vec2 v;uniform sampler2D m;uniform float luz;void main(){float x=abs(v.x*2.-1.);float e=texture2D(m,vec2(v.x*.9+.05,v.y)).r,e2=texture2D(m,vec2(v.x*1.3+.3,v.y*1.7)).r;
      float k=(1.-smoothstep(.62,1.,x));float f=max(e,e2*.8);float o=k*a*clamp(f*1.25+.16*a,0.,1.);vec3 c=mix(vec3(.16,.62,.62),vec3(.93,.98,1.),clamp(f*1.5,0.,1.))*luz;gl_FragColor=vec4(c,o);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  m.frustumCulled = false; m.renderOrder = 2; cena.add(m);
  const r = [];
  return {
    malha: m,
    limpar() { r.length = 0; m.visible = false; },
    passo(dt, x, z, h, v) {
      for (const q of r) q.t += dt; while (r.length && r[r.length - 1].t > vida) r.pop();
      const u = r[0]; if (Math.abs(v) > 0.6 && (!u || Math.hypot(u.x - x, u.z - z) > Math.max(1.4, larg * 0.22))) { r.unshift({ x, z, h, t: 0, f: clamp(Math.abs(v) / 6, 0, 1), s: (u ? u.s + Math.hypot(u.x - x, u.z - z) : 0) }); if (r.length > N) r.pop(); }
      m.visible = r.length > 2; if (!m.visible) return;
      const L = r.length; const s0 = r[0].s + Math.hypot(r[0].x - x, r[0].z - z);
      for (let i = 0; i <= N; i++) {
        const q = i === 0 ? { x, z, h, t: 0, f: r[0].f, s: s0 } : r[Math.min(i - 1, L - 1)], w = larg * (0.5 + q.t * 0.022), cx = Math.cos(q.h), sx = Math.sin(q.h);
        for (let k = 0; k < 3; k++) { const o = (k - 1) * w, j = i * 3 + k; p[j * 3] = q.x + cx * o; p[j * 3 + 1] = 0.13; p[j * 3 + 2] = q.z - sx * o; uv[j * 2] = k / 2; uv[j * 2 + 1] = q.s / (larg * 1.7); al[j] = q.f * Math.pow(1 - q.t / vida, 1.5) * (i > L ? 0 : 1) * (i >= L ? 0 : 1); }
      }
      g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = g.attributes.al.needsUpdate = true;
    },
  };
}
