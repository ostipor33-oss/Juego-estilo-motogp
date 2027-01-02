'use strict';
/* All sound is synthesised here: effects and an original generative score. */
const AU = {
  ac: null, music: null, fx: null, song: null, step: 0, nextT: 0, heat: 0,
  wake() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try {
      const ac = this.ac = new C();
      const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      this.music = ac.createGain(); this.fx = ac.createGain();
      this.music.connect(comp); this.fx.connect(comp);
      const d = ac.createDelay(1); d.delayTime.value = 0.31; const fb = ac.createGain(); fb.gain.value = 0.34; const wet = ac.createGain(); wet.gain.value = 0.3;
      this.send = ac.createGain(); this.send.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(this.music);
      const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), ch = n.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      this.noise = n; this.vol();
    } catch (e) { this.ac = null; }
  },
  vol() { if (!this.ac) return; this.music.gain.value = Math.pow(SAVE.music / 10, 1.6) * 0.55; this.fx.gain.value = Math.pow(SAVE.sound / 10, 1.6) * 0.7; },
  tone(f, t, len, type, vol, to, out) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out || this.fx); o.start(t); o.stop(t + len + 0.02); return g;
  },
  hiss(t, len, vol, f, q, type, to, out) {
    const ac = this.ac, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; s.loop = true; b.type = type || 'bandpass'; b.frequency.setValueAtTime(f, t); b.Q.value = q || 1;
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b); b.connect(g); g.connect(out || this.fx); s.start(t, Math.random() * 0.8); s.stop(t + len + 0.02);
  },
  last: {},
  play(name) {
    if (!this.ac || !SAVE.sound || this.ac.state !== 'running') return;
    const t = this.ac.currentTime;
    if (t - (this.last[name] || 0) < (name === 'hit' ? 0.05 : 0.03)) return;
    this.last[name] = t;
    const T = (...a) => this.tone(...a), H = (...a) => this.hiss(...a);
    switch (name) {
      case 'bell': T(880, t, 0.16, 'triangle', 0.16, 660); T(1320, t, 0.1, 'sine', 0.07); H(t, 0.05, 0.12, 1800, 1); break;
      case 'hail': for (let i = 0; i < 3; i++) H(t + i * 0.018, 0.07, 0.22, 2600 - i * 500, 2); T(240, t, 0.1, 'square', 0.07, 110); break;
      case 'harpoon': T(180, t, 0.3, 'sawtooth', 0.14, 60); H(t, 0.24, 0.22, 4200, 3, 'bandpass', 500); break;
      case 'comet': T(330, t, 0.24, 'triangle', 0.16, 720); H(t, 0.16, 0.08, 900, 1); break;
      case 'tempest': H(t, 0.13, 0.26, 5200, 5, 'bandpass', 1400); T(1500, t, 0.09, 'sawtooth', 0.05, 300); break;
      case 'charge': T(220, t, 0.55, 'sine', 0.1, 880); break;
      case 'sunrise': T(440, t, 0.6, 'triangle', 0.2, 330); T(554, t, 0.6, 'triangle', 0.14, 415); T(659, t, 0.6, 'sine', 0.14, 494); H(t, 0.45, 0.16, 1200, 0.6); break;
      case 'hit': H(t, 0.05, 0.14, 2200, 2); break;
      case 'ping': T(1900, t, 0.12, 'sine', 0.09, 1700); break;
      case 'pop': H(t, 0.2, 0.3, 1400, 0.8, 'lowpass', 200); T(170, t, 0.16, 'triangle', 0.2, 60); break;
      case 'boom': H(t, 0.75, 0.55, 900, 0.5, 'lowpass', 60); T(110, t, 0.6, 'sine', 0.4, 32); break;
      case 'hurt': T(190, t, 0.35, 'sawtooth', 0.2, 70); H(t, 0.25, 0.3, 700, 0.8, 'lowpass', 120); break;
      case 'spark': T(pick([1046, 1174, 1318, 1568]), t, 0.1, 'sine', 0.07); break;
      case 'heal': [523, 659, 784].forEach((f, i) => T(f, t + i * 0.07, 0.2, 'triangle', 0.12)); break;
      case 'flare': H(t, 0.9, 0.4, 300, 0.6, 'bandpass', 5000); T(220, t, 0.9, 'triangle', 0.2, 1320); break;
      case 'ink': T(260, t, 0.12, 'sine', 0.07, 130); break;
      case 'warn': T(415, t, 0.14, 'square', 0.06); T(311, t + 0.16, 0.18, 'square', 0.06); break;
      case 'light': [392, 587, 880].forEach((f, i) => T(f, t + i * 0.05, 0.4, 'sine', 0.1)); break;
      case 'jump': T(300, t, 0.13, 'triangle', 0.08, 520); break;
      case 'jump2': T(420, t, 0.16, 'triangle', 0.09, 820); H(t, 0.1, 0.05, 3000, 1); break;
      case 'swish': H(t, 0.13, 0.13, 900, 2, 'bandpass', 3200); break;
      case 'thud': T(95, t, 0.2, 'sine', 0.3, 38); H(t, 0.14, 0.2, 420, 0.7, 'lowpass', 90); break;
      case 'knock': T(rand(300, 380), t, 0.07, 'square', 0.06, 190); H(t, 0.05, 0.16, 1500, 2); break;
      case 'smash': H(t, 0.22, 0.34, 1900, 0.8, 'bandpass', 500); T(rand(190, 240), t, 0.1, 'triangle', 0.16, 80); for (let i = 0; i < 4; i++) T(rand(500, 1100), t + 0.04 + i * 0.035, 0.05, 'square', 0.03, 300); break;
      case 'clink': for (let i = 0; i < 4; i++) T(rand(1400, 2600), t + i * 0.03, 0.1, 'sine', 0.06); H(t, 0.12, 0.2, 4200, 1.4); break;
      case 'tap': T(rand(520, 900), t, 0.04, 'square', 0.035, 320); H(t, 0.03, 0.08, 2400, 2); break;
      case 'build': [392, 494, 587, 784].forEach((f, i) => { T(f, t + i * 0.06, 0.16, 'triangle', 0.13); H(t + i * 0.06, 0.03, 0.14, 2200, 2); }); break;
      case 'stampy': T(150, t, 0.1, 'square', 0.09, 70); H(t, 0.06, 0.2, 800, 1); break;
      case 'no': T(220, t, 0.1, 'square', 0.05); T(175, t + 0.11, 0.14, 'square', 0.05); break;
      case 'rope': H(t, 0.3, 0.16, 1200, 3, 'bandpass', 3600); T(240, t, 0.3, 'triangle', 0.07, 620); break;
      case 'cannon': H(t, 0.5, 0.5, 1100, 0.6, 'lowpass', 70); T(140, t, 0.42, 'sine', 0.42, 36); T(880, t, 0.5, 'sine', 0.05, 660); break;
      case 'door': T(70, t, 0.7, 'sawtooth', 0.08, 50); H(t, 0.7, 0.16, 300, 1, 'lowpass', 120); break;
      case 'ui': T(660, t, 0.07, 'triangle', 0.09, 880); break;
      case 'blip': T(rand(300, 420), t, 0.04, 'triangle', 0.05); break;
      case 'rise': [261, 392, 523, 784, 1046].forEach((f, i) => T(f, t + i * 0.12, 1.2, 'sine', 0.14)); H(t, 1.4, 0.1, 500, 0.5, 'bandpass', 6000); break;
    }
  },
  /* Each song: tempo, root, a scale, chord roots by bar, and which parts play. */
  songs: {
    title: { bpm: 72, root: 50, scale: [0, 2, 3, 7, 9], bars: [0, -4, 3, -2], pad: 1, harp: 1 },
    c1: { bpm: 118, root: 50, scale: [0, 2, 3, 5, 7, 9], bars: [0, 0, 5, 3], pad: 1, harp: 1, bass: 1, drum: 1 },
    c2: { bpm: 126, root: 53, scale: [0, 2, 4, 6, 7, 11], bars: [0, 2, 0, -1], harp: 2, bass: 2, drum: 2, tick: 1 },
    c3: { bpm: 108, root: 48, scale: [0, 1, 5, 7, 8], bars: [0, 1, 0, -4], pad: 1, bass: 1, drum: 3, harp: 1 },
    c4: { bpm: 84, root: 45, scale: [0, 3, 5, 6, 10], bars: [0, -2, 0, 1], pad: 2, harp: 1, bass: 1 },
    c5: { bpm: 122, root: 55, scale: [0, 2, 4, 7, 9], bars: [0, 5, -3, 7], pad: 1, harp: 2, bass: 2, drum: 1 },
    c6: { bpm: 134, root: 46, scale: [0, 2, 3, 6, 7, 10], bars: [0, 1, -4, 3], pad: 1, harp: 2, bass: 2, drum: 2, tick: 1 },
    boss: { bpm: 142, root: 45, scale: [0, 1, 3, 7, 8], bars: [0, 0, 1, -2], bass: 2, drum: 3, harp: 2, pad: 1 },
    finale: { bpm: 80, root: 55, scale: [0, 2, 4, 7, 11], bars: [0, 5, -3, 4], pad: 2, harp: 2 },
  },
  setSong(n) { if (this.song !== n) { this.song = n; this.step = 0; if (this.ac) this.nextT = this.ac.currentTime + 0.1; } },
  tick() {
    const ac = this.ac; if (!ac || ac.state !== 'running' || !this.song || !SAVE.music) return;
    const S = this.songs[this.song], st = 60 / S.bpm / 4;
    if (this.nextT < ac.currentTime - 0.5) this.nextT = ac.currentTime + 0.05;
    while (this.nextT < ac.currentTime + 0.16) { this.beat(S, this.step, this.nextT, st); this.step++; this.nextT += st; }
  },
  beat(S, i, t, st) {
    const hz = m => 440 * Math.pow(2, (m - 69) / 12), b = i % 16, bar = Math.floor(i / 16), root = S.root + S.bars[bar % S.bars.length], out = this.music;
    const note = (d, o) => { const n = S.scale.length, k = ((d % n) + n) % n; return S.root + S.scale[k] + 12 * (Math.floor(d / n) + o); };
    if (S.pad && b === 0) [0, 7, S.pad > 1 ? 16 : 12].forEach((iv, j) => {
      const len = st * 16, o = ac => { const g = this.ac.createGain(), f = this.ac.createBiquadFilter(), os = this.ac.createOscillator(); os.type = 'sawtooth'; os.frequency.value = hz(root + iv) * (1 + (j - 1) * 0.002); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(720, t + len * 0.5); f.frequency.linearRampToValueAtTime(260, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + len * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + len * 1.05); os.connect(f); f.connect(g); g.connect(out); g.connect(this.send); os.start(t); os.stop(t + len * 1.1); };
      o();
    });
    if (S.harp) {
      /* a slow seeded walk, so each song has a tune of its own that returns every 8 bars */
      const seed = (i % 128) * 7 + S.root * 13 + Math.floor((i % 128) / 32) * 5, on = S.harp > 1 ? b % 2 === 0 : b % 4 === 0 || b === 10;
      if (on && (seed * 2654435761 >>> 28) > 3) {
        const d = ((seed * 1103515245 + 12345) >>> 16) % 7, g = this.tone(hz(note(d, 1) + S.bars[bar % S.bars.length] * 0), t, 0.5, 'triangle', 0.075, 0, out); g.connect(this.send);
      }
    }
    if (S.bass) {
      const hit = S.bass > 1 ? b % 4 === 0 || b === 6 || b === 14 : b === 0 || b === 8 || b === 11;
      if (hit) this.tone(hz(root - 12 + (b === 14 ? 7 : 0)), t, st * 2.4, 'triangle', 0.2, 0, out);
    }
    if (S.drum) {
      if (b === 0 || b === 8 || (S.drum > 1 && b === 10) || (S.drum > 2 && b === 6)) this.tone(120, t, 0.16, 'sine', 0.34, 38, out);
      if (b === 4 || b === 12) this.hiss(t, 0.13, 0.13, 1700, 0.8, 'bandpass', 900, out);
      if (S.drum > 1 ? b % 2 === 0 : b % 4 === 2) this.hiss(t, 0.035, 0.05, 7800, 1, 'highpass', 0, out);
    }
    if (S.tick && b % 4 === 0) this.tone(b % 8 ? 1900 : 1500, t, 0.03, 'square', 0.022, 0, out);
  },
};
