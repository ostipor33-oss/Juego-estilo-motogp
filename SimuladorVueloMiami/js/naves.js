// Aeronaves: modelos procedurales y datos de vuelo
import * as THREE from 'three';
import {lienzo, loft, normalDesde} from './geometria.js';

// masa kg · ala m² · empuje N · cd0 arrastre · vr rotación m/s · vs pérdida m/s · v0 salida en el aire · g máximo · rolido rad/s · tope de inclinación
// grot g de rotura · vg m/s desde donde la palanca puede pasar el límite · vne velocidad máxima · quiebre m desde el centro · flexion m por g · mot empuje que se pierde con el ala
export const NAVES={
  // gmax / gneg: límite estructural de cada avión, en g. Las alas se parten recién a 1,5 veces ese límite (margen de norma).
  // fbw: la computadora de vuelo no deja pasar el límite, por más que tires de la palanca. vg: desde qué velocidad se lo puede pasar a mano
  avioneta:{nombre:'Avioneta',masa:1100,ala:16,empuje:6800,cd0:.052,vref:45,vr:34,vs:28,v0:65,gmax:6,gneg:3,rol:1.6,tope:9,vg:[84,106],vne:128,quiebre:[3,3.6],flexion:.03,mot:0,tren:1.55,cam:[17,4.5],radio:8,punta:[5.5,1.42,.7],ojo:[0,.65,-.3],helice:true},
  f18:{nombre:'F-18',jet:'caza',masa:16700,ala:38,empuje:156e3,cd0:.0244,vref:80,vr:72,vs:62,v0:170,gmax:7.5,gneg:3,fbw:true,rol:3,tope:9,vne:610,quiebre:[1.9,3.1],flexion:.018,mot:0,tren:2.1,cam:[30,6.5],radio:12,punta:[6,.2,2.4],ojo:[0,1.35,-5.6]},
  f16:{nombre:'F-16',jet:'caza',masa:12000,ala:28,empuje:120e3,cd0:.0205,vref:78,vr:70,vs:60,v0:170,gmax:9,gneg:3,fbw:true,rol:3.4,tope:9,vne:670,quiebre:[1.5,2.4],flexion:.015,mot:0,tren:1.9,cam:[26,5.5],radio:11,punta:[4.9,0,3],ojo:[0,1.2,-4.3]},
  sr71:{nombre:'SR-71 Blackbird',jet:'caza',masa:45000,ala:167,empuje:300e3,cd0:.0031,vref:90,vr:82,vs:58,v0:280,gmax:3.5,gneg:1,rol:1.2,tope:9,frenoG:.07,vg:[560,760],vne:1100,quiebre:[2.9,3.5],flexion:.03,mot:.5,tren:2.6,cam:[52,10],radio:22,punta:[8.4,0,11],ojo:[0,1.25,-12.6]},
  a380:{nombre:'A380',jet:'linea',masa:480e3,ala:845,empuje:1240e3,cd0:.030,vref:95,vr:84,vs:72,v0:135,gmax:2.5,gneg:1,fbw:true,rol:.42,tope:.6,vne:320,quiebre:[7.5,12],flexion:.9,mot:.5,tren:7.2,cam:[125,26],radio:50,punta:[39.5,3.2,18],ojo:[0,2,-34.5]},
  b787:{nombre:'Boeing 787-8',jet:'linea',masa:200e3,ala:325,empuje:570e3,cd0:.0373,vref:95,vr:86,vs:75,v0:135,gmax:2.5,gneg:1,fbw:true,rol:.5,tope:.65,vne:315,quiebre:[6,8.4],flexion:1.1,mot:.5,tren:5,cam:[92,19],radio:38,punta:[29.8,3.5,14.3],ojo:[0,1.6,-26.6]}
};

