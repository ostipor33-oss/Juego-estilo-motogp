// Partículas en GPU: la CPU sólo anota el nacimiento; el movimiento lo calcula el vertex shader
import * as THREE from 'three';
import {GLSL_CIELO} from './graficos.js';
const F=16;
export function crearParticulas(U,max=6000){
  const d=new Float32Array(max*F), buf=new THREE.InstancedInterleavedBuffer(d,F); buf.setUsage(THREE.DynamicDrawUsage); for(let i=0;i<max;i++) d[i*F+7]=0;
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.instanceCount=max;
  g.setAttribute('aP',new THREE.InterleavedBufferAttribute(buf,4,0)); g.setAttribute('aV',new THREE.InterleavedBufferAttribute(buf,4,4)); g.setAttribute('aC',new THREE.InterleavedBufferAttribute(buf,4,8)); g.setAttribute('aX',new THREE.InterleavedBufferAttribute(buf,4,12));
  const reloj={value:0};
  const m=new THREE.ShaderMaterial({uniforms:{...U,uR:reloj},transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:`attribute vec4 aP,aV,aC,aX; uniform float uR; varying vec2 vU; varying vec4 vC; varying float vZ,vA,vS,vE,vTam;
    void main(){ float t=uR-aP.w, l=aV.w, k=t/max(l,1e-3); if(t<0.||k>=1.||l<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
      float dr=max(aX.w,.01), f=(1.-exp(-dr*t))/dr; vec3 p=aP.xyz+aV.xyz*f; p.y-=.5*aX.z*t*t/(1.+dr*t*.5);
      float s=fract(aP.w*17.31+aP.x*3.7+aP.z*1.9); p+=vec3(sin(t*1.7+s*40.),sin(t*1.3+s*23.),cos(t*1.5+s*31.))*.16*aX.y*k;
      float tam=mix(aX.x,aX.y,sqrt(k)); vec4 v=viewMatrix*vec4(p,1.); float an=s*6.28+t*(s-.5); vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*position.xy;
      // chispas: se estiran en la dirección en que vuelan
      if(aC.a<0.){ vec2 dv=(viewMatrix*vec4(aV.xyz*exp(-dr*t)-vec3(0.,aX.z*t,0.),0.)).xy; float n=length(dv); vec2 e=n>.01?dv/n:vec2(1.,0.); q=e*position.x*(1.+n*.12)+vec2(-e.y,e.x)*position.y; }
      v.xy+=q*tam; vZ=-v.z; vU=position.xy; vC=aC; vS=s; vE=k; vTam=tam; gl_Position=projectionMatrix*v; }`,
    fragmentShader:`${GLSL_CIELO}
    uniform sampler2D tProf,uDet; uniform float uLog,uExp; uniform vec2 uZ; varying vec2 vU; varying vec4 vC; varying float vZ,vS,vE,vTam;
    void main(){ float pf=texelFetch(tProf,ivec2(gl_FragCoord.xy),0).r, z=uZ.y>0.?uZ.y/(pf+uZ.x):exp2(pf*uLog)-1., suave=clamp((z-vZ)/max(vTam*.6,.05),0.,1.)*clamp((vZ-1.)/3.,0.,1.); float r=dot(vU,vU); if(r>1.||suave<=0.) discard;
      if(vC.a<0.){ float a=exp(-r*4.)*(1.-vE)*suave; gl_FragColor=vec4(vC.rgb*a/uExp,0.); return; }
      float n=texture2D(uDet,vU*.11+vS*7.).b*.6+texture2D(uDet,vU*.3+vS*3.+vE*.1).b*.4, a=smoothstep(1.,.0,r+(n-.5)*1.5)*vC.a*smoothstep(0.,.06,vE)*pow(1.-vE,1.3)*suave;
      vec3 luz=uSolCol*.3183*(.45+.35*vU.y*sign(uSolDir.y))+ambiente(); gl_FragColor=vec4(vC.rgb*luz*a,a); }`});
  const malla=new THREE.Mesh(g,m); malla.frustumCulled=false; let i=0, sucio=false;
  return {malla,
    // alfa negativa = chispa que emite luz
    nace(x,y,z,vx,vy,vz,vida,t0,t1,r,g_,b,a,grav=0,roce=1){ d.set([x,y,z,reloj.value,vx,vy,vz,vida,r,g_,b,a,t0,t1,grav,roce],i*F); i=(i+1)%max; sucio=true; },
    avanza(dt){ reloj.value+=dt; if(sucio){ buf.needsUpdate=true; sucio=false; } },
    limpia(){ d.fill(0); sucio=true; }};
}
