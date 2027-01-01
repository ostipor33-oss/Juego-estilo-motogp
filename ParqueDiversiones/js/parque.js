'use strict';
/* El parque: construir, visitantes, plata, paseo y subirse a los juegos. */
const $ = i => document.getElementById(i), GUARDA = 'vuelta-al-mundo-v1', NN = N * N;
const ENT = [(N - 1) * N + 17, (N - 1) * N + 18];
const REC = {
  rusa1: 'F1 F1 F1 L0 F0 L0 F-2 F1 F-1 F-1 L0 L0 F0 L0 F0 L0 F0 F0 F0 F0 F0 F0 L0 F0 F0 L0 F0',
  rusa2: 'F1 F1 F1 F1 L0 F0 F0 F0 F0 F0 F0 L0 F-2 F-1 F-1 O F1 L0 L-1 X R0 F0 R0 F0 F0 F0 R0 L0 F0 L0 F0 L0 F0'
};
let E, modo = 'titulo', vel = 1, sel = null, ultId = 0;
const nuevoEstado = (nombre, libre) => ({ nombre, libre, plata: 20000, objs: [], cam: new Uint8Array(NN), suelo: new Array(NN).fill(null), gente: [], meta: 0, subidas: {}, nocheSubida: false, felis: 65, dep: 0, lleg: 0 });
const dims = (t, r) => r & 1 ? [DEFS[t].h, DEFS[t].w] : [DEFS[t].w, DEFS[t].h];
const centro = (t, x, z, r) => { const [w, h] = dims(t, r); return [(x + w / 2) * T - MEDIO, (z + h / 2) * T - MEDIO]; };
const cx = c => (c % N + .5) * T - MEDIO, cz = c => ((c / N | 0) + .5) * T - MEDIO;
const pesos = n => '$' + Math.round(n).toLocaleString('es-AR');
const esc_ = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

const raiz = new THREE.Group(), capaDeco = new THREE.Group(); esc.add(raiz, capaDeco);
const gente = new Gente(esc); let mCam = null;

/* ---------- Avisos ---------- */
let tAv; function avisar(t, c = '') { const a = $('aviso'); a.textContent = t; a.className = 'si ' + c; clearTimeout(tAv); tAv = setTimeout(() => a.className = '', 2600 + t.length * 18); if (c === 'mal') Son.error(); }

/* ---------- Terreno ---------- */
let pMin = new Float32Array(NN).fill(1e9), pMapa = new Map();
function rehacerPistas() {
  pMin.fill(1e9); pMapa = new Map();
  for (const o of E.objs) if (o.api?.pista) o.api.pista.cel.forEach(l => l.forEach(([c, y]) => { if (c < 0) return; if (y < pMin[c]) pMin[c] = y; let a = pMapa.get(c); if (!a) pMapa.set(c, a = []); if (!a.some(q => q[1] === o.id && Math.abs(q[0] - y) < .5)) a.push([y, o.id]); }));
}
const sueloPara = id => (c, y) => {
  if (E.cam[c] && y < 4.5) return 'Ahí abajo hay un camino: pasá más alto';
  const o = E.suelo[c];
  if (o) { if (o.id === id) { if (y < 7) return 'Choca con la estación'; } else if (o.def.deco) { if (y < o.def.alto + 1) return 'Choca con: ' + o.def.n; } else if (!(o.def.puesto && y > 7)) return 'Choca con: ' + o.def.n; }
  const p = pMapa.get(c); if (p) for (const [h, i] of p) if (i !== id && Math.abs(h - y) < 3.4) return 'Choca con otra montaña rusa';
  return null;
};
const pisable = (x, z) => { const c = idCelda(x, z); return c >= 0 && !E.cam[c] && !(E.suelo[c] && !E.suelo[c].def.deco); };
function motivoLugar(t, x, z, r) {
  const [w, h] = dims(t, r), d = DEFS[t]; if (x < 0 || z < 0 || x + w > N || z + h > N) return 'Se sale del terreno';
  for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) { const c = j * N + i; if (E.cam[c]) return 'Ahí hay un camino'; if (E.suelo[c]) return 'Ahí ya hay algo: ' + E.suelo[c].def.n; if (pMin[c] < (d.deco ? d.alto + 1 : d.puesto ? 7 : 1e8)) return 'Ahí pasa una montaña rusa'; }
  if (REC[t]) { const [a, b] = centro(t, x, z, r), p = new Pista(a, b, r, sueloPara(-1)); for (const q of aPiezas(REC[t])) { const m = p.motivo(q); if (m) return m; p.poner(q, true); } }
  return null;
}
const conPlata = n => E.libre || E.plata >= n;
function cobrar(n) { if (!E.libre) E.plata += n; }

function colocar(t, x, z, r, ex = {}) {
  const d = DEFS[t], o = { id: ++ultId, t, def: d, x, z, r, st: 'espera', tt: 0, cola: [], occ: [], ganado: 0, viajes: 0, acc: [], campo: null }; [o.w, o.h] = dims(t, r);
  const [a, b] = centro(t, x, z, r); o.cx = a; o.cz = b; E.objs.push(o);
  for (let j = z; j < z + o.h; j++) for (let i = x; i < x + o.w; i++) E.suelo[j * N + i] = o;
  if (d.rusa) {
    const p = new Pista(a, b, r, sueloPara(o.id)); for (const q of aPiezas(ex.p ?? REC[t] ?? '')) p.poner(q, true);
    o.color = ex.c ?? (t === 'rusa2' ? C.naranja : t === 'rusa1' ? C.verde : C.rojo); o.api = crearRusa(p, r, a, b, o.color, pisable); o.emo = d.emo; o.nom = ex.nom || (t === 'rusa' ? 'Mi montaña rusa' : ''); o.gasto = d.$ + (t === 'rusa' ? p.ps.reduce((a, q) => a + precioPieza(q), 0) : 0); if (p.cerrada) medirRusa(o); rehacerPistas();
    o.api.alCadena = () => { if (J && J.o === o) Son.cadena(); };
  } else if (!d.deco) { o.api = d.crear(); o.api.g.position.set(a, .02, b); o.api.g.rotation.y = r * PI / 2; o.emo = d.emo; if (o.api.manejable) o.api.alGolpe = v => { if (J && J.o === o) { Son.choque(); sacudon = Math.min(.5, v * .09); } }; }
  if (o.api) { o.api.g.traverse(m => m.userData.o = o); raiz.add(o.api.g); o.occ = o.api.seats.map(() => null); }
  o.precio = ex.pr ?? d.precio ?? Math.round((o.emo || 0) * 8 / 5) * 5; return o;
}
const nomDe = o => o.nom || o.def.n;
function medirRusa(o) { const s = o.api.pista.simular(); o.med = s; o.emo = Math.round(emocionRusa(s) * 10) / 10; }
function quitar(o) {
  if (J && J.o === o) return; for (const g of [...o.cola, ...o.occ]) if (g && g !== 'yo') { g.e = 'anda'; g.o = null; g.c = o.acc[0] ?? ENT[0]; g.x = cx(g.c); g.z = cz(g.c); g.sig = null; } for (const g of E.gente) if (g.o === o) { g.o = null; if (g.e !== 'sale') g.e = 'anda'; }
  E.objs.splice(E.objs.indexOf(o), 1); for (let i = 0; i < NN; i++) if (E.suelo[i] === o) E.suelo[i] = null; if (o.api) liberar(o.api.g); if (o.def.rusa) rehacerPistas(); if (sel === o) cerrarFicha();
}

/* ---------- Caminos y rutas ---------- */
function difundir(ini) { const f = new Int16Array(NN).fill(-1), q = []; for (const c of ini) if (E.cam[c] && f[c] < 0) { f[c] = 0; q.push(c); } for (let i = 0; i < q.length; i++) { const c = q[i]; for (const v of vecinos(c)) if (E.cam[v] && f[v] < 0) { f[v] = f[c] + 1; q.push(v); } } return f; }
function vecinos(c) { const x = c % N, r = []; if (x) r.push(c - 1); if (x < N - 1) r.push(c + 1); if (c >= N) r.push(c - N); if (c < NN - N) r.push(c + N); return r; }
let salida = null, sucio = true;
function rehacerCaminos() {
  sucio = false; if (mCam) liberar(mCam); const l = new Lote();
  for (let c = 0; c < NN; c++) if (E.cam[c]) {
    const x = cx(c), z = cz(c), i = c % N, j = c / N | 0; l.caja(T, .1, T, x, .05, z, (i + j) % 2 ? 0xf2d9a8 : 0xeaca92);
    for (const [u, v] of [[-1, -1], [1, 1]]) l.caja(1.9, .012, 1.9, x + u, .104, z + v, (i + j) % 2 ? 0xe6c58a : 0xf0d6a2);
    for (const [d, a, b, ry] of [[-1, -1.9, 0, 1], [1, 1.9, 0, 1], [-N, 0, -1.9, 0], [N, 0, 1.9, 0]]) { const fu = d === -1 ? i === 0 : d === 1 ? i === N - 1 : false, q = c + d, borde = fu || q < 0 || !(E.cam[q] || (E.suelo[q] && !E.suelo[q].def.deco)); if (borde && !(c >= NN - N && d === N)) l.caja(ry ? .2 : T, .2, ry ? T : .2, x + a, .1, z + b, 0xffffff); }
  }
  mCam = new THREE.Mesh(l.geometria(), MAT.solido); mCam.receiveShadow = true; esc.add(mCam);
  salida = difundir(ENT);
  for (const o of E.objs) if (!o.def.deco) { const s = new Set(); for (let i = o.x; i < o.x + o.w; i++) { if (o.z) s.add((o.z - 1) * N + i); if (o.z + o.h < N) s.add((o.z + o.h) * N + i); } for (let j = o.z; j < o.z + o.h; j++) { if (o.x) s.add(j * N + o.x - 1); if (o.x + o.w < N) s.add(j * N + o.x + o.w); } o.acc = [...s].filter(c => E.cam[c]); o.campo = difundir(o.acc); o.conect = o.acc.some(c => salida[c] >= 0) && (!o.api.pista || o.api.pista.cerrada); }
  rehacerDeco();
}
const geoDeco = {};
function rehacerDeco() {
  for (const m of [...capaDeco.children]) { capaDeco.remove(m); m.dispose?.(); if (m.isPoints) m.geometry.dispose(); }
  const por = {}; for (const o of E.objs) if (o.def.deco) (por[o.t] ||= []).push(o);
  for (const t in por) {
    const g = geoDeco[t] ||= (() => { const l = new Lote(); DECO[t](l); return [l.geometria(), l.luces(0), l.luces(1)]; })(), L = por[t], ms = L.map(o => new M4().makeRotationY(o.r * PI / 2 + (['banco', 'farol'].includes(t) ? 0 : (o.x * 7 + o.z * 13) % 6)).scale(new V3(1, 1, 1).multiplyScalar(DEFS[t].alto > 5 && t !== 'farol' ? .85 + ((o.x * 31 + o.z * 17) % 10) * .04 : 1)).setPosition(o.cx, 0, o.cz));
    const ins = (geo, mat, som) => { const m = new THREE.InstancedMesh(geo, mat, L.length); ms.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = m.receiveShadow = som; m.frustumCulled = false; capaDeco.add(m); };
    ins(g[0], MAT.solido, true);
    for (const k of [0, 1]) if (g[k + 1]) { ins(g[k + 1][0], MAT.foco[k], false); const a = g[k + 1][1].attributes, p = [], c = []; for (const q of ms) for (let i = 0; i < a.position.count; i++) { _v.fromBufferAttribute(a.position, i).applyMatrix4(q); p.push(_v.x, _v.y, _v.z); c.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); } const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const pt = new THREE.Points(h, MAT.halo[k]); pt.frustumCulled = false; capaDeco.add(pt); }
    if (t === 'farol') { const pl = geoBase('charco', () => new THREE.PlaneGeometry(13, 13).rotateX(-PI / 2)); ms.forEach(q => q.elements[13] = .16); ins(pl, MAT.charco, false); ms.forEach(q => q.elements[13] = 0); }
  }
}

