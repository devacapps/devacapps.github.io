// Signature devacapps brushed-gold cat-delta splash & interactive hero emblem.
// Exact slice rects ported from SplashSceneBuilder.cs (1024x1024 atlas, Unity bottom-left UV -> Canvas top-left px)
// and choreography ported from DevacAppsSplashPlayer.cs.

const ATLAS_URL = '/home/media/devacapps_splash_atlas.png';
const PAD = 0.5;

const SLICES = {
  glow:    { sx: 0 + PAD,   sy: 640 + PAD, sw: 384 - PAD * 2, sh: 384 - PAD * 2, x: 0,  y: 13,   w: 586, h: 586, depth: 0.4 },
  cat:     { sx: 0 + PAD,   sy: 0 + PAD,   sw: 512 - PAD * 2, sh: 640 - PAD * 2, x: 0,  y: 5,    w: 346, h: 433, depth: 1.0 },
  eyes:    { sx: 512 + PAD, sy: 0 + PAD,   sw: 256 - PAD * 2, sh: 128 - PAD * 2, x: 0,  y: 19,   w: 173, h: 87,  depth: 2.1 },
  nose:    { sx: 768 + PAD, sy: 0 + PAD,   sw: 256 - PAD * 2, sh: 128 - PAD * 2, x: 0,  y: -30,  w: 173, h: 87,  depth: 1.45 },
  devac:   { sx: 512 + PAD, sy: 128 + PAD, sw: 512 - PAD * 2, sh: 192 - PAD * 2, x: 0,  y: 184,  w: 236, h: 88,  depth: 1.3 },
  apps:    { sx: 512 + PAD, sy: 320 + PAD, sw: 512 - PAD * 2, sh: 192 - PAD * 2, x: 0,  y: -226, w: 314, h: 118, depth: 0.9 },
  sparkle: { sx: 384 + PAD, sy: 768 + PAD, sw: 256 - PAD * 2, sh: 256 - PAD * 2, x: 74, y: 195,  w: 74,  h: 74,  depth: 1.8 },
};

const ANIM_DURATION = 1.6;
const SPARKLE_TIME = 0.8;
const HOLD_AFTER = 0.14;
const TOTAL_INTRO = ANIM_DURATION + HOLD_AFTER;

function easeOutCubic(u) {
  const c = Math.max(0, Math.min(1, u));
  const inv = 1 - c;
  return 1 - inv * inv * inv;
}

function sparkleEnvelope(t, start = SPARKLE_TIME) {
  const dt = t - start;
  if (dt <= 0 || dt >= 0.68) return 0;
  if (dt < 0.18) return easeOutCubic(dt / 0.18);
  return 1 - easeOutCubic((dt - 0.18) / 0.5);
}

