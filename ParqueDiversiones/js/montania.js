'use strict';
/* Montañas rusas: la pista se arma por piezas, se suaviza y el tren la recorre con física.
   Pieza = letra + pendiente: F recta, L curva izquierda, R curva derecha (g: 1 sube, 0 plana, -1 baja, -2 caída),
   O loop, X tirabuzón. S es la estación.
   T es el riel libre del editor: h largo en planta, t giro en grados (izquierda +), y desnivel, b peralte en grados,
   m modo (n normal, c cadena, i impulso, f freno, u tramo que une solo con la estación). */
const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]];       // rotación r*90° => hacia dónde mira -Z
const PASO = .5, DH = { '1': 6, '0': 0, '-1': -6, '-2': -12 }, H0 = 1.2, RC = 10, RL = 5.5, HMAX = 50, RMIN = 5, RAD = PI / 180;
// dirección para un rumbo en cuartos de vuelta, también fraccionario
const dirDe = d => Number.isInteger(d) ? DIRS[((d % 4) + 4) % 4] : [-Math.sin(d * PI / 2), -Math.cos(d * PI / 2)];
const AUTO_SEP = 2.4, N_AUTOS = 6, PARADA = 19.5;
const PRECIO = { F: 60, L: 180, R: 180, O: 1500, X: 1300 };
const precioPieza = p => p.k === 'T' ? Math.round(Math.hypot(p.h, p.y) * (p.m === 'c' || p.m === 'i' ? 18 : 12)) : p.r ? Math.round(PRECIO[p.k] * p.r / (p.k === 'O' ? RL : 20)) : PRECIO[p.k] + Math.abs(p.g || 0) * 90;
const red = (n, d) => +n.toFixed(d);
const aTexto = ps => ps.map(p => p.k === 'T' ? `T${red(p.h, 3)},${red(p.t, 4)},${red(p.y, 3)},${red(p.b, 1)},${p.m}` : p.r ? `${p.k}${p.r},${p.s}` : p.k + (p.g ?? '')).join(' ');
function aPiezas(s) {
  const r = []; for (const t of s ? String(s).split(' ') : []) {
    const k = t[0], v = t.slice(1).split(','), n = v.map(Number);
    if (k === 'T') { if (n.slice(0, 4).every(Number.isFinite) && n[0] > 0 && n[0] < 400 && Math.abs(n[1]) <= 3600) r.push({ k, h: n[0], t: n[1], y: n[2], b: n[3], m: 'ncifu'.includes(v[4]) && v[4] ? v[4] : 'n' }); }
    else if ((k === 'O' || k === 'X') && v.length > 1) { if (n[0] >= 3 && n[0] <= 40) r.push({ k, r: n[0], s: n[1] < 0 ? -1 : 1 }); }
    else if ('FLROX'.includes(k)) r.push({ k, g: n[0] in DH ? n[0] : 0 });
  } return r;
}

