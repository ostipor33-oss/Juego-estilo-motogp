'use strict';
/* Solid ground, heroes, partners, things to smash, build and use, shots and sparks. */
let W = null;
const STEP = 0.45, GRAV = 25;
function newWorld() {
  if (W) { E.scene.remove(W.g); W.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); freeGeo(); }
  W = { g: grp(), solids: [], ents: [], foes: [], shots: [], heroes: [], drops: [], spin: [], bg: [], tasks: [], way: [], cams: [], lamps: [], stat: new Map(), kill: -9, cp: 0, got: 0, rays: new Set(), t: 0, scroll: 0, focus: null, boss: null, gun: null, arena: null, minX: -5 };
  E.scene.add(W.g); for (const d of PT.add) d.l = 0; for (const b of PT.bits) b.l = 0; return W;
}
function solid(x0, x1, y0, y1, z0, z1, o) { const s = Object.assign({ x0, x1, y0, y1, z0, z1, on: true, dx: 0, dy: 0, dz: 0 }, o); W.solids.push(s); return s; }
const disc = (cx, cz, r, y0, y1, o) => solid(cx - r, cx + r, y0, y1, cz - r, cz + r, Object.assign({ disc: true, cx, cz, r, dr: 0 }, o));
const over = (s, x, z, r) => s.on && (s.disc ? (x - s.cx) ** 2 + (z - s.cz) ** 2 < (s.r + r) ** 2 : x + r > s.x0 && x - r < s.x1 && z + r > s.z0 && z - r < s.z1);
function groundAt(x, z, y, r) { let top = -99; if (!W) return 0; for (const s of W.solids) if (!s.rail && s.y1 > top && s.y1 <= y + 0.02 && over(s, x, z, r || 0.02)) top = s.y1; return top; }
function moveSolid(s, x, y, z) { const w = s.x1 - s.x0, h = s.y1 - s.y0, d = s.z1 - s.z0; s.dx = x - (s.x0 + s.x1) / 2; s.dy = y - s.y1; s.dz = z - (s.z0 + s.z1) / 2; s.x0 = x - w / 2; s.x1 = x + w / 2; s.y1 = y; s.y0 = y - h; s.z0 = z - d / 2; s.z1 = z + d / 2; if (s.disc) { s.cx = x; s.cz = z; } s.mv = true; }
function moveBody(b, dt) {
  const s0 = b.on; if (s0 && s0.on && s0.mv) { b.x += s0.dx; b.z += s0.dz; b.y += s0.dy; if (s0.dr) { const rx = b.x - s0.cx, rz = b.z - s0.cz, c = Math.cos(s0.dr), q = Math.sin(s0.dr); b.x = s0.cx + rx * c + rz * q; b.z = s0.cz - rx * q + rz * c; b.yaw += s0.dr; } }
  const near = W.solids, block = s => s.y1 > b.y + STEP && s.y0 < b.y + b.h && !(s.pass && b.hero) && !(s.foeRail && b.hero);
  for (const ax of ['x', 'z']) { b[ax] += b['v' + ax] * dt; for (const s of near) if (over(s, b.x, b.z, b.r) && block(s)) { if (s.disc) { const dx = b.x - s.cx, dz = b.z - s.cz, l = hyp(dx, dz) || 1; b.x = s.cx + dx / l * (s.r + b.r + 0.001); b.z = s.cz + dz / l * (s.r + b.r + 0.001); } else { const a = s[ax + '0'], c = s[ax + '1']; b[ax] = b[ax] < (a + c) / 2 ? a - b.r - 0.001 : c + b.r + 0.001; } b.bump = true; } }
  const py = b.y, was = b.ground; b.y += b.vy * dt; b.ground = false; b.on = null;
  if (b.vy <= 0) { let top = -99, ts = null; for (const s of near) if (!s.rail && s.y1 <= py + STEP + 0.01 && s.y1 > top && over(s, b.x, b.z, b.r * 0.6)) { top = s.y1; ts = s; } if (b.y <= top + (was ? 0.3 : 0)) { b.y = top; b.vy = 0; b.ground = true; b.on = ts; } }
  else for (const s of near) if (!s.rail && s.y0 >= py + b.h - 0.15 && b.y + b.h > s.y0 && over(s, b.x, b.z, b.r * 0.8)) { b.vy = 0; b.y = s.y0 - b.h; }
}
const near2 = (a, b) => hyp(a.x - b.x, a.z - b.z);

