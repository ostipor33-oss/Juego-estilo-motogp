'use strict';
/* Catálogo: cada juego devuelve { g, seats, step(dt, e, t) }.
   e = envolvente 0..1 (arranca, sostiene, frena); t = segundos de vuelta.
   Un asiento es un Object3D en la cadera del pasajero, mirando hacia -Z. */
function asiento(p, x, y, z, ry = 0) { const s = new THREE.Object3D(); s.position.set(x, y, z); s.rotation.y = ry; p.add(s); return s; }
const polar = (r, a) => [r * Math.cos(a), -r * Math.sin(a)];
function banderin(l, x, y, z, c) { l.cil(.05, 1.2, x, y + .6, z, 0xffffff, 6); l.tri(new V3(x, y + 1.2, z), new V3(x, y + .7, z), new V3(x + .9, y + .95, z), c, true); }

function crearCalesita() {
  const g = new THREE.Group(), seats = [], b = new Lote();
  b.cil(5.5, .4, 0, .2, 0, C.rojo, 32).cil(5.3, .1, 0, .43, 0, C.crema, 32); b.armar(g);
  const r = new THREE.Group(); g.add(r);
  const l = new Lote();
  l.cil(5, .14, 0, .6, 0, C.madera, 32).cil(1.1, 4.2, 0, 2.7, 0, C.crema, 16);
  for (let i = 0; i < 8; i++) { const [x, z] = polar(1.12, i / 8 * TAU); l.caja(.5, 2.4, .08, x, 2.7, z, i % 2 ? C.celeste : C.rosa, 0, i / 8 * TAU + PI / 2, 0); l.luz(x * 1.06, 4.1, z * 1.06, 0xfff0b0); }
  l.gajos(5.5, 4.7, .3, 7.1, 24, [C.rojo, C.crema]); l.gajos(5.5, 4.05, 5.5, 4.75, 24, [C.amarillo, C.celeste]);
  for (let i = 0; i < 32; i++) { const [x, z] = polar(5.6, i / 32 * TAU); l.luz(x, 4.72, z, 0xffe08a, .12); }
  l.bola(.35, 0, 7.3, 0, C.amarillo); banderin(l, 0, 7.5, 0, C.celeste);
  const cab = [], COL = [0xffffff, 0xf0c9a0, 0x8a5a3a, 0xb9d9f2];
  const geos = COL.map((c, i) => {
    const h = new Lote(), s = PALETA[i * 2 % 8];
    h.cil(.04, 4, 0, .9, .05, C.amarillo, 6).bola(.3, 0, 0, 0, c, 1, 1.05, 2.1);
    h.barra(new V3(0, .1, -.45), new V3(0, .72, -.8), .15, c, 8).bola(.19, 0, .74, -.98, c, .8, .85, 1.5);
    h.caja(.07, .5, .3, 0, .6, -.55, s, -.5); h.caja(.46, .08, .55, 0, .3, .02, s); h.caja(.63, .25, .4, 0, .1, .02, s);
    h.barra(new V3(0, .1, .6), new V3(0, -.35, .95), .07, s);
    for (const [x, z, k] of [[.15, -.4, -.35], [-.15, -.4, -.15], [.15, .4, .2], [-.15, .4, .4]]) h.barra(new V3(x, -.1, z), new V3(x, -.75, z + k), .065, c);
    return h.geometria();
  });
  const pon = (rad, n, d) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + d, [x, z] = polar(rad, a), o = new THREE.Mesh(geos[(i + (d ? 1 : 0)) % 4], MAT.solido); o.castShadow = true; o.position.set(x, 1.7, z); o.rotation.y = a; r.add(o); cab.push(o); seats.push(asiento(o, 0, .42, .05)); } };
  pon(4.2, 10, 0); pon(2.7, 6, .3);
  l.armar(r);
  let f = 0;
  return { g, seats, step(dt, e) { r.rotation.y += .62 * e * dt; f += 2.3 * e * dt; cab.forEach((o, i) => o.position.y = 1.7 + Math.sin(f + i * 1.9) * .38); } };
}

