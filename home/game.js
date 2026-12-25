import { PROJECTS } from './projects.js?v=20261222b';
import { createAudio } from './audio.js';
import { createStage } from './stage.js';

const ICON_APPLE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.63c-.02-2.06 1.68-3.05 1.76-3.1-.96-1.4-2.45-1.59-2.98-1.61-1.26-.13-2.48.75-3.12.75-.65 0-1.64-.73-2.7-.71-1.38.02-2.66.81-3.37 2.04-1.45 2.51-.37 6.22 1.03 8.25.69 1 1.51 2.11 2.59 2.07 1.04-.04 1.44-.67 2.7-.67 1.25 0 1.61.67 2.71.65 1.12-.02 1.83-1.01 2.51-2.02.8-1.16 1.12-2.29 1.14-2.35-.03-.01-2.25-.86-2.27-3.3zm-2.06-6.06c.57-.69.95-1.65.85-2.6-.82.03-1.82.55-2.41 1.24-.52.6-.98 1.58-.86 2.51.92.07 1.85-.46 2.42-1.15z"/></svg>`;
const ICON_GPLAY = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.5 3.6c-.3.3-.5.8-.5 1.4v14c0 .6.2 1.1.5 1.4l.1.1 7.9-7.9v-.2L4.6 3.5l-.1.1zm10.6 10.6-2.6-2.6v-.2l2.6-2.6.1.1 3.1 1.8c.9.5.9 1.3 0 1.8l-3.1 1.8-.1-.1zM12.5 12l-7.2 7.2c.4.3 1 .3 1.7-.1l8.6-4.9L12.5 12zm0 0 3.1-3.1L7 4c-.7-.4-1.3-.4-1.7-.1L12.5 12z"/></svg>`;
const ICON_ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;
const ICON_PLAY_TRI = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`;
const ICON_SOUND_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>`;
const ICON_SOUND_ON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>`;

const slug = document.body.dataset.game;
const project = PROJECTS.find((p) => p.slug === slug);
if (!project) {
  throw new Error(`Unknown game slug: ${slug}`);
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const audio = createAudio();
const stage = createStage(document.getElementById('bg-stage'), reducedMotion);
const warpFlash = document.getElementById('warp-flash');

// Lock WebGL2 ambient stage to this game's signature accent tint
stage.setAccent(project.palette.rgb);

// Apply CSS theme variables at root/body
document.documentElement.style.setProperty('--ch-bg', project.palette.bg);
document.documentElement.style.setProperty('--ch-accent', project.palette.accent);
document.documentElement.style.setProperty('--ch-accent2', project.palette.accent2);

// Smooth cinematic scroll with easeInOutQuint + WebGL2 warp burst
let activeScrollAnim = 0;
function cinematicScrollTo(targetEl, { originX, originY, launch = false } = {}) {
  if (!targetEl) return;
  if (activeScrollAnim) {
    cancelAnimationFrame(activeScrollAnim);
    activeScrollAnim = 0;
  }
  if (launch) {
    audio.playLaunch();
    stage.triggerWarp(0.95);
    if (!reducedMotion && warpFlash) {
      if (typeof originX === 'number') warpFlash.style.setProperty('--wx', `${originX}px`);
      if (typeof originY === 'number') warpFlash.style.setProperty('--wy', `${originY}px`);
      warpFlash.classList.remove('is-firing');
      void warpFlash.offsetWidth;
      warpFlash.classList.add('is-firing');
    }
  } else {
    stage.triggerWarp(0.45);
  }

  const dest = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - 64);
  if (reducedMotion) {
    window.scrollTo({ top: dest, behavior: 'instant' });
    return;
  }
  const startY = window.scrollY;
  const dist = dest - startY;
  const duration = launch ? 820 : 620;
  const t0 = performance.now();
  const ease = (u) => (u < 0.5 ? 16 * u * u * u * u * u : 1 - Math.pow(-2 * u + 2, 5) / 2);

  const step = (now) => {
    const u = Math.min(1, (now - t0) / duration);
    window.scrollTo({ top: startY + dist * ease(u), behavior: 'instant' });
    if (u < 1) activeScrollAnim = requestAnimationFrame(step);
    else activeScrollAnim = 0;
  };
  activeScrollAnim = requestAnimationFrame(step);
}

// Header nav smooth scroll
document.querySelectorAll('.header-nav a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const target = document.getElementById(link.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    audio.playTick(1.05);
    const rect = link.getBoundingClientRect();
    cinematicScrollTo(target, { originX: rect.left + rect.width / 2, originY: rect.bottom });
  });
});

// Sound toggle
const soundBtn = document.getElementById('sound-btn');
const syncSoundBtn = () => {
  if (!soundBtn) return;
  const on = audio.isEnabled();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.setAttribute('aria-label', on ? 'Mute sound effects' : 'Enable sound effects');
  soundBtn.innerHTML = `${on ? ICON_SOUND_ON : ICON_SOUND_OFF}<span class="label">${on ? 'Sound On' : 'Sound'}</span>`;
};
syncSoundBtn();
soundBtn?.addEventListener('click', () => {
  audio.toggle();
  syncSoundBtn();
});

// Hero reveal right after paint
const hero = document.querySelector('.game-hero');
requestAnimationFrame(() => {
  hero?.classList.add('is-in');
});

// Interactive Hype Reel <-> Screenshot switcher in hero
const stageEl = document.querySelector('.shot-stage');
const frontCard = document.querySelector('[data-front]');
const frontImg = document.querySelector('[data-front-img]');
const heroVideo = document.querySelector('[data-front-video]');
const backBtn = document.querySelector('[data-next]');
const backImg = backBtn?.querySelector('img');
const playBtn = document.querySelector('[data-toggle-play]');
const thumbs = Array.from(document.querySelectorAll('[data-media-idx]'));

const mediaState = { userPaused: false, mode: 'video' };

if (heroVideo && playBtn) {
  const syncPlayBtn = () => {
    const paused = heroVideo.paused;
    playBtn.innerHTML = paused ? ICON_PLAY_TRI : ICON_PAUSE;
    playBtn.setAttribute('aria-label', paused ? 'Play preview video' : 'Pause preview video');
  };

  playBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (heroVideo.paused) {
      mediaState.userPaused = false;
      heroVideo.play().catch(() => {});
    } else {
      mediaState.userPaused = true;
      heroVideo.pause();
    }
    audio.playTick(1.15);
    syncPlayBtn();
  });
  heroVideo.addEventListener('play', syncPlayBtn);
  heroVideo.addEventListener('pause', syncPlayBtn);

  if (!reducedMotion) {
    heroVideo.play().catch(() => {});
  }
}

function setHeroMedia(key) {
  if (!stageEl || !frontCard || mediaState.mode === key) return;
  mediaState.mode = key;
  audio.playTick(key === 'video' ? 1.2 : 1.0 + Number(key) * 0.08);
  frontCard.classList.add('is-swapping');

  window.setTimeout(() => {
    if (key === 'video') {
      stageEl.classList.add('is-video');
      stageEl.classList.remove('is-photo');
      if (backImg) backImg.src = project.shots[0].src;
      if (heroVideo && !mediaState.userPaused && !reducedMotion) {
        heroVideo.play().catch(() => {});
      }
    } else {
      const i = Number(key);
      const chosen = project.shots[i];
      const after = project.shots[(i + 1) % project.shots.length];
      heroVideo?.pause();
      stageEl.classList.remove('is-video');
      stageEl.classList.add('is-photo');
      if (frontImg) {
        frontImg.src = chosen.src;
        frontImg.alt = `${project.title} — ${chosen.label}`;
      }
      if (backImg) backImg.src = after.src;
    }
    frontCard.classList.remove('is-swapping');
  }, 100);

  thumbs.forEach((btn) => {
    const on = btn.dataset.mediaIdx === String(key);
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', String(on));
  });
}

backBtn?.addEventListener('click', () => {
  if (mediaState.mode === 'video') setHeroMedia('0');
  else setHeroMedia(String((Number(mediaState.mode) + 1) % project.shots.length));
});
thumbs.forEach((btn) => btn.addEventListener('click', () => setHeroMedia(btn.dataset.mediaIdx)));

// 3D pointer tilt on showcase stage
if (!reducedMotion && stageEl) {
  stageEl.addEventListener('pointermove', (e) => {
    const r = stageEl.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width;
    const ny = (e.clientY - r.top) / r.height;
    stageEl.style.setProperty('--rx', `${((0.5 - ny) * 12).toFixed(2)}deg`);
    stageEl.style.setProperty('--ry', `${((nx - 0.5) * 14).toFixed(2)}deg`);
    stageEl.style.setProperty('--gx', `${(nx * 100).toFixed(1)}%`);
    stageEl.style.setProperty('--gy', `${(ny * 100).toFixed(1)}%`);
  });
  stageEl.addEventListener('pointerleave', () => {
    stageEl.style.setProperty('--rx', '0deg');
    stageEl.style.setProperty('--ry', '0deg');
  });
}

// Pointer glow on feature cards
if (!reducedMotion) {
  document.querySelectorAll('.feature-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - r.top).toFixed(1)}px`);
    });
  });
}

