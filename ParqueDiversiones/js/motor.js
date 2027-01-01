'use strict';
/* Base: utilidades, geometría combinada por lotes, luces, gente y sonido. */
const T = 4, N = 36, MEDIO = N * T / 2;      // casilla de 4 m, terreno de 36x36
const PI = Math.PI, TAU = PI * 2;
const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const suave = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const azar = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const elegir = l => l[Math.random() * l.length | 0];
// Azar repetible, para que el decorado no cambie entre partidas
function semilla(s) { return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const C = { rojo: 0xe2261f, amarillo: 0xffc21f, celeste: 0x29a9e1, azul: 0x2456b8, blanco: 0xffffff, crema: 0xfff1d0, rosa: 0xff6fa5, verde: 0x3fae49, violeta: 0x8b4fc4, turq: 0x1fb8a6, naranja: 0xff8324, gris: 0x9aa4b0, grisO: 0x4a5564, madera: 0xa86a3a, oscuro: 0x26304a };
const PALETA = [C.rojo, C.amarillo, C.celeste, C.verde, C.rosa, C.violeta, C.naranja, C.turq];

/* ---------- Materiales compartidos ---------- */
function texResplandor() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const TEX_LUZ = texResplandor();
const MAT = {
  solido: new THREE.MeshLambertMaterial({ vertexColors: true }),
  foco: [0, 1].map(() => new THREE.MeshBasicMaterial({ vertexColors: true })),
  halo: [0, 1].map(() => new THREE.PointsMaterial({ size: 2.2, map: TEX_LUZ, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })),
  charco: new THREE.MeshBasicMaterial({ map: TEX_LUZ, color: 0xffd08a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
};

/* ---------- Lote: junta muchas piezas en una sola malla ---------- */
const GEO = {};
function geoBase(k, f) { return GEO[k] || (GEO[k] = (g => g.index ? g.toNonIndexed() : g)(f())); }
const _m = new M4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new V3(), _s = new V3(), _n3 = new THREE.Matrix3(), _v = new V3(), _col = new THREE.Color();

class Lote {
  constructor() { this.P = []; this.N = []; this.K = []; this.F = [[], []]; this.nf = 0; }
  geo(g, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    return this.geoM(g, color, _m);
  }
  geoM(g, color, m) {
    _n3.getNormalMatrix(m); _col.set(color);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(m); this.P.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(n, i).applyMatrix3(_n3).normalize(); this.N.push(_v.x, _v.y, _v.z);
      this.K.push(_col.r, _col.g, _col.b);
    }
    return this;
  }
  caja(w, h, d, x, y, z, c, rx, ry, rz) { return this.geo(geoBase('caja', () => new THREE.BoxGeometry(1, 1, 1)), c, x, y, z, rx, ry, rz, w, h, d); }
  cil(r, h, x, y, z, c, seg = 10, rx, ry, rz) { return this.geo(geoBase('cil' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg)), c, x, y, z, rx, ry, rz, r, h, r); }
  cono(r, h, x, y, z, c, seg = 10, rx, ry, rz) { return this.geo(geoBase('cono' + seg, () => new THREE.ConeGeometry(1, 1, seg)), c, x, y, z, rx, ry, rz, r, h, r); }
  bola(r, x, y, z, c, sx = 1, sy = 1, sz = 1, det = 10) { return this.geo(geoBase('bola' + det, () => new THREE.SphereGeometry(1, det, Math.max(5, det * .7 | 0))), c, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz); }
  toro(r, t, x, y, z, c, rx, ry, rz, seg = 40) { return this.geo(geoBase('toro' + r + '_' + t + '_' + seg, () => new THREE.TorusGeometry(r, t, 6, seg)), c, x, y, z, rx, ry, rz); }
  barra(a, b, r, c, seg = 6) { // cilindro entre dos puntos
    const d = new V3().subVectors(b, a), l = d.length();
    _m.compose(_p.copy(a).addScaledVector(d, .5), _q.setFromUnitVectors(_v.set(0, 1, 0), d.normalize()), _s.set(r, l, r));
    return this.geoM(geoBase('cil' + seg, () => new THREE.CylinderGeometry(1, 1, 1, seg)), c, _m);
  }
  tri(a, b, c, color, doble) {
    _col.set(color);
    const n = new V3().subVectors(b, a).cross(new V3().subVectors(c, a)).normalize();
    for (const v of [a, b, c]) { this.P.push(v.x, v.y, v.z); this.N.push(n.x, n.y, n.z); this.K.push(_col.r, _col.g, _col.b); }
    if (doble) this.tri(a, c, b, color);
    return this;
  }
  quad(a, b, c, d, color, doble) { return this.tri(a, b, c, color, doble).tri(a, c, d, color, doble); }
  /* tronco de cono a gajos de colores, visible de los dos lados */
  gajos(r0, y0, r1, y1, n, cols, x = 0, z = 0) {
    const pt = (r, y, a) => new V3(x + r * Math.cos(a), y, z - r * Math.sin(a));
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU;
      this.quad(pt(r0, y0, a), pt(r0, y0, b), pt(r1, y1, b), pt(r1, y1, a), cols[i % cols.length], true);
    }
    return this;
  }
  luz(x, y, z, c, r = .13) { this.F[this.nf++ & 1].push([x, y, z, c, r]); return this; }
  geometria() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.K, 3));
    return g;
  }
  luces(i) {
    const f = this.F[i]; if (!f.length) return null;
    const l = new Lote(), b = geoBase('ico', () => new THREE.OctahedronGeometry(1, 0)), pp = [], cc = [];
    for (const [x, y, z, c, r] of f) { l.geo(b, c, x, y, z, 0, 0, 0, r, r, r); _col.set(c); pp.push(x, y, z); cc.push(_col.r, _col.g, _col.b); }
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
    h.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    return [l.geometria(), h];
  }
  armar(padre) {
    const g = new THREE.Group();
    if (this.P.length) { const m = new THREE.Mesh(this.geometria(), MAT.solido); m.castShadow = m.receiveShadow = true; g.add(m); }
    for (const i of [0, 1]) { const l = this.luces(i); if (l) { g.add(new THREE.Mesh(l[0], MAT.foco[i])); const p = new THREE.Points(l[1], MAT.halo[i]); p.renderOrder = 5; g.add(p); } }
    if (padre) padre.add(g);
    return g;
  }
}
function liberar(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); if (o.parent) o.parent.remove(o); }