function crearTazas() {
  const g = new THREE.Group(), seats = [], b = new Lote();
  b.cil(5.7, .35, 0, .18, 0, C.violeta, 32); for (let i = 0; i < 24; i++) { const [x, z] = polar(5.65, i / 24 * TAU); b.luz(x, .4, z, i % 2 ? 0xff9ac8 : 0xfff0b0); } b.armar(g);
  const r = new THREE.Group(); g.add(r);
  const p = new Lote(); p.cil(5.3, .12, 0, .42, 0, C.crema, 32);
  for (let i = 0; i < 12; i++) { const [x, z] = polar(2.2, i / 12 * TAU); p.cil(.4, .02, x, .49, z, PALETA[i % 8], 12); }
  p.bola(1, 0, .9, 0, C.crema, 1.1, .85, 1.1, 14).cil(.35, .2, 0, 1.75, 0, C.rosa).bola(.16, 0, 1.95, 0, C.rosa); p.barra(new V3(.9, .8, 0), new V3(1.65, 1.5, 0), .16, C.crema); p.toro(.45, .09, -1.2, .95, 0, C.crema, 0, 0, 0, 16); p.armar(r);
  const tz = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, [x, z] = polar(3.7, a), t = new THREE.Group(), c = PALETA[[0, 2, 1, 4, 3, 5][i]]; t.position.set(x, .5, z); r.add(t); tz.push(t);
    const l = new Lote(); l.cil(1.3, .08, 0, .05, 0, 0xffffff, 20).gajos(.75, .1, 1.25, 1.25, 20, [c]).cil(.8, .1, 0, .2, 0, 0xffffff, 16).toro(1.25, .06, 0, 1.25, 0, 0xffffff, PI / 2, 0, 0, 20).toro(.35, .09, 1.35, .75, 0, c, 0, 0, 0, 12).cil(.08, .6, 0, .5, 0, C.gris, 8).cil(.34, .06, 0, .82, 0, C.amarillo, 14);
    l.armar(t); for (let k = 0; k < 3; k++) { const q = k / 3 * TAU, [u, v] = polar(.72, q); seats.push(asiento(t, u, .55, v, q + PI / 2)); }
  }
  return { g, seats, step(dt, e, t) { r.rotation.y += .75 * e * dt; tz.forEach((o, i) => o.rotation.y -= (2.1 + Math.sin(t * .7 + i) * 1.3) * (i % 2 ? 1 : -1) * e * dt); } };
}

function crearVuelta() {
  const g = new THREE.Group(), seats = [], Y = 14, R = 11, b = new Lote();
  b.caja(22, .3, 7, 0, .15, 0, C.azul).caja(6, .5, 5, 0, .4, 0, C.crema);
  for (const s of [-1, 1]) { for (const k of [-1, 1]) b.barra(new V3(k * 6, .2, s * 3.1), new V3(0, Y, s * 1.9), .28, 0xffffff, 8); b.barra(new V3(-3, Y / 2, s * 2.5), new V3(3, Y / 2, s * 2.5), .15, 0xffffff); b.cil(.55, .3, 0, Y, s * 2.1, C.rojo, 16, PI / 2); }
  b.armar(g);
  const w = new THREE.Group(); w.position.y = Y; g.add(w);
  const l = new Lote(); l.cil(.35, 4, 0, 0, 0, C.gris, 12, PI / 2);
  for (const s of [-1, 1]) {
    l.toro(R, .13, 0, 0, s * 1.35, C.rojo, 0, 0, 0, 48).toro(R * .55, .08, 0, 0, s * 1.35, 0xffffff, 0, 0, 0, 36);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, c = Math.cos(a), q = Math.sin(a); l.barra(new V3(c * .3, q * .3, s * 1.5), new V3(c * R, q * R, s * 1.35), .065, 0xffffff); for (let k = 3; k < 11; k += 1.6) l.luz(c * k, q * k, s * 1.5, PALETA[i % 4 + (k > 7 ? 0 : 1)], .11); }
    for (let i = 0; i < 56; i++) { const a = i / 56 * TAU; l.luz(Math.cos(a) * R, Math.sin(a) * R, s * 1.52, 0xfff0b0, .11); }
  }
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; l.caja(.1, .1, 2.7, Math.cos(a) * R, Math.sin(a) * R, 0, C.amarillo); }
  l.armar(w);
  const gs = [];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * TAU, c = PALETA[i % 8], o = new THREE.Group(); o.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); w.add(o); gs.push(o);
    const k = new Lote(); k.gajos(1.12, -.35, .1, .15, 10, [c, 0xffffff]).gajos(.85, -2.5, 1.05, -1.5, 12, [c]).cil(.86, .08, 0, -2.5, 0, C.grisO, 12).toro(1.05, .05, 0, -1.5, 0, 0xffffff, PI / 2, 0, 0, 14);
    for (const s of [-1, 1]) k.cil(.04, 1.3, 0, -.9, s * 1, 0xffffff, 6).caja(.35, .08, 1.1, s * .55, -2.05, 0, C.madera);
    k.armar(o); seats.push(asiento(o, .5, -1.98, .0, PI / 2), asiento(o, -.5, -1.98, 0, -PI / 2));
  }
  return { g, seats, step(dt, e) { w.rotation.z += .2 * e * dt; for (const o of gs) o.rotation.z = -w.rotation.z; } };
}

