import {
  ADDITIONAL_REPOS,
  AGENSI_SKILLS,
  HERO_PILLARS,
  PRIVATE_ARCHIVE_NOTE,
  PRODUCTION_WORKFLOW,
  PROFILE,
  SCREENING_FILMS,
  SCREENING_RIGHTS_NOTICE,
  SOCIAL_CHANNELS,
  SYSTEM_LAYERS,
  type ScreeningFilm,
  type SystemLayer,
} from '../data/site';

export function renderCinemaMonitor(film: ScreeningFilm, baseUrl: string): string {
  const specsHtml = film.specs
    .map(
      (m) => `
        <div>
          <span class="cinema-stat-val">${m.value}</span>
          <span class="cinema-stat-lbl">${m.label}</span>
        </div>
      `
    )
    .join('');

  return `
    <div class="cinema-bezel ${film.aspect === '16:9' ? 'is-widescreen' : 'is-portrait'}">
      <video
        id="screening-video"
        class="cinema-video${film.aspect === '9:16' ? ' is-vertical' : ''}"
        controls
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        playsinline
        preload="none"
        poster="${baseUrl}${film.posterSrc}"
        src="${baseUrl}${film.videoSrc}"
      ></video>
    </div>

    <div class="cinema-meta">
      <div>
        <span class="cinema-meta__cat">${film.index} / ${film.category} (${film.aspect})</span>
        <h3 class="cinema-meta__title">${film.title}</h3>
        <p class="cinema-role-credit">${film.roleCredit}</p>
      </div>
      <div class="cinema-meta__controls">
        ${
          film.instagramUrl
            ? `<a
                href="${film.instagramUrl}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-secondary"
                data-interactive="true"
              >Watch live on Instagram</a>`
            : `<span class="cinema-origin-pill">Independent work</span>`
        }
      </div>
    </div>

    <div class="cinema-metrics-bar">${specsHtml}</div>

    <div class="cinema-notes">
      <p>${film.summary}</p>
      <p>${film.directionNote}</p>
    </div>
  `;
}

export function renderInspectorContent(layer: SystemLayer): string {
  const telemetryHtml = layer.metrics
    .map(
      (m) => `
        <div class="telemetry-row">
          <span class="telemetry-row__name">${m.label}</span>
          <span class="telemetry-val telemetry-val--before">${m.before}</span>
          <span class="telemetry-val telemetry-val--sep" aria-hidden="true">to</span>
          <span class="telemetry-val telemetry-val--after">${m.after}</span>
        </div>
      `
    )
    .join('');

  const linksHtml = layer.links?.length
    ? `
      <div class="inspector-links">
        ${layer.links
          .map(
            (link) => `
              <a
                href="${link.href}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-ghost-dark"
                data-interactive="true"
              >${link.label}</a>
            `
          )
          .join('')}
      </div>
    `
    : '';

  return `
    <div class="inspector-head">
      <div>
        <span class="inspector-num">${layer.index}</span>
        <h3 class="inspector-title">${layer.title}</h3>
      </div>
      <span class="inspector-stack">${layer.tooling}</span>
    </div>

    <p class="inspector-summary">${layer.summary}</p>

    <div class="inspector-flow">
      <div class="inspector-flow__row">
        <span class="inspector-flow__label">Input</span>
        <p class="inspector-flow__value">${layer.input}</p>
      </div>
      <div class="inspector-flow__row">
        <span class="inspector-flow__label">Guardrail</span>
        <p class="inspector-flow__value">${layer.guardrail}</p>
      </div>
      <div class="inspector-flow__row">
        <span class="inspector-flow__label">Verified output</span>
        <p class="inspector-flow__value">${layer.output}</p>
      </div>
    </div>

    <div class="telemetry-panel">
      <p class="telemetry-panel__caption">Before and after</p>
      ${telemetryHtml}
    </div>

    ${linksHtml}
  `;
}

const SECTOR_BANDS = [
  { band: 1, code: 'Sector 01', name: 'Approach', detail: 'Single defect blocks' },
  { band: 2, code: 'Sector 02', name: 'Crosswind', detail: 'Sweeping laser barriers' },
  { band: 3, code: 'Sector 03', name: 'Trench Lock', detail: 'Multi-axis weave' },
  { band: 4, code: 'Sector 04+', name: 'Hyper-Loop', detail: 'Endless top speed' },
] as const;

