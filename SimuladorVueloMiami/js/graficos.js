// Motor gráfico: atmósfera, agua, nubes volumétricas y posproceso (bloom, motion blur, tonos)
import * as THREE from 'three';

export const CALIDADES = {
  alta:  {pr:1.25, msaa:4, nubes:.4, pasos:40, luz:4, sombra:2048, blur:8, detalle:2, casas:4200, cerca:650, margen:250, sombraSimple:420,  arboles:2000, calles:9000, palmas:3500},
  media: {pr:1.0, msaa:2, nubes:.36, pasos:28, luz:3, sombra:1024, blur:6,  detalle:1, casas:2800, cerca:420, margen:220, sombraSimple:420,  arboles:1000, calles:5500, palmas:1800},
  baja:  {pr:.75, msaa:0, nubes:.25, pasos:16, luz:2, sombra:0,    blur:0,  detalle:0, casas:1700, cerca:-1, margen:0, sombraSimple:0,  arboles:500, calles:3000, palmas:900}
};
const TACTIL=matchMedia('(pointer:coarse)').matches, META=TACTIL?30:48; // en el celu alcanza con 30 fps estables: se prioriza la nitidez
if(TACTIL) Object.assign(CALIDADES.alta,{msaa:2,sombra:1536});
const LEJOS = 60000;
const E_SOL = 20;

/* ---------- Atmósfera: dispersión de Rayleigh + Mie + ozono ---------- */
const RT=6371e3, RA=6471e3, BR=[5.802e-6,13.558e-6,33.1e-6], BM=5.5e-6, BO=[.65e-6,1.881e-6,.085e-6];
function transmitancia(dir){ // color del sol al llegar al suelo (misma cuenta que el shader)
  const y0=RT+300, b=y0*dir.y, t=-b+Math.sqrt(b*b-(y0*y0-RA*RA)), n=64, ds=t/n; let r=0,m=0,o=0;
  for(let i=0;i<n;i++){ const s=(i+.5)*ds, h=Math.max(0,Math.sqrt(y0*y0+s*s+2*s*b)-RT);
    r+=Math.exp(-h/8000)*ds; m+=Math.exp(-h/1200)*ds; o+=Math.max(0,1-Math.abs(h-25000)/15000)*ds; }
  return BR.map((x,i)=>Math.exp(-(x*r+BM*1.11*m+BO[i]*o)));
}
const FRAG_CIELO = `
uniform float uElev, uE; uniform vec3 uTinte, uCiudad, uCrep; varying vec2 vUv;
const float RT=6371e3, RA=6471e3;
const vec3 BR=vec3(5.802e-6,13.558e-6,33.1e-6), BO=vec3(.65e-6,1.881e-6,.085e-6); const float BM=5.5e-6;
float salida(vec3 o, vec3 d, float r){ float b=dot(o,d), c=dot(o,o)-r*r, q=b*b-c; return q<0.?-1.:-b+sqrt(q); }
float suelo(vec3 o, vec3 d){ float b=dot(o,d), c=dot(o,o)-RT*RT, q=b*b-c; if(q<0.) return -1.; return -b-sqrt(q); }
vec3 dens(float h){ return vec3(exp(-h/8000.), exp(-h/1200.), max(0.,1.-abs(h-25000.)/15000.)); }
vec3 ext(vec3 od){ return exp(-(BR*od.x+BM*1.11*od.y+BO*od.z)); }
void main(){
  float az=vUv.x*6.2831853, s=vUv.y*2.-1., e=sign(s)*s*s*1.5707963;
  vec3 d=vec3(cos(az)*cos(e), sin(e), sin(az)*cos(e)), sol=vec3(cos(uElev),sin(uElev),0.), o=vec3(0.,RT+300.,0.);
  float t=salida(o,d,RA), g=suelo(o,d); bool pega=g>0.; if(pega) t=g;
  const int N=36; vec3 od=vec3(0.), L=vec3(0.); float ant=0.;
  float mu=dot(d,sol), fr=.0596831*(1.+mu*mu), gm=.78, fm=.1193662*((1.-gm*gm)*(1.+mu*mu))/((2.+gm*gm)*pow(1.+gm*gm-2.*gm*mu,1.5));
  for(int i=0;i<N;i++){
    float f=(float(i)+1.)/float(N), sig=t*f*f, ds=sig-ant, m=(sig+ant)*.5; ant=sig;
    vec3 p=o+d*m; float h=max(0.,length(p)-RT); vec3 de=dens(h)*ds; od+=de*.5;
    vec3 Ts=vec3(0.);
    if(suelo(p,sol)<0.){ float ts=salida(p,sol,RA)/8.; vec3 os=vec3(0.); for(int j=0;j<8;j++){ vec3 q=p+sol*ts*(float(j)+.5); os+=dens(max(0.,length(q)-RT))*ts; } Ts=ext(os); }
    vec3 sr=BR*de.x, sm=vec3(BM*de.y);
    L+=ext(od)*((sr*fr+sm*fm)*Ts+(sr+sm)*.035*(Ts+.15*smoothstep(-.1,.25,uElev)));
    od+=de*.5;
  }
  if(pega) L+=ext(od)*vec3(.10,.13,.13)*max(sol.y,0.)*.3183*.8;
  L=L*uE*uTinte+uCiudad*exp(-abs(e)*5.)+uCrep*(e>0.?.55+.9*exp(-e*3.5)*(.6+.4*cos(az)):.45);
  gl_FragColor=vec4(L,1.);
}`;
export const GLSL_CIELO = `
uniform sampler2D uCielo; uniform float uAz; uniform vec3 uSolDir, uSolCol;
vec3 cieloEn(vec3 d){ float e=asin(clamp(d.y,-1.,1.)); return texture2D(uCielo, vec2((atan(d.z,d.x)-uAz)*.15915494, .5+.5*sign(e)*sqrt(abs(e)*.63661977))).rgb; }
uniform sampler2D uAmbT; vec3 ambiente(){ return texture2D(uAmbT,vec2(.5)).rgb; } /* se calcula una sola vez por hora del día */`;