/* ---- heroes ---- */
const HERO = {
  ilu: { name: ['Ilu', 'Ilu'], ranged: true, shot: 'bell', can: 'bell' }, tamsin: { name: ['Tamsin', 'Tamsin'], can: 'ring' }, doss: { name: ['Doss', 'Doss'], can: 'gear', glide: true },
  pocket: { name: ['Pocket', 'Pocket'], can: 'lock' }, calder: { name: ['Calder', 'Calder'], can: 'seal', ranged: true, shot: 'wax' }, ember: { name: ['The Ember', 'La Brasa'], can: 'ink', glide: true },
};
const maxHP = () => (SAVE.hard ? 3 : 4) + (G.extra('heart') ? 1 : 0);
function addHero(id, x, y, z) {
  const d = HERO[id], rig = MAKE[id](), h = { hero: true, id, d, rig, x, y, z, vx: 0, vy: 0, vz: 0, r: rig.small ? 0.28 : 0.32, h: rig.h, yaw: Math.PI / 2, hp: maxHP(), inv: 0, ground: false, jumps: 0, cd: 0, combo: 0, comboT: 0, dead: 0, ctl: -1, vis: y, safe: { x, y, z }, safeT: 0, st: { t: rand(0, 9), run: 0, ph: 0, hit: 0, combo: 0, aim: 0, ranged: d.ranged, hurt: 0 }, ai: { t: 0, stuck: 0 } };
  rig.g.traverse(o => { if (o.isMesh) o.castShadow = o.castShadow && true; }); if (G.extra('heads')) rig.head.scale.setScalar(1.7); rig.g.position.set(x, y, z); W.g.add(rig.g); W.heroes.push(h); return h;
}
const alive = h => !h.dead;
const ctlHeroes = () => W.heroes.filter(h => h.ctl >= 0);
function swapHero(i) {
  const cur = G.players[i], L = W.heroes, n = L.length, k = L.indexOf(cur); for (let j = 1; j < n; j++) { const h = L[(k + j) % n]; if (h.ctl < 0) { setCtl(i, h); AU.play('ui'); burst(h.x, h.y + 0.8, h.z, 10, { c: 0xffd070, glow: 1, v: 2.5, s: 0.25, l: 0.4 }); return true; } } return false;
}
function setCtl(i, h) { const old = G.players[i]; if (old) { old.ctl = -1; old.busy = null; old.st.build = false; } G.players[i] = h; h.ctl = i; h.ai.t = 0; UI.party(); }
function warp(h, x, y, z) { burst(h.x, h.y + 0.7, h.z, 6, { c: 0xfff0d0, v: 1.6, s: 0.4, l: 0.4, a: 0.5 }); h.x = x; h.y = y; h.z = z; h.vx = h.vy = h.vz = 0; h.vis = y; h.on = null; h.ground = true; burst(x, y + 0.7, z, 8, { c: 0xffd070, glow: 1, v: 2, s: 0.3, l: 0.5 }); }
function hurtHero(h, n, fx, fz) {
  if (h.dead || h.inv > 0 || h.ride || G.mode !== 'play' || W.calm || (G.god)) return false; h.hp -= n; h.inv = h.ctl >= 0 ? 1.3 : 2.2; h.st.hurt = 0.3; h.busy = null; const a = Math.atan2(h.x - fx, h.z - fz); h.kx = Math.sin(a) * 6; h.kz = Math.cos(a) * 6; AU.play('hurt'); burst(h.x, h.y + 0.9, h.z, 8, { c: 0xff6a40, glow: 1, v: 3, s: 0.3, l: 0.35 }); if (h.ctl >= 0) { E.shake = Math.max(E.shake, 0.25); W.hurts = (W.hurts || 0) + 1; } if (h.hp <= 0) fallApart(h); UI.party(); return true;
}
function fallApart(h) {
  h.dead = 1.5; h.busy = null; h.ride = null; h.rig.g.visible = false; bits(h.x, h.y + 0.6, h.z, 14, [0xd9ad78, 0xe2ab4e, 0x2f7f86, 0x6a3a20], 0.18, 3); AU.play('pop'); if (h.ctl >= 0) { const lose = Math.min(G.sparks, Math.round(G.sparks * 0.1)); G.sparks -= lose; W.deaths = (W.deaths || 0) + 1; dropSparks(h.x, h.y + 0.8, h.z, Math.min(lose, 120), 5); }
}
function revive(h) { const lead = h.ctl < 0 ? G.players.find(p => p && !p.dead) : null, s = lead ? lead.safe : h.safe; h.dead = 0; h.hp = maxHP(); h.inv = 2; h.rig.g.visible = true; warp(h, s.x, s.y + 0.1, s.z); UI.party(); }
const comp = (c, yaw) => { const s = Math.sin(yaw), k = Math.cos(yaw); return [c.mx * k + c.my * s, -c.mx * s + c.my * k]; };
function targetFor(h, range, arc, all) { let best = null, bs = 1e9; const test = (o, bias) => { const d = near2(h, o); if (d > range || Math.abs((o.cy || o.y) - h.y) > 7) return; const a = Math.abs(angDiff(h.yaw, Math.atan2(o.x - h.x, o.z - h.z))); if (a > arc && d > 1.1) return; const s = d + a * 2.5 + bias; if (s < bs) { bs = s; best = o; } }; for (const f of W.foes) if (!f.dead && !f.hide) test(f, 0); if (W.boss && W.boss.open) test(W.boss, -1); for (const e of W.ents) if (!e.done && e.shootable && (e.any || e.need === h.id)) test(e, 1); if (all) for (const e of W.ents) if (e.hp > 0 && e.smash) test(e, 3); return best; }
function heroTick(h, c, dt) {
  const st = h.st; st.t += dt; h.inv -= dt; h.cd -= dt; h.comboT -= dt; st.hit = Math.max(0, st.hit - dt / 0.3); st.aim -= dt; st.hurt -= dt; st.cheer = W.cheer > 0;
  if (h.dead) { h.dead -= dt; if (h.dead <= 0) revive(h); return; }
  if (h.ride) { h.ride.tick(h, dt, c); drawHero(h, dt); return; }
  if (h.busy) { st.build = true; h.vx = h.vz = 0; } else st.build = false;
  let [wx, wz] = comp(c, h.ctl >= 0 ? E.yaw : 0); const sp = h.rig.small ? 5.7 : 5.5, mag = hyp(wx, wz);
  if (h.busy || (st.hit > 0.25 && h.ground && !h.d.ranged)) { wx *= 0.25; wz *= 0.25; }
  const k = h.ground ? 16 : 8; h.vx = damp(h.vx, wx * sp, k, dt); h.vz = damp(h.vz, wz * sp, k, dt); if (h.kx || h.kz) { h.x += h.kx * dt; h.z += h.kz * dt; h.kx = damp(h.kx, 0, 9, dt); h.kz = damp(h.kz, 0, 9, dt); if (hyp(h.kx, h.kz) < 0.3) h.kx = h.kz = 0; }
  if (mag > 0.15 && !h.busy) h.yaw = turnTo(h.yaw, Math.atan2(wx, wz), 14 * dt);
  if (h.ground) { h.jumps = 0; h.coy = 0.12; } else h.coy -= dt; if (c.jump) h.jb = 0.12; else h.jb = (h.jb || 0) - dt;
  if (h.jb > 0 && !h.busy) { if (h.coy > 0) { h.vy = 9; h.jumps = 1; h.coy = 0; h.jb = 0; h.ground = false; AU.play('jump'); burst(h.x, h.y + 0.1, h.z, 5, { c: 0xd8c4a8, v: 1.4, s: 0.35, l: 0.35, a: 0.5 }); } else if (h.jumps < 2) { h.vy = 8.2; h.jumps = 2; h.jb = 0; AU.play('jump2'); burst(h.x, h.y + 0.1, h.z, 8, { c: 0xffd070, glow: 1, v: 2, s: 0.22, l: 0.35 }); } }
  st.glide = h.d.glide && !h.ground && c.jumpH && h.vy < 0 && h.jumps >= 1; h.vy -= GRAV * dt * (h.vy > 0 && !c.jumpH ? 1.5 : 1); if (st.glide) h.vy = Math.max(h.vy, -1.7); h.vy = Math.max(h.vy, -20);
  const wasAir = !h.ground, fv = h.vy; h.bump = false; moveBody(h, dt); if (wasAir && h.ground && fv < -6) { burst(h.x, h.y + 0.05, h.z, 5, { c: 0xd8c4a8, v: 1.6, s: 0.4, l: 0.35, a: 0.5 }); }
  /* attack */
  if (!h.busy && (c.hit || (h.d.ranged && c.hitH)) && h.cd <= 0) attack(h);
  if (h.swing > 0) { h.swing -= dt; if (h.swing <= 0) strike(h); } if (h.slam && h.ground) { h.slam = false; E.shake = Math.max(E.shake, 0.12); AU.play('thud'); burst(h.x, h.y + 0.1, h.z, 12, { c: 0xffe0b0, v: 4, s: 0.4, l: 0.35, a: 0.6 }); areaHit(h, h.x, h.z, 1.9, 2); }
  /* use */
  useTick(h, c, dt);
  if (h.ground && h.on && !h.on.mv && !h.on.tmp) { h.safeT += dt; if (h.safeT > 0.25 && groundAt(h.x - 0.5, h.z, h.y + 0.1) > h.y - 0.5 && groundAt(h.x + 0.5, h.z, h.y + 0.1) > h.y - 0.5) { h.safe.x = h.x; h.safe.y = h.y; h.safe.z = h.z; } } else h.safeT = 0;
  if (h.y < (W.killAt ? W.killAt(h.x) : W.kill)) { if (h.ctl >= 0 && !G.god) { h.hp--; W.hurts = (W.hurts || 0) + 1; AU.play('hurt'); } h.slam = false; if (h.hp <= 0) fallApart(h); else { h.inv = 1.5; const lead = h.ctl < 0 ? G.players.find(p => p && p.ground) : null, s = lead ? lead : h.safe; warp(h, s.x, s.y + 0.1, s.z); } UI.party(); }
  const sm = hyp(h.vx, h.vz) / sp; st.run = damp(st.run, h.ground ? Math.min(1, sm) : 0, 14, dt); st.ph += dt * (4 + sm * 9) * (h.rig.small ? 1.35 : 1) * (sm > 0.1 ? 1 : 0); st.air = !h.ground; st.vy = h.vy; drawHero(h, dt);
}
function drawHero(h, dt) { h.vis = h.ground ? damp(h.vis, h.y, 22, dt) : h.y; if (Math.abs(h.vis - h.y) > 0.6) h.vis = h.y; const g = h.rig.g; g.position.set(h.x, h.vis, h.z); g.rotation.y = h.yaw; g.visible = !h.hidden && !(h.inv > 0 && h.ctl >= 0 && Math.floor(h.inv * 14) % 2 === 0); if (!G.headless) { pose(h.rig, h.st, dt); if (h.rig.glow && rng() < 0.3) puff(h.x + rand(-0.2, 0.2), h.vis + 0.6, h.z + rand(-0.2, 0.2), { c: 0xff8a30, glow: 1, vy: 1.2, s: 0.2, l: 0.6 }); } }
function attack(h) {
  const st = h.st;
  if (h.d.ranged) { const t = targetFor(h, 12, 1.1, true); if (t) h.yaw = Math.atan2(t.x - h.x, t.z - h.z); st.aim = 0.5; h.cd = 0.27; const sx = h.x + Math.sin(h.yaw) * 0.5, sz = h.z + Math.cos(h.yaw) * 0.5, sy = h.y + 0.95; let vy = 0; if (t) { const d = Math.max(0.5, hyp(t.x - sx, t.z - sz)); vy = clamp(((t.cy || t.y + (t.h || 1) * 0.5) - sy) / d * 20, -16, 24); } shoot({ x: sx, y: sy, z: sz, vx: Math.sin(h.yaw) * 20, vy, vz: Math.cos(h.yaw) * 20, team: 0, dmg: 1, life: 0.75, kind: h.d.shot, own: h }); AU.play(h.id === 'ilu' ? 'bell' : 'stampy'); burst(sx, sy, sz, 4, { c: 0xffc060, glow: 1, v: 1.5, s: 0.3, l: 0.2 }); return; }
  const t = targetFor(h, 2.6, 1.9, true); if (t) h.yaw = Math.atan2(t.x - h.x, t.z - h.z); st.combo = h.comboT > 0 ? (st.combo + 1) % 3 : 0; h.comboT = 0.65; st.hit = 1; st.slam = !h.ground; h.cd = st.combo === 2 ? 0.42 : 0.27; if (!h.ground) { h.slam = true; h.vy = Math.min(h.vy, -9); h.cd = 0.45; } else { h.swing = 0.11; if (t && near2(h, t) > 1.2) { h.kx = Math.sin(h.yaw) * 5; h.kz = Math.cos(h.yaw) * 5; } } AU.play('swish');
}
function strike(h) { const x = h.x + Math.sin(h.yaw) * 0.75, z = h.z + Math.cos(h.yaw) * 0.75; if (areaHit(h, x, z, 1.25, h.st.combo === 2 ? 2 : 1)) { AU.play('hit'); burst(x, h.y + 0.9, z, 7, { c: 0xffe8b0, glow: 1, v: 3.5, s: 0.22, l: 0.25 }); } }
function areaHit(h, x, z, r, n) { let any = false; for (const f of W.foes) if (!f.dead && hyp(f.x - x, f.z - z) < r + f.r && Math.abs(f.y - h.y) < 1.8) { hitFoe(f, n, h.x, h.z); any = true; } for (const e of [...W.ents]) if (e.smash && e.hp > 0 && hyp(e.x - x, e.z - z) < r + (e.r || 0.4) && Math.abs(e.y - h.y) < 1.7) { hitEnt(e, n, h); any = true; } const b = W.boss; if (b && b.open && hyp(b.x - x, b.z - z) < r + b.r) { b.hit(n, h); any = true; } return any; }

