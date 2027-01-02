'use strict';
/* Each boss is { parts, ai, draw, life() }. Parts are what shots can hit. */
const part = (o) => Object.assign({ x: 0, y: 0, r: 30, hp: 100, flash: 0, def: { sparks: 0 } }, o, { max: o.hp });
function setBoss(b) { b.t = 0; boss = b; AU.setSong('boss'); radio('boss'); for (const e of foes) if (!e.hazard) { e.hp = 0; kill(e, null); } inks = []; }
function bossOver(b, n) {
  if (boss !== b) return; boss = null; inks = []; beams = beams.filter(q => q.mine); for (const e of foes) if (!e.hazard) { e.hp = 0; kill(e, null); }
  for (let i = 0; i < (n || 30); i++) drop('spark', b.x + rand(-70, 70), b.y + rand(-70, 70)); for (let i = 0; i < 6; i++) boomAt(b.x + rand(-90, 90), b.y + rand(-90, 90), 1.7); shake(18); me.inv = 3; AU.setSong('c' + GAME.ch);
}
const bhp = n => n * D().foe;

const BOSSES = {
  collector() {
    const b = { x: V.W + 220, y: V.H * 0.5, hooks: [], k: 0, q: 0, open: 0, n: 0 };
    const core = part({ r: 44, hp: bhp(1150), armor: 0.12, prio: 300, onZero: () => { core.dead = true; bossOver(b, 30); return true; } });
    const hull = part({ r: 92, hp: 1e9, armor: 0, noAim: true });
    b.parts = [core, hull]; b.life = () => core.hp / core.max;
    b.ai = dt => {
      const rage = core.hp < core.max * 0.5; b.x = lerp(b.x, V.W - 150, 1 - Math.exp(-dt * 1.3)); b.y = V.H * 0.5 + Math.sin(b.t * 0.55) * V.H * 0.2; core.x = b.x - 52; core.y = b.y + 62; hull.x = b.x + 56; hull.y = b.y - 10;
      b.q -= dt; b.open = clamp(b.open + (b.k === 2 ? dt * 3 : -dt * 3), 0, 1); core.armor = b.open > 0.5 ? 1 : 0.12;
      if (b.t > 2.2 && b.q <= 0) {
        b.k = (b.k + 1) % 3; b.n++;
        if (b.k === 0) { b.q = 2.5; for (let i = 0; i < (rage ? 3 : 2); i++) b.hooks.push({ x: core.x, y: core.y, t: -i * 0.45, tx: me.x, ty: me.y + (i - 0.5) * 40, s: 0 }); AU.play('warn'); }
        if (b.k === 1) { b.q = 1.5; row('clip', rage ? 6 : 4, 0.2, 50, { amp: 30 }); row('clip', rage ? 6 : 4, 0.8, 50, { amp: 30 }); }
        if (b.k === 2) { b.q = 4.2; b.v = 0; }
      }
      if (b.k === 2 && b.open > 0.9) { b.v -= dt * D().rate; if (b.v <= 0) { b.v = rage ? 0.62 : 0.85; const a = angTo(core, me); fan(core.x - 30, core.y, a + Math.sin(b.t * 3) * 0.2, rage ? 6 : 5, 1.1, 205); AU.play('ink'); } }
      for (const h of b.hooks) { h.t += dt; if (h.t < 0) { h.x = core.x; h.y = core.y; h.tx = me.x; h.ty = me.y; continue; } const f = h.t / 1.5, out = f < 0.5 ? ease(f * 2) : ease((1 - f) * 2); h.x = lerp(core.x, h.tx - 30, out); h.y = lerp(core.y, h.ty, out); if (hyp(h.x - me.x, h.y - me.y) < 24 + me.r) hurt(1); if (f >= 1) h.dead = true; } b.hooks = b.hooks.filter(h => !h.dead);
    };
    b.draw = c => {
      for (const h of b.hooks) if (h.t > 0) { ln(c, [[core.x, core.y], [h.x, h.y]], 7, C.ink); ln(c, [[core.x, core.y], [h.x, h.y]], 3, C.steel); spr(c, 'hook', h.x, h.y, angTo(h, core), 1.25); }
      spr(c, 'collector', b.x, b.y); spr(c, 'heart', core.x, core.y, 0, 1.15 + Math.sin(b.t * 8) * 0.04, undefined, 1, core.flash > 0); if (b.open > 0.3) glow(c, 'coral', core.x, core.y, 100, b.open * 0.6);
      const a = b.open * 1.9; spr(c, 'vault', core.x - Math.sin(a) * 44, core.y - (1 - Math.cos(a)) * 40, -a, 1 - b.open * 0.2, undefined, 1, b.open < 0.3 && core.flash > 0);
    };
    return b;
  },

  /* beads guard the heart; clear them all and it is open for a while */
  abacus() {
    const b = { x: V.W + 220, y: V.H * 0.5, round: 0, gone: 0, q: 2, n: 0 };
    const core = part({ r: 36, hp: bhp(1000), armor: 0, prio: -200, onBlock: () => hint(CHAPTERS[1].radio.boss.slice(1)), onZero: () => { core.dead = true; bossOver(b, 34); return true; } });
    const deal = () => { const per = b.round ? 3 : 4; b.beads = []; for (let r = 0; r < 3; r++) for (let i = 0; i < per; i++) b.beads.push(part({ r: 24, hp: b.round ? 40 : 42, rod: r, i, per, block: true, off: 0, def: { sparks: 1 } })); b.parts = [...b.beads, core]; b.round++; };
    deal(); b.life = () => core.hp / core.max;
    b.ai = dt => {
      b.x = lerp(b.x, V.W - 175, 1 - Math.exp(-dt * 1.3)); b.y = V.H * 0.5 + Math.sin(b.t * 0.5) * (V.H * 0.5 - 235); const live = b.beads.filter(p => !p.dead);
      for (const p of b.beads) { const sway = Math.sin(b.t * (0.9 + b.round * 0.15) + p.rod * 2.1); p.off = lerp(p.off, (p.i - (p.per - 1) / 2) * 52 + sway * (170 - p.per * 26), 1 - Math.exp(-dt * 5)); p.x = b.x - 66 + p.rod * 66; p.y = b.y + p.off; }
      core.x = b.x + 33; core.y = b.y + Math.sin(b.t * 1.3) * 110;
      if (live.length) { core.armor = 0; core.prio = -400; b.gone = 0; } else { core.armor = 1; core.prio = 300; b.gone += dt; if (b.gone > 9.5) deal(); }
      b.q -= dt * D().rate; if (b.t > 2 && b.q <= 0) {
        b.n++; const rage = core.hp < core.max * 0.5;
        if (!live.length) { b.q = 1; ring(core.x, core.y, rage ? 14 : 10, 190, b.t); }
        else if (b.n % 4 === 0) { b.q = 1.7; const r = irand(0, 2); live.filter(p => p.rod === r).forEach(p => fan(p.x - 20, p.y, Math.PI, 3, 0.3, 230)); AU.play('warn'); }
        else { b.q = rage ? 0.42 : 0.55; const p = pick(live); ink(p.x - 20, p.y, angTo(p, me), 250); } AU.play('ink');
        if (b.n % 11 === 0) gearIn(rng() < 0.5 ? 0.12 : 0.88, 55, { sp: 150 });
      }
    };
    b.draw = c => { spr(c, 'heart', core.x, core.y, 0, 1 + Math.sin(b.t * 7) * 0.05, undefined, 1, core.flash > 0); if (core.armor) glow(c, 'coral', core.x, core.y, 110, 0.6); spr(c, 'abacus', b.x, b.y); for (const p of b.beads) if (!p.dead) spr(c, 'bead', p.x, p.y, 0, 1.25, undefined, 1, p.flash > 0); if (core.armor) spr(c, 'heart', core.x, core.y, 0, 1 + Math.sin(b.t * 7) * 0.05, undefined, 1, core.flash > 0); };
    return b;
  },

  /* two pans circling the tower: they must be worn down evenly */
  scales() {
    const b = { x: 0, y: 0, a: -Math.PI / 2, tilt: 0, q: 2, n: 0 };
    const mk = s => part({ r: 52, hp: bhp(1350), s, prio: 0, onBlock: () => hint(UI.unbalanced), onZero(e) { e.dead = true; boomAt(e.x, e.y, 2); for (let i = 0; i < 14; i++) drop('spark', e.x, e.y); if (b.parts.every(p => p.dead)) bossOver(b, 20); else shake(12); return true; } });
    const [L, R] = b.parts = [mk(-1), mk(1)]; b.life = () => (Math.max(0, L.hp) + Math.max(0, R.hp)) / (L.max * 2);
    b.ai = dt => {
      const rage = b.life() < 0.5, rx = Math.min(V.W / 2 - 170, 430), ry = V.H / 2 - 105, far = Math.max(0, 1.6 - b.t) * 500; b.a += dt * (rage ? 0.34 : 0.24); b.x = lamp.x + Math.cos(b.a) * rx + far; b.y = lamp.y - 20 + Math.sin(b.a) * ry;
      const diff = L.dead || R.dead ? 0 : (L.hp - R.hp) / L.max; b.tilt = lerp(b.tilt, clamp(diff * -1.4, -0.42, 0.42), 1 - Math.exp(-dt * 4));
      for (const p of b.parts) { const o = p === L ? R : L; p.x = b.x + p.s * Math.cos(b.tilt) * 112; p.y = b.y + p.s * Math.sin(b.tilt) * 112 + 34; p.armor = !o.dead && p.hp < o.hp - o.max * 0.16 ? 0 : 1; p.prio = p.armor ? (p.hp > o.hp ? 160 : 0) : -900; }
      b.q -= dt * D().rate; if (b.t > 2 && b.q <= 0) { b.n++; b.q = rage ? 1.25 : 1.7; const up = b.parts.filter(p => !p.dead), p = up[b.n % up.length]; fan(p.x, p.y, angTo(p, lamp), rage ? 3 : 2, 0.3, 190); AU.play('ink'); if (b.n % 6 === 0) around('clip', rage ? 5 : 4); if (b.n % 9 === 0) around('seal', 2); }
    };
    b.draw = c => {
      c.save(); c.translate(b.x, b.y - 40); cut(c, P('M-8 74 L-6 -6 L6 -6 L8 74Z'), C.brass, C.brassD, C.brassL, 3); c.rotate(b.tilt); cut(c, box(-122, -7, 244, 14, 6), C.brass, C.brassD, C.brassL, 4); c.restore(); cut(c, circ(b.x, b.y - 40, 17), C.red, C.redD, '#f2788a', 4);
      for (const p of b.parts) { const hx = b.x + p.s * Math.cos(b.tilt) * 112, hy = b.y - 40 + p.s * Math.sin(b.tilt) * 112; if (p.dead) { ln(c, [[hx, hy], [hx + Math.sin(b.t * 3) * 8, hy + 34]], 3, C.ink); continue; } for (const k of [-54, 54]) ln(c, [[hx, hy], [p.x + k, p.y - 4]], 3, C.ink); spr(c, 'pan', p.x, p.y, 0, 0.94, undefined, 1, p.flash > 0); if (!p.armor) { c.strokeStyle = C.bone; c.lineWidth = 4; c.globalAlpha = 0.6 + Math.sin(b.t * 8) * 0.3; c.beginPath(); c.arc(p.x, p.y, 66, 0, TAU); c.stroke(); c.globalAlpha = 1; } }
    };
    return b;
  },

  /* can only be hurt by light */
  inkwell() {
    const b = { x: V.W + 240, y: V.H * 0.52, q: 2, n: 0, sp: 0 };
    const core = part({ r: 104, hp: bhp(2000), armor: 0, onBlock: () => hint(UI.hidden), onZero: () => { core.dead = true; wicks.forEach(w => { w.lit = 1e9; }); bossOver(b, 40); return true; } });
    b.parts = [core]; b.life = () => core.hp / core.max; wicks = []; [[0.42, 0.17], [0.58, 0.5], [0.42, 0.84]].forEach(([x, y]) => wick(V.W * x, V.H * y, { hold: 10 })); const mine = wicks.slice(); b.lit = 0;
    b.ai = dt => {
      b.x = lerp(b.x, V.W - 155, 1 - Math.exp(-dt * 1.2)); b.y = V.H * 0.52 + Math.sin(b.t * 0.6) * V.H * 0.13; core.x = b.x; core.y = b.y + 18; const n = mine.filter(w => w.lit > 0).length; b.lit = lerp(b.lit, n / 3, 1 - Math.exp(-dt * 4)); core.armor = n >= 2 ? 1 : n === 1 ? 0.4 : 0; core.prio = n >= 2 ? 500 : -600;
      const rage = core.hp < core.max * 0.5; b.q -= dt * D().rate;
      if (b.sp > 0) { b.sp -= dt; b.sq = (b.sq || 0) - dt; if (b.sq <= 0) { b.sq = 0.13; b.sa = (b.sa || 0) + 0.37; ink(b.x - 40, b.y, Math.PI + Math.sin(b.sa * 1.3) * 1.15, 215); } }
      if (b.t > 2 && b.q <= 0) { b.n++; const k = b.n % 4; if (k === 1) { b.q = 2.1; for (let i = 0; i < (rage ? 11 : 8); i++) ink(b.x, b.y - 130, -Math.PI / 2 - rand(0.25, 1.1), rand(330, 560), { grav: 330, r: 9 }); AU.play('ink'); } if (k === 2) { b.q = 3; b.sp = rage ? 2.4 : 1.7; } if (k === 3) { b.q = 2.6; if (foes.length < 5) for (const f of rage ? [0.15, 0.5, 0.85] : [0.2, 0.8]) spawn('blot', f); } if (k === 0) { b.q = 1.8; const w = mine.filter(w => w.lit > 0).sort((p, q) => q.lit - p.lit)[0]; if (w && rage) { w.lit = Math.min(w.lit, 2.5); ln0(b, w); } fan(b.x - 90, b.y, angTo(b, me), 7, 1.2, 230); AU.play('ink'); } }
    };
    const ln0 = (p, w) => parts.push({ k: 'bolt', x: 0, y: 0, vx: 0, vy: 0, t: 0, life: 0.3, pts: [[p.x - 60, p.y], [w.x, w.y]], c: '#5f7792' });
    b.draw = c => { for (let i = 0; i < 6; i++) { const a = Math.PI * (0.62 + i * 0.15), L = 120 + Math.sin(b.t * 1.7 + i) * 26, x0 = b.x + Math.cos(a) * 80, y0 = b.y + 30 + Math.sin(a) * 90, x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L * 0.7, wv = Math.sin(b.t * 2.3 + i * 1.4) * 42; for (const [w, col] of [[26, '#9fd8d8'], [21, '#141d28']]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + wv, (y0 + y1) / 2 - wv, x1, y1); c.stroke(); } } spr(c, 'inkwell', b.x, b.y, Math.sin(b.t * 0.9) * 0.05, 1, 1, 1, core.flash > 0); };
    return b;
  },

  /* shadow, slam, rest. It is soft only while it rests */
  press() {
    const b = { x: V.W * 0.7, y: -260, k: 'up', q: 1.6, n: 0, tx: V.W * 0.7 };
    const core = part({ r: 96, hp: bhp(2500), armor: 0.3, prio: 200, onZero: () => { core.dead = true; bossOver(b, 44); return true; } }); b.parts = [core]; b.life = () => core.hp / core.max;
    b.ai = dt => {
      const rage = core.hp < core.max * 0.5, floor = V.H - 120; b.q -= dt;
      if (b.k === 'up') { b.y = lerp(b.y, 20, 1 - Math.exp(-dt * 3)); b.x = lerp(b.x, b.tx, 1 - Math.exp(-dt * 3.4)); if (b.q > 0.25) { const t = b.goal && !b.goal.lost ? b.goal : me; b.tx = clamp(t.x, 150, V.W - 150); } if (b.t > 2 && b.q <= 0) { b.k = 'warn'; b.q = rage ? 0.85 : 1.1; b.x = b.tx; AU.play('warn'); } core.armor = 0.35; }
      else if (b.k === 'warn') { b.y = 20 + Math.sin(b.t * 60) * 4; if (b.q <= 0) { b.k = 'slam'; b.q = 0.22; } }
      else if (b.k === 'slam') { b.y += (floor - 20) / 0.22 * dt; if (b.q <= 0) { b.y = floor; b.k = 'rest'; b.q = rage ? 1.7 : 2.3; shake(18); AU.play('boom'); burst(b.x, floor + 90, 26, [C.red, C.bone, C.brass], 420); for (let i = 0; i < (rage ? 8 : 6); i++) for (const s of [-1, 1]) ink(b.x + s * 120, floor + 60 - i * 62, s > 0 ? 0 : Math.PI, 170 + i * 18, { r: 8 }); for (const a of allies) if (!a.lost && Math.abs(a.x - b.x) < 130 + a.w / 2) dent(a, 13); if (Math.abs(me.x - b.x) < 128 + me.r) hurt(2); } }
      else { core.armor = 1.25; if (b.q <= 0) { b.k = 'up'; b.n++; b.q = rage ? 1.3 : 1.9; b.goal = b.n % 4 === 2 ? pick(allies.filter(a => !a.lost)) : null; if (b.n % 2 === 0) { row('clip', 4, 0.25, 56, { amp: 40 }); row('clip', 4, 0.75, 56, { amp: 40 }); } if (b.n % 3 === 0) spawn('quill', 0.5); } }
      core.x = b.x; core.y = b.y - 10; core.soft = b.k === 'up';
    };
    b.danger = x => (b.k === 'warn' || b.k === 'slam' || (b.k === 'up' && b.q < 0.5)) ? Math.max(0, 175 - Math.abs(x - b.x)) * 6 : 0;
    b.draw = c => { if (b.k === 'warn' || (b.k === 'up' && b.q < 0.6 && b.t > 2)) { const k = b.k === 'warn' ? 0.34 + Math.sin(b.t * 24) * 0.1 : 0.14; c.fillStyle = C.redD; c.globalAlpha = k; c.fillRect(b.x - 128, 0, 256, V.H); c.globalAlpha = 1; } const sq = b.k === 'rest' ? 1 + Math.max(0, b.q - 1.5) * 0.12 : 1; spr(c, 'press', b.x, b.y, 0, sq, 2 - sq, 1, core.flash > 0); if (b.k === 'rest') glow(c, 'coral', b.x, b.y - 20, 150, 0.35); };
    return b;
  },

  /* Tally, part one: the desk */
  desk() {
    const b = { x: V.W + 240, y: V.H * 0.5, q: 1, n: 0 };
    const ds = [0, 1, 2, 3].map(i => part({ r: 42, hp: bhp(640), i, out: 0, want: 0, v: 1, armor: 0.1, def: { sparks: 8 }, onZero(e) { e.dead = true; e.ghost = true; boomAt(e.x, e.y, 2); for (let k = 0; k < 8; k++) drop('spark', e.x, e.y); if (ds.every(d => d.dead)) bossOver(b, 16); return true; } }));
    const back = part({ r: 1, hp: 1e9, armor: 0, ghost: true, noAim: true }); b.parts = [...ds, back]; b.life = () => ds.reduce((a, d) => a + Math.max(0, d.hp), 0) / (ds[0].max * 4);
    b.ai = dt => {
      b.x = lerp(b.x, V.W - 118, 1 - Math.exp(-dt * 1.3)); const k = Math.min(1, (V.H - 30) / 524), live = ds.filter(d => !d.dead); b.k = Math.max(1, k); b.q -= dt * D().rate;
      if (b.t > 2 && b.q <= 0 && live.length) { b.n++; b.q = 2.7; const shut = live.filter(d => d.want <= 0); for (let i = 0; i < Math.min(2, shut.length); i++) { const d = shut.splice(irand(0, shut.length - 1), 1)[0]; d.want = 3.6; d.v = 0.7; } AU.play('warn'); }
      for (const d of ds) { if (d.want > 0) d.want -= dt; d.out = clamp(d.out + (d.want > 0 ? dt * 3.4 : -dt * 3.4), 0, 1); d.x = b.x - 40 - d.out * 92; d.y = b.y + (-188 + d.i * 124) * b.k; d.armor = d.out > 0.5 ? 1 : 0.1; d.prio = d.out > 0.5 ? 300 : 0; if (d.dead || d.out < 0.95) continue; d.v -= dt * D().rate * (1 + (4 - live.length) * 0.2); if (d.v <= 0) { const a = angTo(d, me); if (d.i === 0) { d.v = 1; fan(d.x - 40, d.y, a, 5, 1, 215); } if (d.i === 1) { d.v = 0.28; ink(d.x - 40, d.y, a + rand(-0.1, 0.1), 300); } if (d.i === 2) { d.v = 1.2; ring(d.x - 30, d.y, 12, 175, b.t); } if (d.i === 3) { d.v = 1.6; for (const s of [-1, 1]) spawn('clip', 0, { x: d.x - 50, y: d.y, free: true, dir: Math.PI + s * 0.8 }); } AU.play('ink'); } }
    };
    b.draw = c => { spr(c, 'desk', b.x, b.y, 0, 1, b.k); for (const d of ds) { if (d.dead) { c.fillStyle = C.ink; c.fill(box(b.x - 98, d.y - 46, 190, 90, 6)); continue; } if (d.out > 0) { c.fillStyle = C.ink; c.fill(box(d.x + 20, d.y - 30, b.x - 40 - d.x + 10, 60, 4)); } spr(c, 'drawer', d.x, d.y, 0, 1, 1, 1, d.flash > 0); } };
    return b;
  },

  /* part two: the pen that rules lines across the page */
  nib() {
    const b = { x: V.W + 240, y: V.H * 0.5, q: 1.5, n: 0, dash: 0 };
    const core = part({ r: 66, hp: bhp(3000), armor: 1, prio: 100, onZero: () => { core.dead = true; bossOver(b, 24); return true; } }); b.parts = [core]; b.life = () => core.hp / core.max;
    const rule = (x, y, a, d) => beams.push({ x, y, a, len: 2200, w: 18, warn: 1.05 + (d || 0), life: 1.75 + (d || 0), t: 0 });
    b.ai = dt => {
      const rage = core.hp < core.max * 0.5; let X = V.W * 0.76 + Math.cos(b.t * 0.7) * V.W * 0.1, Y = V.H * 0.5 + Math.sin(b.t * 1.1) * V.H * 0.3; b.q -= dt * D().rate;
      if (b.dash > 0) { b.dash -= dt; if (b.dash > 1.1) { b.dy = lerp(b.dy, me.y, 1 - Math.exp(-dt * 5)); X = V.W - 130; Y = b.dy; } else { X = b.dash > 0.35 ? V.W * 0.3 : V.W * 0.76; Y = b.dy; } }
      b.x = lerp(b.x, X, 1 - Math.exp(-dt * (b.dash > 0 ? 7 : 2.4))); b.y = lerp(b.y, Y, 1 - Math.exp(-dt * (b.dash > 0 ? 8 : 2.4))); core.x = b.x + 20; core.y = b.y;
      if (b.t > 2 && b.q <= 0 && b.dash <= 0) {
        b.n++; const k = b.n % 5;
        if (k === 1) { b.q = 2.2; const n = rage ? 5 : 4, skip = irand(0, n - 1); for (let i = 0; i < n; i++) if (i !== skip) rule(-20, V.H * (i + 0.5) / n, 0); }
        if (k === 2) { b.q = 1.5; fan(b.x - 130, b.y, angTo(b, me), rage ? 9 : 7, 1.1, 235); AU.play('ink'); }
        if (k === 3) { b.q = 2.4; for (let i = 0; i < (rage ? 5 : 3); i++) rule(me.x + (i - 1) * 210, -20, Math.PI / 2, i * 0.22); }
        if (k === 4) { b.dash = 2; b.dy = b.y; b.q = 1; AU.play('warn'); }
        if (k === 0) { b.q = 2.2; for (const s of [-1, 1]) rule(b.x - 130, b.y, Math.PI + s * 0.3); rule(b.x - 130, b.y, angTo(b, me), 0.3); ring(b.x - 60, b.y, 12, 180, b.t); }
      }
    };
    b.danger = (x, y) => b.dash > 0.3 ? Math.max(0, 110 - Math.abs(y - b.dy)) * 4 : 0;
    b.draw = c => { if (b.dash > 1.1) { c.fillStyle = C.red; c.globalAlpha = 0.25; c.fillRect(0, b.dy - 50, b.x, 100); c.globalAlpha = 1; } spr(c, 'nib', b.x, b.y, clamp((me.y - b.y) * -0.0006, -0.2, 0.2) + Math.sin(b.t * 2) * 0.03, 1, 1, 1, core.flash > 0); };
    return b;
  },

  /* part three: zero, a ring of paper with Tally in the middle */
  zero() {
    const b = { x: V.W + 300, y: V.H * 0.5, q: 2, n: 0, spin: 0, sp: 0 }, N = 10;
    const core = part({ r: 40, hp: bhp(3000), armor: 1, prio: 120, onZero: () => { core.dead = true; bossOver(b, 60); return true; } }); const segs = Array.from({ length: N }, (_, i) => part({ r: 37, hp: bhp(170), i, block: true, prio: 0, def: { sparks: 2 } })); b.parts = [...segs, core]; b.life = () => core.hp / core.max;
    b.ai = dt => {
      const rage = core.hp < core.max * 0.5; b.x = lerp(b.x, V.W - 225 - Math.sin(b.t * 0.4) * 40, 1 - Math.exp(-dt * 1.3)); b.y = V.H * 0.5 + Math.sin(b.t * 0.75) * (V.H * 0.5 - 225); b.spin += dt * (rage ? 0.5 : 0.3); const br = 1 + Math.sin(b.t * 1.4) * 0.1; b.rx = 118 * br; b.ry = 158 * br; core.x = b.x; core.y = b.y; for (const s of segs) { const a = b.spin + s.i / N * TAU; s.x = b.x + Math.cos(a) * b.rx; s.y = b.y + Math.sin(a) * b.ry; }
      b.q -= dt * D().rate; if (b.sp > 0) { b.sp -= dt; b.sq = (b.sq || 0) - dt; if (b.sq <= 0) { b.sq = rage ? 0.11 : 0.14; b.sa = (b.sa || 0) + 0.29; for (const o of [0, Math.PI]) ink(b.x, b.y, b.sa + o, 190); } }
      if (b.t > 2 && b.q <= 0) { b.n++; const k = b.n % 4; if (k === 1) { b.q = 3.4; b.sp = 2.4; } if (k === 2) { b.q = 1.9; ring(b.x, b.y, rage ? 22 : 16, 200, b.t); ring(b.x, b.y, rage ? 22 : 16, 150, b.t + 0.15); AU.play('ink'); } if (k === 3) { b.q = 2.3; const n = 4, skip = irand(0, n - 1); for (let i = 0; i < n; i++) if (i !== skip) beams.push({ x: -20, y: V.H * (i + 0.5) / n, a: 0, len: 2200, w: 18, warn: 1.15, life: 1.8, t: 0 }); } if (k === 0) { b.q = 2; for (const s of segs) if (!s.dead) ink(s.x, s.y, angTo(s, me), 210); AU.play('ink'); } }
    };
    b.draw = c => {
      c.lineCap = 'butt'; for (const s of segs) { if (s.dead) continue; const a = b.spin + s.i / N * TAU, h = TAU / N / 2 - 0.03; for (const [w, col] of [[76, C.ink], [66, s.flash > 0 ? C.white : C.bone], [40, s.flash > 0 ? C.white : C.paperD], [30, s.flash > 0 ? C.white : C.bone]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let j = 0; j <= 6; j++) { const q = a - h + j / 6 * h * 2; c[j ? 'lineTo' : 'moveTo'](b.x + Math.cos(q) * b.rx, b.y + Math.sin(q) * b.ry); } c.stroke(); } const k = s.hp / s.max; if (k < 0.7) { c.strokeStyle = C.red; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x - 14, s.y - 12); c.lineTo(s.x + 2, s.y + 2); c.lineTo(s.x - 4, s.y + 14); if (k < 0.4) { c.moveTo(s.x + 16, s.y - 10); c.lineTo(s.x + 4, s.y + 4); } c.stroke(); } }
      glow(c, 'red', b.x, b.y, 90, 0.5); c.save(); c.translate(b.x, b.y); c.scale(0.36, 0.36); c.translate(-130, -150); FACE.tally(c, b.sp > 0 ? 0.8 : 0, b.t); c.restore(); if (core.flash > 0) { c.globalAlpha = 0.5; dot(c, b.x, b.y, 44, C.white); c.globalAlpha = 1; }
    };
    return b;
  },
};
