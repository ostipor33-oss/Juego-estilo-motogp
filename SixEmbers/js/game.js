'use strict';
/* World state, the Heron, cannons, shots, pickups and the chapter runner. */
const GAME = { mode: 'menu', ch: 1, t: 0, seg: 0, turret: false, dark: 0, scroll: 0, speed: 60 };
const DIFF = { story: { plates: 9, rate: 0.6, shot: 0.8, foe: 0.8, ally: 1.7 }, normal: { plates: 6, rate: 1, shot: 1, foe: 1, ally: 1 }, hard: { plates: 4, rate: 1.35, shot: 1.2, foe: 1.2, ally: 0.95 } };
const D = () => DIFF[SAVE.diff] || DIFF.normal;
let me, foes = [], shots = [], inks = [], parts = [], picks = [], allies = [], wicks = [], beams = [], lamp = null, boss = null, run = null;
let shakeAmt = 0, hitStop = 0, stats, radioQ = [];

const maxPlates = () => D().plates + SAVE.up.hull;
function resetWorld() {
  foes = []; shots = []; inks = []; parts = []; picks = []; allies = []; wicks = []; beams = []; boss = null; lamp = null; shakeAmt = 0; hitStop = 0; radioQ = [];
  IN.flare = false; IN.mdown = false;
}
function startChapter(n, seg) {
  resetWorld();
  const c = LEVELS[n];
  Object.assign(GAME, { ch: n, seg: seg || 0, t: 0, scroll: (seg || 0) * 900, speed: c.speed, turret: !!c.turret, dark: c.dark ? 1 : 0, mode: 'play', ending: 0, failed: null });
  if (!seg || !stats) stats = { t: 0, hits: 0, downed: 0, sparks: 0 };
  me = { x: V.W * 0.2, y: V.H * 0.5, vx: 0, vy: 0, r: 15, hp: maxPlates(), inv: 1.5, flare: seg ? 1 : 0.4, can: Math.min(n, CANNONS.length) - 1, cool: 0, aim: 0, recoil: 0, charge: 0, tilt: 0, flash: 0, heat: 0 };
  if (GAME.turret) { me.x = V.W / 2 - 8; me.y = V.H / 2 - 42; lamp = { x: V.W / 2, y: V.H / 2 + 20, r: 54, hp: 100, max: 100, flash: 0 }; }
  if (c.setup) c.setup(GAME.seg);
  run = new Runner(c.segs[GAME.seg]());
  AU.setSong('c' + n); hudReset();
}
class Runner {
  constructor(g) { this.g = g; this.w = 0; this.cond = null; this.done = false; }
  step(dt) {
    if (this.done) return;
    if (this.w > 0) { this.w -= dt; if (this.w > 0) return; }
    if (this.cond) { if (!this.cond()) return; this.cond = null; }
    for (let i = 0; i < 80; i++) { const r = this.g.next(); if (r.done) { this.done = true; return; } if (typeof r.value === 'number') { this.w = r.value; return; } if (typeof r.value === 'function') { this.cond = r.value; return; } }
  }
}
/* ---- script helpers ---- */
const clear = max => { const t0 = GAME.t; return () => !foes.some(f => !f.hazard) || GAME.t - t0 > (max || 9); };
const bossDown = () => () => !boss;
function spawn(type, fy, o) {
  const d = FOES[type], e = Object.assign({ type, x: V.W + 60, y: V.H * (fy === undefined ? 0.5 : fy), vx: 0, vy: 0, r: d.r, hp: d.hp * (d.hazard ? 1 : D().foe), t: 0, k: 0, rot: 0, flash: 0, seed: rng() * 10, hazard: !!d.hazard, scale: 1 }, o || {});
  e.hp *= e.tough || 1; e.max = e.hp; e.y0 = e.y; if (d.init) d.init(e); foes.push(e); return e;
}
let hintT = -99;
function hint(txt) { if (GAME.t < hintT + 7 && GAME.t >= hintT) return; hintT = GAME.t; toast(tr(txt), 3); }
const radio = k => { const l = CHAPTERS[GAME.ch - 1].radio[k]; if (l) radioQ.push(l); };

/* ---- damage ---- */
function hurt(n) {
  if (me.inv > 0 || me.hp <= 0 || GAME.ending || GAME.god) return;
  me.hp -= n || 1; me.inv = 1.7; me.flash = 0.16; stats.hits++; shake(9); hitStop = 0.05; AU.play('hurt'); burst(me.x, me.y, 12, [C.coral, C.bone, C.brass], 240);
  if (me.hp <= 0) { boomAt(me.x, me.y, 1.6); fail('dead'); }
}
function fail(why) { if (GAME.failed) return; GAME.failed = why; GAME.ending = 1.7; AU.play('boom'); shake(16); }
function strike(e, dmg, x, y) {
  if (e.dead) return 0; const d = FOES[e.type] || e.def;
  if (e.shield && e.shield(e, x, y)) { AU.play('ping'); puff(x, y, 2, C.bone); return 0; }
  const m = e.armor === undefined ? 1 : e.armor; if (m <= 0) { AU.play('ping'); puff(x, y, 2, C.bone); if (e.onBlock) e.onBlock(); return 0; }
  e.hp -= dmg * m; e.flash = 0.07; AU.play(m < 0.5 ? 'ping' : 'hit'); me.flare = Math.min(1, me.flare + dmg * m * 0.00042 * (1 + 0.25 * SAVE.up.flare));
  if (e.hp <= 0) kill(e, d); return dmg * m;
}
function kill(e, d) {
  if (e.dead) return; if (e.onZero && e.onZero(e)) return;
  e.dead = true; stats.downed++; boomAt(e.x, e.y, clamp(e.r / 24, 0.6, 2)); if (d && d.die) d.die(e);
  const n = d && d.sparks || 1; for (let i = 0; i < n; i++) drop('spark', e.x, e.y);
  if (rng() < (d && d.gift || 0.02) && me.hp < maxPlates()) drop('plate', e.x, e.y);
}
const drop = (kind, x, y) => picks.push({ kind, x, y, vx: rand(-80, 80), vy: rand(-90, 90), t: 0 });
function ink(x, y, a, sp, o) { inks.push(Object.assign({ x, y, vx: Math.cos(a) * sp * D().shot, vy: Math.sin(a) * sp * D().shot, r: 7, t: 0, spr: 'ink', rot: a }, o || {})); }
function ring(x, y, n, sp, off, o) { for (let i = 0; i < n; i++) ink(x, y, (off || 0) + i / n * TAU, sp, o); }
function fan(x, y, a, n, spread, sp, o) { for (let i = 0; i < n; i++) ink(x, y, a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), sp, o); }