/* ---------- Gente (instanciada) ---------- */
const MAXG = 200;
class Gente {
  constructor(escena) {
    const mk = (arma, n) => {
      const l = new Lote(); arma(l); const g = l.geometria();
      const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), n);
      m.castShadow = true; m.frustumCulled = false; m.count = 0;
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      escena.add(m); return m;
    };
    // origen: la cadera. Miran hacia -Z
    this.torso = mk(l => l.caja(.42, .56, .25, 0, .3, 0, 0xffffff).caja(.14, .1, .14, 0, .62, 0, 0xe0b090), MAXG);
    this.cabeza = mk(l => l.bola(.17, 0, .82, 0, 0xffffff, 1, 1.1, 1, 10), MAXG);
    this.pelo = mk(l => l.bola(.185, 0, .88, .035, 0xffffff, 1, .95, 1, 8), MAXG);
    this.brazo = mk(l => l.caja(.11, .52, .12, 0, -.24, 0, 0xffffff), MAXG * 2);
    this.pierna = mk(l => l.caja(.17, .74, .19, 0, -.37, 0, 0xffffff).caja(.18, .1, .3, 0, -.75, -.05, 0x333344), MAXG * 2);
    this.todos = [this.torso, this.cabeza, this.pelo, this.brazo, this.pierna];
    this.n = 0;
  }
  empezar() { this.n = 0; }
  /* base: matriz de la cadera; paso: fase de caminata; brazosArriba 0..1 */
  poner(g, base, sentado, paso, arriba) {
    const i = this.n; if (i >= MAXG) return; this.n++;
    this.torso.setMatrixAt(i, base); this.cabeza.setMatrixAt(i, base); this.pelo.setMatrixAt(i, base);
    for (const k of [0, 1]) {
      const s = k ? 1 : -1, w = sentado ? 0 : Math.sin(paso + k * PI) * .6;
      _m.makeRotationX(sentado ? PI / 2 : w).setPosition(s * .11, 0, 0).premultiply(base); this.pierna.setMatrixAt(i * 2 + k, _m);
      _m.makeRotationX(sentado ? lerp(1.15, 2.9, arriba) : -w * .8).setPosition(s * .27, .54, 0).premultiply(base); this.brazo.setMatrixAt(i * 2 + k, _m);
      this.pierna.setColorAt(i * 2 + k, g.cP); this.brazo.setColorAt(i * 2 + k, g.cR);
    }
    this.torso.setColorAt(i, g.cR); this.cabeza.setColorAt(i, g.cC); this.pelo.setColorAt(i, g.cH);
  }
  terminar() {
    for (const m of this.todos) { m.count = this.n * (m === this.brazo || m === this.pierna ? 2 : 1); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
}
function pintaPersona() {
  const c = h => new THREE.Color(h);
  return { cR: c(elegir([0xe2261f, 0xffc21f, 0x29a9e1, 0xffffff, 0x3fae49, 0xff6fa5, 0x8b4fc4, 0x75c7f0, 0x2b3a67, 0xff8324])), cP: c(elegir([0x2b3a67, 0x36454f, 0x6b7a8f, 0xc9b48a, 0x22252e, 0x7a4a3a])), cC: c(elegir([0xf3c9a5, 0xe0a87e, 0xc68658, 0x8d5a3b, 0xf7d7bd])), cH: c(elegir([0x2a1a12, 0x4a2c18, 0x8a5a2b, 0x151515, 0xd8b060, 0x9a3a1a])) };
}

/* ---------- Sonido sintetizado ---------- */
const Son = {
  ctx: null, on: true,
  iniciar() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    try {
      const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.sal = A.createGain(); this.sal.gain.value = this.on ? .8 : 0; this.sal.connect(A.destination);
      const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.ruido = b;
      const capa = (tipo, f, q) => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; const fi = A.createBiquadFilter(); fi.type = tipo; fi.frequency.value = f; fi.Q.value = q; const g = A.createGain(); g.gain.value = 0; s.connect(fi).connect(g).connect(this.sal); s.start(); return { fi, g }; };
      this.viento = capa('bandpass', 500, .6); this.rueda = capa('lowpass', 130, 1); this.gentio = capa('bandpass', 620, 1.4);
      this.mus = A.createGain(); this.mus.gain.value = .05; this.mus.connect(this.sal); this.prox = A.currentTime + .2; this.paso = 0;
    } catch (e) { this.ctx = null; }
  },
  silencio(v) { this.on = !v; if (this.sal) this.sal.gain.setTargetAtTime(v ? 0 : .8, this.ctx.currentTime, .05); },
  nota(f, t, dur, vol, tipo = 'triangle', dest) {
    const A = this.ctx; if (!A) return; const o = A.createOscillator(), g = A.createGain(); o.type = tipo; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(g).connect(dest || this.sal); o.start(t); o.stop(t + dur + .05);
  },
  clic() { if (this.ctx) this.nota(660, this.ctx.currentTime, .09, .12, 'square'); },
  poner() { if (this.ctx) { const t = this.ctx.currentTime; this.nota(330, t, .12, .2); this.nota(495, t + .07, .18, .2); } },
  error() { if (this.ctx) { const t = this.ctx.currentTime; this.nota(180, t, .16, .18, 'square'); this.nota(140, t + .1, .2, .18, 'square'); } },
  premio() { if (this.ctx) [523, 659, 784, 1047].forEach((f, i) => this.nota(f, this.ctx.currentTime + i * .1, .35, .18)); },
  cadena() { if (!this.ctx) return; const A = this.ctx, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime; s.buffer = this.ruido; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 4; g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); s.connect(f).connect(g).connect(this.sal); s.start(t, Math.random()); s.stop(t + .07); },
  choque() { if (!this.ctx) return; const t = this.ctx.currentTime; this.nota(90, t, .2, .5, 'sine'); this.cadena(); },
  /* Vals de calesita, 16 compases, y mezcla del ambiente */
  cuadro(vel, riel, gente, musica) {
    const A = this.ctx; if (!A) return; const t = A.currentTime;
    this.viento.g.gain.setTargetAtTime(clamp(vel / 26, 0, 1) ** 1.6 * .5, t, .12); this.viento.fi.frequency.setTargetAtTime(350 + vel * 38, t, .12);
    this.rueda.g.gain.setTargetAtTime(riel ? clamp(vel / 18, .05, 1) * .9 : 0, t, .1); this.rueda.fi.frequency.setTargetAtTime(90 + vel * 9, t, .1);
    this.gentio.g.gain.setTargetAtTime(clamp(gente / 150, 0, 1) * .035, t, .5);
    this.mus.gain.setTargetAtTime(musica, t, .4);
    if (this.prox < t - 1) this.prox = t + .1;
    while (this.prox < t + .25) {
      const mel = [76, 79, 84, 83, 79, 76, 77, 81, 86, 84, 81, 77, 79, 83, 86, 89, 86, 83, 84, 79, 76, 72, 0, 0, 81, 84, 88, 86, 84, 81, 79, 84, 76, 79, 0, 72, 74, 77, 81, 79, 77, 74, 72, 76, 79, 84, 0, 0];
      const baj = [48, 48, 50, 50, 43, 43, 48, 48, 45, 45, 48, 48, 43, 43, 48, 48], hz = m => 440 * 2 ** ((m - 69) / 12);
      const p = this.paso % 48, c = p / 3 | 0, b = baj[c];
      if (mel[p]) this.nota(hz(mel[p]), this.prox, .42, .5, 'triangle', this.mus);
      if (p % 3 === 0) this.nota(hz(b), this.prox, .4, .6, 'triangle', this.mus); else { this.nota(hz(b + 16), this.prox, .16, .2, 'square', this.mus); this.nota(hz(b + 19), this.prox, .16, .16, 'square', this.mus); }
      this.paso++; this.prox += .24;
    }
  },
};
