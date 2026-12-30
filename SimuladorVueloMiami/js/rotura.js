// Rotura: el ala se dobla con la carga, se parte y cada pedazo cae con su propia física
import * as THREE from 'three';
const V=()=>new THREE.Vector3(), UP=new THREE.Vector3(0,1,0);
const a=V(),b=V(),c=V(),n=V(),r=V(),vp=V(),imp=V(),dq=new THREE.Quaternion();
const al=(k=1)=>(Math.random()*2-1)*k;

export function crearRotura(escena,{suelo,choca,parts}){
  const trozos=[], naves=new Set(), roto=new THREE.MeshStandardMaterial({color:0x4a4a48,roughness:.55,metalness:.8,side:THREE.DoubleSide});
  // mide cada parte del avión una sola vez
  function prepara(nave,D){
    if(naves.has(nave)) return; naves.add(nave); nave.flex=0; const raiz=D.quiebre[0]*.6;
    for(const h of nave.exterior.children){ const u=h.userData; h.updateMatrix(); u.cx=h.position.clone(); u.tam=0;
      if(h.isMesh){ h.geometry.computeBoundingBox(); const bb=h.geometry.boundingBox; bb.getCenter(u.cx).applyMatrix4(h.matrix); u.tam=bb.getSize(a).length(); u.idx=h.geometry.index; }
      u.y0=h.position.y; u.enAla=!!u.ala||(Math.abs(u.cx.x)>raiz&&h!==nave.tren); u.k=Math.max(0,(Math.abs(u.cx.x)-raiz)/(D.punta[0]-raiz))**2;
      if(u.ala){ const p=h.geometry.attributes.position; u.base=p.array.slice(); u.kv=Float32Array.from({length:p.count},(_,i)=>Math.max(0,(Math.abs(p.getX(i))-raiz)/(D.punta[0]-raiz))**2); } }
  }
  function dobla(nave,f){ // f = metros que sube la punta del ala
    if(Math.abs(f-nave.flex)<.004) return; nave.flex=f;
    for(const h of nave.exterior.children){ const u=h.userData; if(u.ala){ const p=h.geometry.attributes.position,q=p.array; for(let i=0;i<u.kv.length;i++) q[i*3+1]=u.base[i*3+1]+f*u.kv[i]; p.needsUpdate=true; } else if(u.enAla) h.position.y=u.y0+f*u.k; }
  }
  // separa todo lo que cumple `es(punto)` y lo suelta en el mundo
  function suelta(nave,avion,es,vel,giro,{humo=0,plano=true}={}){
    const g=new THREE.Group(), caja=new THREE.Box3(), propias=[];
    for(const h of nave.exterior.children){ const u=h.userData; if(h===nave.tren||u.rota) continue; if(u.fuego){ if(es(u.cx)) u.rota=true; continue; }
      let geo=null;
      if(h.isMesh&&u.tam>1.5&&h.geometry.index){ h.updateMatrix(); const p=h.geometry.attributes.position, ix=h.geometry.index.array, si=[],no=[];
        for(let i=0;i<ix.length;i+=3){ a.fromBufferAttribute(p,ix[i]); b.fromBufferAttribute(p,ix[i+1]); c.fromBufferAttribute(p,ix[i+2]); a.add(b).add(c).divideScalar(3).applyMatrix4(h.matrix); (es(a)?si:no).push(ix[i],ix[i+1],ix[i+2]); }
        if(!si.length) continue;
        // sólo los vértices de este pedazo, en copia propia
        const m=new Map(), nx=si.map(v=>{ let k=m.get(v); if(k===undefined) m.set(v,k=m.size); return k; }); geo=new THREE.BufferGeometry(); propias.push(geo);
        for(const k in h.geometry.attributes){ const o=h.geometry.attributes[k], d=new Float32Array(m.size*o.itemSize); for(const [v,j] of m) for(let q=0;q<o.itemSize;q++) d[j*o.itemSize+q]=o.array[v*o.itemSize+q]; geo.setAttribute(k,new THREE.BufferAttribute(d,o.itemSize)); }
        geo.setIndex(nx); if(no.length) h.geometry.setIndex(no); else u.rota=true;
      }else{ if(!es(u.cx)) continue; u.rota=true; }
      const q=h.clone(); q.visible=true; if(geo) q.geometry=geo; q.updateMatrix(); g.add(q);
      if(q.isMesh){ q.geometry.computeBoundingBox(); caja.union(q.geometry.boundingBox.clone().applyMatrix4(q.matrix)); } else caja.expandByPoint(q.position); }
    if(!g.children.length) return null;
    const cen=caja.getCenter(V()), h=caja.getSize(V()).multiplyScalar(.5); for(const q of g.children) q.position.sub(cen);
    avion.updateMatrixWorld(); g.position.copy(cen).applyMatrix4(avion.matrixWorld); g.quaternion.copy(avion.quaternion); escena.add(g);
    const t={g,propias,h,v:vel.clone(),w:giro.clone(),plano,humo,I:(h.x*h.x+h.y*h.y+h.z*h.z)/3+.05,quieto:0,ac:0}; trozos.push(t); return t;
  }
  // astillas y larguero a la vista donde se partió
  function munon(nave,D,s,x){ const w=nave.exterior.children.find(h=>h.userData.ala); if(!w) return; const p=w.userData.base; let y=0,z0=1e9,z1=-1e9; const paso=D.punta[0]*.06;
    for(let i=0;i<p.length;i+=3) if(Math.abs(p[i]*s-x)<paso){ y=p[i+1]; z0=Math.min(z0,p[i+2]); z1=Math.max(z1,p[i+2]); } if(z1<z0) return;
    const L=z1-z0; for(let i=0;i<9;i++){ const largo=D.punta[0]*(.02+Math.random()*.05), q=new THREE.Mesh(new THREE.BoxGeometry(largo,L*.012+.01,L*(.02+Math.random()*.05)),roto); q.position.set(s*(x-largo*.1),y+w.position.y+al(L*.015),z0+w.position.z+L*(.12+.75*i/9)); q.rotation.set(al(.5),al(.5),al(.4)); q.userData={astilla:true,enAla:true,cx:q.position.clone(),tam:0,y0:q.position.y,k:0}; nave.exterior.add(q); } }
  function arranca(nave,avion,D,s,x,vel,giro){
    munon(nave,D,s,x); const f=Math.random()*9, L=D.punta[0]*.035;
    const t=suelta(nave,avion,p=>s*p.x>x+Math.sin(p.z*5/L*.12+f)*L+Math.sin(p.z*1.7/L+f*2)*L*.5,vel,giro,{humo:5}); return t;
  }
  function destroza(nave,avion,D,vel,rebote){ // choque: alas, nariz, cola y centro por separado
    const x=D.quiebre[0], z=D.radio, R=()=>V().set(al(z*.5+7),Math.random()*(z*.35+7)+rebote,al(z*.5+7)).addScaledVector(vel,.25+Math.random()*.3), W=()=>V().set(al(5),al(4),al(5)).multiplyScalar(Math.min(1,14/z));
    suelta(nave,avion,p=>p.x>x,R(),W(),{humo:7}); suelta(nave,avion,p=>p.x<-x,R(),W(),{humo:7});
    suelta(nave,avion,p=>p.z<-z*.3,R(),W(),{humo:4,plano:false}); suelta(nave,avion,p=>p.z>z*.3,R(),W(),{humo:9,plano:false}); suelta(nave,avion,()=>true,R().multiplyScalar(.6),W(),{humo:12,plano:false});
  }
  function paso(dt){
    for(let i=trozos.length-1;i>=0;i--){ const t=trozos[i], p=t.g.position, v=t.v; if(t.quieto>1.2){ humea(t,dt); continue; }
      const vel=v.length(); n.copy(UP).applyQuaternion(t.g.quaternion);
      // placa que cae: frena mucho de plano y poco de canto, y el aire la hace girar
      const vn=v.dot(n); if(t.plano){ v.addScaledVector(n,-Math.min(.0157*vel*Math.abs(vn),Math.abs(vn)/dt*.5)*Math.sign(vn)*dt); if(vel>1){ r.copy(n).cross(a.copy(v).divideScalar(vel)); t.w.addScaledVector(r,dt*Math.min(vel,60)*.05*Math.sign(vn||1)); } }
      v.addScaledVector(v,-Math.min(.0022*vel*dt,.5)); v.y-=9.81*dt; t.w.multiplyScalar(1-Math.min(.5,(.12+t.w.length()*.05)*dt));
      p.addScaledVector(v,dt); const w=t.w.length(); if(w>1e-4){ dq.setFromAxisAngle(r.copy(t.w).divideScalar(w),w*dt); t.g.quaternion.premultiply(dq).normalize(); }
      if(vel>8&&choca(p)){ p.addScaledVector(v,-dt*2); v.x*=-.3; v.z*=-.3; v.y*=.5; t.w.multiplyScalar(-.6); }
      const s=suelo(p.x,p.z);
      if(s===null){ if(p.y<0){ if(!t.agua){ t.agua=true; t.humo=0; for(let k=0;k<70;k++) parts.nace(p.x+al(t.h.x),.3,p.z+al(t.h.z),al(6),4+Math.random()*13,al(6),1+Math.random()*1.3,.4,2.6,.85,.92,.95,.5,9.8,.6); } v.multiplyScalar(1-Math.min(.9,3*dt)); v.y+=8.6*dt; t.w.multiplyScalar(1-Math.min(.9,2*dt)); if(p.y<-14-t.h.y){ quita(i); continue; } } }
      else{ let toca=false; // choque de las 8 esquinas contra el piso, con rebote y roce
        for(let k=0;k<8;k++){ r.set(k&1?t.h.x:-t.h.x,k&2?t.h.y:-t.h.y,k&4?t.h.z:-t.h.z).multiplyScalar(.85).applyQuaternion(t.g.quaternion); const hondo=s-(p.y+r.y); if(hondo<=0) continue; toca=true; p.y+=hondo*.35; vp.copy(t.w).cross(r).add(v); if(vp.y>=0) continue;
          a.copy(r).cross(UP); const j=-(1+(vp.y<-3?.28:0))*vp.y/(1+a.lengthSq()/t.I); imp.set(-vp.x,0,-vp.z); const roce=Math.min(imp.length(),j*.55); imp.setLength(roce||0).setY(j); v.add(imp); t.w.addScaledVector(b.copy(r).cross(imp),1/t.I);
          if(vp.length()>14&&t.ac<=0){ t.ac=.08; for(let q=0;q<6;q++) parts.nace(p.x+r.x,s+.2,p.z+r.z,v.x*.4+al(5),2+Math.random()*7,v.z*.4+al(5),.4+Math.random()*.6,.1,.04,12,6,1.6,-1,9.8,.5); parts.nace(p.x+r.x,s+.4,p.z+r.z,v.x*.2,1.5,v.z*.2,1.6,.8,4,.5,.46,.4,.35,0,1.4); } }
        if(toca){ v.multiplyScalar(1-Math.min(.6,1.1*dt)); t.w.multiplyScalar(1-Math.min(.7,2.2*dt)); t.quieto=v.length()<.9&&t.w.length()<.35?t.quieto+dt:0; } }
      t.ac-=dt; humea(t,dt); }
  }
  function humea(t,dt){ if(t.humo<=0) return; t.humo-=dt; if((t.h2=(t.h2||0)+dt*26)<1) return; t.h2=0; const p=t.g.position,v=t.v; parts.nace(p.x+al(.4),p.y,p.z+al(.4),v.x*.15+al(),v.y*.15+1.5,v.z*.15+al(),2.6,.7,4.5,.07,.07,.075,.5,-.7,1); if(t.humo>1.5) parts.nace(p.x,p.y,p.z,v.x*.4+al(),v.y*.4+1,v.z*.4+al(),.4,.9,.3,9,2.8,.5,-1,-1,1); }
  function quita(i){ const t=trozos[i]; escena.remove(t.g); t.propias.forEach(g=>g.dispose()); trozos.splice(i,1); }
  function limpia(){ while(trozos.length) quita(0);
    for(const nv of naves){ for(const h of [...nv.exterior.children]){ const u=h.userData; if(u.astilla){ nv.exterior.remove(h); h.geometry.dispose(); continue; } u.rota=false; if(h.isMesh&&u.idx&&h.geometry.index!==u.idx) h.geometry.setIndex(u.idx); } } }
  return {prepara,dobla,arranca,destroza,paso,limpia,trozos};
}
