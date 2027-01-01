// Mar: ondas de Gerstner em várias oitavas, água que absorve a luz pela profundidade (Beer-Lambert), reflexo do céu por Fresnel e espuma na beira
import { THREE } from "../jogo3d/base.js";
import { NEVOA_GLSL, uNev } from "./efeitos.js";
// [direção x, z, comprimento (m), altura (m)] — canal abrigado: ondas curtas e baixas
const ONDAS = [[.82, .57, 23, .115], [-.42, .91, 13.5, .075], [.97, -.24, 8.1, .050], [.18, -.98, 5.2, .032], [-.88, -.47, 3.3, .019], [.55, .83, 2.1, .011], [-.15, .99, 1.35, .006], [.99, .1, .9, .0035]];
export function criaMar(cena, amb, leve) {
  const NR = leve ? 100 : 190, NA = leve ? 90 : 168, pos = [], idx = [], nv = leve ? 3 : 5, nf = leve ? 4 : 8;
  for (let r = 0; r <= NR; r++) { const R = r === 0 ? 0 : 1.1 * Math.pow(5600 / 1.1, r / NR); for (let a = 0; a <= NA; a++) { const g = a / NA * Math.PI * 2; pos.push(Math.cos(g) * R, 0, Math.sin(g) * R); } }
  for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const i = r * (NA + 1) + a; idx.push(i, i + 1, i + NA + 1, i + 1, i + NA + 2, i + NA + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const f = (v) => { const s = v.toFixed(4); return s; }, onda = (i, P) => { const [x, z, l, a] = ONDAS[i], n = Math.hypot(x, z), k = 6.28319 / l, w = Math.sqrt(9.81 * k); return { d: `vec2(${f(x / n)},${f(z / n)})`, k: f(k), w: f(w), a: f(a), l }; };
  const SD = `float costaD(vec2 p){if(oSD.z<=0.)return -99.;vec2 u=(p-oSD.xy)*oSD.z;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return -99.;return texture2D(tSD,u).r*127.5-64.;}`;
  let VSO = "", FSO = "";
  for (let i = 0; i < nv; i++) { const o = onda(i); VSO += `{float e=${o.a}*A*(1.-smoothstep(${f(o.l * 5)},${f(o.l * 14)},R)),h=dot(p0,${o.d})*${o.k}-t*${o.w};p.y+=e*sin(h);p.xz+=${o.d}*e*.8*cos(h);}`; }
  for (let i = 0; i < nf; i++) { const o = onda(i); FSO += `{float e=${o.a}*A*${o.k}*(1.-smoothstep(${f(o.l * 9)},${f(o.l * 42)},D)),h=dot(p,${o.d})*${o.k}-t*${o.w};S-=${o.d}*e*cos(h);J+=e*sin(h);}`; }
  const m = new THREE.ShaderMaterial({ uniforms: { ...amb.um, ...uNev, tCeu: { value: amb.texCeu }, fosco: { value: 1 } },
    vertexShader: `uniform vec2 cen;uniform float t,mar;uniform sampler2D tSD;uniform vec3 oSD;varying vec3 w;varying vec2 p9;${SD}
      void main(){vec2 p0=position.xz+cen;float R=length(position.xz),A=mar*2.9*smoothstep(-1.,-26.,costaD(p0));vec3 p=vec3(p0.x,0.,p0.y);${VSO}w=p;p9=p0;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 w;varying vec2 p9;uniform sampler2D nm,tSD,tCeu;uniform vec3 solDir,corSol,nev,oSD,hor;uniform float mar,fSol,t,noite;uniform vec2 nd;${NEVOA_GLSL}${SD}
      vec3 ceuT(vec3 d,float l){float e=asin(clamp(d.y,-1.,1.))/1.5708,g=atan(d.z,d.x)/6.28319;return textureLod(tCeu,vec2(g,clamp((e+.1)/1.1,.002,.998)),l).rgb;}
      void main(){vec3 V=cameraPosition-w;float D=length(V);vec3 v=V/D;vec2 p=p9;float sd=costaD(p),A=mar*2.9*smoothstep(-1.,-26.,sd),J=0.;vec2 S=vec2(0.);${FSO}
        float L=1./(1.+D*.006);vec2 r1=texture2D(nm,p*.19+t*vec2(-.022,.017)).xy*2.-1.,r2=texture2D(nm,p.yx*.61+t*vec2(.045,-.036)).xy*2.-1.,r3=texture2D(nm,p*.0095+t*vec2(.003,-.0026)).xy*2.-1.;
        S+=(r1*.13+r2*.10*L)*(.35+mar)*mix(.45,1.,L)+r3*.07;vec3 n=normalize(vec3(S.x,1.,S.y));
        float nv=max(dot(n,v),.0),rg=mix(.05,.24,smoothstep(20.,900.,D));nv=max(nv,rg*.45);float F=.02+.98*pow(1.-nv,5.);F*=1.-rg*.9;
        vec3 R=reflect(-v,n);R.y=abs(R.y)+.015;R=normalize(R);vec3 sk=ceuT(R,1.+3.*rg*6.);
        // profundidade estimada pela distância da margem
        float q=max(-sd,0.),H=clamp(.045*q+.0026*q*q,0.,13.)+r3.x*.5*smoothstep(8.,30.,q);H=max(H,0.);float cv=sqrt(1.-(1.-v.y*v.y)*.5653),cs=sqrt(1.-(1.-solDir.y*solDir.y)*.5653);
        vec3 K=vec3(.47,.085,.115),T=exp(-K*H*(1./cv+1./cs));float cau=pow(.5+.5*texture2D(nm,p*.33+r1*.06+t*.02).x*texture2D(nm,p*.27-t*.017).y,3.)*2.2;
        float li=clamp(fSol*.33,0.,1.)*max(solDir.y,.06);vec3 il=corSol*li*.95+hor*.36;vec3 areia=vec3(.35,.295,.215)*mix(1.,.62+cau,exp(-H*.9)*.6*li);
        vec3 esp=vec3(.006,.052,.066)*1.35;vec3 ag=(areia*T*(1.-smoothstep(7.,12.,H))+esp*(1.-exp(-K*H*2.2))*(1.+.9*max(0.,J)))*il;
        vec3 col=mix(ag,sk,F);vec3 h=normalize(solDir+v);vec2 r4=texture2D(nm,p*1.37+t*vec2(-.07,.05)).xy*2.-1.;vec3 ns=normalize(vec3(S.x+r2.x*.16+r4.x*.20+r1.x*.10,1.,S.y+r2.y*.16+r4.y*.20+r1.y*.10));float nh=max(dot(ns,h),0.),al=rg*rg*1.6+.0016,dd=nh*nh*(al*al-1.)+1.;float sp=.55*min(al*al/(3.1416*dd*dd),26.)*(.02+.98*pow(1.-max(dot(v,h),0.),5.))*.25/max(nv*max(solDir.y,.12),.06);col+=corSol*fSol*sp*(1.-noite*.55);
        // espuma: crista (raro) e renda na beira
        vec3 br=il*.86;float cz=smoothstep(.34,.62,J*(.8+r1.x))*L;col=mix(col,br,cz*.5);
        if(sd>-30.){float nz=r1.x+r3.y,e1=texture2D(nm,p*.83+vec2(t*.012,0.)+r1*.05).x,e2=texture2D(nm,p.yx*1.9-t*.009+r2*.04).y,re=smoothstep(.015,.085,abs(e1+e2-1.)+.02*r2.x);re=1.-re;float f0=sd*.40+t*.5+nz*1.3,es=smoothstep(.86,.995,sin(f0)*.5+.5)*smoothstep(-20.,-4.,sd)*re*.8;
          float va=sd+2.2+sin(t*.62+p.x*.07+p.y*.05)*1.4+nz*1.3;es=max(es,smoothstep(-2.6,-.2,va)*re*(.9-.55*smoothstep(.2,1.8,va)));es=max(es,smoothstep(-.42,-.05,va)*(1.-smoothstep(.05,.45,va))*(.45+.55*re));col=mix(col,br,clamp(es,0.,1.)*.85);}
        float fg=1.-exp(-nd.x*nd.x*D*D);col=mix(col,nev,fg);col=nevoaAlt(col,-V,nev);gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; cena.add(M); return M;
}
