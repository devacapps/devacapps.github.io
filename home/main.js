import { PROJECTS } from './projects.js?v=20261222b';
import { createAudio } from './audio.js';
import { createStage } from './stage.js';
import { createSplash } from './splash.js';

const ICON_APPLE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.63c-.02-2.06 1.68-3.05 1.76-3.1-.96-1.4-2.45-1.59-2.98-1.61-1.26-.13-2.48.75-3.12.75-.65 0-1.64-.73-2.7-.71-1.38.02-2.66.81-3.37 2.04-1.45 2.51-.37 6.22 1.03 8.25.69 1 1.51 2.11 2.59 2.07 1.04-.04 1.44-.67 2.7-.67 1.25 0 1.61.67 2.71.65 1.12-.02 1.83-1.01 2.51-2.02.8-1.16 1.12-2.29 1.14-2.35-.03-.01-2.25-.86-2.27-3.3zm-2.06-6.06c.57-.69.95-1.65.85-2.6-.82.03-1.82.55-2.41 1.24-.52.6-.98 1.58-.86 2.51.92.07 1.85-.46 2.42-1.15z"/></svg>`;
const ICON_GPLAY = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.5 3.6c-.3.3-.5.8-.5 1.4v14c0 .6.2 1.1.5 1.4l.1.1 7.9-7.9v-.2L4.6 3.5l-.1.1zm10.6 10.6-2.6-2.6v-.2l2.6-2.6.1.1 3.1 1.8c.9.5.9 1.3 0 1.8l-3.1 1.8-.1-.1zM12.5 12l-7.2 7.2c.4.3 1 .3 1.7-.1l8.6-4.9L12.5 12zm0 0 3.1-3.1L7 4c-.7-.4-1.3-.4-1.7-.1L12.5 12z"/></svg>`;
const ICON_ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;
const ICON_PLAY_TRI = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`;
const ICON_EXPAND = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>`;
const ICON_SOUND_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>`;
const ICON_SOUND_ON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>`;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const audio = createAudio();
const stage = createStage(document.getElementById('bg-stage'), reducedMotion);
const warpFlash = document.getElementById('warp-flash');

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
    stage.triggerWarp(1.0);
    if (!reducedMotion && warpFlash) {
      if (typeof originX === 'number') warpFlash.style.setProperty('--wx', `${originX}px`);
      if (typeof originY === 'number') warpFlash.style.setProperty('--wy', `${originY}px`);
      warpFlash.classList.remove('is-firing');
      void warpFlash.offsetWidth;
      warpFlash.classList.add('is-firing');
    }
  } else {
    stage.triggerWarp(0.55);
  }

  const dest = Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY);
  if (reducedMotion) {
    window.scrollTo({ top: dest, behavior: 'instant' });
    return;
  }
  const startY = window.scrollY;
  const dist = dest - startY;
  const duration = launch ? 900 : 680;
  const t0 = performance.now();
  const ease = (u) => (u < 0.5 ? 16 * u * u * u * u * u : 1 - Math.pow(-2 * u + 2, 5) / 2);

  const step = (now) => {
    const u = Math.min(1, (now - t0) / duration);
    window.scrollTo({ top: startY + dist * ease(u), behavior: 'instant' });
    if (u < 1) {
      activeScrollAnim = requestAnimationFrame(step);
    } else {
      activeScrollAnim = 0;
    }
  };
  activeScrollAnim = requestAnimationFrame(step);
}

function buildStatusPills(p) {
  const pills = [];
  if (p.status.apple === 'live') {
    if (p.links.appStore) {
      pills.push(`<a class="pill is-live is-link" href="${p.links.appStore}" target="_blank" rel="noopener"><span class="live-dot"></span>${ICON_APPLE}<span>${p.status.appleLabel}</span>${ICON_ARROW}</a>`);
    } else {
      pills.push(`<span class="pill is-live"><span class="live-dot"></span>${ICON_APPLE}${p.status.appleLabel}</span>`);
    }
  } else if (p.status.apple === 'soon') {
    pills.push(`<span class="pill is-soon">${ICON_APPLE}${p.status.appleLabel}</span>`);
  }
  if (p.status.google === 'live') {
    if (p.links.googlePlay) {
      pills.push(`<a class="pill is-live is-link" href="${p.links.googlePlay}" target="_blank" rel="noopener"><span class="live-dot"></span>${ICON_GPLAY}<span>${p.status.googleLabel}</span>${ICON_ARROW}</a>`);
    } else {
      pills.push(`<span class="pill is-live"><span class="live-dot"></span>${ICON_GPLAY}${p.status.googleLabel}</span>`);
    }
  } else if (p.status.google === 'soon') {
    pills.push(`<span class="pill is-soon">${ICON_GPLAY}${p.status.googleLabel}</span>`);
  }
  for (const b of p.badges) {
    pills.push(`<span class="pill">${b}</span>`);
  }
  return pills.join('');
}

