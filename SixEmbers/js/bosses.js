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
};