/* ---- particles ---- */
const shake = n => { if (SAVE.shake) shakeAmt = Math.min(18, Math.max(shakeAmt, n)); };
function burst(x, y, n, cols, sp) { for (let i = 0; i < n && parts.length < 260; i++) { const a = rng() * TAU, v = rand(0.2, 1) * sp; parts.push({ k: 'scrap', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, life: rand(0.5, 1.2), rot: rng() * TAU, w: rand(-8, 8), s: rand(3, 9), c: pick(cols) }); } }
function puff(x, y, n, col) { for (let i = 0; i < n && parts.length < 260; i++) { const a = rng() * TAU, v = rand(40, 150); parts.push({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(0.15, 0.35), s: rand(1.5, 3.5), c: col }); } }
function boomAt(x, y, s) {
  burst(x, y, Math.round(11 * s), [C.bone, C.paper, C.paperD, C.red, C.brass], 210 * s); parts.push({ k: 'ring', x, y, vx: 0, vy: 0, t: 0, life: 0.38, s: 46 * s, c: C.white }); parts.push({ k: 'glow', x, y, vx: 0, vy: 0, t: 0, life: 0.34, s: 86 * s, c: 'warm' });
  AU.play(s > 1.2 ? 'boom' : 'pop'); shake(3 * s);
}

/* ---- targets ---- */
const canHit = e => !e.dead && !e.hazard && !e.ghost && e.x > -30 && e.x < V.W + 30 && e.y > -40 && e.y < V.H + 40;
function targets() { const a = foes.filter(canHit); if (boss && boss.parts) for (const p of boss.parts) if (canHit(p) && !p.noAim) a.push(p); for (const w of wicks) if (!w.lit) a.push(w); return a; }
function nearest(x, y, skip, max, pref) { let b = null, bd = (max || 1e9) ** 2; for (const e of targets()) { if (skip && skip.has(e)) continue; if (pref && !pref(e)) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; b = e; } } return b; }

/* ---- cannons ---- */
const GUN = [
  { rate: 0.135, dmg: 9, fire(a, x, y, p) { shoot('sBell', x, y, a + rand(-0.015, 0.015), 920, 9 * p, { r: 8 }); } },
  { rate: 0.34, dmg: 5, fire(a, x, y, p) { for (let i = 0; i < 9; i++) shoot('sHail', x, y, a + (i - 4) * 0.075 + rand(-0.03, 0.03), rand(700, 880), 5.6 * p, { r: 6, life: 0.62 }); } },
  { rate: 0.6, dmg: 46, fire(a, x, y, p) { shoot('sHarpoon', x, y, a, 1250, 44 * p, { r: 12, pierce: true }); me.recoil = 1.8; } },
  { rate: 0.3, dmg: 17, fire(a, x, y, p) { shoot('sComet', x, y, a + rand(-0.28, 0.28), 420, 18 * p, { r: 9, home: 7, life: 2.4 }); } },
  { rate: 0.2, dmg: 9, fire(a, x, y, p) { zap(a, x, y, 11.5 * p); } },
  { rate: 1.45, dmg: 110, charge: 0.55, fire(a, x, y, p) { beams.push({ mine: true, a, t: 0, life: 0.42, w: 46, dmg: 158 * p }); shake(5); me.recoil = 2.2; } },
];
const SND = ['bell', 'hail', 'harpoon', 'comet', 'tempest', 'sunrise'];
const power = () => (1 + 0.18 * SAVE.up.bore);
function shoot(s, x, y, a, sp, dmg, o) { shots.push(Object.assign({ spr: s, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: a, dmg, t: 0, life: 1.6, r: 8 }, o)); }
function zap(a, x, y, dmg) {
  const hit = new Set(); let px = x, py = y, n = 0, pts = [[x, y]];
  let e = nearest(x, y, hit, 560, q => Math.abs(angDiff(a, angTo({ x, y }, q))) < 0.5 || hyp(q.x - x, q.y - y) < q.r + 40);
  if (!e) { const L = 300; pts.push([x + Math.cos(a) * L, y + Math.sin(a) * L]); }
  while (e && n < 5) { hit.add(e); pts.push([e.x, e.y]); if (e.wick) lightWick(e); else strike(e, dmg * (1 - n * 0.12), e.x, e.y); px = e.x; py = e.y; n++; e = nearest(px, py, hit, 230); }
  parts.push({ k: 'bolt', x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 0.13, pts, c: '#bff7f2' });
}
function muzzle() { const L = 38; const bx = me.x + Math.cos(me.tilt) * 8 + Math.sin(me.tilt) * 32, by = me.y - Math.cos(me.tilt) * 32 + Math.sin(me.tilt) * 8; return { x: bx + Math.cos(me.aim) * L, y: by + Math.sin(me.aim) * L, bx, by }; }
const openCannons = () => Math.min(6, Math.max(GAME.ch, Math.min(SAVE.open, 6)));
function setCannon(i) { if (i < 0 || i >= openCannons() || !me || i === me.can) return; me.can = i; me.charge = 0; me.cool = Math.max(me.cool, 0.12); AU.play('ui'); }
function cycleCannon(d) { if (!me) return; const n = openCannons(); setCannon((me.can + d + n) % n); }
function lightWick(w) { if (w.lit > 0) return; w.lit = w.hold || 1e9; AU.play('light'); puff(w.x, w.y, 10, C.gold); }
function flare() {
  if (me.flare < 1 || GAME.ending) return; me.flare = 0; me.inv = Math.max(me.inv, 1.2); AU.play('flare'); shake(8);
  parts.push({ k: 'wave', x: me.x, y: me.y, vx: 0, vy: 0, t: 0, life: 0.7, s: 700, c: C.gold });
  inks.forEach(b => { puff(b.x, b.y, 1, C.gold); }); stats.sparks += 0; inks = [];
  for (const e of targets()) if (hyp(e.x - me.x, e.y - me.y) < 620) { if (e.wick) lightWick(e); else strike(e, 85 * power(), e.x, e.y); }
  if (lamp) lamp.hp = Math.min(lamp.max, lamp.hp + 8);
}