/* Puntos nominales de una pieza desde el estado st {x,y,z,d} */
function trazar(st, p) {
  const f = dirDe(st.d), pts = [], add = (x, y, z, o) => pts.push({ x, y, z, b: 0, pin: false, u: null, g: 0, ...o });
  const recto = (x, y, z, len, dh, o) => { const n = Math.round(len / PASO); for (let i = 0; i < n; i++) { const t = i / n; add(x + f[0] * len * t, y + dh * t, z + f[1] * len * t, typeof o === 'function' ? o(len * t) : o); } };
  let { x, y, z, d } = st;
  if (p.k === 'S') { recto(x, y, z, 24, 0, s => ({ pin: s >= 4 && s <= 20 })); return { pts, fin: { x: x + f[0] * 24, y, z: z + f[1] * 24, d } }; }
  if (p.k === 'T') {
    const n = Math.max(2, Math.round(p.h / PASO)), a0 = d * PI / 2, th = p.t * RAD, R = th ? p.h / th : 0, o = { b: p.b * RAD, g: p.m === 'c' ? 1 : 0, m: p.m };
    const en = t => th ? [x + R * (Math.cos(a0 + th * t) - Math.cos(a0)), z - R * (Math.sin(a0 + th * t) - Math.sin(a0))] : [x + f[0] * p.h * t, z + f[1] * p.h * t];
    for (let i = 0; i < n; i++) { const [u, v] = en(i / n); add(u, y + p.y * i / n, v, o); }
    const [u, v] = en(1); let nd = (((d + p.t / 90) % 4) + 4) % 4; if (Math.abs(nd - Math.round(nd)) < 1e-4) nd = Math.round(nd) % 4; return { pts, fin: { x: u, y: y + p.y, z: v, d: nd } };
  }
  const dh = DH[p.g || 0];
  if (p.k === 'F') { const len = p.g ? 8 : 4; recto(x, y, z, len, dh, { g: p.g }); return { pts, fin: { x: x + f[0] * len, y: y + dh, z: z + f[1] * len, d } }; }
  if (p.k === 'L' || p.k === 'R') {
    const s = p.k === 'L' ? 1 : -1, nd = (d + s + 4) % 4, q = dirDe(nd), n = 31, B = s * (p.g > 0 ? .32 : .85);
    for (let i = 0; i < n; i++) { const t = i / n, a = t * PI / 2, A = RC * Math.sin(a), L = RC * (1 - Math.cos(a)); add(x + f[0] * A + q[0] * L, y + dh * t, z + f[1] * A + q[1] * L, { b: B, g: p.g }); }
    return { pts, fin: { x: x + (f[0] + q[0]) * RC, y: y + dh, z: z + (f[1] + q[1]) * RC, d: nd } };
  }
  const q = dirDe((d + 3) % 4).map(v => v * (p.s || 1));
  if (p.k === 'O') {
    const RL = p.r || 5.5; recto(x, y, z, 8, 0); x += f[0] * 8; z += f[1] * 8; const n = Math.round(RL * 14.2);
    for (let i = 0; i < n; i++) { const t = i / n, a = t * TAU, A = RL * Math.sin(a) + 8 * t, L = 4 * suave(t), h = RL * (1 - Math.cos(a)); add(x + f[0] * A + q[0] * L, y + h, z + f[1] * A + q[1] * L, { pin: true, inv: 1, u: [-f[0] * Math.sin(a), Math.cos(a), -f[1] * Math.sin(a)] }); }
    x += f[0] * 8 + q[0] * 4; z += f[1] * 8 + q[1] * 4; recto(x, y, z, 8, 0); return { pts, fin: { x: x + f[0] * 8, y, z: z + f[1] * 8, d } };
  }
  recto(x, y, z, 6, 0); x += f[0] * 6; z += f[1] * 6; const LX = p.r || 20, n = Math.round(LX * 2.3), r = 2.2;
  for (let i = 0; i < n; i++) { const t = i / n, a = TAU * suave(t), L = r * Math.sin(a); add(x + f[0] * LX * t + q[0] * L, y + r * (1 - Math.cos(a)), z + f[1] * LX * t + q[1] * L, { pin: true, inv: 1, u: [-q[0] * Math.sin(a), Math.cos(a), -q[1] * Math.sin(a)] }); }
  x += f[0] * LX; z += f[1] * LX; recto(x, y, z, 6, 0); return { pts, fin: { x: x + f[0] * 6, y, z: z + f[1] * 6, d } };
}
const idCelda = (x, z) => { const i = Math.floor((x + MEDIO) / T), j = Math.floor((z + MEDIO) / T); return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i; };
/* Casillas que pisa una pieza, con su altura */
function huella(pts) {
  const r = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, y = (a.y + b.y) / 2; let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    for (const k of [0, -1.3, 1.3]) r.push([idCelda(x - dz * k, z + dx * k), y]);
  }
  return r;
}