/* ---------- Visitantes ---------- */
function nuevoVisitante(c) {
  const g = { ...pintaPersona(), c, x: cx(c) + azar(-1, 1), z: c >= NN - N ? MEDIO + azar(2, 9) : cz(c), ox: azar(-1.35, 1.35), oz: azar(-1.35, 1.35), yaw: PI, e: 'anda', o: null, sig: null, hambre: azar(10, 45), pis: azar(5, 40), fel: azar(58, 78), t: 0, max: azar(170, 380), ult: 0, v: azar(1.5, 2.3), f: azar(6), esp: 0, alt: azar(.94, 1.1), sc: 0 };
  E.gente.push(g); return g;
}
function decidir(g) {
  const ok = o => o.conect && o.campo[g.c] >= 0, ps = E.objs.filter(o => o.def.puesto && ok(o)); g.sc = 0;
  if (g.t > g.max || g.fel < 14) { g.e = 'sale'; g.o = null; return; }
  const quiere = k => { const l = ps.filter(o => o.def.puesto === k && o.precio <= (k === 'pis' ? 12 : 45)); return l.length ? l.sort((a, b) => a.campo[g.c] - b.campo[g.c])[Math.random() * Math.min(2, l.length) | 0] : null; };
  if (g.pis > 68) { const o = quiere('pis'); if (o) return g.o = o; g.fel -= 6; } if (g.hambre > 62) { const o = quiere('hambre'); if (o) return g.o = o; g.fel -= 4; }
  const js = E.objs.filter(o => !o.def.puesto && !o.def.deco && ok(o) && o.id !== g.ult && o.cola.length < o.api.seats.length * 1.5 && !(o.t === 'rusa' && Ed && Ed.o === o)); if (!js.length) return;
  const o = elegir(js); if (o.precio > o.emo * azar(10, 17)) { g.fel -= 2; return; } g.o = o;
}
function moverVisitante(g, dt) {
  g.t += dt; g.hambre += dt * .32; g.pis += dt * .25;
  if (g.e === 'sube') return true;
  if (g.e === 'cola') { g.esp += dt; g.fel -= dt * .12; if (g.esp > 75) { g.o.cola.splice(g.o.cola.indexOf(g), 1); g.fel -= 8; g.e = 'anda'; g.o = null; } return true; }
  if (g.e === 'compra') { g.esp -= dt; if (g.esp <= 0) { const o = g.o; o.ganado += o.precio; cobrar(o.precio); o.viajes++; if (o.def.puesto === 'pis') g.pis = 0; else { g.hambre = 0; g.pis += 15; } g.fel = Math.min(100, g.fel + 7); g.e = 'anda'; g.o = null; } return true; }
  if (g.sig === null) {
    if (!E.cam[g.c]) { const v = vecinos(g.c).find(c => E.cam[c]); if (v === undefined) return false; g.c = v; }
    if (!g.o && g.e === 'anda' && (g.sc -= 1) < 0) { decidir(g); if (!g.o) g.sc = 4; }
    const f = g.e === 'sale' ? salida : g.o && g.o.campo;
    if (f && f[g.c] < 0) { if (g.e === 'sale') return false; g.o = null; }
    else if (f && f[g.c] === 0) {
      if (g.e === 'sale') { g.sig = -1; g.tx = azar(-3, 3); g.tz = MEDIO + 12; }
      else if (g.o.def.puesto) { g.e = 'compra'; g.esp = azar(2, 4); mirar(g, g.o); return true; }
      else { g.e = 'cola'; g.esp = 0; g.o.cola.push(g); mirar(g, g.o); return true; }
    } else {
      let v = vecinos(g.c).filter(c => E.cam[c]); if (f) v = v.filter(c => f[c] === f[g.c] - 1); else if (v.length > 1) v = v.filter(c => c !== g.ant); if (!v.length) { g.sig = g.c; } else g.sig = elegir(v);
    }
    if (g.sig >= 0 && g.sig !== null) { g.tx = cx(g.sig) + g.ox; g.tz = cz(g.sig) + g.oz; }
    if (g.sig === null) return true;
  }
  const dx = g.tx - g.x, dz = g.tz - g.z, d = Math.hypot(dx, dz), p = g.v * dt;
  if (d <= p) { g.x = g.tx; g.z = g.tz; if (g.sig === -1) return false; g.ant = g.c; g.c = g.sig; g.sig = null; }
  else { g.x += dx / d * p; g.z += dz / d * p; g.f += p * 3.6; const y = Math.atan2(-dx, -dz), q = y - g.yaw; g.yaw += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 8); } return true;
}
function mirar(g, o) { g.yaw = Math.atan2(-(o.cx - g.x), -(o.cz - g.z)); }

/* ---------- Funcionamiento de los juegos ---------- */
function arrancar(o) {
  const libres = o.occ.map((g, i) => g ? -1 : i).filter(i => i >= 0).sort(() => Math.random() - .5);
  while (o.cola.length && libres.length) { const g = o.cola.shift(); g.e = 'sube'; g.esp = 0; o.occ[libres.pop()] = g; o.ganado += o.precio; cobrar(o.precio); }
  o.st = 'anda'; o.tt = 0; o.viajes++; o.api.salir?.();
}
function terminar(o) {
  o.st = 'espera'; o.tt = 0; if (!o.api.propio) o.api.step(0, 0, 0);
  o.occ.forEach((g, i) => { if (!g || g === 'yo') return; o.occ[i] = null; const c = o.acc.length ? elegir(o.acc) : ENT[0]; g.c = c; g.x = cx(c) + g.ox; g.z = cz(c) + g.oz; g.e = 'anda'; g.o = null; g.sig = null; g.ult = o.id; g.fel = Math.min(100, g.fel + 4 + o.emo * 1.6 - Math.max(0, o.precio - o.emo * 9) * .15); });
}
function andar(o, dt) {
  if (o.st === 'espera') { if (J && J.o === o) return; if (o.cola.length) { o.tt += dt; if (o.tt > 7 || o.cola.length >= o.occ.length) arrancar(o); } return; }
  o.tt += dt;
  if (o.api.propio) { o.api.step(dt); if (o.api.marcha.llego) { terminar(o); if (J && J.o === o) finViaje(); } return; }
  const D = o.def.dur, r = Math.min(6, D * .18), e = suave(Math.min(o.tt / r, (D - o.tt) / r)); o.api.step(dt, e, o.tt); o.e = e;
  if (o.tt >= D) { terminar(o); if (J && J.o === o) finViaje(); }
}