// Render the 4 Unity project chapters
const chaptersHost = document.getElementById('projects');
const rail = document.getElementById('chapter-rail');

chaptersHost.innerHTML = PROJECTS.map((p, idx) => {
  const rev = idx % 2 === 1 ? ' is-reverse' : '';
  const firstShot = p.shots[0];
  const eager = idx === 0 ? 'eager' : 'lazy';
  const primaryLabel =
    p.status.apple === 'live' && p.links.appStore ? 'Get on App Store' : `Watch ${p.title}`;

  return `
    <section
      id="${p.slug}"
      class="chapter${rev}"
      data-chapter="${idx}"
      aria-label="${p.title}"
      style="--ch-bg:${p.palette.bg}; --ch-accent:${p.palette.accent}; --ch-accent2:${p.palette.accent2};"
    >
      <div class="chapter-bg"><img src="${p.backdrop}" alt="${p.backdropAlt}" loading="${eager}"></div>
      <div class="chapter-scrim" aria-hidden="true"></div>
      <div class="chapter-inner">
        <div class="chapter-info">
          <div class="chapter-kicker">
            <span class="chapter-index">${p.index}</span>
            <span>${p.category} · ${p.style}</span>
          </div>
          <div class="chapter-title-row">
            <img class="chapter-icon" src="${p.icon}" alt="" width="64" height="64" loading="${eager}">
            <h2>${p.title}</h2>
          </div>
          <p class="chapter-tagline">${p.tagline}</p>
          <p class="chapter-blurb">${p.blurb}</p>
          <div class="badge-row">${buildStatusPills(p)}</div>
          <div class="chapter-actions">
            ${
              p.links.appStore
                ? `<a class="btn btn-accent" href="${p.links.appStore}" target="_blank" rel="noopener">${primaryLabel}${ICON_ARROW}</a>
                   <button class="btn btn-glass" type="button" data-open-cinema="${idx}">${ICON_PLAY_TRI}Hype Reel (${p.video.duration})</button>`
                : `<button class="btn btn-accent" type="button" data-open-cinema="${idx}">${ICON_PLAY_TRI}Watch Hype Reel</button>
                   <a class="btn btn-glass" href="${p.links.home}">Game Page${ICON_ARROW}</a>`
            }
          </div>
          <nav class="legal-inline" aria-label="${p.title} legal links">
            <a href="${p.links.support}">Support</a>
            <a href="${p.links.privacy}">Privacy Policy</a>
            <a href="${p.links.terms}">Terms of Use</a>
          </nav>
        </div>

        <div class="chapter-visual">
          <div class="shot-stage is-video" data-tilt data-slug="${p.slug}">
            <div class="shot-glow"></div>
            <button class="shot-card is-back" type="button" aria-label="Show ${p.title} screenshot" data-next>
              <img src="${firstShot.src}" alt="${p.title} — ${firstShot.label}" loading="lazy">
            </button>
            <div class="shot-card is-front" data-front>
              <video
                data-front-video
                src="${p.video.src}"
                poster="${p.video.poster}"
                muted
                loop
                playsinline
                preload="metadata"
              ></video>
              <img data-front-img src="${firstShot.src}" alt="${p.title} — ${firstShot.label}" loading="lazy">
              <span class="reel-badge"><span class="rec-dot"></span>Hype Reel · ${p.video.duration}</span>
              <div class="reel-controls">
                <button class="reel-icon-btn" type="button" data-toggle-play aria-label="Pause preview video">${ICON_PAUSE}</button>
                <button class="reel-icon-btn" type="button" data-open-cinema="${idx}" aria-label="Open ${p.title} video with sound">${ICON_EXPAND}</button>
              </div>
              <div class="shot-sheen"></div>
            </div>
          </div>
          <div class="shot-thumbs" role="tablist" aria-label="${p.title} media">
            <button class="thumb-btn is-reel-tab is-active" type="button" role="tab" aria-selected="true" data-media-idx="video">
              ${ICON_PLAY_TRI}
              <span>Reel</span>
            </button>
            ${p.shots
              .map(
                (s, i) => `
              <button class="thumb-btn" type="button" role="tab" aria-selected="false" data-media-idx="${i}">
                <img src="${s.src}" alt="" loading="lazy">
                <span>${s.label}</span>
              </button>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}).join('');