/* ---------- Ruido ---------- */
function azarSem(s){ return ()=>(s=(s*16807)%2147483647)/2147483647; }
function ruido3D(){ // Perlin-Worley repetible: R = forma, G = detalle
  const N=64, d=new Uint8Array(N*N*N*2), rnd=azarSem(99);
  const celdas=f=>{ const p=new Float32Array(f*f*f*3); for(let i=0;i<p.length;i++) p[i]=rnd(); return {f,p}; };
  const worley=({f,p},x,y,z)=>{ x*=f;y*=f;z*=f; const ix=x|0,iy=y|0,iz=z|0; let m=9;
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){ const k=(((ix+a+f)%f)*f*f+((iy+b+f)%f)*f+((iz+c+f)%f))*3;
      const dx=ix+a+p[k]-x,dy=iy+b+p[k+1]-y,dz=iz+c+p[k+2]-z,q=dx*dx+dy*dy+dz*dz; if(q<m)m=q; } return 1-Math.min(1,Math.sqrt(m)); };
  const valor=f=>{ const p=new Float32Array(f*f*f); for(let i=0;i<p.length;i++)p[i]=rnd(); const s=t=>t*t*(3-2*t);
    return (x,y,z)=>{ x*=f;y*=f;z*=f; const i=x|0,j=y|0,k=z|0,u=s(x-i),v=s(y-j),w=s(z-k),g=(a,b,c)=>p[((i+a)%f)*f*f+((j+b)%f)*f+(k+c)%f];
      const l=(a,b,t)=>a+(b-a)*t; return l(l(l(g(0,0,0),g(1,0,0),u),l(g(0,1,0),g(1,1,0),u),v),l(l(g(0,0,1),g(1,0,1),u),l(g(0,1,1),g(1,1,1),u),v),w); }; };
  const w4=celdas(4),w8=celdas(8),w16=celdas(16),v4=valor(4),v8=valor(8),v16=valor(16);
  let o=0; for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const a=x/N,b=y/N,c=z/N, W4=worley(w4,a,b,c),W8=worley(w8,a,b,c),W16=worley(w16,a,b,c);
    const per=v4(a,b,c)*.55+v8(a,b,c)*.3+v16(a,b,c)*.15, wf=W4*.625+W8*.25+W16*.125;
    d[o++]=255*Math.min(1,Math.max(0,per*.5+wf*.75-.12)); d[o++]=255*(W8*.6+W16*.4);
  }
  const t=new THREE.Data3DTexture(d,N,N,N); t.format=THREE.RGFormat; t.minFilter=t.magFilter=THREE.LinearFilter;
  t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping; t.unpackAlignment=1; t.needsUpdate=true; return t;
}
// RG = normal, B = altura, A = grano fino. Se repite sin costuras.
export function texturaDetalle(){
  const N=512, h=new Float32Array(N*N), rnd=azarSem(5);
  for(const [f,a] of [[8,.32],[16,.24],[32,.18],[64,.13],[128,.13]]){
    const p=new Float32Array(f*f).map(()=>rnd()), s=t=>t*t*(3-2*t);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const u=x*f/N,v=y*f/N,i=u|0,j=v|0,fu=s(u-i),fv=s(v-j),g=(q,r)=>p[((j+r)%f)*f+(i+q)%f];
      h[y*N+x]+=a*((g(0,0)*(1-fu)+g(1,0)*fu)*(1-fv)+(g(0,1)*(1-fu)+g(1,1)*fu)*fv); }
  }
  const d=new Uint8Array(N*N*4), H=(x,y)=>h[((y+N)%N)*N+(x+N)%N];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const i=(y*N+x)*4, k=1100;
    d[i]=Math.max(0,Math.min(255,128+(H(x-1,y)-H(x+1,y))*k)); d[i+1]=Math.max(0,Math.min(255,128+(H(x,y-1)-H(x,y+1))*k)); d[i+2]=255*H(x,y); d[i+3]=255*rnd(); }
  const t=new THREE.DataTexture(d,N,N); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; t.magFilter=THREE.LinearFilter; t.generateMipmaps=true; t.anisotropy=8; t.needsUpdate=true; return t;
}

/* ---------- Costa: mapa de cercanía a tierra para el color del agua y la espuma ---------- */
function texturaCosta(mascara,AN,AL){
  const F=4, w=AN/F|0, h=AL/F|0, a=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){ let s=0; for(let j=0;j<F;j++)for(let i=0;i<F;i++){ const m=mascara[(y*F+j)*AN+x*F+i]; if(m>40&&(m<130||m>200)) s++; } a[y*w+x]=s/(F*F); }
  const caja=(src,r)=>{ const t=new Float32Array(w*h),o=new Float32Array(w*h),n=2*r+1,k=(v,m)=>v<0?0:v>=m?m-1:v;
    for(let y=0;y<h;y++){ let s=0; for(let i=-r;i<=r;i++) s+=src[y*w+k(i,w)]; for(let x=0;x<w;x++){ t[y*w+x]=s/n; s+=src[y*w+k(x+r+1,w)]-src[y*w+k(x-r,w)]; } }
    for(let x=0;x<w;x++){ let s=0; for(let i=-r;i<=r;i++) s+=t[k(i,h)*w+x]; for(let y=0;y<h;y++){ o[y*w+x]=s/n; s+=t[k(y+r+1,h)*w+x]-t[k(y-r,h)*w+x]; } } return o; };
  const fino=caja(a,1), ancho=caja(caja(a,9),7), d=new Uint8Array(w*h*2);
  for(let i=0;i<w*h;i++){ d[i*2]=255*Math.min(1,Math.max(0,ancho[i])); d[i*2+1]=255*Math.min(1,Math.max(0,fino[i])); }
  const t=new THREE.DataTexture(d,w,h,THREE.RGFormat); t.minFilter=t.magFilter=THREE.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; return t;
}

