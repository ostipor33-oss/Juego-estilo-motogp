'use strict';
/* Escena: cielo, luz, terreno, alrededores, entrada, y calidad adaptable. */
const lienzo = document.getElementById('vista');
const REDUCIDO = matchMedia('(prefers-reduced-motion:reduce)').matches;
const R3 = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
R3.shadowMap.enabled = true; R3.shadowMap.type = THREE.PCFSoftShadowMap;
const esc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .12, 1500);
esc.fog = new THREE.Fog(0xbfe6fa, 220, 620);
const hemi = new THREE.HemisphereLight(0xdff2ff, 0x86a860, 1.55), sol = new THREE.DirectionalLight(0xfff0d4, 2.5);
sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; esc.add(hemi, sol, sol.target);

const cielo = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { n: { value: 0 }, sd: { value: new V3(.5, .55, .6).normalize() } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float n;uniform vec3 sd;
  float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);
  vec3 dia=mix(vec3(.80,.94,1.),vec3(.16,.55,.90),pow(y,.55));
  float s=max(dot(v,sd),0.);dia+=vec3(1.,.9,.6)*(pow(s,700.)*2.+pow(s,14.)*.16);
  vec3 no=mix(vec3(.30,.17,.36),vec3(.025,.04,.13),pow(y,.42));
  vec3 c=floor(v*170.);float e=step(.9965,h(c))*smoothstep(.04,.3,v.y);no+=e*vec3(.9,.95,1.)*h(c+3.);
  float l=dot(v,normalize(vec3(-.5,.5,-.7)));no+=vec3(1.,.96,.85)*(smoothstep(.9991,.9994,l)+pow(max(l,0.),90.)*.16);
  gl_FragColor=vec4(mix(dia,no,n),1.);
  #include <colorspace_fragment>
  }`
})); cielo.renderOrder = -10; cielo.frustumCulled = false; esc.add(cielo);

/* pasto con manchas y franjas de corte */
const suelo = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = semilla(11);
  x.fillStyle = '#79bd55'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#82c65c'; for (let i = 0; i < 4; i++) x.fillRect(i * 128, 0, 64, 512);
  for (let i = 0; i < 5200; i++) { x.fillStyle = ['#6fb14c55', '#93d16a55', '#5fa34555'][r() * 3 | 0]; x.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1920, 1920), new THREE.MeshLambertMaterial({ map: t })); m.rotation.x = -PI / 2; m.receiveShadow = true; esc.add(m); return m;
})();

/* alrededores: lomas, bosque, cerco, calle */
{
  const r = semilla(21), l = new Lote();
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r() * .2, d = 330 + r() * 130, s = 60 + r() * 70; l.bola(s, Math.cos(a) * d, -s * .55, Math.sin(a) * d, [0x6fb25a, 0x5fa353, 0x7cbc63][i % 3], 1.5, .85, 1.1, 14); }
  l.caja(900, .1, 12, 0, .05, 96, 0x59616e); for (let i = -40; i < 40; i++) l.caja(5, .02, .3, i * 11, .11, 96, 0xffffff); l.caja(10, .1, 20, 0, .04, 82, 0xe9cf9f);
  for (let k = 0; k < 4; k++) for (let i = -18; i < 18; i++) { const u = (i + .5) * 4, [x, z, ry] = [[u, -MEDIO - .5, 0], [u, MEDIO + .5, 0], [-MEDIO - .5, u, PI / 2], [MEDIO + .5, u, PI / 2]][k]; if (k === 1 && Math.abs(u) < 7) continue; l.caja(4, .12, .1, x, 1.35, z, C.azul, 0, ry).caja(4, .12, .1, x, .5, z, C.azul, 0, ry); for (let j = -1.5; j < 2; j++) l.caja(.5, 1.5, .08, k < 2 ? x + j : x, .8, k < 2 ? z : z + j, j === -.5 || j === 1.5 ? 0xffffff : C.celeste, 0, ry); }
  const m = l.armar(esc); m.children[0].castShadow = false;
  const tipos = ['arbol', 'pino', 'jacaranda'], q = new THREE.Quaternion();
  tipos.forEach((t, k) => { const g = new Lote(); DECO[t](g); const n = [150, 110, 34][k], im = new THREE.InstancedMesh(g.geometria(), MAT.solido, n); for (let i = 0; i < n; i++) { let x, z; do { const a = r() * TAU, d = 80 + Math.pow(r(), .8) * 190; x = Math.cos(a) * d * 1.1; z = Math.sin(a) * d * 1.1; } while ((Math.abs(x) < 77 && Math.abs(z) < 77) || Math.abs(z - 96) < 10 || (Math.abs(x) < 12 && z > 60)); const s = 1.1 + r() * 1.1; im.setMatrixAt(i, new M4().compose(new V3(x, 0, z), q.setFromAxisAngle(new V3(0, 1, 0), r() * 6), new V3(s, s * (.9 + r() * .3), s))); } im.frustumCulled = false; esc.add(im); });
}
const nubes = (() => { const r = semilla(4), g = new THREE.Group(), mt = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: .9 }); for (let i = 0; i < 9; i++) { const l = new Lote(); for (let k = 0; k < 7; k++) l.bola(14 + r() * 14, (k - 3) * 15, r() * 9, (r() - .5) * 18, 0xffffff, 1.2, .55, 1, 10); const m = new THREE.Mesh(l.geometria(), mt), a = i / 9 * TAU; m.position.set(Math.cos(a) * 480, 150 + r() * 90, Math.sin(a) * 480); m.lookAt(0, m.position.y, 0); g.add(m); } esc.add(g); return { g, mt }; })();

/* arco de entrada con el nombre del parque */
const portal = (() => {
  const l = new Lote();
  for (const s of [-1, 1]) { l.caja(3.4, 8, 3.4, s * 6.4, 4, 74, C.crema); for (let i = 0; i < 4; i++) l.caja(3.44, .5, 3.44, s * 6.4, 1 + i * 2, 74, i % 2 ? C.amarillo : C.rojo); l.gajos(2.6, 8, .1, 12, 12, [C.rojo, C.crema], s * 6.4, 74).bola(.35, s * 6.4, 12.2, 74, C.amarillo); banderin(l, s * 6.4, 12.3, 74, C.celeste); l.caja(1.6, 1.3, .1, s * 6.4, 2, 75.75, C.oscuro); for (let i = 0; i < 12; i++) { const [x, z] = polar(2.6, i / 12 * TAU); l.luz(s * 6.4 + x, 8, 74 + z, 0xffe08a); } }
  l.caja(10.4, 3, .5, 0, 7.4, 74, C.azul); for (let i = 0; i <= 20; i++) { l.luz(-5 + i * .5, 9, 74.3, 0xffe08a, .12); l.luz(-5 + i * .5, 5.85, 74.3, 0xffe08a, .12); }
  l.armar(esc); const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const mt = new THREE.MeshBasicMaterial({ map: t, transparent: true });
  for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.4), mt); m.position.set(0, 7.4, 74 + s * .28); m.rotation.y = s > 0 ? 0 : PI; esc.add(m); }
  return n => { const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 256); let f = 170; do x.font = `${f -= 6}px "Lilita One",sans-serif`; while (x.measureText(n).width > 960); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#8d100c'; x.strokeText(n, 512, 132); x.fillStyle = '#ffd94f'; x.fillText(n, 512, 132); t.needsUpdate = true; };
})();

/* Día y noche: nivel 0..1 */
const fogD = new THREE.Color(0xbfe6fa), fogN = new THREE.Color(0x2a2348), hD = new THREE.Color(0xdff2ff), hN = new THREE.Color(0x7f8fe0), sD = new THREE.Color(0xfff0d4), sN = new THREE.Color(0x9fb4ff);
let noche = 0, nocheMeta = 0, chispa = 0;
function pintarNoche(dt) {
  noche += (nocheMeta - noche) * Math.min(1, dt * 1.8); chispa += dt; const n = noche;
  cielo.material.uniforms.n.value = n; esc.fog.color.lerpColors(fogD, fogN, n); hemi.color.lerpColors(hD, hN, n); hemi.intensity = lerp(1.55, .62, n); sol.color.lerpColors(sD, sN, n); sol.intensity = lerp(2.5, .55, n); nubes.mt.opacity = .9 - .82 * n;
  const on = REDUCIDO ? [1, 1] : [Math.sin(chispa * 5) > -.25 ? 1 : .35, Math.sin(chispa * 5) < .25 ? 1 : .35];
  for (const i of [0, 1]) { MAT.foco[i].color.setScalar(lerp(.95, lerp(.45, 1.5, on[i]), n)); MAT.halo[i].opacity = n * .62 * on[i]; } MAT.charco.opacity = n * .5; if (!REDUCIDO) nubes.g.rotation.y += dt * .002;
}

/* Calidad: baja la resolución si el equipo no llega */
let px = Math.min(devicePixelRatio || 1, 2), ancho = 0, alto = 0, lentos = 0, medidos = 0;
function medir() { ancho = innerWidth; alto = innerHeight; R3.setPixelRatio(px); R3.setSize(ancho, alto, false); cam.aspect = ancho / alto; cam.updateProjectionMatrix(); }
function vigilar(dt) { if (document.hidden || dt > .3) return; medidos++; if (dt > .026) lentos++; if (medidos >= 90) { if (lentos > 50) { if (px > .8) { px = Math.max(.75, px * .82); medir(); } else if (sol.shadow.mapSize.x > 1024) { sol.shadow.mapSize.set(1024, 1024); sol.shadow.map?.dispose(); sol.shadow.map = null; } } medidos = lentos = 0; } }
function seguirSol(x, z, d) { const r = clamp(d * .8, 32, 105), c = sol.shadow.camera; x = Math.round(x / 2) * 2; z = Math.round(z / 2) * 2; sol.target.position.set(x, 0, z); sol.position.set(x + 70, 95, z + 62); if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 10; c.far = 260; c.updateProjectionMatrix(); } }

/* Miniaturas: cada juego se retrata con el mismo motor */
function retrato(grupo, zoom = 1, yaw = .7) {
  const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xffffff, 0xa8b0c0, 1.9)); const d = new THREE.DirectionalLight(0xffffff, 2.4); d.position.set(3, 5, 4); s.add(d, grupo); grupo.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(grupo), c = b.getCenter(new V3()), t = b.getSize(new V3()).length(), k = new THREE.PerspectiveCamera(26, 96 / 78, .1, 2000); k.position.set(Math.sin(yaw), .5, Math.cos(yaw)).normalize().multiplyScalar(t * 1.95 / zoom).add(c); k.lookAt(c);
  R3.setPixelRatio(1); R3.setSize(240, 195, false); R3.setClearColor(0, 0); R3.render(s, k); const u = lienzo.toDataURL('image/png'); s.remove(grupo); return u;
}