/* ---------- Subirse ---------- */
let J = null, sacudon = 0;
// en la vuelta al mundo se mira hacia afuera, no al de enfrente
const frente = () => J.o.t === 'vuelta' && !J.afuera ? (J.as & 1 ? -1.75 : 1.75) : 0;
const mira = { yaw: 0, pit: 0, q: 0 }, teclas = {}, joy = { x: 0, y: 0 };
function fundido(f) { if ($('negro').classList.contains('si')) return; $('negro').classList.add('si'); setTimeout(() => { f(); $('negro').classList.remove('si'); }, 290); }
// corre la imagen para que el panel del editor no tape la pista
function encuadre() { if (modo !== 'riel') return cam.clearViewOffset(); ancho <= 700 ? cam.setViewOffset(ancho, alto, 0, alto * .14, ancho, alto) : cam.setViewOffset(ancho, alto, 175, 0, ancho, alto); }
function ponerModo(m) { modo = m; encuadre(); document.body.className = m; $('paseo').hidden = m !== 'caminar' && !(m === 'subido' && J && J.o.api.manejable); $('bSalirPaseo').hidden = m !== 'caminar'; $('bSubirA').hidden = true; $('viaje').hidden = m !== 'subido'; $('riel').hidden = m !== 'riel'; $('menu').hidden = true; $('aviso').className = ''; rejilla.visible = false; joy.x = joy.y = 0; if (m !== 'constr') { soltar(); cerrarFicha(); } }
function subir(o) {
  if (o.api.pista && !o.api.pista.cerrada) return; Son.iniciar();
  fundido(() => { const de = modo === 'caminar' ? 'caminar' : 'constr'; J = { o, as: o.def.rusa ? 1 : 0, afuera: false, de, max: 0, gMax: 0, gMin: 9, hMax: 0 }; ponerModo('subido'); salirYo(); });
}
function salirYo() {
  const o = J.o, a = o.api; if (o.st === 'anda') terminar(o); o.occ = o.occ.map(g => g === 'yo' ? null : g); J.as %= o.occ.length; o.occ[J.as] = 'yo';
  let lug = Math.round(o.occ.length * .6); for (const g of E.gente) if (lug > 0 && g.e === 'anda' && g.c >= 0) { g.e = 'sube'; g.o = o; const i = o.occ.indexOf(null); if (i < 0) break; const k = o.occ.map((q, j) => q ? -1 : j).filter(j => j >= 0); o.occ[elegir(k)] = g; lug--; }
  arrancar(o); if (a.manejable) { a.piloto = J.as; a.golpes = 0; } J.pp = null; J.max = J.gMax = J.hMax = 0; J.gMin = 9; mira.pit = 0; mira.yaw = frente(); J.g = 1; $('fin').hidden = true; $('vBot').hidden = false;
  $('vTip').textContent = a.manejable ? 'Manejá con la palanca o con WASD. ¡A chocar!' : 'Arrastrá para mirar alrededor'; $('vTip').style.opacity = 1; setTimeout(() => $('vTip').style.opacity = 0, 5000);
  E.subidas[o.t] = (E.subidas[o.t] || 0) + 1; if (noche > .5) E.nocheSubida = true;
}
function finViaje() {
  if (J.o.api.manejable) J.o.api.piloto = -1; $('vBot').hidden = true; const f = $('fin'), n = x => x.toFixed(1).replace('.', ',');
  f.innerHTML = `<h2>${esc_(nomDe(J.o))}</h2><dl><dt>Velocidad máxima</dt><dd>${Math.round(J.max * 3.6)} km/h</dd><dt>Altura máxima</dt><dd>${Math.round(J.hMax)} m</dd>` + (J.o.api.manejable ? `<dt>Choques</dt><dd>${J.o.api.golpes}</dd>` : `<dt>Fuerza máxima</dt><dd>${n(J.gMax)} G</dd><dt>Fuerza mínima</dt><dd>${n(J.gMin)} G</dd>`) + `</dl><div class="fila"><button class="pri" id="fOtra">Otra vuelta</button><button id="fBajar">Bajarme</button></div>`;
  f.hidden = false; $('fOtra').onclick = () => { Son.clic(); salirYo(); }; $('fBajar').onclick = bajar;
}
function bajar() {
  if (!J) return; fundido(() => { const o = J.o, de = J.de; if (o.api.manejable) o.api.piloto = -1; o.occ = o.occ.map(g => g === 'yo' ? null : g); J = null; cam.up.set(0, 1, 0);
    if (de === 'caminar') { const c = o.acc[0] ?? ENT[0]; YO.x = cx(c); YO.z = cz(c); YO.yaw = Math.atan2(-(o.cx - YO.x), -(o.cz - YO.z)); YO.pit = .1; ponerModo('caminar'); } else ponerModo('constr'); verMeta(); });
}
const _sm = new M4(), _sq = new THREE.Quaternion(), _sp = new V3(), _ss = new V3(), _ojo = new V3(), _up = new V3(), _lq = new THREE.Quaternion(), _le = new THREE.Euler(0, 0, 0, 'YXZ');
function camaraViaje(dt) {
  const a = J.o.api.seats[J.as]; a.matrixWorld.decompose(_sp, _sq, _ss); _up.set(0, 1, 0).applyQuaternion(_sq); _ojo.copy(_sp).addScaledVector(_up, .82);
  if (dt > 0) { // velocidad y G medidas sobre el asiento
    if (J.pp) { const v = new V3().subVectors(_ojo, J.pp).divideScalar(dt); J.hi ||= []; if (J.vv) { const ac = new V3().subVectors(v, J.vv).divideScalar((dt + J.pdt) / 2); ac.y += 9.8; J.g += (clamp(ac.dot(_up) / 9.8, -4, 9) - J.g) * Math.min(1, dt * 7); } J.vv = v; J.pdt = dt; J.v = v.length(); if (J.o.st === 'anda' && J.o.tt > .5) { J.max = Math.max(J.max, J.v); J.gMax = Math.max(J.gMax, J.g); J.gMin = Math.min(J.gMin, J.g); J.hMax = Math.max(J.hMax, _sp.y); } } else { J.vv = null; J.v = 0; }
    (J.pp ||= new V3()).copy(_ojo);
  }
  const v = J.v || 0; mira.q += dt; if (mira.q > 3.5 && !ptrs.size && !J.afuera) { const k = Math.exp(-dt * 1.6); const f = frente(); mira.yaw = f + (mira.yaw - f) * k; mira.pit *= k; }
  if (J.afuera) { const mn = J.o.api.manejable, d = J.dist || (mn ? 6 : 17), y = mira.yaw + .8, p = clamp(-mira.pit + (mn ? .22 : .35), -.1, 1.4); cam.position.set(_sp.x + Math.sin(y) * Math.cos(p) * d, Math.max(.6, _sp.y + Math.sin(p) * d), _sp.z + Math.cos(y) * Math.cos(p) * d); cam.up.set(0, 1, 0); cam.lookAt(_sp); fov(58); }
  else { cam.position.copy(_ojo); _lq.setFromEuler(_le.set(mira.pit - (J.o.api.manejable ? .12 : 0), mira.yaw, 0)); cam.quaternion.copy(_sq).multiply(_lq); if (!REDUCIDO) { const s = sacudon + (J.o.def.rusa ? v * .0007 : 0); cam.position.x += azar(-s, s) * .3; cam.position.y += azar(-s, s) * .3; } sacudon *= Math.exp(-dt * 9); fov(REDUCIDO ? 74 : 74 + Math.min(16, v * .6)); }
  if ((J.ct = (J.ct || 0) + dt) > .09) { J.ct = 0; $('iVel').textContent = Math.round(v * 3.6); $('iG').textContent = J.g.toFixed(1).replace('.', ','); $('iAlt').textContent = Math.max(0, Math.round(_sp.y)); }
}
function fov(f) { const k = ancho < alto ? 1.16 : 1; if (Math.abs(cam.fov - f * k) > .05) { cam.fov += (f * k - cam.fov) * .15; cam.updateProjectionMatrix(); } }

/* ---------- Caminar ---------- */
const YO = { x: 0, z: 66, yaw: 0, pit: 0, paso: 0 }; let cerca = null;
function caminar(dt) {
  let fx = joy.x + (teclas.d || teclas.arrowright ? 1 : 0) - (teclas.a || teclas.arrowleft ? 1 : 0), fy = joy.y + (teclas.w || teclas.arrowup ? 1 : 0) - (teclas.s || teclas.arrowdown ? 1 : 0); const l = Math.hypot(fx, fy); if (l > 1) { fx /= l; fy /= l; }
  const v = (teclas.shift ? 9 : 5.2) * dt, s = Math.sin(YO.yaw), c = Math.cos(YO.yaw), mx = (-s * fy + c * fx) * v, mz = (-c * fy - s * fx) * v;
  const libre = (x, z) => { if (Math.abs(x) > MEDIO - .5 || z < -MEDIO + .5 || z > MEDIO - .5) return Math.abs(x) < 3.5 && z > 0 && z < 84; for (const [a, b] of [[.45, 0], [-.45, 0], [0, .45], [0, -.45]]) { const q = idCelda(x + a, z + b), o = q >= 0 && E.suelo[q]; if (o && !o.def.deco) return false; } return true; };
  if (libre(YO.x + mx, YO.z)) YO.x += mx; if (libre(YO.x, YO.z + mz)) YO.z += mz; YO.paso += Math.hypot(mx, mz); cam.up.set(0, 1, 0);
  cam.position.set(YO.x, 1.72 + (REDUCIDO ? 0 : Math.abs(Math.sin(YO.paso * 1.7)) * .05), YO.z); cam.quaternion.setFromEuler(_le.set(YO.pit, YO.yaw, 0)); fov(66);
  let m = null, md = 5; for (const o of E.objs) if (!o.def.deco && !o.def.puesto && (!o.api.pista || o.api.pista.cerrada)) { const d = Math.hypot(Math.max(Math.abs(YO.x - o.cx) - o.w * 2, 0), Math.max(Math.abs(YO.z - o.cz) - o.h * 2, 0)); if (d < md) { md = d; m = o; } }
  if (m !== cerca || $('bSubirA').hidden === !!m) { cerca = m; $('bSubirA').hidden = !m; if (m) $('bSubirA').textContent = 'Subirme: ' + nomDe(m); }
}

/* ---------- Cámara de construcción ---------- */
const K = { x: 0, z: 20, d: 120, yaw: .5, pit: .72, X: 0, Z: 20, D: 120, Y: .5, P: .72 };
function camaraObra(dt) {
  const q = Math.min(1, dt * 10), v = K.d * .9 * dt, s = Math.sin(K.yaw), c = Math.cos(K.yaw);
  if (modo !== 'titulo' && !escribiendo() && !Ed?.prueba) { const fx = (teclas.d || teclas.arrowright ? 1 : 0) - (teclas.a || teclas.arrowleft ? 1 : 0), fz = (teclas.s || teclas.arrowdown ? 1 : 0) - (teclas.w || teclas.arrowup ? 1 : 0); K.X += (c * fx + s * fz) * v; K.Z += (-s * fx + c * fz) * v; if (teclas.q) K.Y -= dt * 1.6; if (teclas.e) K.Y += dt * 1.6; }
  K.X = clamp(K.X, -MEDIO, MEDIO); K.Z = clamp(K.Z, -MEDIO, MEDIO); K.D = clamp(K.D, 14, 210); K.P = clamp(K.P, .12, 1.45); K.x += (K.X - K.x) * q; K.z += (K.Z - K.z) * q; K.d += (K.D - K.d) * q; K.yaw += (K.Y - K.yaw) * q; K.pit += (K.P - K.pit) * q;
  const h = Math.cos(K.pit) * K.d, y0 = K.alt || 1; cam.up.set(0, 1, 0); cam.position.set(K.x + Math.sin(K.yaw) * h, y0 + Math.sin(K.pit) * K.d, K.z + Math.cos(K.yaw) * h); cam.lookAt(K.x, y0, K.z); fov(48);
}