/* ---------- Agua con olas de Gerstner ---------- */
const OLAS=[[1,.25,92,.05],[.8,-.6,57,.055],[.95,.55,34,.06],[-.3,1,20,.065],[.7,.9,11.5,.07],[.5,-1,6.3,.075]].map(([x,z,l,s])=>{ const n=Math.hypot(x,z); return new THREE.Vector4(x/n,z/n,2*Math.PI/l,s); });
const GLSL_OLAS=`
uniform vec4 uOlas[6]; uniform float uT; uniform sampler2D uCosta; uniform vec4 uMarco;
vec2 costaEn(vec2 p){ vec2 q=(p-uMarco.xy)/(uMarco.zw-uMarco.xy); if(q.x>1.) return vec2(0.); return texture2D(uCosta,clamp(q,0.,1.)).rg; }
float oleaje(vec2 p, vec2 c){ return mix(.3,1.,smoothstep(5500.,9500.,p.x))*(1.-.75*smoothstep(.0,.5,c.x)); }`;
function crearAgua(u){
  const NR=170, NA=192, v=[0,0,0], idx=[];
  for(let i=1;i<=NR;i++){ const r=9*(Math.pow(1.0515,i)-1)/.0515*.32*(i>NR-3?6:1); for(let j=0;j<NA;j++){ const a=j/NA*6.2831853; v.push(Math.cos(a)*r,0,Math.sin(a)*r); } }
  for(let j=0;j<NA;j++) idx.push(0,1+(j+1)%NA,1+j);
  for(let i=0;i<NR-1;i++) for(let j=0;j<NA;j++){ const a=1+i*NA+j,b=1+i*NA+(j+1)%NA,c=a+NA,d=b+NA; idx.push(a,b,c,b,d,c); }
  const pos=new THREE.Float32BufferAttribute(v,3), m=new THREE.ShaderMaterial({uniforms:u, vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    ${GLSL_OLAS}
    varying vec3 vP; varying vec2 vQ;
    void main(){
      vec3 p=(modelMatrix*vec4(position,1.)).xyz; vQ=p.xz; float dist=length(p.xz-cameraPosition.xz);
      float am=oleaje(p.xz,costaEn(p.xz)); vec3 o=vec3(0.);
      for(int i=0;i<6;i++){ vec4 w=uOlas[i]; float lam=6.2831853/w.z, f=am*(1.-smoothstep(lam*9.,lam*22.,dist)), a=w.w/w.z*f, ph=w.z*dot(w.xy,vQ)-sqrt(9.81*w.z)*uT;
        o.xz-=w.xy*a*.9*sin(ph); o.y+=a*cos(ph); }
      p+=o; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      #include <logdepthbuf_vertex>
    }`, fragmentShader:`
    #include <common>
    #include <logdepthbuf_pars_fragment>
    ${GLSL_CIELO}
    ${GLSL_OLAS}
    uniform sampler2D uDet; varying vec3 vP; varying vec2 vQ;
    void main(){
      #include <logdepthbuf_fragment>
      vec3 V=cameraPosition-vP; float dist=length(V); V/=dist;
      float huella=dist/900./max(V.y,.08);
      vec2 c=costaEn(vQ); if(c.x>.985&&c.y>.995){ gl_FragColor=vec4(0.,0.,0.,1.); return; } // debajo de la tierra firme
      float am=oleaje(vQ,c); vec2 g=vec2(0.); float jac=0., perd=0.;
      for(int i=0;i<6;i++){ vec4 w=uOlas[i]; float f=am*(1.-smoothstep(.15,.6,huella*w.z/6.28*2.)), ph=w.z*dot(w.xy,vQ)-sqrt(9.81*w.z)*uT;
        g+=w.xy*w.w*f*sin(ph); jac+=w.w*f*cos(ph); perd+=w.w*(1.-f/max(am,.01))*am; }
      vec4 d1=texture2D(uDet,vQ/37.+uT*vec2(.012,.02)), d2=texture2D(uDet,vQ.yx/11.-uT*vec2(.03,.017)), d3=texture2D(uDet,vQ/420.+uT*.0015);
      g+=((d1.rg-.5)*.32+(d2.rg-.5)*.22+(d3.rg-.5)*.16)*(.45+.55*am);
      vec3 N=normalize(vec3(g.x,1.,g.y));
      float rug=clamp(.07+perd*.35+smoothstep(200.,9000.,dist)*.16,.07,.4);
      float nv=max(dot(N,V),.02), F=.02+.98*pow(1.-nv,5.)*(1.-rug*.9);
      vec3 R=reflect(-V,N); R.y=abs(R.y)+.02; R=normalize(R);
      // cuerpo de agua: turquesa en lo playo, azul profundo mar afuera
      float mar=smoothstep(6500.,12500.,vQ.x), playo=smoothstep(.02,.4,c.x);
      float banco=d3.b*.6+texture2D(uDet,vQ/2600.).b*.8;
      vec3 bahia=mix(vec3(.012,.115,.125),vec3(.03,.21,.185),smoothstep(.45,.95,banco));
      vec3 cuerpo=mix(bahia,vec3(.004,.032,.085),mar); cuerpo=mix(cuerpo,vec3(.07,.34,.31),playo*.75);
      vec3 amb=ambiente(); float ns=max(dot(N,uSolDir),0.);
      vec3 luz=uSolCol*ns*.3183+amb;
      vec3 col=cuerpo*luz+cuerpo*uSolCol*.12*pow(max(dot(V,-uSolDir),0.),3.)*max(jac,0.)*4.;
      col=mix(col,cieloEn(R),F);
      vec3 H=normalize(V+uSolDir); float nh=max(dot(N,H),0.), a2=rug*rug*rug*rug, q=nh*nh*(a2-1.)+1.;
      float D=a2/(3.14159*q*q), vis=.25/max(mix(nv,1.,rug)*mix(ns,1.,rug),.05), Fh=.02+.98*pow(1.-max(dot(H,V),0.),5.);
      col+=uSolCol*min(D*vis*Fh*ns,60.);
      float esp=smoothstep(.13,.27,jac+(d2.b-.5)*.22)*smoothstep(.5,.95,am)*.7;
      float orilla=smoothstep(.06,.42,c.y+(d1.b-.5)*.3+.05*sin(uT*.7+vQ.y*.02))*(1.-smoothstep(900.,5000.,dist)*.5)*smoothstep(4500.,7500.,vQ.x);
      esp=clamp(max(esp,orilla*.75)*(.35+d2.b*1.1),0.,1.);
      col=mix(col,vec3(.8)*luz,esp);
      gl_FragColor=vec4(col,1.);
    }`});
  // en 12 gajos: sólo se dibujan los que quedan delante de la cámara
  const agua=new THREE.Object3D(), GA=12, por=NA/GA; for(let k=0;k<GA;k++){
    const g=new THREE.BufferGeometry(), t=[]; g.setAttribute('position',pos);
    for(let i=0;i<idx.length;i+=3){ const q=i/3, j=q<NA?q:((q-NA)>>1)%NA; if((j/por|0)===k) t.push(idx[i],idx[i+1],idx[i+2]); }
    g.setIndex(t); const a=new THREE.Mesh(g,m); a.frustumCulled=false; a.renderOrder=5; a.userData.a=(k+.5)/GA*Math.PI*2; agua.add(a); }
  return agua;
}

/* ---------- Nubes volumétricas ---------- */
const GLSL_NUBES=`
precision highp sampler3D;
uniform sampler3D uRuido; uniform float uT, uCob;
const float NB=1050., NT=2350.;
float forma(vec3 p){
  float h=(p.y-NB)/(NT-NB); if(h<0.||h>1.) return 0.;
  vec3 q=p+vec3(uT*9.,0.,uT*4.);
  float cob=texture(uRuido,vec3(q.xz/31000.,.37)).r*.75+texture(uRuido,vec3(q.zx/11000.,.81)).r*.45;
  cob=smoothstep(.42,1.02,cob*uCob);
  float perfil=smoothstep(0.,.1,h)*smoothstep(1.,.25,h); if(perfil<=1.-cob) return 0.; // acá no puede haber nube
  float b=texture(uRuido,q/vec3(5600.,3900.,5600.)).r;
  return clamp((b*perfil-(1.-cob))/max(cob,.05),0.,1.);
}
float densidad(vec3 p){ float d=forma(p); if(d<=0.) return 0.; vec3 q=p+vec3(uT*14.,-uT*3.,0.);
  float e=texture(uRuido,q/1150.).g*.65+texture(uRuido,q/390.).g*.35; return clamp(d-(1.-e)*.42*(1.-d*.6),0.,1.); }`;
const GLSL_PROF=`
uniform sampler2D tProf; uniform float uLog; uniform vec2 uZ; uniform vec3 uCam, uFw; uniform mat4 uInvPV;
float zDe(vec2 uv){ float p=texture2D(tProf,uv).r; return uZ.y>0.?uZ.y/(p+uZ.x):exp2(p*uLog)-1.; }
vec3 rayo(vec2 uv){ return normalize((uInvPV*vec4(uv*2.-1.,1.,1.)).xyz); }`;
const fragNubes=(pasos,luz)=>`
varying vec2 vUv; uniform vec2 uRes;
${GLSL_CIELO}${GLSL_NUBES}${GLSL_PROF}
float hg(float m,float g){ return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5); }
float bayer(vec2 p){ vec2 a=mod(floor(p),4.); vec2 b=mod(a,2.), c=floor(a*.5); float u=b.x==b.y?(b.x*1.):(b.x>b.y?2.:3.), v=c.x==c.y?(c.x*1.):(c.x>c.y?2.:3.); return (u*4.+v+.5)/16.; }
void main(){
  vec3 d=rayo(vUv); float z=zDe(vUv), esc=z>${LEJOS*.95}.?1e9:z/max(dot(d,uFw),.05);
  float y=uCam.y, t0,t1;
  float a=(NB-y)/d.y, b=(NT-y)/d.y;
  if(abs(d.y)<1e-4){ t0=0.; t1=(y>NB&&y<NT)?30000.:-1.; } else { t0=max(min(a,b),0.); t1=max(a,b); }
  t1=min(min(t1,34000.),esc);
  if(t1<=t0){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
  t1=min(t1,t0+15000.);
  float mu=dot(d,uSolDir), fase=mix(hg(mu,.72),hg(mu,-.25),.45)+.05*pow(max(mu,0.),12.);
  vec3 amb=ambiente(), L=vec3(0.); float T=1., dt=(t1-t0)/${pasos}., t=t0+dt*bayer(gl_FragCoord.xy), tm=0., pw=0.;
  for(int i=0;i<${pasos};i++){
    vec3 p=uCam+d*t; float de=densidad(p);
    if(de>.004){
      float od=0., s=70.; vec3 q=p;
      for(int j=0;j<${luz};j++){ q+=uSolDir*s; od+=forma(q)*s; s*=1.7; }
      od*=.0125; float h=(p.y-NB)/(NT-NB);
      float bz=max(exp(-od),.42*exp(-od*.22))*mix(1.,1.-exp(-de*9.),.35);
      vec3 S=uSolCol*fase*bz*4.6+amb*(.6+.7*h);
      float ex=exp(-de*.021*dt); L+=T*(1.-ex)*S; tm+=T*(1.-ex)*t; pw+=T*(1.-ex); T*=ex; if(T<.02) break;
    }
    t+=dt;
  }
  float al=1.-T; tm=pw>0.?tm/pw:t0;
  float niebla=exp(-tm*tm/3.4e8); vec3 base=cieloEn(normalize(vec3(d.x,max(d.y,.015),d.z)));
  L=mix(base*al,L,niebla); float borde=1.-smoothstep(24000.,33000.,tm);
  gl_FragColor=vec4(L*borde,1.-al*borde);
}`;

const VERT='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

const FRAG_AMB=`varying vec2 vUv; ${GLSL_CIELO} vec3 ambienteCalc(){ return (cieloEn(vec3(0.,1.,0.))+cieloEn(normalize(vec3(1.,.6,0.)))+cieloEn(normalize(vec3(-1.,.6,0.)))+cieloEn(normalize(vec3(0.,.5,1.))))*.25; } void main(){ gl_FragColor=vec4(ambienteCalc(),1.); }`;
/* Renderizador con profundidad invertida: precisión de sobra y la placa descarta sola lo que queda tapado.
   Si el equipo no la soporta, se usa profundidad logarítmica (más lenta, se ve igual). */
export function crearRenderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
  const ext=gl&&!/prof=log/.test(location.search)?gl.getExtension('EXT_clip_control'):null;
  const r=new THREE.WebGLRenderer({canvas,context:gl||undefined,antialias:false,logarithmicDepthBuffer:!ext,powerPreference:'high-performance'});
  if(ext){
    const inv={[gl.LESS]:gl.GREATER,[gl.LEQUAL]:gl.GEQUAL,[gl.GREATER]:gl.LESS,[gl.GEQUAL]:gl.LEQUAL}, fun=gl.depthFunc.bind(gl), lim=gl.clearDepth.bind(gl); let on=false, f=gl.LEQUAL, l=1;
    gl.depthFunc=v=>{ f=v; fun(on?inv[v]??v:v); }; gl.clearDepth=v=>{ l=v; lim(on?1-v:v); };
    const pon=v=>{ if(on===v) return; on=v; ext.clipControlEXT(ext.LOWER_LEFT_EXT,v?ext.ZERO_TO_ONE_EXT:ext.NEGATIVE_ONE_TO_ONE_EXT); gl.depthFunc(f); gl.clearDepth(l); };
    const sm=r.shadowMap, base=sm.render; sm.render=function(...a){ const v=on; pon(false); base.apply(sm,a); pon(v); }; // las sombras van con profundidad común
    r.invertida=pon;
  }
  return r;
}

export function crearGraficos(renderer, escena, camara, datos){
  let q=CALIDADES.media, escala=1, ancho=1, alto=1, conBlur=true;
  camara.near=1; camara.far=LEJOS;
  const U={ uCielo:{value:null}, uAz:{value:0}, uSolDir:{value:new THREE.Vector3(0,1,0)}, uSolCol:{value:new THREE.Color()},
    uT:{value:0}, uCob:{value:1}, uRuido:{value:ruido3D()}, uDet:{value:texturaDetalle()},
    uCosta:{value:texturaCosta(datos.mascara,datos.AN,datos.AL)}, uMarco:{value:new THREE.Vector4(...datos.marco)}, uOlas:{value:OLAS},
    tProf:{value:null}, uLog:{value:Math.log2(LEJOS+1)}, uZ:{value:new THREE.Vector2()}, uAmbT:{value:null}, uSombraN:{value:null}, uSombraC:{value:new THREE.Vector3()}, uCam:{value:new THREE.Vector3()}, uFw:{value:new THREE.Vector3()}, uInvPV:{value:new THREE.Matrix4()},
    uExp:{value:1}, uUrb:{value:datos.densidad}, uLejos:{value:3000}, uNoche:{value:0}, uCiudadLuz:{value:0} };

  // pantalla completa
  const cuadro=new THREE.Mesh(new THREE.PlaneGeometry(2,2)); cuadro.frustumCulled=false;
  const escPost=new THREE.Scene(); escPost.add(cuadro); const camPost=new THREE.Camera();
  const pase=(frag,u={},extra={})=>new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:frag,uniforms:{...U,...u},depthTest:false,depthWrite:false,...extra});
  const dibujar=(m,rt)=>{ cuadro.material=m; renderer.setRenderTarget(rt); renderer.render(escPost,camPost); };
  const destino=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});

  // cielo precalculado + iluminación ambiente
  const rtCielo=destino(256,192,{wrapS:THREE.RepeatWrapping}); U.uCielo.value=rtCielo.texture;
  const mCielo=pase(FRAG_CIELO,{uElev:{value:.5},uE:{value:E_SOL},uTinte:{value:new THREE.Color(1,1,1)},uCiudad:{value:new THREE.Color(0,0,0)},uCrep:{value:new THREE.Color(0,0,0)}});
  const matDomo=disco=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{...U,uDisco:{value:disco}},
    vertexShader:`#include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
      ${disco&&renderer.invertida?'gl_Position.z=0.;':''}
      }`,
    fragmentShader:`#include <common>
      #include <logdepthbuf_pars_fragment>
      ${GLSL_CIELO}
      precision highp sampler3D; uniform sampler3D uRuido; uniform vec3 uCam; uniform float uDisco,uNoche,uT; varying vec3 vD;
      float az(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){
        #include <logdepthbuf_fragment>
        vec3 d=normalize(vD), c=cieloEn(d);
        if(uDisco>0.&&d.y>.03){ // cirros: velos finos y altos, estirados por el viento
          vec2 q=uCam.xz+d.xz/d.y*8200.+uT*22.; q=mat2(.86,.5,-.5,.86)*q; q.x*=.3; float b=texture(uRuido,vec3(q/26000.,.13)).r;
          vec2 r=q+b*2600.; float n=texture(uRuido,vec3(r/9000.,.6)).g*.55+texture(uRuido,vec3(r/3100.,.27)).g*.45;
          float ci=smoothstep(.42,.86,b*.75+n*.42)*(.35+.65*n)*smoothstep(.03,.24,d.y)*.62, m2=max(dot(d,uSolDir),0.);
          c=mix(c,uSolCol*(.05+.1*pow(m2,6.))+ambiente()*1.15,ci);
        }
        if(uDisco>0.){
          float m=dot(d,uSolDir); c+=uSolCol*smoothstep(.99985,.99993,m)*mix(60.,14.,uNoche);
          if(uNoche>0.&&d.y>0.){ vec3 g=d*190., i=floor(g); float h=az(i); vec3 f=fract(g)-.5; c+=vec3(.8,.9,1.)*step(.9955,h)*smoothstep(.32,.0,length(f))*.035*(h-.9955)*220.*smoothstep(0.,.25,d.y); }
        }
        gl_FragColor=vec4(c,1.);
      }`});
  const rev=renderer.invertida, domo=new THREE.Mesh(new THREE.SphereGeometry(30000,48,32),matDomo(1)); domo.frustumCulled=false; domo.renderOrder=rev?10:-10; escena.add(domo); // con profundidad invertida el cielo va al final y sólo donde se ve
  const escAmb=new THREE.Scene(); escAmb.add(new THREE.Mesh(new THREE.SphereGeometry(50,48,32),matDomo(0)));
  const pmrem=new THREE.PMREMGenerator(renderer); let amb=null;

  const sol=new THREE.DirectionalLight(0xffffff,1); escena.add(sol,sol.target); sol.shadow.bias=-.0006; sol.shadow.normalBias=.6;
  const agua=crearAgua(U); escena.add(agua);
  // sombra de las nubes: un mapa visto desde arriba en vez de calcularla en cada píxel
  const rtAmb=destino(1,1), mAmb=pase(FRAG_AMB), rtSombra=new THREE.WebGLRenderTarget(512,512,{depthBuffer:false}), RS=30000; let nS=0; U.uAmbT.value=rtAmb.texture; U.uSombraN.value=rtSombra.texture;
  const mSombra=pase(`varying vec2 vUv; uniform vec3 uSolDir,uSombraC; ${GLSL_NUBES}
    void main(){ vec2 q=uSombraC.xy+(vUv*2.-1.)*uSombraC.z; vec3 s=vec3(q.x,0.,q.y)+uSolDir*((NB+420.)/max(uSolDir.y,.12)); gl_FragColor=vec4(smoothstep(0.,.9,forma(s)+forma(s+uSolDir*200.))); }`);
  const escPart=new THREE.Scene(); // las partículas se dibujan después de las nubes

  let mNubes; const mDesen=pase(`varying vec2 vUv; uniform sampler2D tN; uniform vec2 uTx; void main(){ vec4 s=vec4(0.); for(int i=0;i<4;i++)for(int j=0;j<4;j++) s+=texture2D(tN,vUv+(vec2(float(i),float(j))-1.5)*uTx); gl_FragColor=s/16.; }`,{tN:{value:null},uTx:{value:new THREE.Vector2()}});
  const mComp=pase(`varying vec2 vUv; uniform sampler2D tE,tN,uSombraN; uniform vec3 uSombraC; uniform float uNoche;
    ${GLSL_CIELO}${GLSL_NUBES}${GLSL_PROF}
    void main(){
      vec3 c=texture2D(tE,vUv).rgb, d=rayo(vUv); float z=zDe(vUv); bool cielo=z>${LEJOS*.95}.; float dist=cielo?1e9:z/max(dot(d,uFw),.05);
      if(!cielo){
        vec3 p=uCam+d*dist;
        if(p.y<NB&&uNoche<1.){ vec2 q=p.xz-uSolDir.xz*(p.y/max(uSolDir.y,.12)); c*=mix(1.,.42,texture2D(uSombraN,(q-uSombraC.xy)/uSombraC.z*.5+.5).r*(1.-uNoche)); }
        vec3 T=exp(-dist*vec3(2.1e-5,2.7e-5,4.1e-5)*exp(-max(uCam.y+p.y,0.)*.5/2600.)*1.25);
        c=c*T+cieloEn(normalize(vec3(d.x,max(d.y,.02),d.z)))*(1.-T);
      }
      float ent=uCam.y<NB?(d.y>0.?(NB-uCam.y)/d.y:1e9):uCam.y>NT?(d.y<0.?(NT-uCam.y)/d.y:1e9):0.;
      if(dist>ent){ vec4 n=texture2D(tN,vUv); c=c*n.a+n.rgb; }
      gl_FragColor=vec4(min(c,vec3(2000.)),1.);
    }`,{tE:{value:null},tN:{value:null}});
  let mBlur; const uBlur={tC:{value:null},uPrev:{value:new THREE.Matrix4()},uDelta:{value:new THREE.Vector3()},uAvion:{value:new THREE.Vector3()},uObt:{value:.5},uRad:{value:8}};
  const fragBlur=n=>`varying vec2 vUv; uniform sampler2D tC; uniform mat4 uPrev; uniform vec3 uDelta,uAvion; uniform float uObt,uRad;
    ${GLSL_PROF}
    float avion(vec2 uv){ float z=zDe(uv); vec3 d=rayo(uv); return 1.-smoothstep(uRad,uRad*1.35,length(d*(z/max(dot(d,uFw),.05))-uAvion)); }
    void main(){
      vec3 c=texture2D(tC,vUv).rgb; float m=avion(vUv); vec3 d=rayo(vUv); float z=min(zDe(vUv),50000.);
      vec4 a=uPrev*vec4(d*(z/max(dot(d,uFw),.05))+uDelta,1.); vec2 v=a.w>.1?(vUv-(a.xy/a.w*.5+.5))*uObt*(1.-m):vec2(0.);
      float l=length(v); v*=min(1.,.045/max(l,1e-5));
      if(l>.0006){
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), s=1.;
        for(int i=0;i<${n};i++){ vec2 u=vUv+v*((float(i)+j)/${n}.-.5); float w=1.-avion(u); c+=min(texture2D(tC,u).rgb,vec3(300.))*w; s+=w; } c/=s;
      }
      gl_FragColor=vec4(c,1.);
    }`;
  const mBrillo=pase(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTx; uniform float uExp; void main(){ vec3 s=vec3(0.); float w=0.;
    for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); vec3 c=texture2D(tC,vUv+o*uTx).rgb*uExp; float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.1,2.6,l); c=min(c,vec3(40.)); float k=1./(1.+l*.25); s+=c*k; w+=k; } gl_FragColor=vec4(s/w,1.); }`,{tC:{value:null},uTx:{value:new THREE.Vector2()}});
  const mBaja=pase(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTx; void main(){ vec3 s=texture2D(tC,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.); s+=texture2D(tC,vUv+o*uTx).rgb; } gl_FragColor=vec4(s/8.,1.); }`,{tC:{value:null},uTx:{value:new THREE.Vector2()}});
  const mSube=pase(`varying vec2 vUv; uniform sampler2D tC; uniform vec2 uTx; void main(){ vec3 s=texture2D(tC,vUv).rgb*4.;
    s+=2.*(texture2D(tC,vUv+vec2(uTx.x,0.)).rgb+texture2D(tC,vUv-vec2(uTx.x,0.)).rgb+texture2D(tC,vUv+vec2(0.,uTx.y)).rgb+texture2D(tC,vUv-vec2(0.,uTx.y)).rgb);
    s+=texture2D(tC,vUv+uTx).rgb+texture2D(tC,vUv-uTx).rgb+texture2D(tC,vUv+vec2(uTx.x,-uTx.y)).rgb+texture2D(tC,vUv+vec2(-uTx.x,uTx.y)).rgb; gl_FragColor=vec4(s/16.,1.); }`,
    {tC:{value:null},uTx:{value:new THREE.Vector2()}},{blending:THREE.AdditiveBlending,transparent:true});
  const mFinal=pase(`varying vec2 vUv; uniform sampler2D tC,tB; uniform float uExp,uBloom;
    vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537, b=v*(.983729*v+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
    void main(){ vec3 c=texture2D(tC,vUv).rgb*uExp+texture2D(tB,vUv).rgb*uBloom; vec2 q=vUv-.5; c*=1.-dot(q,q)*.45; c=aces(c*1.35);
      float l=dot(c,vec3(.2126,.7152,.0722)); c=clamp(mix(vec3(l),c,1.1),0.,1.);
      c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
      gl_FragColor=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1.); }`,{tC:{value:null},tB:{value:null},uBloom:{value:.1}});

  let rtE,rtN,rtN2,rtC,rtM,mips=[];
  function crearDestinos(){
    [rtE,rtN,rtN2,rtC,rtM,...mips].forEach(r=>{ r?.depthTexture?.dispose(); r?.dispose(); });
    const pr=Math.min(devicePixelRatio||1,q.pr)*escala, w=Math.max(2,ancho*pr|0), h=Math.max(2,alto*pr|0);
    const dt=new THREE.DepthTexture(w,h,THREE.FloatType); dt.minFilter=dt.magFilter=THREE.NearestFilter;
    rtE=destino(w,h,{depthBuffer:true,depthTexture:dt,samples:q.msaa}); U.tProf.value=dt;
    rtN=destino(w*q.nubes,h*q.nubes); rtN2=destino(w*q.nubes,h*q.nubes); rtC=destino(w,h); rtM=destino(w,h);
    mips=[]; for(let i=1;i<=6;i++) mips.push(destino(w>>i,h>>i));
    mDesen.uniforms.uTx.value.set(1/rtN.width,1/rtN.height);
  }
  function tamano(){ ancho=innerWidth; alto=innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.pr)); renderer.setSize(ancho,alto); camara.aspect=ancho/alto; camara.updateProjectionMatrix(); crearDestinos(); }
  function calidad(nombre){
    q=CALIDADES[nombre]; escala=1; mNubes?.dispose(); mBlur?.dispose();
    mNubes=pase(fragNubes(q.pasos,q.luz)); mBlur=pase(fragBlur(Math.max(q.blur,1)),uBlur);
    const antes=sol.castShadow; sol.castShadow=q.sombra>0; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    if(q.sombra){ sol.shadow.mapSize.set(q.sombra,q.sombra); sol.shadow.map?.dispose(); sol.shadow.map=null; }
    if(antes!==sol.castShadow) escena.traverse(o=>{ if(o.material) [].concat(o.material).forEach(m=>m.needsUpdate=true); });
    U.uLejos.value=q.casas; tamano(); return q;
  }
  function hora(h){
    const el=h.elev*Math.PI/180, az=h.azim*Math.PI/180; // azimut: 0 = norte, 90 = este
    U.uSolDir.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));
    U.uAz.value=Math.atan2(U.uSolDir.value.z,U.uSolDir.value.x);
    const T=transmitancia(U.uSolDir.value), t=new THREE.Color(...(h.tinte||[1,1,1])), E=E_SOL*(h.fuerza??1);
    U.uSolCol.value.setRGB(T[0]*t.r*E,T[1]*t.g*E,T[2]*t.b*E,THREE.LinearSRGBColorSpace);
    U.uExp.value=h.expo; U.uNoche.value=h.noche||0; U.uCob.value=h.nubes; U.uCiudadLuz.value=(h.noche||0)+(h.luces||0);
    mCielo.uniforms.uElev.value=el; mCielo.uniforms.uE.value=E; mCielo.uniforms.uTinte.value=t; mCielo.uniforms.uCiudad.value.setRGB(...(h.ciudad||[0,0,0]),THREE.LinearSRGBColorSpace); mCielo.uniforms.uCrep.value.setRGB(...(h.crepusculo||[0,0,0]),THREE.LinearSRGBColorSpace);
    dibujar(mCielo,rtCielo); dibujar(mAmb,rtAmb); nS=0; renderer.setRenderTarget(null);
    amb?.dispose(); amb=pmrem.fromScene(escAmb,0,.1,100); escena.environment=amb.texture;
    sol.color.copy(U.uSolCol.value); sol.intensity=1;
  }
  const pv=new THREE.Matrix4(), rot=new THREE.Matrix4(), camPrev=new THREE.Vector3(), prevPV=new THREE.Matrix4(); let listo=false;
  let nF=0,tF=0,fps=0,lento=0,rapido=0,antes=0,pausa=0;
  let nSol=0, alSombrear=null; { const sm=renderer.shadowMap, base=sm.render; sm.render=function(...a){ const fin=sol.castShadow&&(sol.shadow.autoUpdate||sol.shadow.needsUpdate)?alSombrear?.(sol.shadow.camera.right):null; base.apply(sm,a); fin?.(); }; }
  const foco=new THREE.Vector3(), normal=new THREE.Matrix4();
  function render(dt,dtReal,avionPos){
    U.uT.value+=dt; camara.updateMatrixWorld(); camara.getWorldPosition(U.uCam.value); camara.getWorldDirection(U.uFw.value);
    const p=U.uCam.value; domo.position.copy(p); agua.position.set(Math.round(p.x/4)*4,0,Math.round(p.z/4)*4);
    { const w=U.uFw.value, h=Math.atan2(w.z,w.x), t=Math.tan(camara.fov*Math.PI/360), med=Math.atan(t*Math.hypot(1,camara.aspect))+Math.PI/12, todo=Math.abs(w.y)>.55||p.y<20;
      for(const a of agua.children){ const d=Math.abs(Math.atan2(Math.sin(a.userData.a-h),Math.cos(a.userData.a-h))); a.visible=todo?Math.abs(w.y)>.55||d<med+.5:d<med/Math.max(.6,Math.sqrt(1-w.y*w.y)); } }
    rot.extractRotation(camara.matrixWorld).invert(); pv.multiplyMatrices(camara.projectionMatrix,rot); U.uInvPV.value.copy(pv).invert();
    if(sol.castShadow){ // la sombra sigue al avión; más alto = más zona
      const R=[180,420,900,1700][avionPos.y<60?0:avionPos.y<220?1:avionPos.y<600?2:3], c=sol.shadow.camera, tx=2*R/q.sombra*8;
      foco.copy(avionPos).addScaledVector(U.uFw.value,R*.55); foco.y=0; foco.set(Math.round(foco.x/tx)*tx,0,Math.round(foco.z/tx)*tx);
      sol.target.position.copy(foco); sol.position.copy(foco).addScaledVector(U.uSolDir.value,5000);
      { // volando alto las sombras del suelo no cambian: se rehacen una de cada tres imágenes
        const s=sol.shadow; s.autoUpdate=R<900; if(R>=900&&(nSol--<=0||c.right!==R||!s.map)){ nSol=2; s.needsUpdate=true; } }
      if(c.right!==R){ c.left=c.bottom=-R; c.right=c.top=R; c.near=100; c.far=9000; c.updateProjectionMatrix(); sol.shadow.normalBias=R/300; }
    }else sol.position.copy(p).addScaledVector(U.uSolDir.value,5000), sol.target.position.copy(p);
    if(U.uNoche.value<1&&(nS--<=0||Math.hypot(p.x-U.uSombraC.value.x,p.z-U.uSombraC.value.y)>3000)){ nS=8; const t=RS/256; U.uSombraC.value.set(Math.round(p.x/t)*t,Math.round(p.z/t)*t,RS); dibujar(mSombra,rtSombra); }
    const P=camara.projectionMatrix, n=camara.near, f=camara.far, A=n/(f-n);
    if(rev){ U.uZ.value.set(A,A*f); normal.copy(P); P.elements[10]=A; P.elements[14]=A*f; rev(true); }
    renderer.setRenderTarget(rtE); renderer.render(escena,camara);
    if(rev){ rev(false); P.copy(normal); }
    dibujar(mNubes,rtN); mDesen.uniforms.tN.value=rtN.texture; dibujar(mDesen,rtN2);
    mComp.uniforms.tE.value=rtE.texture; mComp.uniforms.tN.value=rtN2.texture; dibujar(mComp,rtC);
    renderer.autoClear=false; renderer.setRenderTarget(rtC); renderer.render(escPart,camara); renderer.autoClear=true;
    let act=rtC;
    if(!listo||camPrev.distanceTo(p)>60) { prevPV.copy(pv); camPrev.copy(p); listo=true; }
    if(conBlur&&q.blur&&dt>0){
      uBlur.tC.value=rtC.texture; uBlur.uPrev.value.copy(prevPV); uBlur.uDelta.value.subVectors(p,camPrev); uBlur.uAvion.value.subVectors(avionPos,p); uBlur.uObt.value=Math.min(1,.011/Math.max(dt,.004));
      dibujar(mBlur,rtM); act=rtM;
    }
    prevPV.copy(pv); camPrev.copy(p);
    mBrillo.uniforms.tC.value=act.texture; mBrillo.uniforms.uTx.value.set(.5/act.width,.5/act.height); dibujar(mBrillo,mips[0]);
    for(let i=1;i<mips.length;i++){ mBaja.uniforms.tC.value=mips[i-1].texture; mBaja.uniforms.uTx.value.set(1/mips[i-1].width,1/mips[i-1].height); dibujar(mBaja,mips[i]); }
    renderer.autoClear=false;
    for(let i=mips.length-1;i>0;i--){ mSube.uniforms.tC.value=mips[i].texture; mSube.uniforms.uTx.value.set(1/mips[i].width,1/mips[i].height); dibujar(mSube,mips[i-1]); }
    renderer.autoClear=true;
    mFinal.uniforms.tC.value=act.texture; mFinal.uniforms.tB.value=mips[0].texture; dibujar(mFinal,null);
    // resolución dinámica: si el equipo no llega, baja; si sobra, sube
    if(dtReal<.5){ nF++; tF+=dtReal; }
    if(tF>=1){ fps=nF/tF; nF=tF=0; if(pausa>0) pausa--; else if(fps<META){ rapido=0; if(++lento>=2){ lento=0;
        if(antes&&fps<antes*1.05){ escala=Math.min(1,escala/.85); antes=0; pausa=25; crearDestinos(); } // achicar no ayudó: el límite es otro, vuelve la nitidez
        else if(escala>.5){ antes=fps; escala=Math.max(.5,escala*.85); crearDestinos(); } } } else { lento=antes=0; if(fps>META+9&&escala<1){ if(++rapido>=12){ escala=Math.min(1,escala*1.1); rapido=0; crearDestinos(); } } } }
  }
  return {U, sombra:f=>alSombrear=f, sol, escPart, calidad, hora, render, tamano, blur:v=>conBlur=v, radio:v=>uBlur.uRad.value=v, get fps(){return Math.round(fps);}, get escala(){return escala;}};
}
