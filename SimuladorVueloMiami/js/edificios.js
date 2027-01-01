// Casas y edificios: geometría procedural en metros reales para los cercanos y versión liviana para los lejanos
import * as THREE from 'three';
import {CAPA as K, GLSL_PBR} from './materiales.js';

/* Un solo material para las dos versiones. En las paredes uv cuenta ventanas y "celda" dice cuánto mide cada una */
export function materialEdificio(U,simple){
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0});
  m.customProgramCacheKey=()=>'edificio'+(simple?1:0);
  m.onBeforeCompile=s=>{ for(const k of ['uPA','uPB','uDet','uCiudadLuz','uExp']) s.uniforms[k]=U[k];
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
      varying vec2 vQ,vCel; varying vec3 vTin; flat varying float vCa,vSe;
      ${simple?'attribute float techo; attribute vec4 iPared,iTecho; attribute float iFila,techoAlto;':'attribute vec4 tinte; attribute vec2 celda; attribute float semilla;'}`)
    .replace('#include <begin_vertex>',simple?`#include <begin_vertex>
      { vec3 e=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); float l=abs(normal.x)>.5?e.z:e.x;
        vSe=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*437.58);
        if(techo>.5){ vQ=abs(normal.x)>abs(normal.z)?vec2(position.z*e.z,position.x*e.x):position.xz*e.xz; vCel=vec2(0.); vTin=iTecho.rgb; vCa=iTecho.a; }
        else { vec2 n=vec2(max(1.,floor(l/3.4)),iFila); vQ=uv*n; vCel=iFila>0.?vec2(l,e.y*(iFila>0.&&iPared.a<9.5&&techoAlto>.5?.62:1.))/n:vec2(0.); if(iFila<1.) vQ=uv*vec2(l,e.y); vTin=iPared.rgb; vCa=iPared.a; } }`
      :`#include <begin_vertex>
      vQ=uv; vCel=celda; vTin=tinte.rgb*tinte.rgb; vCa=floor(tinte.a*255.+.5); vSe=semilla;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vQ,vCel; varying vec3 vTin; flat varying float vCa,vSe; uniform sampler2D uDet; uniform float uCiudadLuz,uExp; ${GLSL_PBR}
      float azE(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float caj(vec2 p,vec2 h,vec2 a){ vec2 d=smoothstep(h+a,h-a,abs(p)); return d.x*d.y; }`)
    .replace('#include <color_fragment>',`
      float cap0=floor(vCa+.5), capa=cap0>15.?0.:cap0, pared=step(.01,vCel.x); vec2 mt=pared>.5?vQ*vCel:vQ, aam=fwidth(mt)+1e-4; float es=metros(capa);
      vec4 pA=texture(uPA,vec3(mt/es,capa)); float macro=texture2D(uDet,mt/23.+vSe).b;
      #ifdef LEJOS
      // casas lejanas: sin relieve, sin vidrio hundido ni marcos, que a esa distancia no se ven
      vec3 colr=vTin*pA.rgb*1.3*(.84+.3*macro); float rug=.85, ao=.9, met=capa==7.?.55:0., luzV=0.;
      if(pared>.5){
        ao*=mix(.62,1.,smoothstep(0.,1.1,mt.y)); vec2 ce=floor(vQ), pm=(fract(vQ)-.5)*vCel, hw=vec2(min(1.05,vCel.x*.3),min(.72,vCel.y*.24)); pm.y-=.08; float r=azE(ce+vSe*91.), lej=smoothstep(.22,.7,max(fwidth(vQ.x),fwidth(vQ.y)));
        float vid=mix(caj(pm,hw,aam*.6),.3,lej)*.85, cort=step(.45,r)*(1.-.5*fract(r*7.3));
        colr=mix(colr,mix(vec3(.018,.028,.034),vec3(.32,.3,.26),cort*.6),vid); rug=mix(rug,.05,vid); luzV=vid*step(.52,fract(r*5.7+vSe))*(.6+.8*fract(r*13.)); }
      #else
      vec4 pB=texture(uPB,vec3(mt/es,capa));
      vec3 nG=normalize(vNormal), q1=dFdx(-vViewPosition), q2=dFdy(-vViewPosition); vec2 s1=dFdx(mt), s2=dFdy(mt); float dt=s1.x*s2.y-s2.x*s1.y; dt=dt<0.?-1.:1.;
      vec3 tT=normalize((q1*s2.y-q2*s1.y)*dt+1e-9), tB=normalize((q2*s1.x-q1*s2.x)*dt+1e-9);
      vec3 colr=vTin*pA.rgb*1.3*(.84+.3*macro); float rug=pB.b, ao=pB.a, met=capa==7.?.55:0., vid=0., luzV=0.; vec2 nxy=(pB.rg-.5)*1.7;
      if(pared>.5){
        ao*=mix(.62,1.,smoothstep(0.,1.1,mt.y)); colr*=mix(vec3(.72,.68,.6),vec3(1.),smoothstep(0.,.55,mt.y+macro*.3-.1)); // zócalo sucio
        vec2 ce=floor(vQ), pm=(fract(vQ)-.5)*vCel, hw=vec2(min(1.05,vCel.x*.3),min(.72,vCel.y*.24)); pm.y-=.08; float r=azE(ce+vSe*91.);
        float lej=smoothstep(.22,.7,max(fwidth(vQ.x),fwidth(vQ.y)));
        // hueco con profundidad: el vidrio está 16 cm hacia adentro
        vec3 V=normalize(vViewPosition); vec2 pg=pm-vec2(dot(V,tT),dot(V,tB))/max(dot(V,nG),.22)*.16;
        float hueco=caj(pm,hw,aam*.6), marco=caj(pm,hw+.11,aam*.6)-hueco, vi=caj(pg,hw-.07,aam*.6)*(1.-(1.-smoothstep(.025,.025+aam.x,abs(pg.x)))), rep=caj(pm+vec2(0.,hw.y+.13),vec2(hw.x+.16,.07),aam*.6);
        hueco=mix(hueco,.3,lej); vi=mix(vi,.85,lej); marco*=1.-lej; rep*=1.-lej;
        colr=mix(colr,vec3(.72,.71,.68)*pA.r*1.25,max(marco,rep)); ao*=1.-.45*rep*step(pm.y,-hw.y-.17);
        float cort=step(.45,r)*smoothstep(hw.y*(1.-1.7*fract(r*7.3)),hw.y*(1.-1.7*fract(r*7.3))+.03,pg.y);
        vec3 vidrio=mix(vec3(.018,.028,.034),mix(vec3(.34,.32,.28),vec3(.2,.17,.13),step(.8,r))*(.8+.2*step(.5,fract(pg.y*14.))),cort*.75);
        colr=mix(colr,mix(vec3(.62)*(.55+.45*vi),vidrio,vi),hueco); vid=hueco*vi; ao=mix(ao,mix(.5,1.,vi),hueco); rug=mix(rug,mix(.6,.05,vid),hueco); nxy*=1.-max(hueco,marco*.7);
        luzV=vid*step(.52,fract(r*5.7+vSe))*(.6+.8*fract(r*13.)); }
      if(cap0>15.){ colr=vTin*(cap0<20.5?.85+.3*macro:1.); rug=cap0<20.5?.04:cap0<21.5?.12:.22; ao=1.; nxy=cap0<20.5?(texture2D(uDet,mt/2.7).rg-.5)*.12:vec2(0.); }
      #endif
      diffuseColor.rgb=colr;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=rug;').replace('#include <metalnessmap_fragment>','float metalnessFactor=met;')
    .replace('#include <normal_fragment_maps>',`#ifndef LEJOS
      normal=normalize(normal+(tT*nxy.x+tB*nxy.y)*faceDirection);
      #endif`)
    .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=ao; reflectedLight.directDiffuse*=mix(1.,ao,.55); reflectedLight.indirectSpecular*=ao;')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=mix(vec3(1.,.66,.32),vec3(.8,.9,1.),step(.86,fract(vSe*17.)))*luzV*uCiudadLuz*1.9/uExp;'); };
  return m;
}