class Pista {
  /* suelo(idCelda, altura) devuelve un motivo si no se puede pasar */
  constructor(cx, cz, d, suelo) {
    this.ini = { x: cx - dirDe(d)[0] * 12, y: H0, z: cz - dirDe(d)[1] * 12, d }; this.suelo = suelo || (() => null);
    this.ps = []; this.tr = [trazar(this.ini, { k: 'S' })]; this.cel = [huella(this.tr[0].pts)]; this.cerrada = false; this.cuentas();
  }
  get fin() { return this.tr[this.tr.length - 1].fin; }
  motivo(p, desde, n = this.cel.length, tr) {
    tr ||= trazar(desde || this.fin, p);
    if (tr.fin.y < H0 - .1) return 'Ya estás a ras del piso';
    if (tr.fin.y > HMAX) return 'Llegaste a la altura máxima';
    const h = huella(tr.pts), prop = this.mapa();
    for (const [c, y] of h) {
      if (c < 0) return 'Se sale del terreno';
      const o = prop.get(c); if (o) for (const [yy, i] of o) if (i < n - 1 && Math.abs(yy - y) < 3.4) return 'Choca con otro tramo de la pista';
      const m = this.suelo(c, y); if (m) return m;
    }
    return null;
  }
  /* Control fino para el editor: distancia real contra los tramos anteriores, sin contar los últimos metros */
  motivoLibre(p, tr = trazar(this.fin, p)) {
    if (p.k === 'T' && p.t && p.h / Math.abs(p.t * RAD) < RMIN - .01) return 'Curva muy cerrada: bajá el giro o alargá el riel';
    const H = Math.max(...tr.pts.map(q => q.y), tr.fin.y); if (tr.fin.y < H0 - .1) return 'Se mete bajo tierra: bajá menos'; if (H > HMAX) return 'Muy alto: el máximo son ' + Math.floor(HMAX) + ' metros';
    for (const [c, y] of huella(tr.pts)) { if (c < 0) return 'Se sale del terreno'; const m = this.suelo(c, y); if (m) return m; }
    const V = []; let s = 0, a = null; for (const t of this.tr) for (const q of t.pts) { if (a) s += Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z); V.push([q, s]); a = q; }
    const pts = tr.pts; for (let i = 0; i < pts.length; i++) { const q = pts[i]; s += Math.hypot(q.x - a.x, q.y - a.y, q.z - a.z); a = q; for (const [o, so] of V) { if (s - so < 14) break; if (p.m === 'u' && so < 12) continue; if (Math.abs(o.y - q.y) < 3 && Math.hypot(o.x - q.x, o.z - q.z) < 2.5) return 'Choca con otro tramo de la pista'; } }
    return null;
  }
  /* Rearma toda la pista con otra lista; si algo no entra, la deja como estaba */
  rehacer(ps) {
    const viejas = this.ps, arma = (l, ver) => { this.ps = []; this.tr.length = 1; this.cel.length = 1; this.cerrada = false; this._mpn = -1; for (const p of l) { const tr = trazar(this.fin, p), m = ver && this.motivoLibre(p, tr); if (m) return m; this.ps.push(p); this.tr.push(tr); this.cel.push(huella(tr.pts)); } this.verCierre(); return null; };
    const m = arma(ps, true); if (m) arma(viejas, false); this.cuentas(); return m;
  }
  /* Une la punta con la estación por el camino más corto de curva-recta-curva, con vueltas en espiral si hay que bajar mucho */
  unir() {
    if (this.cerrada) return []; const q = this.ini, df = dirDe(q.d), mod = a => { a = ((a % TAU) + TAU) % TAU; return a > TAU - 1e-5 ? 0 : a; }, cand = [];
    for (const fl of [6, 18, 36]) for (const pre of [0, 8, 20, 36]) for (const R of [10, 14, 8, 20, 6]) for (const [giro, k] of [[1, 0], [1, 1], [-1, 1], [1, 2], [-1, 2], [1, 3], [-1, 3]]) {
      const mt = { x: q.x - df[0] * fl, z: q.z - df[1] * fl }, e = this.fin, f = dirDe(e.d), fi = e.d * PI / 2, fq = q.d * PI / 2, P = [-(e.z + f[1] * pre), -(e.x + f[0] * pre)], Q = [-mt.z, -mt.x], c = (A, a, l) => [A[0] - Math.sin(a) * R * l, A[1] + Math.cos(a) * R * l];
      for (const [i, j] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const A = c(P, fi, i), B = c(Q, fq, j), D = Math.hypot(B[0] - A[0], B[1] - A[1]); let th = Math.atan2(B[1] - A[1], B[0] - A[0]), l = D; if (i !== j) { if (D < 2 * R) continue; th += i * Math.asin(2 * R / D); l = Math.sqrt(D * D - 4 * R * R); }
        const t1 = mod((th - fi) * i), t2 = mod((fq - th) * j), seg = [[pre, 0], [TAU * R * k, giro * 360 * k], [R * t1, i * t1 / RAD], [l, 0], [R * t2, j * t2 / RAD]].filter(v => v[0] > .05), L = seg.reduce((a, v) => a + v[0], 0), dy = q.y - e.y;
        if (L < 1 ? Math.abs(dy) > .5 : Math.abs(dy) / L > .8) continue;
        // reparto de la bajada: pareja, al final (pasa por arriba de lo que haya) o al principio (pasa por abajo)
        for (const rep of dy < -4 ? [0, 1, 2] : [0]) {
          const ys = seg.map(v => L ? dy * v[0] / L : 0); if (rep) { ys.fill(0); let falta = dy; for (let n = 0; n < seg.length && falta < -.001; n++) { const o = rep === 1 ? seg.length - 1 - n : n, c = Math.max(falta, -seg[o][0] * .9); ys[o] = c; falta -= c; } if (falta < -.001) continue; }
          cand.push({ L: L + fl + k * 30 + rep * 4, ps: [...seg.map(([h, t], n) => ({ k: 'T', h, t, y: ys[n], b: t ? Math.sign(t) * Math.min(45, 400 / R) : 0, m: 'u' })), { k: 'T', h: fl, t: 0, y: 0, b: 0, m: 'u' }] });
        }
      }
    }
    cand.sort((a, b) => a.L - b.L); const n0 = this.ps.length;
    for (const { ps } of cand) { let m = null; for (const p of ps) { const tr = trazar(this.fin, p); m = this.motivoLibre(p, tr); if (m) break; this.ps.push(p); this.tr.push(tr); this.cel.push(huella(tr.pts)); } if (!m) { this.verCierre(); if (this.cerrada) { this._mpn = -1; this.cuentas(); return ps; } } this.ps.length = n0; this.tr.length = this.cel.length = n0 + 1; }
    this._mpn = -1; const e = this.fin; if (Number.isInteger(e.d) && [e.x, e.z].every(v => Math.abs(v / 2 - Math.round(v / 2)) < .01) && Math.abs((e.y - H0) / 6 - Math.round((e.y - H0) / 6)) < .01) { const r = this.completar(); if (r) return r; } this.cuentas(); return null;
  }
  mapa() {
    if (this._mp && this._mpn === this.cel.length) return this._mp;
    const m = new Map(); this.cel.forEach((l, i) => l.forEach(([c, y]) => { let a = m.get(c); if (!a) m.set(c, a = []); if (!a.some(q => q[1] === i && Math.abs(q[0] - y) < .4)) a.push([y, i]); }));
    this._mp = m; this._mpn = this.cel.length; return m;
  }
  poner(p, seguro) {
    if (this.cerrada) return 'El circuito ya está cerrado';
    const tr = trazar(this.fin, p); if (!seguro) { const m = this.motivo(p, null, undefined, tr); if (m) return m; }
    this.ps.push(p); this.tr.push(tr); this.cel.push(huella(tr.pts)); this.verCierre(); this.cuentas();
    if (!seguro && (p.k === 'O' || p.k === 'X')) { const s = this.simular(); if (s.vInv < (p.k === 'O' ? 4.5 : 6)) { this.sacar(); return 'Al tren no le da la velocidad: necesitás una bajada más grande antes'; } }
    return null;
  }
  sacar() { if (!this.ps.length) return null; const p = this.ps.pop(); this.tr.pop(); this.cel.pop(); this.cerrada = false; this.cuentas(); return p; }
  verCierre() { const a = this.fin, b = this.ini; this.cerrada = this.ps.length > 3 && Math.abs(Math.sin((a.d - b.d) * PI / 4)) < .01 && Math.hypot(a.x - b.x, a.z - b.z) < .1 && Math.abs(a.y - b.y) < .1; }
  /* A*: busca piezas que lleven la punta de la pista de vuelta a la estación */
  completar() {
    if (this.cerrada) return [];
    const meta = this.ini, cl = s => (Math.round(s.x / 2) + 64) * 1e6 + (Math.round(s.z / 2) + 64) * 1e3 + Math.round((s.y - H0) / 6) * 10 + s.d;
    const mk = cl(meta), heur = s => Math.max((Math.abs(s.x - meta.x) + Math.abs(s.z - meta.z)) * .9, (s.y - meta.y) * .72) * 1.15;
    const heap = [], push = n => { heap.push(n); let i = heap.length - 1; while (i) { const p = i - 1 >> 1; if (heap[p].f <= heap[i].f) break;[heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[i].f <= heap[c].f) break;[heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return r; };
    const MOV = [['F', 0, 4], ['F', -1, 9], ['F', -2, 9.5], ['L', 0, 17], ['R', 0, 17], ['L', -1, 17.5], ['R', -1, 17.5]].map(([k, g, c]) => ({ p: { k, g }, c }));
    const ult = this.tr.length, hecho = new Set(), choca = n => { // la ruta nueva tampoco puede cruzarse a sí misma
      const h = n.h; let a = n.pa && n.pa.pa; while (a && a.h) { for (const [c, y] of a.h) for (let i = 0; i < h.length; i += 2) if (h[i][0] === c && Math.abs(h[i][1] - y) < 3.4) return true; a = a.pa; } return false;
    };
    push({ s: this.fin, c: 0, f: 0, pa: null, p: null });
    for (let it = 0; heap.length && it < 26000; it++) {
      const a = pop(), ka = cl(a.s); if (hecho.has(ka)) continue; hecho.add(ka);
      if (ka === mk && a.p && a.p.k === 'F' && !a.p.g) { const r = []; for (let q = a; q.p; q = q.pa) r.unshift(q.p); for (const p of r) this.poner(p, true); return r; }
      for (const m of MOV) {
        const tr = trazar(a.s, m.p), k = cl(tr.fin); if (hecho.has(k) || (k === mk && (m.p.k !== 'F' || m.p.g))) continue;
        if (this.motivo(m.p, a.s, a.p ? ult + 1 : ult, tr)) continue;
        const n = { s: tr.fin, c: a.c + m.c, pa: a, p: m.p, h: huella(tr.pts) }; if (choca(n)) continue; n.f = n.c + heur(n.s); push(n);
      }
    }
    return null;
  }
  /* Suaviza y calcula posición, tangente y vertical de cada muestra */
  cuentas() {
    const q = []; this.tr.forEach((t, i) => t.pts.forEach(p => q.push(Object.assign({}, p, { i }))));
    if (!this.cerrada) q.push({ ...this.fin, b: 0, pin: false, u: null, g: 0, i: this.tr.length - 1 });
    const n = q.length, ci = this.cerrada, W = new Float32Array(n).fill(1e9), ix = i => ci ? (i + n) % n : clamp(i, 0, n - 1);
    let d = 1e9; for (let k = 0; k < (ci ? 2 : 1) * n; k++) { const i = k % n; d = q[i].pin ? 0 : d + PASO; W[i] = Math.min(W[i], d); }
    d = 1e9; for (let k = (ci ? 2 : 1) * n - 1; k >= 0; k--) { const i = k % n; d = q[i].pin ? 0 : d + PASO; W[i] = Math.min(W[i], d); }
    if (!ci) for (let i = 0; i < n; i++) W[i] = Math.min(W[i], i * PASO, (n - 1 - i) * PASO);
    const nuc = (i, w, k) => { if (w < PASO) return q[i][k]; let s = 0, t = 0; const m = Math.ceil(w / PASO); for (let j = -m; j <= m; j++) { const p = 1 - Math.abs(j * PASO) / (w + PASO); if (p <= 0) continue; s += q[ix(i + j)][k] * p; t += p; } return s / t; };
    const P = this.P = [], U = this.U = [], Tn = this.T = [], L = this.L = [0];
    for (let i = 0; i < n; i++) P.push(new V3(nuc(i, Math.min(W[i], 3.5), 'x'), nuc(i, Math.min(W[i], 9), 'y'), nuc(i, Math.min(W[i], 3.5), 'z')));
    for (let i = 0; i < n; i++) {
      const t = new V3().subVectors(P[ix(i + 1)], P[ix(i - 1)]).normalize(), u = new V3(); Tn.push(t);
      if (q[i].u) u.fromArray(q[i].u); else { const b = nuc(i, Math.min(W[i], 8), 'b'), r = new V3(-t.z, 0, t.x).normalize(); u.set(0, 1, 0).addScaledVector(t, -t.y).normalize().multiplyScalar(Math.cos(b)).addScaledVector(r, -Math.sin(b)); }
      u.addScaledVector(t, -u.dot(t)).normalize(); U.push(u); if (i) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
    }
    this.largo = L[n - 1] + (ci ? P[n - 1].distanceTo(P[0]) : 0); this.q = q; this.n = n;
  }
  /* índice y fracción para una distancia s */
  buscar(s) {
    const L = this.L; if (this.cerrada) s = ((s % this.largo) + this.largo) % this.largo; else s = clamp(s, 0, this.largo - .001);
    let a = 0, b = this.n - 1; if (s >= L[b]) return [b, (s - L[b]) / (this.largo - L[b] || 1)];
    while (b - a > 1) { const m = a + b >> 1; if (L[m] <= s) a = m; else b = m; } return [a, (s - L[a]) / (L[b] - L[a] || 1)];
  }
  en(s, m) { // matriz del riel a la distancia s
    const [i, f] = this.buscar(s), j = (i + 1) % this.n, p = _pa.lerpVectors(this.P[i], this.P[j], f), t = _ta.lerpVectors(this.T[i], this.T[j], f).normalize(), u = _ua.lerpVectors(this.U[i], this.U[j], f);
    u.addScaledVector(t, -u.dot(t)).normalize(); const r = _ra.crossVectors(t, u); return m.makeBasis(r, u, _za.copy(t).negate()).setPosition(p);
  }
  /* Recorre la pista sin dibujar para medirla */
  simular() {
    const m = new Marcha(this); let t = 0, vMax = 0, corto = -1, lento = -1, vInv = 99, inv = 0, antes = 0; m.salir(); let hM = 0;
    while (!m.llego && t < 400) { m.paso(1 / 60); t += 1 / 60; if (!this.cerrada && m.s >= this.largo - .3) break; vMax = Math.max(vMax, m.v); const q = this.q[this.buscar(m.s)[0]], esta = q.inv ? 1 : 0; if (esta) { vInv = Math.min(vInv, m.v); if (m.v < 4 && lento < 0) lento = q.i - 1; } if (m.corto && corto < 0) corto = q.i - 1; if (esta && !antes) inv++; antes = esta; }
    for (const p of this.P) hM = Math.max(hM, p.y); return { t, corto, lento, vMax, vInv, inv, v: m.v, h: hM, largo: this.largo };
  }
}
const _pa = new V3(), _ta = new V3(), _ua = new V3(), _ra = new V3(), _za = new V3();

/* Física del tren: gravedad sobre la pendiente media de los vagones, roce, cadena y freno final */
class Marcha {
  constructor(p) { this.p = p; this.s = PARADA; this.v = 0; this.llego = true; this.cad = false; }
  salir() { this.s = PARADA; this.v = 0; this.llego = false; this.freno = false; }
  paso(dt) {
    if (this.llego) return; const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, p = this.p;
    for (let k = 0; k < n && !this.llego; k++) {
      let ty = 0; for (let i = 0; i < N_AUTOS; i++) ty += p.T[p.buscar(this.s - i * AUTO_SEP)[0]].y; ty /= N_AUTOS;
      let a = -9.8 * ty - .06 - .0003 * this.v * this.v; this.v += a * h;
      const g = p.q[p.buscar(this.s)[0]].g, g2 = p.q[p.buscar(this.s - AUTO_SEP * 5)[0]].g; this.cad = false;
      if ((g > 0 || g2 > 0) && ty > .05 && this.v < 5) { this.v = Math.min(5, Math.max(this.v - a * h + 4 * h, 2)); this.cad = true; }
      const md = p.q[p.buscar(this.s - AUTO_SEP * 2)[0]].m; if (md === 'i' && this.v < 30) this.v = Math.min(30, this.v + 14 * h); else if (md === 'f' && this.v > 6) this.v = Math.max(6, this.v - 9 * h);
      this.corto = this.v < 3 && ty > .12 && !this.cad; // se quedaría en la subida: lo empujan despacito
      if (this.v < 3) this.v = Math.min(3, Math.max(this.v, 0) + 3 * h + Math.max(0, -a * h));
      if (p.cerrada) { const r = p.largo + PARADA - this.s, vm = Math.sqrt(2 * 7 * Math.max(r, 0)); this.freno = this.v > vm && r < 60; if (this.freno) this.v = Math.max(vm, .4); if (r <= .03) { this.llego = true; this.s = PARADA; this.v = 0; return; } }
      this.s += this.v * h;
    }
  }
}

/* ---------- Modelos ---------- */
function mallaPista(p, color, pisable) {
  const l = new Lote(), n = p.n, tot = p.cerrada ? n : n - 1, R = p.P.map((_, i) => new V3().crossVectors(p.T[i], p.U[i])), A = (i, r, u) => p.P[i].clone().addScaledVector(R[i], r).addScaledVector(p.U[i], u);
  const tubo = (r, u, rad, lados, col) => { let pr = null, pri = null; for (let k = 0; k <= tot; k++) { const i = k % n, an = []; for (let j = 0; j < lados; j++) { const a = j / lados * TAU + PI / 4; an.push(A(i, r + Math.cos(a) * rad, u + Math.sin(a) * rad)); } if (pr) for (let j = 0; j < lados; j++) { const jj = (j + 1) % lados; l.quad(pr[j], pr[jj], an[jj], an[j], col); } else pri = an; pr = an; } };
  tubo(-.55, 0, .1, 4, 0xffffff); tubo(.55, 0, .1, 4, 0xffffff); tubo(0, -.55, .24, 6, color);
  let d = 0, sop = 3, lado = 0;
  for (let i = 1; i < tot; i++) {
    const ds = p.P[i].distanceTo(p.P[i - 1]); d += ds; sop += ds;
    if (d > 1.3) { d = 0; const c = A(i, 0, -.5); l.barra(c, A(i, -.55, -.04), .06, color, 4); l.barra(c, A(i, .55, -.04), .06, color, 4); if (p.q[i].g > 0 || p.q[i].m === 'i' || p.q[i].m === 'f') { const e = A(i, 0, -.1); l.geoM(geoBase('caja', () => new THREE.BoxGeometry(1, 1, 1)), p.q[i].m === 'i' ? 0x19b6ff : p.q[i].m === 'f' ? 0xff3b30 : 0x333a44, new M4().makeBasis(R[i].clone().multiplyScalar(.3), p.U[i].clone().multiplyScalar(.12), p.T[i].clone().multiplyScalar(1)).setPosition(e)); } }
    const u = p.U[i].y, cr = p.q[i].inv && u * lado < 0; if (u) lado = u;
    if ((sop > 7 && u > .45) || cr) {
      const b = A(i, 0, -.6), y = b.y; if (y < .7) continue;
      const libre = (x, z, h) => pisable(x, z) && !p.P.some((q, j) => q.y < h - 1.2 && Math.hypot(q.x - x, q.z - z) < 1.7);
      if (!libre(b.x, b.z, y) && !(y > 9)) continue;
      const col = 0xf2f5f8, rx = -p.T[i].z, rz = p.T[i].x, rl = Math.hypot(rx, rz) || 1, ab = 1 + y * .13; let hecho = false;
      if (y > 9 && !cr) { const q = [-1, 1].map(s => new V3(b.x + rx / rl * ab * s, 0, b.z + rz / rl * ab * s)); if (q.every(v => libre(v.x, v.z, y))) { q.forEach(v => { l.barra(v, b, .17, col, 6); l.cil(.45, .2, v.x, .1, v.z, C.gris, 8); }); const m = .5; l.barra(q[0].clone().lerp(b, m), q[1].clone().lerp(b, m), .1, col, 5); hecho = true; } }
      if (!hecho && libre(b.x, b.z, y)) { l.barra(new V3(b.x, 0, b.z), b, .17, col, 6); l.cil(.45, .2, b.x, .1, b.z, C.gris, 8); hecho = true; }
      if (hecho) sop = 0;
    }
  }
  const m = new THREE.Mesh(l.geometria(), MAT.solido); m.castShadow = m.receiveShadow = true; return m;
}
function mallaEstacion(color) { // centrada, la vía corre hacia -Z
  const l = new Lote();
  for (const s of [-1, 1]) {
    l.caja(4, 1.35, 16, s * 3.2, .68, 0, C.crema).caja(4, .1, 16, s * 3.2, 1.38, 0, C.madera).caja(.15, .12, 16, s * 1.25, 1.42, 0, C.amarillo);
    for (let i = 0; i < 4; i++) l.caja(3, .34 * (i + 1), .5, s * 5.1 + s * (3 - i) * .25 - s * .2, .17 * (i + 1), 0, C.gris, 0, PI / 2);
    for (const z of [-7, 0, 7]) l.cil(.14, 4, s * 4.6, 3.3, z, 0xffffff, 8);
  }
  for (let i = 0; i < 16; i++) { const z = -8 + i, c = i % 2 ? 0xffffff : color; for (const s of [-1, 1]) l.quad(new V3(0, 6.4, z), new V3(s * 5.6, 5.1, z), new V3(s * 5.6, 5.1, z + 1), new V3(0, 6.4, z + 1), c, true); for (const s of [-1, 1]) l.luz(s * 5.6, 5, z + .5, 0xffe08a, .11); }
  return l.armar();
}
function geosVagon(color) {
  return [0, 1].map(k => {
    const l = new Lote();
    l.caja(1.35, .3, 2.1, 0, .32, 0, color).caja(.12, .55, 2.1, .64, .62, 0, color).caja(.12, .55, 2.1, -.64, .62, 0, color).caja(1.3, .9, .16, 0, .85, .75, C.oscuro).caja(1.16, .12, .6, 0, .55, .4, C.oscuro).caja(1.3, .4, .12, 0, .62, -.85, color);
    for (const s of [-1, 1]) { l.caja(.5, .4, .14, s * .32, 1.45, .75, C.oscuro); l.caja(.5, .08, .08, s * .32, .95, -.15, C.amarillo); for (const z of [-.7, .7]) l.cil(.17, .12, s * .55, .12, z, 0x222222, 10, 0, 0, PI / 2); }
    l.caja(.08, .1, 2.14, .66, .9, 0, C.amarillo).caja(.08, .1, 2.14, -.66, .9, 0, C.amarillo);
    if (!k) { l.bola(.66, 0, .5, -1.0, color, 1, .62, 1.15, 12).caja(.16, .05, 1, 0, .93, -1.15, C.amarillo, -.4); } return l.geometria();
  });
}
/* Objeto de juego con la misma interfaz que el resto */
function crearRusa(pista, rot, cx, cz, color, pisable) {
  const g = new THREE.Group(), seats = [], est = mallaEstacion(color); est.position.set(cx, 0, cz); est.rotation.y = rot * PI / 2; g.add(est);
  const gv = geosVagon(color), vag = []; for (let i = 0; i < N_AUTOS; i++) { const m = new THREE.Mesh(gv[i ? 1 : 0], MAT.solido); m.castShadow = true; m.matrixAutoUpdate = false; g.add(m); vag.push(m); for (const x of [-.32, .32]) seats.push(asiento(m, x, .64, .4)); }
  let via = null; const M = new Marcha(pista); let cl = 0;
  const R = {
    g, seats, pista, marcha: M, propio: true,
    redibujar() { if (via) liberar(via); g.add(via = mallaPista(pista, color, pisable)); R.ubicar(); },
    ubicar() { vag.forEach((m, i) => { pista.en(M.s - i * AUTO_SEP, m.matrix); m.matrixWorldNeedsUpdate = true; }); },
    salir() { M.salir(); }, arriba: 0,
    step(dt) { if (M.llego) return; M.paso(dt); R.ubicar(); const ty = pista.T[pista.buscar(M.s - 6)[0]].y; R.arriba += ((ty < -.3 ? 1 : 0) - R.arriba) * Math.min(1, dt * 5); if (M.cad) { cl += dt * M.v; if (cl > .55) { cl = 0; R.alCadena?.(); } } },
  };
  R.redibujar(); return R;
}
function emocionRusa(s) { return clamp(1.5 + s.vMax * .17 + s.h * .06 + s.inv * .9 + s.largo * .003, 1, 10); }
/* Fantasma del riel que se está por poner */
function mallaFantasma(tr, b0 = 0) {
  const l = new Lote(), q = [...tr.pts, { ...tr.pts[tr.pts.length - 1], ...tr.fin }], pr = q.map((a, i) => { const c = q[Math.max(0, i - 1)], d = q[Math.min(q.length - 1, i + 1)], t = new V3(d.x - c.x, d.y - c.y, d.z - c.z).normalize(), u = a.u ? new V3(...a.u) : new V3(0, 1, 0).applyAxisAngle(t, -lerp(b0, a.b, Math.min(1, i / 8))), r = new V3().crossVectors(t, u).normalize().multiplyScalar(.75), p = new V3(a.x, a.y, a.z); return [p.clone().sub(r), p.clone().add(r), p]; });
  for (let i = 1; i < pr.length; i++) { for (const k of [0, 1]) l.barra(pr[i - 1][k], pr[i][k], .17, 0xffffff, 4); if (i % 3 === 0) l.barra(pr[i][0], pr[i][1], .1, 0xffffff, 4); } return l.geometria();
}