/* ---- player ---- */
function updateMe(dt) {
  const pad = IN.pad, bot = IN.bot; let mx = 0, my = 0, aim = null, fire = false;
  const K = IN.keys;
  for (const k of K) { const m = KEYMAP[k]; if (m === 'u') my = -1; if (m === 'd') my = 1; if (m === 'l') mx = -1; if (m === 'r') mx = 1; }
  if (mx && my) { mx *= 0.72; my *= 0.72; }
  const ms = stickVec(IN.sticks.move), as = stickVec(IN.sticks.aim);
  if (ms) { mx = ms.x; my = ms.y; }
  if (pad) { if (pad.mx || pad.my) { mx = pad.mx; my = pad.my; } if (pad.ax || pad.ay) aim = Math.atan2(pad.ay, pad.ax); if (pad.fire) fire = true; if (pad.flare) flare(); if (pad.next) cycleCannon(1); if (pad.prev) cycleCannon(-1); }
  if (bot) { mx = bot.mx || 0; my = bot.my || 0; if (bot.aim !== undefined) aim = bot.aim; fire = bot.fire !== false; if (bot.flare) { bot.flare = false; flare(); } }
  if (IN.flare) { IN.flare = false; flare(); }
  const m0 = muzzle(), from = { x: m0.bx, y: m0.by };
  const wantAuto = SAVE.autoaim === null ? (IN.touch ? !as || as.d < 0.3 : !IN.mouseUsed) : SAVE.autoaim && !(as && as.d > 0.3);
  if (as && as.d > 0.3) { aim = as.a; fire = true; }
  if (aim === null && !wantAuto && !IN.touch && IN.mouse) { const w = toWorld(IN.mouse.x, IN.mouse.y); aim = angTo(from, w); }
  if (K.has(' ') || K.has('j') || IN.mdown) fire = true;
  if (SAVE.autofire === null ? IN.touch : SAVE.autofire) fire = fire || targets().length > 0;
  if (aim === null && wantAuto) { const e = autoTarget(from); aim = e ? lead(from, e) : (GAME.turret ? me.aim : 0); }
  if (aim !== null) me.aim = wantAuto ? turn(me.aim, aim, dt * 11) : aim;
  /* fly */
  if (!GAME.turret && !GAME.ending) {
    const sp = 330; me.vx = lerp(me.vx, mx * sp, 1 - Math.exp(-dt * 11)); me.vy = lerp(me.vy, my * sp, 1 - Math.exp(-dt * 11));
    me.x = clamp(me.x + me.vx * dt, 62, V.W - (V.tall ? 70 : 170)); me.y = clamp(me.y + me.vy * dt, 62, V.H - 42);
    me.tilt = lerp(me.tilt, clamp(me.vy / sp * 0.2, -0.24, 0.24), 1 - Math.exp(-dt * 9));
  } else if (GAME.failed === 'dead') { me.y += 130 * dt; me.tilt += dt * 0.7; }
  me.inv = Math.max(0, me.inv - dt); me.flash = Math.max(0, me.flash - dt); me.cool -= dt; me.recoil = Math.max(0, me.recoil - dt * 9);
  me.flare = Math.min(1, me.flare + dt * 0.016 * (1 + 0.25 * SAVE.up.flare));
  /* fire */
  const g = GUN[me.can], rate = g.rate * Math.pow(0.88, SAVE.up.load);
  if (fire && !GAME.ending) {
    if (g.charge) {
      if (me.cool <= 0) { if (me.charge === 0) AU.play('charge'); me.charge += dt / (g.charge * Math.pow(0.88, SAVE.up.load)); if (me.charge >= 1) { me.charge = 0; me.cool = rate - g.charge; const m = muzzle(); g.fire(me.aim, m.x, m.y, power()); AU.play('sunrise'); } }
    } else if (me.cool <= 0) { const m = muzzle(); me.cool = rate; me.recoil = Math.max(me.recoil, 0.9); g.fire(me.aim, m.x, m.y, power()); AU.play(SND[me.can]); puff(m.x, m.y, 1, C.gold); }
  } else if (me.charge > 0) me.charge = Math.max(0, me.charge - dt * 2);
}
function autoTarget(from) {
  /* closest threat first, but prefer what can be hurt right now */
  let b = null, bs = 1e9;
  for (const e of targets()) { let s = hyp(e.x - from.x, e.y - from.y); if (e.armor !== undefined && e.armor < 0.5) s += 900; if (e.wick) s += boss ? 250 : 700; if (e.prio) s -= e.prio; if (e.x < from.x - 60 && !GAME.turret) s += 200; if (s < bs) { bs = s; b = e; } }
  /* in the tower, ink that is about to land is worth shooting down */
  if (lamp) for (const i of inks) { const s = hyp(i.x - lamp.x, i.y - lamp.y) + 90; if (s < 330 && s < bs) { bs = s; b = { x: i.x, y: i.y, mvx: i.vx, mvy: i.vy }; } }
  return b;
}
function lead(from, e) { const sp = [920, 800, 1250, 600, 1e9, 1e9][me.can], t = Math.min(0.7, hyp(e.x - from.x, e.y - from.y) / sp); return Math.atan2(e.y + (e.mvy || 0) * t - from.y, e.x + (e.mvx || 0) * t - from.x); }