/* Acumulador de caras en arreglos compactos */
class Malla{
  constructor(){ this.n=0; this.ni=0; this.cap=16384; this.P=new Float32Array(this.cap*3); this.N=new Int8Array(this.cap*4); this.U=new Float32Array(this.cap*2); this.T=new Uint8Array(this.cap*4); this.C=new Float32Array(this.cap*2); this.S=new Float32Array(this.cap); this.I=[]; this.ox=this.oz=0; this.c=1; this.s=0; this.sem=0; }
  crecer(){ this.cap*=2; for(const k of 'PNUTCS'){ const v=new this[k].constructor(this[k].length*2); v.set(this[k]); this[k]=v; } }
  en(x,z,a,sem){ this.ox=x; this.oz=z; this.c=Math.cos(a); this.s=Math.sin(a); this.sem=sem; }
  // cara de 3 o 4 vértices [x,y,z,u,v] en sentido antihorario visto de afuera
  cara(v,capa,col,cel=NADA){
    if(this.n+v.length>this.cap) this.crecer();
    const [a,b]=v,d=v[v.length-1], ex=b[0]-a[0],ey=b[1]-a[1],ez=b[2]-a[2],fx=d[0]-a[0],fy=d[1]-a[1],fz=d[2]-a[2]; let nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx; const l=127/(Math.hypot(nx,ny,nz)||1); nx*=l;ny*=l;nz*=l;
    const o=this.n; for(const p of v){ const i=this.n++; this.P[i*3]=this.ox+p[0]*this.c+p[2]*this.s; this.P[i*3+1]=p[1]; this.P[i*3+2]=this.oz-p[0]*this.s+p[2]*this.c; this.N[i*4]=nx*this.c+nz*this.s; this.N[i*4+1]=ny; this.N[i*4+2]=-nx*this.s+nz*this.c;
      this.U[i*2]=p[3]; this.U[i*2+1]=p[4]; this.T[i*4]=col[0]; this.T[i*4+1]=col[1]; this.T[i*4+2]=col[2]; this.T[i*4+3]=capa; this.C[i*2]=cel[0]; this.C[i*2+1]=cel[1]; this.S[i]=this.sem; }
    this.I.push(o,o+1,o+2); if(v.length>3) this.I.push(o,o+2,o+3);
  }
  // pared de (ax,az) a (bx,bz); filas > 0 le pone ventanas
  pared(ax,az,bx,bz,y0,y1,capa,col,filas=0){ const l=Math.hypot(bx-ax,bz-az),h=y1-y0; if(l<.02||h<.02) return; let U=l,V=h,cel=NADA; if(filas&&l>1.9){ U=Math.max(1,Math.floor(l/3.4)); V=filas; cel=[l/U,h/V]; }
    this.cara([[ax,y0,az,U,0],[ax,y1,az,U,V],[bx,y1,bz,0,V],[bx,y0,bz,0,0]],capa,col,cel); }
  tapa(x0,x1,z0,z1,y,capa,col){ this.cara([[x1,y,z1,x1,z1],[x1,y,z0,x1,z0],[x0,y,z0,x0,z0],[x0,y,z1,x0,z1]],capa,col); }
  caja(cx,cz,w,d,y0,y1,capa,col,{filas=0,arriba=capa,colA=col,abajo=false}={}){ const x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2;
    this.pared(x1,z0,x1,z1,y0,y1,capa,col,filas); this.pared(x1,z1,x0,z1,y0,y1,capa,col,filas); this.pared(x0,z1,x0,z0,y0,y1,capa,col,filas); this.pared(x0,z0,x1,z0,y0,y1,capa,col,filas); this.tapa(x0,x1,z0,z1,y1,arriba,colA);
    if(abajo) this.cara([[x0,y0,z1,x0,z1],[x0,y0,z0,x0,z0],[x1,y0,z0,x1,z0],[x1,y0,z1,x1,z1]],capa,col); }
  // techo con aleros: cuatro aguas o dos aguas; la cumbrera va por el lado largo
  techo(cx,cz,w,d,y,sube,capa,col,pared,dosAguas){
    const e=.55,gira=d>w,W=(gira?d:w)+2*e,D=(gira?w:d)+2*e,g=.2,yr=y+sube,r=dosAguas?W/2:Math.max(.15,(W-D)/2),V=Math.hypot(D/2,sube),p=(x,yy,z,u,v)=>gira?[cx+z,yy,cz-x,u,v]:[cx+x,yy,cz+z,u,v],a=W/2,b=D/2;
    this.cara([p(-a,y,b,-a,0),p(a,y,b,a,0),p(r,yr,0,r,V),p(-r,yr,0,-r,V)],capa,col); this.cara([p(a,y,-b,a,0),p(-a,y,-b,-a,0),p(-r,yr,0,-r,V),p(r,yr,0,r,V)],capa,col);
    if(dosAguas) for(const s of [1,-1]) this.cara([p(s*(a-e),y,s*(b-e),b-e,0),p(s*(a-e),y,-s*(b-e),-b+e,0),p(s*(a-e),yr-e*sube/b,0,0,sube)],K.revoque,pared);
    else{ const v=Math.hypot(a-r,sube); this.cara([p(a,y,b,b,0),p(a,y,-b,-b,0),p(r,yr,0,0,v)],capa,col); this.cara([p(-a,y,-b,-b,0),p(-a,y,b,b,0),p(-r,yr,0,0,v)],capa,col); }
    const q=[[a,-b],[a,b],[-a,b],[-a,-b]]; for(let i=0;i<4;i++){ const m=q[i],n=q[(i+1)%4],l=Math.hypot(n[0]-m[0],n[1]-m[1]); if(dosAguas&&i%2===0) continue; this.cara([p(m[0],y-g,m[1],l,0),p(m[0],y,m[1],l,g),p(n[0],y,n[1],0,g),p(n[0],y-g,n[1],0,0)],K.madera,CREMA); }
    this.cara([p(-a,y-g,b,-a,b),p(-a,y-g,-b,-a,-b),p(a,y-g,-b,a,-b),p(a,y-g,b,a,b)],K.madera,CREMA); // alero visto de abajo
    const cu=.13; this.cara([p(-r,yr-.06,cu*1.6,-r,0),p(r,yr-.06,cu*1.6,r,0),p(r,yr+cu,0,r,.3),p(-r,yr+cu,0,-r,.3)],K.concreto,col); this.cara([p(r,yr-.06,-cu*1.6,r,0),p(-r,yr-.06,-cu*1.6,-r,0),p(-r,yr+cu,0,-r,.3),p(r,yr+cu,0,r,.3)],K.concreto,col);
  }
  geometria(){ const g=new THREE.BufferGeometry(),n=this.n,at=(k,a,t,no=false)=>g.setAttribute(k,new THREE.BufferAttribute(a.slice(0,n*t),t,no)); at('position',this.P,3); at('normal',this.N,4,true); at('uv',this.U,2); at('tinte',this.T,4,true); at('celda',this.C,2); at('semilla',this.S,1); g.setIndex(n>65535?new THREE.BufferAttribute(new Uint32Array(this.I),1):new THREE.BufferAttribute(new Uint16Array(this.I),1)); return g; }
  celdas(cortes){ // comparten los datos; cambia el tramo que dibuja cada una
    const base=this.geometria(), P=base.attributes.position.array, r=[];
    for(let i=0;i<cortes.length-1;i++){ const [i0,v0]=cortes[i],[i1,v1]=cortes[i+1]; if(i1===i0) continue; const g=new THREE.BufferGeometry(); for(const k in base.attributes) g.setAttribute(k,base.attributes[k]); g.setIndex(base.index); g.setDrawRange(i0,i1-i0);
      const c=new THREE.Box3(), p=new THREE.Vector3(); for(let v=v0;v<v1;v++) c.expandByPoint(p.fromArray(P,v*3)); g.boundingBox=c; g.boundingSphere=c.getBoundingSphere(new THREE.Sphere()); r.push(g); }
    return r; }
}
// colores guardados como raíz del valor lineal: 8 bits rinden más en los oscuros
const cq=(r,g,b)=>[r,g,b].map(v=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,v)))));
const NADA=[0,0], CREMA=cq(.62,.6,.55), CEMENTO=cq(.42,.41,.385), GRIS=cq(.4,.41,.42), OSCURO=cq(.05,.052,.055), SOLAR=cq(.012,.02,.05), AGUA=cq(.05,.42,.5), CERCO=cq(.075,.16,.04), BLANCO=cq(.7,.7,.68), PUERTAS=[cq(.3,.12,.05),cq(.05,.16,.2),cq(.45,.42,.36),cq(.28,.04,.04)], TOLDOS=[cq(.45,.06,.08),cq(.04,.32,.32),cq(.06,.14,.32),cq(.5,.4,.2)];
const lineal=new THREE.Color(), deHex=h=>{ lineal.setHex(h); return cq(lineal.r,lineal.g,lineal.b); };

