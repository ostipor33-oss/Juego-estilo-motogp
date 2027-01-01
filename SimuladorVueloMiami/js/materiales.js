// Materiales PBR generados por código, sin imágenes: color, relieve, rugosidad y oclusión, guardados en capas
import * as THREE from 'three';
export const CAPA={revoque:0,teja:1,tejuela:2,concreto:3,asfalto:4,pasto:5,grava:6,chapa:7,arena:8,madera:9};
export const METROS=[2.6,2.4,3,4,3.2,3,3.5,2.4,5,2]; // cuánto mide cada baldosa en el mundo

export function texturasPBR(N){
  let sem=1234567; const rnd=()=>{ sem=(sem*1664525+1013904223)>>>0; return sem/4294967296; };
  const L=METROS.length, A=new Uint8Array(N*N*4*L), B=new Uint8Array(N*N*4*L), s3=t=>t*t*(3-2*t), M=N-1;
  const ruido=(f,g=f)=>{ const p=new Float32Array(f*g).map(rnd), o=new Float32Array(N*N); // ruido de valor repetible
    for(let y=0;y<N;y++){ const v=y*g/N,j=v|0,fv=s3(v-j),j0=j*f,j1=(j+1)%g*f; for(let x=0;x<N;x++){ const u=x*f/N,i=u|0,k=(i+1)%f,fu=s3(u-i); o[y*N+x]=(p[j0+i]*(1-fu)+p[j0+k]*fu)*(1-fv)+(p[j1+i]*(1-fu)+p[j1+k]*fu)*fv; } } return o; };
  const n4=ruido(4),n8=ruido(8),n16=ruido(16),n32=ruido(32),n64=ruido(64),n128=ruido(N/4),gr=new Float32Array(N*N).map(rnd), veta=ruido(64,4), chorreo=ruido(48,3);
  const piedras=(c)=>{ // celdas de Voronoi: x = distancia al borde, y = azar de la piedra
    const px=new Float32Array(c*c).map(rnd),py=new Float32Array(c*c).map(rnd),pr=new Float32Array(c*c).map(rnd),o=new Float32Array(N*N),r=new Float32Array(N*N);
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){ const u=x*c/N,v=y*c/N,i=u|0,j=v|0; let a=9,b=9,q=0; for(let dj=-1;dj<2;dj++)for(let di=-1;di<2;di++){ const k=(j+dj+c)%c*c+(i+di+c)%c,dx=i+di+px[k]-u,dy=j+dj+py[k]-v,d=dx*dx+dy*dy; if(d<a){b=a;a=d;q=pr[k];}else if(d<b)b=d; } o[y*N+x]=Math.sqrt(b)-Math.sqrt(a); r[y*N+x]=q; } return [o,r]; };
  const [pf,pfr]=piedras(N/8), [pg,pgr]=piedras(32), [gt]=piedras(5);
  const grieta=i=>Math.max(0,1-gt[i]*38)*(n8[i]>.5?1:0);
  // matas de pasto: miles de hojas dibujadas sobre un mapa de alturas
  const hoja=new Float32Array(N*N), hojaC=new Float32Array(N*N);
  for(let k=0;k<N*N/9;k++){ let x=rnd()*N,y=rnd()*N; const a=rnd()*6.283,l=N/512*(9+rnd()*16),cu=(rnd()-.5)*.09,c=rnd(),h0=rnd()*.45; for(let t=0;t<l;t++){ const g=a+cu*t; x+=Math.cos(g); y+=Math.sin(g); const i=(y&M)*N+(x&M),h=h0+.55*t/l; if(h>hoja[i]){ hoja[i]=h; hojaC[i]=c; } } }
  const az=(a,b)=>{ const q=Math.sin(a*127.1+b*311.7)*43758.5453; return q-Math.floor(q); };
  const C=[
    i=>{ const h=n64[i]*.45+n128[i]*.35+gr[i]*.2, m=.74+.12*n8[i]+.1*(h-.5)-.1*chorreo[i]*n4[i]; return [h*.5,m,m,m*.985,.88,1]; },
    (i,u,v)=>{ const co=8,fi=7,cx=u*co,cy=v*fi,fy=cy%1,k=az(cx|0,cy|0),lx=(cx%1)*2-1,ca=Math.sqrt(Math.max(0,1-lx*lx)),h=ca*1.5+(1-fy)*.75+n64[i]*.12,q=(.56+.36*k)*(.82+.24*n32[i])*(.62+.38*Math.min(1,ca*1.8)); return [h*1.7,q*(1+.08*k),q*(.98-.06*k),q*(.95-.1*k),.72+.2*n16[i],Math.min(1,.4+.7*ca)*(fy>.93?.55:1)]; },
    (i,u,v)=>{ const fi=14,cy=v*fi,f=cy|0,cx=u*9+(f%2)*.5+az(f,3)*.2,fx=cx%1,fy=cy%1,k=az((cx|0)%9,f),b=Math.min(fx,1-fx)<.03||fy>.93?1:0,q=(.55+.3*k)*(.7+.5*gr[i]*.6+.2*n16[i])*(b?.5:1); return [(1-fy)*.9+k*.25+gr[i]*.22-b*.5,q,q,q,.95,b?.6:1]; },
    i=>{ const g=grieta(i),poro=gr[i]>.985?1:0,q=.7+.16*n8[i]+.08*n32[i]+.05*gr[i]-.18*Math.max(0,n4[i]-.6)-g*.25; return [n128[i]*.22+gr[i]*.1-poro*.25-g*.6,q,q*.99,q*.965,.78+.16*n16[i],1-.5*g-.3*poro]; },
    i=>{ const h=Math.min(1,pf[i]*3),g=grieta(i),q=(.5+.42*pfr[i])*(.72+.28*h)*(.85+.25*n8[i])*(1-.5*g); return [h*.75-g*.9,q,q,q*1.01,.93-.22*pfr[i]*h,(.72+.28*h)*(1-.5*g)]; },
    i=>{ const h=hoja[i],c=hojaC[i],s=Math.max(0,n8[i]-.55)*1.6,q=.3+.62*h; return [h*2.6,q*(.86+.42*c+s*.5),q*(1.02+.1*c),q*(.7+.25*c),.82+.12*c,.35+.65*h]; },
    i=>{ const h=Math.min(1,pg[i]*2.6),q=(.52+.44*pgr[i])*(.7+.3*h)*(.9+.2*n64[i]); return [h*2.1,q,q*.985,q*.95,.9,.5+.5*h]; },
    (i,u,v)=>{ const p=.5+.5*Math.cos(u*12*6.2832),t=v*2%1<.02?1:0,o=Math.max(0,chorreo[i]*n8[i]-.36)*2.2,q=.76+.1*n16[i]; return [Math.pow(p,.7)*3.2-t*.8,q*(1-.12*o),q*(1-.42*o),q*(1-.65*o),.36+.5*o+.1*n32[i],.7+.3*p-t*.3]; },
    (i,u,v)=>{ const w=.5+.5*Math.sin((v*18+n4[i]*1.6+n8[i]*.7)*6.2832),q=.74+.1*w+.1*gr[i]+.06*n16[i]; return [w*.75+gr[i]*.16,q,q*.99,q*.96,.95,.85+.15*w]; },
    (i,u)=>{ const c=u*10,f=c%1,k=az(c|0,7),b=f<.05||f>.95?1:0,q=(.5+.26*k)*(.72+.42*veta[i])*(b?.4:1); return [veta[i]*.4-b*1.1,q,q*.95,q*.88,.72+.15*veta[i],b?.45:1]; }];
  const h=new Float32Array(N*N), b8=v=>v<0?0:v>255?255:v;
  C.forEach((f,l)=>{ const o=l*N*N*4; for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){ const r=f(i,x/N,y/N),k=o+i*4; h[i]=r[0]; A[k]=b8(r[1]*255); A[k+1]=b8(r[2]*255); A[k+2]=b8(r[3]*255); A[k+3]=b8(r[0]*80); B[k+2]=b8(r[4]*255); B[k+3]=b8(r[5]*255); }
    const e=N/512*150; for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){ const k=o+i*4; B[k]=b8(128+(h[y*N+((x-1)&M)]-h[y*N+((x+1)&M)])*e); B[k+1]=b8(128+(h[((y-1)&M)*N+x]-h[((y+1)&M)*N+x])*e); } });
  return [A,B].map(d=>{ const t=new THREE.DataArrayTexture(d,N,N,L); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=matchMedia('(pointer:coarse)').matches?4:8; t.needsUpdate=true; return t; });
}
export const GLSL_PBR=`uniform sampler2DArray uPA,uPB;
  float metros(float c){ return ${METROS.slice(0,-1).map((m,i)=>`c<${i}.5?${m.toFixed(2)}:`).join('')}${METROS.at(-1).toFixed(2)}; }
`;
