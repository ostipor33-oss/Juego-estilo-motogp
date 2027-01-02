'use strict';
/* Cut-paper art. Every sprite is drawn here once per size, then reused as a bitmap. */
const C = { ink: '#1b1622', bone: '#f8ecd4', paper: '#efe0c2', paperD: '#cdb78f', coral: '#ff6b4a', coralD: '#c8402f', brass: '#e0a63a', brassD: '#a06a1c', brassL: '#ffdf8e', teal: '#1f8a86', tealD: '#115a5c', red: '#c9283e', redD: '#861629', steel: '#8fa3a8', steelD: '#55686f', gold: '#ffd66b', white: '#fffaf0' };
const P = d => new Path2D(d);
const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
const box = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r || 0); return p; };
/* One piece of paper: outline, shadow plane low right, light edge top left. */
function cut(c, p, base, shade, lite, d, line) {
  if (line !== 0) { c.strokeStyle = C.ink; c.lineWidth = line || 5; c.lineJoin = 'round'; c.stroke(p); }
  c.fillStyle = shade || base; c.fill(p);
  if (shade) { c.save(); c.clip(p); c.translate(-(d || 4) * 0.5, -(d || 4)); c.fillStyle = base; c.fill(p); c.restore(); }
  if (lite) { c.save(); c.clip(p); c.translate(1, 1.4); c.strokeStyle = lite; c.lineWidth = 2; c.stroke(p); c.restore(); }
}
const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const ln = (c, pts, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
function rays(c, x, y, r0, r1, w, col) { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 - Math.PI / 2; ln(c, [[x + Math.cos(a) * r0, y + Math.sin(a) * r0], [x + Math.cos(a) * r1, y + Math.sin(a) * r1]], w, col); } }