function crearBarco() {
  const g = new THREE.Group(), seats = [], Y = 10.2, b = new Lote();
  b.caja(18, .3, 7, 0, .15, 0, C.turq);
  for (const s of [-1, 1]) { for (const k of [-1, 1]) b.barra(new V3(k * 5, .2, s * 2.6), new V3(0, Y, s * 2.1), .24, C.amarillo, 8); for (let i = 1; i < 9; i++) for (const k of [-1, 1]) b.luz(k * 5 * (1 - i / 9), .2 + (Y - .2) * i / 9, s * (2.85 - .5 * i / 9), 0xffe08a); }
  b.cil(.3, 4.8, 0, Y, 0, C.rojo, 12, PI / 2).armar(g);
  const w = new THREE.Group(); w.position.y = Y; g.add(w);
  const l = new Lote(), n = 14, sec = [];
  for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * 5.4, u = Math.abs(x / 5.4), hw = 1.35 * (1 - u ** 4 * .9), k = -9 + .1 * x * x, t = k + 1.35 + u ** 3 * 1.3; sec.push([new V3(x, k, 0), new V3(x, k + .55, hw * .8), new V3(x, t, hw), new V3(x, k + .55, -hw * .8), new V3(x, t, -hw), new V3(x, k + .5, hw * .8), new V3(x, k + .5, -hw * .8)]); }
  for (let i = 0; i < n; i++) { const a = sec[i], c = sec[i + 1]; for (const [p, q, col] of [[0, 1, C.rojo], [1, 2, C.madera], [0, 3, C.rojo], [3, 4, C.madera], [5, 6, 0xd9a066]]) l.quad(a[p], c[p], c[q], a[q], col, true); for (const s of [2, 4]) { l.barra(a[s], c[s], .09, C.amarillo); l.luz(a[s].x, a[s].y + .1, a[s].z * 1.04, 0xffe08a, .1); } }
  for (const s of [-1, 1]) for (const k of [-1, 1]) l.barra(new V3(0, 0, s * 1.7), new V3(k * 3, -7, s * 1.25), .11, 0xffffff);
  l.bola(.32, 5.75, -3.1, 0, C.amarillo).cono(.25, .7, 6.1, -2.8, 0, C.amarillo, 8, 0, 0, -1).bola(.32, -5.75, -3.1, 0, C.amarillo);
  for (const x of [-4, -2.9, -1.8, -.8, .8, 1.8, 2.9, 4]) { const y = -8.02 + .1 * x * x, s = Math.sign(x); l.caja(.4, .1, 1.7, x, y, 0, C.azul).caja(.1, .7, 1.7, x + s * .26, y + .3, 0, C.azul); for (const z of [-.45, .45]) seats.push(asiento(w, x, y + .08, z, s * PI / 2)); }
  l.armar(w); let f = 0;
  return { g, seats, step(dt, e, t) { f += dt * 1.05; w.rotation.z = Math.sin(f) * 1.18 * suave(t / 13) * e; if (!e) f = 0; } };
}

function crearCaida() {
  const g = new THREE.Group(), seats = [], H = 36, b = new Lote();
  b.caja(10.5, .3, 10.5, 0, .15, 0, C.oscuro);
  for (const x of [-.8, .8]) for (const z of [-.8, .8]) b.caja(.22, H, .22, x, H / 2, z, C.naranja);
  for (let y = 1, i = 0; y < H - 1; y += 1.6, i++) for (let k = 0; k < 4; k++) { const a = k * PI / 2, [x, z] = polar(.8, a), d = i % 2 ? 1 : -1, q = polar(.8, a + PI / 2); b.barra(new V3(x + q[0] * d, y, z + q[1] * d), new V3(x - q[0] * d, y + 1.6, z - q[1] * d), .06, 0xffffff, 5); if (k % 2) b.luz(x * 1.2, y, z * 1.2, i % 3 ? 0xff9a4a : 0xffffff, .12); }
  b.cil(1.9, .5, 0, H + .2, 0, C.rojo, 16).gajos(1.9, H + .45, .2, H + 2.2, 12, [C.amarillo, C.rojo]); for (let i = 0; i < 14; i++) { const [x, z] = polar(1.95, i / 14 * TAU); b.luz(x, H + .2, z, 0xffffff, .14); } banderin(b, 0, H + 2, 0, C.celeste); b.armar(g);
  const w = new THREE.Group(); g.add(w); const l = new Lote();
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2, o = new THREE.Matrix4().makeRotationY(a - PI / 2), pt = (x, y, z) => new V3(x, y, z).applyMatrix4(o), s = (sx, sy, sz, x, y, z, c) => { const p = pt(x, y, z); l.caja(sx, sy, sz, p.x, p.y, p.z, c, 0, a - PI / 2, 0); };
    s(3.1, .5, .3, 0, .5, -1.25, C.rojo); s(3.1, .2, .3, 0, 1.8, -1.2, C.rojo);
    for (const i of [-1, 0, 1]) { s(.75, .12, .6, i, .55, -1.75, C.oscuro); s(.75, 1.25, .16, i, 1.15, -1.45, C.azul); for (const q of [-.33, .33]) s(.09, .09, .55, i + q, 1.35, -1.8, C.amarillo); const p = pt(i, .68, -1.72); seats.push(asiento(w, p.x, p.y, p.z, a - PI / 2)); }
  }
  l.armar(w); w.position.y = .6; let y = .6, v = 0;
  return { g, seats, step(dt, e, t) {
    if (t <= 0) { y = .6; v = 0; }
    else if (t < 1.5) { y = .6; v = 0; }
    else if (t < 12) { y = lerp(.6, 32, suave((t - 1.5) / 10.5)); v = 0; }
    else if (t < 14.5) y = 32;
    else if (t < 25) { const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { let a = -9.8; if (y < 13) a += (13 - y) * 4.9 - v * (v > 0 ? 1.1 : .25); v += a * h; y = Math.max(.6, y + v * h); } }
    else y += (.6 - y) * Math.min(1, dt * 1.6);
    w.position.y = y;
  } };
}