// Build floating chapter rail
const railDots = PROJECTS.map((p, i) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'rail-dot';
  btn.dataset.label = p.title;
  btn.setAttribute('aria-label', `Jump to ${p.title}`);
  btn.addEventListener('click', () => {
    audio.playTick(1 + i * 0.08);
    cinematicScrollTo(document.getElementById(p.slug));
  });
  rail.appendChild(btn);
  return btn;
});
const railCount = document.createElement('span');
railCount.className = 'rail-count';
railCount.textContent = `01/${String(PROJECTS.length).padStart(2, '0')}`;
rail.appendChild(railCount);

// Per-chapter video <-> screenshot switcher
const chapters = Array.from(document.querySelectorAll('.chapter'));
const chapterVideos = new Map();

chapters.forEach((sec, idx) => {
  const p = PROJECTS[idx];
  const stageEl = sec.querySelector('.shot-stage');
  const frontCard = sec.querySelector('[data-front]');
  const frontImg = sec.querySelector('[data-front-img]');
  const video = sec.querySelector('[data-front-video]');
  const backBtn = sec.querySelector('[data-next]');
  const backImg = backBtn.querySelector('img');
  const playBtn = sec.querySelector('[data-toggle-play]');
  const thumbs = Array.from(sec.querySelectorAll('[data-media-idx]'));

  chapterVideos.set(idx, { video, userPaused: false, mode: 'video' });

  const syncPlayBtn = () => {
    const paused = video.paused;
    playBtn.innerHTML = paused ? ICON_PLAY_TRI : ICON_PAUSE;
    playBtn.setAttribute('aria-label', paused ? 'Play preview video' : 'Pause preview video');
  };

  playBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const state = chapterVideos.get(idx);
    if (video.paused) {
      state.userPaused = false;
      video.play().catch(() => {});
    } else {
      state.userPaused = true;
      video.pause();
    }
    audio.playTick(1.15);
    syncPlayBtn();
  });
  video.addEventListener('play', syncPlayBtn);
  video.addEventListener('pause', syncPlayBtn);

  const setMedia = (key) => {
    const state = chapterVideos.get(idx);
    if (state.mode === key) return;
    state.mode = key;
    audio.playTick(key === 'video' ? 1.2 : 1.0 + Number(key) * 0.08);
    frontCard.classList.add('is-swapping');
    window.setTimeout(() => {
      if (key === 'video') {
        stageEl.classList.add('is-video');
        stageEl.classList.remove('is-photo');
        backImg.src = p.shots[0].src;
        if (!state.userPaused && !reducedMotion) video.play().catch(() => {});
      } else {
        const i = Number(key);
        const chosen = p.shots[i];
        const after = p.shots[(i + 1) % p.shots.length];
        video.pause();
        stageEl.classList.remove('is-video');
        stageEl.classList.add('is-photo');
        frontImg.src = chosen.src;
        frontImg.alt = `${p.title} — ${chosen.label}`;
        backImg.src = after.src;
      }
      frontCard.classList.remove('is-swapping');
    }, 100);

    thumbs.forEach((btn) => {
      const on = btn.dataset.mediaIdx === String(key);
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
    });
  };

  backBtn.addEventListener('click', () => {
    const state = chapterVideos.get(idx);
    if (state.mode === 'video') setMedia('0');
    else setMedia(String((Number(state.mode) + 1) % p.shots.length));
  });
  thumbs.forEach((btn) => btn.addEventListener('click', () => setMedia(btn.dataset.mediaIdx)));
});

// Cinema Showcase Modal
const modal = document.getElementById('cinema-modal');
const modalPanel = modal.querySelector('.cinema-panel');
const modalBody = document.getElementById('cinema-body');
let modalVideo = null;
let lastFocused = null;

function closeCinema() {
  if (!modal.classList.contains('is-open')) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (modalVideo) {
    modalVideo.pause();
    modalVideo = null;
  }
  // Resume active chapter preview if visible
  const st = chapterVideos.get(currentChapter);
  if (st && st.mode === 'video' && !st.userPaused && !reducedMotion) {
    st.video.play().catch(() => {});
  }
  lastFocused?.focus();
}

