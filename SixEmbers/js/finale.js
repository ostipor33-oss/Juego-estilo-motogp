'use strict';
/* Six embers, six shots. Nobody can lose here. */
let F = null;
function startFinale() {
  SAVE.atFinale = true; store(); resetWorld(); me = null; $('hud').hidden = true; shut(); F = { n: 0, aim: -Math.PI / 2, fly: null, suns: [], dawn: 0, t: 0, rec: 0, wait: 0.5, rise: 0, msg: tr(FINALE.hint), msgT: 6 };
  GAME.scene = 'finale'; GAME.mode = 'finale'; AU.setSong('finale');
}
const marks = () => { const W = V.W, H = V.H; return [[0.12, 0.4], [0.3, 0.2], [0.5, 0.11], [0.7, 0.2], [0.88, 0.4], [0.5, 0.36]].map(([x, y]) => ({ x: W * x, y: H * y })); };
const gunAt = () => ({ x: V.W / 2, y: V.H - 120 });
const free = () => marks().map((m, i) => ({ ...m, i })).filter(m => !F.suns.some(s => s.i === m.i));
function finaleAim(p) { if (!F) return; const g = gunAt(), w = toWorld(p.x, p.y); let a = Math.atan2(w.y - g.y, w.x - g.x); if (a > 0) a = a > Math.PI / 2 ? -Math.PI + 0.1 : -0.1; F.aim = clamp(a, -Math.PI + 0.1, -0.1); }
function finaleFire() {
  if (!F || F.fly || F.wait > 0 || F.n >= 6) return; const g = gunAt(); let a = F.aim, best = 0.2; for (const m of free()) { const d = Math.abs(angDiff(F.aim, Math.atan2(m.y - g.y, m.x - g.x))); if (d < best) { best = d; a = Math.atan2(m.y - g.y, m.x - g.x); } }
  F.aim = a; F.fly = { x: g.x + Math.cos(a) * 150, y: g.y + Math.sin(a) * 150, a, t: 0 }; F.rec = 1; shake(12); AU.play('sunrise'); AU.play('boom'); parts.push({ k: 'glow', x: F.fly.x, y: F.fly.y, vx: 0, vy: 0, t: 0, life: 0.5, s: 190, c: 'warm' });
}
function updateFinale(dt) {
  if (!F) return; F.t += dt; F.rec = Math.max(0, F.rec - dt * 1.6); F.wait = Math.max(0, F.wait - dt); F.msgT -= dt; F.dawn = lerp(F.dawn, F.n / 6, 1 - Math.exp(-dt * 0.8));
  for (const k of IN.keys) { if (KEYMAP[k] === 'l') F.aim = Math.max(-Math.PI + 0.1, F.aim - dt * 1.5); if (KEYMAP[k] === 'r') F.aim = Math.min(-0.1, F.aim + dt * 1.5); }
  if (IN.pad) { if (IN.pad.ax || IN.pad.ay) F.aim = clamp(Math.atan2(-Math.abs(IN.pad.ay), IN.pad.ax), -Math.PI + 0.1, -0.1); else if (IN.pad.mx) F.aim = clamp(F.aim + IN.pad.mx * dt * 1.5, -Math.PI + 0.1, -0.1); if (IN.pad.fire) finaleFire(); }
  for (const s of F.suns) s.t += dt;
  const e = F.fly; if (e) {
    e.t += dt; e.x += Math.cos(e.a) * 430 * dt; e.y += Math.sin(e.a) * 430 * dt; if (parts.length < 200) parts.push({ k: 'dot', x: e.x + rand(-8, 8), y: e.y + rand(-8, 8), vx: rand(-20, 20), vy: rand(0, 60), t: 0, life: 0.8, s: rand(2, 6), c: pick([C.gold, C.coral, C.white]) });
    /* the sixth ember has the middle of the sky to itself, so it may pass the ring above it */
    const m = free().sort((p, q) => hyp(p.x - e.x, p.y - e.y) - hyp(q.x - e.x, q.y - e.y))[0];
    if (m && hyp(m.x - e.x, m.y - e.y) < 30) { F.suns.push({ i: m.i, t: 0 }); F.fly = null; F.wait = 0.7; const line = FINALE.said[F.n]; F.n++; AU.play('rise'); parts.push({ k: 'wave', x: m.x, y: m.y, vx: 0, vy: 0, t: 0, life: 1.1, s: 420, c: C.gold }); setTimeoutGame(0.9, () => playScene([line], () => { GAME.mode = 'finale'; if (F.n >= 6) F.rise = 0.01; })); }
    else if (e.x < -60 || e.x > V.W + 60 || e.y < -60) { F.fly = null; F.msg = tr(UI.miss); F.msgT = 2.5; }
  }
  if (F.later) { F.later.t -= dt; if (F.later.t <= 0) { const f = F.later.f; F.later = null; f(); } }
  if (F.rise) { F.rise += dt; if (F.rise > 3.5 && !F.over) { F.over = true; playScene(FINALE.end, showEnd); } }
}
const setTimeoutGame = (t, f) => { F.later = { t, f }; };
function showEnd() {
  SAVE.atFinale = false; if (!SAVE.done.includes(6)) SAVE.done.push(6); store(); view = 'end'; GAME.scene = 'finale'; GAME.mode = 'menu'; const hits = Object.values(SAVE.best).reduce((a, b) => a + b.hits, 0);
  open(`<div class="sheet narrow"><h2>${tr(UI.theEnd)}</h2><p class="help" style="font-size:20px">${tr(FINALE.close)}</p><div class="tally"><div>${tr(UI.hits)}<b>${hits}</b></div><div>${tr(UI.sparks)}<b>${SAVE.sparks}</b></div></div><div class="stack">${btn('home', tr(UI.quit))}${btn('chapters', tr(UI.chapters), 'quiet')}</div></div>`);
}
const via = (a, m, b, t) => t < 0.5 ? mix(a, m, t * 2) : mix(m, b, t * 2 - 1);
const mix = (a, b, t) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), p = h(a), q = h(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], t))).join()})`; };
function drawFinale(c, t) {
  const W = V.W, H = V.H, d = ease(clamp(F.dawn, 0, 1)), g = gunAt(); sky(c, [[0, via('#0b1a2c', '#6d3560', '#ff9d78', d)], [0.55, via('#14304a', '#c05a6c', '#ffcf9a', d)], [1, via('#25506a', '#f19a72', '#fff0cf', d)]]);
  slide(c, strip('1m', 600, (q, r, w, h) => motes(q, r, w, h, 90, '#bfe9da')), t * 3, 0, 1 - d * 0.9); c.save(); c.globalAlpha = 0.25 + d * 0.6; for (let i = 0; i < 5; i++) cloud(c, (i * 0.27 * W + t * (5 + i)) % (W + 500) - 200, H * (0.55 + i % 3 * 0.09), 360 + i * 40, via('#1e4360', '#dc8585', '#fff6e6', d)); c.restore();
  marks().forEach((m, i) => {
    const s = F.suns.find(q => q.i === i); if (s) { const k = Math.min(1, s.t / 1.4), R = (30 + 22 * ease(k)) * (1 + F.rise * 0.05); glow(c, 'warm', m.x, m.y, R * 4.6, 0.75); glow(c, 'white', m.x, m.y, R * 2.4, 0.8); c.save(); c.translate(m.x, m.y); c.rotate(t * 0.12 + i); c.fillStyle = C.gold; for (let j = 0; j < 12; j++) { c.rotate(TAU / 12); c.fill(P(`M${R * 0.9} -7 L${R * (1.45 + Math.sin(t * 2 + j) * 0.08)} 0 L${R * 0.9} 7Z`)); } c.restore(); dot(c, m.x, m.y, R, '#ffe9a3'); dot(c, m.x - R * 0.16, m.y - R * 0.2, R * 0.74, '#fff8dc'); dot(c, m.x - R * 0.3, m.y, R * 0.09, C.ink); dot(c, m.x + R * 0.3, m.y, R * 0.09, C.ink); c.strokeStyle = C.ink; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.arc(m.x, m.y + R * 0.1, R * 0.22, 0.3, Math.PI - 0.3); c.stroke(); }
    else { c.strokeStyle = C.bone; c.globalAlpha = 0.55 + Math.sin(t * 3 + i) * 0.25; c.lineWidth = 3; c.setLineDash([9, 9]); c.lineDashOffset = t * 14; c.beginPath(); c.arc(m.x, m.y, 36, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.5; rays(c, m.x, m.y, 7, 17, 3, C.bone); c.globalAlpha = 1; }
  });
  if (!F.fly && F.n < 6 && GAME.mode === 'finale') { c.strokeStyle = C.gold; c.globalAlpha = 0.8; c.lineWidth = 4; c.setLineDash([3, 16]); c.lineCap = 'round'; c.lineDashOffset = -t * 40; c.beginPath(); c.moveTo(g.x + Math.cos(F.aim) * 165, g.y + Math.sin(F.aim) * 165); c.lineTo(g.x + Math.cos(F.aim) * 900, g.y + Math.sin(F.aim) * 900); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
  if (F.fly) { glow(c, 'warm', F.fly.x, F.fly.y, 130, 1); spr(c, 'ember', F.fly.x, F.fly.y, F.fly.t * 5, 1.25); }
  const wall = mix('#2c1a2b', '#a86272', d * 0.8); c.fillStyle = wall; c.fill(P(`M0 ${H} L0 ${H - 120} L60 ${H - 120} L60 ${H - 92} L130 ${H - 92} L130 ${H - 140} L190 ${H - 140} L190 ${H - 70} L${W - 190} ${H - 70} L${W - 190} ${H - 150} L${W - 120} ${H - 150} L${W - 120} ${H - 96} L${W - 50} ${H - 96} L${W - 50} ${H - 126} L${W} ${H - 126} L${W} ${H}Z`));
  c.save(); c.translate(g.x, g.y); c.rotate(F.aim + Math.PI / 2); c.translate(0, F.rec * 16); spr(c, 'bigCannon', 0, 8, 0, 0.82); c.restore(); cut(c, P(`M${g.x - 96} ${H + 10} L${g.x - 62} ${g.y + 62} L${g.x + 62} ${g.y + 62} L${g.x + 96} ${H + 10}Z`), '#7a4250', '#4d2733', '#c08490', 9);
  const left = 6 - F.n - (F.fly ? 1 : 0); for (let i = 0; i < left; i++) spr(c, 'ember', g.x + 150 + i * 46, H - 88 + Math.sin(t * 2.4 + i) * 5, Math.sin(t * 2 + i) * 0.15, 0.62); drawHeron(c, g.x - 230, H - 104 + Math.sin(t) * 3, 0, t, 5, -0.9, 0);
  drawParts(c); if (F.msgT > 0 && GAME.mode === 'finale' && F.n < 6) { c.font = '700 24px "Alegreya Sans",sans-serif'; c.textAlign = 'center'; const w = Math.min(W - 40, c.measureText(F.msg).width + 44); c.fillStyle = C.bone; c.fill(box(W / 2 - w / 2, H - 56, w, 44, 12)); c.fillStyle = C.ink; c.fillText(F.msg, W / 2, H - 26, w - 20); c.textAlign = 'left'; }
}