const ART = {
  /* ---- the Tin Heron ---- */
  heron: [148, 100, c => {
    cut(c, P('M-50 -2 L-66 -14 L-62 4 L-66 18 L-48 12Z'), C.bone, C.paperD, C.white, 4);
    cut(c, box(-40, -36, 11, 22, 3), C.brass, C.brassD, C.brassL, 3);
    cut(c, box(-43, -40, 17, 7, 3), C.coralD, C.ink, 0, 2);
    cut(c, P('M-50 -10 C-44 -24 -10 -26 12 -19 C30 -14 42 -5 62 5 C42 11 30 21 8 25 C-16 29 -44 24 -50 10Z'), C.coral, C.coralD, '#ffb199', 6);
    c.save(); c.clip(P('M-50 -10 C-44 -24 -10 -26 12 -19 C30 -14 42 -5 62 5 C42 11 30 21 8 25 C-16 29 -44 24 -50 10Z'));
    c.fillStyle = C.bone; c.fill(P('M-54 12 C-20 6 10 12 40 9 L30 40 L-54 40Z')); c.fillStyle = C.paperD; c.fill(P('M-54 22 C-20 20 4 22 30 15 L30 40 L-54 40Z'));
    c.fillStyle = C.brass; c.fill(P('M36 -12 L66 5 L36 14Z')); c.fillStyle = C.brassD; c.fill(P('M36 6 L66 5 L36 14Z'));
    c.restore();
    c.strokeStyle = C.ink; c.lineWidth = 1.5; c.stroke(P('M36 -9 C33 -2 33 6 36 12'));
    cut(c, box(-26, -32, 26, 16, 5), C.teal, C.tealD, '#7fd6cf', 4);
    c.fillStyle = C.gold; c.fill(box(-21, -28, 7, 7, 2)); c.fill(box(-11, -28, 7, 7, 2));
    cut(c, circ(21, -3, 8), C.brassL, C.brassD, 0, 3, 3); dot(c, 21, -3, 5, C.ink); dot(c, 19.4, -5, 1.8, C.white);
    for (let i = 0; i < 4; i++) dot(c, -38 + i * 12, 4, 1.6, C.coralD);
  }],
  wing: [64, 40, c => { cut(c, P('M14 -6 C0 -12 -22 -10 -28 2 L-18 3 L-22 10 L-8 8 L-9 14 L6 9 C14 6 18 0 14 -6Z'), C.bone, C.paperD, C.white, 4, 4); ln(c, [[8, -1], [-16, 1]], 1.6, C.paperD); ln(c, [[6, 3], [-8, 6]], 1.6, C.paperD); }],
  mount: [34, 24, c => { cut(c, P('M-13 9 L-9 -5 L9 -5 L13 9Z'), C.steel, C.steelD, '#d4e0e2', 3, 4); }],
  can0: [86, 48, c => { cut(c, box(-14, -7, 30, 14, 5), C.brass, C.brassD, C.brassL, 4); cut(c, P('M14 -6 C22 -7 26 -12 32 -15 L32 15 C26 12 22 7 14 6Z'), C.brass, C.brassD, C.brassL, 5); cut(c, box(31, -16, 4, 32, 2), C.brassL, C.brass, 0, 2, 3); dot(c, -4, 0, 3, C.brassD); }],
  can1: [86, 48, c => { [-9, 0, 9].forEach(y => cut(c, box(0, y - 4, 32, 8, 3), C.steel, C.steelD, '#dbe8ea', 3, 4)); cut(c, box(-16, -13, 22, 26, 6), C.teal, C.tealD, '#7fd6cf', 5); dot(c, -5, 0, 4, C.gold); }],
  can2: [108, 48, c => { cut(c, box(-16, -6, 46, 12, 4), C.coralD, C.redD, '#ff9c80', 4); cut(c, P('M28 -10 L46 0 L28 10 L33 0Z'), C.bone, C.paperD, C.white, 3, 4); [2, 12, 22].forEach(x => { c.fillStyle = C.brass; c.fillRect(x, -6, 3, 12); }); }],
  can3: [86, 52, c => { cut(c, box(4, -8, 24, 16, 4), C.steelD, '#36454b', '#a8bcc1', 4); cut(c, circ(-2, 0, 15), C.brass, C.brassD, C.brassL, 6); cut(c, circ(28, 0, 9), C.ink, 0, 0, 0, 4); rays(c, -2, 0, 4, 9, 2.4, C.coralD); }],
  can4: [90, 48, c => { cut(c, box(-16, -5, 44, 10, 4), C.ink, 0, 0, 0, 4); [-10, 0, 10, 20].forEach((x, i) => cut(c, box(x, -11 + i, 6, 22 - i * 2, 3), i % 2 ? C.bone : C.teal, i % 2 ? C.paperD : C.tealD, 0, 4, 3)); cut(c, circ(33, 0, 6), C.gold, C.brass, C.white, 3, 4); }],
  can5: [96, 64, c => { cut(c, box(-16, -7, 32, 14, 6), C.coral, C.coralD, '#ffb199', 4); for (let i = -2; i <= 2; i++) { c.save(); c.translate(14, 0); c.rotate(i * 0.42); cut(c, P('M0 -5 C12 -9 20 -5 25 0 C20 5 12 9 0 5Z'), i % 2 ? C.brass : C.gold, C.brassD, C.white, 3, 3.5); c.restore(); } dot(c, 16, 0, 6, C.white); }],

  /* ---- the Ledger's fleet ---- */
  clip: [56, 36, c => { const d = 'M18 -8 L-12 -8 A8 8 0 0 0 -12 9 L14 9 A5.5 5.5 0 0 0 14 -2 L-9 -2 A2.6 2.6 0 0 0 -9 4 L10 4'; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = 8.5; c.stroke(P(d)); c.strokeStyle = '#d9e4e5'; c.lineWidth = 4; c.stroke(P(d)); c.strokeStyle = C.steelD; c.lineWidth = 1.2; c.save(); c.translate(0.5, 1.6); c.stroke(P(d)); c.restore(); dot(c, -19, 0.5, 4.4, C.ink); dot(c, -19, 0.5, 2.6, C.red); }],
  quill: [104, 50, c => { cut(c, P('M44 -16 C20 -22 -8 -16 -24 0 C-6 12 22 10 46 2 L36 -3 L47 -7Z'), C.bone, C.paperD, C.white, 6); c.strokeStyle = C.red; c.lineWidth = 2; for (let i = 0; i < 5; i++) c.stroke(P(`M${-10 + i * 10} ${-2 - i} l7 -9`)); cut(c, P('M-20 -4 L-46 0 L-20 5Z'), C.brass, C.brassD, C.brassL, 3, 4); ln(c, [[-24, 0], [40, -6]], 2, C.brassD); dot(c, -43, 0, 2.5, C.ink); }],
  stamp: [84, 76, c => { cut(c, P('M-4 -10 C6 -12 12 -18 22 -16 C34 -14 34 14 22 16 C12 18 6 12 -4 10Z'), '#a4552f', '#6e3219', '#dd9060', 6); cut(c, box(-24, -29, 20, 58, 5), C.brass, C.brassD, C.brassL, 6); cut(c, box(-32, -31, 10, 62, 3), C.red, C.redD, '#f2788a', 4); dot(c, 24, -4, 3.4, C.gold); dot(c, 24, 5, 3.4, C.gold); }],
  envelope: [88, 64, c => { cut(c, box(-36, -23, 72, 46, 5), C.bone, C.paperD, C.white, 6); c.strokeStyle = C.paperD; c.lineWidth = 2.5; c.stroke(P('M-34 21 L-8 0 M34 21 L8 0')); cut(c, P('M-36 -21 L0 8 L36 -21Z'), C.white, C.paper, 0, 4, 3); cut(c, circ(0, 4, 9), C.red, C.redD, '#f2788a', 3, 3); rays(c, 0, 4, 2, 5, 1.6, '#f2788a'); }],
  envelopeOpen: [88, 86, c => { cut(c, P('M-36 -16 L0 -40 L36 -16Z'), C.paper, C.paperD, C.white, 4); cut(c, box(-36, -19, 72, 46, 5), C.ink, 0, 0, 0, 5); cut(c, P('M-36 -14 L0 12 L36 -14 L36 23 C36 26 34 27 32 27 L-32 27 C-34 27 -36 26 -36 23Z'), C.bone, C.paperD, C.white, 6, 3); }],
  seal: [60, 60, c => { const p = new Path2D(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = 22 + (i % 2 ? 3 : -1) + Math.sin(i * 1.7) * 2; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); cut(c, p, C.red, C.redD, '#f2788a', 5); cut(c, circ(0, 0, 14), C.redD, '#5e0d1c', 0, 3, 0); c.fillStyle = C.red; c.font = '700 20px Georgia,serif'; c.textAlign = 'center'; c.fillText('0', 0, 7); }],
  scale: [124, 112, c => { cut(c, P('M-10 34 L-6 -30 L6 -30 L10 34Z'), C.brass, C.brassD, C.brassL, 4); cut(c, P('M-44 -26 C-20 -38 20 -38 44 -26 L44 -20 C20 -31 -20 -31 -44 -20Z'), C.brass, C.brassD, C.brassL, 3); [-38, 38].forEach(x => { ln(c, [[x - 11, 10], [x, -22], [x + 11, 10]], 2.5, C.ink); cut(c, P(`M${x - 15} 8 L${x + 15} 8 C${x + 13} 24 ${x - 13} 24 ${x - 15} 8Z`), C.teal, C.tealD, '#7fd6cf', 4, 4); dot(c, x, 15, 3, C.red); }); cut(c, circ(0, -32, 9), C.red, C.redD, '#f2788a', 3); }],
  inkpot: [72, 78, c => { cut(c, box(-12, -28, 24, 16, 3), C.steelD, '#36454b', '#a8bcc1', 4); cut(c, P('M-26 24 C-30 0 -20 -14 -12 -16 L12 -16 C20 -14 30 0 26 24Z'), '#33475c', '#1d2b3b', '#8fb0cc', 7); c.fillStyle = C.bone; c.fill(box(-14, -4, 28, 16, 2)); ln(c, [[-9, 1], [9, 1]], 2, C.red); ln(c, [[-9, 7], [4, 7]], 2, C.red); cut(c, box(-9, -33, 18, 7, 3), C.brass, C.brassD, 0, 3, 4); }],
  blot: [84, 84, c => { const p = new Path2D(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = 25 + Math.sin(a * 3 + 1) * 5 + Math.sin(a * 7) * 3; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); c.strokeStyle = '#9fd8d8'; c.lineWidth = 6; c.stroke(p); cut(c, p, '#26303f', '#141a25', '#5f7792', 8, 2); dot(c, -9, -5, 6, C.bone); dot(c, 8, -5, 6, C.bone); dot(c, -11, -4, 2.8, C.ink); dot(c, 6, -4, 2.8, C.ink); dot(c, 22, 20, 5, '#26303f'); }],
  cabinet: [96, 120, c => { cut(c, box(-38, -52, 76, 104, 6), '#7d8f6a', '#4f5d42', '#c0cfa9', 8); [-44, -14, 16].forEach(y => { cut(c, box(-31, y, 62, 26, 3), '#95a882', '#67785a', '#d4e2bf', 4, 3); cut(c, box(-9, y + 13, 18, 5, 2), C.brass, C.brassD, 0, 2, 2.5); c.fillStyle = C.bone; c.fillRect(-8, y + 4, 16, 6); }); }],
  gear: [216, 216, c => { const p = new Path2D(), n = 14; for (let i = 0; i < n; i++) for (const [k, r] of [[0, 84], [0.18, 100], [0.5, 100], [0.68, 84]]) { const a = (i + k) / n * TAU; p[i || k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.moveTo(Math.cos(a) * 50 + 17, Math.sin(a) * 50); p.arc(Math.cos(a) * 50, Math.sin(a) * 50, 17, 0, TAU, true); } cut(c, p, C.brass, C.brassD, C.brassL, 8, 6); cut(c, circ(0, 0, 22), C.steel, C.steelD, '#d4e0e2', 6, 5); rays(c, 0, 0, 5, 14, 4, C.steelD); }],
  wick: [60, 84, c => { cut(c, box(-14, 4, 28, 32, 4), C.bone, C.paperD, C.white, 5); cut(c, box(-20, 30, 40, 9, 4), C.brass, C.brassD, C.brassL, 3); ln(c, [[0, 4], [2, -8]], 4, C.ink); }],
  flame: [56, 76, c => { c.fillStyle = C.coral; c.fill(P('M0 34 C-22 30 -20 4 -4 -32 C2 -16 22 -2 18 18 C16 30 8 35 0 34Z')); c.fillStyle = C.gold; c.fill(P('M0 32 C-13 28 -11 10 0 -12 C6 0 13 10 11 20 C9 29 4 32 0 32Z')); c.fillStyle = C.white; c.fill(P('M0 30 C-6 26 -5 18 0 8 C4 16 6 20 5 24 C4 29 2 30 0 30Z')); }],
  freighter: [224, 112, c => { cut(c, P('M-100 -6 L88 -12 C102 -4 102 12 86 26 L-84 34 C-100 30 -104 8 -100 -6Z'), C.teal, C.tealD, '#7fd6cf', 9); c.fillStyle = C.bone; c.fillRect(-92, 12, 176, 5); [[-86, '#ff8a5c'], [-44, C.brass], [-2, '#d9657a']].forEach(([x, f]) => cut(c, box(x, -38, 38, 32, 3), f, C.ink + '55', C.white, 5)); cut(c, box(44, -44, 32, 36, 6), C.bone, C.paperD, C.white, 6); [50, 62].forEach(x => { c.fillStyle = C.gold; c.fillRect(x, -36, 8, 10); }); for (let i = 0; i < 9; i++) dot(c, -76 + i * 18, 23, 3.4, C.gold); }],
  hook: [64, 64, c => { c.lineCap = 'round'; c.strokeStyle = C.ink; c.lineWidth = 13; c.stroke(P('M18 0 L0 0 C-20 0 -20 18 -4 18')); c.strokeStyle = C.brass; c.lineWidth = 8; c.stroke(P('M18 0 L0 0 C-20 0 -20 18 -4 18')); cut(c, circ(18, 0, 7), C.steel, C.steelD, 0, 3, 4); }],
  bead: [48, 48, c => { cut(c, P('M0 -19 C12 -19 20 -9 20 0 C20 9 12 19 0 19 C-12 19 -20 9 -20 0 C-20 -9 -12 -19 0 -19Z'), C.teal, C.tealD, '#a6ebe4', 6); dot(c, -6, -7, 4, '#d3faf5'); }],

  /* ---- bosses ---- */
  collector: [330, 330, c => {
    cut(c, P('M-130 20 L130 -4 C150 30 146 90 110 120 L-70 128 C-120 118 -140 70 -130 20Z'), '#6b3a52', '#40203a', '#b0708c', 14);
    c.fillStyle = C.brass; c.fillRect(-118, 52, 236, 7);
    cut(c, box(-10, -128, 110, 128, 8), '#8a4b66', '#57293f', '#c98aa4', 12);
    [-116, -84].forEach(y => [10, 38, 66].forEach(x => { c.fillStyle = C.gold; c.fill(box(x, y, 16, 20, 3)); }));
    cut(c, P('M-22 -126 L112 -126 L96 -150 L-6 -150Z'), C.red, C.redD, '#f2788a', 6);
    cut(c, circ(-52, 62, 58), C.steel, C.steelD, '#dbe8ea', 10); cut(c, circ(-52, 62, 42), '#2b2233', 0, 0, 0, 4);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dot(c, -52 + Math.cos(a) * 50, 62 + Math.sin(a) * 50, 3, C.ink); }
  }],
  vault: [104, 104, c => { cut(c, circ(0, 0, 42), C.brass, C.brassD, C.brassL, 8); cut(c, circ(0, 0, 24), C.steel, C.steelD, '#dbe8ea', 5, 4); rays(c, 0, 0, 0, 30, 6, C.ink); rays(c, 0, 0, 0, 29, 3, C.brassL); }],
  heart: [84, 84, c => { cut(c, circ(0, 0, 28), C.red, C.redD, '#ff9aa8', 7); cut(c, circ(0, 0, 14), C.gold, C.brass, C.white, 4, 3); }],
  abacus: [300, 420, c => { const f = new Path2D(); f.roundRect(-130, -196, 260, 392, 14); f.roundRect(-104, -168, 208, 336, 6); c.strokeStyle = C.ink; c.lineWidth = 6; c.stroke(f); c.fillStyle = '#6e3219'; c.fill(f, 'evenodd'); c.save(); c.clip(f, 'evenodd'); c.translate(-5, -8); c.fillStyle = '#a4552f'; c.fill(f, 'evenodd'); c.restore(); [[-117, -182], [117, -182], [-117, 182], [117, 182]].forEach(([x, y]) => cut(c, circ(x, y, 15), C.brass, C.brassD, C.brassL, 4, 4)); [-66, 0, 66].forEach(x => { c.fillStyle = C.ink; c.fillRect(x - 5, -170, 10, 340); c.fillStyle = C.steel; c.fillRect(x - 2.5, -170, 5, 340); }); }],
  pan: [150, 120, c => { cut(c, P('M-62 0 L62 0 C56 46 -56 46 -62 0Z'), C.brass, C.brassD, C.brassL, 10); cut(c, box(-68, -8, 136, 12, 6), C.brassL, C.brass, C.white, 4); cut(c, box(-34, -36, 26, 30, 4), C.red, C.redD, '#f2788a', 5, 4); cut(c, box(-4, -46, 34, 40, 4), C.teal, C.tealD, '#7fd6cf', 5, 4); dot(c, -30 + 9, -22, 4, C.gold); dot(c, 13, -28, 5, C.gold); }],
  inkwell: [330, 330, c => {
    cut(c, P('M-118 118 C-140 20 -96 -50 -58 -62 L58 -62 C96 -50 140 20 118 118 C60 138 -60 138 -118 118Z'), '#2f5a6e', '#173443', '#8fd0e0', 20);
    c.save(); c.clip(P('M-118 118 C-140 20 -96 -50 -58 -62 L58 -62 C96 -50 140 20 118 118 C60 138 -60 138 -118 118Z')); c.fillStyle = '#0c1620'; c.fill(P('M-150 60 C-90 40 -60 76 0 58 C60 42 90 74 150 54 L150 160 L-150 160Z')); c.restore();
    cut(c, box(-64, -96, 128, 38, 8), C.brass, C.brassD, C.brassL, 9);
    cut(c, P('M-52 -96 C-60 -140 -20 -152 0 -132 C20 -152 60 -140 52 -96Z'), '#0c1620', 0, '#4a6a80', 0);
    [[-44, 4], [44, 4]].forEach(([x, y]) => { cut(c, circ(x, y, 25), C.bone, C.paperD, C.white, 6, 5); dot(c, x - 6, y + 2, 12, C.ink); dot(c, x - 10, y - 3, 4, C.white); });
    c.strokeStyle = C.ink; c.lineWidth = 6; c.lineCap = 'round'; c.stroke(P('M-74 -30 L-26 -18 M74 -30 L26 -18'));
  }],
  press: [300, 330, c => {
    cut(c, P('M-26 -60 C-30 -96 -58 -108 -52 -134 C-44 -160 44 -160 52 -134 C58 -108 30 -96 26 -60Z'), '#a4552f', '#6e3219', '#dd9060', 12);
    cut(c, box(-88, -66, 176, 92, 12), C.brass, C.brassD, C.brassL, 14); cut(c, box(-124, 22, 248, 52, 8), C.steel, C.steelD, '#dbe8ea', 10); cut(c, box(-130, 70, 260, 30, 5), C.red, C.redD, '#f2788a', 7);
    cut(c, box(-56, -46, 112, 50, 6), C.ink, 0, 0, 0, 4); [[-28, -21], [28, -21]].forEach(([x, y]) => { dot(c, x, y, 14, C.gold); dot(c, x - 3, y + 2, 6, C.red); });
    [-76, 76].forEach(x => [-48, 8].forEach(y => dot(c, x, y, 5, C.brassD)));
  }],
  desk: [330, 560, c => { cut(c, box(-120, -262, 260, 524, 10), '#5b2f3a', '#351a25', '#a3646f', 16); for (let i = 0; i < 4; i++) { const y = -240 + i * 124; cut(c, box(-100, y, 200, 104, 6), '#7a4250', '#4d2733', '#c08490', 8, 5); } c.fillStyle = C.brass; c.fillRect(-120, -262, 260, 10); }],
  drawer: [96, 92, c => { cut(c, box(-34, -36, 70, 72, 5), '#a86272', '#6f3c4a', '#e2a6b2', 7); cut(c, box(-42, -12, 12, 24, 4), C.brass, C.brassD, C.brassL, 4); c.fillStyle = C.bone; c.fillRect(-14, -24, 36, 14); ln(c, [[-8, -17], [16, -17]], 2, C.red); dot(c, 2, 12, 9, C.ink); dot(c, 2, 12, 5, C.red); }],
  nib: [300, 200, c => {
    cut(c, P('M130 -56 L10 -66 C-30 -60 -70 -26 -138 0 C-70 26 -30 60 10 66 L130 56Z'), C.brass, C.brassD, C.brassL, 14);
    ln(c, [[-132, 0], [-28, 0]], 4, C.ink); cut(c, circ(-22, 0, 13), C.ink, 0, 0, 0, 3);
    cut(c, circ(54, 0, 40), C.bone, C.paperD, C.white, 8); cut(c, circ(54, 0, 28), '#3b2a3a', 0, 0, 0, 4);
    dot(c, 54, -2, 12, '#e9c9a8'); c.fillStyle = C.white; c.fill(P('M38 12 C44 4 64 4 70 12 L72 22 L36 22Z')); dot(c, 50, -3, 2, C.ink); dot(c, 58, -3, 2, C.ink);
    cut(c, box(96, -70, 30, 140, 6), C.red, C.redD, '#f2788a', 8);
  }],
  zero: [420, 500, c => { const p = new Path2D(); p.ellipse(0, 0, 176, 220, 0, 0, TAU); p.ellipse(0, 0, 104, 146, 0, 0, TAU, true); cut(c, p, C.bone, C.paperD, C.white, 16, 7); c.save(); c.clip(p); c.strokeStyle = C.red; c.lineWidth = 2; for (let y = -210; y < 220; y += 18) { c.beginPath(); c.moveTo(-200, y); c.lineTo(200, y); c.stroke(); } c.restore(); }],
  lanternTop: [200, 220, c => {
    cut(c, box(-64, 62, 128, 24, 6), C.brass, C.brassD, C.brassL, 6); cut(c, P('M-70 -52 C-58 -98 58 -98 70 -52Z'), C.teal, C.tealD, '#7fd6cf', 9); cut(c, circ(0, -96, 9), C.brass, C.brassD, C.brassL, 3);
    c.fillStyle = '#fff3c9'; c.fill(box(-52, -52, 104, 114, 4)); c.fillStyle = '#ffd98a'; c.fill(box(8, -52, 44, 114, 4)); [-52, -18, 18, 52].forEach(x => ln(c, [[x, -52], [x, 62]], 6, C.ink)); [-52, -18, 18, 52].forEach(x => ln(c, [[x, -52], [x, 62]], 3, C.brass));
  }],
  ember: [72, 72, c => { const p = new Path2D(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2, r = i % 2 ? 17 : 29; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); cut(c, p, C.gold, '#ff9a4a', C.white, 5, 3.5); dot(c, -5.5, 0, 2.6, C.ink); dot(c, 5.5, 0, 2.6, C.ink); c.strokeStyle = C.ink; c.lineWidth = 1.8; c.lineCap = 'round'; c.stroke(P('M-3.5 6 C-1.5 8.5 1.5 8.5 3.5 6')); }],
  bigCannon: [300, 420, c => {
    cut(c, P('M-104 190 L-78 60 L78 60 L104 190Z'), '#5b2f3a', '#351a25', '#a3646f', 12);
    cut(c, P('M-50 110 L-44 -130 C-46 -160 -74 -172 -78 -192 L78 -192 C74 -172 46 -160 44 -130 L50 110Z'), C.brass, C.brassD, C.brassL, 14);
    cut(c, box(-86, -200, 172, 18, 8), C.brassL, C.brass, C.white, 5); cut(c, box(-58, 20, 116, 16, 6), C.coral, C.coralD, '#ffb199', 4); cut(c, circ(0, 104, 44), C.steel, C.steelD, '#dbe8ea', 9); rays(c, 0, 104, 10, 30, 7, C.coralD); rays(c, 0, -60, 9, 26, 6, C.brassD);
  }],
  spark: [26, 26, c => { const p = new Path2D(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, r = i % 2 ? 3.6 : 9; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); cut(c, p, C.gold, 0, C.white, 0, 3.5); }],
  plate: [42, 42, c => { cut(c, box(-14, -14, 28, 28, 7), C.coral, C.coralD, '#ffb199', 5); c.fillStyle = C.white; c.fillRect(-3, -8, 6, 16); c.fillRect(-8, -3, 16, 6); }],
  /* ---- shots ---- */
  sBell: [34, 20, c => { cut(c, P('M-10 -4 C-2 -7 8 -6 11 0 C8 6 -2 7 -10 4Z'), C.white, C.gold, 0, 3, 4.5); }],
  sHail: [18, 18, c => { cut(c, P('M0 -5 L5 0 L0 5 L-5 0Z'), C.white, '#9fe3e0', 0, 2, 4); }],
  sHarpoon: [84, 24, c => { cut(c, P('M-34 -2.5 L16 -2.5 L14 -8 L36 0 L14 8 L16 2.5 L-34 2.5Z'), C.bone, C.coral, C.white, 3, 4.5); }],
  sComet: [40, 30, c => { cut(c, P('M-16 0 C-8 -9 2 -9 9 -6 A7 7 0 0 1 9 6 C2 9 -8 9 -16 0Z'), C.gold, C.coral, C.white, 4, 4); dot(c, 7, 0, 3.4, C.white); }],
  ink: [30, 30, c => { dot(c, 0, 0, 12, C.bone); dot(c, 0, 0, 10, C.red); dot(c, 0, 0, 6.5, C.ink); dot(c, -2.4, -2.8, 2, C.bone); }],
  dart: [46, 22, c => { cut(c, P('M-18 0 L6 -6 L16 0 L6 6Z'), C.red, C.redD, C.bone, 3, 0); c.strokeStyle = C.bone; c.lineWidth = 2.4; c.stroke(P('M-18 0 L6 -6 L16 0 L6 6Z')); dot(c, 5, 0, 2.5, C.ink); }],
};
/* soft round glows, drawn additively */
const GLOW = { warm: '255,196,96', coral: '255,120,80', cool: '150,230,225', white: '255,246,220', red: '255,70,90' };