function openCinema(idx) {
  const p = PROJECTS[idx];
  if (!p) return;
  lastFocused = document.activeElement;
  audio.playTick(1.25);
  stage.triggerWarp(0.65);

  // Pause inline background video so two streams don't compete
  for (const st of chapterVideos.values()) st.video.pause();

  modalPanel.style.setProperty('--ch-accent', p.palette.accent);
  const startMuted = !audio.isEnabled();

  modalBody.innerHTML = `
    <div class="cinema-player-wrap">
      <video id="cinema-video" src="${p.video.src}" poster="${p.video.poster}" ${startMuted ? 'muted' : ''} loop playsinline autoplay></video>
      <div class="cinema-bar">
        <button type="button" id="cin-play" aria-label="Pause video">${ICON_PAUSE}</button>
        <input type="range" id="cin-seek" class="cinema-seek" min="0" max="1000" value="0" aria-label="Video progress">
        <button type="button" id="cin-mute" aria-label="${startMuted ? 'Unmute video' : 'Mute video'}">${startMuted ? ICON_SOUND_OFF : ICON_SOUND_ON}</button>
      </div>
    </div>
    <div class="cinema-info">
      <div class="chapter-kicker">
        <span class="chapter-index">${p.index}</span>
        <span>${p.category} · ${p.style}</span>
      </div>
      <div class="chapter-title-row">
        <img class="chapter-icon" src="${p.icon}" alt="" width="56" height="56">
        <h2 id="cinema-title">${p.title}</h2>
      </div>
      <p class="chapter-tagline">${p.tagline}</p>
      <div class="badge-row">${buildStatusPills(p)}</div>
      <ul class="cinema-highlights">
        ${p.highlights.map((h) => `<li><strong>${h.title}</strong><span>${h.text}</span></li>`).join('')}
      </ul>
      <div class="chapter-actions">
        ${
          p.links.appStore
            ? `<a class="btn btn-accent" href="${p.links.appStore}" target="_blank" rel="noopener">Get on App Store${ICON_ARROW}</a>`
            : `<a class="btn btn-accent" href="${p.links.home}">Open Game Page${ICON_ARROW}</a>`
        }
        <a class="btn btn-glass" href="${p.links.privacy}">Privacy</a>
        <a class="btn btn-glass" href="${p.links.support}">Support</a>
      </div>
    </div>
  `;

  modalVideo = document.getElementById('cinema-video');
  const playBtn = document.getElementById('cin-play');
  const muteBtn = document.getElementById('cin-mute');
  const seek = document.getElementById('cin-seek');

  const syncPlay = () => {
    playBtn.innerHTML = modalVideo?.paused ? ICON_PLAY_TRI : ICON_PAUSE;
    playBtn.setAttribute('aria-label', modalVideo?.paused ? 'Play video' : 'Pause video');
  };
  const syncMute = () => {
    muteBtn.innerHTML = modalVideo?.muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
    muteBtn.setAttribute('aria-label', modalVideo?.muted ? 'Unmute video' : 'Mute video');
  };

  playBtn.addEventListener('click', () => {
    if (!modalVideo) return;
    if (modalVideo.paused) modalVideo.play().catch(() => {});
    else modalVideo.pause();
    syncPlay();
  });
  muteBtn.addEventListener('click', () => {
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
  modal.querySelector('.cinema-close').focus();
}

document.addEventListener('click', (e) => {
  const openBtn = e.target.closest('[data-open-cinema]');
  if (openBtn) {
    e.preventDefault();
    openCinema(Number(openBtn.dataset.openCinema));
    return;
  }
  if (e.target.closest('[data-close-modal]')) {
    closeCinema();
  }
});

// 3D pointer tilt on showcase cards
if (!reducedMotion) {
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', `${((0.5 - ny) * 12).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${((nx - 0.5) * 14).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${(nx * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(ny * 100).toFixed(1)}%`);
    };
    const onLeave = () => {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
  });
}

// Splash intro & interactive emblem
const splashCanvas = document.getElementById('splash-canvas');
const splashCurtain = document.getElementById('splash-curtain');
const splash = createSplash({
  canvas: splashCanvas,
  curtain: splashCurtain,
  reducedMotion,
  onSparkle: () => audio.playSparkle(),
});

if (window.location.hash) {
  const hashTarget = document.getElementById(window.location.hash.slice(1));
  if (hashTarget) {
    splash.skip(true);
    hashTarget.classList.add('is-in');
    hashTarget.scrollIntoView({ behavior: 'instant' });
  }
}

splashCanvas.addEventListener('click', () => splash.pulse());
splashCanvas.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    splash.pulse();
  }
});

