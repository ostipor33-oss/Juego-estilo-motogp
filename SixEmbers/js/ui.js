'use strict';
/* Menus, scenes and the HUD. Words come from story.js, so nothing here is written by other people. */
const menu = $('menu');
const open = html => { menu.innerHTML = html; menu.scrollTop = 0; const b = menu.querySelector('button:not(:disabled)'); if (b && !IN.touch) b.focus({ preventScroll: true }); };
const shut = () => { menu.innerHTML = ''; if (document.activeElement) document.activeElement.blur(); };
const btn = (act, text, cls, dis) => `<button type="button" data-act="${act}" class="${cls || ''}" ${dis ? 'disabled' : ''}>${text}</button>`;
const nextChapter = () => { for (let i = 1; i <= 6; i++) if (!SAVE.done.includes(i)) return i; return 0; };
let backTo = 'home', eraseArmed = false, view = 'home';

function applyLang() { document.documentElement.lang = SAVE.lang; $('bPause').setAttribute('aria-label', tr(UI.pause)); $('bFlare').querySelector('span').textContent = tr(UI.flare); $('bSkip').textContent = tr(UI.skip); $('bNext').textContent = tr(UI.next); }

function showHome() {
  GAME.mode = 'menu'; GAME.scene = 'title'; view = 'home'; AU.setSong('title'); $('hud').hidden = true;
  const n = nextChapter(), fresh = !SAVE.done.length;
  open(`<div class="home"><div class="name"><h1>Six Embers</h1><p>${tr(UI.tagline)}</p></div>${SAVE.atFinale ? btn('finale', tr(UI.toFinale), 'big') : n ? btn('go:' + n, fresh ? tr(UI.play) : `${tr(UI.cont)} ${n}`, 'big') : btn('go:1', tr(UI.again), 'big')}<div class="pair">${btn('chapters', tr(UI.chapters), 'quiet')}${btn('workshop', tr(UI.workshop), 'quiet')}${btn('logbook', tr(UI.logbook), 'quiet')}${btn('settings', tr(UI.settings), 'quiet')}</div><div class="pair">${btn('lang', SAVE.lang === 'es' ? 'English' : 'Español', 'quiet')}</div></div>`);
}
function showChapters() {
  view = 'chapters';
  open(`<div class="sheet"><header><h2>${tr(UI.chapters)}</h2>${btn('back', tr(UI.back), 'quiet')}</header><div class="chap">${CHAPTERS.map((c, i) => { const n = i + 1, ok = n <= SAVE.open && LEVELS[n]; return `<button type="button" data-act="go:${n}" ${ok ? '' : 'disabled'}><canvas data-bg="${n}" width="520" height="216"></canvas><span><b>${n}. ${tr(c.name)}</b><small>${!LEVELS[n] ? tr(UI.soon) : ok ? tr(c.blurb) : tr(UI.locked)}</small></span></button>`; }).join('')}</div></div>`);
  /* a window into each chapter's own sky */
  menu.querySelectorAll('canvas[data-bg]').forEach(cn => { const c = cn.getContext('2d'), k = cn.width / 760, W = V.W, H = V.H; V.W = 760; V.H = 600; c.scale(k, k); c.translate(0, -200); BG[cn.dataset.bg](c, 240, 2); V.W = W; V.H = H; });
}
function showWorkshop() {
  view = 'workshop';
  open(`<div class="sheet"><header><h2>${tr(UI.workshop)}</h2><span class="purse">${SAVE.sparks} ${tr(UI.sparks).toLowerCase()}</span>${btn('back', tr(UI.back), 'quiet')}</header><div class="list">${UPGRADES.map(u => { const l = SAVE.up[u.id], cost = u.cost[l]; return `<div class="row"><div><b>${tr(u.name)}<span class="pips">${[0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></b><small>${tr(u.does)}</small></div>${l >= 3 ? btn('x', tr(UI.full), '', true) : SAVE.sparks >= cost ? btn('buy:' + u.id, `${tr(UI.buy)}: ${cost}`) : btn('x', `${tr(UI.need)} ${cost - SAVE.sparks}`, '', true)}</div>`; }).join('')}</div><h3 style="font-size:28px;margin:22px 0 12px">${tr(['Cannons', 'Cañones'])}</h3><div class="two">${CANNONS.map((c, i) => i < SAVE.open ? `<div class="row"><canvas data-can="${i}" width="184" height="112"></canvas><div><b>${tr(c.name)}</b><small>${tr(c.does)}</small></div></div>` : '').join('')}</div></div>`);
  paintCans();
}
function paintCans() { document.querySelectorAll('canvas[data-can]').forEach(cn => { const c = cn.getContext('2d'), a = ART['can' + cn.dataset.can], k = Math.min(cn.width / a[0], cn.height / a[1]); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cn.width, cn.height); c.translate(cn.width / 2, cn.height / 2); c.scale(k, k); c.translate(-6, 0); a[2](c); }); }
function showLogbook() {
  view = 'logbook'; const top = SAVE.done.length ? Math.max(...SAVE.done) : 0;
  open(`<div class="sheet"><header><h2>${tr(UI.logbook)}</h2>${btn('back', tr(UI.back), 'quiet')}</header><div class="two">${LOGBOOK.filter(l => l.at <= top).map(l => `<div class="row"><div><b>${tr(l.name)}</b>${tr(l.text)}</div></div>`).join('')}</div></div>`);
}
function showSettings() {
  view = 'settings'; const tri = (k, now) => `<div class="seg">${btn(`set:${k}:1`, tr(UI.on))}${btn(`set:${k}:0`, tr(UI.off))}</div>`.replace(`data-act="set:${k}:${now ? 1 : 0}"`, `data-act="set:${k}:${now ? 1 : 0}" aria-pressed="true"`);
  const aim = SAVE.autoaim === null ? IN.touch || document.body.classList.contains('touch') : SAVE.autoaim, fire = SAVE.autofire === null ? IN.touch || document.body.classList.contains('touch') : SAVE.autofire;
  open(`<div class="sheet"><header><h2>${tr(UI.settings)}</h2>${btn('back', tr(UI.back), 'quiet')}</header><div class="two">
  <div class="row"><div><b>${tr(UI.diff)}</b><div class="seg">${['story', 'normal', 'hard'].map(d => `<button type="button" data-act="diff:${d}" aria-pressed="${SAVE.diff === d}">${tr(UI[d])}</button>`).join('')}</div></div></div>
  <div class="row"><div><b>${tr(UI.language)}</b><div class="seg"><button type="button" data-act="lang:en" aria-pressed="${SAVE.lang === 'en'}">English</button><button type="button" data-act="lang:es" aria-pressed="${SAVE.lang === 'es'}">Español</button></div></div></div>
  <div class="row"><div><label for="vMusic"><b>${tr(UI.music)}</b></label><input id="vMusic" type="range" min="0" max="10" value="${SAVE.music}"></div></div>
  <div class="row"><div><label for="vSound"><b>${tr(UI.sound)}</b></label><input id="vSound" type="range" min="0" max="10" value="${SAVE.sound}"></div></div>
  <div class="row"><div><b>${tr(UI.autoaim)}</b>${tri('autoaim', aim)}</div></div><div class="row"><div><b>${tr(UI.autofire)}</b>${tri('autofire', fire)}</div></div>
  <div class="row"><div><b>${tr(UI.shake)}</b>${tri('shake', SAVE.shake)}</div></div>${backTo === 'home' ? `<div class="row"><div>${btn('erase', tr(eraseArmed ? UI.eraseSure : UI.erase), 'quiet')}</div></div>` : ''}</div><p class="help">${tr(UI.controlsKeys)}</p><p class="help">${tr(UI.controlsTouch)}</p></div>`);
}
function showPause() { view = 'pause'; open(`<div class="sheet narrow"><h2>${tr(UI.paused)}</h2><p class="help">${tr(IN.touch ? UI.controlsTouch : UI.controlsKeys)}</p><div class="stack">${btn('resume', tr(UI.resume))}${btn('retry', tr(UI.restart), 'quiet')}${btn('settings', tr(UI.settings), 'quiet')}${btn('home', tr(UI.quit), 'quiet')}</div></div>`); }
function pauseGame() { if (GAME.mode !== 'play' || GAME.ending) return; GAME.mode = 'pause'; backTo = 'pause'; IN.sticks = {}; IN.keys.clear(); IN.mdown = false; showPause(); }
function resumeGame() { shut(); GAME.mode = 'play'; backTo = 'home'; }
function showDead(why) { view = 'dead'; open(`<div class="sheet narrow"><h2>${tr(UI[why])}</h2><p class="help">${tr(UI.deadHint)}</p><div class="stack">${btn('retry', tr(UI.restart))}${btn('workshopD', tr(UI.workshop), 'quiet')}${btn('home', tr(UI.quit), 'quiet')}</div></div>`); }
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function finishChapter() {
  GAME.mode = 'menu'; const n = GAME.ch; if (n < 6 && !SAVE.done.includes(n)) SAVE.done.push(n); if (n === 6) SAVE.atFinale = true; SAVE.open = Math.max(SAVE.open, Math.min(6, n + 1)); const b = SAVE.best[n]; if (!b || stats.hits < b.hits || (stats.hits === b.hits && stats.t < b.t)) SAVE.best[n] = { hits: stats.hits, t: Math.round(stats.t) }; store(); $('hud').hidden = true; GAME.scene = 'cut';
  playScene(CHAPTERS[n - 1].outro, () => n === 6 && typeof startFinale === 'function' ? startFinale() : showResults(n));
}
function showResults(n) {
  view = 'results'; const s = stats, c = CANNONS[n]; const more = n < 6 && LEVELS[n + 1];
  open(`<div class="sheet narrow"><h2>${tr(CHAPTERS[n - 1].name)}</h2><p class="help">${tr(UI.done)}</p><div class="tally"><div>${tr(UI.time)}<b>${mmss(s.t)}</b></div><div>${tr(UI.downed)}<b>${s.downed}</b></div><div>${tr(UI.hits)}<b>${s.hits}</b></div><div>${tr(UI.sparks)}<b>${s.sparks}</b></div></div>${n < 6 && c ? `<div class="row"><canvas data-can="${n}" width="184" height="112"></canvas><div><b>${tr(UI.newCannon)}: ${tr(c.name)}</b><small>${tr(c.does)}</small></div></div>` : ''}<div class="stack">${n < 6 ? (more ? btn('go:' + (n + 1), `${tr(UI.toNext)} ${n + 1}`) : `<p>${tr(UI.soon)}</p>`) : ''}${btn('workshopR:' + n, tr(UI.workshop), 'quiet')}${btn('home', tr(UI.quit), 'quiet')}</div></div>`); paintCans();
}
function goChapter(n) { if (!LEVELS[n] || n > SAVE.open) return; backTo = 'home'; shut(); GAME.scene = 'cut'; AU.setSong('c' + n); me = null; GAME.ch = n; playScene(CHAPTERS[n - 1].intro, () => launch(n, 0)); }
function launch(n, seg) { shut(); startChapter(n, seg); GAME.scene = 'world'; $('hud').hidden = false; $('plates').hidden = !!LEVELS[n].turret; toast(tr(CHAPTERS[n - 1].goal), 5); }

menu.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; AU.wake(); AU.play('ui'); const [a, x, y] = b.dataset.act.split(':'); if (a !== 'erase') eraseArmed = false;
  const acts = {
    go: () => goChapter(+x), chapters: showChapters, logbook: showLogbook, settings: () => { if (view !== 'pause') backTo = 'home'; showSettings(); }, home: () => { backTo = 'home'; me = null; resetWorld(); showHome(); }, workshop: () => { backTo = 'home'; showWorkshop(); }, workshopD: () => { backTo = 'dead'; showWorkshop(); }, workshopR: () => { backTo = 'results:' + x; showWorkshop(); },
    back: () => { const [v, n] = backTo.split(':'); if (v === 'pause') showPause(); else if (v === 'dead') showDead(GAME.failed || 'dead'); else if (v === 'results') showResults(+n); else showHome(); },
    resume: resumeGame, finale: startFinale, retry: () => { backTo = 'home'; launch(GAME.ch, GAME.seg); }, buy: () => { const u = UPGRADES.find(q => q.id === x), l = SAVE.up[x], cost = u.cost[l]; if (cost && SAVE.sparks >= cost) { SAVE.sparks -= cost; SAVE.up[x]++; store(); AU.play('heal'); } showWorkshop(); },
    lang: () => { SAVE.lang = x || (SAVE.lang === 'es' ? 'en' : 'es'); store(); applyLang(); x ? showSettings() : showHome(); }, diff: () => { SAVE.diff = x; store(); if (me) me.hp = Math.min(me.hp, maxPlates()); showSettings(); }, set: () => { SAVE[x] = y === '1'; store(); showSettings(); },
    erase: () => { if (!eraseArmed) { eraseArmed = true; showSettings(); return; } const l = SAVE.lang; eraseArmed = false; SAVE = freshSave(); SAVE.lang = l; store(); showHome(); }, x: () => {},
  }; (acts[a] || (() => {}))();
});
menu.addEventListener('input', e => { if (e.target.id === 'vMusic') SAVE.music = +e.target.value; if (e.target.id === 'vSound') { SAVE.sound = +e.target.value; AU.play('ui'); } AU.vol(); store(); });