/* ---------- Herramientas ---------- */
let H = null, fan = null; // H: {k:'camino'|'borrar'|'poner', t}
const mMarca = [0x35d05a, 0xe2261f].map(c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, depthWrite: false })), marca = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), mMarca[0]); marca.visible = false; marca.renderOrder = 3; esc.add(marca);
const rejilla = (() => { const p = []; for (let i = 0; i <= N; i++) { const u = i * T - MEDIO; p.push(u, .13, -MEDIO, u, .13, MEDIO, -MEDIO, .13, u, MEDIO, .13, u); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .33 })); m.visible = false; esc.add(m); return m; })();
const traza = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xffffff })); traza.visible = false; traza.frustumCulled = false; esc.add(traza);
const punta = new THREE.Mesh(new THREE.ConeGeometry(.9, 2.4, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc928 })); punta.visible = false; esc.add(punta);

function tomar(h) {
  soltar(); cerrarFicha(); H = h; rejilla.visible = true; verCats();
  if (h.k === 'poner' && !DEFS[h.t].deco) { const d = DEFS[h.t], g = d.rusa ? (() => { const q = new THREE.Group(); q.add(mallaEstacion(C.rojo)); return q; })() : d.crear().g; esc.add(g); const c = idCelda(K.X, K.Z); fan = { g, x: clamp((c % N) - (d.w >> 1), 0, N - d.w), z: clamp((c / N | 0) - (d.h >> 1), 0, N - d.h), r: 0 }; $('flot').hidden = false; $('flot').style.bottom = $('obra').offsetHeight + 8 + 'px'; moverFan(); }
  else if (h.k === 'poner') fan = { r: 0 };
}
function soltar() { if (fan?.g) liberar(fan.g); fan = null; H = null; $('flot').hidden = true; marca.visible = traza.visible = false; rejilla.visible = false; verCats(); }
function moverFan(c) {
  const t = H.t, [w, h] = dims(t, fan.r); if (c !== undefined && c >= 0) { fan.x = clamp(c % N - (w >> 1), 0, N - w); fan.z = clamp((c / N | 0) - (h >> 1), 0, N - h); }
  const [a, b] = centro(t, fan.x, fan.z, fan.r); fan.g.position.set(a, .1, b); fan.g.rotation.y = fan.r * PI / 2; fan.mal = motivoLugar(t, fan.x, fan.z, fan.r);
  marca.visible = true; marca.material = mMarca[fan.mal ? 1 : 0]; marca.position.set(a, .17, b); marca.scale.set(w * T, 1, h * T);
  if (REC[t]) { const p = new Pista(a, b, fan.r); for (const q of aPiezas(REC[t])) p.poner(q, true); traza.geometry.setFromPoints(p.P); traza.material.color.set(fan.mal ? 0xff3a30 : 0xffffff); traza.visible = true; }
}
function girar() { if (!fan) return; fan.r = (fan.r + 1) & 3; if (fan.g) moverFan((fan.z + (dims(H.t, fan.r ^ 1)[1] >> 1)) * N + fan.x + (dims(H.t, fan.r ^ 1)[0] >> 1)); Son.clic(); }
function construir() {
  const t = H.t, d = DEFS[t]; if (fan.mal) return avisar(fan.mal, 'mal'); if (!conPlata(d.$)) return avisar('No te alcanza la plata: cuesta ' + pesos(d.$), 'mal');
  cobrar(-d.$); const o = colocar(t, fan.x, fan.z, fan.r); o.gasto = d.$; sucio = true; Son.poner(); rehacerCaminos();
  if (t === 'rusa') { empezarRiel(o); return; } if (!d.puesto || !o.acc.length) { const s = !o.conect; soltar(); abrirFicha(o); if (s) avisar('Ahora unilo a la entrada con un camino para que llegue la gente'); } else moverFan(); verMeta(); guardar();
}
function pintar(c) {
  if (c < 0 || c === pintado) return; pintado = c; const o = E.suelo[c];
  if (H.k === 'camino') { if (E.cam[c]) return; if (o && !o.def.deco) return; if (pMin[c] < 4.5) return avisar('La montaña rusa pasa muy bajo acá', 'mal'); if (!conPlata(10)) return avisar('No te alcanza la plata', 'mal'); if (o) quitar(o); E.cam[c] = 1; cobrar(-10); sucio = true; Son.clic(); }
  else if (H.k === 'borrar') { if (ENT.includes(c)) return; if (E.cam[c]) { E.cam[c] = 0; sucio = true; Son.clic(); } else if (o?.def.deco) { quitar(o); cobrar(o.def.$ / 2); sucio = true; Son.clic(); } else if (o) { const q = o; avisarBorrar(q); } }
  else { const d = DEFS[H.t]; if (o || E.cam[c]) return; const m = motivoLugar(H.t, c % N, c / N | 0, 0); if (m) return avisar(m, 'mal'); if (!conPlata(d.$)) return avisar('No te alcanza la plata', 'mal'); cobrar(-d.$); colocar(H.t, c % N, c / N | 0, fan.r); sucio = true; Son.clic(); }
}
function avisarBorrar(o) { soltar(); abrirFicha(o); avisar('Para sacarlo, tocá Demoler'); }
let pintado = -1;