// Hero "Explore Projects" cinematic launch button
const launchToProjects = (e) => {
  e.preventDefault();
  splash.pulse();
  const rect = e.currentTarget.getBoundingClientRect();
  cinematicScrollTo(document.getElementById(PROJECTS[0].slug), {
    originX: rect.left + rect.width / 2,
    originY: rect.top + rect.height / 2,
    launch: true,
  });
};
document.getElementById('explore-btn')?.addEventListener('click', launchToProjects);
document.querySelector('.scroll-cue')?.addEventListener('click', launchToProjects);
document.querySelector('.header-nav a[href="#projects"]')?.addEventListener('click', launchToProjects);

document.getElementById('replay-btn')?.addEventListener('click', () => {
  audio.playTick(1.2);
  splash.replay();
});
document.getElementById('brand-btn')?.addEventListener('click', () => {
  audio.playTick(0.95);
  splash.replay();
});

// Sound toggle button
const soundBtn = document.getElementById('sound-btn');
const syncSoundBtn = () => {
  const on = audio.isEnabled();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundBtn.setAttribute('aria-label', on ? 'Mute sound effects' : 'Enable sound effects');
  soundBtn.innerHTML = `${on ? ICON_SOUND_ON : ICON_SOUND_OFF}<span class="label">${on ? 'Sound On' : 'Sound'}</span>`;
};
syncSoundBtn();
soundBtn.addEventListener('click', () => {
  audio.toggle();
  syncSoundBtn();
});

document.addEventListener('click', (e) => {
  const target = e.target.closest('.btn:not(#explore-btn):not([data-open-cinema]), .policy-links a');
  if (target) audio.playTick(1.0);
});

window.addEventListener('pointermove', (e) => {
  const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
  const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
  stage.setPointer(nx, ny);
  splash.setPointer(nx, ny);
}, { passive: true });

// Chapter reveal, active index tracking, and auto-play/pause of hype videos
let currentChapter = -1;
const header = document.querySelector('.site-header');
const hero = document.getElementById('top');
const GOLD_RGB = [0.886, 0.745, 0.455];

const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const idx = Number(entry.target.dataset.chapter);
      const st = chapterVideos.get(idx);
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        if (st && st.mode === 'video' && !st.userPaused && !reducedMotion && !modal.classList.contains('is-open')) {
          st.video.play().catch(() => {});
        }
      } else if (st) {
        st.video.pause();
      }

      if (entry.isIntersecting && entry.intersectionRatio >= 0.42 && idx !== currentChapter) {
        const prev = currentChapter;
        currentChapter = idx;
        stage.setAccent(PROJECTS[idx].palette.rgb);
        railDots.forEach((d, di) => d.classList.toggle('is-active', di === idx));
        railCount.textContent = `${String(idx + 1).padStart(2, '0')}/${String(PROJECTS.length).padStart(2, '0')}`;
        if (prev !== -1) audio.playWhoosh(idx > prev);
      }
    }
  },
  { threshold: [0.15, 0.45] }
);
chapters.forEach((sec) => observer.observe(sec));

let scrollRaf = 0;
function updateScroll() {
  scrollRaf = 0;
  const sy = window.scrollY || 0;
  const vh = window.innerHeight || 1;
  header.classList.toggle('is-scrolled', sy > 30);

  const heroRect = hero.getBoundingClientRect();
  const inHero = heroRect.bottom > vh * 0.55;
  const policiesRect = document.getElementById('policies').getBoundingClientRect();
  const inPolicies = policiesRect.top < vh * 0.55;
  rail.classList.toggle('is-visible', !inHero && !inPolicies);

  if (inHero || inPolicies) {
    stage.setAccent(GOLD_RGB);
    if (inHero) currentChapter = -1;
  }

  for (const sec of chapters) {
    const r = sec.getBoundingClientRect();
    if (r.top < vh * 0.88 && r.bottom > vh * 0.12) {
      sec.classList.add('is-in');
    }
    if (!reducedMotion) {
      const p = (vh - r.top) / (vh + r.height);
      sec.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
    }
  }
}
window.addEventListener('scroll', () => {
  if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScroll);
}, { passive: true });
window.addEventListener('resize', updateScroll);
updateScroll();

window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && modal.classList.contains('is-open')) {
    closeCinema();
    return;
  }
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (splash.isIntro() && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    splash.skip();
    return;
  }
  if (modal.classList.contains('is-open')) return;

  if (e.key === 'j' || e.key === 'J') {
    const next = Math.min(PROJECTS.length - 1, currentChapter + 1);
    cinematicScrollTo(document.getElementById(PROJECTS[next].slug));
  } else if (e.key === 'k' || e.key === 'K') {
    if (currentChapter <= 0) {
      cinematicScrollTo(hero);
    } else {
      cinematicScrollTo(document.getElementById(PROJECTS[currentChapter - 1].slug));
    }
  }
});