// Populate "More from devacapps" sibling games
const moreHost = document.getElementById('more-games');
if (moreHost) {
  const others = PROJECTS.filter((p) => p.slug !== slug);
  moreHost.innerHTML = others
    .map(
      (p) => `
      <a class="more-game-card" href="${p.links.home}" style="--mg-accent:${p.palette.accent};">
        <img src="${p.icon}" alt="" width="54" height="54" loading="lazy">
        <div class="more-game-meta">
          <span class="more-game-cat">${p.category}</span>
          <strong>${p.title}</strong>
          <span>${p.tagline}</span>
        </div>
      </a>`
    )
    .join('');
}

// Build status pills helper for Cinema Modal
function buildStatusPills(p) {
  const pills = [];
  if (p.status.apple === 'live' && p.links.appStore) {
    pills.push(
      `<a class="pill is-live is-link" href="${p.links.appStore}" target="_blank" rel="noopener"><span class="live-dot"></span>${ICON_APPLE}<span>${p.status.appleLabel}</span>${ICON_ARROW}</a>`
    );
  } else if (p.status.apple === 'soon') {
    pills.push(`<span class="pill is-soon">${ICON_APPLE}${p.status.appleLabel}</span>`);
  }
  if (p.status.google === 'live' && p.links.googlePlay) {
    pills.push(
      `<a class="pill is-live is-link" href="${p.links.googlePlay}" target="_blank" rel="noopener"><span class="live-dot"></span>${ICON_GPLAY}<span>${p.status.googleLabel}</span>${ICON_ARROW}</a>`
    );
  } else if (p.status.google === 'soon') {
    pills.push(`<span class="pill is-soon">${ICON_GPLAY}${p.status.googleLabel}</span>`);
  }
  for (const b of p.badges) pills.push(`<span class="pill">${b}</span>`);
  return pills.join('');
}