/* ---------- Editor de montaña rusa ---------- */
let Ed = null; // { o, i: riel elegido o -1 para sumar al final, orig: pista de antes de editar, nuevo }
const RI = { k: 'T', largo: 12, giro: 0, pend: 30, per: 0, auto: true, m: 'c', r: 6, lx: 20, lado: 1 }, CTRL = { rLargo: 'largo', rGiro: 'giro', rPend: 'pend', rPer: 'per', rRadio: 'r', rLx: 'lx' };
const fanR = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: .7 })); fanR.visible = false; fanR.frustumCulled = false; esc.add(fanR);
function piezaActual() {
  if (RI.k === 'O') return { k: 'O', r: RI.r, s: RI.lado }; if (RI.k === 'X') return { k: 'X', r: RI.lx, s: RI.lado };
  const h = RI.largo * Math.cos(RI.pend * RAD); return { k: 'T', h: red(h, 3), t: -RI.giro, y: red(RI.largo * Math.sin(RI.pend * RAD), 3), b: RI.auto ? peralteAuto() : -RI.per, m: RI.m };
}
const peralteAuto = () => { const h = RI.largo * Math.cos(RI.pend * RAD); return RI.giro ? -Math.sign(RI.giro) * Math.round(Math.min(50, 420 / (h / Math.abs(RI.giro * RAD)) * (RI.m === 'c' ? .4 : 1))) : 0; };
function leerPieza(p) { // pasa un riel ya puesto a los controles
  if (p.k === 'O') Object.assign(RI, { k: 'O', r: p.r || RL, lado: p.s || 1 }); else if (p.k === 'X') Object.assign(RI, { k: 'X', lx: p.r || 20, lado: p.s || 1 });
  else { let q = p; if (p.k !== 'T') { const recta = p.k === 'F'; q = { h: recta ? (p.g ? 8 : 4) : RC * PI / 2, t: recta ? 0 : p.k === 'L' ? 90 : -90, y: DH[p.g || 0], b: recta ? 0 : (p.k === 'L' ? 1 : -1) * (p.g > 0 ? 18 : 49), m: p.g > 0 ? 'c' : 'n' }; } Object.assign(RI, { k: 'T', largo: Math.round(Math.hypot(q.h, q.y)), giro: Math.round(-q.t), pend: Math.round(Math.atan2(q.y, q.h) / RAD), per: Math.round(-q.b), auto: false, m: q.m === 'u' ? 'n' : q.m }); }
}
function empezarRiel(o) {
  const P = o.api.pista; soltar(); cerrarFicha(); if (o.st === 'anda') terminar(o); for (const g of o.cola.splice(0)) { g.e = 'anda'; g.o = null; g.sig = null; }
  Ed = { o, i: -1, orig: P.ps.length ? [...P.ps] : null, gasto0: o.gasto, antes: [] }; const ps = [...P.ps]; while (ps.length && ps[ps.length - 1].m === 'u') ps.pop(); if (ps.length !== P.ps.length) cambiar(ps, true); Ed.antes = [];
  o.api.marcha.llego = true; o.api.marcha.s = PARADA; ponerModo('riel'); K.Y = o.r * PI / 2 + .75; K.P = .6; $('rNom').value = o.nom || o.def.n; if (!ps.length) Object.assign(RI, { k: 'T', largo: 12, giro: 0, pend: 30, auto: true, m: 'c' }); verRiel(true); avisar(ps.length ? 'Seguí desde la punta, o usá las flechas para corregir un riel' : 'Mové los controles y mirá el riel verde. Cuando te guste, tocá Poner.');
}
/* Cambia la lista entera de rieles y ajusta la plata; devuelve el motivo si no se puede */
function cambiar(ps, sinPlata) {
  const o = Ed.o, P = o.api.pista, ant = [...P.ps], suma = l => l.reduce((a, p) => a + precioPieza(p), 0), c = suma(ps) - suma(ant); if (!sinPlata && c > 0 && !conPlata(c)) return 'No te alcanza la plata: cuesta ' + pesos(c);
  const m = P.rehacer(ps); if (m) return m; cobrar(-c); o.gasto += c; Ed.antes.push(ant); if (Ed.antes.length > 60) Ed.antes.shift(); return null;
}
function verControles() {
  const t = RI.k; for (const b of $('rTipo').children) b.classList.toggle('on', b.dataset.k === t); $('rT').hidden = t !== 'T'; $('rO').hidden = t !== 'O'; $('rX').hidden = t !== 'X'; $('rLado').hidden = t === 'T';
  for (const b of $('rModo').children) b.classList.toggle('on', b.dataset.m === RI.m); for (const b of $('rLado').children) b.classList.toggle('on', +b.dataset.s === RI.lado); $('rAuto').classList.toggle('on', RI.auto); if (RI.auto) RI.per = -peralteAuto() || 0;
  for (const i in CTRL) $(i).value = RI[CTRL[i]]; const l = (v, a, b) => v ? `${Math.abs(v)}° ${v > 0 ? a : b}` : 'nada';
  $('oLargo').textContent = RI.largo + ' m'; $('oGiro').textContent = l(RI.giro, 'derecha', 'izquierda'); $('oPend').textContent = RI.pend ? l(RI.pend, 'sube', 'baja') : 'plano'; $('oPer').textContent = l(RI.per, 'derecha', 'izquierda'); $('oRadio').textContent = Math.round(RI.r * 2) + ' m de alto'; $('oLx').textContent = RI.lx + ' m';
}
function verRiel(mover) {
  const o = Ed.o, P = o.api.pista; if (mover !== 0) { o.api.redibujar(); rehacerPistas(); Ed.med = P.ps.length ? P.simular() : null; }
  const ed = Ed.i >= 0, n = P.ps.length, des = ed ? P.tr[Ed.i].fin : P.fin, p = piezaActual(), tr = ed ? P.tr[Ed.i + 1] : trazar(des, p), b0 = ed || !n ? 0 : (P.tr[n].pts.at(-1).b || 0);
  Ed.mal = ed || P.cerrada ? null : P.motivoLibre(p, tr); fanR.geometry.dispose(); fanR.geometry = mallaFantasma(tr, b0); fanR.material.color.set(ed ? 0xffc928 : Ed.mal ? 0xff3a30 : 0x3dff74); fanR.material.depthTest = !ed; fanR.visible = ed || !P.cerrada;
  const f = ed ? tr.pts[tr.pts.length >> 1] : tr.fin; if (mover) { K.X = f.x; K.Z = f.z; K.alt = f.y * .6; if (!Ed.visto) { K.D = 62; Ed.visto = true; } }
  punta.visible = !P.cerrada && !ed; const dd = dirDe(tr.fin.d); punta.position.set(tr.fin.x + dd[0] * 1.6, tr.fin.y + .2, tr.fin.z + dd[1] * 1.6); punta.rotation.y = tr.fin.d * PI / 2;
  const s = Ed.med; $('rInfo').textContent = `${Math.round((s?.v || 0) * 3.6)} km/h en la punta · ${Math.round(P.fin.y)} m de alto`; $('rCual').textContent = ed ? `Riel ${Ed.i + 1} de ${n}` : `Riel nuevo (${n} puestos)`;
  const av = Ed.mal || (s && s.corto >= 0 ? `El tren no llega a subir el riel ${s.corto + 1}: ponele cadena o impulso` : s && s.lento >= 0 ? `El tren pasa casi parado por el riel ${s.lento + 1}: necesita más velocidad antes` : ''); $('rAviso').textContent = av; $('rAviso').hidden = !av;
  $('rPoner').hidden = ed || P.cerrada; $('rPoner').textContent = RI.k === 'O' ? 'Poner loop' : RI.k === 'X' ? 'Poner tirabuzón' : 'Poner riel'; $('rBorrar').hidden = $('rMeter').hidden = !ed; $('rSacar').disabled = !Ed.antes.length; $('rAnt').disabled = !n || Ed.i === 0; $('rSig').disabled = !ed; $('rProbar').disabled = !n; $('rProbar').textContent = Ed.prueba ? 'Parar' : 'Probar tren';
  $('rCompletar').textContent = P.cerrada ? 'Listo' : 'Unir con la estación'; for (const b of $('rCol').children) b.classList.toggle('on', +b.dataset.c === o.color); verControles();
}
function tocado() { // se movió un control
  if (Ed.i < 0) return verRiel(0); const P = Ed.o.api.pista, ps = [...P.ps]; while (ps.length > Ed.i + 1 && ps[ps.length - 1].m === 'u') ps.pop(); const viejo = ps[Ed.i]; ps[Ed.i] = piezaActual(); const m = cambiar(ps); if (m) { leerPieza(viejo); avisar(m, 'mal'); } verRiel(false);
}
function ponerRiel() { const P = Ed.o.api.pista, m = Ed.mal || cambiar([...P.ps, piezaActual()]); if (m) return avisar(m, 'mal'); Son.poner(); if (RI.k !== 'T') { Object.assign(RI, { k: 'T', largo: 8, giro: 0, pend: 0, auto: true, m: 'n' }); } verRiel(true); guardar(); }
function elegirRiel(i) { const ps = Ed.o.api.pista.ps; if (i >= ps.length || i < 0) { Ed.i = -1; Object.assign(RI, { k: 'T', giro: 0, auto: true }); } else { Ed.i = i; leerPieza(ps[i]); } Son.clic(); verRiel(true); }
function pararPrueba() { if (!Ed?.prueba) return; const a = Ed.o.api; Ed.prueba = false; a.marcha.llego = true; a.marcha.s = PARADA; a.marcha.v = 0; a.ubicar(); verRiel(true); }
function probarPaso(dt) { const a = Ed.o.api, M = a.marcha, P = a.pista; a.step(dt); const m = a.seats[4].matrixWorld.elements; K.X = m[12]; K.Z = m[14]; K.alt = m[13]; $('rInfo').textContent = `${Math.round(M.v * 3.6)} km/h · ${Math.round(m[13])} m de alto`; if (M.llego || (!P.cerrada && M.s >= P.largo - .4)) { const c = P.cerrada; pararPrueba(); avisar(c ? 'El tren dio la vuelta completa' : 'Hasta ahí llega la pista por ahora'); } }
function salirRiel() { const o = Ed.o; pararPrueba(); o.nom = $('rNom').value.trim() || o.def.n; Ed = null; punta.visible = fanR.visible = false; K.alt = 1; K.D = 90; ponerModo('constr'); sucio = true; rehacerCaminos(); return o; }
function terminarRiel() { const o = Ed.o; medirRusa(o); if (!Ed.orig) o.precio = Math.round(o.emo * 8 / 5) * 5; salirRiel(); Son.premio(); abrirFicha(o); avisar('¡Circuito cerrado! Ya te podés subir', 'bien'); verMeta(); guardar(); }
function tirarRiel() { const o = Ed.o; pararPrueba(); if (Ed.orig) { cambiar(Ed.orig, true); o.api.redibujar(); rehacerPistas(); salirRiel(); } else { cobrar(o.gasto); salirRiel(); quitar(o); sucio = true; } guardar(); }

/* ---------- Ficha ---------- */
function abrirFicha(o) { if (o.def.deco) return; sel = o; $('ficha').hidden = false; verFicha(true); }
function cerrarFicha() { sel = null; $('ficha').hidden = true; }
function verFicha(todo) {
  const o = sel; if (!o) return; if (todo) {
    const j = !o.def.puesto; $('ficha').innerHTML = `<h2>${esc_(nomDe(o))}</h2><div class="alerta" id="fAl">Sin camino hasta la entrada: los visitantes no pueden llegar.</div>${j && !(o.api.pista && !o.api.pista.cerrada) ? '<button class="pri grande" id="fSub">Subirme</button>' : ''}${o.def.rusa ? `<button class="grande" id="fEd" style="margin-top:8px">${o.api.pista.cerrada ? 'Editar la pista' : 'Seguir armando la pista'}</button>` : ''}<dl style="margin-top:12px"><dt>${j ? 'Viajes' : 'Clientes'}</dt><dd id="fV"></dd><dt>Ganado</dt><dd id="fG"></dd>${j ? `<dt>En la fila</dt><dd id="fC"></dd><dt>Emoción</dt><dd>${String(o.emo).replace('.', ',')} de 10</dd>` : ''}${o.med ? `<dt>Velocidad máxima</dt><dd>${Math.round(o.med.vMax * 3.6)} km/h</dd><dt>Altura</dt><dd>${Math.round(o.med.h)} m</dd><dt>Largo</dt><dd>${Math.round(o.med.largo)} m</dd>` : ''}</dl><div class="precio"><span>${j ? 'Entrada' : 'Precio'}</span><button id="fMe" aria-label="Bajar precio">−</button><b id="fP"></b><button id="fMa" aria-label="Subir precio">+</button></div><div class="fila"><button id="fDe">Demoler</button><button id="fCe">Cerrar</button></div>`;
    if ($('fSub')) $('fSub').onclick = () => subir(o); if ($('fEd')) $('fEd').onclick = () => empezarRiel(o); const pr = d => { o.precio = clamp(o.precio + d, 0, 300); Son.clic(); verFicha(); guardar(); }; $('fMe').onclick = () => pr(j ? -5 : -1); $('fMa').onclick = () => pr(j ? 5 : 1); $('fCe').onclick = cerrarFicha; let seg = false;
    $('fDe').onclick = e => { if (!seg) { seg = true; e.target.textContent = '¿Seguro?'; return; } const g = (o.gasto || o.def.$) / 2; quitar(o); cobrar(g); sucio = true; cerrarFicha(); avisar('Demolido. Recuperaste ' + pesos(g)); guardar(); };
  }
  $('fV').textContent = o.viajes; $('fG').textContent = pesos(o.ganado); if ($('fC')) $('fC').textContent = o.cola.length; $('fP').textContent = pesos(o.precio); $('fAl').hidden = !!o.conect; if (o.api.pista && !o.api.pista.cerrada) $('fAl').textContent = 'La pista está sin terminar.'; else if (o.med && (o.med.corto >= 0 || o.med.lento >= 0)) { $('fAl').hidden = false; $('fAl').textContent = (o.conect ? '' : 'Falta unirla con un camino. ') + 'El tren pasa muy lento en una parte: editá la pista y sumale impulso o altura.'; }
}

/* ---------- Objetivos ---------- */
const juegos = () => E.objs.filter(o => !o.def.deco && !o.def.puesto);
const METAS = [
  ['Poné tu primer juego y unilo a la entrada', 500, () => juegos().some(o => o.conect)], ['Subite a un juego', 500, () => Object.keys(E.subidas).length > 0],
  ['Poné un puesto de comida y un baño', 800, () => ['hambre', 'pis'].every(k => E.objs.some(o => o.def.puesto === k && o.conect))], ['Armá tu propia montaña rusa', 3000, () => E.objs.some(o => o.t === 'rusa' && o.api.pista.cerrada)],
  ['Subite a una montaña rusa', 1000, () => ['rusa', 'rusa1', 'rusa2'].some(k => E.subidas[k])], ['Llegá a 50 visitantes', 2000, () => E.gente.length >= 50], ['Plantá 15 adornos', 1000, () => E.objs.filter(o => o.def.deco).length >= 15],
  ['Subite a algo de noche', 1500, () => E.nocheSubida], ['Tené 7 juegos funcionando', 4000, () => juegos().filter(o => o.conect).length >= 7], ['Llegá a 100 visitantes', 6000, () => E.gente.length >= 100]];
