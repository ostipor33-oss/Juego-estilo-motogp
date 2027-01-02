'use strict';
/* Real-looking surfaces, computed at load: each has colour, bumps and shine made from noise. */
const T3 = THREE;
function field(N, px, py, oct, seed, gain) {
  const h = new Float32Array(N * N); let amp = 1, tot = 0, s = seed * 7919 + 17; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let o = 0; o < oct; o++) {
    const X = px << o, Y = py << o, L = new Float32Array(X * Y); for (let i = 0; i < L.length; i++) L[i] = r();
    for (let y = 0; y < N; y++) { const fy = y / N * Y, y0 = Math.floor(fy), y1 = (y0 + 1) % Y, ty = ease(fy - y0); for (let x = 0; x < N; x++) { const fx = x / N * X, x0 = Math.floor(fx), x1 = (x0 + 1) % X, tx = ease(fx - x0); h[y * N + x] += amp * lerp(lerp(L[y0 * X + x0], L[y0 * X + x1], tx), lerp(L[y1 * X + x0], L[y1 * X + x1], tx), ty); } }
    tot += amp; amp *= gain || 0.5;
  }
  for (let i = 0; i < h.length; i++) h[i] /= tot; return h;
}
const hex = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function canvasTex(N, fn, srgb) { const cn = document.createElement('canvas'); cn.width = cn.height = N; const c = cn.getContext('2d'), im = c.createImageData(N, N); for (let i = 0; i < N * N; i++) { const p = fn(i, i % N, (i / N) | 0); im.data[i * 4] = p[0]; im.data[i * 4 + 1] = p[1]; im.data[i * 4 + 2] = p[2]; im.data[i * 4 + 3] = 255; } c.putImageData(im, 0, 0); return texOf(cn, srgb); }
function texOf(cn, srgb) { const t = new T3.CanvasTexture(cn); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = T3.SRGBColorSpace; return t; }
function surface(N, H, col, rough, k) {
  const at = (x, y) => H[((y + N) % N) * N + (x + N) % N];
  return { map: canvasTex(N, col, true), roughnessMap: canvasTex(N, i => { const v = clamp(rough(i), 0, 1) * 255; return [v, v, 255]; }), normalMap: canvasTex(N, (i, x, y) => { const dx = (at(x - 1, y) - at(x + 1, y)) * k, dy = (at(x, y - 1) - at(x, y + 1)) * k, l = Math.hypot(dx, dy, 1); return [(dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255]; }) };
}
const SURF = {};
const SURFACES = {
  planks() { const N = 512, g = field(N, 4, 48, 3, 3), k = field(N, 3, 3, 4, 5), H = new Float32Array(N * N), id = new Float32Array(N * N); for (let y = 0; y < N; y++) { const p = Math.floor(y / 64), e = Math.min(y % 64, 63 - y % 64); for (let x = 0; x < N; x++) { const i = y * N + x, j = Math.abs(((x + p * 197) % N) - 256) < 2; id[i] = (p * 37 % 11) / 11; H[i] = (e < 2 || j ? 0 : 0.6 + Math.min(e, 6) * 0.03) + g[i] * 0.3; } } return surface(N, H, i => mix3(mix3([92, 62, 40], [176, 132, 90], g[i] * 0.9 + id[i] * 0.35 - 0.1), [60, 42, 30], H[i] < 0.35 ? 0.85 : clamp(k[i] - 0.55, 0, 1) * 1.2), i => 0.62 + g[i] * 0.3, 3); },
  wood() { const N = 256, g = field(N, 2, 24, 4, 11); return surface(N, g, i => mix3([196, 176, 150], [255, 250, 240], clamp(g[i] * 1.5 - 0.2, 0, 1)), i => 0.42 + g[i] * 0.25, 1.1); },
  paint() { const N = 256, g = field(N, 6, 6, 5, 21), f = field(N, 24, 24, 2, 23); return surface(N, f, i => { const c = g[i] > 0.66 ? clamp((g[i] - 0.66) * 14, 0, 1) : 0; return mix3([240, 240, 240].map(v => v * (0.86 + g[i] * 0.2)), [150, 138, 125], c * 0.5); }, i => 0.38 + g[i] * 0.3, 0.5); },
  metal() { const N = 256, g = field(N, 5, 5, 5, 31), s = field(N, 2, 96, 2, 33); return surface(N, s, i => mix3([190, 176, 160], [255, 255, 255], clamp(g[i] * 1.5 - 0.15, 0, 1)), i => 0.2 + g[i] * 0.34 + s[i] * 0.1, 0.5); },
  stone() { const N = 512, g = field(N, 8, 8, 5, 41), H = new Float32Array(N * N), id = new Float32Array(N * N); for (let y = 0; y < N; y++) { const row = Math.floor(y / 64); for (let x = 0; x < N; x++) { const i = y * N + x, X = (x + (row % 2) * 64) % N, cx = X % 128, e = Math.min(cx, 127 - cx, y % 64, 63 - y % 64) + (g[i] - 0.5) * 9; id[i] = ((row * 5 + Math.floor(X / 128) * 7) % 9) / 9; H[i] = clamp(e / 6, 0, 1) * 0.7 + g[i] * 0.5; } } return surface(N, H, i => mix3([88, 84, 80], mix3([176, 168, 156], [206, 194, 176], id[i]), clamp(H[i] * 1.25 - 0.25, 0, 1)), i => 0.72 + g[i] * 0.25, 4); },
  rock() { const N = 512, a = field(N, 4, 6, 6, 51, 0.55), H = a.map(v => 1 - Math.abs(v * 2 - 1)); return surface(N, H, i => mix3([92, 84, 78], [186, 172, 154], clamp(a[i] * 1.7 - 0.35, 0, 1)), i => 0.78 + a[i] * 0.2, 6); },
  moss() { const N = 256, a = field(N, 12, 12, 4, 61), b = field(N, 3, 3, 3, 63); return surface(N, a, i => mix3([56, 74, 44], [126, 138, 78], a[i] * 0.8 + b[i] * 0.3), () => 0.95, 5); },
  paper() { const N = 256, a = field(N, 16, 16, 4, 71), b = field(N, 3, 3, 3, 73); return surface(N, a, i => { const v = 0.9 + a[i] * 0.1 - b[i] * 0.06; return [252 * v, 244 * v, 226 * v]; }, () => 0.9, 0.9); },
  ruled() { const N = 512, a = field(N, 16, 16, 4, 75); return surface(N, a, (i, x, y) => { const v = 0.92 + a[i] * 0.08; if (y % 64 < 3) return [140 * v, 178 * v, 186 * v]; if (x > 60 && x < 64) return [214 * v, 96 * v, 84 * v]; return [250 * v, 241 * v, 220 * v]; }, () => 0.88, 0.8); },
  cloth() { const N = 256, a = field(N, 6, 6, 4, 81), H = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = (((x >> 2) + (y >> 2)) % 2 ? Math.sin((x % 4) / 4 * Math.PI) : Math.sin((y % 4) / 4 * Math.PI)) * 0.6 + a[y * N + x] * 0.5; return surface(N, H, i => { const v = 0.72 + H[i] * 0.3; return [255 * v, 255 * v, 255 * v]; }, () => 0.94, 1.6); },
  leather() { const N = 256, a = field(N, 28, 28, 3, 91), b = field(N, 4, 4, 4, 93); return surface(N, a, i => { const v = 0.7 + b[i] * 0.42; return [255 * v, 250 * v, 245 * v]; }, i => 0.45 + b[i] * 0.3, 1.8); },
  smooth() { const N = 128, a = field(N, 4, 4, 3, 99); return surface(N, a, i => { const v = 0.94 + a[i] * 0.06; return [255 * v, 255 * v, 255 * v]; }, i => 0.5 + a[i] * 0.2, 0.25); },
};
const MATS = new Map();
/* mat('metal', 0xd9a441, {metalness:1}) gives a shared material */
function mat(name, color, o) {
  const key = name + (color || 0) + JSON.stringify(o || ''); let m = MATS.get(key); if (m) return m; if (!SURF[name]) SURF[name] = SURFACES[name]();
  m = new T3.MeshStandardMaterial(Object.assign({ color: color === undefined ? 0xffffff : color, roughness: 1, metalness: 0 }, SURF[name], o)); MATS.set(key, m); return m;
}
const brass = () => mat('metal', 0xe2ab4e, { metalness: 1, roughness: 0.95 }), brassD = () => mat('metal', 0x9a6a2c, { metalness: 1 }), steel = () => mat('metal', 0xb9c4cb, { metalness: 1 }), iron = () => mat('metal', 0x4d5560, { metalness: 0.9 }), gloss = () => mat('smooth', 0x0c0a10, { roughness: 0.22 }), wax = () => mat('smooth', 0xb3172c, { roughness: 0.7 }), ink = () => mat('smooth', 0x0a0d16, { roughness: 0.12 }), rubber = () => mat('smooth', 0x9c2030, { roughness: 1.3 });
const lit = (c, k) => { const key = 'lit' + c + (k || 1); let m = MATS.get(key); if (!m) { m = new T3.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k || 1, roughness: 0.5 }); MATS.set(key, m); } return m; };