// Cinema Modal (Hype Reel + Screenshot Lightbox)
const modal = document.getElementById('cinema-modal');
const modalPanel = modal?.querySelector('.cinema-panel');
const modalBody = document.getElementById('cinema-body');
let modalVideo = null;
let lastFocused = null;

function closeCinema() {
  if (!modal || !modal.classList.contains('is-open')) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (modalVideo) {
    modalVideo.pause();
    modalVideo = null;
  }
  if (heroVideo && mediaState.mode === 'video' && !mediaState.userPaused && !reducedMotion) {
    heroVideo.play().catch(() => {});
  }
  lastFocused?.focus();
}

function openVideoCinema() {
  if (!modal || !modalPanel || !modalBody) return;
  lastFocused = document.activeElement;
  audio.playTick(1.25);
  stage.triggerWarp(0.65);
  heroVideo?.pause();

  modalPanel.style.setProperty('--ch-accent', project.palette.accent);
  const startMuted = !audio.isEnabled();

  modalBody.className = 'cinema-body';
  modalBody.innerHTML = `
    <div class="cinema-player-wrap">
      <video id="cinema-video" src="${project.video.src}" poster="${project.video.poster}" ${startMuted ? 'muted' : ''} loop playsinline autoplay></video>
      <div class="cinema-bar">
        <button type="button" id="cin-play" aria-label="Pause video">${ICON_PAUSE}</button>
        <input type="range" id="cin-seek" class="cinema-seek" min="0" max="1000" value="0" aria-label="Video progress">
        <button type="button" id="cin-mute" aria-label="${startMuted ? 'Unmute video' : 'Mute video'}">${startMuted ? ICON_SOUND_OFF : ICON_SOUND_ON}</button>
      </div>
    </div>
    <div class="cinema-info">
      <div class="chapter-kicker">
        <span class="chapter-index">${project.index}</span>
        <span>${project.category} · ${project.style}</span>
      </div>
      <div class="chapter-title-row">
        <img class="chapter-icon" src="${project.icon}" alt="" width="56" height="56">
        <h2 id="cinema-title">${project.title}</h2>
      </div>
      <p class="chapter-tagline">${project.tagline}</p>
      <div class="badge-row">${buildStatusPills(project)}</div>
      <ul class="cinema-highlights">
        ${project.highlights.map((h) => `<li><strong>${h.title}</strong><span>${h.text}</span></li>`).join('')}
      </ul>
      <div class="chapter-actions">
        ${
          project.links.appStore
            ? `<a class="btn btn-accent" href="${project.links.appStore}" target="_blank" rel="noopener">Get on App Store${ICON_ARROW}</a>`
            : `<a class="btn btn-accent" href="${project.links.support}">Help &amp; Support${ICON_ARROW}</a>`
        }
        <a class="btn btn-glass" href="${project.links.privacy}">Privacy</a>
        <a class="btn btn-glass" href="${project.links.terms}">Terms</a>
      </div>
    </div>
  `;

  modalVideo = document.getElementById('cinema-video');
  const cinPlay = document.getElementById('cin-play');
  const cinMute = document.getElementById('cin-mute');
  const seek = document.getElementById('cin-seek');

  const syncPlay = () => {
    cinPlay.innerHTML = modalVideo?.paused ? ICON_PLAY_TRI : ICON_PAUSE;
    cinPlay.setAttribute('aria-label', modalVideo?.paused ? 'Play video' : 'Pause video');
  };
  const syncMute = () => {
    cinMute.innerHTML = modalVideo?.muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
    cinMute.setAttribute('aria-label', modalVideo?.muted ? 'Unmute video' : 'Mute video');
  };

  cinPlay.addEventListener('click', () => {
    if (!modalVideo) return;
    if (modalVideo.paused) modalVideo.play().catch(() => {});
    else modalVideo.pause();
    syncPlay();
  });
  cinMute.addEventListener('click', () => {
    if (!modalVideo) return;
    modalVideo.muted = !modalVideo.muted;
    syncMute();
  });
  modalVideo.addEventListener('timeupdate', () => {
    if (modalVideo && modalVideo.duration) {
      seek.value = String(Math.round((modalVideo.currentTime / modalVideo.duration) * 1000));
    }
  });
  seek.addEventListener('input', () => {
    if (modalVideo && modalVideo.duration) {
      modalVideo.currentTime = (Number(seek.value) / 1000) * modalVideo.duration;
    }
  });
  modalVideo.addEventListener('play', syncPlay);
  modalVideo.addEventListener('pause', syncPlay);

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.cinema-close')?.focus();
}