function verMeta() { if (modo === 'titulo') return; while (E.meta < METAS.length && METAS[E.meta][2]()) { cobrar(METAS[E.meta][1]); if (modo !== 'subido') avisar('Objetivo cumplido: ' + METAS[E.meta][0] + (E.libre ? '' : ' (+' + pesos(METAS[E.meta][1]) + ')'), 'bien'); Son.premio(); E.meta++; } const m = METAS[E.meta]; $('meta').hidden = !m; if (m) { $('metaT').textContent = m[0]; $('metaP').textContent = E.libre ? 'Objetivo' : 'Premio: ' + pesos(m[1]); } }

/* ---------- Guardado ---------- */
function datos() { return { v: 1, n: E.nombre, l: E.libre, $: Math.round(E.plata), m: E.meta, s: E.subidas, q: nocheMeta, c: [...E.cam].map((v, i) => v ? i : -1).filter(i => i >= 0), o: E.objs.map(o => [o.t, o.x, o.z, o.r, o.def.deco ? 0 : o.precio, ...(o.def.rusa ? [aTexto(o.api.pista.ps), o.color, o.nom] : [])]) }; }
function guardar() { if (modo === 'titulo') return; try { localStorage.setItem(GUARDA, JSON.stringify(datos())); } catch (e) { } }
function limpiar() { if (!E) return; J = null; Ed = null; for (const o of E.objs) if (o.api) liberar(o.api.g); cerrarFicha(); punta.visible = fanR.visible = false; }
function cargar(d) {
  limpiar(); E = nuevoEstado(String(d.n || 'Mi parque').slice(0, 18), !!d.l); E.plata = +d.$ || 0; E.meta = d.m | 0; E.subidas = d.s && typeof d.s === 'object' ? d.s : {}; nocheMeta = d.q ? 1 : 0; for (const c of d.c || []) if (c >= 0 && c < NN) E.cam[c | 0] = 1; for (const c of ENT) E.cam[c] = 1;
  rehacerPistas(); const L = (d.o || []).filter(q => DEFS[q[0]]); for (const q of L) { const r = q[3] & 3, [w, h] = dims(q[0], r), x = q[1] | 0, z = q[2] | 0; if (x < 0 || z < 0 || x + w > N || z + h > N) continue; const o = colocar(q[0], x, z, r, { pr: +q[4] || 0, p: q[5], c: +q[6] || undefined, nom: typeof q[7] === 'string' ? q[7].slice(0, 24) : '' }); if (o.t !== 'rusa' && o.api?.pista && !o.api.pista.cerrada) quitar(o); }
  for (const o of E.objs) o.api?.redibujar?.(); rehacerCaminos(); portal(E.nombre); verNoche();
}
const aCodigo = () => btoa(unescape(encodeURIComponent(JSON.stringify(datos())))), deCodigo = s => JSON.parse(decodeURIComponent(escape(atob(s.trim()))));
function vacio(n, l) { const c = []; for (let z = N - 7; z < N; z++) c.push(z * N + 17, z * N + 18); return { n, l, $: 20000, c, o: [] }; }
function ejemplo(n, l) {
  const s = new Set(), li = (a, b, c, d) => { for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) s.add(z * N + x); }; li(17, 14, 18, 35); li(3, 14, 32, 14); li(4, 24, 31, 24); li(4, 14, 4, 24); li(31, 14, 31, 24);
  const o = [['rusa2', 6, 11, 3, 75], ['martillo', 9, 15, 0, 70], ['autitos', 20, 15, 0, 50], ['caida', 27, 15, 0, 70], ['barco', 10, 21, 0, 55], ['vuelta', 20, 21, 0, 40], ['sillas', 27, 20, 0, 50], ['tazas', 6, 21, 0, 30], ['calesita', 14, 29, 0, 25], ['pochoclos', 16, 27, 1, 15], ['helados', 19, 27, 3, 18], ['panchos', 19, 29, 3, 22], ['banos', 19, 31, 3, 2], ['pochoclos', 16, 13, 0, 15], ['helados', 26, 13, 0, 18], ['banos', 29, 13, 0, 2], ['fuente', 20, 26, 0, 0], ['fuente', 15, 26, 0, 0]];
  const us = new Set(s), r = semilla(33); for (const q of o) { const [w, h] = dims(q[0], q[3]); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) us.add((q[2] + j) * N + q[1] + i); }
  const p = new Pista(...centro('rusa2', 6, 11, 3), 3); for (const q of aPiezas(REC.rusa2)) p.poner(q, true); for (const c of p.cel) for (const [i, y] of c) us.add(i);
  for (const c of s) { const x = c % N, z = c / N | 0; for (const [i, j] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) { const k = j * N + i; if (i < 0 || j < 0 || i >= N || j >= N || us.has(k)) continue; us.add(k); const a = (x + z) % 5; if (a === 0) o.push(['farol', i, j, i === x ? 0 : 1, 0]); else if (a === 2) o.push([r() > .25 ? 'flores' : 'globos', i, j, 0, 0]); else if (a === 3 && r() > .5) o.push(['banco', i, j, j > z ? 2 : j < z ? 0 : i > x ? 3 : 1, 0]); } }
  for (let k = 0; k < NN; k++) if (!us.has(k)) { const x = k % N, z = k / N | 0, b = x < 2 || x > 33 || z < 2 || z > 33; if (r() < (b ? .55 : z > 24 || x > 32 || z < 13 ? .24 : .08)) o.push([['arbol', 'jacaranda', 'pino', 'arbol'][r() * 4 | 0], x, z, 0, 0]); }
  return { n, l, $: 20000, c: [...s], o };
}
function poblar(n) { const cs = [...E.cam].map((v, i) => v ? i : -1).filter(i => i >= 0); for (let i = 0; i < n; i++) { const g = nuevoVisitante(elegir(cs)); g.t = azar(0, 150); g.z = cz(g.c); } for (const o of juegos().filter(o => o.conect)) { const k = Math.round(o.occ.length * azar(.5, .95)); for (const g of E.gente) if (o.cola.length < k && g.e === 'anda' && !g.o) { g.e = 'cola'; g.o = o; o.cola.push(g); } arrancar(o); const t = azar(4, (o.def.dur || 24) - 8); for (let q = 0; q < t && o.st === 'anda'; q += .1) andar(o, .1); } }

