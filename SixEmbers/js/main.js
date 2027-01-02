'use strict';
cv = $('cv'); cx = cv.getContext('2d', { alpha: false });
let lastT = 0, acc = 0, slowN = 0, clock = 0;
const STEP = 1 / 60;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - lastT) / 1000; lastT = now; const dt = Math.min(0.1, raw > 0 ? raw : STEP);
  /* if the device cannot keep up, draw fewer pixels */
  if (GAME.mode === 'play' && raw < 0.2) { slowN = raw > 0.024 ? slowN + 1 : Math.max(0, slowN - 0.5); if (slowN > 90 && V.q > 0.5) { V.q -= 0.2; slowN = 0; resize(); } }
  if (!IN.bot || !IN.bot.manual) { acc += dt; let n = 0; IN.pad = readPad(); if (IN.pad) padUi(); while (acc >= STEP && n++ < 6) { update(STEP); acc -= STEP; } if (acc > STEP) acc = 0; }
  clock += dt; stepScene(dt); if (GAME.mode === 'play') hud(dt); render(clock); if (GAME.mode === 'scene' && SC.lines) drawFace($('faceL'), SC.lines[SC.i][0], SC.talk, clock);
  AU.tick();
}
function padUi() { const p = IN.pad; if (GAME.mode === 'scene') { if (p.ok) nextLine(); } else if (GAME.mode === 'play') { if (p.start) pauseGame(); } else if (GAME.mode === 'pause') { if (p.start) resumeGame(); } else if (p.ok) { const b = menu.querySelector('button:not(:disabled)'); if (b) b.click(); } }
function boot(data) {
  loadSave(data && data.save); resize(); bindInput(); applyLang(); showHome(); addEventListener('resize', resize); if (window.ResizeObserver) { const watch = new ResizeObserver(() => { const r = $('stage').getBoundingClientRect(); if (Math.abs(r.width - V.cw) > 1 || Math.abs(r.height - V.ch) > 1) resize(); }); watch.observe($('stage')); }
  if (data && data.at && LEVELS[data.at.ch] && data.at.ch <= SAVE.open) { launch(data.at.ch, data.at.seg); pauseGame(); }
  requestAnimationFrame(t => { lastT = t; frame(t); });
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ save: SAVE, at: GAME.mode === 'play' || GAME.mode === 'pause' ? { ch: GAME.ch, seg: GAME.seg } : null }));
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
