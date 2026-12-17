// Web Audio synthesizer: faithful port of SparkleSound.cs (5-bell E6–B7 chord) + tactile UI foley.

const SAMPLE_RATE = 44100;
const SPARKLE_SECONDS = 1.7;

function perceptual(v) {
  const c = Math.max(0, Math.min(1, v));
  return c * c * (0.25 + 0.75 * c);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function makeLimiterCurve(samples = 1024) {
  const curve = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * 1.45);
  }
  return curve;
}

function synthesizeSparkle(ctx) {
  const n = Math.floor(SAMPLE_RATE * SPARKLE_SECONDS);
  const dryL = new Float32Array(n);
  const dryR = new Float32Array(n);

  const ratio = [1, 2.001, 2.76, 4.07];
  const level = [1, 0.32, 0.14, 0.06];
  const decay = [4.6, 7.5, 12, 20];

  const bell = (hz, at, loud, pan) => {
    const from = Math.floor(at * SAMPLE_RATE);
    for (let p = 0; p < ratio.length; p++) {
      const f = hz * ratio[p];
      if (f > SAMPLE_RATE * 0.42) continue;
      const w = 2 * Math.PI * f;
      for (let i = from; i < n; i++) {
        const t = (i - from) / SAMPLE_RATE;
        const env = Math.exp(-t * decay[p]);
        if (env < 0.0005) break;
        const v = Math.sin(w * t) * env * Math.min(1, t * 350) * level[p] * loud;
        dryL[i] += v * (1 - pan);
        dryR[i] += v * pan;
      }
    }
  };

  bell(1318.5, 0.0, 0.5, 0.35);   // E6
  bell(1661.2, 0.065, 0.5, 0.6);  // G#6
  bell(1975.5, 0.13, 0.52, 0.42); // B6
  bell(2637.0, 0.2, 0.5, 0.66);   // E7
  bell(3951.0, 0.29, 0.3, 0.5);   // B7 glint

  const mixL = new Float32Array(dryL);
  const mixR = new Float32Array(dryR);
  const gaps = [0.071, 0.113, 0.167, 0.231];

  for (let k = 0; k < gaps.length; k++) {
    const g = 0.26 * Math.pow(0.66, k);
    const dL = Math.floor(SAMPLE_RATE * gaps[k]);
    const dR = Math.floor(SAMPLE_RATE * (gaps[k] + 0.009));
    const flip = k % 2 === 0;
    const srcForL = flip ? dryR : dryL;
    const srcForR = flip ? dryL : dryR;
    for (let i = dL; i < n; i++) mixL[i] += srcForL[i - dL] * g;
    for (let i = dR; i < n; i++) mixR[i] += srcForR[i - dR] * g;
  }

  let peak = 0.001;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(mixL[i]);
    const b = Math.abs(mixR[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }

  const fade = Math.floor(SAMPLE_RATE * 0.35);
  const buf = ctx.createBuffer(2, n, SAMPLE_RATE);
  const outL = buf.getChannelData(0);
  const outR = buf.getChannelData(1);
  for (let i = 0; i < n; i++) {
    const g = (0.24 / peak) * smoothstep(0, 1, (n - i) / fade);
    outL[i] = mixL[i] * g;
    outR[i] = mixR[i] * g;
  }
  return buf;
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let sparkleBuf = null;
  let enabled = false;
  let lastTick = 0;

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();
    const limiter = ctx.createWaveShaper();
    limiter.curve = makeLimiterCurve();
    limiter.oversample = '2x';
    master = ctx.createGain();
    master.gain.value = perceptual(0.85);
    limiter.connect(master);
    master.connect(ctx.destination);
    master._in = limiter;
    sparkleBuf = synthesizeSparkle(ctx);
    return true;
  }

  function unlock() {
    if (!ensureContext()) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return true;
  }

  function toggle() {
    if (!enabled) {
      if (!unlock()) return false;
      enabled = true;
      playSparkle(0.9);
      return true;
    }
    enabled = false;
    return false;
  }

  function playSparkle(gainScale = 1) {
    if (!enabled || !ctx || !sparkleBuf || ctx.state !== 'running') return;
    const src = ctx.createBufferSource();
    src.buffer = sparkleBuf;
    const g = ctx.createGain();
    g.gain.value = 0.78 * gainScale;
    src.connect(g);
    g.connect(master._in);
    src.start();
  }

  function playTick(pitch = 1) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - lastTick < 0.045) return;
    lastTick = now;
    const jitter = 0.96 + Math.random() * 0.08;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680 * pitch * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(210 * pitch * jitter, now + 0.045);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(g);
    g.connect(master._in);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  function playWhoosh(up = true) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(up ? 340 : 980, now);
    filter.frequency.exponentialRampToValueAtTime(up ? 1280 : 280, now + 0.16);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    src.connect(filter);
    filter.connect(g);
    g.connect(master._in);
    src.start(now);
  }

  function playLaunch() {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    playWhoosh(true);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const at = now + i * 0.045;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, at);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(0.085, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.36);
      osc.connect(g);
      g.connect(master._in);
      osc.start(at);
      osc.stop(at + 0.38);
    });
  }

  return {
    toggle,
    isEnabled: () => enabled,
    playSparkle,
    playTick,
    playWhoosh,
    playLaunch,
  };
}
