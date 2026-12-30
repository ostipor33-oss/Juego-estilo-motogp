// Geometría procedural y materiales PBR: torres, casas, palmeras, suelo y avioneta
import * as THREE from 'three';
import {GLSL_PBR} from './materiales.js';

export function lienzo(w,h,f,srgb=true){ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; if(srgb) t.colorSpace=THREE.SRGBColorSpace; return t; }
export function normalDesde(c,fuerza){ // mapa de normales a partir de un mapa de alturas
  const w=c.width,h=c.height,s=c.getContext('2d').getImageData(0,0,w,h).data,d=new Uint8Array(w*h*4),H=(x,y)=>s[(((y+h)%h)*w+(x+w)%w)*4]/255;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const n=new THREE.Vector3((H(x-1,y)-H(x+1,y))*fuerza,(H(x,y+1)-H(x,y-1))*fuerza,1).normalize(),i=(y*w+x)*4; d[i]=n.x*127+128;d[i+1]=n.y*127+128;d[i+2]=n.z*127+128;d[i+3]=255; }
  const t=new THREE.CanvasTexture((()=>{const k=document.createElement('canvas');k.width=w;k.height=h;const g=k.getContext('2d'),im=g.createImageData(w,h);im.data.set(d);g.putImageData(im,0,0);return k;})()); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; }