let cache = new Map();
function clearArt() { cache.clear(); bgCache = {}; }
function sprite(name, flash) {
  const key = flash ? name + '!' : name; let s = cache.get(key); if (s) return s;
  const k = Math.min(V.s * V.dpr, 2.6), cn = document.createElement('canvas'); let w, h;
  if (name.startsWith('glow-')) {
    w = h = 128; cn.width = cn.height = 128; const c = cn.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64), col = GLOW[name.slice(5)];
    g.addColorStop(0, `rgba(${col},.95)`); g.addColorStop(0.25, `rgba(${col},.45)`); g.addColorStop(0.6, `rgba(${col},.12)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  } else {
    const a = ART[name]; w = a[0]; h = a[1]; cn.width = Math.ceil(w * k); cn.height = Math.ceil(h * k);
    const c = cn.getContext('2d'); c.scale(k, k); c.translate(w / 2, h / 2); a[2](c);
    if (flash) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,250,240,.82)'; c.fillRect(0, 0, cn.width, cn.height); }
  }
  s = { c: cn, w, h }; cache.set(key, s); return s;
}
function spr(c, name, x, y, rot, sx, sy, alpha, flash) {
  const s = sprite(name, flash); c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== undefined) c.scale(sx, sy === undefined ? sx : sy); if (alpha !== undefined && alpha < 1) c.globalAlpha *= Math.max(0, alpha);
  c.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); c.restore();
}
function glow(c, kind, x, y, r, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a === undefined ? 1 : a, 0, 1); const s = sprite('glow-' + kind); c.drawImage(s.c, x - r, y - r, r * 2, r * 2); c.restore(); }

/* ---- the Heron, assembled ---- */
function drawHeron(c, x, y, tilt, t, can, aim, recoil, flash, alpha) {
  c.save(); c.translate(x, y); if (alpha !== undefined) c.globalAlpha *= alpha; c.rotate(tilt);
  const puff = 0.8 + Math.sin(t * 30) * 0.2; c.fillStyle = C.gold; c.fill(P(`M-60 0 L${-78 - puff * 12} 3 L-60 8Z`));
  spr(c, 'heron', 0, 0, 0, 1, 1, 1, flash);
  spr(c, 'wing', -12, 9, Math.sin(t * 7) * 0.24 - 0.05, 1, 1, 1, flash);
  spr(c, 'mount', 8, -24, 0, 0.8, 0.8, 1, flash);
  c.restore();
  const mx = x + Math.cos(tilt) * 8 + Math.sin(tilt) * 32, my = y - Math.cos(tilt) * 32 + Math.sin(tilt) * 8;
  c.save(); if (alpha !== undefined) c.globalAlpha *= alpha; const flip = Math.cos(aim) < 0 ? -1 : 1;
  spr(c, 'can' + can, mx - Math.cos(aim) * recoil * 7, my - Math.sin(aim) * recoil * 7, aim, 0.92, 0.92 * flip, 1, flash); c.restore();
}

/* ---- backgrounds: painted strips that slide at different speeds ---- */
let bgCache = {};
function strip(key, h, paint) {
  if (bgCache[key]) return bgCache[key];
  const k = Math.min(V.s * V.dpr, 1.4), cn = document.createElement('canvas'), w = 1600; cn.width = Math.ceil(w * k); cn.height = Math.ceil(h * k);
  const c = cn.getContext('2d'); c.scale(k, k); let sd = 7 + key.length * 31 + key.charCodeAt(key.length - 1) * 17; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  /* paint three times so shapes wrap cleanly round the seam */
  for (const off of [-w, 0, w]) { sd = 7 + key.length * 31 + key.charCodeAt(key.length - 1) * 17; c.save(); c.translate(off, 0); paint(c, r, w, h); c.restore(); }
  return bgCache[key] = { c: cn, w, h };
}
function slide(c, st, x, y, a) { let ox = -(((x % st.w) + st.w) % st.w); if (a !== undefined) { c.save(); c.globalAlpha = a; } for (; ox < V.W; ox += st.w) c.drawImage(st.c, ox, y, st.w + 0.6, st.h); if (a !== undefined) c.restore(); }
function sky(c, stops) { const g = c.createLinearGradient(0, 0, 0, V.H); stops.forEach(([p, col]) => g.addColorStop(p, col)); c.fillStyle = g; c.fillRect(0, 0, V.W, V.H); }
const isle = (c, x, y, w, h, top, rock, dark) => {
  c.fillStyle = rock; c.fill(P(`M${x - w / 2} ${y} C${x - w * 0.42} ${y + h * 0.5} ${x - w * 0.16} ${y + h * 0.62} ${x - w * 0.06} ${y + h} C${x + w * 0.08} ${y + h * 0.7} ${x + w * 0.4} ${y + h * 0.5} ${x + w / 2} ${y}Z`));
  c.fillStyle = dark; c.fill(P(`M${x + w * 0.06} ${y} C${x + w * 0.1} ${y + h * 0.5} ${x} ${y + h * 0.7} ${x - w * 0.06} ${y + h} C${x + w * 0.08} ${y + h * 0.7} ${x + w * 0.4} ${y + h * 0.5} ${x + w / 2} ${y}Z`));
  c.fillStyle = top; c.beginPath(); c.ellipse(x, y, w / 2, Math.max(5, w * 0.055), 0, 0, TAU); c.fill();
};
const house = (c, x, y, w, h, wall, roof, lit) => { c.fillStyle = wall; c.fillRect(x, y - h, w, h); c.fillStyle = roof; c.fill(P(`M${x - 4} ${y - h} L${x + w / 2} ${y - h - w * 0.55} L${x + w + 4} ${y - h}Z`)); c.fillStyle = lit; c.fillRect(x + w * 0.25, y - h * 0.65, w * 0.2, h * 0.28); c.fillRect(x + w * 0.6, y - h * 0.65, w * 0.2, h * 0.28); };
const gearAt = (c, x, y, r, col, n, rot) => { c.fillStyle = col; const p = new Path2D(); for (let i = 0; i < n; i++) for (const [k, q] of [[0, 0.84], [0.2, 1], [0.5, 1], [0.7, 0.84]]) { const a = (i + k) / n * TAU + (rot || 0); p[i || k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); } p.closePath(); p.moveTo(x + r * 0.45, y); p.arc(x, y, r * 0.45, 0, TAU, true); c.fill(p); };
const cloud = (c, x, y, w, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, w / 2, w * 0.07, 0, 0, TAU); c.ellipse(x - w * 0.16, y - w * 0.05, w * 0.2, w * 0.08, 0, 0, TAU); c.ellipse(x + w * 0.14, y - w * 0.06, w * 0.15, w * 0.07, 0, 0, TAU); c.fill(); };
const motes = (c, r, w, h, n, col, big) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const s = 0.8 + r() * (big || 1.8); c.globalAlpha = 0.3 + r() * 0.6; c.beginPath(); c.arc(r() * w, r() * h, s, 0, TAU); c.fill(); } c.globalAlpha = 1; };

const BG = {
  1(c, x) {
    const H = V.H; sky(c, [[0, '#0b3640'], [0.55, '#1b6a68'], [1, '#4f9c86']]);
    slide(c, strip('1m', 600, (c, r, w, h) => motes(c, r, w, h, 90, '#bfe9da')), x * 0.05, 0);
    slide(c, strip('1a', 420, (c, r) => { for (let i = 0; i < 6; i++) { const X = 130 + i * 270 + r() * 60, h = 190 + r() * 150; c.strokeStyle = '#2b7f79'; c.lineWidth = 34 - i % 3 * 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, 440); c.bezierCurveTo(X - 30, 420 - h, X + 130, 420 - h - 30, X + 170, 300); c.stroke(); } }), x * 0.14, H - 420);
    slide(c, strip('1b', 380, (c, r) => { for (let i = 0; i < 5; i++) { const X = 160 + i * 320, Y = 90 + r() * 130, W = 190 + r() * 90; isle(c, X, Y, W, 150, '#3c9a86', '#14525a', '#0e434c'); for (let k = 0; k < 3; k++) house(c, X - W * 0.3 + k * W * 0.2, Y, 26 + r() * 10, 26 + r() * 20, '#1c6265', '#0e434c', i % 2 ? '#ffd98a' : '#14525a'); } }), x * 0.32, H * 0.36);
    slide(c, strip('1c', 190, (c, r) => { c.fillStyle = '#082a33'; for (let i = 0; i < 8; i++) { const X = i * 200 + r() * 50, h = 60 + r() * 90; c.fill(P(`M${X - 120} 200 C${X - 60} ${190 - h} ${X - 10} ${170 - h} ${X + 20} ${180 - h} C${X + 60} ${200 - h} ${X + 90} 150 ${X + 150} 200Z`)); } }), x * 0.75, H - 180);
  },
  2(c, x, t) {
    const H = V.H; sky(c, [[0, '#8a4a12'], [0.5, '#cf8a25'], [1, '#f2c35e']]);
    [[0.2, 0.3, 170, 0.05], [0.72, 0.72, 230, -0.035], [1.02, 0.16, 130, 0.07]].forEach(([fx, fy, r, w], i) => { const span = V.W + r * 2, X = ((fx * V.W - x * 0.06 + r) % span + span) % span - r; gearAt(c, X, fy * H, r, '#b8741d', 16 + i * 2, t * w); });
    slide(c, strip('2a', 600, (c, r) => { c.strokeStyle = '#9c5d16'; c.lineWidth = 7; for (let i = 0; i < 9; i++) { const X = 60 + i * 178, L = 130 + r() * 260; for (let y = 0; y < L; y += 20) { c.beginPath(); c.ellipse(X, y, 6, 11, 0, 0, TAU); c.stroke(); } gearAt(c, X, L + 24, 34 + r() * 22, '#9c5d16', 10); } }), x * 0.3, 0);
    slide(c, strip('2b', 200, (c, r) => { for (let i = 0; i < 9; i++) gearAt(c, 60 + i * 180 + r() * 50, 165 + r() * 30, 80 + r() * 50, '#5b2f10', 14, r()); }), x * 0.75, H - 170);
  },
  3(c, x, t) {
    const X = V.W / 2, Y = V.H / 2; sky(c, [[0, '#3a0d26'], [0.6, '#7c2440'], [1, '#b8485a']]);
    [[420, .06], [310, .07], [205, .09]].forEach(([r, a]) => dot(c, X, Y, r + Math.sin(t) * 6, `rgba(255,200,150,${a})`));
    slide(c, strip('3m', 600, (c, r, w, h) => motes(c, r, w, h, 110, '#ffc9bd')), t * 4, 0);
    slide(c, strip('3a', 250, (c, r) => { for (let i = 0; i < 34; i++) { const X = i * 47 + r() * 14, h = 50 + r() * 130; house(c, X, 260, 34 + r() * 16, h, '#561730', '#3f0f24', r() > 0.4 ? '#ffb86b' : '#6d2440'); } }), t * 3, V.H - 235);
    slide(c, strip('3b', 150, (c, r) => { for (let i = 0; i < 24; i++) { const X = i * 67 + r() * 14, h = 30 + r() * 80; house(c, X, 160, 50 + r() * 16, h, '#2f0a1c', '#230615', r() > 0.5 ? '#ffce80' : '#4a1228'); } }), t * 7, V.H - 130);
  },
  4(c, x, t) {
    const H = V.H; sky(c, [[0, '#122c38'], [0.6, '#1c4a55'], [1, '#0d2029']]);
    slide(c, strip('4a', 600, (c, r) => { for (let i = 0; i < 7; i++) { const X = 110 + i * 230, Y = 80 + r() * 300, s = 30 + r() * 34; c.fillStyle = '#2c6b73'; c.fill(P(`M${X - s} ${Y} C${X - s} ${Y - s * 1.4} ${X + s} ${Y - s * 1.4} ${X + s} ${Y} C${X + s / 2} ${Y + 10} ${X - s / 2} ${Y + 10} ${X - s} ${Y}Z`)); c.strokeStyle = '#2c6b73'; c.lineWidth = 3; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(X + k * s * 0.35, Y); c.bezierCurveTo(X + k * 16 + 16, Y + 50, X + k * 16 - 16, Y + 90, X + k * 18, Y + 130 + r() * 60); c.stroke(); } } }), x * 0.2, H - 600);
    slide(c, strip('4b', 300, (c, r) => { for (let i = 0; i < 9; i++) { const X = i * 178 + r() * 50, h = 120 + r() * 130; c.fillStyle = '#0c1a22'; c.fill(P(`M${X - 70} 300 C${X - 30} ${290 - h * 0.4} ${X - 26} ${300 - h} ${X} ${290 - h} C${X + 22} ${300 - h} ${X + 30} ${290 - h * 0.4} ${X + 80} 300Z`)); } }), x * 0.6, H - 280);
    slide(c, strip('4c', 200, (c, r) => { c.fillStyle = '#0c1a22'; for (let i = 0; i < 9; i++) { const X = i * 178 + 80 + r() * 50, h = 60 + r() * 100; c.fill(P(`M${X - 60} 0 C${X - 20} ${h * 0.5} ${X - 10} ${h} ${X} ${h} C${X + 12} ${h} ${X + 24} ${h * 0.5} ${X + 70} 0Z`)); } }), x * 0.6, 0);
  },
  5(c, x) {
    const H = V.H; sky(c, [[0, '#f7a98b'], [0.5, '#ffd3ad'], [1, '#fff0d8']]);
    slide(c, strip('5a', 420, (c, r) => { for (let i = 0; i < 6; i++) isle(c, 130 + i * 268, 130 + r() * 190, 150 + r() * 100, 110, '#e9a791', '#dd9486', '#cf8580'); }), x * 0.1, H * 0.2);
    slide(c, strip('5b', 560, (c, r) => { for (let i = 0; i < 9; i++) cloud(c, 90 + i * 180, 60 + r() * 440, 210 + r() * 170, '#ffeedb'); }), x * 0.25, H - 580);
    slide(c, strip('5c', 220, (c, r) => { for (let i = 0; i < 10; i++) cloud(c, 80 + i * 164, 120 + r() * 60, 300 + r() * 140, '#fffaf0'); c.fillStyle = '#fffaf0'; c.fillRect(0, 170, 1600, 60); }), x * 0.6, H - 150);
  },
  6(c, x) {
    const H = V.H; c.fillStyle = '#f1e5ca'; c.fillRect(0, 0, V.W, H);
    c.strokeStyle = '#a9c9c6'; c.lineWidth = 1.5; c.beginPath(); for (let y = 24; y < H; y += 30) { c.moveTo(0, y); c.lineTo(V.W, y); } c.stroke();
    slide(c, strip('6a', 820, (c, r) => { c.fillStyle = '#d8c59d'; c.font = '600 26px Georgia,serif'; for (let i = 0; i < 9; i++) for (let y = 46; y < 820; y += 30) if (r() > 0.25) c.fillText(String(Math.floor(r() * 99999)), 40 + i * 176 + r() * 8, y); c.fillStyle = '#e39a8c'; c.fillRect(150, 0, 3, 820); c.fillRect(950, 0, 3, 820); }), x * 0.3, 0);
    slide(c, strip('6b', 260, (c, r) => { for (let i = 0; i < 14; i++) { const X = i * 116, n = 3 + Math.floor(r() * 7); for (let k = 0; k < n; k++) { c.fillStyle = ['#b98b6a', '#c99f74', '#a87a62', '#8f6a5c'][Math.floor(r() * 4)]; c.fillRect(X + r() * 12, 260 - k * 24 - 22, 96, 20); c.fillStyle = '#f1e5ca'; c.fillRect(X + 20, 260 - k * 24 - 16, 24, 8); } } }), x * 0.75, H - 240);
  },
};
