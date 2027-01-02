'use strict';
/* The Ledger's fleet. ai() sets motion; the engine moves, collides and draws. */
const aimAt = e => { /* what this ship is after */
  if (lamp) return lamp;
  const live = allies.filter(a => !a.lost); if (e.want === undefined) e.want = rng() < 0.45; if (live.length && !e.want) { let b = live[0]; for (const a of live) if (hyp(a.x - e.x, a.y - e.y) < hyp(b.x - e.x, b.y - e.y)) b = a; return b; }
  return me;
};
const every = (e, s, off) => { const p = s / D().rate; e.cd = e.cd === undefined ? (off === undefined ? p * 0.6 : off) : e.cd; return e.cd <= 0 ? (e.cd = p, true) : false; };
const cd = (e, dt) => { if (e.cd !== undefined) e.cd -= dt; };
const go = (e, a, sp) => { e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp; };

const FOES = {
  clip: { hp: 9, r: 17, sparks: 1, ram: 6, ai(e, dt) {
    if (lamp) { const a = angTo(e, lamp); go(e, a + Math.sin(e.t * 3 + e.seed) * 0.7, 96); e.rot = a + Math.PI; return; }
    if (e.free) { const a = angTo(e, aimAt(e)); e.dir = turn(e.dir === undefined ? a : e.dir, a, dt * 1.2); go(e, e.dir, 210); e.rot = e.dir + Math.PI; if (e.t > 5) e.free = false; return; }
    e.vx = -(e.sp || 190); e.y = e.y0 + Math.sin(e.t * 2.6 + (e.ph || 0)) * (e.amp === undefined ? 50 : e.amp); e.rot = Math.cos(e.t * 2.6 + (e.ph || 0)) * 0.35;
  }, draw(c, e, f) { spr(c, 'clip', e.x, e.y, e.rot, 1, 1, 1, f); } },
  quill: { hp: 20, r: 23, sparks: 2, ram: 9, spr: 'quill', ai(e, dt) {
    cd(e, dt); const T = aimAt(e), a = angTo(e, T);
    if (lamp) { const d = hyp(e.x - lamp.x, e.y - lamp.y), want = 250; go(e, a + (d < want + 20 ? Math.PI / 2 : 0), d < want + 20 ? 70 : 130); e.rot = a + Math.PI; if (d < want + 120 && every(e, 2.1)) { ink(e.x, e.y, a, 250, { spr: 'dart' }); AU.play('ink'); } return; }
    if (e.k === 0) { const X = V.W * (e.hold || 0.74); e.vx = (X - e.x) * 2.2; e.y = e.y0 + Math.sin(e.t * 1.6) * 24; e.rot = a + Math.PI; if (e.t > 1.1 && every(e, 0.62)) { ink(e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, a, 300, { spr: 'dart' }); AU.play('ink'); e.n = (e.n || 0) + 1; if (e.n >= 4) { e.k = 1; e.da = a; } } }
    else { go(e, e.da, Math.min(620, 120 + (e.q = (e.q || 0) + dt) * 900)); e.rot = e.da + Math.PI; }
  } },
  stamp: { hp: 58, r: 29, sparks: 3, gift: 0.08, ram: 18, heavy: true, spr: 'stamp', ai(e, dt) {
    if (lamp) { const a = angTo(e, lamp); if (e.t < 1.5) go(e, a, 60); else { if (!e.w) { e.w = 1; AU.play('warn'); } go(e, a, Math.min(190, 40 + (e.t - 1.5) * 90)); } e.rot = a + Math.PI; return; }
    const T = aimAt(e);
    if (e.k === 0) { e.vx = e.x > V.W * 0.82 ? -210 : -26; e.vy = clamp((T.y - e.y) * 1.6, -130, 130); if (e.t > 1.3 && Math.abs(T.y - e.y) < 34) { e.k = 1; e.q = 0; AU.play('warn'); } if (e.t > 7) { e.k = 1; e.q = 0; } }
    else if (e.k === 1) { e.q += dt; e.vx = 60; e.vy = 0; if (e.q > 0.55) e.k = 2; } else { e.vx = -720; e.vy = 0; }
  }, draw(c, e, f) { const j = e.k === 1 ? Math.sin(e.t * 70) * 3 : 0; if (e.k === 1) { c.globalAlpha = 0.28; c.fillStyle = C.red; c.fillRect(0, e.y - 30, e.x - 34, 60); c.globalAlpha = 1; } spr(c, 'stamp', e.x + j, e.y, lamp ? e.rot : 0, 1, 1, 1, f); } },
  envelope: { hp: 46, r: 32, sparks: 3, gift: 0.1, ram: 14, heavy: true, ai(e, dt) {
    if (lamp) { const a = angTo(e, lamp), d = hyp(e.x - lamp.x, e.y - lamp.y); go(e, a, d > 330 ? 80 : 14); } else { e.vx = e.x > V.W * 0.8 ? -130 : -38; e.y = e.y0 + Math.sin(e.t * 1.4) * 26; }
    e.op = Math.max(0, (e.op || 0) - dt); cd(e, dt); if (e.t > 1.6 && e.x < V.W - 20 && e.x > 0 && (e.n || 0) < 3 && every(e, 2.6, 0)) { e.n = (e.n || 0) + 1; e.op = 0.9; for (const s of [-1, 0, 1]) { const k = spawn('clip', 0, { x: e.x - 10, y: e.y - 8 + s * 15, free: !lamp, dir: Math.PI + s * 0.7 }); k.y0 = k.y; } AU.play('pop'); }
  }, draw(c, e, f) { spr(c, e.op > 0 ? 'envelopeOpen' : 'envelope', e.x, e.y, Math.sin(e.t * 1.4) * 0.08, 1, 1, 1, f); } },
  seal: { hp: 26, r: 24, sparks: 2, ram: 16, spr: 'seal', ai(e, dt) {
    if (lamp) go(e, angTo(e, lamp), 74); else { e.vx = -92; e.vy = Math.sin(e.t + e.seed) * 22; } e.rot += dt * 0.8;
    if (!lamp && e.k === 0 && hyp(e.x - me.x, e.y - me.y) < 130) { e.k = 1; e.q = 0.6; AU.play('warn'); } if (e.k === 1) { e.q -= dt; e.scale = 1 + Math.sin(e.q * 50) * 0.1; if (e.q <= 0) { e.hp = 0; kill(e, FOES.seal); } }
  }, die(e) { if (!lamp) ring(e.x, e.y, SAVE.diff === 'hard' ? 10 : 7, 165, e.rot); } },
  scale: { hp: 120, r: 40, sparks: 6, gift: 0.25, ram: 26, heavy: true, spr: 'scale', ai(e, dt) {
    cd(e, dt); const T = aimAt(e), a = angTo(e, T);
    if (lamp) { const d = hyp(e.x - lamp.x, e.y - lamp.y); go(e, a + (d < 300 ? Math.PI / 2 : 0), d < 300 ? 44 : 70); } else { e.vx = e.x > V.W * (e.hold || 0.76) ? -150 : Math.sin(e.t * 0.7) * 16; e.y = e.y0 + Math.sin(e.t * 1.1) * 80; if (e.t > 16) e.vx = -130; }
    if (e.t > 1.2 && every(e, 1.25)) { e.s = -(e.s || 1); fan(e.x + e.s * 30, e.y + 16, a, lamp ? 1 : 3, 0.44, 225); AU.play('ink'); } e.rot = Math.sin(e.t * 2.5) * 0.12;
  } },
  inkpot: { hp: 40, r: 27, sparks: 3, gift: 0.08, heavy: true, ai(e, dt) { cd(e, dt); e.vx = -GAME.speed * 1.5; if (e.x < V.W - 10 && e.x > 60 && every(e, 1.5)) { const a = angTo(e, aimAt(e)); fan(e.x, e.y + (e.up ? 26 : -26), a, 2, 0.16, 250); AU.play('ink'); } }, draw(c, e, f) { spr(c, 'inkpot', e.x, e.y, e.up ? Math.PI : 0, 1, 1, 1, f); } },
  blot: { hp: 44, r: 27, sparks: 2, ram: 12, spr: 'blot', ai(e, dt) { const a = angTo(e, aimAt(e)); e.dir = turn(e.dir === undefined ? Math.PI : e.dir, a, dt * 1.5); go(e, e.dir, e.small ? 150 : 92); e.scale = (e.small ? 0.58 : 1) * (1 + Math.sin(e.t * 5) * 0.05); if (e.t > 14) e.vx = -260; },
    die(e) { if (!e.small) for (const s of [-1, 1]) spawn('blot', 0, { x: e.x, y: e.y + s * 20, small: true, r: 17, tough: 0.35, dir: Math.PI + s }); } },
  cabinet: { hp: 190, r: 48, sparks: 8, gift: 0.35, ram: 30, heavy: true, spr: 'cabinet', ai(e, dt) {
    cd(e, dt); e.vx = e.x > V.W * (e.hold || 0.78) ? -130 : 0; e.y = e.y0 + Math.sin(e.t * 0.9) * 60; if (e.t > 18) e.vx = -140;
    if (e.t > 1.4 && every(e, 1.5)) { e.n = ((e.n || 0) + 1) % 3; const a = angTo(e, aimAt(e)); if (e.n === 2) fan(e.x - 40, e.y, a, 5, 0.9, 210); else for (let i = 0; i < 3; i++) ink(e.x - 40, e.y - 31 + i * 30, Math.PI, 250 + i * 25); AU.play('ink'); }
  } },
  gear: { hp: 1, r: 90, hazard: true, solid: true, ai(e, dt) { e.vx = -(e.sp || 90); if (e.bob) e.y = e.y0 + Math.sin(e.t * 0.9 + e.seed) * e.bob; e.rot += dt * (e.w || 0.7); }, draw(c, e) { spr(c, 'gear', e.x, e.y, e.rot, e.r / 97); } },
  /* a ruled line with one gap */
  rule: { hp: 1, r: 0, hazard: true, noTouch: true, ai(e) { e.vx = -(e.sp || 170); const g = e.gap / 2, cy = e.y0 + Math.sin(e.t * (e.fq || 1)) * (e.bob || 0); e.y = cy; e.r = 0; if (Math.abs(e.x - me.x) < 12 + me.r && Math.abs(me.y - cy) > g - me.r * 0.6) hurt(1); },
    draw(c, e) { const g = e.gap / 2; for (const [y0, y1] of [[-20, e.y - g], [e.y + g, V.H + 20]]) { c.fillStyle = C.ink; c.fillRect(e.x - 10, y0, 20, y1 - y0); c.fillStyle = C.red; c.fillRect(e.x - 6, y0, 12, y1 - y0); c.fillStyle = '#f2788a'; c.fillRect(e.x - 6, y0, 3, y1 - y0); } for (const y of [e.y - g, e.y + g]) { cut(c, circ(e.x, y, 13), C.brass, C.brassD, C.brassL, 4, 4); } } },
};
/* formations */
const row = (type, n, fy, gap, o) => { for (let i = 0; i < n; i++) spawn(type, fy, Object.assign({ x: V.W + 60 + i * (gap || 62), ph: -i * 0.45 }, o)); };
const vee = (type, n, fy, o) => { for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; spawn(type, fy, Object.assign({ x: V.W + 60 + Math.abs(k) * 46, y: V.H * fy + k * 50, amp: 0 }, o)); } };
const around = (type, n, o) => { const off = rng() * TAU; for (let i = 0; i < n; i++) { const a = off + i / n * TAU + rand(-0.2, 0.2), R = hyp(V.W, V.H) * 0.5 + 60; spawn(type, 0, Object.assign({ x: clamp(V.W / 2 + Math.cos(a) * R, -60, V.W + 60), y: clamp(V.H / 2 + Math.sin(a) * R, -60, V.H + 60) }, o)); } };