function crearSillas() {
  const g = new THREE.Group(), seats = [], b = new Lote();
  b.cil(7.6, .25, 0, .12, 0, C.verde, 36).cil(1.5, .6, 0, .4, 0, C.crema, 20).cil(.75, 7, 0, 3.8, 0, C.crema, 16);
  for (let i = 0; i < 6; i++) b.cil(.77, .25, 0, 1.2 + i, 0, i % 2 ? C.rojo : C.amarillo, 16); b.armar(g);
  const r = new THREE.Group(); g.add(r); const l = new Lote();
  l.cil(.55, 4, 0, -1.6, 0, C.gris, 14).gajos(4.3, 0, 4.3, .9, 28, [C.rojo, C.amarillo]).gajos(4.3, .9, .4, 2.3, 28, [C.crema, C.rojo]).gajos(.9, -1.6, 4.3, 0, 28, [C.crema, C.celeste]).bola(.4, 0, 2.5, 0, C.amarillo); banderin(l, 0, 2.7, 0, C.rojo);
  for (let i = 0; i < 28; i++) { const [x, z] = polar(4.35, i / 28 * TAU); l.luz(x, .05, z, 0xffe08a).luz(x, .9, z, 0xff8a8a); if (i % 2) { const [u, v] = polar(2.6, i / 28 * TAU); l.luz(u, -.85, v, 0xffffff, .1); } } l.armar(r);
  const q = new Lote(); for (const x of [-.28, .28]) for (const z of [-.2, .22]) q.barra(new V3(x * .6, 0, 0), new V3(x, -4.3, z), .018, 0xdddddd, 4);
  q.caja(.62, .08, .5, 0, -5, 0, C.rojo).caja(.62, .6, .07, 0, -4.7, .25, C.rojo).caja(.06, .5, .46, .31, -4.72, 0, C.amarillo).caja(.06, .5, .46, -.31, -4.72, 0, C.amarillo).caja(.6, .05, .05, 0, -4.6, -.25, C.amarillo); const gq = q.geometria(), ps = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, o = new THREE.Group(), [x, z] = polar(3.75, a); o.position.set(x, .05, z); o.rotation.y = a; o.rotation.order = 'YXZ'; r.add(o); const m = new THREE.Mesh(gq, MAT.solido); m.castShadow = true; o.add(m); ps.push(o); seats.push(asiento(o, 0, -4.94, .02)); }
  r.position.y = 6.3; let w = 0;
  return { g, seats, step(dt, e, t) { w = 1.28 * e; r.rotation.y += w * dt; r.position.y = 6.3 + 3.2 * suave(e * 1.3); const th = Math.atan(w * w * 7 / 9.8); ps.forEach((o, i) => { o.rotation.z = th + Math.sin(t * 1.3 + i * 2) * .04 * e; }); } };
}

function crearMartillo() {
  const g = new THREE.Group(), seats = [], Y = 13, b = new Lote();
  b.caja(22, .3, 11, 0, .15, 0, C.oscuro);
  for (const s of [-1, 1]) { for (const k of [-1, 1]) b.barra(new V3(k * 4.5, .2, s * 4.7), new V3(0, Y, s * 1.4), .38, C.violeta, 8); for (let i = 1; i < 10; i++) for (const k of [-1, 1]) b.luz(k * 4.5 * (1 - i / 10), .2 + (Y - .2) * i / 10, s * (5.1 - 3.3 * i / 10), i % 2 ? 0xd79aff : 0x8ae9ff); b.cil(.9, .4, 0, Y, s * 1.5, C.amarillo, 18, PI / 2); }
  b.cil(.45, 3, 0, Y, 0, C.gris, 12, PI / 2).armar(g);
  const w = new THREE.Group(); w.position.y = Y; g.add(w); const l = new Lote();
  l.caja(.7, 8.4, .7, 0, -4.2, 0, 0xffffff).caja(1.3, 3, 1.3, 0, 2, 0, C.rojo).cil(.9, .5, 0, -8.4, 0, C.amarillo, 16); for (let i = 1; i < 8; i++) l.luz(.4, -i, 0, 0xff8ad0).luz(-.4, -i, 0, 0xff8ad0); l.armar(w);
  const d = new THREE.Group(); d.position.y = -9; w.add(d); const q = new Lote(); q.cil(2, .5, 0, 0, 0, C.rojo, 24).cil(.6, .7, 0, .2, 0, C.amarillo, 14);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, ry = a - PI / 2, [x, z] = polar(2.35, a), [u, v] = polar(2.02, a); q.caja(.62, .1, .5, x, -.45, z, C.oscuro, 0, ry).caja(.62, 1.15, .14, u, .1, v, C.azul, 0, ry); const [m, n] = polar(2.45, a); q.caja(.5, .08, .08, m, .1, n, C.amarillo, 0, ry); q.luz(u, .72, v, 0xfff0b0, .09); seats.push(asiento(d, x, -.35, z, ry)); }
  q.armar(d); let f = 0;
  return { g, seats, step(dt, e, t) { f += dt * .98; w.rotation.z = Math.sin(f) * 2.05 * suave(t / 18) * e; d.rotation.y += 1.15 * e * dt; if (!e) f = 0; } };
}