/* ---------- Interfaz ---------- */
let cat = 0; const MINI = {};
function verCats() {
  $('cats').innerHTML = CATS.map((c, i) => `<button data-i="${i}" class="${!(H && H.k !== 'poner') && cat === i ? 'on' : ''}">${c[0]}</button>`).join('') + `<button data-h="camino" class="${H?.k === 'camino' ? 'on' : ''}">Caminos</button><button data-h="borrar" class="${H?.k === 'borrar' ? 'on' : ''}">Borrar</button>`;
  const q = H && H.k !== 'poner'; $('items').hidden = q; for (const b of $('items').children) b.classList.toggle('on', H?.t === b.dataset.t);
}
function verItems() { $('items').innerHTML = CATS[cat][1].map(t => { const d = DEFS[t]; return `<button data-t="${t}"><img src="${MINI[t] || ''}" alt="">${d.n}${d.nota ? `<small>${d.nota}</small>` : ''}<b>${pesos(d.$)}</b></button>`; }).join(''); $('items').scrollLeft = 0; }
$('cats').onclick = e => { const b = e.target.closest('button'); if (!b) return; Son.iniciar(); Son.clic(); if (b.dataset.h) { if (H?.k === b.dataset.h) return soltar(); tomar({ k: b.dataset.h }); avisar(b.dataset.h === 'camino' ? 'Arrastrá para dibujar el camino. Con dos dedos o clic derecho movés la cámara.' : 'Arrastrá sobre caminos y adornos para borrarlos'); } else { cat = +b.dataset.i; if (H) soltar(); verItems(); verCats(); } };
$('items').onclick = e => { const b = e.target.closest('button'); if (!b) return; Son.iniciar(); Son.clic(); const t = b.dataset.t; if (H?.t === t) return soltar(); if (!conPlata(DEFS[t].$)) return avisar('No te alcanza la plata: cuesta ' + pesos(DEFS[t].$), 'mal'); tomar({ k: 'poner', t }); };
$('bGirar').onclick = girar; $('bOk').onclick = construir; $('bNo').onclick = soltar;
$('rTipo').onclick = e => { const b = e.target.closest('button'); if (b) { RI.k = b.dataset.k; Son.clic(); tocado(); } }; $('rModo').onclick = e => { const b = e.target.closest('button'); if (b) { RI.m = b.dataset.m; Son.clic(); tocado(); } }; $('rLado').onclick = e => { const b = e.target.closest('button'); if (b) { RI.lado = +b.dataset.s; Son.clic(); tocado(); } };
for (const i in CTRL) { const k = CTRL[i]; $(i).addEventListener('input', e => { RI[k] = +e.target.value; if (k === 'per') RI.auto = false; if (k === 'pend' && Ed.i < 0) { if (RI.pend <= 0 && RI.m === 'c') RI.m = 'n'; else if (RI.pend > 0 && RI.m === 'n' && (Ed.med?.v || 0) < 6) RI.m = 'c'; } if (Ed.i < 0) verRiel(0); else verControles(); }); $(i).addEventListener('change', () => { if (Ed && Ed.i >= 0) tocado(); }); }
$('rAuto').onclick = () => { RI.auto = !RI.auto; Son.clic(); tocado(); }; $('rPoner').onclick = ponerRiel; $('rAnt').onclick = () => elegirRiel(Ed.i < 0 ? Ed.o.api.pista.ps.length - 1 : Ed.i - 1); $('rSig').onclick = () => elegirRiel(Ed.i + 1);
const sinUnion = l => { l = [...l]; while (l.length && l[l.length - 1].m === 'u') l.pop(); return l; };
$('rBorrar').onclick = () => { const i = Ed.i, l = sinUnion(Ed.o.api.pista.ps); l.splice(i, 1); const m = cambiar(l); if (m) return avisar('No se puede sacar: ' + m.toLowerCase(), 'mal'); elegirRiel(i < l.length ? i : -1); };
$('rMeter').onclick = () => { const i = Ed.i + 1, l = sinUnion(Ed.o.api.pista.ps); l.splice(i, 0, { k: 'T', h: 8, t: 0, y: 0, b: 0, m: 'n' }); const m = cambiar(l); if (m) return avisar('No entra otro riel ahí: ' + m.toLowerCase(), 'mal'); elegirRiel(i); };
$('rSacar').onclick = () => { const l = Ed.antes.pop(); if (!l) return; cambiar(l, true); Ed.antes.pop(); Ed.i = -1; Son.clic(); verRiel(true); };
$('rProbar').onclick = () => { if (Ed.prueba) return pararPrueba(); Son.iniciar(); Ed.o.api.salir(); Ed.prueba = true; fanR.visible = punta.visible = false; $('rProbar').textContent = 'Parar'; };
$('rCompletar').onclick = () => {
  const P = Ed.o.api.pista; pararPrueba(); if (P.cerrada) return terminarRiel(); if (P.ps.length < 2) return avisar('Poné primero algunos rieles', 'mal'); const ant = [...P.ps], r = P.unir(); if (!r) { const f = P.fin, d = dirDe(f.d), cerco = Math.max(Math.abs(f.x + d[0] * 14), Math.abs(f.z + d[1] * 14)) > MEDIO; return avisar(cerco ? 'La punta quedó de frente al cerco y no hay lugar para doblar. Deshacé el último riel y girá antes.' : 'Desde acá no hay lugar para llegar a la estación. Deshacé algún riel o dejá más espacio libre detrás de la estación.', 'mal'); }
  const c = r.reduce((s, p) => s + precioPieza(p), 0); if (!conPlata(c)) { P.rehacer(ant); return avisar('Unirla cuesta ' + pesos(c) + ' y no te alcanza', 'mal'); } cobrar(-c); Ed.o.gasto += c; Ed.antes.push(ant); Ed.i = -1; verRiel(true); Son.premio(); avisar('Circuito cerrado. Probá el tren o tocá Listo.', 'bien'); guardar();
};
$('rTirar').onclick = tirarRiel; $('rDespues').onclick = () => { const o = salirRiel(); if (o.api.pista.cerrada) medirRusa(o); abrirFicha(o); guardar(); };
$('rCol').innerHTML = [C.rojo, C.azul, C.verde, C.naranja, C.violeta, C.rosa].map(c => `<button data-c="${c}" aria-label="Color de pista" style="background:#${c.toString(16).padStart(6, '0')}"></button>`).join('');
$('rCol').onclick = e => { const b = e.target.closest('button'); if (!b) return; pararPrueba(); const o = Ed.o, p = o.api.pista; o.color = +b.dataset.c; liberar(o.api.g); o.api = crearRusa(p, o.r, o.cx, o.cz, o.color, pisable); o.api.alCadena = () => { if (J && J.o === o) Son.cadena(); }; o.api.g.traverse(m => m.userData.o = o); raiz.add(o.api.g); verRiel(false); };
function verNoche() { $('bNoche').textContent = nocheMeta ? 'Día' : 'Noche'; }
$('bNoche').onclick = () => { nocheMeta = nocheMeta ? 0 : 1; verNoche(); Son.clic(); }; $('bVel').onclick = () => { vel = vel === 1 ? 3 : vel === 3 ? 0 : 1; $('bVel').textContent = vel ? vel + '×' : 'Pausa'; Son.clic(); };
$('bCaminar').onclick = () => { Son.iniciar(); fundido(() => { Object.assign(YO, { x: 0, z: 69, yaw: 0, pit: .05 }); ponerModo('caminar'); avisar('Caminá con la palanca o WASD y acercate a un juego para subirte'); }); };
$('bSalirPaseo').onclick = () => fundido(() => { K.X = YO.x; K.Z = YO.z; ponerModo('constr'); }); $('bSubirA').onclick = () => cerca && subir(cerca);
$('bMas').onclick = () => { $('menu').hidden = !$('menu').hidden; cerrarFicha(); }; $('bSonido').onclick = () => { Son.iniciar(); Son.silencio(Son.on); $('bSonido').textContent = Son.on ? 'Silenciar' : 'Activar sonido'; };
$('bCopiar').onclick = async () => { const c = aCodigo(); $('codigo').value = c; try { await navigator.clipboard.writeText(c); avisar('Código copiado. Guardalo para cargar tu parque en otro equipo.', 'bien'); } catch (e) { $('codigo').select(); avisar('Copiá el código que quedó en el cuadro'); } };
$('bCargar').onclick = () => { try { const d = deCodigo($('codigo').value); if (!Array.isArray(d.o) || !Array.isArray(d.c)) throw 0; cargar(d); $('menu').hidden = true; verMeta(); guardar(); avisar('Parque cargado', 'bien'); } catch (e) { avisar('Ese código no es válido. Pegalo completo.', 'mal'); } };
$('bInicio').onclick = () => { guardar(); portada(); };
$('bCam').onclick = () => { J.afuera = !J.afuera; mira.pit = 0; mira.yaw = frente(); $('bCam').textContent = J.afuera ? 'Ver desde el asiento' : 'Ver de afuera'; };
$('bAsiento').onclick = () => { const o = J.o, a = o.occ, i = J.as, j = (i + 1) % a.length;[a[i], a[j]] = [a[j], a[i]]; J.as = j; if (o.api.manejable) o.api.piloto = j; J.pp = null; mira.pit = 0; mira.yaw = frente(); }; $('bBajar').onclick = bajar;
function guardado() { try { return JSON.parse(localStorage.getItem(GUARDA)); } catch (e) { return null; } }
function portada() { const g = guardado(); $('bCont').hidden = !g; $('bNuevo').className = g ? '' : 'pri'; if (g) { $('nombre').value = g.n; $('libre').checked = !!g.l; $('bCont').textContent = 'Seguir ' + g.n; } cargar(ejemplo($('nombre').value || 'Mi parque', false)); poblar(130); ponerModo('titulo'); vel = 1; $('bVel').textContent = '1×'; }
function entrar(d) { Son.iniciar(); Son.clic(); const nuevo = !d.o.length; fundido(() => { cargar(d); if (d.pob) poblar(d.pob); Object.assign(K, { X: 0, Z: nuevo ? 60 : 26, D: nuevo ? 92 : 130, Y: .45, P: .75, alt: 1 }); ponerModo('constr'); cat = 0; verItems(); verCats(); verMeta(); guardar(); }); }
const nom = () => $('nombre').value.trim() || 'Mi parque'; 
// si ya hay un parque guardado, pide un segundo toque antes de reemplazarlo
function reemplazar(b, f) { const t = b.textContent; b.onclick = () => { if (guardado() && b.textContent === t) { b.textContent = '¿Reemplazar el guardado?'; setTimeout(() => b.textContent = t, 4000); return; } b.textContent = t; f(); }; }
reemplazar($('bNuevo'), () => entrar(vacio(nom(), $('libre').checked))); reemplazar($('bEj'), () => entrar({ ...ejemplo(nom(), $('libre').checked), pob: 60 })); $('bCont').onclick = () => entrar({ ...guardado(), pob: 25 }); $('nombre').oninput = () => portal($('nombre').value || ' ');

/* ---------- Entrada: dedos, mouse, teclado ---------- */
const ptrs = new Map(), rayo = new THREE.Raycaster(), pl = new THREE.Plane(new V3(0, 1, 0), 0); let gesto = null, ultPunto = null;
const escribiendo = () => document.activeElement?.matches('input:not([type=checkbox]):not([type=range])');
function aSuelo(x, y) { rayo.setFromCamera(new THREE.Vector2(x / ancho * 2 - 1, 1 - y / alto * 2), cam); const p = rayo.ray.intersectPlane(pl, new V3()); return p; }
const celdaEn = (x, y) => { const p = aSuelo(x, y); return p ? idCelda(p.x, p.z) : -1; };
const pincel = () => H && (H.k !== 'poner' || DEFS[H.t].deco);
function panear(dx, dy) { const k = K.d * 1.02 / alto, s = Math.sin(K.yaw), c = Math.cos(K.yaw), y = dy / Math.max(.45, Math.sin(K.pit)); K.X -= (c * dx + s * y) * k; K.Z -= (-s * dx + c * y) * k; }
lienzo.addEventListener('contextmenu', e => e.preventDefault());
lienzo.addEventListener('pointerdown', e => {
  if (modo === 'titulo') return; document.activeElement?.blur?.(); $('menu').hidden = true; try { lienzo.setPointerCapture(e.pointerId); } catch (x) { } ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, mov: false, b: e.button, tipo: e.pointerType }); mira.q = 0;
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gesto = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; a.mov = b.mov = true; a.multi = b.multi = true; return; }
  if (modo === 'constr' && e.button === 0 && e.pointerType === 'mouse' && pincel()) { pintado = -1; pintar(celdaEn(e.clientX, e.clientY)); }
});
lienzo.addEventListener('pointermove', e => {
  const p = ptrs.get(e.pointerId), x = e.clientX, y = e.clientY;
  if (!p) { if (modo === 'constr' && H && e.pointerType === 'mouse') { const c = celdaEn(x, y); if (c >= 0 && c !== ultPunto) { ultPunto = c; if (fan?.g) moverFan(c); else { marca.visible = true; marca.material = mMarca[H.k === 'borrar' ? 1 : 0]; marca.position.set(cx(c), .17, cz(c)); marca.scale.set(T, 1, T); } } } return; }
  const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y; if (!p.mov && Math.hypot(x - p.x0, y - p.y0) > 7) p.mov = true;
  if (modo === 'subido' || modo === 'caminar') { const o = modo === 'subido' ? mira : YO, k = .0042; mira.q = 0; if (ptrs.size === 2 && J?.afuera) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); J.dist = clamp((J.dist || 17) * gesto.d / d, 5, 70); gesto.d = d; return; } o.yaw += dx * k * (modo === 'subido' && J.afuera ? -1 : 1); o.pit = clamp(o.pit + dy * k, -1.35, 1.35); return; }
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; K.D *= clamp(gesto.d / (d || 1), .8, 1.25); let da = an - gesto.a; da = Math.atan2(Math.sin(da), Math.cos(da)); K.Y += da; panear(mx - gesto.x, my - gesto.y); gesto = { d, a: an, x: mx, y: my }; return; }
  if (p.multi || !p.mov) return;
  if (p.b === 2 || p.b === 1) { K.Y -= dx * .006; K.P += dy * .005; }
  else if (modo === 'constr' && pincel()) { if (p.tipo !== 'mouse' && !p.pinto) { p.pinto = true; pintado = -1; pintar(celdaEn(p.x0, p.y0)); } pintar(celdaEn(x, y)); }
  else panear(dx, dy);
});
function soltarPtr(e) {
  const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (!p || p.mov || p.b !== 0 || e.type !== 'pointerup' || modo !== 'constr') return; const x = e.clientX, y = e.clientY;
  if (pincel()) { if (p.tipo !== 'mouse') { pintado = -1; pintar(celdaEn(x, y)); } return; }
  if (fan?.g) { const c = celdaEn(x, y); if (c < 0) return; const i = c % N, j = c / N | 0, [w, h] = dims(H.t, fan.r), dentro = i >= fan.x && j >= fan.z && i < fan.x + w && j < fan.z + h; if (p.tipo === 'mouse') { moverFan(c); construir(); } else if (dentro) construir(); else moverFan(c); return; }
  aSuelo(x, y); const r = rayo.intersectObject(raiz, true).find(q => q.object.isMesh && q.object.userData.o); if (r) { Son.iniciar(); Son.clic(); abrirFicha(r.object.userData.o); } else cerrarFicha();
}
lienzo.addEventListener('pointerup', soltarPtr); lienzo.addEventListener('pointercancel', soltarPtr);
lienzo.addEventListener('wheel', e => { e.preventDefault(); const k = Math.exp(clamp(e.deltaY, -120, 120) * .0016); if (modo === 'subido') { if (J.afuera) J.dist = clamp((J.dist || 17) * k, 5, 70); } else K.D *= k; }, { passive: false });
addEventListener('keydown', e => { if (escribiendo() || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); teclas[k] = true; if (k.startsWith('arrow') || (k === ' ' && modo === 'subido')) e.preventDefault(); if (e.repeat) return; if (k === 'r' && H) girar(); if (k === 'enter' && fan?.g && document.activeElement === document.body) construir(); if (k === 'escape') { if (H) soltar(); else if (modo === 'subido') bajar(); else if (modo === 'caminar') $('bSalirPaseo').click(); else cerrarFicha(); } if (modo === 'subido' && k === 'c') $('bCam').click(); if (modo === 'caminar' && (k === 'f' || k === 'enter') && cerca) { e.preventDefault(); subir(cerca); } });
addEventListener('keyup', e => teclas[e.key.toLowerCase()] = false); addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });
{ const j = $('joy'), q = j.firstElementChild; let id = null; const mv = e => { const r = j.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 48, y = (e.clientY - r.top - r.height / 2) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = -y; q.style.transform = `translate(${x * 42}px,${y * 42}px)`; }, fin = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; q.style.transform = ''; }; j.onpointerdown = e => { id = e.pointerId; j.setPointerCapture(id); mv(e); }; j.onpointermove = e => { if (e.pointerId === id) mv(e); }; j.onpointerup = j.onpointercancel = fin; }
addEventListener('resize', () => { medir(); encuadre(); }); addEventListener('pagehide', guardar);

