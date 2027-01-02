/* A bot that plays: looks a little ahead, moves to the safest useful spot, aims at the best target. */
window.brain = function () {
  const dirs = [[0, 0]]; for (let i = 0; i < 8; i++) dirs.push([Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
  const from = { x: me.x, y: me.y - 24 }, tg = autoTarget(from), b = IN.bot; let best = 1e9, bm = dirs[0];
  let hx = V.W * 0.24, hy = tg ? tg.y : V.H / 2;
  if (GAME.ch === 5 && (!boss || boss.k === 'rest' || boss.k === 'up')) { const hurtA = allies.filter(a => !a.lost && a.hp < a.max * 0.7).sort((p, q) => p.hp - q.hp)[0]; if (hurtA) { hx = hurtA.x + 60; hy = hurtA.y - 75; } }
  if (!GAME.turret) for (const d of dirs) {
    let c = 0; for (const T of [0.12, 0.28, 0.48]) {
      const x = clamp(me.x + d[0] * 330 * T, 62, V.W - 62), y = clamp(me.y + d[1] * 330 * T, 62, V.H - 42);
      for (const i of inks) { const q = hyp(i.x + i.vx * T - x, i.y + i.vy * T - y); if (q < 62) c += (62 - q) * 4; }
      for (const e of foes) { if (e.type === 'rule') { const ex = e.x + e.vx * T; if (Math.abs(ex - x) < 190 && ex > x - 30) c += Math.max(0, Math.abs(y - e.y) - e.gap * 0.22) * 2.4; continue; } const q = hyp(e.x + (e.mvx || 0) * T - x, e.y + (e.mvy || 0) * T - y) - e.r; if (q < 75) c += (75 - q) * 5; }
      if (boss) { for (const p of boss.parts) if (!p.dead && !p.soft && !p.ghost) { const q = hyp(p.x - x, p.y - y) - p.r; if (q < 80) c += (80 - q) * 5; } for (const h of boss.hooks || []) { const q = hyp(h.x - x, h.y - y); if (q < 90) c += (90 - q) * 5; } if (boss.danger) c += boss.danger(x, y, T); }
      for (const r of beams) if (!r.mine) { const dx = x - r.x, dy = y - r.y, al = dx * Math.cos(r.a) + dy * Math.sin(r.a), pr = Math.abs(dx * Math.sin(r.a) - dy * Math.cos(r.a)); if (al > -20 && al < r.len && pr < 60) c += (60 - pr) * 5; }
      c += hyp(x - hx, (y - hy) * 0.7) * 0.05 + Math.max(0, x - V.W * 0.5) * 0.3;
    } if (c < best) { best = c; bm = d; }
  }
  b.mx = bm[0]; b.my = bm[1]; if (tg) { const m = muzzle(); b.aim = lead({ x: m.bx, y: m.by }, tg); } b.fire = !!tg; if (me.flare >= 1 && (inks.length > 14 || me.hp <= 2 || (boss && inks.length > 6) || (lamp && lamp.hp < 60))) b.flare = true;
};
window.playBot = function (ch, o) {
  /* fast-forward a whole chapter; returns what happened */
  o = o || {}; let sd = o.seed || 1; rng = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  SAVE.diff = o.diff || 'normal'; SAVE.open = Math.max(SAVE.open, ch); SAVE.up = o.up || SAVE.up; IN.bot = { manual: true }; GAME.god = !!o.god; launch(ch, o.seg || 0);
  const gun = () => { const e = autoTarget(me), d = e ? hyp(e.x - me.x, e.y - me.y) : 999, top = openCannons() - 1; return ch === 2 ? (d < 330 ? 1 : 0) : ch === 5 ? (d < 520 ? 4 : 3) : Math.min(ch - 1, top); };
  const r = { ch, seed: o.seed, diff: SAVE.diff, deaths: 0, t: 0, maxFoes: 0, maxInks: 0, bad: [], segT: [], why: [] }; let seg = GAME.seg, st = 0, n = 0; const lim = (o.limit || 600) * 60;
  while (n++ < lim) {
    if (o.can === undefined && n % 20 === 0) setCannon(gun()); if (o.can !== undefined) { const c = typeof o.can === 'number' ? o.can : Math.floor(n / 240) % openCannons(); if (me.can !== c) setCannon(c); }
    if (n % 3 === 0) brain(); update(1 / 60); if (n % 40 === 0) { hud(0.66); render(n / 60); }
    if (GAME.seg !== seg) { r.segT.push(+((n - st) / 60).toFixed(0)); seg = GAME.seg; st = n; }
    r.maxFoes = Math.max(r.maxFoes, foes.length); r.maxInks = Math.max(r.maxInks, inks.length);
    for (const a of [me, ...foes, ...inks, ...shots]) if (!Number.isFinite(a.x + a.y) && r.bad.length < 5) r.bad.push('NaN ' + (a.type || a.spr || 'me'));
    if (GAME.mode === 'menu') { if (GAME.failed) { r.deaths++; r.why.push(GAME.failed + '@' + GAME.seg); if (r.deaths >= (o.lives || 12)) break; launch(ch, GAME.seg); } }
    if (GAME.mode === 'scene') break;
  }
  r.segT.push(+((n - st) / 60).toFixed(0)); r.t = Math.round(n / 60); r.won = GAME.mode === 'scene'; r.hits = stats.hits; r.sparks = stats.sparks; if (!r.won) r.stuck = { mode: GAME.mode, seg: GAME.seg, boss: !!boss, foes: foes.map(f => f.type).slice(0, 8) };
  endSceneQuiet(); return r;
};
window.endSceneQuiet = () => { SC.lines = null; SC.done = null; $('scene').hidden = true; GAME.mode = 'menu'; };