function crearAutitos() {
  const g = new THREE.Group(), seats = [], b = new Lote(), X = 9, Z = 7;
  b.caja(19.4, .3, 15.4, 0, .15, 0, C.azul).caja(18, .06, 14, 0, .33, 0, 0x3c4658);
  for (const s of [-1, 1]) { b.caja(19, .5, .4, 0, .5, s * (Z + .2), C.amarillo).caja(.4, .5, 14.8, s * (X + .2), .5, 0, C.amarillo); b.caja(19, .12, .42, 0, .78, s * (Z + .2), C.rojo).caja(.42, .12, 14.8, s * (X + .2), .78, 0, C.rojo); }
  for (const x of [-X - .2, 0, X + .2]) for (const z of [-Z - .2, Z + .2]) b.cil(.2, 5, x, 2.8, z, 0xffffff, 8);
  b.caja(20, .2, 16, 0, 5.2, 0, C.grisO);
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) b.caja(1, 1.1, .2, -9.5 + i, 5.5, s * 8, i % 2 ? C.rojo : C.crema);
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) b.caja(.2, 1.1, 1, s * 10, 5.5, -7.5 + i, i % 2 ? C.rojo : C.crema);
  for (let i = 0; i <= 20; i++) for (const s of [-1, 1]) b.luz(-10 + i, 4.9, s * 8.1, 0xffe08a); for (let i = 0; i <= 16; i++) for (const s of [-1, 1]) b.luz(s * 10.1, 4.9, -8 + i, 0xffe08a);
  for (let i = -4; i <= 4; i++) for (const z of [-4, 0, 4]) b.luz(i * 2, 5, z, PALETA[(i + 8) % 8], .12); b.armar(g);
  const autos = [];
  for (let i = 0; i < 9; i++) {
    const c = PALETA[i % 8], o = new THREE.Group(), l = new Lote();
    l.cil(.95, .28, 0, .28, -.35, 0x22252e, 18).caja(1.9, .28, 1.3, 0, .28, .35, 0x22252e).cil(.86, .35, 0, .5, -.3, c, 18).caja(1.66, .35, 1.2, 0, .5, .3, c).caja(1.5, .75, .3, 0, .9, .85, c).caja(1.1, .12, .55, 0, .62, .35, C.oscuro).caja(.5, .03, 1, 0, .69, -.65, 0xffffff).toro(.2, .035, 0, .98, -.22, 0x111111, -.5, 0, 0, 14).barra(new V3(0, .65, -.4), new V3(0, .98, -.22), .03, 0x222222);
    l.cil(.03, 3.9, 0, 3.1, .95, C.gris, 5).luz(-.5, .6, -1.02, 0xfff6d0, .09).luz(.5, .6, -1.02, 0xfff6d0, .09); l.armar(o); g.add(o);
    const A = { o, v: 0, vx: 0, vz: 0, yaw: 0, tx: 0, tz: 0, tt: 0, st: 0, i }; const x0 = -6 + (i % 3) * 6, z0 = -4.5 + (i / 3 | 0) * 4.5; A.x = A.x0 = x0; A.z = A.z0 = z0; autos.push(A); seats.push(asiento(o, 0, .72, .38));
  }
  const R = {
    g, seats, autos, manejable: true, ctl: { x: 0, y: 0 }, piloto: -1, golpes: 0,
    step(dt, e, t) {
      if (!e) { for (const a of autos) { a.x = a.x0; a.z = a.z0; a.v = a.vx = a.vz = a.yaw = 0; a.o.position.set(a.x, .36, a.z); a.o.rotation.y = 0; } return; }
      for (const a of autos) {
        let acel, gir;
        if (a.i === R.piloto) { acel = R.ctl.y; gir = -R.ctl.x; }
        else {
          a.tt -= dt; if (a.tt <= 0) { a.tt = azar(1.5, 4); const ob = Math.random() < .4 ? elegir(autos) : null; a.tx = ob ? ob.x : azar(-7, 7); a.tz = ob ? ob.z : azar(-5, 5); }
          let d = Math.atan2(-(a.tx - a.x), -(a.tz - a.z)) - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); gir = clamp(d * 2, -1, 1); acel = a.st > 0 ? -.8 : .85; if (a.st > 0) a.st -= dt;
        }
        const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw); let vf = a.vx * fx + a.vz * fz, sx = a.vx - vf * fx, sz = a.vz - vf * fz;
        vf += (acel * 5.2 * e - vf) * Math.min(1, dt * 2.2); const k = Math.exp(-dt * 3.5); a.vx = vf * fx + sx * k; a.vz = vf * fz + sz * k; a.yaw += gir * 2.5 * dt * clamp(.35 + Math.abs(vf) / 3, 0, 1) * (vf < -.3 ? -1 : 1) * e; a.x += a.vx * dt; a.z += a.vz * dt;
        const pega = v => { if (v > 1.6) { if (a.i === R.piloto) { R.golpes++; R.alGolpe?.(v); } else a.st = azar(.3, .8); } };
        if (Math.abs(a.x) > X - 1.1) { const s = Math.sign(a.x); a.x = s * (X - 1.1); if (a.vx * s > 0) { pega(a.vx * s); a.vx *= -.6; } }
        if (Math.abs(a.z) > Z - 1.1) { const s = Math.sign(a.z); a.z = s * (Z - 1.1); if (a.vz * s > 0) { pega(a.vz * s); a.vz *= -.6; } }
      }
      for (let i = 0; i < autos.length; i++) for (let j = i + 1; j < autos.length; j++) {
        const a = autos[i], c = autos[j], dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || .01; if (d > 2.1) continue;
        const nx = dx / d, nz = dz / d, p = (2.1 - d) / 2, v = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz; a.x -= nx * p; a.z -= nz * p; c.x += nx * p; c.z += nz * p;
        if (v > 0) { const im = v * .95; a.vx -= im * nx; a.vz -= im * nz; c.vx += im * nx; c.vz += im * nz; if (v > 1.3) { if (i === R.piloto || j === R.piloto) { R.golpes++; R.alGolpe?.(v); } a.st = azar(.5); c.st = azar(.5); } }
      }
      for (const a of autos) { a.o.position.set(a.x, .36, a.z); a.o.rotation.y = a.yaw; }
    },
  };
  R.step(0, 0, 0); return R;
}