/* ---- geometry ---- */
/* a box with rounded edges; texture size is in metres, grain runs along the longer side */
function rbox(w, h, d, r, tile, seg) {
  seg = seg || 1; r = Math.min(r === undefined ? 0.05 : r, w / 2, h / 2, d / 2); const s = seg * 2 + 1, e = 1 / s, k = tile || 2, bx = w / 2 - r, by = h / 2 - r, bz = d / 2 - r;
  const g = new T3.BoxGeometry(1, 1, 1, s, s, s).toNonIndexed(), P = g.attributes.position.array, Q = g.attributes.normal.array, U = g.attributes.uv.array, per = P.length / 6, t = v => Math.max(0, (Math.abs(v) * 2 - e) / (1 - e)) * Math.sign(v);
  for (let i = 0, j = 0; i < P.length; i += 3, j += 2) {
    /* corner steps become directions on a sphere, the middle stays flat */
    const sx = Math.sign(P[i]), sy = Math.sign(P[i + 1]), sz = Math.sign(P[i + 2]), nx = t(P[i]), ny = t(P[i + 1]), nz = t(P[i + 2]), l = Math.hypot(nx, ny, nz) || 1, f = Math.floor(i / per);
    Q[i] = nx / l; Q[i + 1] = ny / l; Q[i + 2] = nz / l; P[i] = bx * sx + r * Q[i]; P[i + 1] = by * sy + r * Q[i + 1]; P[i + 2] = bz * sz + r * Q[i + 2];
    const X = P[i] + w / 2, Y = P[i + 1] + h / 2, Z = P[i + 2] + d / 2; let a, b; if (f < 2) { a = Z; b = Y; if (h > d * 1.5) { a = Y; b = Z; } } else if (f < 4) { a = X; b = Z; if (d > w * 1.2) { a = Z; b = X; } } else { a = X; b = Y; if (h > w * 1.5) { a = Y; b = X; } } U[j] = a / k; U[j + 1] = b / k;
  }
  return g;
}
const uvs = (g, u, v) => { const a = g.attributes.uv.array; for (let i = 0; i < a.length; i += 2) { a[i] *= u; a[i + 1] *= v; } return g; };
const lathe = (pts, n) => new T3.LatheGeometry(pts.map(p => new T3.Vector2(p[0], p[1])), n || 28);
const ball = (r, n) => new T3.SphereGeometry(r, n || 20, Math.round((n || 20) * 0.7)), cyl = (a, b, h, n) => new T3.CylinderGeometry(a, b, h, n || 24), cap = (r, l, n) => new T3.CapsuleGeometry(r, l, 5, n || 14), tor = (r, t, arc, n) => new T3.TorusGeometry(r, t, 10, n || 28, arc || TAU);
const tube = (pts, r, n) => new T3.TubeGeometry(new T3.CatmullRomCurve3(pts.map(p => new T3.Vector3(...p))), n || 40, r, 8);
/* every shape made for a chapter is handed back to the graphics card when the next one starts;
   shapes still in use are simply uploaded again */