/* Edificio: [x,z,w,d,ángulo°,h,color pared, [r,g,b,capa] techo, plano, capa pared, filas]
   via(x,z) devuelve [dx,dz,ancho] hasta la calle más cercana; libre(x,z,r) dice si el lugar está vacío */
/* Plantas de casa: cada parte es [x0,x1,z0,z1,altura] en fracción del terreno; altura .5 = un piso en una casa de dos */
const FORMAS={
  simple:[[-.5,.5,-.5,.5,1]],
  ele:[[-.5,.5,-.5,.1,1],[-.5,-.06,-.5,.5,1]],
  te:[[-.5,.5,-.5,.12,1],[-.2,.24,-.5,.5,1]],
  u:[[-.5,.5,-.5,.05,1],[-.5,-.17,-.5,.5,1],[.17,.5,-.5,.5,1]],
  zeta:[[-.5,.1,-.5,.2,1],[-.1,.5,-.2,.5,1]],
  garaje:[[-.5,.14,-.5,.5,1],[.08,.5,-.42,.34,.5]],
  escalon:[[-.5,.5,-.5,.5,.5],[-.44,.1,-.44,.36,1]],
  moderna:[[-.5,.2,-.5,.42,1],[.1,.5,-.42,.5,.55]]};
const partes=(f,esp)=>FORMAS[f].map(([a,b,c,d,h])=>esp?[-b,-a,c,d,h]:[a,b,c,d,h]);
// de lejos alcanzan cinco siluetas
export const siluetaDe=(f,esp)=>f==='ele'||f==='te'||f==='zeta'?(esp?'eleE':'ele'):f==='garaje'||f==='moderna'?'garaje':f==='escalon'?'escalon':'simple';
export function siluetas(){ return Object.fromEntries([['simple','simple'],['ele','ele'],['eleE','ele',true],['garaje','garaje'],['escalon','escalon']].map(([n,f,e])=>[n,siluetaGeo(partes(f,e))])); }
function siluetaGeo(ps){
  const p=[],n=[],u=[],t=[], cara=(v,te,uv)=>{ const [a,b]=v,d=v[v.length-1],N=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new THREE.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2])).normalize(); for(const k of v.length>3?[0,1,2,0,2,3]:[0,1,2]){ p.push(...v[k]); n.push(N.x,N.y,N.z); t.push(te); u.push(...(uv?uv[k]:[0,0])); } };
  for(const [x0,x1,z0,z1,hp] of ps){ const H=.62*hp, q=[[x1,z0],[x1,z1],[x0,z1],[x0,z0]];
    for(let i=0;i<4;i++){ const a=q[i],b=q[(i+1)%4],l=Math.hypot(a[0]-b[0],a[1]-b[1]); cara([[a[0],-.02,a[1]],[a[0],H,a[1]],[b[0],H,b[1]],[b[0],-.02,b[1]]],0,[[l,0],[l,hp],[0,hp],[0,0]]); }
    const e=.045,X0=x0-e,X1=x1+e,Z0=z0-e,Z1=z1+e,cx=(x0+x1)/2,cz=(z0+z1)/2,gx=(x1-x0)*1.35>=z1-z0,T=H+.38*Math.min(1,gx?(z1-z0)*1.05:(x1-x0)*1.3);
    if(gx){ const m=Math.max(.02,(X1-X0)/2-(Z1-Z0)*.34); const A=[X1,H,Z0],B=[X1,H,Z1],C=[X0,H,Z1],D=[X0,H,Z0],R=[cx+m,T,cz],L=[cx-m,T,cz]; cara([C,B,R,L],1); cara([A,D,L,R],1); cara([B,A,R],1); cara([D,C,L],1); }
    else{ const m=Math.max(.02,(Z1-Z0)/2-(X1-X0)*.6); const A=[X1,H,Z0],B=[X1,H,Z1],C=[X0,H,Z1],D=[X0,H,Z0],R=[cx,T,cz+m],L=[cx,T,cz-m]; cara([B,A,L,R],1); cara([D,C,R,L],1); cara([C,B,R],1); cara([A,D,L],1); } }
  const g=new THREE.BufferGeometry(),f=(k,a,c)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,c)); f('position',p,3); f('normal',n,3); f('uv',u,2); f('techo',t,1); f('techoAlto',t.map(()=>1),1); return g;
}
const AUTOS=[cq(.55,.56,.57),cq(.03,.03,.035),cq(.62,.62,.6),cq(.32,.03,.03),cq(.04,.1,.24),cq(.2,.21,.22),cq(.06,.16,.13)];
function casa(m,[,,w,d,,h,colr,te,,,,forma='simple',esp=false],R,frente,largo,libre){
  const cp=deHex(colr), ct=cq(te[0],te[1],te[2]), H=h*.62, dosP=H>4.6, plana=forma==='moderna', dos=!plana&&R()<.38, pend=.3+R()*.26, base=.12+R()*.3;
  const ps=partes(forma,esp).map(([a,b,c,e,k])=>({x0:a*w,x1:b*w,z0:c*d,z1:e*d,h:H*k,f:dosP&&k>.7?2:1}));
  const acento=R()<.5?BLANCO:cp, revest=R()<.18?K.madera:R()<.12?K.concreto:K.revoque;
  ps.forEach((q,i)=>{ const cx=(q.x0+q.x1)/2,cz=(q.z0+q.z1)/2,pw=q.x1-q.x0,pd=q.z1-q.z0;
    m.caja(cx,cz,pw,pd,0,q.h,i&&plana?revest:K.revoque,cp,{filas:q.f}); m.caja(cx,cz,pw+.22,pd+.22,-.3,base,K.concreto,CEMENTO);
    if(q.f>1&&!plana) m.caja(cx,cz,pw+.12,pd+.12,q.h*.5-.1,q.h*.5+.08,K.revoque,acento); // moldura entre pisos
    if(plana){ m.caja(cx,cz,pw+.9,pd+.9,q.h,q.h+.28,K.concreto,BLANCO,{arriba:K.grava,colA:ct,abajo:true}); if(R()<.6) m.caja(cx+pw*.2,cz,1.3,1.1,q.h+.28,q.h+1.2,K.chapa,GRIS); }
    else m.techo(cx,cz,pw,pd,q.h,Math.min(4.2,pend*(Math.min(pw,pd)/2+.55)*(i?.94:1)),te[3],ct,cp,dos||(i>0&&pend>.46)); });
  // frente: a lo largo de la fachada (a) y hacia afuera (o); la fachada puede tener entrantes
  const [fx,fz]=frente, an=fx?d:w, pr=fx?w:d, F=(a,o,wa,wo,y0,y1,...r)=>fx?m.caja(fx*o,a,wo,wa,y0,y1,...r):m.caja(a,fz*o,wa,wo,y0,y1,...r);
  const sup=(a,s=1)=>{ let o=-99,p=null; for(const q of ps){ const [a0,a1,e]=fx?[q.z0,q.z1,fx*s>0?q.x1:-q.x0]:[q.x0,q.x1,fz*s>0?q.z1:-q.z0]; if(a>=a0&&a<=a1&&e>o){ o=e; p=q; } } return [o,p]; };
  const lugar=(ancho,evita,dist)=>{ const l=[]; for(let a=-an/2+ancho/2+.3;a<=an/2-ancho/2-.3;a+=.7){ const x=sup(a-ancho/2),y=sup(a),z=sup(a+ancho/2); if(x[0]===y[0]&&y[0]===z[0]&&(evita===null||Math.abs(a-evita)>dist)) l.push([a,y[0],y[1]]); } return l.length?l[R()*l.length|0]:null; };
  const ga=an>8?lugar(3.3,null,0):null, pu=lugar(1.5,ga?ga[0]:null,3.1)||lugar(1.2,null,0), calle=pr/2+largo;
  if(ga){ const [a,o]=ga; F(a,o+.05,2.9,.1,0,2.35,K.chapa,R()<.7?BLANCO:PUERTAS[R()*4|0]); F(a,o+.12,3.3,.24,2.35,2.58,K.revoque,acento);
    if(largo>2){ F(a,(o+calle)/2,3.1,calle-o,-.2,.09,K.concreto,CEMENTO);
      if(calle-o>5.6&&R()<.6){ const c=AUTOS[R()*AUTOS.length|0], y=.12, z=o+3.1+R()*Math.min(3,calle-o-5.6), al=R()<.4?.35:0; F(a,z,1.82,4.4,y+.28,y+.86+al*.5,22,c); F(a,z-.25+al*.4,1.6,2.3+al,y+.86+al*.5,y+1.42+al,21,OSCURO,{arriba:22,colA:c}); for(const s of [-1,1]) for(const t of [-1.35,1.35]) F(a+s*.8,z+t,.24,.66,y-.02,y+.62,K.asfalto,OSCURO); } } }
  if(pu){ const [a,o,q]=pu; F(a,o+.05,1.05,.1,base*.5,2.3,K.madera,PUERTAS[R()*4|0]); if(calle-o>4) F(a,(o+calle)/2+1,1.1,Math.max(1,calle-o-2),-.2,.085,K.concreto,CEMENTO);
    const t=R(), wp=2.2+R()*2; if(t<.65){ F(a,o+1.05,wp,2.1,-.2,.18,K.concreto,CEMENTO); const alto=dosP&&q.f>1&&t<.2?q.h-.5:2.75; F(a,o+1.1,wp+.5,2.4,alto,alto+.2,K.madera,CREMA,{arriba:plana?K.concreto:te[3],colA:ct,abajo:true}); for(const s of [-1,1]) F(a+s*(wp/2-.2),o+1.95,.26,.26,.18,alto,K.revoque,BLANCO);
      if(q.f>1&&alto<3&&R()<.6){ F(a,o+2.2,wp+.4,.06,alto+.2,alto+1.15,K.chapa,BLANCO); for(const s of [-1,1]) F(a+s*(wp/2+.17),o+1.1,.06,2.2,alto+.2,alto+1.15,K.chapa,BLANCO); } } // balcón sobre el porche
    for(let k=0;k<3;k++) if(R()<.6){ const b=a+(R()<.5?-1:1)*(1.5+R()*2.4), [so]=sup(b); if(so>-90&&(!ga||Math.abs(b-ga[0])>2.4)){ const g=.7+R()*.7; F(b,so+.55,g*1.4,.8,-.1,g*.8,K.pasto,CERCO); } } }
  F((R()<.5?-1:1)*(an/2+.75),-pr*.2,.9,.9,-.1,.95,K.chapa,GRIS); // aire acondicionado
  // fondo: galería, deck, pileta y cerco
  const fondo=o=>{ const x=-fx*(w/2+o),z=-fz*(d/2+o); return [m.ox+x*m.c+z*m.s, m.oz-x*m.s+z*m.c]; }, [px,pz]=fondo(5.2), at=-pr/2, corr=(R()-.5)*Math.max(0,an-9);
  if(R()<.34&&libre(px,pz,4.6)){ const lp=4.6+R()*2.4; F(corr,at-5,lp+2.6,6.6,-.2,.07,K.concreto,cq(.55,.5,.43)); F(corr,at-5.2,lp+.6,3.5,-.2,.13,K.concreto,BLANCO); F(corr,at-5.2,lp,2.9,-.2,.16,20,AGUA); }
  if(R()<.5){ const q=fondo(9.4); if(libre(q[0],q[1],2)) F(0,at-9.4,Math.min(an+4,18),.9,-.2,1.5+R()*.7,K.pasto,CERCO); }
  // paneles solares sobre la pendiente
  if(forma==='simple'&&!dos&&R()<.25&&w>d+2){ const b=d/2+.55,sube=Math.min(4.2,pend*b),n=Math.min(6,(w-d)/1.1|0),y=t=>H+sube*t+.09,z=t=>b*(1-t); for(let i=0;i<n;i++){ const x0=(i-n/2)*1.1,x1=x0+1.02; m.cara([[x0,y(.25),z(.25),0,0],[x1,y(.25),z(.25),1,0],[x1,y(.8),z(.8),1,1.8],[x0,y(.8),z(.8),0,1.8]],21,SOLAR); } }
}
function edificio(m,[,,w,d,,h,colr,te,,capa,filas],R,frente,largo){
  const cp=deHex(colr), ct=cq(te[0],te[1],te[2]), ind=capa===K.chapa, bor=.32, yt=h-(ind?.35:.8), q=[[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]], [fx,fz]=frente, an=fx?d:w, pr=fx?w:d, F=(a,o,wa,wo,y0,y1,...r)=>fx?m.caja(fx*(pr/2+o),a,wo,wa,y0,y1,...r):m.caja(a,fz*(pr/2+o),wa,wo,y0,y1,...r);
  // muros, pretil con remate y techo hundido
  for(let i=0;i<4;i++){ const a=q[i],b=q[(i+1)%4]; m.pared(a[0],a[1],b[0],b[1],0,yt,capa,cp,filas); m.pared(a[0],a[1],b[0],b[1],yt,h,ind?capa:K.revoque,cp); }
  m.tapa(-w/2,w/2,-d/2,d/2,yt,te[3],ct);
  const cor=ind?.12:.22, v=(sx,sz,l,p)=>m.caja(sx,sz,l,p,h-.02,h+.16,K.concreto,CREMA); for(const s of [-1,1]){ v(0,s*(d/2-bor/2+cor/2),w+cor*2,bor+cor); v(s*(w/2-bor/2+cor/2),0,bor+cor,d-bor*2+cor); }
  for(const s of [-1,1]){ const y0=yt,y1=h; m.pared(s*(-w/2+bor),s*(d/2-bor),s*(w/2-bor),s*(d/2-bor),y0,y1,K.revoque,cp); m.pared(s*(-w/2+bor),s*(-d/2+bor),s*(-w/2+bor),s*(d/2-bor),y0,y1,K.revoque,cp); }
  m.caja(0,0,w+.2,d+.2,-.3,.3,K.concreto,CEMENTO);
  // equipos en el techo
  const area=w*d, eq=Math.min(9,2+area/170|0); for(let i=0;i<eq;i++){ const x=(R()-.5)*(w-4),z=(R()-.5)*(d-4),a=1.3+R()*1.6,b=1.1+R(),hh=.9+R()*.9; m.caja(x,z,a,b,yt,yt+hh,K.chapa,GRIS,{arriba:K.concreto,colA:GRIS}); m.caja(x,z,a*.62,b*.62,yt+hh,yt+hh+.12,K.concreto,OSCURO); if(R()<.4) m.caja(x+a/2+1.4,z,2.8,.5,yt+.25,yt+.7,K.chapa,GRIS); }
  if(h>7.5&&!ind) m.caja((R()-.5)*(w-6),(R()-.5)*(d-6),3.2,3.8,yt,yt+2.7,K.revoque,cp,{arriba:K.grava,colA:ct});
  if(ind){ for(let x=-w/2+5;x<w/2-3;x+=9) for(let z=-d/2+5;z<d/2-3;z+=13) if(m.n<9e5) m.caja(x,z,1.3,2.6,yt,yt+.3,K.chapa,GRIS,{arriba:21,colA:cq(.3,.36,.4)});
    const n=Math.min(9,an/7|0); for(let i=0;i<n;i++) F((i-(n-1)/2)*6.4,.06,3.4,.12,.2,Math.min(4,h*.6),K.chapa,R()<.3?TOLDOS[2]:BLANCO); F(0,1,n*6.4,2,Math.min(4.3,h*.66),Math.min(4.3,h*.66)+.18,K.chapa,GRIS,{abajo:true}); }
  else if(filas>=3&&an>9){ const n=Math.min(8,an/6.8|0),ph=yt/filas; for(let f=1;f<filas;f++) for(let i=0;i<n;i++){ const a=(i-(n-1)/2)*6.8; F(a,.75,3.3,1.5,ph*f-.05,ph*f+.13,K.concreto,CREMA,{abajo:true}); F(a,1.46,3.3,.07,ph*f+.13,ph*f+1.1,K.chapa,BLANCO); for(const s of [-1,1]) F(a+s*1.62,.75,.06,1.4,ph*f+.13,ph*f+1.1,K.chapa,BLANCO); } }
  else { const c=TOLDOS[R()*4|0],n=Math.min(6,an/6|0); if(R()<.55) for(let i=0;i<n;i++) F((i-(n-1)/2)*5.6,.65,4,1.3,2.75,2.95,K.madera,c,{abajo:true}); }
  F(0,.05,2,.1,.2,2.5,21,OSCURO); if(!ind) F(0,.9,3.4,1.8,2.62,2.8,K.concreto,CREMA,{abajo:true}); if(largo>1.5) F(0,largo/2,2.4,largo,-.2,.085,K.concreto,CEMENTO);
}
// se construye de a poco: cada "yield" devuelve el control para no trabar la imagen
export function* construirDetalle(lista,cx,cz,via,libre){
  // en celdas de 250 m: cada una es una malla con sus propios límites y la cámara descarta las que no ve
  const m=new Malla(), celda=e=>Math.min(3,Math.max(0,Math.floor((e[0]-cx)/250+2)))*4+Math.min(3,Math.max(0,Math.floor((e[1]-cz)/250+2))), cortes=[]; let k=0, ant=-1;
  for(const e of [...lista].sort((a,b)=>celda(a)-celda(b))){ const ce=celda(e); if(ce!==ant){ cortes.push([m.I.length,m.n]); ant=ce; } const [x,z,w,d,ang]=e, a=ang*Math.PI/180; let s=(Math.imul(Math.round(x*3)+70001,73856093)^Math.imul(Math.round(z*3)+90001,19349663))>>>0; const R=()=>{ s=(Math.imul(s,1664525)+1013904223)>>>0; return s/4294967296; }; R(); R();
    m.en(x-cx,z-cz,a,R()); const v=via(x,z), c=m.c, q=m.s, lx=v?v[0]*c-v[1]*q:0, lz=v?v[0]*q+v[1]*c:1, ex=Math.abs(lx)-w/2, ez=Math.abs(lz)-d/2, enX=ex>ez, frente=enX?[Math.sign(lx)||1,0]:[0,Math.sign(lz)||1], largo=v?Math.min(16,Math.max(0,(enX?ex:ez)-v[2])):0;
    (e[8]?edificio:casa)(m,e,R,frente,largo,(px,pz,r)=>libre(px+cx,pz+cz,r)); if(++k%2===0) yield; }
  cortes.push([m.I.length,m.n]); yield; return m.n?m.celdas(cortes):null;
}