/* ---------- Puestos (frente hacia +Z) ---------- */
function puesto(c1, c2, arriba) {
  return () => {
    const g = new THREE.Group(), l = new Lote();
    l.caja(3.2, .15, 3, 0, .08, 0, C.crema).caja(3, 1.1, .2, 0, .65, .9, c1).caja(.2, 2.6, 2.6, -1.4, 1.4, -.3, c1).caja(.2, 2.6, 2.6, 1.4, 1.4, -.3, c1).caja(3, 2.6, .2, 0, 1.4, -1.5, c2).caja(3.2, .12, .6, 0, 1.25, 1, 0xffffff).caja(3.2, .2, 3.2, 0, 2.75, -.1, c1);
    for (let i = 0; i < 8; i++) { const x = -1.6 + i * .4; l.quad(new V3(x, 2.7, 1.2), new V3(x + .4, 2.7, 1.2), new V3(x + .4, 2.2, 2), new V3(x, 2.2, 2), i % 2 ? 0xffffff : c1, true); l.luz(x + .2, 2.15, 2.02, 0xffe08a, .07); }
    arriba(l); l.armar(g);
    const v = { cR: new THREE.Color(0xffffff), cP: new THREE.Color(0x26304a), cC: new THREE.Color(0xe0a87e), cH: new THREE.Color(c1) };
    return { g, seats: [], vendedor: [asiento(g, 0, .95, 0, PI), v], step() { } };
  };
}
const crearPochoclos = puesto(C.rojo, C.crema, l => { l.caja(1.2, 1, 1.2, 0, 3.3, 0, 0xffffff); for (let i = -1; i < 2; i++) l.caja(.2, 1.02, 1.22, i * .4, 3.3, 0, C.rojo); const r = semilla(3); for (let i = 0; i < 26; i++) l.bola(.2, (r() - .5) * 1.1, 3.85 + r() * .35, (r() - .5) * 1.1, r() > .4 ? 0xfff3c4 : 0xffd45e, 1, 1, 1, 6); });
const crearHelados = puesto(C.rosa, 0xc8f0ea, l => l.cono(.55, 1.5, 0, 3.55, 0, 0xd9964a, 12, PI).bola(.62, 0, 4.4, 0, 0xffb3cf).bola(.5, .05, 5, 0, 0xfff3d6).bola(.38, 0, 5.5, 0, 0x8a4f2b).bola(.13, 0, 5.9, 0, C.rojo));
const crearPanchos = puesto(C.amarillo, C.naranja, l => { l.cil(.45, 2, 0, 3.3, .25, 0xd9964a, 12, 0, 0, PI / 2).cil(.45, 2, 0, 3.3, -.35, 0xd9964a, 12, 0, 0, PI / 2).cil(.3, 2.5, 0, 3.6, -.05, 0xb9402a, 12, 0, 0, PI / 2); for (let i = 0; i < 7; i++) l.caja(.4, .1, .12, -1 + i * .33, 3.92, -.05 + (i % 2 ? .1 : -.1), C.amarillo, 0, i % 2 ? .6 : -.6); });
function crearBanos() {
  const g = new THREE.Group(), l = new Lote();
  l.caja(3.5, 2.8, 3, 0, 1.4, -.2, 0xd4eefb).caja(3.9, .25, 3.5, 0, 2.9, -.2, C.azul);
  for (const [x, c] of [[-.85, C.azul], [.85, C.rosa]]) { l.caja(1, 2.1, .1, x, 1.1, 1.32, c).bola(.15, x, 1.75, 1.4, 0xffffff, 1, 1, .4).caja(.32, .5, .06, x, 1.3, 1.4, 0xffffff); l.luz(x, 2.5, 1.4, 0xdff4ff, .09); } l.armar(g);
  return { g, seats: [], step() { } };
}