function openShotLightbox(shotIdx) {
  if (!modal || !modalPanel || !modalBody) return;
  const shot = project.shots[shotIdx];
  if (!shot) return;
  lastFocused = document.activeElement;
  audio.playTick(1.1);
  stage.triggerWarp(0.45);
  heroVideo?.pause();

  modalPanel.style.setProperty('--ch-accent', project.palette.accent);
  modalBody.className = 'lightbox-body';
  modalBody.innerHTML = `
    <div class="lightbox-frame">
      <img src="${shot.src}" alt="${project.title} — ${shot.label}">
    </div>
    <h2 id="cinema-title" style="margin:0;font-family:var(--font-display);font-size:1.35rem;">${project.title} · ${shot.label}</h2>
    <div class="lightbox-nav">
      <button class="btn btn-glass" type="button" data-open-cinema>
        ${ICON_PLAY_TRI}Watch Hype Reel
      </button>
      ${project.shots
        .map(
          (s, i) => `
          <button class="btn ${i === shotIdx ? 'btn-accent' : 'btn-glass'}" type="button" data-open-shot="${i}">
            ${s.label}
          </button>`
        )
        .join('')}
    </div>
  `;

  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  modal.querySelector('.cinema-close')?.focus();
}

document.addEventListener('click', (e) => {
  const cinemaBtn = e.target.closest('[data-open-cinema]');
  if (cinemaBtn) {
    e.preventDefault();
    openVideoCinema();
    return;
  }
  const shotBtn = e.target.closest('[data-open-shot]');
  if (shotBtn) {
    e.preventDefault();
    openShotLightbox(Number(shotBtn.dataset.openShot));
    return;
  }
  if (e.target.closest('[data-close-modal]')) {
    closeCinema();
    return;
  }
  const clickTarget = e.target.closest('.btn, .support-card, .more-game-card, .back-link');
  if (clickTarget) audio.playTick(1.0);
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modal?.classList.contains('is-open')) {
    closeCinema();
  }
});

// Pointer parallax for WebGL2 ambient stage
window.addEventListener(
  'pointermove',
  (e) => {
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    stage.setPointer(nx, ny);
  },
  { passive: true }
);

// Scroll-linked parallax & header scroll state
const header = document.querySelector('.site-header');
let scrollRaf = 0;
function updateScroll() {
  scrollRaf = 0;
  const sy = window.scrollY || 0;
  const vh = window.innerHeight || 1;
  header?.classList.toggle('is-scrolled', sy > 24);
  if (hero && !reducedMotion) {
    const r = hero.getBoundingClientRect();
    const p = (vh - r.top) / (vh + r.height);
    hero.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
  }
}
window.addEventListener(
  'scroll',
  () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScroll);
  },
  { passive: true }
);
window.addEventListener('resize', updateScroll);
updateScroll();

// Scroll reveal observer for feature and gallery sections
const revealTargets = document.querySelectorAll('[data-reveal]');
const revealObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.12 }
);
revealTargets.forEach((el) => revealObserver.observe(el));

// Pause hero video when scrolled far out of view
if (hero && heroVideo) {
  const heroObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (mediaState.mode === 'video' && !mediaState.userPaused && !reducedMotion && !modal?.classList.contains('is-open')) {
            heroVideo.play().catch(() => {});
          }
        } else {
          heroVideo.pause();
        }
      }
    },
    { threshold: 0.1 }
  );
  heroObserver.observe(hero);
}
