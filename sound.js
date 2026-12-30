// The pet's voice: a live sci-fi engine played by its own movement. orb.js calls orbSound.move() on every
// frame with what the body is doing right then, so sound and motion cannot drift apart. No sound files, no internet.
(() => {
const LOUD = { Off: 0, Low: .22, Medium: .45, High: .9 };
// wave, pitch, detune (cents), res: filter ringing, vox: robot mouth, data: computer chatter, air: energy wind, metal, sub: deep body, wet/tail: space echo
const STYLES = {
  Hologram:  { wave: 'sawtooth', pitch: 1,   det: 11, res: 7,  vox: 0,   data: .55, air: .8,  metal: .35, sub: .6, wet: .38, tail: 1.6, dirt: 1.6, push: .6 },
  Droid:     { wave: 'square',   pitch: 1.9, det: 3,  res: 3,  vox: 1.1, data: 1,   air: .3,  metal: .6,  sub: .3, wet: .1,  tail: .5,  dirt: 2, push: .24 },
  Spaceship: { wave: 'sawtooth', pitch: .55, det: 17, res: 10, vox: 0,   data: .15, air: 1.5, metal: .8,  sub: 1.1, wet: .7, tail: 3.2, dirt: 2, push: .55 },
};
const TRIM = {'HologramCalm':1.0, 'DroidCalm':0.8, 'SpaceshipCalm':0.83, 'HologramHappy':0.49, 'DroidHappy':0.29, 'SpaceshipHappy':0.45, 'HologramLove':1.08, 'DroidLove':1.17, 'SpaceshipLove':0.96, 'HologramExcited':0.47, 'DroidExcited':0.32, 'SpaceshipExcited':0.36, 'HologramAngry':0.9, 'DroidAngry':1.0, 'SpaceshipAngry':0.85, 'HologramSad':0.59, 'DroidSad':0.24, 'SpaceshipSad':0.63, 'HologramScared':0.62, 'DroidScared':0.71, 'SpaceshipScared':0.4, 'HologramCurious':0.76, 'DroidCurious':0.88, 'SpaceshipCurious':0.6, 'HologramSleepy':1.7, 'DroidSleepy':1.18, 'SpaceshipSleepy':1.07};   // measured, so every emotion is equally loud
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
// What the movement does to the sound, per emotion. m = the body right now. f pitch, c brightness, g power, others as in STYLES
const FEEL = {
  Calm:    m => ({ f: 82 * (1 + .22 * m.y * 6), c: 380 + 900 * cl(.5 + m.y * 4), g: .4 + 1.6 * Math.abs(m.y), air: .12, sub: .4 }),
  Happy:   m => ({ f: 120 * Math.pow(2, 1.5 * m.hop), c: 350 + 3000 * m.hop * m.hop, g: .12 + .8 * m.hop, data: .25 * m.hop, air: .2 * m.hop }),
  Love:    m => ({ f: 98 * (1 + .12 * m.beat), c: 200 + 1700 * m.beat, g: .1 + .8 * m.beat, sub: 1.5 * m.beat, metal: .25 * m.beat }),
  Excited: m => ({ f: 190 * Math.pow(2, 2.6 * m.y + 1.2 * m.x), c: 1300 + 3400 * cl(.5 + m.x * 1.6), g: .55 + .3 * m.x, data: .8, air: .35 }),
  Angry:   m => ({ f: 55 * (1 + 1.1 * m.lunge - .3 * m.wind), c: 240 + 3600 * m.lunge + 500 * m.wind, g: .2 + .8 * m.lunge + .3 * m.wind, metal: .9 * m.lunge, sub: .5 + m.lunge, shake: .45, air: .5 * m.lunge }),
  Sad:     m => ({ f: 150 * Math.pow(2, m.x * 7), c: 420 + 700 * cl(.5 + m.x * 4), g: .5 + 1.5 * m.x, sub: .3, metal: .08 }),
  Scared:  m => ({ f: 230 * Math.pow(2, 1.7 * m.st + .5 * m.peek), c: 500 + 4200 * m.st + 900 * m.peek, g: .1 + .9 * m.st + .3 * m.peek, data: .5 * m.peek, shake: .7, air: .7 * m.st }),
  Curious: m => ({ f: 125 * Math.pow(2, 1.3 * m.ext + .25 * m.turn), c: 300 + 2300 * m.ext, g: .08 + .6 * m.ext + .35 * m.turn, data: .55 * m.ext, metal: .3 * m.turn, air: .1 }),
  Sleepy:  m => ({ f: 52 * (1 + .3 * m.breath), c: 160 + 420 * m.breath, g: .1 + .45 * m.breath, air: .75 * m.breath, sub: .5 * m.breath }),
};
function engine(x, style) {                                  // x: any audio context
  const s = STYLES[style], G = (v, to) => { const g = x.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const F = (type, f, q, to) => { const b = x.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const O = (type, f, to, det = 0) => { const o = x.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(); return o; };
  const out = G(0, x.destination), squash = x.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 5; squash.attack.value = .004; squash.release.value = .12; squash.connect(out);
  const len = Math.ceil(s.tail * x.sampleRate), ir = x.createBuffer(2, len, x.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += (Math.random() * 2 - 1 - lp) * (.75 - .6 * k); d[i] = lp * Math.pow(1 - k, 2.6); } }
  const rev = x.createConvolver(); rev.buffer = ir; rev.connect(G(s.wet, squash));
  const bus = G(s.push), dirt = x.createWaveShaper(), curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) curve[i] = Math.tanh((i / 512 - 1) * s.dirt) / Math.tanh(s.dirt); dirt.curve = curve;
  bus.connect(dirt); dirt.connect(squash); dirt.connect(rev);
  const pan = x.createStereoPanner(); pan.connect(bus);
  // body: three slightly different waves through a ringing filter, or a two-part robot mouth
  const body = G(0, pan), shakeG = G(1, body), low = F('lowpass', 300, s.res, G(s.vox ? .25 : .55, shakeG)), m1 = F('bandpass', 400, 7, G(s.vox * 1.3, shakeG)), m2 = F('bandpass', 1200, 9, G(s.vox, shakeG));
  const mix = G(.4); [low, m1, m2].forEach(n => mix.connect(n));
  const L = x.createStereoPanner(), R = x.createStereoPanner(); L.pan.value = -.7; R.pan.value = .7; L.connect(mix); R.connect(mix);
  const v = [O(s.wave, 80, mix), O(s.wave, 80, L, -s.det), O(s.wave, 80, R, s.det)], shakeD = G(0, shakeG.gain), shaker = O('sine', 27, shakeD);
  const subG = G(0, pan), sub = O('sine', 50, subG);
  const metG = G(0, pan), met = O('sine', 300, metG), metI = G(0, met.frequency), metM = O('sine', 160, metI);
  const datG = G(0, F('highpass', 900, .7, pan)), dat = O('square', 2000, datG);
  const nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const noise = to => { const n = x.createBufferSource(); n.buffer = nb; n.loop = true; n.connect(to); return n; };
  const airG = G(0, pan), air = F('bandpass', 600, 3.5, airG); noise(air).start();
  const set = (p, val, at, tc = .022) => p.setTargetAtTime(val, at, tc);
  let old = null;
  // one short hit, at the exact moment something happens
  function hit(kind, at, k = 1) {
    const e = (d, g, to = bus) => { const n = G(0, to); n.gain.setValueAtTime(g * k, at); n.gain.exponentialRampToValueAtTime(.0008, at + d); return n; };
    const one = (type, a, b, d, g, to) => { const o = x.createOscillator(); o.type = type; o.frequency.setValueAtTime(a * s.pitch, at); o.frequency.exponentialRampToValueAtTime(b * s.pitch, at + d); o.connect(e(d, g, to)); o.start(at); o.stop(at + d + .02); return o; };
    const puff = (a, b, d, g, q = 2) => { const f = F('bandpass', a, q, e(d, g)); f.frequency.setValueAtTime(a, at); f.frequency.exponentialRampToValueAtTime(b, at + d); const n = noise(f); n.start(at); n.stop(at + d + .02); };
    if (kind === 'land') { one('sine', 190, 42, .28, .9); puff(1800, 200, .16, .5); }
    if (kind === 'jab') { one('sawtooth', 1900, 60, .3, .5); one('sine', 150, 34, .45, 1); puff(5000, 260, .35, .9, 1.2); }
    if (kind === 'jump') { one('sawtooth', 260, 3000, .13, .35); puff(700, 6000, .16, .7); }
    if (kind === 'turn') { const f = F('bandpass', 1400, 8, bus); one('sawtooth', 150, 330, .1, .9, f); puff(3200, 2400, .035, .6, 6); }
    if (kind === 'blink') { puff(4200, 1500, .05, .35, 5); one('square', 420, 190, .045, .1); }
    if (kind === 'poke') { one('sawtooth', 3400, 120, .22, .3); one('sine', 240, 60, .3, .7); puff(2500, 7000, .25, .35); }
    if (kind === 'morph') { one('sawtooth', 70, 420, .55, .22); puff(300, 4800, .6, .9, 2.5); one('sine', 60, 36, .6, .7); }
    if (kind === 'warp') { one('sawtooth', 2600, 45, .4, .35); puff(6000, 180, .5, 1, 3); }
    if (kind === 'drip') { one('sine', 700, 1500, .07, .28); }
  }
  function move(m, at) {
    const q = { f: 80, c: 400, g: 0, air: 0, sub: 0, data: 0, metal: 0, shake: 0, ...FEEL[m.mood](m) }, sw = m.swirl, sp = m.speed;
    // changing shape, spinning and flying through the air bend the same engine
    const f = Math.max(28, q.f * s.pitch * Math.pow(2, .9 * sp + .7 * sw + .35 * m.spin)), c = cl(q.c * Math.pow(2, 1.5 * sp + 1.2 * sw), 90, 9000), loud = m.on;
    v.forEach(o => set(o.frequency, f, at)); set(low.frequency, c, at); set(m1.frequency, 260 + 700 * cl(c / 3000), at); set(m2.frequency, 800 + 1900 * cl(c / 3500), at);
    set(body.gain, cl(q.g + .5 * sp + .35 * sw, 0, 1.3), at); set(shakeD.gain, q.shake * .5, at); set(shakeG.gain, 1 - q.shake * .5, at);
    set(sub.frequency, cl(f / 2, 34, 95), at); set(subG.gain, (q.sub + .4 * sw) * s.sub * .55, at);
    set(met.frequency, f * 4.27, at); set(metM.frequency, f * 1.41, at); set(metI.gain, f * 5, at); set(metG.gain, (q.metal + .25 * m.spin) * s.metal * .3, at);
    set(air.frequency, cl(300 + c * .7 + 2600 * sp, 200, 8000), at); set(airG.gain, (q.air + 1.1 * sp + .8 * sw + .3 * m.spin) * s.air * .9, at);
    const chat = (q.data + .5 * sw) * s.data; dat.frequency.setValueAtTime([1200, 1500, 1800, 2400, 3000, 3600, 4800][Math.random() * 7 | 0] * (1 + .6 * cl(c / 4000)), at); set(datG.gain, Math.random() < .55 ? chat * .085 : 0, at, .003);
    set(pan.pan, cl(m.x * 1.6 + m.vx * .5, -.8, .8), at, .04);
    set(out.gain, loud * (TRIM[style + m.mood] || 1), at, loud ? .03 : .25);
    if (loud) for (const [kind, k] of m.hits) hit(kind, at, k);
  }
  return { move, out };
}
let ctx = null, eng = null, using = '', cfg = { v: 'Medium', s: 'Hologram' }, hold = 0, quietAt = 0, hits = [];
const awake = secs => { hold = Math.max(hold, performance.now() + secs * 1000); };
function move(m) {
  const n = performance.now(), on = LOUD[cfg.v] && (m.stay || m.speed > .05 || n < hold); m.hits = hits.splice(0).concat(m.hits);
  if (on) quietAt = n + 400 + 3500; else if (!ctx || n > quietAt) { if (ctx && ctx.state === 'running') ctx.suspend(); return; }   // rests completely when silent
  if (!ctx) ctx = new AudioContext({ latencyHint: 'interactive' }); if (ctx.state === 'suspended') ctx.resume();
  if (using !== cfg.s) { if (eng) eng.out.disconnect(); eng = engine(ctx, cfg.s); using = cfg.s; }
  m.on = on ? LOUD[cfg.v] : 0; eng.move(m, ctx.currentTime);
}
window.orbSound = { move, engine, STYLES, FEEL, TRIM };
window.pet.on(s => {
  if (s.wave) { hits.push(['poke', .8]); awake(1.2); } if (s.warp) { hits.push(['warp', .9]); awake(1.2); } if (s.wake) awake(s.wake);
  if (s.audio) cfg = s.audio; if (s.hidden && ctx) { hits = []; ctx.suspend(); }
});
})();