/* ---------- Fachadas ---------- */
export function materialFachada(U){
  const N=256, C=64;
  const pintar=(fondo,marco,vidrio,ruido)=>g=>{ g.fillStyle=fondo; g.fillRect(0,0,N,N);
    if(ruido) for(let i=0;i<2600;i++){ const v=200+Math.random()*55|0; g.fillStyle=`rgba(${v},${v},${v},.35)`; g.fillRect(Math.random()*N,Math.random()*N,2,5); }
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){ const x=i*C,y=j*C; g.fillStyle=marco; g.fillRect(x+5,y+8,C-10,C-20); g.fillStyle=vidrio; g.fillRect(x+8,y+11,22,C-26); g.fillRect(x+34,y+11,22,C-26); }
    g.fillStyle=marco; for(let j=0;j<4;j++) g.fillRect(0,j*C+C-4,N,2); };
  const alt=lienzo(N,N,pintar('#fff','#bbb','#333'),false);
  const m=new THREE.MeshStandardMaterial({ vertexColors:true, map:lienzo(N,N,pintar('#eceae6','#9b9c9c','#3d5563',true)), normalMap:normalDesde(alt.image,2.2), roughness:1, metalness:1,
    roughnessMap:lienzo(N,N,pintar('rgb(0,205,0)','rgb(0,110,90)','rgb(0,22,150)'),false), envMapIntensity:1 });
  m.metalnessMap=m.roughnessMap; m.normalScale.set(.7,.7);
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{uCiudadLuz:U.uCiudadLuz,uExp:U.uExp});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float tipo; varying float vTipo; varying vec2 vF;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTipo=tipo; vF=uv*4.;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTipo; varying vec2 vF; uniform float uCiudadLuz,uExp; float az2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }')
      .replace('#include <map_fragment>','vec4 tx=texture2D(map,vMapUv); diffuseColor.rgb*=mix(tx.rgb,vec3(.78),vTipo);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(texture2D(roughnessMap,vRoughnessMapUv).g,.88,vTipo);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(texture2D(metalnessMap,vMetalnessMapUv).b,0.,vTipo);')
      .replace('#include <normal_fragment_maps>','vec3 nLisa=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nLisa,vTipo));')
      .replace('#include <emissivemap_fragment>',`{ vec2 c=floor(vF), f=fract(vF); float r=az2(c+17.), k=smoothstep(.10,.16,f.x)*smoothstep(.90,.84,f.x)*smoothstep(.16,.22,f.y)*smoothstep(.86,.80,f.y);
        float lejos=smoothstep(.45,1.3,length(fwidth(vF))), zona=az2(floor(vF/vec2(3.,4.))+5.); k=mix(k*step(.62,r)*(.35+1.5*az2(c+3.)),.015+.2*zona*zona*zona,lejos);
        vec3 col=mix(vec3(1.,.62,.28),vec3(.65,.85,1.),step(.8,az2(c+9.))); totalEmissiveRadiance+=col*k*(1.-vTipo)*uCiudadLuz*2.3/uExp; }`);
  };
  return m;
}
export class Constructor{
  constructor(){ this.p=[];this.n=[];this.u=[];this.c=[];this.t=[]; }
  prisma(x,z,y0,y1,cont,ang,col,{tapa=1,tipo=0,abajo=false}={}){
    const C=Math.cos(ang),S=Math.sin(ang),k=cont.length, W=(q,e)=>[x+(C*q[0]+S*q[1])*e, z+(-S*q[0]+C*q[1])*e];
    const pon=(a,b,c,n,ua,ub,uc,t)=>{ this.p.push(...a,...b,...c); for(let i=0;i<3;i++){ this.n.push(...n); this.c.push(col.r,col.g,col.b); this.t.push(t); } this.u.push(...ua,...ub,...uc); };
    let per=0;
    for(let i=0;i<k;i++){
      const A=cont[i],B=cont[(i+1)%k],a=W(A,1),b=W(B,1),c=W(A,tapa),d=W(B,tapa),l=Math.hypot(b[0]-a[0],b[1]-a[1]);
      let nx=b[1]-a[1],nz=-(b[0]-a[0]); nx/=l||1; nz/=l||1; const n=[nx,0,nz], cl=Math.max(1,Math.round(l/3.5))/4, v0=y0/14, v1=y1/14;
      const a0=[a[0],y0,a[1]],b0=[b[0],y0,b[1]],a1=[c[0],y1,c[1]],b1=[d[0],y1,d[1]];
      // u crece hacia la derecha mirando desde afuera
      const ua=per+cl,ub=per; pon(a0,b1,b0,n,[ua,v0],[ub,v1],[ub,v0],tipo); pon(a0,a1,b1,n,[ua,v0],[ua,v1],[ub,v1],tipo); per+=cl;
      pon([x,y1,z],b1,a1,[0,1,0],[0,0],[0,0],[0,0],1); if(abajo) pon([x,y0,z],a0,b0,[0,-1,0],[0,0],[0,0],[0,0],1);
    }
  }
  malla(material){ const g=new THREE.BufferGeometry(), f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);f('tipo',this.t,1);
    this.p=this.n=this.u=this.c=this.t=null; return new THREE.Mesh(g,material); }
}
export const rect=(w,d)=>[[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]];
const chaflan=(w,d,k)=>{ const a=w/2,b=d/2,c=Math.min(a,b)*k; return [[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b]]; };
const ovalo=(w,d,n=18)=>Array.from({length:n},(_,i)=>{ const t=(i+.5)/n*6.2831853,c=Math.cos(t),s=Math.sin(t),e=.75; return [w/2*Math.sign(c)*Math.abs(c)**e,d/2*Math.sign(s)*Math.abs(s)**e]; });
export function torre(k,[x,z,w,d,ang,h],color,rnd,det){
  const a=ang*Math.PI/180,Y=2,c=new THREE.Color(color),gris=new THREE.Color(0xb9b7b0),blanco=new THREE.Color(0xf4f2ec),P=(...r)=>k.prisma(x,z,...r);
  const techo=(y,w,d,cont)=>{ // baranda y equipos en la azotea
    P(y,y+1.4,cont,a,gris,{tipo:1}); const n=det?1+(rnd()*3|0):1;
    for(let i=0;i<n;i++){ const u=(rnd()-.5)*w*.45,v=(rnd()-.5)*d*.45,q=2.5+rnd()*3; k.prisma(x+Math.cos(a)*u+Math.sin(a)*v,z-Math.sin(a)*u+Math.cos(a)*v,y,y+1.4+q,rect(w*(.12+rnd()*.2),d*(.12+rnd()*.2)),a,gris,{tipo:1}); } };
  if(h<34){ const q=rect(w,d); P(0,Y+h,q,a,c); techo(Y+h,w,d,q); return; }
  const e=rnd(), pod=Math.min(18,h*.2), f=.86;
  if(e<.3){ // escalonada
    const q=rect(w,d),r=chaflan(w*.84,d*.84,.12),s=chaflan(w*.62,d*.62,.2); P(0,Y+h*.55,q,a,c); P(Y+h*.55,Y+h*.84,r,a,c); P(Y+h*.84,Y+h,s,a,c); techo(Y+h,w*.62,d*.62,s);
    if(h>140) k.prisma(x,z,Y+h,Y+h*1.16,rect(1.6,1.6),a,gris,{tipo:1,tapa:.2});
  }else if(e<.55){ // vidriada con corona
    const q=chaflan(w*f,d*f,.28); P(0,Y+pod,rect(w,d),a,blanco); P(Y+pod,Y+h*.94,q,a,c); P(Y+h*.94,Y+h,q,a,blanco,{tipo:1,tapa:.72}); if(h>110) k.prisma(x,z,Y+h,Y+h+h*.12,rect(1.4,1.4),a,gris,{tipo:1,tapa:.2});
  }else{ // balcones corridos, planta curva o recta
    const curva=e<.78,q=curva?ovalo(w*f,d*f,det>1?18:10):rect(w*f,d*f),b=curva?ovalo(w*.96,d*.96,det>1?18:10):rect(w*.96,d*.94); P(0,Y+pod,rect(w,d),a,c); P(Y+pod,Y+h,q,a,c);
    if(det){ const paso=Math.max(3.5,(h-pod)/(det>1?26:10)); for(let y=Y+pod+paso;y<Y+h-1;y+=paso) P(y,y+.45,b,a,blanco,{tipo:1,abajo:true}); }
    techo(Y+h,w*f,d*f,q);
  }
}