/* ---- main update ---- */
function update(dt) {
  if (GAME.mode === 'finale') { updateFinale(dt); updateParts(dt); return; }
  if (GAME.mode !== 'play') return;
  if (hitStop > 0) { hitStop -= dt; return; }
  GAME.t += dt; GAME.scroll += GAME.speed * dt; if (!GAME.ending) stats.t += dt;
  updateMe(dt); if (GAME.mode !== 'play') return;
  const L = LEVELS[GAME.ch]; if (L.tick) L.tick(dt);
  if (!GAME.failed) run.step(dt);
  /* foes */
  for (const e of foes) {
    const d = FOES[e.type], ox = e.x, oy = e.y; e.t += dt; e.flash = Math.max(0, e.flash - dt); d.ai(e, dt); e.x += e.vx * dt; e.y += e.vy * dt; e.mvx = (e.x - ox) / dt; e.mvy = (e.y - oy) / dt;
    if (!GAME.ending && !e.dead && !e.ghost && !d.noTouch && hyp(e.x - me.x, e.y - me.y) < e.r * 0.82 + me.r) { if (!GAME.turret) { hurt(1); if (!e.hazard && !d.heavy) { e.hp = 0; kill(e, d); } } }
    if (!e.hazard && !e.dead) for (const a of guarded()) if (hitsAlly(a, e.x, e.y, e.r * 0.7)) { dent(a, d.ram || 8); e.dead = true; boomAt(e.x, e.y, 1); break; }
    if (e.x < -140 || e.x > V.W + 500 || e.y < -400 || e.y > V.H + 400) e.dead = true;
  }
  if (boss) { boss.t += dt; boss.ai(dt); }
  if (boss) for (const p of boss.parts) { p.flash = Math.max(0, p.flash - dt); if (!p.dead && !p.ghost && !p.soft && !GAME.turret && hyp(p.x - me.x, p.y - me.y) < p.r * 0.85 + me.r) hurt(1); }
  /* player shots */
  for (const s of shots) {
    s.t += dt;
    if (s.home) { const e = nearest(s.x, s.y, null, 620, q => !(q.armor <= 0)); const sp = Math.min(760, hyp(s.vx, s.vy) + 700 * dt); if (e) s.rot = turn(s.rot, angTo(s, e), s.home * dt); s.vx = Math.cos(s.rot) * sp; s.vy = Math.sin(s.rot) * sp; if (parts.length < 200 && rng() < 0.5) parts.push({ k: 'dot', x: s.x, y: s.y, vx: 0, vy: 0, t: 0, life: 0.25, s: 3, c: C.gold }); }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.t > s.life || s.x < -60 || s.x > V.W + 60 || s.y < -60 || s.y > V.H + 60) { s.dead = true; continue; }
    if (GAME.turret) for (const b of inks) if (!b.dead && hyp(b.x - s.x, b.y - s.y) < b.r + s.r + 9) { b.dead = true; puff(b.x, b.y, 3, C.gold); if (!s.pierce) { s.dead = true; break; } }
    for (const w of wicks) if (!w.lit && hyp(w.x - s.x, w.y - s.y) < w.r + s.r) { lightWick(w); if (!s.pierce) s.dead = true; }
    for (const e of foes) {
      if (s.dead) break; if (e.dead || e.ghost || (s.seen && s.seen.has(e))) continue;
      if (hyp(e.x - s.x, e.y - s.y) < e.r + s.r) { if (e.hazard) { const d = FOES[e.type]; if (d.solid) { s.dead = true; puff(s.x, s.y, 2, C.brassL); AU.play('ping'); } continue; } strike(e, s.dmg, s.x, s.y); if (s.pierce) (s.seen = s.seen || new Set()).add(e); else s.dead = true; }
    }
    if (boss && !s.dead) for (const p of boss.parts) { if (p.dead || p.ghost || (s.seen && s.seen.has(p))) continue; if (hyp(p.x - s.x, p.y - s.y) < p.r + s.r) { strike(p, s.dmg, s.x, s.y); puff(s.x, s.y, 2, C.gold); if (s.pierce && !p.block) (s.seen = s.seen || new Set()).add(p); else s.dead = true; if (!boss) break; if (s.dead) break; } }
  }
  /* ink shots */
  for (const b of inks) {
    if (b.dead) continue; b.t += dt; if (b.grav) b.vy += b.grav * dt; if (b.slow) { b.vx *= 1 - b.slow * dt; b.vy *= 1 - b.slow * dt; } b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.t > (b.life || 12) || b.x < -40 || b.x > V.W + 120 || b.y < -60 || b.y > V.H + 60) { b.dead = true; continue; }
    if (!GAME.turret && hyp(b.x - me.x, b.y - me.y) < b.r + me.r - 3) { if (me.inv <= 0) { hurt(1); b.dead = true; } }
    else for (const a of guarded()) if (hitsAlly(a, b.x, b.y, b.r)) { dent(a, 2); b.dead = true; puff(b.x, b.y, 3, C.red); break; }
    for (const e of foes) if (e.type === 'gear' && hyp(b.x - e.x, b.y - e.y) < e.r) b.dead = true;
  }
  updateBeams(dt);
  /* pickups */
  for (const p of picks) {
    p.t += dt; const d = hyp(p.x - me.x, p.y - me.y); p.vx *= 1 - 2 * dt; p.vy *= 1 - 2 * dt;
    if (!GAME.ending && (d < 150 || GAME.turret || p.t > 5)) { const a = angTo(p, me), f = 620; p.vx = lerp(p.vx, Math.cos(a) * f, dt * 7); p.vy = lerp(p.vy, Math.sin(a) * f, dt * 7); }
    p.x += (p.vx - (GAME.turret ? 0 : 20)) * dt; p.y += p.vy * dt;
    if (d < 34 && !GAME.ending) { p.dead = true; if (p.kind === 'spark') { stats.sparks++; SAVE.sparks++; AU.play('spark'); } else { me.hp = Math.min(maxPlates(), me.hp + 1); AU.play('heal'); } }
    if (p.t > 12) p.dead = true;
  }
  for (const a of allies) { a.flash = Math.max(0, a.flash - dt); }
  if (lamp) { lamp.flash = Math.max(0, lamp.flash - dt); if (!GAME.ending) lamp.hp = Math.min(lamp.max, lamp.hp + dt); }
  for (const w of wicks) { w.t = (w.t || 0) + dt; if (w.lit > 0) { w.lit -= dt; if (w.lit <= 0) w.lit = 0; } if (w.drift) { w.x -= GAME.speed * 1.1 * dt; if (w.x < -80) w.dead = true; } }
  updateParts(dt);
  const live = a => !a.dead; foes = foes.filter(live); shots = shots.filter(live); inks = inks.filter(live); picks = picks.filter(live); wicks = wicks.filter(live);
  if (inks.length > 420) inks.splice(0, inks.length - 420);
  if (GAME.ending) { GAME.ending -= dt; if (GAME.ending <= 0) { GAME.ending = 0; GAME.mode = 'menu'; store(); showDead(GAME.failed); } return; }
  if (run.done) { if (GAME.seg + 1 < L.segs.length) { GAME.seg++; run = new Runner(L.segs[GAME.seg]()); toast(tr(UI.checkpoint)); store(); } else finishChapter(); }
}
const guarded = () => lamp ? [lamp] : allies.filter(a => !a.lost);
const hitsAlly = (a, x, y, r) => a === lamp ? hyp(x - a.x, y - a.y) < a.r + r : Math.abs(x - a.x) < a.w / 2 + r && Math.abs(y - a.y) < a.h / 2 + r;
function dent(a, n) {
  if (GAME.ending || GAME.god) return; a.hp -= n / D().ally; a.flash = 0.1; AU.play('hit'); shake(2);
  if (a.hp <= 0) { a.hp = 0; if (a === lamp) fail('deadLantern'); else if (!a.lost) { a.lost = true; boomAt(a.x, a.y, 2.2); if (allies.every(q => q.lost)) fail('deadConvoy'); } }
}
function updateBeams(dt) {
  for (const b of beams) {
    b.t += dt; if (b.t > b.life) { b.dead = true; continue; }
    if (b.mine) {
      const m = muzzle(); b.x = m.x; b.y = m.y; b.a = me.aim; const ux = Math.cos(b.a), uy = Math.sin(b.a);
      const inBeam = (x, y, r) => { const dx = x - b.x, dy = y - b.y, al = dx * ux + dy * uy; return al > -20 && Math.abs(dx * uy - dy * ux) < b.w / 2 + r; };
      for (const i of inks) if (inBeam(i.x, i.y, i.r)) { i.dead = true; puff(i.x, i.y, 1, C.gold); }
      for (const w of wicks) if (!w.lit && inBeam(w.x, w.y, w.r)) lightWick(w);
      const all = foes.concat(boss ? boss.parts : []); for (const e of all) if (!e.dead && !e.hazard && !e.ghost && inBeam(e.x, e.y, e.r)) strike(e, b.dmg * dt / b.life, e.x, e.y);
    } else if (b.t > b.warn && !GAME.turret) {
      /* ruled line: a segment from x,y at angle a */
      const ux = Math.cos(b.a), uy = Math.sin(b.a), dx = me.x - b.x, dy = me.y - b.y, al = dx * ux + dy * uy; if (al > 0 && al < b.len && Math.abs(dx * uy - dy * ux) < b.w / 2 + me.r - 4) hurt(1);
    }
    if (!b.mine && b.t > b.warn && !b.rang) { b.rang = true; AU.play('ink'); shake(3); }
  }
  beams = beams.filter(b => !b.dead);
}
function updateParts(dt) { for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'scrap') { p.vx *= 1 - 1.6 * dt; p.vy = p.vy * (1 - 1.6 * dt) + 60 * dt; p.rot += p.w * dt; } } parts = parts.filter(p => p.t < p.life); shakeAmt = Math.max(0, shakeAmt - dt * 30); }

