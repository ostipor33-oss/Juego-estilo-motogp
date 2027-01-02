'use strict';
/* Renderer, sky, light, camera lens and particles. */
const E = { r: null, scene: null, cam: null, level: 3, slow: 0, fast: 0, lamps: [], shake: 0, time: 0 };
const THEMES = {
  0: { top: 0x0a1030, mid: 0x5b4379, low: 0xf19a63, glow: 0xffc890, sun: [-0.55, 0.42, 0.6], sunC: 0xffd0a0, sunI: 3.2, hs: 0x93a4e6, hg: 0x6a4638, hi: 0.9, fog: 0x8d6377, fd: 0.011, stars: 0.7, cloud: 0.6, exp: 1.05 },
  1: { top: 0x0d1638, mid: 0x6a4a80, low: 0xf7a368, glow: 0xffcf95, sun: [-0.6, 0.45, 0.55], sunC: 0xffcf9c, sunI: 3.4, hs: 0x9aabec, hg: 0x70493a, hi: 0.95, fog: 0x946a78, fd: 0.011, stars: 0.6, cloud: 0.7, exp: 1.05 },
  2: { top: 0x0f4a63, mid: 0x4fa3a0, low: 0xf6dfa4, glow: 0xfff0c0, sun: [0.5, 0.75, 0.5], sunC: 0xfff0cf, sunI: 3.5, hs: 0xb5e3e6, hg: 0x7c6038, hi: 1.0, fog: 0x93bfae, fd: 0.011, stars: 0, cloud: 0.8, exp: 0.95 },
  3: { top: 0x1a0e2c, mid: 0x7a2d4a, low: 0xff7a48, glow: 0xffb070, sun: [-0.7, 0.4, 0.45], sunC: 0xffb07c, sunI: 3.4, hs: 0xb08ad0, hg: 0x5c3430, hi: 0.9, fog: 0x8a4450, fd: 0.012, stars: 0.5, cloud: 0.9, exp: 1.05 },
  4: { top: 0x04060f, mid: 0x0b1a2e, low: 0x1c4a5e, glow: 0x3a8090, sun: [0.3, 0.8, 0.4], sunC: 0x8fc4e8, sunI: 0.95, hs: 0x4a78a2, hg: 0x141726, hi: 0.7, fog: 0x143a4c, fd: 0.022, stars: 0.3, cloud: 0.3, exp: 1.25 },
  5: { top: 0x2a6fb0, mid: 0x86bfe0, low: 0xfde6c4, glow: 0xfff3d6, sun: [-0.5, 0.7, 0.55], sunC: 0xfff0d6, sunI: 3.6, hs: 0xc4e0fa, hg: 0x8a735c, hi: 1.05, fog: 0xbcd6e4, fd: 0.008, stars: 0, cloud: 1, exp: 0.9 },
  6: { top: 0x0d1a16, mid: 0x28483c, low: 0x8a7a4c, glow: 0xe8c87c, sun: [0.45, 0.8, 0.5], sunC: 0xffe2a8, sunI: 3.0, hs: 0x9dbca6, hg: 0x5a4024, hi: 0.85, fog: 0x2c4236, fd: 0.014, stars: 0, cloud: 0.25, exp: 1.1 },
};
const SKYV = 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }';
const SKYF = `varying vec3 d; uniform vec3 top, mid, low, glow, sun; uniform float stars, cloud, t;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ float a = .5, v = 0.; for(int i = 0; i < 5; i++){ v += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
void main(){ vec3 v = normalize(d); float y = v.y; vec3 c = mix(low, mid, smoothstep(-.05, .28, y)); c = mix(c, top, smoothstep(.2, .85, y)); c = mix(c, low * .55, smoothstep(.0, -.5, y));
 float s = max(dot(v, normalize(sun)), 0.); c += glow * (pow(s, 6.) * .22 + pow(s, 60.) * .5 + pow(s, 900.) * 5.);
 vec3 q = vec3(v.x, v.y * 3.2, v.z) * 2.6 + vec3(t * .006, 0., 0.); float f = fb(q + fb(q * 1.7) * .9), m = smoothstep(.47, .78, f) * cloud; vec3 cc = mix(mid * .75, low * 1.05 + glow * pow(s, 3.) * .5, smoothstep(.4, .9, fb(q * 1.3 + sun * .5) + .18)); c = mix(c, cc, m * .8);
 vec3 g = floor(v * 190.); float st = step(.9975, h(g)) * smoothstep(.05, .5, y) * stars; c += st * (1. - m) * (.5 + .5 * sin(t * 2. + h(g + 3.) * 40.)) * 1.3;
 gl_FragColor = vec4(c, 1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function initEngine() {
  const cv = $('cv'), r = E.r = new T3.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFSoftShadowMap; r.toneMapping = T3.ACESFilmicToneMapping; r.info.autoReset = true;
  E.scene = new T3.Scene(); E.cam = new T3.PerspectiveCamera(34, 1.6, 0.5, 400); E.gpu2 = r.capabilities.isWebGL2;
  const u = E.skyU = { top: { value: new T3.Color() }, mid: { value: new T3.Color() }, low: { value: new T3.Color() }, glow: { value: new T3.Color() }, sun: { value: new T3.Vector3(0, 1, 0) }, stars: { value: 0 }, cloud: { value: 0 }, t: { value: 0 } };
  E.sky = new T3.Mesh(new T3.SphereGeometry(300, 40, 24), new T3.ShaderMaterial({ vertexShader: SKYV, fragmentShader: SKYF, uniforms: u, side: T3.BackSide, depthWrite: false, fog: false })); E.sky.frustumCulled = false; E.sky.renderOrder = -1; E.scene.add(E.sky);
  E.hemi = new T3.HemisphereLight(0xffffff, 0x444444, 1); E.scene.add(E.hemi);
  const s = E.sun = new T3.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.035; s.shadow.radius = 3; Object.assign(s.shadow.camera, { left: -21, right: 21, top: 17, bottom: -17, near: 1, far: 90 }); E.scene.add(s, s.target);
  for (let i = 0; i < 4; i++) { const p = new T3.PointLight(0xffb060, 0, 12, 1.6); E.scene.add(p); E.lamps.push(p); }
  E.fx = new T3.Group(); E.scene.add(E.fx); initParticles(); initPost(); addEventListener('resize', resize); E.level = startLevel(); applyQuality(); resize();
}
function startLevel() { const q = SAVE.quality; if (q === 'low') return 1; if (q === 'high') return 3; return matchMedia('(pointer: coarse)').matches ? 2 : 3; }
/* 0 and 1: no lens effects. 2: lens effects, small shadows. 3: everything. */
function applyQuality() {
  const q = E.level, dpr = window.devicePixelRatio || 1; E.r.setPixelRatio(Math.min(dpr, [0.7, 1, 1.25, 1.75][q])); E.post = q >= 2 && E.gpu2; const m = [1024, 1024, 1536, 2048][q], s = E.sun.shadow; if (s.mapSize.x !== m) { s.mapSize.set(m, m); if (s.map) { s.map.dispose(); s.map = null; } }
  const on = q > 0; if (E.r.shadowMap.enabled !== on) { E.r.shadowMap.enabled = on; E.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } if (E.w) resize();
}
function autoQuality(ms) { if (SAVE.quality !== 'auto') return; if (ms > 26) E.slow += ms / 16; else if (ms < 20) E.slow = Math.max(0, E.slow - 1.5); if (E.slow > 85 && E.level > 0) { E.level--; E.slow = 0; applyQuality(); } }
function resize() { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); E.w = w; E.h = h; E.r.setSize(w, h, false); E.cam.aspect = w / h; E.cam.updateProjectionMatrix(); sizePost(); document.body.classList.toggle('tall', h > w * 1.05); }
function setTheme(n) {
  const t = E.theme = THEMES[n], u = E.skyU; for (const k of ['top', 'mid', 'low', 'glow']) u[k].value.set(t[k]); u.sun.value.set(...t.sun).normalize(); u.stars.value = t.stars; u.cloud.value = t.cloud;
  E.hemi.color.set(t.hs); E.hemi.groundColor.set(t.hg); E.hemi.intensity = t.hi; E.sun.color.set(t.sunC); E.sun.intensity = t.sunI; E.scene.fog = new T3.FogExp2(t.fog, t.fd); E.r.toneMappingExposure = t.exp;
  /* reflections: the sky itself plus two bright softboxes, as in a photo studio */
  const s = new T3.Scene(), sk = E.sky.clone(); sk.scale.setScalar(0.1); s.add(sk); const box = (c, k, x, y, z, w, h) => { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshBasicMaterial({ color: new T3.Color(c).multiplyScalar(k), side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const dim = n === 4 ? 0.3 : 1; box(t.sunC, 7 * dim, -9, 8, 8, 7, 4); box(t.hs, 3.4 * dim, 10, 6, 5, 3, 9); box(t.glow, 2.4 * dim, 0, 2, -14, 16, 2);
  const pm = new T3.PMREMGenerator(E.r), rt = pm.fromScene(s, 0.02, 0.1, 100); if (E.env) E.env.dispose(); E.env = rt; E.scene.environment = rt.texture; pm.dispose(); E.scene.traverse(o => { if (o.material && o.material.envMapIntensity !== undefined) o.material.envMapIntensity = n === 4 ? 0.55 : 0.85; }); E.envK = n === 4 ? 0.55 : 0.85; for (const m of MATS.values()) m.envMapIntensity = E.envK;
}
function aimSun(x, y, z) { const t = E.skyU.sun.value, s = E.sun, g = 42 / s.shadow.mapSize.x; x = Math.round(x / g) * g; z = Math.round(z / g) * g; s.target.position.set(x, y, z); s.position.set(x + t.x * 45, y + t.y * 45, z + t.z * 45); s.target.updateMatrixWorld(); }

/* ---- lens: soft bloom, blur above and below as in a photo of a miniature, and a film curve ---- */
const FSV = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const PASS = {
  down: 'varying vec2 v; uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = texture2D(a, v).rgb * .4; c += texture2D(a, v + px * vec2(1,1)).rgb * .15 + texture2D(a, v + px * vec2(-1,1)).rgb * .15 + texture2D(a, v + px * vec2(1,-1)).rgb * .15 + texture2D(a, v + px * vec2(-1,-1)).rgb * .15; gl_FragColor = vec4(min(c, vec3(24.)), 1.); }',
  bright: 'varying vec2 v; uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = (texture2D(a, v + px).rgb + texture2D(a, v - px).rgb + texture2D(a, v + px * vec2(1,-1)).rgb + texture2D(a, v + px * vec2(-1,1)).rgb) * .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.1, 2.6, l), 1.); }',
  blur: 'varying vec2 v; uniform sampler2D a; uniform vec2 px; void main(){ vec3 c = texture2D(a, v).rgb * .227; c += (texture2D(a, v + px * 1.385).rgb + texture2D(a, v - px * 1.385).rgb) * .316; c += (texture2D(a, v + px * 3.23).rgb + texture2D(a, v - px * 3.23).rgb) * .0703; gl_FragColor = vec4(c, 1.); }',
  mix: `varying vec2 v; uniform sampler2D a, soft, bloom, bloom2; uniform float exposure, tilt, t, flash, focus; 