/* ---------- Bucle ---------- */
let ant = performance.now(), tHud = 0, tGua = 0, tSuc = 0;
function simular(dt) {
  for (const o of E.objs) if (!o.def.deco && !o.def.puesto && !(Ed && Ed.o === o)) andar(o, dt);
  if (Ed?.prueba) probarPaso(dt);
  for (let i = E.gente.length - 1; i >= 0; i--) if (!moverVisitante(E.gente[i], dt)) E.gente.splice(i, 1);
  const js = juegos().filter(o => o.conect), dc = E.objs.length - js.length, cap = Math.min(150, js.length ? 8 + js.reduce((s, o) => s + o.emo * 2.9, 0) + Math.min(25, dc * .3) : 4) * clamp(E.felis / 62, .35, 1.1);
  if ((E.lleg -= dt) < 0) { E.lleg = azar(.5, 1.8) * (js.length ? 1 : 4); if (E.gente.length < Math.min(150, cap)) nuevoVisitante(elegir(ENT)); }
  if ((E.dep += dt) > 10) { E.dep = 0; let m = 0; for (const o of E.objs) m += o.def.$ * .0016; cobrar(-m); } if (E.gente.length) { let s = 0; for (const g of E.gente) s += g.fel; E.felis += (s / E.gente.length - E.felis) * Math.min(1, dt); }
}
const _b = new M4(), _t2 = new M4();
function dibujarGente() {
  raiz.updateMatrixWorld(); gente.empezar(); const lejos = modo === 'caminar' ? 75 : 1e9;
  for (const o of E.objs) { if (o.api?.vendedor) gente.poner(o.api.vendedor[1], o.api.vendedor[0].matrixWorld, false, 0, 0); if (o.st === 'anda') { const ar = o.api.propio ? o.api.arriba : o.t === 'caida' || o.t === 'martillo' || o.t === 'barco' ? (o.e > .6 ? .55 + .45 * Math.sin(o.tt * 2) : 0) : 0; o.occ.forEach((g, i) => { if (g && g !== 'yo') gente.poner(g, o.api.seats[i].matrixWorld, true, 0, ar); else if (g === 'yo' && J?.afuera) gente.poner(YOCOL, o.api.seats[i].matrixWorld, true, 0, ar); }); } }
  for (const g of E.gente) { if (g.e === 'sube' || Math.abs(g.x - cam.position.x) > lejos || Math.abs(g.z - cam.position.z) > lejos) continue; _b.makeRotationY(g.yaw).scale(_ss.set(1, g.alt, 1)).setPosition(g.x, .1 + .82 * g.alt, g.z); gente.poner(g, _b, false, g.e === 'anda' || g.e === 'sale' ? g.f : 0, 0); } gente.terminar();
}
const YOCOL = { ...pintaPersona(), cR: new THREE.Color(0xffc21f) };
const ESTR = f => `<svg viewBox="0 0 24 24"><path fill="${f ? '#ffc21f' : '#c9d2e0'}" d="m12 2 3 6.8 7.3.7-5.5 4.9 1.6 7.2L12 17.8 5.6 21.6l1.6-7.2L1.7 9.5 9 8.8z"/></svg>`;
function cuadro(ah) {
  requestAnimationFrame(cuadro); const real = Math.min((ah - ant) / 1000, .5); ant = ah; paso(real);
}
function paso(real) {
  vigilar(real); const dt = Math.min(real, .05);
  if (J?.o.api.manejable) { const c = J.o.api.ctl; c.x = clamp(joy.x + (teclas.d || teclas.arrowright ? 1 : 0) - (teclas.a || teclas.arrowleft ? 1 : 0), -1, 1); c.y = clamp(joy.y + (teclas.w || teclas.arrowup ? 1 : 0) - (teclas.s || teclas.arrowdown ? 1 : 0), -1, 1); }
  const n = modo === 'subido' || modo === 'caminar' || modo === 'titulo' ? 1 : vel; for (let i = 0; i < n; i++) simular(dt);
  if (sucio && (tSuc += dt) > .07) { tSuc = 0; rehacerCaminos(); } pintarNoche(dt); dibujarGente();
  if (modo === 'subido') { camaraViaje(dt); seguirSol(cam.position.x, cam.position.z, 110); } else if (modo === 'caminar') { caminar(dt); seguirSol(YO.x, YO.z, 75); } else { if (modo === 'titulo') { if (!REDUCIDO) K.Y += dt * .035; const ap = ancho > 800; K.X = ap ? -14 * Math.cos(K.Y) : 0; K.Z = (ap ? 14 * Math.sin(K.Y) : 0) - 4; K.D = ap ? 118 : 150; K.P = .36; K.alt = ap ? 8 : -6; } camaraObra(dt); seguirSol(K.x, K.z, K.d); }
  if (punta.visible) punta.scale.setScalar(1 + Math.sin(ah_ += dt * 5) * .12);
  cielo.position.copy(cam.position); R3.render(esc, cam);
  const cal = E.objs.find(o => o.t === 'calesita'), dc = cal ? Math.hypot(cam.position.x - cal.cx, cam.position.z - cal.cz) : 99; Son.cuadro(modo === 'subido' ? J?.v || 0 : 0, modo === 'subido' && !!J?.o.def.rusa && J.o.st === 'anda', E.gente.length, modo === 'constr' ? .05 : modo === 'subido' ? (J?.o === cal ? .12 : .012) : clamp(1 - dc / 60, .1, 1) * .12);
  if ((tHud += real) > .25) { tHud = 0; $('vPlata').textContent = E.libre ? 'Sin límite' : pesos(E.plata); $('vGente').textContent = E.gente.length; const s = Math.round(clamp(E.felis / 18, 1, 5)); if (s !== estr) { estr = s; $('estrellas').innerHTML = [1, 2, 3, 4, 5].map(i => ESTR(i <= s)).join(''); } if (sel) verFicha(); if (modo === 'constr') verMeta(); }
  if ((tGua += real) > 12) { tGua = 0; guardar(); }
}
let ah_ = 0, estr = 0;

/* ---------- Arranque ---------- */
function iniciar() {
  for (const t in DEFS) { const d = DEFS[t]; let g, a; if (d.rusa) { const p = new Pista(0, 0, 3); for (const q of aPiezas(REC[t] || 'F1 F1 L0')) p.poner(q, true); a = crearRusa(p, 3, 0, 0, t === 'rusa2' ? C.naranja : t === 'rusa1' ? C.verde : C.rojo, () => true); } else a = d.crear(); g = a.g; if (t === 'barco' || t === 'martillo') g.children[g.children.length - 1].rotation.z = .75; if (t === 'sillas') a.step(.016, 1, 1); MINI[t] = retrato(g, d.rusa ? 1.5 : d.deco || d.puesto ? 1.1 : t === "caida" ? .95 : 1.15, t === "vuelta" || t === "barco" || t === "martillo" ? .35 : .7); liberar(g); }
  medir(); verItems(); verCats(); portada(); Object.assign(K, { x: 0, z: 0, d: 118, yaw: .2, Y: .2, pit: .36 }); $('carga').hidden = true;
  const h = window.claude?.hot; h?.snapshot?.(() => modo === 'titulo' ? {} : { p: datos() }); const re = d => { if (d?.p) entrar({ ...d.p, pob: 25 }); }; h?.ready ? h.ready(re) : re(h?.data);
  requestAnimationFrame(cuadro); document.fonts?.load('40px "Lilita One"').then(() => portal(E.nombre)).catch(() => { });
}
if (!window.THREE) $('carga').textContent = 'No se pudo cargar el motor 3D. Revisá la conexión y recargá.'; else iniciar();
