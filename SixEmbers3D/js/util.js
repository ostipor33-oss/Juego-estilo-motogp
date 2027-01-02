'use strict';
/* Maths, save file and input. */
const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const ease = t => t * t * (3 - 2 * t);
const back = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
let rng = Math.random;
const rand = (a, b) => a + rng() * (b - a);
const pick = a => a[Math.floor(rng() * a.length)];
const hyp = Math.hypot;
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const turnTo = (a, b, m) => a + clamp(angDiff(a, b), -m, m);

const SAVE_KEY = 'six-embers-3d';
const freshSave = () => ({ v: 1, lang: (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en', open: 1, done: [], sparks: 0, rays: {}, music: 6, sound: 8, quality: 'auto', hard: false });
let SAVE = freshSave();
function loadSave(from) { try { const raw = from || JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (raw && raw.v === 1) SAVE = Object.assign(freshSave(), raw); } catch (e) { /* no storage: play without it */ } }
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* fine */ } }
const tr = o => typeof o === 'string' ? o : (o[SAVE.lang === 'es' ? 1 : 0] || o[0]);
const trLine = l => l[SAVE.lang === 'es' ? 2 : 1];

/* ---- input: up to two players ---- */
const IN = { keys: new Set(), hits: new Set(), touch: false, stick: null, tb: {}, tp: {}, mouse: null, mouseT: -9, two: false, bot: null, pads: [] };
const held = (...c) => c.some(k => IN.keys.has(k)), hitKey = (...c) => c.some(k => IN.hits.has(k));
function bindInput() {
  addEventListener('keydown', e => {
    if (G.mode === 'play' && /^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault();
    if (e.repeat) return; IN.keys.add(e.code); IN.hits.add(e.code); IN.touch = false; onKey(e);
  });
  addEventListener('keyup', e => IN.keys.delete(e.code));
  const lose = () => { IN.keys.clear(); IN.stick = null; IN.tb = {}; if (G.mode === 'play' && !IN.bot) pauseGame(); };
  addEventListener('blur', lose); document.addEventListener('visibilitychange', () => { if (document.hidden) lose(); });
  const cv = $('cv'), at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    AU.wake(); const p = at(e);
    if (e.pointerType === 'touch') { IN.touch = true; document.body.classList.add('touch'); if (!IN.stick) IN.stick = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y }; e.preventDefault(); return; }
    IN.mouse = p; IN.mouseT = G.clock; IN.hits.add(e.button === 2 ? 'Mouse2' : 'Mouse0'); IN.keys.add(e.button === 2 ? 'Mouse2' : 'Mouse0');
  });
  const touchy = () => { IN.touch = true; document.body.classList.add('touch'); }; if (matchMedia('(hover: none) and (pointer: coarse)').matches) touchy(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchy(); }, true);
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') { if (IN.stick && IN.stick.id === e.pointerId) Object.assign(IN.stick, at(e)); } else { IN.mouse = at(e); IN.mouseT = G.clock; } });
  const up = e => { if (e.pointerType === 'touch') { if (IN.stick && IN.stick.id === e.pointerId) IN.stick = null; } else { IN.keys.delete('Mouse0'); IN.keys.delete('Mouse2'); } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
  document.querySelectorAll('#pad button').forEach(b => {
    const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); AU.wake(); IN.touch = true; IN.tb[k] = true; IN.tp[k] = true; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch (q) { /* fine */ } });
    const off = () => { IN.tb[k] = false; b.classList.remove('down'); }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('contextmenu', e => e.preventDefault());
  });
}
const padOld = [{}, {}];
function readPads() {
  let l = []; try { l = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean).slice(0, 2); } catch (e) { l = []; }
  IN.pads = l.map((g, i) => { const b = n => !!(g.buttons[n] && g.buttons[n].pressed), h = n => b(n) && !padOld[i][n], z = v => Math.abs(v || 0) < 0.2 ? 0 : v; const o = { mx: z(g.axes[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), my: z(g.axes[1]) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), jump: h(0), jumpH: b(0), hit: h(2) || h(7), hitH: b(2) || b(7), use: b(1), useP: h(1), swap: h(3) || h(5), start: h(9), any: h(0) || h(9) }; for (let n = 0; n < 16; n++) padOld[i][n] = b(n); return o; });
}
/* what player i wants this frame */
function command(i) {
  if (IN.bot && IN.bot[i]) { const b = IN.bot[i]; IN.bot[i] = null; return b; }
  const c = { mx: 0, my: 0, jump: false, jumpH: false, hit: false, hitH: false, use: false, useP: false, swap: false }, two = IN.two;
  const ax = (r, l, d, u) => { c.mx += (held(...r) ? 1 : 0) - (held(...l) ? 1 : 0); c.my += (held(...d) ? 1 : 0) - (held(...u) ? 1 : 0); };
  if (i === 0) {
    ax(['KeyD'], ['KeyA'], ['KeyS'], ['KeyW']); if (!two) ax(['ArrowRight'], ['ArrowLeft'], ['ArrowDown'], ['ArrowUp']);
    c.jump = hitKey('Space'); c.jumpH = held('Space'); c.hit = hitKey('KeyJ', 'Mouse0'); c.hitH = held('KeyJ', 'Mouse0'); c.use = held('KeyK', 'KeyE', 'Mouse2'); c.useP = hitKey('KeyK', 'KeyE', 'Mouse2'); c.swap = hitKey('KeyQ', 'Tab');
    const s = IN.stick; if (s) { const dx = s.x - s.x0, dy = s.y - s.y0, d = hyp(dx, dy), R = 50; if (d > R) { s.x0 += dx / d * (d - R); s.y0 += dy / d * (d - R); } if (d > 8) { c.mx = clamp(dx / R, -1, 1); c.my = clamp(dy / R, -1, 1); } }
    c.jump = c.jump || IN.tp.jump; c.jumpH = c.jumpH || IN.tb.jump; c.hit = c.hit || IN.tp.hit; c.hitH = c.hitH || IN.tb.hit; c.use = c.use || IN.tb.use; c.useP = c.useP || IN.tp.use; c.swap = c.swap || IN.tp.swap;
  } else { ax(['ArrowRight'], ['ArrowLeft'], ['ArrowDown'], ['ArrowUp']); c.jump = hitKey('ShiftRight', 'Numpad0'); c.jumpH = held('ShiftRight', 'Numpad0'); c.hit = hitKey('Period', 'Numpad1'); c.hitH = held('Period', 'Numpad1'); c.use = held('Slash', 'Numpad2', 'Enter'); c.useP = hitKey('Slash', 'Numpad2', 'Enter'); c.swap = hitKey('Comma', 'Numpad3'); }
  /* one gamepad belongs to player two when two people play; otherwise pads go in order */
  const p = two ? (IN.pads.length > 1 ? IN.pads[i] : i === 1 ? IN.pads[0] : null) : i === 0 ? IN.pads[0] : null;
  if (p) { if (p.mx || p.my) { c.mx = p.mx; c.my = p.my; } for (const k of ['jump', 'jumpH', 'hit', 'hitH', 'use', 'useP', 'swap']) c[k] = c[k] || p[k]; }
  const d = hyp(c.mx, c.my); if (d > 1) { c.mx /= d; c.my /= d; } return c;
}
const endInput = () => { IN.hits.clear(); IN.tp = {}; };