/* ---- drawing ---- */
function render(t) {
  const k = V.s * V.dpr; cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = '#2a1422'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.save(); cx.beginPath(); cx.rect(V.ox * V.dpr, V.oy * V.dpr, V.pw * V.dpr, V.ph * V.dpr); cx.clip();
  const sx = shakeAmt ? rand(-1, 1) * shakeAmt : 0, sy = shakeAmt ? rand(-1, 1) * shakeAmt : 0;
  cx.setTransform(k, 0, 0, k, (V.ox + sx * V.s * 0.5) * V.dpr, (V.oy + sy * V.s * 0.5) * V.dpr);
  if (GAME.scene === 'finale') drawFinale(cx, t);
  else if (me && GAME.scene === 'world') drawWorld(cx, t);
  else if (GAME.scene === 'cut') drawCut(cx, t);
  else drawTitle(cx, t);
  cx.restore();
  cx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0); if (V.tall) drawPanel(cx); if (GAME.mode === 'play') drawSticks(cx);
}
/* portrait screens: the lower part is the Heron's control panel */
function drawPanel(c) {
  const y = V.ph, w = V.cw, h = V.ch - y; c.fillStyle = '#3a1c2e'; c.fillRect(0, y, w, h); c.fillStyle = '#2a1422'; c.fill(box(12, y + 24, w - 24, h - 36, 18));
  c.fillStyle = C.brassD; c.fillRect(0, y, w, 14); c.fillStyle = C.brass; c.fillRect(0, y, w, 10); c.fillStyle = C.brassL; c.fillRect(0, y, w, 2.5); for (let x = 18; x < w; x += 44) dot(c, x, y + 5.5, 2.4, C.brassD);
  if (GAME.scene !== 'title') { const Y = y + h * 0.42, R = Math.min(54, w * 0.13); for (const [x, col] of [[w * 0.25, '#4b2a3e'], [w * 0.75, '#5a2c38']]) { dot(c, x, Y, R + 10, '#351a2a'); dot(c, x, Y, R, col); } rays(c, w * 0.25, Y, 14, 30, 5, '#351a2a'); rays(c, w * 0.75, Y, 14, 30, 5, '#351a2a'); }
}
function drawWorld(c, t) {
  BG[GAME.ch](c, GAME.scroll, GAME.t); const L = LEVELS[GAME.ch]; if (L.back) L.back(c, GAME.t);
  if (lamp) drawTower(c, GAME.t);
  for (const a of allies) drawAlly(c, a);
  for (const w of wicks) { spr(c, 'wick', w.x, w.y, 0, w.s || 1); if (w.lit > 0) { glow(c, 'warm', w.x, w.y - 24, 130, 0.7); spr(c, 'flame', w.x + 2, w.y - 34, Math.sin(w.t * 9) * 0.08, 0.7, 0.7 + Math.sin(w.t * 13) * 0.06); } }
  for (const e of foes) drawFoe(c, e);
  if (boss) boss.draw(c, GAME.t);
  for (const p of picks) spr(c, p.kind, p.x, p.y, p.kind === 'spark' ? p.t * 3 : Math.sin(p.t * 3) * 0.2, 1, 1, p.t > 9 ? (Math.sin(p.t * 20) > 0 ? 1 : 0.3) : 1);
  for (const s of shots) { spr(c, s.spr, s.x, s.y, s.rot); }
  if (!(GAME.failed === 'dead' && GAME.ending < 1)) { const a = me.inv > 0 && !GAME.ending ? (Math.sin(GAME.t * 32) > 0 ? 1 : 0.45) : 1; if (GAME.turret) drawGunner(c, a); else { glow(c, 'warm', me.x - 58, me.y + 4, 42, 0.5); drawHeron(c, me.x, me.y, me.tilt, GAME.t, me.can, me.aim, me.recoil, me.flash > 0, a); } }
  for (const b of beams) drawBeam(c, b);
  if (me.charge > 0) { const m = muzzle(); glow(c, 'warm', m.x, m.y, 20 + me.charge * 60, me.charge); }
  drawParts(c);
  if (GAME.dark) drawDark(c);
  for (const b of inks) spr(c, b.spr, b.x, b.y, b.spr === 'ink' ? 0 : Math.atan2(b.vy, b.vx), b.r / 7);
  if (L.front) L.front(c, GAME.t);
  if (boss && boss.over) boss.over(c, GAME.t);
}
function drawFoe(c, e) {
  const d = FOES[e.type], f = e.flash > 0; if (d.draw) return d.draw(c, e, f);
  spr(c, d.spr, e.x, e.y, e.rot, e.scale, e.scale, 1, f);
}
function drawParts(c) {
  for (const p of parts) {
    const a = 1 - p.t / p.life;
    if (p.k === 'scrap') { c.save(); c.globalAlpha = Math.min(1, a * 2); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.t * p.w)); c.fillStyle = p.c; c.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.66); c.restore(); }
    else if (p.k === 'dot') { c.globalAlpha = a; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s * a + 0.5, 0, TAU); c.fill(); c.globalAlpha = 1; }
    else if (p.k === 'ring' || p.k === 'wave') { c.globalAlpha = a; c.strokeStyle = p.c; c.lineWidth = (p.k === 'wave' ? 26 : 9) * a + 0.5; c.beginPath(); c.arc(p.x, p.y, p.s * (1 - a * a), 0, TAU); c.stroke(); c.globalAlpha = 1; }
    else if (p.k === 'glow') glow(c, p.c, p.x, p.y, p.s, a);
    else if (p.k === 'bolt') { for (const [w, col] of [[9, '#1f8a86'], [4, p.c]]) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = a; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p.pts[0][0], p.pts[0][1]); for (let i = 1; i < p.pts.length; i++) { const [x0, y0] = p.pts[i - 1], [x1, y1] = p.pts[i]; for (let j = 1; j <= 4; j++) { const q = j / 4, s = Math.sin((i * 7 + j * 3) * 12.9 + p.life) * 13 * (j < 4 ? 1 : 0), L = hyp(x1 - x0, y1 - y0) || 1; c.lineTo(lerp(x0, x1, q) - (y1 - y0) / L * s, lerp(y0, y1, q) + (x1 - x0) / L * s); } } c.stroke(); } c.globalAlpha = 1; }
  }
}
function drawBeam(c, b) {
  if (b.mine) { const a = 1 - b.t / b.life, L = 1900; c.save(); c.translate(b.x, b.y); c.rotate(b.a); const w = b.w * (0.35 + 0.65 * Math.sin(Math.min(1, b.t / b.life * 1.1) * Math.PI)); c.fillStyle = C.coral; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(0, -w * 0.25); c.lineTo(50, -w / 2); c.lineTo(L, -w / 2); c.lineTo(L, w / 2); c.lineTo(50, w / 2); c.lineTo(0, w * 0.25); c.fill(); c.globalAlpha = 1; c.fillStyle = C.gold; c.fillRect(20, -w * 0.34, L, w * 0.68); c.fillStyle = C.white; c.fillRect(10, -w * 0.18, L, w * 0.36); c.restore(); glow(c, 'warm', b.x, b.y, 110 * a + 30, 0.8); return; }
  c.save(); c.translate(b.x, b.y); c.rotate(b.a);
  if (b.t < b.warn) { c.globalAlpha = 0.35 + 0.45 * (b.t / b.warn); c.strokeStyle = C.red; c.lineWidth = 2.5; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(0, 0); c.lineTo(b.len, 0); c.stroke(); }
  else { const q = Math.min(1, (b.t - b.warn) / 0.1) * Math.min(1, (b.life - b.t) / 0.15); c.fillStyle = C.bone; c.fillRect(0, -b.w / 2 * q - 2, b.len, b.w * q + 4); c.fillStyle = C.red; c.fillRect(0, -b.w / 2 * q, b.len, b.w * q); c.fillStyle = C.ink; c.fillRect(0, -b.w / 5 * q, b.len, b.w / 2.5 * q); }
  c.restore();
}
function drawSticks(c) {
  for (const k in IN.sticks) { const s = IN.sticks[k]; if (!s) continue; c.globalAlpha = 0.5; c.strokeStyle = C.bone; c.lineWidth = 3; c.beginPath(); c.arc(s.x0, s.y0, 52, 0, TAU); c.stroke(); c.fillStyle = k === 'move' ? C.bone : C.coral; c.globalAlpha = 0.8; const d = hyp(s.x - s.x0, s.y - s.y0) || 1, m = Math.min(1, 52 / d); c.beginPath(); c.arc(s.x0 + (s.x - s.x0) * m, s.y0 + (s.y - s.y0) * m, 22, 0, TAU); c.fill(); c.globalAlpha = 1; }
}
/* story scenes: the chapter's own sky with the Heron flying through it */
function drawCut(c, t) {
  BG[GAME.ch](c, t * 60, t); const x = V.W * 0.62, y = V.H * 0.34 + Math.sin(t * 1.1) * 10;
  c.save(); c.translate(x, y); c.scale(1.5, 1.5); glow(c, 'warm', -58, 4, 44, 0.5); drawHeron(c, 0, 0, Math.sin(t * 1.1) * 0.05, t, Math.min(GAME.ch, 6) - 1, -0.25, 0); c.restore();
}
/* the tower of Vesper Light, with its strength shown as a ring */
function drawTower(c, t) {
  spr(c, 'vesper', lamp.x, lamp.y + 128); spr(c, 'lanternTop', lamp.x, lamp.y, 0, 0.78, undefined, 1, lamp.flash > 0); const k = lamp.hp / lamp.max; glow(c, 'warm', lamp.x, lamp.y + 4, 150 + k * 60, 0.35 + k * 0.4); spr(c, 'ember', lamp.x, lamp.y + 4 + Math.sin(t * 2) * 3, Math.sin(t) * 0.12, 0.66);
  c.lineCap = 'round'; c.strokeStyle = 'rgba(27,22,34,.55)'; c.lineWidth = 9; c.beginPath(); c.arc(lamp.x, lamp.y, 92, 0, TAU); c.stroke(); c.strokeStyle = k > 0.35 ? C.gold : '#ff5a6e'; c.lineWidth = 5; c.beginPath(); c.arc(lamp.x, lamp.y, 92, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, k)); c.stroke();
}
function drawGunner(c) {
  const x = me.x + 8, y = me.y - 32, flip = Math.cos(me.aim) < 0 ? -1 : 1; spr(c, 'mount', x, y + 15, 0, 1.3); spr(c, 'can' + me.can, x - Math.cos(me.aim) * me.recoil * 8, y - Math.sin(me.aim) * me.recoil * 8, me.aim, 1.3, 1.3 * flip, 1, me.flash > 0);
}
function drawAlly(c, a) {
  if (a.lost) return; if (a.fix) glow(c, 'warm', a.x, a.y, 130, 0.35); spr(c, 'freighter', a.x, a.y, Math.sin(GAME.t * 0.8 + a.ph) * 0.03, 0.88, undefined, 1, a.flash > 0);
  const k = a.hp / a.max; c.fillStyle = C.ink; c.fill(box(a.x - 52, a.y + 38, 104, 11, 5)); c.fillStyle = k > 0.35 ? C.gold : '#ff5a6e'; c.fill(box(a.x - 49, a.y + 41, Math.max(2, 98 * k), 5, 2));
}
/* darkness: a small canvas with holes of light cut in it */
let dk = null;
function drawDark(c) {
  const q = 0.25, w = Math.ceil(V.W * q), h = Math.ceil(V.H * q); if (!dk) dk = document.createElement('canvas'); if (dk.width !== w || dk.height !== h) { dk.width = w; dk.height = h; }
  const d = dk.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, w, h); d.fillStyle = 'rgba(4,9,15,.9)'; d.fillRect(0, 0, w, h); d.globalCompositeOperation = 'destination-out'; d.setTransform(q, 0, 0, q, 0, 0);
  const s = sprite('glow-white').c, hole = (x, y, r, a) => { d.globalAlpha = Math.min(1, a); d.drawImage(s, x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 2; i++) hole(me.x + 30, me.y, 330, 1); hole(me.x + Math.cos(me.aim) * 200, me.y + Math.sin(me.aim) * 200, 260, 0.9);
  for (const k of wicks) if (k.lit > 0) { const a = Math.min(1, k.lit / 1.2); hole(k.x, k.y, 400, a); hole(k.x, k.y, 300, a); } for (const k of shots) hole(k.x, k.y, 90, 0.9); for (const k of picks) hole(k.x, k.y, 60, 0.9); for (const k of parts) if (k.k === 'glow' || k.k === 'wave') hole(k.x, k.y, k.s * 2.2, 1 - k.t / k.life); for (const k of beams) if (k.mine) for (let i = 0; i < 12; i++) hole(k.x + Math.cos(k.a) * i * 120, k.y + Math.sin(k.a) * i * 120, 150, 1 - k.t / k.life);
  if (boss && boss.lit !== undefined) { hole(boss.x, boss.y, 330, boss.lit * 1.3); hole(boss.x, boss.y, 300, boss.lit); }
  c.save(); c.imageSmoothingEnabled = true; c.drawImage(dk, 0, 0, V.W, V.H); c.restore();
}
/* title: the lighthouse, the Heron, and one small light */
function drawTitle(c, t) {
  const W = V.W, H = V.H, tall = V.tall; BG[1](c, t * 26, t);
  const lx = tall ? W * 0.72 : W * 0.76, ly = H * (tall ? 0.45 : 0.36), s = tall ? 1.1 : 1.25;
  c.save(); c.globalCompositeOperation = 'lighter'; for (const d of [0, Math.PI]) { const a = t * 0.22 + d, g = c.createRadialGradient(lx, ly, 20, lx, ly, 900); g.addColorStop(0, 'rgba(255,214,120,.34)'); g.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly); c.arc(lx, ly, 1100, a - 0.16, a + 0.16); c.fill(); } c.restore();
  c.fillStyle = '#07222a'; c.fill(P(`M${lx - 360} ${H + 20} C${lx - 210} ${H - 110} ${lx - 120} ${H - 130} ${lx - 90} ${H - 150} L${lx + 110} ${H - 150} C${lx + 160} ${H - 120} ${lx + 260} ${H - 90} ${lx + 420} ${H + 20}Z`));
  const top = ly + 84 * s, tw = P(`M${lx - 54 * s} ${top} L${lx + 54 * s} ${top} L${lx + 92 * s} ${H - 120} L${lx - 92 * s} ${H - 120}Z`);
  cut(c, tw, C.bone, C.paperD, 0, 0); c.save(); c.clip(tw); c.fillStyle = C.paperD; c.fillRect(lx + 20 * s, top, 200, H); c.fillStyle = C.coral; c.fillRect(lx - 120, top + 46 * s, 260, 44 * s); c.fillRect(lx - 140, top + 140 * s, 300, 50 * s); c.fillStyle = C.coralD; c.fillRect(lx + 20 * s, top + 46 * s, 260, 44 * s); c.fillRect(lx + 20 * s, top + 140 * s, 300, 50 * s); c.restore();
  spr(c, 'lanternTop', lx, ly, 0, s); glow(c, 'warm', lx, ly + 6, 210, 0.75 + Math.sin(t * 2) * 0.1); spr(c, 'ember', lx, ly + 6 + Math.sin(t * 1.7) * 5, Math.sin(t) * 0.14, 1.05 * s);
  const hx = tall ? W * 0.27 : W * 0.44 + Math.sin(t * 0.5) * 16, hy = (tall ? H * 0.8 : H * 0.8) + Math.sin(t * 1.1) * 9; c.save(); c.translate(hx, hy); c.scale(1.55, 1.55); drawHeron(c, 0, 0, Math.sin(t * 1.1) * 0.05 - 0.05, t, Math.floor(t / 4) % 6, -0.5 + Math.sin(t * 0.7) * 0.2, 0); c.restore();
}
