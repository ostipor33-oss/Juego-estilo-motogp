'use strict';
/* Maths, save file, view and input. */
const TAU = Math.PI * 2;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
let rng = Math.random;
const rand = (a, b) => a + rng() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(rng() * a.length)];
const hyp = Math.hypot;
const angTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const turn = (a, b, m) => a + clamp(angDiff(a, b), -m, m);
const ease = t => t * t * (3 - 2 * t);

/* older tablets have no Path2D.roundRect */
if (!Path2D.prototype.roundRect) Path2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(+r || 0, Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

/* ---- save ---- */
const SAVE_KEY = 'six-embers-save';
const freshSave = () => ({
  v: 1, lang: (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en',
  open: 1, done: [], sparks: 0, up: { hull: 0, bore: 0, load: 0, flare: 0 }, best: {},
  diff: 'normal', music: 6, sound: 8, autoaim: null, autofire: null, shake: true,
});
let SAVE = freshSave();
function loadSave(from) {
  try {
    const raw = from || JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (raw && raw.v === 1) SAVE = Object.assign(freshSave(), raw, { up: Object.assign(freshSave().up, raw.up) });
  } catch (e) { /* no storage: play without it */ }
}
function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) { /* fine */ } }
const tr = o => typeof o === 'string' ? o : (o[SAVE.lang === 'es' ? 1 : 0] || o[0]);
/* A dialogue line is [who, en, es]. */
const trLine = l => l[SAVE.lang === 'es' ? 2 : 1];

/* ---- view: the world is at least 820 x 600 units and fills the screen as far as it can ---- */
const V = { cw: 1, ch: 1, dpr: 1, s: 1, ox: 0, oy: 0, pw: 1, ph: 1, W: 1067, H: 600, tall: false, q: 1 };
let cv, cx;
function resize() {
  const box = $('stage').getBoundingClientRect();
  V.cw = Math.max(200, box.width); V.ch = Math.max(200, box.height);
  V.dpr = Math.min(window.devicePixelRatio || 1, 2) * V.q;
  let s = Math.min(V.cw / 820, V.ch / 600);
  V.W = Math.min(V.cw / s, 1480); V.H = Math.min(V.ch / s, 820);
  V.s = s; V.pw = V.W * s; V.ph = V.H * s;
  V.tall = V.ch - V.ph > 110;
  V.ox = (V.cw - V.pw) / 2; V.oy = V.tall ? 0 : (V.ch - V.ph) / 2;
  cv.width = Math.round(V.cw * V.dpr); cv.height = Math.round(V.ch * V.dpr);
  document.body.classList.toggle('tall', V.tall);
  document.documentElement.style.setProperty('--play-h', V.ph + 'px');
  if (typeof clearArt === 'function') clearArt();
}
const toWorld = (px, py) => ({ x: (px - V.ox) / V.s, y: (py - V.oy) / V.s });

/* ---- input ---- */
const IN = {
  keys: new Set(), mx: 0, my: 0, mouse: null, mouseUsed: false, mdown: false, touch: false,
  sticks: {}, flare: false, pad: null, bot: null,
};
const KEYMAP = { arrowup: 'u', w: 'u', arrowdown: 'd', s: 'd', arrowleft: 'l', a: 'l', arrowright: 'r', d: 'r' };
function bindInput() {
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (GAME.mode === 'play' && (KEYMAP[k] || k === ' ')) e.preventDefault();
    if (e.repeat) return;
    IN.keys.add(k); IN.touch = false;
    onKey(k, e);
  });
  addEventListener('keyup', e => IN.keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => { IN.keys.clear(); IN.mdown = false; IN.sticks = {}; if (GAME.mode === 'play' && !IN.bot) pauseGame(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && GAME.mode === 'play' && !IN.bot) pauseGame(); });
  const at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  cv.addEventListener('pointerdown', e => {
    AU.wake();
    const p = at(e);
    if (GAME.mode === 'finale') { finaleAim(p); finaleFire(); IN.touch = e.pointerType === 'touch'; return; }
    if (e.pointerType === 'touch') {
      IN.touch = true; document.body.classList.add('touch');
      const side = (GAME.turret || p.x > V.cw * 0.5) ? 'aim' : 'move';
      if (!IN.sticks[side]) IN.sticks[side] = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y };
      e.preventDefault(); return;
    }
    IN.mouse = p; IN.mouseUsed = true; IN.touch = false;
    if (e.button === 2) IN.flare = true; else IN.mdown = true;
  });
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') {
      const p = at(e);
      for (const k in IN.sticks) if (IN.sticks[k] && IN.sticks[k].id === e.pointerId) { IN.sticks[k].x = p.x; IN.sticks[k].y = p.y; }
      return;
    }
    IN.mouse = at(e); IN.mouseUsed = true; if (GAME.mode === 'finale') finaleAim(IN.mouse);
  });
  const up = e => {
    if (e.pointerType === 'touch') { for (const k in IN.sticks) if (IN.sticks[k] && IN.sticks[k].id === e.pointerId) delete IN.sticks[k]; return; }
    IN.mdown = false;
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { if (GAME.mode === 'play') { e.preventDefault(); cycleCannon(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
}
const stickVec = s => {
  if (!s) return null;
  const dx = s.x - s.x0, dy = s.y - s.y0, d = hyp(dx, dy), R = 52;
  if (d > R) { const over = d - R; s.x0 += dx / d * over; s.y0 += dy / d * over; }
  return { x: clamp(dx / R, -1, 1), y: clamp(dy / R, -1, 1), d: Math.min(1, d / R), a: Math.atan2(dy, dx) };
};
let padPrev = {};
function readPad() {
  let gp = null;
  try { gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); } catch (e) { return null; }
  if (!gp) return null;
  const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), hit = i => b(i) && !padPrev[i];
  const dz = v => Math.abs(v || 0) < 0.18 ? 0 : v;
  const out = { mx: dz(gp.axes[0]), my: dz(gp.axes[1]), ax: dz(gp.axes[2]), ay: dz(gp.axes[3]), fire: b(7) || b(0), flare: hit(6) || hit(1), prev: hit(4), next: hit(5), start: hit(9), ok: hit(0) };
  for (let i = 0; i < 16; i++) padPrev[i] = b(i);
  return out;
}