const GEO = new Set(), freeGeo = () => { for (const g of GEO) g.dispose(); GEO.clear(); };
function M(g, m, x, y, z, rx, ry, rz, sx, sy, sz) { GEO.add(g); const o = new T3.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); if (sx !== undefined) o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); o.castShadow = o.receiveShadow = true; return o; }
function mergeGeo(list) {
  let n = 0; const L = list.map(([g, mx]) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(mx); n += q.attributes.position.count; return q; }), p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2); let o = 0;
  for (const g of L) { p.set(g.attributes.position.array, o * 3); q.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) u.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const r = new T3.BufferGeometry(); r.setAttribute('position', new T3.BufferAttribute(p, 3)); r.setAttribute('normal', new T3.BufferAttribute(q, 3)); r.setAttribute('uv', new T3.BufferAttribute(u, 2)); return r;
}
/* join the meshes directly inside a group, one per material, so there is less to draw */
function bake(g) {
  const by = new Map(); for (const c of [...g.children]) if (c.isMesh && !c.userData.keep) { c.updateMatrix(); if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push([c.geometry, c.matrix.clone()]); g.remove(c); }
  for (const [m, l] of by) { const o = new T3.Mesh(mergeGeo(l), m); o.castShadow = o.receiveShadow = true; g.add(o); } return g;
}
/* lumpy rock: flat on top, tapering below */
function islandGeo(w, h, d, seed) {
  const g = new T3.SphereGeometry(1, 44, 30), p = g.attributes.position, n = (x, y, z) => Math.sin(x * 2.1 + seed) * Math.cos(z * 2.7 + seed * 2) * 0.5 + Math.sin(x * 5.3 + y * 4 + seed * 3) * Math.sin(z * 6.1 - y * 3) * 0.28 + Math.sin(x * 13 + seed) * Math.sin(y * 11) * Math.sin(z * 12) * 0.14;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + n(x, y, z) * 0.3; if (y > 0) { p.setXYZ(i, x * w / 2 * k, y * 0.35 + n(x * 2, 0, z * 2) * 0.16, z * d / 2 * k); } else { const q = Math.pow(1 + y, 0.5) * 0.25 + 0.75, t = 1 - Math.pow(-y, 1.4) * 0.35; p.setXYZ(i, x * w / 2 * k * q * t, y * h * k, z * d / 2 * k * q * t); } }
  g.computeVertexNormals(); return uvs(g, w / 3, h / 2);
}