/* ---- scenes ---- */
const SC = { lines: null, i: 0, n: 0, t: 0, done: null, talk: 0 };
function playScene(lines, done) { if (!lines || !lines.length) return done(); shut(); SC.lines = lines; SC.i = 0; SC.done = done; $('scene').hidden = false; GAME.mode = 'scene'; setLine(); }
function setLine() { const l = SC.lines[SC.i]; SC.n = 0; SC.t = 0; $('who').textContent = tr(WHO[l[0]]); $('line').textContent = ''; $('faceL').setAttribute('aria-label', tr(WHO[l[0]])); }
function stepScene(dt) { if (!SC.lines) return; const s = trLine(SC.lines[SC.i]); SC.t += dt; const want = Math.min(s.length, Math.floor(SC.t * 46)); if (want !== SC.n) { SC.n = want; $('line').textContent = s.slice(0, want); if (want % 3 === 0) AU.play('blip'); } SC.talk = want < s.length ? Math.abs(Math.sin(SC.t * 15)) : 0; }
function nextLine() { if (!SC.lines) return; const s = trLine(SC.lines[SC.i]); if (SC.n < s.length) { SC.t = 99; stepScene(0); return; } if (++SC.i >= SC.lines.length) endScene(); else setLine(); }
function endScene() { const d = SC.done; SC.lines = null; SC.done = null; $('scene').hidden = true; GAME.mode = 'menu'; if (d) d(); }
$('scene').addEventListener('click', e => { AU.wake(); if (e.target.id === 'bSkip') endScene(); else nextLine(); });