/* ---------- Casas con techo a cuatro aguas ---------- */
export function geometriaCasa(plana){
  const p=[],n=[],u=[],t=[],tri=(a,b,c,te,uv)=>{ const A=new THREE.Vector3(...a),N=new THREE.Vector3(...b).sub(A).cross(new THREE.Vector3(...c).sub(A)).normalize(); p.push(...a,...b,...c); for(let i=0;i<3;i++){n.push(N.x,N.y,N.z);t.push(te);} u.push(...(uv||[0,0,0,0,0,0])); };
  const H=plana?1:.62,q=[[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]];
  for(let i=0;i<4;i++){ const a=q[i],b=q[(i+1)%4],a0=[a[0],-.02,a[1]],b0=[b[0],-.02,b[1]],a1=[a[0],H,a[1]],b1=[b[0],H,b[1]]; tri(a0,b1,b0,0,[1,0,0,1,0,0]); tri(a0,a1,b1,0,[1,0,1,1,0,1]); }
  if(plana){ tri([.5,1,.5],[.5,1,-.5],[-.5,1,-.5],1); tri([.5,1,.5],[-.5,1,-.5],[-.5,1,.5],1); }
  else{ const e=.56,A=[e,H,-e],B=[e,H,e],C=[-e,H,e],D=[-e,H,-e],R=[.24,1,0],L=[-.24,1,0]; tri(A,R,B,1); tri(B,R,L,1); tri(B,L,C,1); tri(C,L,D,1); tri(D,L,R,1); tri(D,R,A,1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setAttribute('techo',new THREE.Float32BufferAttribute(t,1)); g.setAttribute('techoAlto',new THREE.Float32BufferAttribute(new Float32Array(t.length).fill(plana?0:1),1)); return g;
}
/* ---------- Palmera ---------- */
export function geometriaPalmera(){
  const p=[],c=[],cu=(a,b,d,e,k,k2=k)=>{ p.push(...a,...b,...d,...b,...e,...d); c.push(...k,...k,...k2,...k,...k2,...k2); };
  const tr=y=>[Math.pow(y/11,2)*1.3,y,0], K=[.30,.22,.14];
  for(let i=0;i<5;i++){ const y0=i*2.2,y1=y0+2.2,r0=.42-.045*i,r1=r0-.045,A=tr(y0),B=tr(y1); for(let j=0;j<5;j++){ const a=j*1.2566,b=a+1.2566,q=(o,r,t)=>[o[0]+Math.cos(t)*r,o[1],o[2]+Math.sin(t)*r]; cu(q(A,r0,b),q(A,r0,a),q(B,r1,b),q(B,r1,a),K); } }
  const T=tr(11), V=[.05,.16,.035], V2=[.16,.27,.06];
  for(let f=0;f<11;f++){ const a=f*2.39996,ca=Math.cos(a),sa=Math.sin(a),in_=.25+.5*((f*7)%5)/4; let prev=null;
    for(let i=0;i<=4;i++){ const s=i/4,r=s*5,y=T[1]+Math.sin(s*2.2)*1.9*in_-s*s*3.1*(1.15-in_),w=.95*Math.sin(Math.min(1,s*1.15+.12)*2.9)+.05,ct=[T[0]+ca*r,y,T[2]+sa*r],l=[ct[0]-sa*w,y-w*.45,ct[2]+ca*w],m=[ct[0]+sa*w,y-w*.45,ct[2]-ca*w];
      if(prev){ cu(prev[0],prev[1],ct,l,V,V2); cu(prev[2],prev[0],m,ct,V,V2); } prev=[ct,l,m]; } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); return g;
}
export function materialPalmera(U){
  const m=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.62});
  m.onBeforeCompile=s=>{ s.uniforms.uT=U.uT; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fa=instanceMatrix[3].x*.05+instanceMatrix[3].z*.07, vi=pow(max(position.y,0.)/11.,2.); transformed.x+=vi*(.25*sin(uT*1.1+fa)+.1*sin(uT*3.3+fa+position.z)); transformed.y+=.12*sin(uT*2.7+fa+position.x*1.3)*step(8.,position.y);'); };
  return m;
}

/* ---------- Árbol de copa ancha ---------- */
export function geometriaArbol(lejos=false){ // de lejos alcanza con una copa de pocas caras
  const p=[],c=[],n=[];
  const bola=(cx,cy,cz,r,ry,k)=>{ const g=new THREE.IcosahedronGeometry(1,lejos?0:1), q=g.attributes.position;
    for(let i=0;i<q.count;i++){ const x=q.getX(i),y=q.getY(i),z=q.getZ(i),b=1+.16*Math.sin(x*5+k*3)*Math.cos(z*6+k)+.1*Math.sin(y*9+k); p.push(cx+x*r*b,cy+y*ry*b,cz+z*r*b); n.push(x*.8,y*.8+.35,z*.8); const s=.45+.55*(y*.5+.5); c.push(.085*s*(1+.25*Math.sin(k*2)),.155*s,.035*s); } };
  if(lejos){ bola(0,5.1,0,2.9,2.1,1); bola(1.6,4.6,-.6,2.1,1.6,2); bola(-1.3,4.5,.7,2.2,1.6,3); }
  else{ bola(0,5.3,0,2.4,1.9,1); bola(1.8,4.5,.9,1.8,1.4,2); bola(-1.5,4.6,-1.3,1.9,1.5,3); bola(-1,4.3,1.7,1.6,1.25,4); bola(1.1,4.9,-1.8,1.5,1.2,5); }
  for(let j=0;j<4;j++){ const a=j*1.5708,b=a+1.5708,P=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r],q=[P(b,.28,0),P(a,.28,0),P(b,.18,4),P(a,.28,0),P(a,.18,4),P(b,.18,4)]; q.forEach(v=>{ p.push(...v); n.push(v[0]*3,0,v[2]*3); c.push(.11,.08,.055); }); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g;
}
export const materialArbol=U=>{ const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
  m.customProgramCacheKey=()=>'arbol';
  m.onBeforeCompile=s=>{ for(const k of ['uPA','uPB','uT']) s.uniforms[k]=U[k];
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHo; varying float vCopa; uniform float uT;').replace('#include <color_vertex>','#include <color_vertex>\nfloat ka=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*437.58); vCopa=step(2.2,position.y)*step(.09,color.g); vColor.rgb*=mix(vec3(.75,.85,.8),vec3(1.5,1.25,.95),ka); vHo=position+ka*7.;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.xz+=.012*position.y*position.y*vec2(sin(uT*1.3+instanceMatrix[3].x*.05+position.y),cos(uT*1.7+instanceMatrix[3].z*.05))*.35;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHo; varying float vCopa; '+GLSL_PBR)
     .replace('#include <color_fragment>',`#include <color_fragment>
       vec3 pe=abs(normalize(cross(dFdx(vHo),dFdy(vHo)))); vec2 qh=pe.y>max(pe.x,pe.z)?vHo.xz:pe.x>pe.z?vHo.zy:vHo.xy; vec4 hA=texture(uPA,vec3(qh/3.4,5.)), hB=texture(uPB,vec3(qh/3.4,5.)); float hondo=hA.a*3.1/2.6/1.0;
       if(vCopa>.5){ float borde=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); if(hondo<smoothstep(.45,1.,borde)*.62) discard; diffuseColor.rgb*=.75+1.9*hondo*hA.rgb; }`)
     .replace('#include <normal_fragment_maps>','if(vCopa>.5) normal=normalize(normal+vec3((hB.rg-.5)*2.2,0.));')
     .replace('#include <aomap_fragment>','if(vCopa>.5){ reflectedLight.indirectDiffuse*=hB.a; reflectedLight.directDiffuse*=mix(.55,1.15,hB.a); }'); }; return m; };

/* ---------- Suelo: el color dice el tipo de terreno; acá se dibuja pasto, cemento o arena con detalle ---------- */
export function detalleSuelo(m,U,{pista=false}={}){
  m.customProgramCacheKey=()=>'suelo'+(pista?1:0);
  m.onBeforeCompile=s=>{ for(const k of ['uPA','uPB','uDet','uCiudadLuz','uExp','uUrb','uLejos','uMarco']) s.uniforms[k]=U[k];
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vMu;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMu=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vMu; uniform sampler2D uDet,uUrb; uniform float uCiudadLuz,uExp,uLejos; uniform vec4 uMarco; ${GLSL_PBR}
      vec4 gA,gB; void capaS(vec2 P,float c){ float e=metros(c); vec2 Q=mat2(.8,.6,-.6,.8)*P/(e*3.7); gA=mix(texture(uPA,vec3(P/e,c)),texture(uPA,vec3(Q,c)),.38)*1.32; gB=mix(texture(uPB,vec3(P/e,c)),texture(uPB,vec3(Q,c)),.38); }
      float azar2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }`)
     .replace('#include <color_fragment>',`#include <color_fragment>
      vec2 P=vMu.xz; float dist=length(cameraPosition-vMu); vec3 cb=diffuseColor.rgb;
      vec4 da=texture2D(uDet,P/1.9), db=texture2D(uDet,P.yx/13.+.3), dc=texture2D(uDet,P/97.), dd=texture2D(uDet,P/740.+.6);
      float verde=${pista?'0.':'smoothstep(.0,.022,cb.g-max(cb.r,cb.b)*1.02)'}, arena=${pista?'0.':'smoothstep(.12,.22,cb.r-cb.b)*smoothstep(.5,.65,cb.r)'}, roofs=0.;
      ${pista?'capaS(P,4.); diffuseColor.rgb*=gA.rgb*(.8+.4*db.b)*(.88+.24*dc.b);':`
      // pasto: matas finas, manchones secos y zonas más tupidas
      float mata=da.b*.5+da.a*.14+db.b*.36, seco=smoothstep(.45,.72,dc.b*.6+dd.b*.4+db.b*.08);
      vec3 pasto=cb*mix(vec3(.62,.72,.5),vec3(1.05,.92,.68),seco)*(.62+.62*mata);
      // cemento y playones: paños con juntas, parches de asfalto y manchas
      vec2 jp=P/6., jf=abs(fract(jp)-.5); float jl=clamp(fwidth(jp.x)+fwidth(jp.y),0.,1.), junta=smoothstep(.5-.02-jl,.5-.005,max(jf.x,jf.y))*(1.-smoothstep(.1,.5,jl));
      vec2 lote=floor(P/vec2(54.,36.)); float asf=step(.55,azar2(lote+11.)); vec2 lf=abs(fract(P/vec2(54.,36.))-.5); float raya=step(.4,asf)*step(.12,lf.y)*step(lf.y,.4)*step(lf.x,.44)*smoothstep(.06+fwidth(P.x/2.7),.03,abs(fract(P.x/2.7)-.5))*(1.-smoothstep(.1,.5,fwidth(P.x/2.7))); vec3 cem=mix(vec3(.29,.285,.265)*(.86+.2*azar2(floor(jp))),vec3(.17,.17,.168)*(.8+.4*da.a),asf)*(.72+.5*db.b*.7+.2*da.b); cem*=1.-junta*.4*(1.-asf); cem=mix(cem,vec3(.5),raya*.6);
      vec3 are=cb*(.8+.16*da.b+.1*db.b);
      capaS(P,verde>.5?5.:arena>.5?8.:asf>.5?4.:3.);
      diffuseColor.rgb=mix(mix(cem,are,arena),pasto,verde)*mix(vec3(1.),gA.rgb,.92);
      // más allá de donde se dibujan los edificios, los techos se ven como un tejido urbano
      float den=texture2D(uUrb,(P-uMarco.xy)/(uMarco.zw-uMarco.xy)).r; roofs=smoothstep(uLejos*.82,uLejos*1.05,dist)*step(uMarco.x,P.x);
      vec2 ce=floor(P/19.); float hh=azar2(ce), ll=clamp(length(fwidth(P))/16.,0.,1.); vec3 te=hh<.4?vec3(.42,.4,.37):hh<.7?vec3(.3,.15,.1):vec3(.2,.2,.2);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(te,vec3(.32,.28,.25),ll),roofs*mix(step(1.-den*1.35,azar2(ce+7.)),min(den*1.35,1.),ll));`}`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gB.b*(.86+.2*db.b),.05,1.);').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gB.a; reflectedLight.directDiffuse*=mix(1.,gB.a,.5);')
     .replace('#include <normal_fragment_maps>','{ vec2 nd=(gB.rg-.5)*1.7+(db.rg-.5)*(.2+.4*verde); normal=normalize(normal+(viewMatrix*vec4(nd.x,0.,nd.y,0.)).xyz); }')
     .replace('#include <emissivemap_fragment>',pista?'':'totalEmissiveRadiance+=vec3(1.,.6,.27)*roofs*den*mix(step(.8,azar2(ce+3.))*1.6,.3,ll)*uCiudadLuz*.7/uExp;'); };
  return m;
}
/* Calles: uv.x = a lo ancho (0..1), uv.y = metros a lo largo, tipo = carriles (0 = vereda) */
export function materialCalle(U){
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85});
  m.onBeforeCompile=s=>{ for(const k of ['uPA','uPB','uDet','uCiudadLuz','uExp']) s.uniforms[k]=U[k];
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float tipo; varying float vTi; varying vec2 vCa; varying vec3 vMu;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTi=tipo; vCa=uv; vMu=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vTi; varying vec2 vCa; varying vec3 vMu; uniform sampler2D uDet; uniform float uCiudadLuz,uExp;'+GLSL_PBR)
     .replace('#include <color_fragment>',`float cR=vTi>.5?4.:3.; vec4 gA=texture(uPA,vec3(vMu.xz/metros(cR),cR))*1.32, gB=texture(uPB,vec3(vMu.xz/metros(cR),cR)); vec4 db=texture2D(uDet,vMu.zx/31.); float an=fwidth(vCa.x), vereda=1.-step(.5,vTi);
       vec3 asf=mix(vec3(.10,.10,.102),vec3(.16,.157,.15),db.b)*gA.rgb; float car=max(vTi,1.), carril=vCa.x*car;
       float cen=abs(vCa.x-.5), w=.0045*4./car+an, nit=1.-smoothstep(.02,.12,an);
       asf*=1.-.2*smoothstep(.25,.0,abs(fract(carril)-.5)); 
       if(vTi>1.5){ float dob=smoothstep(w,.0,abs(cen-.008)); asf=mix(asf,vec3(.55,.36,.05),dob*nit);
         float bl=smoothstep(w*car,.0,abs(fract(carril+.5)-.5))*step(.06,cen)*step(cen,.46)*step(fract(vCa.y/12.),.3); float bo=smoothstep(w,.0,abs(cen-.475)); asf=mix(asf,vec3(.62),max(bl,bo)*nit*step(2.5,vTi)); }
       float bald=max(smoothstep(.47,.5,abs(fract(vCa.y/1.8)-.5)),0.)*(1.-smoothstep(.1,.5,fwidth(vCa.y/1.8)))*vereda; diffuseColor.rgb=mix(asf,vec3(.38,.37,.345)*gA.rgb*(.8+.3*db.b),vereda)*(1.-.4*bald);`)
     .replace('#include <roughnessmap_fragment>','float roughnessFactor=gB.b;').replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4((gB.r-.5)*1.6,0.,(gB.g-.5)*1.6,0.)).xyz);').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=gB.a; reflectedLight.directDiffuse*=mix(1.,gB.a,.5);')
     .replace('#include <emissivemap_fragment>',`{ float y=fract(vCa.y/42.)-.5, lj=clamp(fwidth(vCa.y)/30.,0.,1.); float pt=mix(exp(-y*y*38.),.3,lj); totalEmissiveRadiance+=vec3(1.,.58,.24)*pt*(vTi>2.5?1.25:.6)*uCiudadLuz*.55/uExp; }`); };
  return m;
}

/* ---------- Avioneta ---------- */
export function loft(secs,seg,exp=2.4){ // secciones: [z, medio ancho, medio alto, y]
  const p=[],u=[],ix=[],L=secs.length,z0=secs[0][0],z1=secs[L-1][0];
  secs.forEach(([z,w,h,y])=>{ for(let j=0;j<=seg;j++){ const a=j/seg*6.2831853,c=Math.cos(a),s=Math.sin(a),f=q=>Math.sign(q)*Math.abs(q)**(2/exp); p.push(w*f(s),y+h*f(c),z); u.push((z-z0)/(z1-z0),j/seg); } });
  for(let i=0;i<L-1;i++)for(let j=0;j<seg;j++){ const a=i*(seg+1)+j,b=a+1,c=a+seg+1,d=c+1; ix.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function ala(env,c0,c1,gr,{flecha=0,diedro=0,vertical=false}={}){ // perfil NACA de cuatro cifras
  const N=14,per=[]; for(let i=0;i<=N;i++) per.push(1-i/N); for(let i=1;i<=N;i++) per.push(i/N);
  const t=x=>5*gr*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4), M=per.length, est=vertical?[0,.5,1]:[-1,-.97,-.5,0,.5,.97,1], p=[],u=[],ix=[];
  est.forEach(e=>{ const a=Math.abs(e),cu=(c0+(c1-c0)*a)*(a===1&&!vertical?.82:1); per.forEach((x0,i)=>{ const x=x0*x0*(3-2*x0),g=t(x)*cu*(i<=N?1:-1)*(a===1?.35:1),z=(x-.3)*cu+flecha*a; vertical?p.push(g,e*env,z):p.push(e*env,g+(a*diedro)+x*(1-x)*.12*cu,z); u.push(e*.5+.5,x); }); });
  for(let i=0;i<est.length-1;i++)for(let j=0;j<M-1;j++){ const a=i*M+j,b=a+1,c=a+M,d=c+1; vertical?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d); }
  for(const i of [0,est.length-1]) for(let j=1;j<M-2;j++) ix.push(i*M,i*M+(i?j:j+1),i*M+(i?j+1:j));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function crearAvioneta(mat,luces){
  const exterior=new THREE.Group(), cabina=new THREE.Group();
  const W=1024,H=512;
  const base=(g,o)=>{ g.fillStyle=o.b; g.fillRect(0,0,W,H);
    for(const s of [0,1]){ const Y=y=>s?H-y:y; // v=0 arriba, v=.5 panza
      const pol=(pts,k)=>{ g.fillStyle=k; g.beginPath(); pts.forEach(([x,y],i)=>i?g.lineTo(x,Y(y)):g.moveTo(x,Y(y))); g.fill(); };
      pol([[0,120],[430,132],[1024,60],[1024,100],[440,172],[0,165]],o.r); pol([[0,176],[440,184],[1024,108],[1024,122],[445,200],[0,192]],o.t);
      pol([[262,48],[330,20],[345,96],[250,112]],o.v); pol([[356,20],[455,22],[455,96],[362,96]],o.v); pol([[468,24],[560,36],[540,90],[468,95]],o.v); }
    pintarParabrisas(g,o); };
  const pintarParabrisas=(g,o)=>{ g.fillStyle=o.v; g.fillRect(228,0,64,40); g.fillRect(228,H-40,64,40); };
  const mapa=lienzo(W,H,g=>{ base(g,{b:'#f6f5f1',r:'#e0316e',t:'#0fa8a2',v:'#0d1a22'}); g.strokeStyle='rgba(60,60,60,.35)'; g.lineWidth=1.5; for(const x of [120,225,462,600,740,880]){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,H); g.stroke(); }
    g.fillStyle='#20303a'; g.font='bold 40px system-ui'; g.save(); g.translate(610,128); g.fillText('N305VM',0,0); g.restore(); g.save(); g.translate(790,H-128); g.scale(-1,-1); g.fillText('N305VM',0,30); g.restore(); });
  const rug=lienzo(W,H,g=>{ base(g,{b:'rgb(0,70,0)',r:'rgb(0,60,0)',t:'rgb(0,60,0)',v:'rgb(0,10,0)'}); },false);
  const mF=new THREE.MeshPhysicalMaterial({map:mapa,roughnessMap:rug,roughness:1,metalness:.05,clearcoat:.8,clearcoatRoughness:.08});
  const mapaAla=lienzo(512,64,g=>{ g.fillStyle='#f6f5f1'; g.fillRect(0,0,512,64); g.fillStyle='#0fa8a2'; g.fillRect(0,0,56,64); g.fillRect(456,0,56,64); g.fillStyle='#e0316e'; g.fillRect(56,0,12,64); g.fillRect(444,0,12,64); g.strokeStyle='rgba(50,50,50,.4)'; for(const x of [110,180,332,402]){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,64); g.stroke(); } g.beginPath(); g.moveTo(0,20); g.lineTo(512,20); g.stroke(); });
  const mA=new THREE.MeshPhysicalMaterial({map:mapaAla,roughness:.3,metalness:.05,clearcoat:.7,clearcoatRoughness:.1,side:THREE.DoubleSide});
  const blanco=new THREE.MeshPhysicalMaterial({color:0xf6f5f1,roughness:.3,clearcoat:.7,clearcoatRoughness:.1,side:THREE.DoubleSide}), rosa=new THREE.MeshPhysicalMaterial({color:0xc81e58,roughness:.25,clearcoat:1,clearcoatRoughness:.05}), turq=new THREE.MeshPhysicalMaterial({color:0x0c918c,roughness:.3,clearcoat:.8,side:THREE.DoubleSide}), osc=mat(0x15191c,{roughness:.6}), metal=mat(0xb8bcc0,{roughness:.25,metalness:1});
  const pz=(g,m,x=0,y=0,z=0,p=exterior)=>{ const q=new THREE.Mesh(g,m); q.position.set(x,y,z); p.add(q); return q; };
  pz(loft([[-2.75,.2,.2,-.02],[-2.7,.42,.42,-.02],[-2.35,.58,.56,-.02],[-1.7,.63,.62,0],[-1.3,.65,.72,.08],[-.75,.66,1.02,.2],[.3,.66,1.03,.2],[1,.62,.92,.18],[1.8,.46,.62,.16],[3.2,.27,.36,.18],[4.6,.12,.2,.24],[5.05,.02,.08,.27]],28),mF);
  pz(ala(5.5,1.62,1.2,.14,{diedro:.22}),mA,0,1.2,-.35); pz(ala(1.9,1.05,.7,.1),blanco,0,.3,4.5); pz(ala(1.75,1.25,.65,.1,{vertical:true,flecha:.65}),turq,0,.3,4.35);
  const barra=(a,b,r,m,p=exterior)=>{ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),q=pz(new THREE.CylinderGeometry(r,r,A.distanceTo(B),8),m,0,0,0,p); q.position.copy(A).add(B).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize()); return q; };
  for(const s of [-1,1]){ barra([s*.6,-.45,-.4],[s*2.9,1.18,-.45],.045,blanco); barra([s*.5,-.6,.1],[s*1.3,-1.25,.1],.06,blanco); }
  barra([0,-.5,-2.1],[0,-1.25,-2.15],.05,metal);
  for(const [x,z] of [[-1.35,.1],[1.35,.1],[0,-2.15]]){ const r=pz(new THREE.TorusGeometry(.17,.09,10,20),osc,x,-1.29,z); r.rotation.y=Math.PI/2; const c=pz(loft([[-.5,.02,.02,0],[-.35,.12,.14,0],[0,.16,.2,0],[.4,.09,.11,.03],[.65,.01,.02,.05]],14),blanco,x,-1.17,z); c.scale.set(1,1,1); }
  pz(loft([[-3.2,.01,.01,0],[-3.12,.1,.1,0],[-2.95,.2,.2,0],[-2.72,.25,.25,0]],20,2),rosa);
  pz(new THREE.CylinderGeometry(.05,.05,.3,10),metal,.3,-.6,-2.1);
  const helice=new THREE.Group(); helice.position.z=-2.95; exterior.add(helice);
  for(const s of [0,1]){ const b=new THREE.Mesh(ala(.55,.2,.12,.12),osc); b.rotation.set(.6,0,0); b.position.x=(s?-1:1)*.62; helice.add(b); }
  const texD=lienzo(256,256,g=>{ g.clearRect(0,0,256,256); const k=g.createConicGradient(0,128,128); for(let i=0;i<=8;i++) k.addColorStop(i/8,i%4===0?'rgba(20,20,22,.55)':'rgba(20,20,22,.08)'); g.fillStyle=k; g.beginPath(); g.arc(128,128,126,0,7); g.fill(); g.strokeStyle='rgba(240,200,60,.5)'; g.lineWidth=4; g.beginPath(); g.arc(128,128,122,0,7); g.stroke(); });
  const mD=new THREE.MeshStandardMaterial({map:texD,transparent:true,side:THREE.DoubleSide,depthWrite:false,roughness:.6}), disco=pz(new THREE.CircleGeometry(1.18,40),mD,0,0,-2.97), disco2=pz(new THREE.CircleGeometry(1.18,40),mD,0,-.05,-2.95,cabina);
  const B=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  pz(B(1.5,.3,.3),osc,0,.22,-1.35,cabina); pz(loft([[-2.75,.2,.05,.02],[-2.3,.5,.12,.05],[-1.5,.62,.16,.1]],18),blanco,0,0,0,cabina);
  for(const s of [-1,1]) pz(B(.06,1.1,.06),osc,s*.8,.85,-1.5,cabina).rotation.z=s*.12; pz(B(1.8,.08,.1),osc,0,1.38,-1.5,cabina);
  const {lR,lV,lE,lF}=luces, es=new THREE.SphereGeometry(.09,10,8);
  pz(es,lR,-5.52,1.42,-.45); pz(es,lV,5.52,1.42,-.45); pz(es,lE,0,2.12,5.05); pz(es,lF,-3,1.28,-.88); pz(es,lF,3,1.28,-.88);
  return {exterior,cabina,helice,discos:[disco,disco2],tren:null,fuego:[],giros:[]};
}