export function renderFlagshipApp(baseUrl: string): string {
  const defaultFilm = SCREENING_FILMS[0];
  const defaultLayerIdx = 1;
  const defaultLayer = SYSTEM_LAYERS[defaultLayerIdx];

  const tierButtons = HERO_PILLARS.map(
    (p, idx) => `
      <button type="button" class="tier-button" data-tier="${idx}" data-interactive="true">
        <span class="tier-button__num">${p.index}</span>
        <span class="tier-button__label">${p.label}</span>
      </button>
    `
  ).join('');

  const sectorStripHtml = SECTOR_BANDS.map(
    (s) => `
      <div class="sector-band${s.band === 1 ? ' is-active' : ''}" data-sector-band="${s.band}">
        <span class="sector-band__top">
          <span class="sector-band__code">${s.code}</span>
          <span class="sector-band__name">${s.name}</span>
        </span>
        <span class="sector-band__detail">${s.detail}</span>
      </div>
    `
  ).join('');

  const playlistHtml = SCREENING_FILMS.map(
    (film, idx) => `
      <button
        type="button"
        role="tab"
        aria-selected="${idx === 0}"
        class="reel-item"
        data-film-id="${film.id}"
        data-stagger-item
        data-interactive="true"
      >
        <span class="reel-thumb">
          <img src="${baseUrl}${film.posterSrc}" alt="${film.title} poster frame" loading="lazy" />
        </span>
        <span>
          <span class="reel-item__meta">
            <span class="reel-item__cat">${film.category}</span>
            <span class="reel-item__dur">${film.duration}</span>
          </span>
          <span class="reel-item__title" style="display:block;">${film.title}</span>
          <span class="reel-item__proof" style="display:block;">${film.roleCredit}</span>
        </span>
      </button>
    `
  ).join('');

  const pipelineNodesHtml = SYSTEM_LAYERS.map(
    (layer, idx) => `
      <button
        type="button"
        role="tab"
        id="layer-tab-${layer.id}"
        aria-selected="${idx === defaultLayerIdx}"
        aria-controls="pipeline-inspector"
        class="pipeline-node"
        data-layer-index="${idx}"
        data-stagger-item
        data-interactive="true"
      >
        <span class="pipeline-node__dot" aria-hidden="true"></span>
        <span class="pipeline-node__meta">
          <span class="pipeline-node__num">${layer.index}</span>
          <span class="pipeline-node__title">${layer.title}</span>
        </span>
        <span class="pipeline-node__tooling">${layer.tooling}</span>
      </button>
    `
  ).join('');

  const agensiHtml = AGENSI_SKILLS.map((skill, idx) => {
    const isLinked = (skill.status === 'live' || skill.status === 'ready') && Boolean(skill.href);
    const isLive = skill.status === 'live';
    const numStr = String(idx + 1).padStart(2, '0');
    const nameHtml = isLinked
      ? `<a href="${skill.href}" target="_blank" rel="noopener noreferrer" class="agensi-dark-row__name" data-interactive="true">${skill.name}</a>`
      : `<span class="agensi-dark-row__name is-muted">${skill.name}</span>`;

    const rightHtml = isLinked
      ? `
          <span class="agensi-dark-row__badge ${isLive ? 'is-live' : 'is-upcoming'}">${skill.statusLabel}</span>
          <a href="${skill.href}" target="_blank" rel="noopener noreferrer" class="agensi-dark-row__link" data-interactive="true">${skill.primaryLabel ?? 'GitHub'}</a>
          ${
            skill.secondaryHref
              ? `<a href="${skill.secondaryHref}" target="_blank" rel="noopener noreferrer" class="agensi-dark-row__link" data-interactive="true">${skill.secondaryLabel ?? 'Agensi'}</a>`
              : ''
          }
        `
      : `<span class="agensi-dark-row__badge is-upcoming">${skill.statusLabel}</span>`;

    return `
      <div class="agensi-dark-row${isLinked ? '' : ' is-upcoming'}" data-stagger-item>
        <span class="agensi-dark-row__num">${numStr}</span>
        ${nameHtml}
        <span class="agensi-dark-row__role">${skill.role}</span>
        <span class="agensi-dark-row__right">${rightHtml}</span>
      </div>
    `;
  }).join('');

  const extraReposHtml = ADDITIONAL_REPOS.length
    ? ADDITIONAL_REPOS.map(
        (repo, idx) => `
          <div class="agensi-dark-row" data-stagger-item>
            <span class="agensi-dark-row__num">${String(AGENSI_SKILLS.length + idx + 1).padStart(2, '0')}</span>
            <a href="${repo.href}" target="_blank" rel="noopener noreferrer" class="agensi-dark-row__name" data-interactive="true">${repo.name}</a>
            <span class="agensi-dark-row__role">${repo.summary}</span>
            <span class="agensi-dark-row__right">
              <span class="agensi-dark-row__badge is-live">${repo.proof}</span>
              <a href="${repo.href}" target="_blank" rel="noopener noreferrer" class="agensi-dark-row__link" data-interactive="true">GitHub</a>
            </span>
          </div>
        `
      ).join('')
    : '';

  const socialGridHtml = SOCIAL_CHANNELS.map(
    (ch) => `
      <a href="${ch.href}" target="_blank" rel="noopener noreferrer" class="social-card" data-stagger-item data-interactive="true">
        <span class="social-card__top">
          <span class="social-card__name">${ch.name}</span>
          <span class="social-card__handle">${ch.handle}</span>
        </span>
        <span class="social-card__role">${ch.role}</span>
      </a>
    `
  ).join('');

  return `
    <div class="paper-grain" aria-hidden="true"></div>
    <div class="pointer-reticle" id="pointer-reticle" aria-hidden="true"></div>

    <header class="site-header" id="site-header">
      <div class="site-header__inner">
        <a href="#top" class="brand-lockup" data-scroll-target="#top" data-interactive="true" aria-label="${PROFILE.name} home">
          <img src="${baseUrl}assets/logo-mark-light.svg" alt="" class="brand-lockup__mark" id="brand-mark-img" width="20" height="31" />
          <span class="brand-lockup__wordmark">${PROFILE.shortName}</span>
        </a>

        <nav class="site-nav" aria-label="Primary">
          <a href="#flight" class="site-nav__link" data-scroll-target="#flight" data-interactive="true">Flight</a>
          <a href="#films" class="site-nav__link" data-scroll-target="#films" data-interactive="true">Films</a>
          <a href="#systems" class="site-nav__link" data-scroll-target="#systems" data-interactive="true">Systems</a>
          <a href="#links" class="site-nav__link" data-scroll-target="#links" data-interactive="true">Links</a>
        </nav>

        <div class="header-controls">
          <button type="button" class="hdr-btn" id="open-links-drawer-btn" data-interactive="true">Links</button>
          <button type="button" class="hdr-btn" id="open-cmd-btn" data-interactive="true" aria-label="Open quick launcher">
            <span class="hdr-cmd-label">Jump</span>
            <span class="keycap">⌘K</span>
          </button>
          <button
            type="button"
            class="hdr-btn"
            id="sound-toggle-btn"
            aria-pressed="false"
            aria-label="Toggle cinematic score and interface sound"
            data-interactive="true"
          >Sound off</button>
        </div>
      </div>
      <div class="scroll-progress-bar" id="scroll-progress-bar" aria-hidden="true"></div>
    </header>

    <main id="top">
      <!-- Chapter 01: Warm Alabaster Editorial Hero + 3D S-Ribbon Monolith -->
      <section class="hero-chapter" id="hero-chapter" data-theme-chapter="light" aria-labelledby="hero-heading">
        <div class="hero-chapter__guide" aria-hidden="true"></div>
        <div class="hero-grid">
          <div>
            <p class="hero-role" data-reveal>${PROFILE.name}, ${PROFILE.role}</p>
            <h1 class="hero-headline" id="hero-heading" data-reveal>
              <span class="hero-headline__line">Systems that turn</span>
              <span class="hero-headline__line">
                AI into
                <span class="hero-figma-selection">
                  <em>${PROFILE.thesisHighlight}</em>
                  <span class="figma-handle fh-tl" aria-hidden="true"></span>
                  <span class="figma-handle fh-tr" aria-hidden="true"></span>
                  <span class="figma-handle fh-bl" aria-hidden="true"></span>
                  <span class="figma-handle fh-br" aria-hidden="true"></span>
                </span>
              </span>
            </h1>
            <p class="hero-subcopy" data-reveal>${PROFILE.heroSubcopy}</p>
            <div class="hero-actions" data-reveal>
              <a href="#flight" class="btn-primary" data-magnetic data-scroll-target="#flight" data-interactive="true">Launch 3D flight</a>
              <a href="#films" class="btn-secondary" data-scroll-target="#films" data-interactive="true">Watch films</a>
              <button type="button" class="btn-secondary" id="hero-links-btn" data-interactive="true">Quick links</button>
            </div>
            <div class="hero-tiers" role="group" aria-label="Architecture tiers" data-reveal>
              ${tierButtons}
            </div>
          </div>

          <div class="hero-stage-column" data-reveal-stage>
            <div class="hero-stage" id="hero-webgl-stage" data-interactive="true">
              <div class="hero-stage__fallback">
                <img src="${baseUrl}assets/logo-mark-light.svg" alt="Folded S ribbon prism emblem" />
              </div>
            </div>
            <p class="stage-caption">Drag to rotate. Hover a tier to inspect.</p>
          </div>
        </div>
      </section>

      <!-- Chapter 02: Playable 3D Endless Leveled "Orbital Trench Run" (Obsidian Glass) -->
      <section class="chapter chapter-flight" id="flight" data-theme-chapter="dark" aria-labelledby="flight-heading">
        <div class="chapter__inner">
          <div class="chapter__header" data-scroll-reveal>
            <div>
              <p class="chapter__kicker">Interactive 3D arcade</p>
              <h2 class="chapter__title" id="flight-heading" data-title-reveal>
                Fly the endless <em>orbital trench.</em>
              </h2>
            </div>
            <p class="chapter__lead">
              Steer the S-Ribbon starfighter through escalating orbital sectors, build combo multipliers across gates, and dodge red barriers. One impact ends the run.
            </p>
          </div>

          <div class="cockpit-shell" data-scrub-shell>
            <div class="cockpit-hud-top">
              <div class="hud-metrics">
                <div class="hud-pill">
                  <span class="hud-pill__label">Score</span>
                  <span class="hud-pill__val is-pass" id="hud-score">0</span>
                </div>
                <div class="hud-pill">
                  <span class="hud-pill__label">Best</span>
                  <span class="hud-pill__val" id="hud-best">0</span>
                </div>
                <div class="hud-pill">
                  <span class="hud-pill__label">Sector</span>
                  <span class="hud-pill__val is-teal" id="hud-sector">01</span>
                </div>
                <div class="hud-pill">
                  <span class="hud-pill__label">Combo</span>
                  <span class="hud-pill__val" id="hud-combo">1x</span>
                </div>
                <div class="hud-pill">
                  <span class="hud-pill__label">Velocity</span>
                  <span class="hud-pill__val" id="hud-speed">290 KTS</span>
                </div>
              </div>

              <div class="hud-actions">
                <button type="button" class="btn-ghost-dark" id="exit-flight-btn" style="display:none;" data-interactive="true">Exit flight (Esc)</button>
                <a href="#films" class="btn-ghost-dark" data-scroll-target="#films" data-interactive="true">Skip to films</a>
              </div>
            </div>

            <div class="trench-viewport" id="trench-viewport">
              <div class="trench-reticle" aria-hidden="true"></div>
              <div class="flight-live-banner" id="flight-live-banner" role="status" aria-live="polite"></div>

              <div class="flight-overlay" id="flight-overlay">
                <div class="flight-card" id="flight-card">
                  <div class="flight-card__text">
                    <h3 class="flight-card__title" id="flight-overlay-title">Orbital Trench Run</h3>
                    <p class="flight-card__sub" id="flight-overlay-sub">
                      Endless leveled flight. Steer with mouse, touch drag, or WASD / Arrow keys. Hold Space or click to boost.
                    </p>
                  </div>
                  <div class="flight-card__btns">
                    <button type="button" class="btn-teal-dark" id="launch-flight-btn" data-magnetic data-interactive="true">Launch flight</button>
                    <a href="#films" class="btn-ghost-dark" id="post-flight-films-btn" style="display:none;" data-scroll-target="#films" data-interactive="true">Watch films</a>
                  </div>
                </div>
              </div>
            </div>

            <div class="sector-strip" aria-label="Escalating orbital sectors">${sectorStripHtml}</div>
          </div>
        </div>
      </section>

      <!-- Chapter 03: Selected Commercial Reel Archive (Warm Alabaster) -->
      <section class="chapter chapter-screening" id="films" data-theme-chapter="light" aria-labelledby="films-heading">
        <div class="chapter__inner">
          <div class="chapter__header" data-scroll-reveal>
            <div>
              <p class="chapter__kicker">Screening room and film archive</p>
              <h2 class="chapter__title" id="films-heading" data-title-reveal>
                Published brand films and <em>independent edits.</em>
              </h2>
            </div>
            <p class="chapter__lead">
              Four commercial reels I directed and edited during my previous in-house role (linked directly to live Instagram posts) alongside two independent film edits.
            </p>
          </div>

          <div class="screening-grid" data-scroll-reveal>
            <div class="cinema-stage" id="cinema-monitor">
              ${renderCinemaMonitor(defaultFilm, baseUrl)}
            </div>

            <div class="screening-sidebar">
              <div class="reel-playlist" role="tablist" aria-label="Published commercial reels" data-stagger-group>
                ${playlistHtml}
              </div>

              <div class="private-archive-card">
                <p class="private-archive-card__title">${PRIVATE_ARCHIVE_NOTE.title}</p>
                <p class="private-archive-card__copy">${PRIVATE_ARCHIVE_NOTE.summary}</p>
                <a href="#links" class="private-archive-card__link" data-scroll-target="#links" data-interactive="true">${PRIVATE_ARCHIVE_NOTE.ctaLabel}</a>
              </div>
            </div>
          </div>

          <div class="craft-strip" data-scroll-reveal>
            <div class="craft-strip__head">
              <p class="chapter__kicker">${PRODUCTION_WORKFLOW.kicker}</p>
              <h3 class="craft-strip__title">${PRODUCTION_WORKFLOW.title}</h3>
            </div>
            <div class="craft-strip__grid" data-stagger-group>
              ${PRODUCTION_WORKFLOW.stages
                .map(
                  (stage) => `
                    <div class="craft-stage" data-stagger-item>
                      <span class="craft-stage__num">${stage.index}</span>
                      <h4 class="craft-stage__title">${stage.title}</h4>
                      <p class="craft-stage__detail">${stage.detail}</p>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>

          <p class="screening-rights-notice" data-scroll-reveal>${SCREENING_RIGHTS_NOTICE}</p>
        </div>
      </section>

      <!-- Chapter 04: Interactive 4-Layer Systems & Skills (Obsidian Glass) -->
      <section class="chapter chapter-systems" id="systems" data-theme-chapter="dark" aria-labelledby="systems-heading">
        <div class="chapter__inner">
          <div class="chapter__header" data-scroll-reveal>
            <div>
              <p class="chapter__kicker">Selected systems</p>
              <h2 class="chapter__title" id="systems-heading" data-title-reveal>
                Four layers from local tooling to <em>shipped films.</em>
              </h2>
            </div>
            <p class="chapter__lead">
              Click any layer to inspect real inputs, automated checks, and verified before-and-after results.
            </p>
          </div>

          <div class="pipeline-shell" data-scrub-shell>
            <div class="pipeline-rail" role="tablist" aria-label="Four-layer system architecture" data-stagger-group>
              <svg class="pipeline-trace-svg" aria-hidden="true" preserveAspectRatio="none">
                <line x1="1" y1="0" x2="1" y2="100%" stroke="rgba(242,244,247,0.14)" stroke-width="1.5" />
                <line id="pipeline-active-trace" x1="1" y1="0" x2="1" y2="38%" stroke="#37CCE3" stroke-width="2" />
              </svg>
              ${pipelineNodesHtml}
            </div>

            <div class="pipeline-inspector" id="pipeline-inspector" role="tabpanel" aria-labelledby="layer-tab-${defaultLayer.id}">
              ${renderInspectorContent(defaultLayer)}
            </div>
          </div>

          <div class="agensi-dark-block" data-scroll-reveal>
            <div class="agensi-dark-head">
              <div>
                <p class="chapter__kicker">Skills and open-source tools</p>
                <h3 class="agensi-dark-title">Agensi catalog and open-source <em>releases.</em></h3>
              </div>
              <a href="${PROFILE.links.agensiStorefront}" target="_blank" rel="noopener noreferrer" class="btn-ghost-dark" data-interactive="true">Visit Agensi profile</a>
            </div>
            <div class="agensi-dark-list" data-stagger-group>
              ${agensiHtml}
              ${extraReposHtml}
            </div>
          </div>
        </div>
      </section>

      <!-- Chapter 05: Unified Link Hub & Direct Contact Close (Warm Alabaster) -->
      <section class="chapter chapter-links" id="links" data-theme-chapter="light" aria-labelledby="links-heading">
        <div class="chapter__inner">
          <div class="hub-close-grid" data-scroll-reveal>
            <div>
              <p class="chapter__kicker">Unified link hub and contact</p>
              <h2 class="chapter__title" id="links-heading" data-title-reveal>
                Direct channels and <em>one-tap contact.</em>
              </h2>
              <p class="chapter__lead" style="margin-top: 18px; max-width: 44ch;">
                Reach out for AI agent workflows, video QA pipelines, or AI-native brand film systems. Every message goes straight to me.
              </p>

              <div class="email-plate">
                <span class="email-plate__addr">${PROFILE.email}</span>
                <div class="email-plate__btns">
                  <button type="button" class="btn-copy-light" id="copy-email-main" data-magnetic data-interactive="true">Copy email</button>
                  <a href="mailto:${PROFILE.email}" class="btn-secondary" data-interactive="true">Open mail</a>
                  <button type="button" class="btn-secondary" id="share-site-main" data-interactive="true">Share site</button>
                </div>
              </div>
            </div>

            <div class="social-grid-2x2" aria-label="Direct social profiles" data-stagger-group>
              ${socialGridHtml}
            </div>
          </div>

          <footer class="site-footer">
            <div class="footer-brand">
              <img src="${baseUrl}assets/logo-mark-light.svg" alt="" class="footer-brand__mark" width="20" height="31" />
              <span class="footer-brand__name">${PROFILE.name}</span>
            </div>
            <div class="footer-right">
              <button type="button" class="btn-secondary" id="back-to-top-btn" data-interactive="true">Back to top</button>
            </div>
          </footer>
        </div>
      </section>
    </main>

    <!-- Slide-Over Quick Links Hub Drawer -->
    <div class="modal-backdrop" id="links-drawer-backdrop" aria-hidden="true"></div>
    <aside class="links-drawer" id="links-drawer" role="dialog" aria-modal="true" aria-label="Quick links hub" aria-hidden="true">
      <div class="links-drawer__head">
        <h2 class="links-drawer__title">${PROFILE.name}</h2>
        <button type="button" class="hdr-btn" id="close-links-drawer-btn" data-interactive="true">Close</button>
      </div>
      <p style="margin:0; font-size:13.5px; color: var(--ink-secondary);">${PROFILE.role}</p>

      <div class="links-drawer__jumps">
        <button type="button" class="links-drawer__jump" data-drawer-jump="#flight">3D Flight</button>
        <button type="button" class="links-drawer__jump" data-drawer-jump="#films">Films</button>
        <button type="button" class="links-drawer__jump" data-drawer-jump="#systems">Systems</button>
      </div>

      <div class="social-grid-2x2">${socialGridHtml}</div>

      <div class="email-plate" style="margin-top:0;">
        <span class="email-plate__addr">${PROFILE.email}</span>
        <div class="email-plate__btns">
          <button type="button" class="btn-copy-light" id="copy-email-drawer" data-interactive="true">Copy email</button>
          <button type="button" class="btn-secondary" id="share-site-drawer" data-interactive="true">Share</button>
        </div>
      </div>
    </aside>

    <!-- Cmd+K Quick Launcher Modal -->
    <div class="cmd-backdrop" id="cmd-backdrop" aria-hidden="true">
      <div class="cmd-modal" role="dialog" aria-modal="true" aria-label="Quick launcher">
        <div class="cmd-input-row">
          <input
            type="text"
            class="cmd-input"
            id="cmd-input"
            placeholder="Jump to Orbital Trench, PapaMan, Cake Ad, Motion Preflight QA, LinkedIn, or Email..."
            autocomplete="off"
          />
          <span class="keycap">Esc</span>
        </div>
        <div class="cmd-results" id="cmd-results" role="listbox"></div>
      </div>
    </div>
  `;
}