/* ---- HUD: only touch the page when a value changes ---- */
const H = {};
function hudReset() { for (const k in H) delete H[k]; $('guns').innerHTML = CANNONS.slice(0, openCannons()).map((c, i) => `<button type="button" data-gun="${i}" aria-label="${tr(c.name)}"><small>${i + 1}</small><canvas data-can="${i}" width="162" height="108"></canvas></button>`).join(''); paintCans(); $('radio').classList.remove('on'); H.radio = 0; H.toast = 0; }
const put = (k, v, f) => { if (H[k] !== v) { H[k] = v; f(v); } };
function hud(dt) {
  if (!me || $('hud').hidden) return;
  put('hp', me.hp + '/' + maxPlates(), () => { const n = Math.max(maxPlates(), me.hp); $('plates').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < me.hp ? '' : 'off'}"></i>`).join(''); $('plates').setAttribute('aria-label', `${Math.max(0, me.hp)} / ${n}`); });
  put('sp', SAVE.sparks, v => $('sparkN').textContent = v); put('can', me.can, v => document.querySelectorAll('#guns button').forEach((b, i) => b.setAttribute('aria-pressed', i === v)));
  put('fl', Math.round(me.flare * 50), v => { $('bFlare').firstElementChild.style.transform = `scaleY(${v / 50})`; $('bFlare').classList.toggle('full', v >= 50); });
  const bar = boss ? [tr(CHAPTERS[GAME.ch - 1].boss), boss.life(), ''] : lamp ? [tr(UI.lantern), lamp.hp / lamp.max, 'ally'] : allies.length ? [tr(UI.convoy), allies.reduce((a, b) => a + b.hp, 0) / allies.reduce((a, b) => a + b.max, 0), 'ally'] : null;
  put('bar', bar ? bar[0] + bar[2] : '', () => { $('bossbar').className = bar ? 'on ' + bar[2] : ''; if (bar) $('bossName').textContent = bar[0]; }); if (bar) put('barv', Math.round(bar[1] * 200), v => $('bossFill').style.width = Math.max(0, v / 2) + '%');
  if (H.toast > 0) { H.toast -= dt; if (H.toast <= 0) $('toast').classList.remove('on'); }
  if (H.radio > 0) { H.radio -= dt; H.rt += dt; if (H.radio > 0) drawFace($('radioFace'), H.face, H.rt < 2 ? Math.abs(Math.sin(H.rt * 14)) : 0, H.rt + 0.3, true); else $('radio').classList.remove('on'); }
  else if (radioQ.length) { const l = radioQ.shift(); H.face = l[0]; H.radio = 2.6 + trLine(l).length * 0.045; H.rt = 0; $('radioWho').textContent = tr(WHO[l[0]]); $('radioText').textContent = trLine(l); $('radio').classList.add('on'); }
}
function toast(s, t) { $('toast').textContent = s; $('toast').classList.add('on'); H.toast = t || 2.2; }
$('guns').addEventListener('click', e => { const b = e.target.closest('[data-gun]'); if (b) { setCannon(+b.dataset.gun); b.blur(); } });
$('bFlare').addEventListener('click', e => { if (GAME.mode === 'play') flare(); $('bFlare').blur(); });
$('bPause').addEventListener('click', () => { pauseGame(); });
function onKey(k, e) {
  if (k === 'm') { SAVE.music = SAVE.music ? 0 : 6; AU.vol(); store(); return; }
  if (GAME.mode === 'scene') { if (k === 'escape') endScene(); else if ((k === 'enter' || k === ' ') && e.target.tagName !== 'BUTTON') { AU.wake(); nextLine(); } return; }
  if (GAME.mode === 'finale') { if (k === ' ' || k === 'enter') { AU.wake(); finaleFire(); } return; }
  if (GAME.mode === 'pause') { if (k === 'escape' || k === 'p') { if (view === 'pause') resumeGame(); else showPause(); } return; }
  if (GAME.mode !== 'play') { if (k === 'escape' && ['chapters', 'workshop', 'logbook', 'settings'].includes(view)) { const b = menu.querySelector('[data-act=back]'); if (b) b.click(); } return; }
  AU.wake(); if (k === 'escape' || k === 'p') pauseGame(); else if (k === 'shift' || k === 'f') flare(); else if (k === 'q') cycleCannon(-1); else if (k === 'e') cycleCannon(1); else if (k >= '1' && k <= '6') setCannon(+k - 1);
}