export function createSplash({ canvas, curtain, reducedMotion, onSparkle, onComplete }) {
  const ctx = canvas.getContext('2d');
  const atlas = new Image();
  atlas.decoding = 'async';

  let loaded = false;
  let mode = 'intro'; // 'intro' | 'docked'
  let t = 0;
  let sparkleFired = false;
  let lastTs = 0;
  let rafId = 0;
  let failsafeTimer = 0;
  let width = 320;
  let height = 340;
  let dpr = 1;

  // Interactive pointer tracking (normalized -1..1) with damped spring
  let targetPx = 0;
  let targetPy = 0;
  let px = 0;
  let py = 0;
  let vx = 0;
  let vy = 0;

  // Extra sparkle bursts on click/replay
  let burstAt = -10;
  let popScale = 1;
  let popVel = 0;
  let idleTime = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(120, rect.width || 320);
    height = Math.max(120, rect.height || 340);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  function applyIntroTransform() {
    if (reducedMotion || mode !== 'intro') {
      canvas.style.transform = '';
      return;
    }
    const slot = canvas.parentElement?.getBoundingClientRect();
    if (!slot || slot.width === 0) return;
    const dx = window.innerWidth / 2 - (slot.left + slot.width / 2);
    const dy = window.innerHeight / 2 - (slot.top + slot.height / 2);
    const boost = window.innerWidth < 640 ? 1.18 : 1.38;
    canvas.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${boost})`;
  }

  function finishIntro(immediate = false) {
    if (mode === 'docked') return;
    mode = 'docked';
    t = TOTAL_INTRO;
    if (failsafeTimer) {
      window.clearTimeout(failsafeTimer);
      failsafeTimer = 0;
    }
    if (immediate) {
      canvas.style.transition = 'none';
      canvas.style.transform = '';
      if (curtain) {
        curtain.classList.add('is-gone');
        curtain.setAttribute('aria-hidden', 'true');
      }
      requestAnimationFrame(() => { canvas.style.transition = ''; });
    } else {
      canvas.classList.add('is-docking');
      canvas.style.transform = '';
      if (curtain) {
        curtain.classList.add('is-fading');
        window.setTimeout(() => {
          curtain.classList.add('is-gone');
          curtain.setAttribute('aria-hidden', 'true');
          canvas.classList.remove('is-docking');
        }, 720);
      }
    }
    document.body.classList.add('is-ready');
    onComplete?.();
  }

  function drawSlice(s, rigScale, alpha, opts = {}) {
    if (alpha <= 0.002) return;
    const ox = opts.ox || 0;
    const oy = opts.oy || 0;
    const sc = opts.scale ?? 1;
    const rot = opts.rot || 0;
    const cx = (s.x + ox) * rigScale;
    const cy = -(s.y + oy) * rigScale;
    const dw = s.w * rigScale * sc;
    const dh = s.h * rigScale * sc;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(cx, cy);
    if (rot) ctx.rotate((rot * Math.PI) / 180);
    ctx.drawImage(atlas, s.sx, s.sy, s.sw, s.sh, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  function render(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!loaded) return;

    // Spring pointer tracking
    if (!reducedMotion && mode === 'docked') {
      const k = 110;
      const damp = 14;
      vx += ((targetPx - px) * k - vx * damp) * dt;
      vy += ((targetPy - py) * k - vy * damp) * dt;
      px += vx * dt;
      py += vy * dt;

      // Spring pop on click
      popVel += ((1 - popScale) * 260 - popVel * 16) * dt;
      popScale += popVel * dt;
      idleTime += dt;
    } else {
      px = py = vx = vy = 0;
      popScale = 1;
    }

    const introSpark = sparkleEnvelope(t, SPARKLE_TIME);
    const burstSpark = sparkleEnvelope(idleTime, burstAt);
    const sparkleEnv = Math.max(introSpark, burstSpark);

    const floatY = !reducedMotion && mode === 'docked' ? Math.sin(idleTime * 1.9) * 5.5 : 0;
    const rigScale = Math.min(width / 590, height / 620) * popScale;

    ctx.save();
    ctx.translate(width / 2, height / 2 - 22 * rigScale + floatY);

    // Subtle pointer parallax per layer (Unity y is up-positive)
    const parX = px * 11;
    const parY = -py * 9;

    // 1. Glow
    drawSlice(SLICES.glow, rigScale, 0.88 + sparkleEnv * 0.2, {
      ox: parX * SLICES.glow.depth,
      oy: parY * SLICES.glow.depth,
      scale: 1 + sparkleEnv * 0.055,
    });

    // 2. CatDelta + Eyes (track pointer extra) + Nose
    drawSlice(SLICES.cat, rigScale, 1, { ox: parX * SLICES.cat.depth, oy: parY * SLICES.cat.depth });
    drawSlice(SLICES.eyes, rigScale, 1, { ox: parX * SLICES.eyes.depth, oy: parY * SLICES.eyes.depth });
    drawSlice(SLICES.nose, rigScale, 1, { ox: parX * SLICES.nose.depth, oy: parY * SLICES.nose.depth });

    // 3. "apps" visible at t=0
    drawSlice(SLICES.apps, rigScale, 1, { ox: parX * SLICES.apps.depth, oy: parY * SLICES.apps.depth });

    // 4. "devac" fades in at 0.48..0.78s with 8px settle
    const devacU = mode === 'docked' ? 1 : (t - 0.48) / 0.3;
    const devacE = easeOutCubic(devacU);
    drawSlice(SLICES.devac, rigScale, devacE, {
      ox: parX * SLICES.devac.depth,
      oy: parY * SLICES.devac.depth + (1 - devacE) * 8,
    });

    // 5. Twinkle sparkle on gold "ac"
    if (sparkleEnv > 0.002) {
      const spU = introSpark >= burstSpark
        ? Math.max(0, Math.min(1, (t - SPARKLE_TIME) / 0.68))
        : Math.max(0, Math.min(1, (idleTime - burstAt) / 0.68));
      drawSlice(SLICES.sparkle, rigScale, sparkleEnv, {
        ox: parX * SLICES.sparkle.depth,
        oy: parY * SLICES.sparkle.depth,
        scale: 0.45 + (1.16 - 0.45) * sparkleEnv,
        rot: -16 + 40 * spU,
      });
    }

    ctx.restore();
  }

  function tick(ts) {
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastTs = ts;
      return;
    }
    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016;
    lastTs = ts;

    if (loaded && mode === 'intro') {
      if (reducedMotion) {
        finishIntro(true);
      } else {
        t += dt;
        if (!sparkleFired && t >= SPARKLE_TIME) {
          sparkleFired = true;
          onSparkle?.();
        }
        if (t >= TOTAL_INTRO) {
          finishIntro(false);
        }
      }
    }

    render(dt);
  }

  function setPointer(nx, ny) {
    targetPx = Math.max(-1, Math.min(1, nx));
    targetPy = Math.max(-1, Math.min(1, ny));
  }

  function pulse() {
    if (mode === 'intro') {
      finishIntro(false);
      return;
    }
    burstAt = idleTime;
    popScale = 0.93;
    popVel = 2.4;
    onSparkle?.();
  }

  function armFailsafe() {
    if (failsafeTimer) window.clearTimeout(failsafeTimer);
    failsafeTimer = window.setTimeout(() => finishIntro(false), 2600);
  }

  function replay() {
    if (reducedMotion) {
      pulse();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    mode = 'intro';
    t = 0;
    sparkleFired = false;
    document.body.classList.remove('is-ready');
    if (curtain) {
      curtain.classList.remove('is-fading', 'is-gone');
      curtain.setAttribute('aria-hidden', 'false');
    }
    canvas.style.transition = 'none';
    resize();
    applyIntroTransform();
    armFailsafe();
    requestAnimationFrame(() => { canvas.style.transition = ''; });
  }

  atlas.onload = () => {
    loaded = true;
    resize();
    applyIntroTransform();
    render(0);
  };
  atlas.onerror = () => {
    finishIntro(true);
  };
  atlas.src = ATLAS_URL;

  window.addEventListener('resize', () => {
    resize();
    if (mode === 'intro') applyIntroTransform();
  });

  // Skip intro on curtain click or keydown
  curtain?.addEventListener('pointerdown', () => finishIntro(false));

  resize();
  if (reducedMotion) {
    finishIntro(true);
  } else {
    applyIntroTransform();
    armFailsafe();
  }
  rafId = requestAnimationFrame(tick);

  return {
    setPointer,
    pulse,
    replay,
    skip: (immediate = false) => finishIntro(immediate),
    isIntro: () => mode === 'intro',
    destroy: () => {
      if (failsafeTimer) window.clearTimeout(failsafeTimer);
      cancelAnimationFrame(rafId);
    },
  };
}