/* ---------- Decoración (instanciada) ---------- */
const DECO = {
  jacaranda(l) { l.barra(new V3(0, 0, 0), new V3(.1, 2.6, 0), .2, 0x6b4a35).barra(new V3(.05, 1.8, 0), new V3(-.8, 3.2, .3), .1, 0x6b4a35).barra(new V3(.05, 1.8, 0), new V3(.9, 3.1, -.3), .1, 0x6b4a35); for (const [x, y, z, r, c] of [[0, 4, 0, 1.5, 0x8d6fd6], [-1.1, 3.5, .4, 1, 0x7a5cc4], [1.1, 3.5, -.3, 1.05, 0xa78be6], [.2, 3.5, 1.1, .9, 0x9a7de0], [-.1, 3.4, -1.1, .95, 0x7a5cc4]]) l.bola(r, x, y, z, c, 1, .75, 1, 8); },
  arbol(l) { l.barra(new V3(0, 0, 0), new V3(0, 2.2, 0), .22, 0x6d4a30); for (const [x, y, z, r, c] of [[0, 3.6, 0, 1.45, 0x3f9b46], [-.8, 2.9, .5, .95, 0x348a3e], [.9, 3, -.3, 1, 0x53b155], [.1, 4.5, .2, .9, 0x62bd5c]]) l.bola(r, x, y, z, c, 1, .9, 1, 8); },
  pino(l) { l.cil(.2, 1, 0, .5, 0, 0x6d4a30, 7); for (let i = 0; i < 4; i++) l.cono(1.5 - i * .32, 1.7, 0, 1.7 + i * 1.05, 0, [0x1f6b45, 0x277a4f, 0x2f8a58, 0x3a9a64][i], 9, 0, i, 0); },
  flores(l) { l.cil(1.6, .2, 0, .1, 0, 0x7a5236, 14).cil(1.7, .14, 0, .07, 0, 0xffffff, 14); const r = semilla(7); for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.45, x = Math.cos(a) * d, z = Math.sin(a) * d, h = .35 + r() * .35; l.caja(.05, h, .05, x, .2 + h / 2, z, 0x3f9b46).bola(.15, x, .2 + h, z, [C.rojo, C.amarillo, C.rosa, 0xffffff, C.violeta][i % 5], 1, .7, 1, 5); } },
  banco(l) { for (const z of [-.25, 0, .25]) l.caja(2, .07, .2, 0, .55, z, C.madera); for (const y of [.85, 1.1]) l.caja(2, .18, .06, 0, y, -.4, C.madera, -.15); for (const x of [-.8, .8]) l.caja(.1, .55, .7, x, .27, 0, C.oscuro).caja(.08, .7, .08, x, .9, -.42, C.oscuro); },
  farol(l) { l.cil(.25, .3, 0, .15, 0, C.oscuro, 8).cil(.08, 3.8, 0, 2, 0, C.oscuro, 8).caja(1.5, .07, .07, 0, 3.6, 0, C.oscuro); for (const x of [-.7, .7]) { l.cono(.28, .2, x, 3.58, 0, C.oscuro, 8); l.luz(x, 3.32, 0, 0xffdf9a, .24); l.luz(x, 3.32, 0, 0xffdf9a, .2); } l.luz(0, 4, 0, 0xffdf9a, .2); },
  globos(l) { l.caja(1, .7, .7, 0, .6, 0, C.rojo).cil(.3, .1, -.4, .3, .4, 0x222222, 10, PI / 2).cil(.3, .1, .4, .3, .4, 0x222222, 10, PI / 2); const r = semilla(5); for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .2 + r() * .85, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 2.9 + r() * 1.5; l.bola(.36, x, y, z, PALETA[i % 8], 1, 1.2, 1, 8); l.barra(new V3(0, .9, 0), new V3(x, y - .4, z), .012, 0xffffff, 3); } },
  fuente(l) { l.cil(1.8, .6, 0, .3, 0, 0xe6ddcb, 20).cil(1.6, .06, 0, .6, 0, 0x45b9e8, 20).cil(.25, 1.6, 0, 1, 0, 0xe6ddcb, 10).cil(.9, .2, 0, 1.8, 0, 0xe6ddcb, 16).cil(.78, .05, 0, 1.91, 0, 0x7fd4f5, 14).bola(.25, 0, 2.1, 0, 0xe6ddcb); for (let i = 0; i < 8; i++) { const [x, z] = polar(.85, i / 8 * TAU), [u, v] = polar(1.3, i / 8 * TAU); l.barra(new V3(x, 1.85, z), new V3(u, .6, v), .05, 0xc8f0ff, 4); l.luz(u, .7, v, 0x8ae0ff, .07); } },
};