/* ---- things to smash, build and use ---- */
function ent(o) { const e = Object.assign({ hp: 0, r: 0.5, done: false }, o); W.ents.push(e); if (e.mesh) { e.mesh.position.set(e.x, e.y, e.z); if (e.yaw) e.mesh.rotation.y = e.yaw; W.g.add(e.mesh); } return e; }
function hitEnt(e, n, h) { e.hp -= n; e.jolt = 1; if (e.hp > 0) { AU.play('knock'); bits(e.x, e.y + 0.5, e.z, 2, e.cols, 0.1, 2); return; } e.done = true; if (e.solid) e.solid.on = false; if (e.mesh) { W.g.remove(e.mesh); } bits(e.x, e.y + (e.h || 0.8) * 0.5, e.z, e.nb || 10, e.cols, e.bs || 0.2, 3.6); burst(e.x, e.y + 0.5, e.z, 6, { c: 0xcdb090, v: 2, s: 0.7, l: 0.5, a: 0.45 }); AU.play(e.snd || 'smash'); dropSparks(e.x, e.y + 0.5, e.z, e.val || 10, 3.5); if (rng() < 0.1) drop(e.x, e.y + 0.6, e.z, 'heart'); if (e.onSmash) e.onSmash(h); W.ents.splice(W.ents.indexOf(e), 1); }
function usable(h) { let best = null, bd = 9; for (const e of W.ents) { if (e.done || !e.verb || (e.ready && !e.ready())) continue; const d = near2(h, e); if (d < (e.ur || 1.6) && Math.abs((e.uy === undefined ? e.y : e.uy) - h.y) < 2.2 && d < bd) { bd = d; best = e; } } return best; }
const canUse = (h, e) => !e.need || e.need === h.id;
function useTick(h, c, dt) {
  const e = h.ctl >= 0 ? (h.near = usable(h)) : h.ai.use; if (!e || e.done || !h.ground) { h.busy = null; return; }
  if (!canUse(h, e)) { if (c.useP) { const k = W.heroes.find(q => q.id === e.need && !q.dead && q.ctl < 0); AU.play('no'); if (k) UI.tip([`${tr(HERO[e.need].name)} can do this. Press Q to switch.`, `Esto lo hace ${tr(HERO[e.need].name)}. Cambiá con Q.`], e.need); else UI.tip([`You need ${tr(HERO[e.need].name)} here. Come back in free play.`, `Acá hace falta ${tr(HERO[e.need].name)}. Volvé en juego libre.`], e.need); } h.busy = null; return; }
  if (e.max) { if (c.use) { h.busy = e; h.yaw = turnTo(h.yaw, Math.atan2(e.x - h.x, e.z - h.z), 12 * dt); e.prog = (e.prog || 0) + dt * (h.ctl >= 0 ? 1 : 0.5); e.act = 0.15; if (e.prog >= e.max && !e.done) { e.done = true; h.busy = null; finish(e, h); } } else h.busy = null; }
  else if (c.useP && h.ctl >= 0) { h.yaw = Math.atan2(e.x - h.x, e.z - h.z); e.press(h); }
}
function finish(e, h) { AU.play('light'); burst(e.x, (e.cy || e.y) + 0.8, e.z, 22, { c: 0xffcf70, glow: 1, v: 4, s: 0.3, l: 0.7, up: 1 }); if (e.onDone) e.onDone(h); W.cheerH = h; }
/* loose pieces that jump about until somebody builds them */
function pile(x, y, z, o) {
  const g = grp(), ps = [], n = o.n || 12, ms = [brass(), mat('planks'), mat('wood', 0xa9703e), steel()]; for (let i = 0; i < n; i++) { const a = rand(0, TAU), q = rand(0.1, 0.75), m = pick(ms), r = rng(), geo = r < 0.5 ? rbox(rand(0.12, 0.3), 0.1, rand(0.15, 0.5), 0.02, 0.6) : r < 0.75 ? cyl(0.1, 0.1, 0.09, 14) : tor(0.11, 0.035, TAU, 16), p = M(geo, m, Math.cos(a) * q, 0.08, Math.sin(a) * q, r < 0.5 ? 0 : rand(0, 1.5), a, 0); p.userData.own = true; p.o = { x: p.position.x, z: p.position.z, f: rand(3, 6), p: rand(0, 6) }; ps.push(p); g.add(p); }
  const made = o.make(); made.position.set(o.at ? o.at[0] : x, o.at ? o.at[1] : y, o.at ? o.at[2] : z); made.visible = false; W.g.add(made); const on = !o.hidden; g.visible = on;
  const e = ent({ x, y, z, mesh: g, max: o.max || 1.5, verb: ['Build', 'Armar'], need: o.need, main: o.main, made, hid: !on, ready: () => !e.hid, r: 0.7, ur: o.ur || 1.9, tick(dt) { const t = W.t; if (e.hid) return; if (e.built === undefined) { ps.forEach(p => { const f = clamp(((e.prog || 0) / e.max) * 1.3, 0, 1); p.position.y = 0.08 + Math.max(0, Math.sin(t * p.o.f + p.o.p)) * 0.22 + f * 1.2 * (e.act > 0 ? 1 : 0.2); p.rotation.y += dt * (e.act > 0 ? 9 : 0.5); if (e.act > 0) { p.position.x = lerp(p.o.x, 0, f * 0.7); p.position.z = lerp(p.o.z, 0, f * 0.7); } }); if (rng() < 0.08) puff(x + rand(-0.6, 0.6), y + 0.3, z + rand(-0.6, 0.6), { c: 0xffcf70, glow: 1, vy: 1, s: 0.22, l: 0.7 }); } else { e.built += dt; const q = clamp(e.built / 0.5, 0, 1); made.scale.setScalar(Math.max(0.01, back(q))); if (q >= 1) e.tick = null; } },
    onDone(h) { g.visible = false; made.visible = true; made.scale.setScalar(0.01); e.built = 0; AU.play('build'); if (o.solids) e.sol = o.solids(); if (o.done) o.done(h, e); }, show() { if (e.hid) { e.hid = false; g.visible = true; burst(x, y + 0.4, z, 16, { c: 0xffcf70, glow: 1, v: 3, s: 0.3, l: 0.6 }); } } }); return e;
}
/* ---- shots ---- */
const SHOT = { bell: [0.11, () => lit(0xffc060, 3)], wax: [0.12, () => lit(0xff4038, 1.6)], ink: [0.17, () => ink()], coin: [0.2, () => brass()], ball: [0.3, () => iron()], paper: [0.2, () => mat('paper')], star: [0.34, () => lit(0xffb040, 3)] };
function shoot(o) { const d = SHOT[o.kind], m = (W.pool = W.pool || []).pop() || M(ball(1, 14), d[1]()); m.material = d[1](); m.scale.setScalar(d[0] * (o.big || 1)); m.visible = true; m.position.set(o.x, o.y, o.z); W.g.add(m); o.m = m; o.r = o.r || d[0] + 0.12; W.shots.push(o); return o; }
function shotTick(s, dt) {
  s.life -= dt; if (s.grav) s.vy -= s.grav * dt; const n = Math.max(1, Math.ceil(hyp(s.vx, s.vz) * dt / 0.35)); for (let i = 0; i < n; i++) { s.x += s.vx * dt / n; s.y += s.vy * dt / n; s.z += s.vz * dt / n; if (shotHit(s)) { s.life = 0; break; } } s.m.position.set(s.x, s.y, s.z); if (s.team === 0 || s.kind === 'star') puff(s.x, s.y, s.z, { c: s.kind === 'wax' ? 0xff5040 : 0xffb050, glow: 1, s: (s.big || 1) * 0.3, l: 0.25 });
}
function shotHit(s) {
  if (s.team === 0) { for (const f of W.foes) if (!f.dead && !f.hide && hyp(f.x - s.x, f.z - s.z) < f.r + s.r && s.y > f.y - 0.2 && s.y < f.y + f.h + 0.3) { hitFoe(f, s.dmg, s.x - s.vx, s.z - s.vz); AU.play('hit'); burst(s.x, s.y, s.z, 5, { c: 0xffe0a0, glow: 1, v: 3, s: 0.2, l: 0.25 }); return true; } const b = W.boss; if (b && !b.dead && hyp(b.x - s.x, b.z - s.z) < b.r + s.r && s.y < b.y + b.h) { if (b.open) b.hit(s.dmg, s.own); else AU.play('ping'); return true; } for (const e of W.ents) { if (e.done) continue; if (e.shootable && (e.any || !s.own || e.need === s.own.id) && hyp(e.x - s.x, e.z - s.z) < (e.sr || 0.6) && Math.abs((e.cy || e.y) - s.y) < (e.sr || 0.8)) { e.shot(s.own); return true; } if (e.smash && e.hp > 0 && hyp(e.x - s.x, e.z - s.z) < (e.r || 0.4) + s.r && s.y > e.y - 0.1 && s.y < e.y + (e.h || 1) + 0.25) { hitEnt(e, s.dmg, s.own); return true; } } }
  else for (const h of W.heroes) if (!h.dead && hyp(h.x - s.x, h.z - s.z) < h.r + s.r && s.y > h.y - 0.1 && s.y < h.y + h.h + 0.1) { if (hurtHero(h, 1, s.x - s.vx, s.z - s.vz) || h.inv <= 0) { burst(s.x, s.y, s.z, 6, { c: s.kind === 'ink' ? 0x101522 : 0xe2ab4e, v: 2, s: 0.35, l: 0.35 }); return true; } }
  for (const q of W.solids) if (!q.rail && !q.pass && q.on && s.y < q.y1 && s.y > q.y0 && over(q, s.x, s.z, 0.02)) { if (s.team === 1) burst(s.x, s.y + 0.1, s.z, 4, { c: s.kind === 'ink' ? 0x101522 : 0xe2ab4e, v: 2, s: 0.35, l: 0.35 }); if (s.onLand) s.onLand(s); return true; } return s.y < W.kill;
}
/* ---- sparks and hearts ---- */
const DR = { n: 320 };
function initDrops() { DR.im = new T3.InstancedMesh(star6(0.15, 0.06), new T3.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.22, emissive: 0x6a3000, emissiveIntensity: 0.55 }), DR.n); DR.im.frustumCulled = false; DR.im.castShadow = true; for (let i = 0; i < DR.n; i++) DR.im.setColorAt(i, COL.set(0xffc050)); E.fx.add(DR.im); DR.hm = new T3.InstancedMesh(ball(0.15, 14), lit(0xff3a4a, 1.2), 12); DR.hm.frustumCulled = false; E.fx.add(DR.hm); }
const VALC = { 1: 0xd98a4a, 10: 0xffc850, 50: 0x9fe8ff };
function drop(x, y, z, kind, o) { if (W.drops.length > 300) return; W.drops.push(Object.assign({ x, y, z, vx: 0, vy: 0, vz: 0, t: rand(0, 6), kind, val: typeof kind === 'number' ? kind : 0, life: 1e9 }, o)); }
function dropSparks(x, y, z, v, sp) { v = Math.round(v); const out = []; while (v >= 50 && out.length < 24) { out.push(50); v -= 50; } while (v >= 10 && out.length < 26) { out.push(10); v -= 10; } while (v >= 1 && out.length < 32) { out.push(1); v -= 1; } for (const k of out) { const a = rand(0, TAU), q = rand(0.3, 1) * sp; drop(x, y, z, k, { vx: Math.cos(a) * q, vz: Math.sin(a) * q, vy: rand(3.5, 6.5), fly: true, life: 14, wait: 0.35 }); } }
function dropTick(dt) {
  const mag = G.extra('magnet') ? 5 : 1.7; for (let i = W.drops.length - 1; i >= 0; i--) { const d = W.drops[i]; d.t += dt; d.life -= dt; if (d.wait > 0) d.wait -= dt; if (d.fly) { d.vy -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const g = groundAt(d.x, d.z, d.y - d.vy * dt + 0.3); if (d.vy < 0 && d.y < g + 0.3) { d.y = g + 0.3; d.vy *= -0.45; d.vx *= 0.6; d.vz *= 0.6; if (Math.abs(d.vy) < 1.2) { d.fly = false; } } }
    let got = d.life <= 0 || d.y < W.kill - 4; if (!got && !(d.wait > 0)) for (const h of W.heroes) { if (h.dead || (h.ctl < 0 && d.kind === 'heart')) continue; const dx = h.x - d.x, dy = h.y + 0.6 - d.y, dz = h.z - d.z, q = Math.hypot(dx, dy, dz), R = h.ctl >= 0 ? mag : 1; if (q < 0.65) { if (d.kind === 'heart') { if (h.hp >= maxHP()) { G.sparks += 10; } else h.hp++; AU.play('heal'); UI.party(); } else { G.sparks += d.val * (G.extra('double') ? 2 : 1); W.got += d.val; AU.play('spark'); } puff(d.x, d.y, d.z, { c: 0xffd070, glow: 1, s: 0.6, l: 0.2 }); got = true; break; } if (q < R) { const k = (10 + (R - q) * 3) * dt / q; d.x += dx * k; d.y += dy * k; d.z += dz * k; } } if (got) W.drops.splice(i, 1); }
  if (G.headless) return; let n = 0, m = 0; for (const d of W.drops) { if (Math.abs(d.x - E.fx0) > 30) continue; const s = (d.life < 3 && Math.floor(d.life * 8) % 2 ? 0.01 : 1) * (d.val === 50 ? 1.35 : d.val === 1 ? 0.75 : 1); MX.compose(V1.set(d.x, d.y + Math.sin(d.t * 3) * 0.05, d.z), QT.setFromEuler(EU.set(0, d.t * 2.6, 0)), V2.setScalar(s)); if (d.kind === 'heart') { if (m < 12) DR.hm.setMatrixAt(m++, MX); } else if (n < DR.n) { DR.im.setMatrixAt(n, MX); DR.im.setColorAt(n++, COL.set(VALC[d.val])); } } DR.im.count = n; DR.hm.count = m; DR.im.instanceMatrix.needsUpdate = DR.hm.instanceMatrix.needsUpdate = true; if (DR.im.instanceColor) DR.im.instanceColor.needsUpdate = true;
}
/* ---- partners think for themselves ---- */
const BLANK = () => ({ mx: 0, my: 0, jump: false, jumpH: false, hit: false, hitH: false, use: false, useP: false, swap: false });
function steer(h, c, tx, tz, stop, run) { const dx = tx - h.x, dz = tz - h.z, d = hyp(dx, dz); if (d > stop) { c.mx = dx / d * (run || 1); c.my = dz / d * (run || 1); } return d; }
function partner(h, dt) {
  const c = BLANK(), a = h.ai, lead = G.players[(W.heroes.indexOf(h) % 2 && G.players[1]) ? 1 : 0]; if (!lead || h.dead) return c; a.use = null; a.t -= dt; const i = W.heroes.indexOf(h), ld = near2(h, lead);
  if (!lead.dead && (ld > 10 || Math.abs(h.y - lead.y) > 3.2) && lead.ground && !lead.ride) { a.far = (a.far || 0) + dt; if (a.far > 0.6) { a.far = 0; const q = i * 1.4, x = lead.x - Math.sin(lead.yaw + q * 0.3) * 1.1, z = lead.z - Math.cos(lead.yaw + q * 0.3) * 1.1, g = groundAt(x, z, lead.y + 0.3, 0.2); if (g > lead.y - 0.4) warp(h, x, g + 0.05, z); else warp(h, lead.x, lead.y + 0.05, lead.z); } } else a.far = 0;
  /* help with what the leader is building */
  if (lead.busy && !lead.busy.need && ld < 6) { const e = lead.busy; if (steer(h, c, e.x + Math.sin(i * 2.1) * 1.1, e.z + Math.cos(i * 2.1) * 1.1, 0.35) < 1.3) { a.use = e; c.use = true; } return c; }
  const pl = W.plate; if (pl && !pl.done && pl.lead !== undefined && i === pl.helper) { const p = pl.p[1 - pl.lead]; steer(h, c, p.x, p.z, 0.15); hop(h, c, dt); return c; }
  let f = null, fd = 7; for (const q of W.foes) if (!q.dead && !q.hide && Math.abs(q.y - h.y) < 1.5) { const d = near2(h, q); if (d < fd && near2(q, lead) < 9) { fd = d; f = q; } }
  if (f) { const want = h.d.ranged ? 5.5 : 1.25; const w = i * 1.3; if (fd > want) steer(h, c, f.x + Math.sin(w) * 0.8, f.z + Math.cos(w) * 0.8, 0.2, 0.8); if (fd < want + 0.6 && a.t <= 0) { a.t = h.d.ranged ? 1.2 : 0.75; c.hit = true; h.yaw = Math.atan2(f.x - h.x, f.z - h.z); } hop(h, c, dt); return c; }
  const ang = lead.yaw + Math.PI + (i % 2 ? 0.7 : -0.7) * (1 + i * 0.25), R = 1.3 + i * 0.35; if (ld > R + 0.9 || a.go) { a.go = ld > R + 0.2; steer(h, c, lead.x + Math.sin(ang) * R * 0.6, lead.z + Math.cos(ang) * R * 0.6, 0.25, ld > 4 ? 1 : 0.75); } hop(h, c, dt); return c;
}
/* jump when something is in the way or the floor ends */
function hop(h, c, dt) { const m = hyp(c.mx, c.my); if (m < 0.2) return; const ux = c.mx / m, uz = c.my / m; if (h.ground) { const ahead = groundAt(h.x + ux * 0.7, h.z + uz * 0.7, h.y + STEP, 0.05); if (ahead < h.y - 1.3) { let ok = false; for (let q = 1.6; q < 4.6; q += 0.5) if (groundAt(h.x + ux * q, h.z + uz * q, h.y + 1.6) > h.y - 2.5) ok = true; if (ok) { c.jump = c.jumpH = true; } else { c.mx = c.my = 0; } } else if (h.bump && (h.ai.stuck += dt) > 0.12) { c.jump = c.jumpH = true; h.ai.stuck = 0; } } else { c.jumpH = true; if (h.vy < 0.5 && h.jumps < 2 && groundAt(h.x, h.z, h.y) < h.y - 1) c.jump = true; } }
