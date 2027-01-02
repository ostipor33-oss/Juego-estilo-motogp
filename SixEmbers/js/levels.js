'use strict';
/* Chapters as scripts. Each segment ends in a checkpoint; the last ones hold the boss. */
const wick = (x, y, o) => wicks.push(Object.assign({ wick: true, x, y, r: 30, lit: 0, t: 0 }, o));
const roofY = () => 46, floorY = () => V.H - 46;
const pot = up => { const e = spawn('inkpot', 0, { up }); e.y = e.y0 = up ? roofY() : floorY(); return e; };
const gearIn = (fy, r, o) => spawn('gear', fy, Object.assign({ r, x: V.W + r + 20, w: rand(0.5, 1) * (rng() < 0.5 ? -1 : 1) }, o));
const gap = (fy, size, o) => spawn('rule', fy, Object.assign({ gap: size, x: V.W + 30 }, o));

/* a running fight: the next wave comes when most of the last one is gone */
function* push(waves, beat) { for (const w of waves) { w(); yield beat || 1.6; const t0 = GAME.t; yield () => foes.filter(f => !f.hazard).length < 3 || GAME.t - t0 > 6; } yield clear(10); }
const gift = () => drop('plate', V.W * 0.8, V.H * 0.5);

const LEVELS = {
  /* 1. Marrow Point: learn to fly and shoot */
  1: { speed: 110, segs: [
    function* () {
      yield 1.2; vee('clip', 3, 0.5); yield 2.2; radio('a'); row('clip', 5, 0.3); yield 1.8; row('clip', 5, 0.7); yield clear(6);
      spawn('quill', 0.35); yield 1; radio('b'); spawn('quill', 0.65); yield clear(8); row('clip', 6, 0.5, 56, { amp: 120 }); yield 2; spawn('envelope', 0.4); yield clear(11);
    },
    function* () {
      yield 0.8; row('clip', 4, 0.2); row('clip', 4, 0.8); yield 2.4; spawn('stamp', 0.5); yield clear(8); vee('clip', 5, 0.5); yield 1.2; spawn('quill', 0.2); spawn('quill', 0.8); yield clear(9);
      spawn('seal', 0.3); spawn('seal', 0.55); spawn('seal', 0.8); yield 2.5; row('clip', 6, 0.4, 56, { amp: 90 }); yield clear(10); drop('plate', V.W * 0.8, V.H * 0.5);
    },
    function* () {
      yield 0.8; yield* push([() => { spawn('quill', 0.5); vee('clip', 3, 0.2); }, () => vee('clip', 5, 0.75), () => { spawn('stamp', 0.3); spawn('quill', 0.8); }, () => row('clip', 8, 0.5, 48, { amp: 150 }), () => { spawn('seal', 0.25); spawn('seal', 0.75); spawn('quill', 0.5); }, () => { spawn('envelope', 0.5); row('clip', 4, 0.15); }, () => { spawn('stamp', 0.25); spawn('stamp', 0.75); }]); gift(); yield 1;
    },
    function* () {
      radio('c'); yield 0.8; vee('clip', 5, 0.3); yield 1.4; vee('clip', 5, 0.7); yield 2; spawn('stamp', 0.5); yield 2.5; spawn('quill', 0.25); spawn('quill', 0.75); yield clear(9);
      spawn('stamp', 0.3); yield 0.9; spawn('stamp', 0.7); row('clip', 6, 0.5); yield clear(9); spawn('envelope', 0.25); spawn('envelope', 0.75); yield 3; row('clip', 5, 0.5, 60, { amp: 90 }); yield clear(12); drop('plate', V.W * 0.8, V.H * 0.5);
    },
    function* () { radio('d'); yield 2.6; setBoss(BOSSES.collector()); yield bossDown(); yield 2.6; },
  ] },

  /* 2. The Clockwork Shoals: gears that block, hurt and shelter */
  2: { speed: 90, segs: [
    function* () {
      yield 0.8; gearIn(0.16, 80); yield 1.2; radio('a'); gearIn(0.86, 95); yield 1.6; row('clip', 6, 0.5, 54, { amp: 30 }); yield 3; gearIn(0.5, 100); yield 1.4; vee('clip', 3, 0.16); vee('clip', 3, 0.84); yield 3;
      gearIn(0.2, 70); gearIn(0.8, 70); spawn('quill', 0.5); yield 2; spawn('quill', 0.3); spawn('quill', 0.7); yield clear(9);
    },
    function* () {
      radio('b'); for (let i = 0; i < 4; i++) { spawn('seal', 0.2 + 0.2 * i); yield 0.5; } yield 2; gearIn(0.5, 85, { bob: 130 }); yield 2; pot(true); pot(false); row('clip', 5, 0.5); yield 2.5; gearIn(0.2, 75, { bob: 60 }); pot(false); yield 2; spawn('stamp', 0.6); yield clear(10);
      drop('plate', V.W * 0.8, V.H * 0.5); yield 1;
    },
    function* () {
      yield 0.6; yield* push([() => { gearIn(0.3, 85); row('clip', 6, 0.75); }, () => { gearIn(0.75, 90); spawn('quill', 0.2); spawn('quill', 0.45); }, () => { pot(true); pot(false); spawn('stamp', 0.5); }, () => { gearIn(0.5, 105); vee('clip', 5, 0.14); vee('clip', 5, 0.86); }, () => { spawn('envelope', 0.3); spawn('seal', 0.7); }, () => { gearIn(0.2, 70, { bob: 80 }); gearIn(0.8, 70, { bob: 80 }); spawn('scale', 0.5); }, () => { spawn('quill', 0.2); spawn('quill', 0.5); spawn('quill', 0.8); }]); gift(); yield 1;
    },
    function* () {
      radio('c'); gearIn(0.12, 90); gearIn(0.9, 90); yield 1; spawn('envelope', 0.5); yield 3; gearIn(0.35, 60, { bob: 90, sp: 130 }); yield 1.5; spawn('envelope', 0.25); spawn('envelope', 0.75); yield clear(13);
      spawn('scale', 0.5); yield 3; gearIn(0.14, 80); gearIn(0.86, 80); yield clear(14); drop('plate', V.W * 0.8, V.H * 0.5); yield 1;
    },
    function* () { radio('d'); yield 2.6; setBoss(BOSSES.abacus()); yield bossDown(); yield 2.6; },
  ] },

  /* 3. Siege of Vesper Light: one tower, every direction */
  3: { speed: 0, turret: true, setup(seg) { if (seg) me.flare = 1; }, tick() { lamp.x = V.W / 2; lamp.y = V.H / 2 + 20; me.x = lamp.x - 8; me.y = lamp.y - 62; }, segs: [
    function* () {
      yield 1.5; around('clip', 4); yield 2.2; radio('a'); around('clip', 6); yield clear(9); around('seal', 3); around('clip', 3); yield clear(9); around('quill', 3); yield 2; around('clip', 5); yield clear(12);
    },
    function* () {
      lamp.hp = Math.min(100, lamp.hp + 30); radio('b'); yield 1; spawn('stamp', 0.5); yield 1.5; spawn('stamp', 0.5, { x: -60 }); yield clear(8); around('clip', 8); yield 3; around('stamp', 2); yield clear(10); around('envelope', 2); yield 3; around('quill', 2); yield clear(14);
    },
    function* () {
      lamp.hp = Math.min(100, lamp.hp + 30); yield 1; yield* push([() => around('clip', 7), () => around('quill', 3), () => { around('stamp', 2); around('clip', 4); }, () => around('seal', 5), () => { around('envelope', 2); around('clip', 4); }, () => around('quill', 4), () => { around('scale', 1); around('stamp', 2); }, () => around('clip', 10)], 2.2);
    },
    function* () {
      lamp.hp = Math.min(100, lamp.hp + 30); radio('c'); around('scale', 1); yield 3; around('clip', 7); yield clear(14); radio('d'); around('seal', 5); yield 2.5; around('stamp', 3); yield clear(10); around('scale', 2); yield 2; around('quill', 2); yield clear(16);
    },
    function* () { lamp.hp = 100; yield 2; setBoss(BOSSES.scales()); yield bossDown(); yield 2.6; },
  ] },

  /* 4. The Ink: you see only what is lit */
  4: { speed: 80, dark: true, segs: [
    function* () {
      yield 1; radio('a'); wick(V.W + 40, V.H * 0.5, { drift: true }); yield 2.5; row('clip', 5, 0.35); yield 1.5; wick(V.W + 40, V.H * 0.2, { drift: true }); row('clip', 5, 0.7); yield 2.5; spawn('blot', 0.5); yield 2; wick(V.W + 40, V.H * 0.82, { drift: true }); spawn('blot', 0.25); spawn('blot', 0.75); yield clear(13);
    },
    function* () {
      radio('b'); wick(V.W + 40, V.H * 0.3, { drift: true }); for (let i = 0; i < 4; i++) { spawn('blot', 0.2 + i * 0.2); yield 0.7; } yield 2; wick(V.W + 40, V.H * 0.7, { drift: true }); pot(true); pot(false); yield 2.5; spawn('seal', 0.35); spawn('seal', 0.65); yield clear(13); drop('plate', V.W * 0.8, V.H * 0.5);
    },
    function* () {
      yield 0.6; const W = f => wick(V.W + 40, V.H * f, { drift: true }); yield* push([() => { W(0.25); spawn('blot', 0.5); row('clip', 5, 0.8); }, () => { spawn('quill', 0.3); spawn('quill', 0.7); }, () => { W(0.7); spawn('blot', 0.3); spawn('blot', 0.6); spawn('seal', 0.5); }, () => { spawn('stamp', 0.35); spawn('stamp', 0.65); }, () => { W(0.5); spawn('envelope', 0.25); spawn('blot', 0.75); }, () => { pot(true); pot(false); vee('clip', 5, 0.5); }, () => { W(0.3); spawn('scale', 0.6); spawn('blot', 0.2); }]); gift(); yield 1;
    },
    function* () {
      radio('c'); wick(V.W + 40, V.H * 0.5, { drift: true }); yield 1; spawn('quill', 0.2); spawn('quill', 0.5); spawn('quill', 0.8); yield 3; wick(V.W + 40, V.H * 0.2, { drift: true }); spawn('stamp', 0.5); spawn('blot', 0.3); yield clear(11);
      wick(V.W + 40, V.H * 0.75, { drift: true }); spawn('scale', 0.5); yield 2; spawn('blot', 0.2); spawn('blot', 0.8); yield clear(15); drop('plate', V.W * 0.8, V.H * 0.5); yield 1;
    },
    function* () { radio('d'); yield 2.8; setBoss(BOSSES.inkwell()); yield bossDown(); yield 2.6; },
  ] },

  /* 5. The Long Haul: three freighters to keep alive */
  5: { speed: 130, setup() { [0.2, 0.5, 0.8].forEach((f, i) => allies.push({ f, x: V.W * 0.28 + (i === 1 ? 60 : 0), y: V.H * f, w: 170, h: 58, hp: 100, max: 100, flash: 0, ph: i * 2, lost: false })); },
    tick(dt) { allies.forEach((a, i) => { if (a.lost) return; a.x = V.W * 0.28 + (i === 1 ? 60 : 0) + Math.sin(GAME.t * 0.5 + a.ph) * 14; a.y = V.H * a.f + Math.sin(GAME.t * 0.8 + a.ph) * 12; a.fix = false; if (a.hp < a.max && hyp(a.x - me.x, a.y - me.y) < 135) { a.fix = true; a.hp = Math.min(a.max, a.hp + 7 * dt); if (rng() < 0.2) puff(a.x + rand(-60, 60), a.y + rand(-20, 20), 1, C.gold); } }); }, segs: [
    function* () {
      yield 1.2; radio('a'); row('clip', 5, 0.2); yield 1.8; row('clip', 5, 0.8); yield 2; spawn('quill', 0.3); spawn('quill', 0.7); yield clear(9); radio('b'); spawn('stamp', 0.5); yield 1.2; spawn('stamp', 0.2); yield clear(8); vee('clip', 5, 0.5); yield clear(8);
    },
    function* () {
      radio('c'); spawn('envelope', 0.2); spawn('envelope', 0.8); yield 3; spawn('quill', 0.5); yield clear(13); spawn('cabinet', 0.5); yield 3; row('clip', 5, 0.18); row('clip', 5, 0.82); yield clear(16); drop('plate', V.W * 0.8, V.H * 0.5); yield 1;
    },
    function* () {
      yield 0.6; yield* push([() => { row('clip', 6, 0.5, 54, { amp: 110 }); }, () => { spawn('quill', 0.2); spawn('quill', 0.5); spawn('quill', 0.8); }, () => { spawn('stamp', 0.35); spawn('stamp', 0.65); }, () => { spawn('envelope', 0.5); vee('clip', 3, 0.15); vee('clip', 3, 0.85); }, () => { spawn('scale', 0.5); }, () => { spawn('seal', 0.2); spawn('seal', 0.5); spawn('seal', 0.8); spawn('quill', 0.5); }, () => { spawn('cabinet', 0.4); spawn('stamp', 0.8); }]); gift(); yield 1;
    },
    function* () {
      radio('d'); spawn('stamp', 0.2); yield 0.8; spawn('stamp', 0.5); yield 0.8; spawn('stamp', 0.8); yield clear(9); spawn('scale', 0.3); spawn('scale', 0.7); yield 4; for (let i = 0; i < 4; i++) { spawn('seal', 0.2 + 0.2 * i); } yield clear(17); drop('plate', V.W * 0.8, V.H * 0.5); yield 1;
    },
    function* () { allies.forEach(a => { if (!a.lost) a.hp = Math.min(a.max, a.hp + 50); }); yield 1.5; setBoss(BOSSES.press()); yield bossDown(); yield 2.6; },
  ] },

  /* 6. The Last Page: ruled lines, then Tally in three parts */
  6: { speed: 120, segs: [
    function* () {
      yield 1.2; gap(0.5, 260); yield 2; gap(0.3, 240); yield 2; radio('a'); gap(0.7, 230); yield 2.2; spawn('cabinet', 0.5); yield clear(15); gap(0.4, 220, { bob: 70 }); yield 1.9; gap(0.6, 220, { bob: 70 }); yield 2.4; row('clip', 7, 0.3, 52); row('clip', 7, 0.7, 52); yield clear(9);
    },
    function* () {
      radio('b'); spawn('quill', 0.2); spawn('quill', 0.5); spawn('quill', 0.8); yield 2; gap(0.5, 240, { bob: 50 }); yield clear(10); spawn('cabinet', 0.28); spawn('cabinet', 0.72, { hold: 0.86 }); yield 5; spawn('stamp', 0.5); yield clear(18); drop('plate', V.W * 0.8, V.H * 0.5);
      radio('c'); for (let i = 0; i < 4; i++) { gap(i % 2 ? 0.34 : 0.66, 215, { sp: 190 }); yield 1.7; } spawn('scale', 0.3); spawn('scale', 0.7); yield clear(17); drop('plate', V.W * 0.8, V.H * 0.5); yield 1;
    },
    function* () {
      yield 0.6; yield* push([() => { gap(0.4, 230, { bob: 60 }); spawn('quill', 0.3); spawn('quill', 0.7); }, () => { spawn('stamp', 0.2); spawn('stamp', 0.5); spawn('stamp', 0.8); }, () => { gap(0.6, 220); spawn('envelope', 0.3); spawn('envelope', 0.7); }, () => { spawn('blot', 0.3); spawn('blot', 0.7); row('clip', 6, 0.5); }, () => { gap(0.5, 220, { bob: 90 }); spawn('scale', 0.5); }, () => { spawn('seal', 0.2); spawn('seal', 0.5); spawn('seal', 0.8); pot(true); pot(false); }, () => { spawn('cabinet', 0.3); spawn('cabinet', 0.7, { hold: 0.88 }); }, () => { row('clip', 9, 0.25, 46); row('clip', 9, 0.75, 46); }]); gift(); yield 1;
    },
    function* () { radio('d'); yield 2.4; setBoss(BOSSES.desk()); yield bossDown(); yield 1.6; drop('plate', V.W * 0.6, V.H * 0.5); yield 1; },
    function* () { radio('p2'); yield 1.6; setBoss(BOSSES.nib()); yield bossDown(); yield 1.6; drop('plate', V.W * 0.6, V.H * 0.5); yield 1; },
    function* () { radio('p3'); yield 1.6; setBoss(BOSSES.zero()); yield bossDown(); yield 3; },
  ] },
};