/* tipo: juego | puesto | deco. emo = emoción 1..10 */
const DEFS = {
  calesita: { n: 'Calesita', w: 3, h: 3, $: 1500, emo: 3, dur: 32, crear: crearCalesita },
  tazas: { n: 'Tazas locas', w: 3, h: 3, $: 2200, emo: 4, dur: 30, crear: crearTazas },
  vuelta: { n: 'Vuelta al mundo', w: 6, h: 3, $: 4500, emo: 5, dur: 48, crear: crearVuelta },
  autitos: { n: 'Autitos chocadores', w: 5, h: 4, $: 3800, emo: 6, dur: 60, crear: crearAutitos, nota: 'Lo manejás vos' },
  sillas: { n: 'Sillas voladoras', w: 4, h: 4, $: 3600, emo: 6, dur: 34, crear: crearSillas },
  barco: { n: 'Barco pirata', w: 5, h: 3, $: 4200, emo: 7, dur: 38, crear: crearBarco },
  martillo: { n: 'Martillo', w: 6, h: 3, $: 6500, emo: 9, dur: 46, crear: crearMartillo },
  caida: { n: 'Caída libre', w: 3, h: 3, $: 6000, emo: 9, dur: 29, crear: crearCaida },
  rusa: { n: 'Montaña rusa a medida', w: 3, h: 6, $: 2500, emo: 5, rusa: 1, nota: 'La armás vos' },
  rusa1: { n: 'El Yacaré', w: 3, h: 6, $: 6800, emo: 6, rusa: 1, nota: 'Ya armada' },
  rusa2: { n: 'El Pampero', w: 3, h: 6, $: 11500, emo: 9, rusa: 1, nota: 'Ya armada, con loop' },
  pochoclos: { n: 'Pochoclos', w: 1, h: 1, $: 500, puesto: 'hambre', precio: 15, crear: crearPochoclos },
  helados: { n: 'Helados', w: 1, h: 1, $: 550, puesto: 'hambre', precio: 18, crear: crearHelados },
  panchos: { n: 'Panchos', w: 1, h: 1, $: 600, puesto: 'hambre', precio: 22, crear: crearPanchos },
  banos: { n: 'Baños', w: 1, h: 1, $: 400, puesto: 'pis', precio: 2, crear: crearBanos },
  jacaranda: { n: 'Jacarandá', $: 60, deco: 1, alto: 6 }, arbol: { n: 'Árbol', $: 40, deco: 1, alto: 6 }, pino: { n: 'Pino', $: 40, deco: 1, alto: 7 }, flores: { n: 'Flores', $: 30, deco: 1, alto: 2 },
  banco: { n: 'Banco', $: 50, deco: 1, alto: 2 }, farol: { n: 'Farol', $: 80, deco: 1, alto: 5 }, globos: { n: 'Globos', $: 90, deco: 1, alto: 5 }, fuente: { n: 'Fuente', $: 300, deco: 1, alto: 3 },
};
for (const k in DEFS) { const d = DEFS[k]; d.w ||= 1; d.h ||= 1; if (d.deco) d.crear = () => { const l = new Lote(); DECO[k](l); return { g: l.armar(), seats: [], step() { } }; }; }
const CATS = [['Juegos', ['calesita', 'tazas', 'vuelta', 'autitos', 'sillas', 'barco', 'martillo', 'caida']], ['Montañas rusas', ['rusa', 'rusa1', 'rusa2']], ['Puestos', ['pochoclos', 'helados', 'panchos', 'banos']], ['Decoración', ['jacaranda', 'arbol', 'pino', 'flores', 'banco', 'farol', 'globos', 'fuente']]];