// superficie sustentadora entre estaciones [x, y, z del borde de ataque, cuerda, espesor]
function superficie(est,espejo=true){
  const N=12,M=2*N+1,p=[],u=[],ix=[], per=[]; for(let i=0;i<=N;i++) per.push([1-i/N,1]); for(let i=1;i<=N;i++) per.push([i/N,-1]);
  const lado=s=>{ const b0=p.length/3;
    est.forEach(([x,y,z,c,t],k)=>{ const a=est[Math.max(0,k-1)],b=est[Math.min(est.length-1,k+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
      per.forEach(([q,sg])=>{ const f=q*q*(3-2*q),h=5*t*c*(.2969*Math.sqrt(f)-.126*f-.3516*f*f+.2843*f**3-.1036*f**4)*sg; p.push(s*(x+nx*h),y+ny*h,z+f*c); u.push(k/(est.length-1),f); }); });
    for(let k=0;k<est.length-1;k++)for(let j=0;j<M-1;j++){ const a=b0+k*M+j,b=a+1,c=a+M,d=c+1; s>0?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c); }
    const f=b0+(est.length-1)*M; for(let j=1;j<M-2;j++) s>0?ix.push(f,f+j+1,f+j):ix.push(f,f+j,f+j+1); };
  lado(1); if(espejo) lado(-1);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// el ala principal lleva muchas costillas: hace falta para doblarla y para que se parta con un borde irregular
const fina=est=>{ const r=[]; est.forEach((b,i)=>{ if(i){ const a=est[i-1], n=Math.max(1,Math.round((b[0]-a[0])/est[est.length-1][0]*26)); for(let k=1;k<n;k++) r.push(a.map((v,j)=>v+(b[j]-v)*k/n)); } r.push(b); }); return r; };
const redondo=(s,n=24)=>loft(s.map(([z,r,y=0])=>[z,r,r,y]),n,2);

export function crearJet(tipo,mat,luces){
  const exterior=new THREE.Group(),tren=new THREE.Group(),fuego=[]; exterior.add(tren); const D=NAVES[tipo];
  const pz=(g,m,x=0,y=0,z=0,p=exterior)=>{ const q=new THREE.Mesh(g,m); q.position.set(x,y,z); p.add(q); return q; };
  const pint=(c,r=.45,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,side:THREE.DoubleSide,...o});
  const vidrio=pint(0x0a1216,.04,{metalness:.5,clearcoat:1,clearcoatRoughness:.03}), goma=mat(0x101112,{roughness:.9}), metal=mat(0x8f9498,{roughness:.32,metalness:1}), quemado=mat(0x3a3735,{roughness:.4,metalness:1,side:THREE.DoubleSide}), negro=mat(0x050506,{roughness:1,side:THREE.DoubleSide});
  const luz=(m,x,y,z,r=.12)=>pz(new THREE.SphereGeometry(r,8,6),m,x,y,z);
  const rueda=(x,z,r,an,n=1)=>{ const y=-D.tren+r, a=pz(new THREE.CylinderGeometry(r,r,an,18),goma,x,y,z,tren); a.rotation.z=Math.PI/2; const c=pz(new THREE.CylinderGeometry(r*.5,r*.5,an*1.05,14),metal,x,y,z,tren); c.rotation.z=Math.PI/2;
    if(n) pz(new THREE.CylinderGeometry(r*.17,r*.2,D.tren-r,8),metal,x,y+(D.tren-r)/2,z,tren); };
  const tobera=(x,y,z,r)=>{ pz(new THREE.CylinderGeometry(r*.86,r*1.04,r*1.5,24,1,true).rotateX(-Math.PI/2),quemado,x,y,z+r*.55); pz(new THREE.CircleGeometry(r*.84,20),luces.lT,x,y,z+r*.2);
    const l=r*11, g=new THREE.ConeGeometry(r*.78,l,20,12,true).rotateX(Math.PI/2).translate(0,0,l/2), pa=g.attributes.position,cc=new Float32Array(pa.count*3);
    for(let i=0;i<pa.count;i++){ const k=pa.getZ(i)/l,b=(1-k)**2*(.65+.5*Math.cos(k*34)); cc.set([b*(.55+k*1.2),b*.45,b*(1-k*.6)],i*3); } g.setAttribute('color',new THREE.BufferAttribute(cc,3));
    const f=pz(g,luces.lP,x,y,z+r*.9); f.userData.fuego=true; fuego.push(f); };
  if(D.jet==='caza'){
    const sr=tipo==='sr71', base=sr?'#1a1b1e':'#8d959b', osc=sr?'#141518':'#747d84';
    const tx=lienzo(1024,512,g=>{ g.fillStyle=base; g.fillRect(0,0,1024,512); g.fillStyle=osc; if(!sr) g.fillRect(300,0,724,90),g.fillRect(300,422,724,90); for(let i=0;i<500;i++){ g.fillStyle=`rgba(${sr?70:30},${sr?70:35},${sr?74:40},.06)`; g.fillRect(Math.random()*1024,Math.random()*512,10+Math.random()*60,3+Math.random()*16); }
      g.strokeStyle=sr?'rgba(90,92,98,.35)':'rgba(35,42,48,.45)'; g.lineWidth=1; for(let x=60;x<1024;x+=74){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,512); g.stroke(); } for(const y of [64,150,362,448]){ g.beginPath(); g.moveTo(0,y); g.lineTo(1024,y); g.stroke(); }
      g.font='bold 26px system-ui'; g.fillStyle=sr?'#b03a34':'#3b444a'; g.fillText('305',250,140); g.save(); g.translate(250+44,512-140); g.scale(-1,-1); g.fillText('305',0,0); g.restore(); });
    const rel=lienzo(1024,512,g=>{ g.fillStyle='#fff'; g.fillRect(0,0,1024,512); g.fillStyle='#e4e4e4'; for(let i=0;i<60;i++) g.fillRect(Math.random()*1024,Math.random()*512,30+Math.random()*50,16+Math.random()*30); g.strokeStyle='#555'; g.lineWidth=2; for(let x=60;x<1024;x+=74){ g.beginPath(); g.moveTo(x,0); g.lineTo(x,512); g.stroke(); } for(const y of [64,150,362,448]){ g.beginPath(); g.moveTo(0,y); g.lineTo(1024,y); g.stroke(); } g.fillStyle='#999'; for(let x=60;x<1024;x+=74) for(let y=4;y<512;y+=9) g.fillRect(x+5,y,2,2),g.fillRect(x-7,y,2,2); },false), nrm=normalDesde(rel.image,1.6), mF=pint(0xffffff,sr?.55:.42,{map:tx,metalness:.25,normalMap:nrm}), mW=pint(sr?0x1a1b1e:0x858e95,sr?.55:.45,{metalness:.25}), mT=pint(sr?0x1a1b1e:0x7b848b,.45,{metalness:.25}), franja=pint(sr?0x8c2a26:0x0f8f8a,.4);
    if(tipo==='f16'){
      pz(loft([[-7.8,.01,.01,-.1],[-7.1,.17,.17,-.08],[-6.1,.38,.38,-.02],[-5,.54,.55,.05],[-3.5,.64,.7,0],[-1.5,.86,.78,0],[1,.96,.74,0],[3.5,.85,.72,0],[5.4,.68,.66,0],[6.5,.56,.56,0]],28,2.3),mF);
      pz(loft([[-5.9,.03,.03,.42],[-5.1,.32,.38,.52],[-4.2,.44,.6,.58],[-3.2,.42,.54,.58],[-1.5,.12,.2,.62]],22,2),vidrio);
      pz(loft([[-3.8,.6,.4,-.9],[-3.7,.66,.46,-.88],[-1.5,.62,.48,-.72],[1.5,.5,.4,-.42]],24,2.6),mF); pz(new THREE.CircleGeometry(1,24).scale(.56,.36,1),negro,0,-.9,-3.82).rotation.y=Math.PI;
      pz(superficie(fina([[.45,.05,-4.6,5,.02],[1,.02,-1.6,5.2,.04],[4.75,0,1.95,1.25,.035]])),mW).userData.ala=true; pz(superficie([[.75,-.1,4.5,2.6,.04],[2.85,-.35,6.3,.85,.03]]),mT);
      pz(superficie([[0,.55,1.4,5,.05],[0,1.3,3,3.3,.05],[0,3.45,5.3,1.5,.04]],false),mT); pz(superficie([[0,3.44,5.28,1.52,.046],[0,3.75,5.6,1.3,.04]],false),franja);
      for(const s of [-1,1]){ pz(redondo([[-1.6,.01],[-1.2,.07],[1.4,.07],[1.45,.02]],10),pint(0xe6e6e2,.4),s*4.86,0,2.5); }
      tobera(0,0,6.5,.52); rueda(-1.15,.9,.35,.2); rueda(1.15,.9,.35,.2); rueda(0,-3.1,.24,.16); luz(luces.lR,-4.9,.1,1.9,.08); luz(luces.lV,4.9,.1,1.9,.08); luz(luces.lE,0,3.8,6.8,.09);
    }else if(tipo==='f18'){
      pz(loft([[-9.2,.01,.01,-.15],[-8.4,.2,.2,-.12],[-7,.45,.48,-.02],[-5,.58,.68,.05],[-2.5,.68,.74,.05],[-.5,1.15,.66,0],[3,1.5,.64,0],[6,1.32,.56,0],[7.2,1.1,.46,0]],30,2.5),mF);
      pz(loft([[-7,.03,.03,.45],[-6.2,.32,.4,.58],[-5.1,.44,.62,.66],[-3.9,.4,.52,.66],[-2,.1,.18,.7]],22,2),vidrio);
      for(const s of [-1,1]){ pz(loft([[-1.9,.36,.42,0],[-1.8,.42,.5,0],[1,.5,.52,0],[4,.4,.4,.05]],20,3),mF,s*1.12,-.3); const c=pz(new THREE.CircleGeometry(1,20).scale(.34,.4,1),negro,s*1.12,-.3,-1.92); c.rotation.y=Math.PI; tobera(s*.56,0,7.1,.47); rueda(s*1.6,1.6,.42,.26); rueda(s*.16,-5.2,.28,.14,s>0);
        pz(redondo([[-1.5,.01],[-1.1,.07],[1.4,.07],[1.45,.02]],10),pint(0xe6e6e2,.4),s*6.05,.12,1.7); }
      pz(superficie(fina([[.5,.3,-6.4,6.5,.012],[.95,.28,-4.6,5.4,.02],[1.45,.2,-1.5,4.7,.05],[5.95,.12,.75,2,.035]])),mW).userData.ala=true; pz(superficie([[1.15,0,5,2.8,.04],[3.5,-.12,7.1,1.1,.03]]),mT);
      pz(superficie([[1.0,.5,2.4,3.4,.05],[1.95,3.1,4.9,1.4,.035]]),mT); pz(superficie([[1.9,2.96,4.75,1.5,.05],[2.02,3.3,5.1,1.3,.04]]),franja);
      luz(luces.lR,-6.05,.25,.9,.08); luz(luces.lV,6.05,.25,.9,.08); luz(luces.lE,0,.75,2,.09);
    }else{
      pz(loft([[-17.2,.01,.01,0],[-16,.35,.24,0],[-13.5,.95,.56,.04],[-10.5,1.55,.78,.06],[-6,1.95,.86,.04],[-1,1.9,.84,0],[5,1.5,.74,0],[11,.8,.5,0],[16,.04,.04,0]],36,1.55),mF);
      pz(loft([[-14.2,.03,.03,.5],[-13.3,.36,.34,.62],[-12.2,.42,.4,.72],[-10.6,.3,.22,.78],[-9,.06,.05,.82]],20,1.8),vidrio);
      pz(superficie(fina([[1.2,0,-6,17,.012],[2.6,0,1.2,11.4,.022],[8.5,-.05,9,3.6,.02]])),mW).userData.ala=true;
      for(const s of [-1,1]){ pz(redondo([[-2.6,.86],[-2.2,.95],[0,1.02],[5,1],[9.5,.9],[10.4,.8]],28),mF,s*4.9,0); pz(redondo([[-4.7,.01],[-3.4,.34],[-2.4,.6],[-2,.62]],22),metal,s*4.9,0); pz(new THREE.RingGeometry(.55,.87,24),negro,s*4.9,0,-2.58).rotation.y=Math.PI; tobera(s*4.9,0,10.4,.78); for(const d of [-.34,0,.34]) rueda(s*2.6+d,2.2,.42,.26,d===0); rueda(s*.17,-9.5,.32,.16,s>0); }
      pz(superficie([[4.95,.8,5.2,5,.04],[4.35,3.7,7.6,2.6,.03]]),mT); pz(superficie([[4.48,3.1,7.1,3.05,.045],[4.42,3.4,7.35,2.8,.04]]),franja);
      luz(luces.lR,-8.5,.1,9.2,.1); luz(luces.lV,8.5,.1,9.2,.1); luz(luces.lE,0,1,2,.1);
    }
  }else{
    const g380=tipo==='a380', L0=g380?-36.5:-28.4, L1=g380?36:28.2, W=g380?3.57:2.9, H=g380?4.2:2.97, L=L1-L0;
    const hoja=(g,vent,o)=>{ g.fillStyle=o.b; g.fillRect(0,0,2048,1024);
      for(const s of [0,1]){ const Y=y=>s?1024-y:y, cinta=(k,y0,y1)=>{ g.fillStyle=k; g.beginPath(); g.moveTo(0,Y(y0+90)); g.bezierCurveTo(500,Y(y0+110),1300,Y(y0+90),1700,Y(y0-150)); g.lineTo(2048,Y(0)); g.lineTo(2048,Y(y1-120)); g.bezierCurveTo(1700,Y(y1-40),1000,Y(y1+110),0,Y(y1+96)); g.fill(); };
        cinta(o.t,300,350); cinta(o.r,350,392);
        g.fillStyle=o.v; for(const y of vent) for(let x=235;x<1660;x+=g380?13:17){ if((x>620&&x<650)||(x>1080&&x<1110)) continue; g.fillRect(x,Y(y)-5,g380?6:8,10); } g.fillRect(g380?52:58,Y(g380?262:190)-14,g380?34:44,28); g.strokeStyle='rgba(70,75,80,.5)'; g.lineWidth=2; for(const x of [200,632,1094,1690]) g.strokeRect(x,Y(260)-26,18,56); } };
    const vent=g380?[196,262]:[236];
    const tx=lienzo(2048,1024,g=>{ hoja(g,vent,{b:'#f3f3f0',t:'#0fa8a2',r:'#e0316e',v:'#10181d'}); g.fillStyle='#123c4a'; g.font='bold 74px system-ui'; const y=g380?158:186; g.fillText('VUELO MIAMI',330,y); g.save(); g.translate(330+500,1024-y); g.scale(-1,-1); g.fillText('VUELO MIAMI',0,0); g.restore(); });
    const rg=lienzo(2048,1024,g=>hoja(g,vent,{b:'rgb(0,80,0)',t:'rgb(0,70,0)',r:'rgb(0,70,0)',v:'rgb(0,12,0)'}),false);
    const mF=new THREE.MeshPhysicalMaterial({map:tx,roughnessMap:rg,roughness:1,clearcoat:.6,clearcoatRoughness:.1}), mW=pint(0xc9cdd0,.35,{metalness:.35}), mT=pint(0x0c918c,.3,{clearcoat:.7}), rosa=pint(0xc81e58,.3,{clearcoat:.7}), blanco=pint(0xf1f1ee,.3,{clearcoat:.5});
    const n=[[0,.02,.02,-.22],[.012,.3,.28,-.2],[.035,.58,.55,-.13],[.075,.84,.82,-.05],[.13,1,1,0],[.35,1,1,0],[.62,1,1,0],[.75,.88,.86,.1],[.87,.56,.56,.3],[.96,.22,.24,.46],[1,.05,.07,.5]]; pz(loft(n.map(([k,a,b,y])=>[L0+k*L,a*W,b*H,y*H]),40,2),mF);
    pz(loft([[L0+L*.3,W*.3,.3,-H*.82],[L0+L*.38,W*.86,H*.32,-H*.78],[L0+L*.58,W*.86,H*.32,-H*.78],[L0+L*.68,W*.25,.3,-H*.8]],26,2.4),blanco);
    pz(superficie(fina(g380?[[2,-2.6,-13.5,22,.11],[13,-1,-3.6,12,.1],[26,.9,5.6,7.4,.09],[39.5,3.2,15,3.6,.08]]:[[1.5,-1.9,-9.5,13.6,.11],[9.2,-.8,-2.2,7.6,.1],[19,.9,5,4.6,.09],[26,2.4,10.2,2.7,.08],[30,3.6,14,.6,.08]])),mW).userData.ala=true;
    pz(superficie(g380?[[1,1.4,25,11,.09],[15.2,3,34.6,4,.08]]:[[.8,1.1,19.5,7.3,.09],[9.9,2,26,2.4,.08]]),mW);
    pz(superficie(g380?[[0,3,19.5,14.5,.09],[0,17.6,33.2,5,.08]]:[[0,2.2,15.5,10,.09],[0,12.2,25,3.3,.08]],false),mT); pz(superficie(g380?[[0,13,28.9,8,.1],[0,15,30.8,6.8,.1]]:[[0,8.8,21.7,5.6,.1],[0,10.2,23.1,4.7,.1]],false),rosa);
    const motores=g380?[[14.5,-3.4,-7.6,1.75],[25.6,-1.7,1,1.75]]:[[9.8,-2.9,-6.6,1.7]];
    for(const s of [-1,1]) for(const [x,y,z,r] of motores){ pz(redondo([[-1.05,.86],[-1.12,.96],[-.95,1.05],[0,1.12],[1.4,1.05],[2.3,.86]].map(([a,b])=>[a*r,b*r]),32),mT,s*x,y,z); pz(redondo([[-1.12,.87],[-1.16,.93],[-1.0,1.06]].map(([a,b])=>[a*r,b*r]),32),metal,s*x,y,z); pz(new THREE.CircleGeometry(r*.9,28),negro,s*x,y,z-r*.8).rotation.y=Math.PI;
      const giro=new THREE.Group(); giro.position.set(s*x,y,z-r*.84); exterior.add(giro); for(let k=0;k<18;k++){ const a=k/18*6.283,b=new THREE.Mesh(new THREE.PlaneGeometry(r*.62,r*.17),metal); b.material.side=THREE.DoubleSide; b.position.set(Math.cos(a)*r*.56,Math.sin(a)*r*.56,0); b.rotation.set(0,0,a); b.rotateX(.6); giro.add(b); } giro.userData.gira=true; pz(redondo([[-1.35,.01],[-1.1,.15],[-.8,.26]].map(([a,b])=>[a*r,b*r]),14),blanco,s*x,y,z);
      pz(redondo([[1.6,.62],[2.4,.58],[3.1,.34],[3.6,.03]].map(([a,b])=>[a*r,b*r]),20),quemado,s*x,y,z); pz(superficie([[s*x,y+r*1.05,z-r*.3,r*4.2,.07],[s*x+.01,y+r*1.05+1.1,z+r*1.1,r*4,.07]],false),mW); }
    const r=g380?.7:.68; for(const s of [-1,1]){ for(const [x,zs] of g380?[[6.2,[1,2.7]],[2.6,[3.6,5.2,6.8]]]:[[4.9,[1.4,2.9]]]) for(const z of zs) for(const d of [-.55,.55]) rueda(s*x+d,z,r,.42,d>0&&z===zs[0]); rueda(s*.4,L0+L*.13,r*.8,.32,s>0); }
    const t=D.punta; luz(luces.lR,-t[0],t[1],t[2]-3,.25); luz(luces.lV,t[0],t[1],t[2]-3,.25); luz(luces.lE,0,g380?17.8:12.4,g380?37:27.5,.3); for(const s of [-1,1]) luz(luces.lF,s*(W+.6),-H*.4,g380?-11:-7.5,.28);
  }
  return {exterior,tren,fuego,discos:[],helice:null,giros:exterior.children.filter(o=>o.userData.gira)};
}
