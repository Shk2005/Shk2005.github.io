import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/ibm-plex-mono/500.css';

import './styles/v3.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

import {
  AGENSI_SKILLS,
  PROFILE,
  SCREENING_FILMS,
  SOCIAL_CHANNELS,
  SYSTEM_LAYERS,
} from './data/site';
import { SoundEngine } from './audio/soundEngine';
import { HeroScene, type SceneTelemetry } from './webgl/HeroScene';
import { TrenchGameEngine, type GameHudState } from './webgl/TrenchGameEngine';
import { renderCinemaMonitor, renderFlagshipApp, renderInspectorContent } from './components/sections';

gsap.registerPlugin(ScrollTrigger);

declare global {
  interface Window {
    __SRINATH_V3_SCENES__?: () => {
      hero: SceneTelemetry | null;
      flight: SceneTelemetry | null;
      flightMode: string;
    };
  }
}

const baseUrl = import.meta.env.BASE_URL;
const sound = new SoundEngine();

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    document.body.removeChild(area);
  }
}

function initPointerReticle(): void {
  const reticle = document.getElementById('pointer-reticle');
  if (!reticle || window.matchMedia('(pointer: coarse)').matches) return;

  let tx = -100;
  let ty = -100;
  let cx = -100;
  let cy = -100;
  let visible = false;

  const setX = gsap.quickSetter(reticle, 'x', 'px');
  const setY = gsap.quickSetter(reticle, 'y', 'px');

  window.addEventListener(
    'pointermove',
    (e) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        cx = tx;
        cy = ty;
        reticle.classList.add('is-visible');
      }
      const interactive = Boolean((e.target as HTMLElement | null)?.closest('[data-interactive="true"], a, button'));
      reticle.classList.toggle('is-interactive', interactive);
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    visible = false;
    reticle.classList.remove('is-visible');
  });

  gsap.ticker.add(() => {
    if (!visible) return;
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    setX(cx);
    setY(cy);
  });
}