vec3 aces(vec3 c){ mat3 A = mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c = A * (c * exposure / .6); c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(B * c, 0., 1.); }
void main(){ float k = smoothstep(.27, .62, abs(v.y - focus)) * tilt; vec3 c = mix(texture2D(a, v).rgb, texture2D(soft, v).rgb, k); c += texture2D(bloom, v).rgb * .5 + texture2D(bloom2, v).rgb * .55; vec2 q = v - .5; c *= 1. - dot(q, q) * .75; c = aces(c + flash); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0031308)), vec3(1./2.4)) - .055, step(.0031308, c)); c += (fract(sin(dot(v * 917. + t, vec2(12.9898, 78.233))) * 43758.5) - .5) * .018; gl_FragColor = vec4(c, 1.); }` };
const P = {};
function initPost() {
  P.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); P.sc = new T3.Scene(); P.q = new T3.Mesh(new T3.PlaneGeometry(2, 2)); P.q.frustumCulled = false; P.sc.add(P.q); P.flash = 0;
  const mk = (f, x) => new T3.ShaderMaterial({ vertexShader: FSV, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.assign({ a: { value: null }, px: { value: new T3.Vector2() } }, x) });
  P.down = mk(PASS.down); P.bright = mk(PASS.bright); P.blur = mk(PASS.blur); P.mix = mk(PASS.mix, { soft: { value: null }, bloom: { value: null }, bloom2: { value: null }, exposure: { value: 1 }, tilt: { value: 1 }, t: { value: 0 }, flash: { value: 0 }, focus: { value: 0.47 } });
}
function sizePost() {
  for (const k of ['r0', 's1', 's2', 'b1', 'b2', 'c1', 'c2']) if (P[k]) { P[k].dispose(); P[k] = null; } if (!E.post) return;
  const d = E.r.getPixelRatio(), w = Math.round(E.w * d), h = Math.round(E.h * d), rt = (k, o) => new T3.WebGLRenderTarget(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), Object.assign({ type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, depthBuffer: false }, o));
  P.r0 = rt(1, { depthBuffer: true, samples: E.level > 2 ? 4 : 2 }); P.s1 = rt(3); P.s2 = rt(3); P.b1 = rt(4); P.b2 = rt(4); P.c1 = rt(12); P.c2 = rt(12);
}
function pass(m, from, to, x, y) { m.uniforms.a.value = from.texture; m.uniforms.px.value.set(x / from.width, y / from.height); P.q.material = m; E.r.setRenderTarget(to); E.r.render(P.sc, P.cam); }
function renderFrame() {
  E.sky.position.copy(E.cam.position); E.skyU.t.value = E.time; const r = E.r;
  if (!E.post) { r.setRenderTarget(null); r.render(E.scene, E.cam); return; }
  r.setRenderTarget(P.r0); r.render(E.scene, E.cam); pass(P.down, P.r0, P.s1, 1.5, 1.5); pass(P.blur, P.s1, P.s2, 1.2, 0); pass(P.blur, P.s2, P.s1, 0, 1.2); pass(P.bright, P.r0, P.b1, 1.5, 1.5); pass(P.blur, P.b1, P.b2, 1, 0); pass(P.blur, P.b2, P.b1, 0, 1); pass(P.down, P.b1, P.c1, 1, 1); pass(P.blur, P.c1, P.c2, 1.3, 0); pass(P.blur, P.c2, P.c1, 0, 1.3);
  const u = P.mix.uniforms; u.soft.value = P.s1.texture; u.bloom.value = P.b1.texture; u.bloom2.value = P.c1.texture; u.exposure.value = r.toneMappingExposure; u.t.value = E.time % 7; u.flash.value = P.flash; pass(P.mix, P.r0, null, 1, 1);
}

/* ---- particles: glowing and dusty points, and solid bits that bounce ---- */
const PT = { n: 700, i: 0, add: [], bits: [], m: null };
function initParticles() {
  const n = PT.n, g = new T3.BufferGeometry(); PT.pos = new Float32Array(n * 3); PT.col = new Float32Array(n * 4); PT.siz = new Float32Array(n); g.setAttribute('position', new T3.BufferAttribute(PT.pos, 3)); g.setAttribute('col', new T3.BufferAttribute(PT.col, 4)); g.setAttribute('siz', new T3.BufferAttribute(PT.siz, 1));
  PT.u = { k: { value: 500 } }; PT.pts = new T3.Points(g, new T3.ShaderMaterial({ uniforms: PT.u, transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec4 col; attribute float siz; varying vec4 c; uniform float k; void main(){ c = col; vec4 p = modelViewMatrix * vec4(position, 1.); gl_PointSize = siz * k / -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(0., 1. - d), 1.6); if (a < .004) discard; bool g = c.a < 0.; vec3 q = c.rgb * a * abs(c.a); gl_FragColor = vec4(q, g ? 0. : a * c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); PT.pts.frustumCulled = false; PT.pts.renderOrder = 5; E.fx.add(PT.pts);
  for (let i = 0; i < n; i++) PT.add.push({ l: 0 });
  PT.im = new T3.InstancedMesh(rbox(1, 1, 1, 0.12), mat('wood', 0xffffff), 260); PT.im.castShadow = PT.im.receiveShadow = true; PT.im.frustumCulled = false; PT.im.instanceMatrix.setUsage(T3.DynamicDrawUsage); for (let i = 0; i < 260; i++) { PT.bits.push({ l: 0 }); PT.im.setColorAt(i, new T3.Color(1, 1, 1)); } E.fx.add(PT.im); PT.bi = 0;
}
const COL = new T3.Color(), MX = new T3.Matrix4(), QT = new T3.Quaternion(), EU = new T3.Euler(), V1 = new T3.Vector3(), V2 = new T3.Vector3(), V3 = new T3.Vector3();
/* glow=true adds light; otherwise it is dust or smoke */
function puff(x, y, z, o) { if (G.headless) return; const p = PT.add[PT.i = (PT.i + 1) % PT.n]; COL.set(o.c === undefined ? 0xffffff : o.c); p.r = COL.r; p.g = COL.g; p.b = COL.b; p.x = x; p.y = y; p.z = z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.l = p.L = o.l || 0.6; p.s = o.s || 0.3; p.gs = o.grow || 0; p.a = o.a || 1; p.glow = !!o.glow; p.gr = o.g || 0; p.k = o.k || 1; }
function burst(x, y, z, n, o) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), u = rand(-0.3, 1), v = rand(0.3, 1) * (o.v || 3), q = Math.sqrt(1 - u * u); puff(x, y, z, Object.assign({}, o, { vx: Math.cos(a) * q * v, vy: u * v + (o.up || 0), vz: Math.sin(a) * q * v, l: (o.l || 0.6) * rand(0.6, 1.2), s: (o.s || 0.3) * rand(0.6, 1.3) })); } }
function bits(x, y, z, n, c, s, v) { if (G.headless) return; for (let i = 0; i < n; i++) { const k = PT.bi = (PT.bi + 1) % PT.bits.length, b = PT.bits[k], a = rand(0, TAU), q = rand(0.4, 1) * (v || 3.5); Object.assign(b, { x: x + rand(-0.3, 0.3), y: y + rand(-0.2, 0.4), z: z + rand(-0.3, 0.3), vx: Math.cos(a) * q, vy: rand(2, 6), vz: Math.sin(a) * q, rx: rand(0, 6), ry: rand(0, 6), wx: rand(-9, 9), wy: rand(-9, 9), l: rand(1.4, 2.4), w: (s || 0.16) * rand(0.6, 1.6), h: (s || 0.16) * rand(0.4, 1), d: (s || 0.16) * rand(0.6, 2.4), fl: y - 0.5 }); const g = groundAt(b.x, b.z, y + 1); b.fl = g > -50 ? g : -60; PT.im.setColorAt(k, COL.set(Array.isArray(c) ? pick(c) : c)); } PT.im.instanceColor.needsUpdate = true; }
function tickParticles(dt) {
  P.flash = Math.max(0, P.flash - dt * 1.8);
  let i = 0; for (const p of PT.add) { const j = i * 3, k = i * 4; if (p.l > 0) { p.l -= dt; p.vy -= p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const f = clamp(p.l / p.L, 0, 1); PT.pos[j] = p.x; PT.pos[j + 1] = p.y; PT.pos[j + 2] = p.z; PT.col[k] = p.r * p.k; PT.col[k + 1] = p.g * p.k; PT.col[k + 2] = p.b * p.k; PT.col[k + 3] = p.a * (f < 0.7 ? f / 0.7 : 1) * (p.glow ? -1 : 1); PT.siz[i] = Math.max(0, p.s + p.gs * (1 - f)); } else PT.siz[i] = 0; i++; }
  const at = PT.pts.geometry.attributes; at.position.needsUpdate = at.col.needsUpdate = at.siz.needsUpdate = true; PT.u.k.value = E.h * (E.post || true ? E.r.getPixelRatio() : 1) / Math.tan(E.cam.fov * Math.PI / 360) / 1;
  i = 0; for (const b of PT.bits) { if (b.l > 0) { b.l -= dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < b.fl + b.h / 2 && b.vy < 0 && b.y > b.fl - 0.6) { b.y = b.fl + b.h / 2; b.vy *= -0.35; b.vx *= 0.6; b.vz *= 0.6; b.wx *= 0.5; b.wy *= 0.5; } b.rx += b.wx * dt; b.ry += b.wy * dt; const f = Math.min(1, b.l * 2.5); MX.compose(V1.set(b.x, b.y, b.z), QT.setFromEuler(EU.set(b.rx, b.ry, 0)), V2.set(b.w * f, b.h * f, b.d * f)); } else MX.makeScale(0, 0, 0); PT.im.setMatrixAt(i++, MX); } PT.im.instanceMatrix.needsUpdate = true;
}
