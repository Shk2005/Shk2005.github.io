(function () {
  const data = window.HUB_DATA;
  if (!data) return;

  const ICONS = {
    linkedin:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.6" cy="6.4" r="1" fill="currentColor" stroke="none"/></svg>',
    github:
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.11.79-.25.79-.55v-2.16c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.55A11.5 11.5 0 0 0 12 .5Z"/></svg>',
    agensi:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"/><path d="M12 12 20 7.5M12 12v9M12 12 4 7.5"/></svg>',
    arrow:
      '<svg class="arrow-ext" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14 14 6M8 6h6v6"/></svg>',
  };

  // Theme initialization
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("snk-hub-theme");
  const systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const setTheme = (mode) => {
    root.setAttribute("data-theme", mode);
    localStorage.setItem("snk-hub-theme", mode);
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-label", mode === "dark" ? "Switch to light theme" : "Switch to dark theme");
      btn.innerHTML =
        mode === "dark"
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg><span>Light</span>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg><span>Dark</span>';
    }
  };
  setTheme(savedTheme || (systemDark ? "dark" : "light"));

  // Toast helper
  let toastTimer = null;
  const showToast = (msg) => {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
  };

  // Copy helper
  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(label);
    }
  };

  // Live Mumbai IST Clock
  const updateClock = () => {
    const el = document.getElementById("ist-clock");
    if (!el) return;
    try {
      const formatted = new Intl.DateTimeFormat("en-IN", {
        timeZone: data.profile.timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).format(new Date());
      el.textContent = `${data.profile.city} · ${formatted.toUpperCase()} IST`;
    } catch {
      el.textContent = `${data.profile.city}, India`;
    }
  };
  updateClock();
  setInterval(updateClock, 30000);

  // Render Pillar Filter Tabs
  let activePillar = "all";
  const pillarTabsEl = document.getElementById("pillar-tabs");
  const pillarNoteEl = document.getElementById("pillar-note");

  const applyPillarFilter = (pillarId) => {
    activePillar = pillarId;
    const pObj = data.pillars.find((p) => p.id === pillarId) || data.pillars[0];
    if (pillarNoteEl) pillarNoteEl.textContent = pObj.note;

    document.querySelectorAll(".pillar-btn").forEach((btn) => {
      const active = btn.dataset.pillar === pillarId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll(".filterable").forEach((el) => {
      const tags = (el.dataset.pillars || "").split(",");
      if (pillarId === "all") {
        el.classList.remove("is-dimmed", "is-highlighted");
      } else if (tags.includes(pillarId)) {
        el.classList.remove("is-dimmed");
        el.classList.add("is-highlighted");
      } else {
        el.classList.add("is-dimmed");
        el.classList.remove("is-highlighted");
      }
    });
  };

  if (pillarTabsEl) {
    pillarTabsEl.innerHTML = data.pillars
      .map(
        (p) =>
          `<button type="button" class="pillar-btn${p.id === "all" ? " is-active" : ""}" data-pillar="${p.id}" aria-pressed="${p.id === "all"}">${
            p.id === "all" ? "" : `<span class="p-num">${p.num}</span>`
          }<span>${p.label}</span></button>`
      )
      .join("");
    pillarTabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".pillar-btn");
      if (!btn) return;
      const next = btn.dataset.pillar === activePillar && activePillar !== "all" ? "all" : btn.dataset.pillar;
      applyPillarFilter(next);
    });
  }

  // Render Featured Portfolio Card
  const featuredSlot = document.getElementById("featured-slot");
  if (featuredSlot && data.featured) {
    const f = data.featured;
    featuredSlot.innerHTML = `
      <a class="featured-card filterable" data-pillars="${f.pillars.join(",")}" href="${f.url}" target="_blank" rel="noopener noreferrer">
        <div class="featured-media">
          <img src="${f.thumb}" alt="${f.title}" loading="eager" />
        </div>
        <div class="featured-body">
          <div>
            <div class="card-kicker">${f.kicker}</div>
            <h2 class="featured-title">${f.title}</h2>
            <p class="featured-desc">${f.description}</p>
          </div>
          <span class="card-cta">${f.cta} ${ICONS.arrow}</span>
        </div>
      </a>
    `;
  }

  // Render Social 2x2 Grid
  const socialGrid = document.getElementById("social-grid");
  if (socialGrid) {
    socialGrid.innerHTML = data.socials
      .map(
        (s) => `
      <a class="social-card filterable" data-pillars="${s.pillars.join(",")}" href="${s.url}" target="_blank" rel="noopener noreferrer">
        <div class="social-top">
          <span class="social-icon">${ICONS[s.icon] || ICONS.agensi}</span>
          ${ICONS.arrow}
        </div>
        <div>
          <div class="social-name">${s.name}<span class="social-handle">${s.handle}</span></div>
          <div class="social-note">${s.note}</div>
        </div>
      </a>
    `
      )
      .join("");

    // Subtle cursor glow on desktop hover
    socialGrid.querySelectorAll(".social-card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
      });
    });
  }

  // Render Shipped Tools Swiss Index
  const projectList = document.getElementById("project-list");
  if (projectList) {
    projectList.innerHTML = data.projects
      .map(
        (p) => `
      <div class="index-row filterable" data-pillars="${p.pillars.join(",")}">
        <div class="index-num">${p.num}</div>
        <div class="index-content">
          <div class="index-title-row">
            <a class="index-main-link" href="${p.url}" target="_blank" rel="noopener noreferrer">${p.title}</a>
            <span class="index-tag">${p.tag}</span>
          </div>
          <p class="index-desc">${p.description}</p>
          ${
            p.secondaryUrl
              ? `<div class="index-sub-actions">
                   <a class="sub-link" href="${p.url}" target="_blank" rel="noopener noreferrer">View on Agensi</a>
                   <a class="sub-link" href="${p.secondaryUrl}" target="_blank" rel="noopener noreferrer">${p.secondaryLabel}</a>
                 </div>`
              : ""
          }
        </div>
        ${
          p.thumb
            ? `<a class="index-thumb-wrap" href="${p.url}" target="_blank" rel="noopener noreferrer" aria-label="Open ${p.title}">
                 <img src="${p.thumb}" alt="${p.title} preview" loading="lazy" />
               </a>`
            : `<a class="index-go" href="${p.url}" target="_blank" rel="noopener noreferrer" aria-label="Open ${p.title}">${ICONS.arrow}</a>`
        }
      </div>
    `
      )
      .join("");
  }

  applyPillarFilter("all");

  // Topbar button handlers
  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(next);
  });

  document.getElementById("share-btn")?.addEventListener("click", async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${data.profile.name} (${data.profile.role})`,
          url: data.profile.hubUrl,
        });
        return;
      } catch {
        // Fall back to clipboard copy
      }
    }
    copyText(data.profile.hubUrl, "Link hub URL copied");
  });

  document.getElementById("copy-email-btn")?.addEventListener("click", () => {
    copyText(data.profile.email, "Email copied to clipboard");
  });

  // Command Palette (Cmd+K / Ctrl+K)
  const cmdBackdrop = document.getElementById("cmd-backdrop");
  const cmdInput = document.getElementById("cmd-input");
  const cmdList = document.getElementById("cmd-list");

  const buildCommands = () => [
    {
      title: data.featured.title,
      sub: "shk2005.github.io/srinath-portfolio",
      cat: "Portfolio",
      keywords: data.featured.keywords,
      run: () => window.open(data.featured.url, "_blank", "noopener,noreferrer"),
    },
    ...data.socials.map((s) => ({
      title: `${s.name} (${s.handle})`,
      sub: s.note,
      cat: "Social",
      keywords: `${s.name} ${s.handle} ${s.keywords}`,
      run: () => window.open(s.url, "_blank", "noopener,noreferrer"),
    })),
    ...data.projects.map((p) => ({
      title: p.title,
      sub: p.description,
      cat: p.tag,
      keywords: `${p.title} ${p.keywords}`,
      run: () => window.open(p.url, "_blank", "noopener,noreferrer"),
    })),
    {
      title: "Copy email address",
      sub: data.profile.email,
      cat: "Action",
      keywords: "email mail contact copy reach out",
      run: () => copyText(data.profile.email, "Email copied to clipboard"),
    },
    {
      title: "Toggle light and dark theme",
      sub: "Switch between Warm Alabaster and Obsidian Glass",
      cat: "Theme",
      keywords: "dark light theme mode appearance",
      run: () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        setTheme(next);
        showToast(next === "dark" ? "Obsidian Glass theme active" : "Warm Alabaster theme active");
      },
    },
    {
      title: "Copy link hub URL",
      sub: data.profile.hubUrl,
      cat: "Share",
      keywords: "share copy link url bio",
      run: () => copyText(data.profile.hubUrl, "Link hub URL copied"),
    },
  ];

  let filteredCmds = [];
  let selectedIdx = 0;

  const renderCmdList = (query) => {
    const q = (query || "").trim().toLowerCase();
    const all = buildCommands();
    filteredCmds = q
      ? all.filter((item) =>
          `${item.title} ${item.sub} ${item.cat} ${item.keywords}`.toLowerCase().includes(q)
        )
      : all;
    selectedIdx = 0;

    if (!filteredCmds.length) {
      cmdList.innerHTML = '<li class="cmd-empty">No matching links or actions.</li>';
      return;
    }

    cmdList.innerHTML = filteredCmds
      .map(
        (item, idx) => `
      <li>
        <button type="button" class="cmd-item${idx === 0 ? " is-selected" : ""}" data-idx="${idx}">
          <div>
            <div class="cmd-item-title">${item.title}</div>
            <div class="cmd-item-sub">${item.sub}</div>
          </div>
          <span class="cmd-item-cat">${item.cat}</span>
        </button>
      </li>
    `
      )
      .join("");
  };

  const openCmd = () => {
    if (!cmdBackdrop) return;
    cmdBackdrop.classList.add("is-open");
    cmdBackdrop.setAttribute("aria-hidden", "false");
    cmdInput.value = "";
    renderCmdList("");
    setTimeout(() => cmdInput.focus(), 20);
  };

  const closeCmd = () => {
    if (!cmdBackdrop) return;
    cmdBackdrop.classList.remove("is-open");
    cmdBackdrop.setAttribute("aria-hidden", "true");
  };

  const runSelected = (idx) => {
    const item = filteredCmds[idx];
    if (!item) return;
    closeCmd();
    item.run();
  };

  document.getElementById("cmd-trigger")?.addEventListener("click", openCmd);
  cmdBackdrop?.addEventListener("click", (e) => {
    if (e.target === cmdBackdrop) closeCmd();
  });
  cmdInput?.addEventListener("input", (e) => renderCmdList(e.target.value));
  cmdList?.addEventListener("click", (e) => {
    const btn = e.target.closest(".cmd-item");
    if (!btn) return;
    runSelected(Number(btn.dataset.idx));
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdBackdrop?.classList.contains("is-open")) closeCmd();
      else openCmd();
      return;
    }
    if (!cmdBackdrop?.classList.contains("is-open")) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeCmd();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!filteredCmds.length) return;
      selectedIdx = (selectedIdx + 1) % filteredCmds.length;
      cmdList.querySelectorAll(".cmd-item").forEach((el, i) => el.classList.toggle("is-selected", i === selectedIdx));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!filteredCmds.length) return;
      selectedIdx = (selectedIdx - 1 + filteredCmds.length) % filteredCmds.length;
      cmdList.querySelectorAll(".cmd-item").forEach((el, i) => el.classList.toggle("is-selected", i === selectedIdx));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runSelected(selectedIdx);
    }
  });
})();