function initMagneticButtons(): void {
  if (window.matchMedia('(pointer: coarse)').matches) return;
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const rect = btn.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      gsap.to(btn, {
        x: nx * 8,
        y: ny * 6,
        duration: 0.28,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    });
    btn.addEventListener('pointerleave', () => {
      gsap.to(btn, {
        x: 0,
        y: 0,
        duration: 0.42,
        ease: 'elastic.out(1, 0.45)',
        overwrite: 'auto',
      });
    });
  });
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  root.innerHTML = renderFlagshipApp(baseUrl);

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Sound toggle (strictly muted by default)
  const soundBtn = document.getElementById('sound-toggle-btn');
  soundBtn?.addEventListener('click', () => {
    const active = sound.toggle();
    soundBtn.setAttribute('aria-pressed', String(active));
    soundBtn.textContent = active ? 'Sound on' : 'Sound off';
  });

  // Exact Lenis + GSAP ScrollTrigger sync pattern
  let lenis: Lenis | null = null;
  if (!prefersReduced) {
    lenis = new Lenis({ autoRaf: false, lerp: 0.085 });
    lenis.on('scroll', ScrollTrigger.update);

    // Subtle kinetic velocity skew on display chapter headings (clamped strictly to ±0.85deg)
    const kineticTitles = Array.from(document.querySelectorAll<HTMLElement>('[data-title-reveal]'));
    lenis.on('scroll', ({ velocity }: { velocity: number }) => {
      const skew = Math.max(-0.85, Math.min(0.85, velocity * 0.018));
      gsap.to(kineticTitles, {
        skewY: skew,
        duration: 0.45,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });

    gsap.ticker.add((time) => lenis?.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToSection = (selector: string) => {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.0 });
    else el.scrollIntoView({ behavior: 'auto' });
  };

  document.querySelectorAll<HTMLElement>('[data-scroll-target]').forEach((el) => {
    el.addEventListener('click', (e) => {
      const target = el.dataset.scrollTarget;
      if (!target) return;
      e.preventDefault();
      sound.playClick(480);
      scrollToSection(target);
    });
  });

  document.getElementById('back-to-top-btn')?.addEventListener('click', () => {
    sound.playClick(520);
    if (lenis) lenis.scrollTo(0, { duration: 1.0 });
    else window.scrollTo({ top: 0, behavior: 'auto' });
  });

  // Header frosted glass + adaptive light/dark polarity across all 5 alternating chapters
  const headerEl = document.getElementById('site-header');
  const markImg = document.getElementById('brand-mark-img') as HTMLImageElement | null;
  const themeChapters = Array.from(document.querySelectorAll<HTMLElement>('[data-theme-chapter]'));
  let currentDark = false;
  let currentScrolled = false;

  const syncHeader = () => {
    const scrolled = window.scrollY > 24;
    if (scrolled !== currentScrolled) {
      currentScrolled = scrolled;
      headerEl?.classList.toggle('is-scrolled', scrolled);
    }

    const probeY = 48;
    let isDark = false;
    for (const sec of themeChapters) {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= probeY && rect.bottom > probeY) {
        isDark = sec.dataset.themeChapter === 'dark';
        break;
      }
    }
    if (isDark !== currentDark) {
      currentDark = isDark;
      headerEl?.classList.toggle('is-dark', isDark);
      if (markImg) {
        markImg.src = isDark ? `${baseUrl}assets/logo-mark-dark.svg` : `${baseUrl}assets/logo-mark-light.svg`;
      }
    }
  };
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  // Chapter 01: Isolated 3D Folded S-Ribbon Hero Monolith
  const heroStage = document.getElementById('hero-webgl-stage');
  let heroEngine: HeroScene | null = null;
  if (heroStage) {
    heroEngine = new HeroScene(heroStage, () => heroStage.classList.add('is-fallback'));
  }

  const tierButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tier-button'));
  let lockedTier = -1;
  const applyTier = (tier: number) => {
    tierButtons.forEach((b, i) => b.classList.toggle('is-active', i === tier));
    heroEngine?.setActiveTier(tier);
  };
  tierButtons.forEach((btn) => {
    const idx = Number(btn.dataset.tier ?? -1);
    btn.addEventListener('mouseenter', () => {
      sound.playTick(760 + idx * 120);
      applyTier(idx);
    });
    btn.addEventListener('mouseleave', () => applyTier(lockedTier));
    btn.addEventListener('click', () => {
      sound.playClick(430 + idx * 80);
      lockedTier = lockedTier === idx ? -1 : idx;
      applyTier(lockedTier);
    });
  });

  // Chapter 02: Playable 60fps Endless Leveled 3D "Orbital Trench Run"
  const trenchEl = document.getElementById('trench-viewport');
  const hudScore = document.getElementById('hud-score');
  const hudBest = document.getElementById('hud-best');
  const hudSector = document.getElementById('hud-sector');
  const hudCombo = document.getElementById('hud-combo');
  const hudSpeed = document.getElementById('hud-speed');
  const flightOverlay = document.getElementById('flight-overlay');
  const flightCard = document.getElementById('flight-card');
  const overlayTitle = document.getElementById('flight-overlay-title');
  const overlaySub = document.getElementById('flight-overlay-sub');
  const launchBtn = document.getElementById('launch-flight-btn');
  const exitFlightBtn = document.getElementById('exit-flight-btn');
  const postFilmsBtn = document.getElementById('post-flight-films-btn');
  const liveBanner = document.getElementById('flight-live-banner');
  const sectorBandEls = Array.from(document.querySelectorAll<HTMLElement>('[data-sector-band]'));

  const updateGameHud = (state: GameHudState) => {
    const sectorCode = String(state.sector).padStart(2, '0');

    if (hudScore) {
      hudScore.textContent = state.score.toLocaleString();
      hudScore.className = `hud-pill__val ${state.mode === 'gameover' ? 'is-rust' : state.score > 0 ? 'is-pass' : 'is-teal'}`;
    }
    if (hudBest) hudBest.textContent = state.bestScore.toLocaleString();
    if (hudSector) hudSector.textContent = sectorCode;
    if (hudCombo) {
      hudCombo.textContent = `${state.combo}x`;
      hudCombo.className = `hud-pill__val ${state.combo >= 3 ? 'is-pass' : state.combo >= 2 ? 'is-teal' : ''}`;
    }
    if (hudSpeed) hudSpeed.textContent = `${state.speedKts} KTS`;

    sectorBandEls.forEach((el) => {
      const band = Number(el.dataset.sectorBand ?? 1);
      const isActive = band < 4 ? state.sector === band : state.sector >= 4;
      const isCleared = band < 4 && state.sector > band;
      el.classList.toggle('is-active', isActive);
      el.classList.toggle('is-cleared', isCleared);
    });

    if (flightOverlay) {
      flightOverlay.classList.toggle('is-hidden', state.mode === 'playing');
    }
    if (flightCard) {
      flightCard.classList.toggle('is-gameover', state.mode === 'gameover');
    }
    if (exitFlightBtn) {
      exitFlightBtn.style.display = state.mode === 'playing' ? 'inline-flex' : 'none';
    }
    if (liveBanner) {
      liveBanner.textContent = state.bannerText;
      liveBanner.className = `flight-live-banner${state.mode === 'playing' ? ' is-visible' : ''}${
        state.bannerTone === 'pass' ? ' is-pass' : state.bannerTone === 'defect' ? ' is-defect' : ''
      }`;
    }

    if (state.mode === 'gameover') {
      if (overlayTitle) {
        overlayTitle.textContent = `Game Over: ${state.score.toLocaleString()} pts`;
      }
      if (overlaySub) {
        overlaySub.textContent = `Reached Sector ${sectorCode} with ${state.gatesCleared} gates cleared in ${state.elapsedSec}s. Best: ${state.bestScore.toLocaleString()}. Press Enter or R to retry.`;
      }
      if (launchBtn) launchBtn.textContent = 'Retry flight';
      if (postFilmsBtn) postFilmsBtn.style.display = 'inline-flex';
    } else if (state.mode === 'autopilot') {
      if (overlayTitle) overlayTitle.textContent = 'Orbital Trench Run';
      if (overlaySub) {
        overlaySub.textContent =
          'Endless leveled flight. Steer with mouse, touch drag, or WASD / Arrow keys. Hold Space or click to boost.';
      }
      if (launchBtn) launchBtn.textContent = 'Launch flight';
      if (postFilmsBtn) postFilmsBtn.style.display = 'none';
    }
  };

  let flightEngine: TrenchGameEngine | null = null;
  if (trenchEl) {
    flightEngine = new TrenchGameEngine(trenchEl, sound, updateGameHud);
  }

  launchBtn?.addEventListener('click', () => flightEngine?.startMission());
  exitFlightBtn?.addEventListener('click', () => flightEngine?.exitToAutopilot());

  // Chapter 03: Commercial Reel Archive (auto-ducks orchestral score during video playback + prevents raw save menu)
  const monitorEl = document.getElementById('cinema-monitor');
  const playlistBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.reel-item'));

  const bindMonitorActions = () => {
    const videoEl = document.getElementById('screening-video') as HTMLVideoElement | null;
    if (videoEl) {
      videoEl.addEventListener('play', () => sound.setVideoPlaying(true));
      videoEl.addEventListener('pause', () => sound.setVideoPlaying(false));
      videoEl.addEventListener('ended', () => sound.setVideoPlaying(false));
      videoEl.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  };
  bindMonitorActions();

  const selectFilm = (filmId: string) => {
    const found = SCREENING_FILMS.find((f) => f.id === filmId);
    if (!found || !monitorEl) return;
    sound.setVideoPlaying(false);
    playlistBtns.forEach((btn) => btn.setAttribute('aria-selected', String(btn.dataset.filmId === filmId)));
    monitorEl.innerHTML = renderCinemaMonitor(found, baseUrl);
    bindMonitorActions();
    if (!prefersReduced) {
      gsap.fromTo(
        monitorEl,
        { opacity: 0.72, y: 8 },
        { opacity: 1, y: 0, duration: 0.34, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }
  };

  playlistBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playClick(460);
      if (btn.dataset.filmId) selectFilm(btn.dataset.filmId);
    });
  });

  // Chapter 04: Interactive 4-Layer Pipeline Explorer
  const pipelineNodes = Array.from(document.querySelectorAll<HTMLButtonElement>('.pipeline-node'));
  const inspector = document.getElementById('pipeline-inspector');
  const traceLine = document.getElementById('pipeline-active-trace');
  const traceHeights = ['14%', '38%', '68%', '100%'];

  const selectLayer = (idx: number) => {
    const layer = SYSTEM_LAYERS[idx];
    if (!layer || !inspector) return;
    pipelineNodes.forEach((n, i) => n.setAttribute('aria-selected', String(i === idx)));
    inspector.setAttribute('aria-labelledby', `layer-tab-${layer.id}`);
    if (traceLine) traceLine.setAttribute('y2', traceHeights[idx] ?? '100%');

    if (prefersReduced) {
      inspector.innerHTML = renderInspectorContent(layer);
      return;
    }
    gsap.to(inspector, {
      opacity: 0.25,
      y: 6,
      duration: 0.13,
      ease: 'power2.in',
      onComplete: () => {
        inspector.innerHTML = renderInspectorContent(layer);
        gsap.fromTo(
          inspector,
          { opacity: 0.25, y: -6 },
          { opacity: 1, y: 0, duration: 0.26, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      },
    });
  };

  pipelineNodes.forEach((node, idx) => {
    node.addEventListener('click', () => {
      sound.playClick(450 + idx * 65);
      selectLayer(idx);
    });
  });

  // Unified One-Tap Copy Email + Native Share (Chapter 05 & Quick Links Drawer)
  const bindCopyEmail = (btnId: string) => {
    const btn = document.getElementById(btnId);
    btn?.addEventListener('click', async () => {
      sound.playClick(640);
      await copyText(PROFILE.email);
      btn.textContent = 'Email copied';
      btn.classList.add('is-copied');
      window.setTimeout(() => {
        btn.textContent = 'Copy email';
        btn.classList.remove('is-copied');
      }, 2200);
    });
  };
  bindCopyEmail('copy-email-main');
  bindCopyEmail('copy-email-drawer');

  const bindShare = (btnId: string, idleLabel: string) => {
    const btn = document.getElementById(btnId);
    btn?.addEventListener('click', async () => {
      sound.playClick(540);
      if (navigator.share) {
        try {
          await navigator.share({ title: PROFILE.name, text: PROFILE.heroSubcopy, url: PROFILE.siteUrl });
          return;
        } catch {
          // Fall back cleanly to URL copy
        }
      }
      await copyText(PROFILE.siteUrl);
      btn.textContent = 'Link copied';
      window.setTimeout(() => {
        btn.textContent = idleLabel;
      }, 2200);
    });
  };
  bindShare('share-site-main', 'Share site');
  bindShare('share-site-drawer', 'Share');

  // Slide-Over Quick Links Hub Drawer
  const drawer = document.getElementById('links-drawer');
  const drawerBackdrop = document.getElementById('links-drawer-backdrop');
  const openDrawer = () => {
    sound.playClick(520);
    drawer?.classList.add('is-open');
    drawer?.setAttribute('aria-hidden', 'false');
    drawerBackdrop?.classList.add('is-open');
    drawerBackdrop?.setAttribute('aria-hidden', 'false');
    lenis?.stop();
  };
  const closeDrawer = () => {
    if (!drawer?.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawerBackdrop?.classList.remove('is-open');
    drawerBackdrop?.setAttribute('aria-hidden', 'true');
    lenis?.start();
  };

  document.getElementById('open-links-drawer-btn')?.addEventListener('click', openDrawer);
  document.getElementById('hero-links-btn')?.addEventListener('click', openDrawer);
  document.getElementById('close-links-drawer-btn')?.addEventListener('click', closeDrawer);
  drawerBackdrop?.addEventListener('click', closeDrawer);

  document.querySelectorAll<HTMLElement>('[data-drawer-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sel = btn.dataset.drawerJump;
      closeDrawer();
      if (sel) scrollToSection(sel);
    });
  });

  // Cmd+K Quick Launcher Modal
  const cmdBackdrop = document.getElementById('cmd-backdrop');
  const cmdInput = document.getElementById('cmd-input') as HTMLInputElement | null;
  const cmdResults = document.getElementById('cmd-results');

  const commands = [
    {
      title: 'Launch 3D Orbital Trench Run',
      meta: 'Endless leveled arcade',
      keywords: 'game play 3d flight trench orbital astro star wars',
      run: () => {
        scrollToSection('#flight');
        window.setTimeout(() => flightEngine?.startMission(), 450);
      },
    },
    ...SCREENING_FILMS.map((film) => ({
      title: `Watch: ${film.title}`,
      meta: film.category,
      keywords: `film video reel watch instagram ${film.title} ${film.category}`,
      run: () => {
        selectFilm(film.id);
        scrollToSection('#films');
      },
    })),
    ...AGENSI_SKILLS.filter((skill) => skill.status === 'live' && Boolean(skill.href)).map((skill) => ({
      title: skill.name,
      meta: skill.statusLabel,
      keywords: `skill tool agensi github ${skill.name} ${skill.role}`,
      run: () => window.open(skill.href, '_blank', 'noopener,noreferrer'),
    })),
    ...SOCIAL_CHANNELS.map((ch) => ({
      title: ch.name,
      meta: ch.handle,
      keywords: `social link ${ch.name} ${ch.handle} ${ch.keywords.join(' ')}`,
      run: () => window.open(ch.href, '_blank', 'noopener,noreferrer'),
    })),
    {
      title: 'Copy email address',
      meta: PROFILE.email,
      keywords: 'email mail contact copy gmail',
      run: () => void copyText(PROFILE.email),
    },
  ];

  let filteredCmds = commands;
  let cmdIndex = 0;

  const renderCmdList = () => {
    if (!cmdResults) return;
    cmdResults.innerHTML = filteredCmds.length
      ? filteredCmds
          .map(
            (c, i) => `
              <button type="button" class="cmd-item${i === cmdIndex ? ' is-selected' : ''}" data-cmd-i="${i}">
                <span class="cmd-item__title">${c.title}</span>
                <span class="cmd-item__meta">${c.meta}</span>
              </button>
            `
          )
          .join('')
      : `<div style="padding:18px; font-size:13.5px; color:var(--ink-secondary); text-align:center;">No matching items.</div>`;

    cmdResults.querySelectorAll<HTMLButtonElement>('.cmd-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = filteredCmds[Number(btn.dataset.cmdI ?? 0)];
        closeCmd();
        entry?.run();
      });
    });
  };

  const openCmd = () => {
    if (!cmdBackdrop || !cmdInput) return;
    sound.playClick(580);
    cmdBackdrop.classList.add('is-open');
    cmdBackdrop.setAttribute('aria-hidden', 'false');
    cmdInput.value = '';
    filteredCmds = commands;
    cmdIndex = 0;
    renderCmdList();
    lenis?.stop();
    window.setTimeout(() => cmdInput.focus(), 20);
  };

  const closeCmd = () => {
    if (!cmdBackdrop?.classList.contains('is-open')) return;
    cmdBackdrop.classList.remove('is-open');
    cmdBackdrop.setAttribute('aria-hidden', 'true');
    lenis?.start();
  };

  document.getElementById('open-cmd-btn')?.addEventListener('click', openCmd);
  cmdBackdrop?.addEventListener('click', (e) => {
    if (e.target === cmdBackdrop) closeCmd();
  });
  cmdInput?.addEventListener('input', () => {
    const q = cmdInput.value.trim().toLowerCase();
    filteredCmds = q
      ? commands.filter((c) => `${c.title} ${c.meta} ${c.keywords}`.toLowerCase().includes(q))
      : commands;
    cmdIndex = 0;
    renderCmdList();
  });

  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdBackdrop?.classList.contains('is-open')) closeCmd();
      else openCmd();
      return;
    }
    if (e.key === 'Escape') {
      closeCmd();
      closeDrawer();
      return;
    }
    if (!cmdBackdrop?.classList.contains('is-open')) return;
    if (e.key === 'ArrowDown' && filteredCmds.length) {
      e.preventDefault();
      cmdIndex = (cmdIndex + 1) % filteredCmds.length;
      renderCmdList();
    } else if (e.key === 'ArrowUp' && filteredCmds.length) {
      e.preventDefault();
      cmdIndex = (cmdIndex - 1 + filteredCmds.length) % filteredCmds.length;
      renderCmdList();
    } else if (e.key === 'Enter' && filteredCmds[cmdIndex]) {
      e.preventDefault();
      const entry = filteredCmds[cmdIndex];
      closeCmd();
      entry.run();
    }
  });

  // Award-Grade Entrance, Scrubbed Transitions & Tactile Micro-Physics
  if (!prefersReduced) {
    // 1. Opening reveal (< 850ms, never blocking content)
    gsap.fromTo(
      '[data-reveal]',
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
    gsap.fromTo(
      '[data-reveal-stage]',
      { scale: 0.95, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.8, delay: 0.08, ease: 'power3.out', clearProps: 'transform,opacity' }
    );

    // 2. Calibrated Hairline Scroll Progress Rail
    const progressEl = document.getElementById('scroll-progress-bar');
    if (progressEl) {
      gsap.to(progressEl, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: document.body,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      });
    }

    // 3. Hero 3D S-Ribbon scroll-driven rotation progress
    ScrollTrigger.create({
      trigger: '#hero-chapter',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => heroEngine?.setScrollProgress(self.progress),
    });

    // 4. GPU-composited scrubbed architectural entrance on dark showcase shells (transform-only, zero WebGL clip repaint)
    document.querySelectorAll<HTMLElement>('[data-scrub-shell]').forEach((shell) => {
      gsap.fromTo(
        shell,
        { y: 36, scale: 0.985, opacity: 0.85 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: shell,
            start: 'top 92%',
            end: 'top 38%',
            scrub: 0.35,
          },
        }
      );
    });

    // 5. Crisp editorial clip-path unmasked reveals for chapter display headlines
    document.querySelectorAll<HTMLElement>('[data-title-reveal]').forEach((title) => {
      gsap.fromTo(
        title,
        { y: 28, clipPath: 'inset(0 0 100% 0)', opacity: 0.2 },
        {
          y: 0,
          clipPath: 'inset(0 0 0% 0)',
          opacity: 1,
          duration: 0.85,
          ease: 'power4.out',
          clearProps: 'clipPath,opacity,transform',
          scrollTrigger: { trigger: title, start: 'top 88%', once: true },
        }
      );
    });

    // 6. Smooth scroll-linked elevation reveals on chapter blocks
    document.querySelectorAll<HTMLElement>('[data-scroll-reveal]').forEach((block) => {
      gsap.fromTo(
        block,
        { y: 26, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: block, start: 'top 87%', once: true },
        }
      );
    });

    // 7. Architectural staggered group entrances (playlist, pipeline nodes, skills, social cards)
    document.querySelectorAll<HTMLElement>('[data-stagger-group]').forEach((group) => {
      const items = group.querySelectorAll<HTMLElement>('[data-stagger-item]');
      if (!items.length) return;
      gsap.fromTo(
        items,
        { y: 16, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.56,
          stagger: 0.055,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: group, start: 'top 86%', once: true },
        }
      );
    });

    initMagneticButtons();
  }

  initPointerReticle();

  window.__SRINATH_V3_SCENES__ = () => ({
    hero: heroEngine?.getTelemetry() ?? null,
    flight: flightEngine?.getTelemetry() ?? null,
    flightMode: flightEngine?.getMode() ?? 'unavailable',
  });

  window.addEventListener('beforeunload', () => {
    heroEngine?.dispose();
    flightEngine?.dispose();
    lenis?.destroy();
    ScrollTrigger.getAll().forEach((t) => t.kill());
  });
}

bootstrap();
