"use strict";

const SITE_THEME_KEY = "newtab_site_theme";
const SVG_NS = "http://www.w3.org/2000/svg";

const SAMPLE_TILES = [
  { id: "github", name: "GitHub", url: "https://github.com/", color: "currentColor", paths: [{ d: "M12 2C6.48 2 2 6.58 2 12.24c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.48 0-.24-.01-1.03-.01-1.87-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.7.12 2.5.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.48A10.25 10.25 0 0 0 22 12.24C22 6.58 17.52 2 12 2Z", fill: "currentColor" }] },
  { id: "gmail", name: "Gmail", url: "https://mail.google.com/", color: "#ea4335", paths: [{ d: "M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z", stroke: "currentColor" }, { d: "M4 6.5 12 13l8-6.5", stroke: "currentColor" }] },
  { id: "youtube", name: "YouTube", url: "https://youtube.com/", color: "#e63939", paths: [{ d: "M21.6 7.8a2.7 2.7 0 0 0-1.9-1.9C18 5.4 12 5.4 12 5.4s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9A28 28 0 0 0 2 12a28 28 0 0 0 .4 4.2 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.2Z", fill: "currentColor" }, { d: "M10 9.4 15.2 12 10 14.6V9.4Z", fill: "#ffffff" }] },
  { id: "linkedin", name: "LinkedIn", url: "https://linkedin.com/", color: "#3b82c4", paths: [{ d: "M4 4h16v16H4z", stroke: "currentColor" }, { d: "M8 10v6M8 7.5v.1M12 16v-4a2 2 0 0 1 4 0v4", stroke: "currentColor" }] },
  { id: "drive", name: "Drive", url: "https://drive.google.com/", color: "#2ea86f", paths: [{ d: "M9 4h6l6 10.5-3 5.5H6l-3-5.5L9 4Z", stroke: "currentColor" }, { d: "M6 14.5h12M9 4l6 10.5", stroke: "currentColor" }] },
  { id: "calendar", name: "Calendar", url: "https://calendar.google.com/", color: "#4a86e8", paths: [{ d: "M4 6h16v14H4z", stroke: "currentColor" }, { d: "M8 3v4M16 3v4M4 10h16", stroke: "currentColor" }, { d: "M9 14h2v2H9zM13 14h2v2h-2z", fill: "currentColor" }] },
  { id: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com/", color: "#1ea67a", paths: [{ d: "M12 3a4.2 4.2 0 0 1 3.7 2.2 4.2 4.2 0 0 1 4.1 6.1A4.2 4.2 0 0 1 17 18.8a4.2 4.2 0 0 1-5 2.2 4.2 4.2 0 0 1-3.7-2.2 4.2 4.2 0 0 1-4.1-6.1A4.2 4.2 0 0 1 7 5.2 4.2 4.2 0 0 1 12 3Z", stroke: "currentColor" }, { d: "M9.5 10.5 12 9l2.5 1.5v3L12 15l-2.5-1.5v-3Z", stroke: "currentColor" }] },
  { id: "vercel", name: "Vercel", url: "https://vercel.com/", color: "currentColor", paths: [{ d: "M12 4 21 19.5H3L12 4Z", fill: "currentColor" }] },
  { id: "mdn", name: "MDN", url: "https://developer.mozilla.org/", color: "#2a9d8f", paths: [{ d: "M4 6h16v12H4z", stroke: "currentColor" }, { d: "M8 15V9l3 3 3-3v6", stroke: "currentColor" }] },
];

const BANGS = {
  g: "Google",
  ddg: "DuckDuckGo",
  gh: "GitHub",
  yt: "YouTube",
  mdn: "MDN",
  npm: "npm",
  gpt: "ChatGPT",
  w: "Wikipedia",
};

// ---------------------------------------------------------------------------
// Site light/dark theme toggle
// ---------------------------------------------------------------------------
const themeToggle = document.getElementById("site-theme-toggle");

function applySiteTheme(theme) {
  const next = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.siteTheme = next;
  themeToggle.setAttribute(
    "aria-label",
    next === "light" ? "Switch to dark mode" : "Switch to light mode"
  );
  try {
    localStorage.setItem(SITE_THEME_KEY, next);
  } catch {
    // Ignore storage errors
  }
}

(function initSiteTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(SITE_THEME_KEY);
  } catch {
    saved = null;
  }
  if (saved === "light" || saved === "dark") {
    applySiteTheme(saved);
  } else {
    const prefersLight = window.matchMedia?.("(prefers-color-scheme: light)").matches;
    applySiteTheme(prefersLight ? "light" : "dark");
  }
})();

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.dataset.siteTheme;
  applySiteTheme(current === "light" ? "dark" : "light");
});

// ---------------------------------------------------------------------------
// Interactive New Tab preview
// ---------------------------------------------------------------------------
const previewShell = document.getElementById("preview-shell");
const previewSyncPill = document.getElementById("preview-sync-pill");
const previewClock = document.getElementById("preview-clock");
const previewDate = document.getElementById("preview-date");
const previewSearchForm = document.getElementById("preview-search-form");
const previewSearch = document.getElementById("preview-search");
const previewBangBadge = document.getElementById("preview-bang-badge");
const previewHint = document.getElementById("preview-hint");
const previewTilesEl = document.getElementById("preview-tiles");
const themeChips = Array.from(document.querySelectorAll(".theme-chip"));

function updatePreviewClock() {
  const now = new Date();
  previewClock.textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  previewDate.textContent = now.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function schedulePreviewClock() {
  updatePreviewClock();
  const now = new Date();
  const delay = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
  setTimeout(schedulePreviewClock, Math.max(500, delay));
}

function buildTileSvg(tile) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("aria-hidden", "true");
  svg.style.color = tile.color;
  for (const p of tile.paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", p.d);
    path.setAttribute("fill", p.fill || "none");
    if (p.stroke) {
      path.setAttribute("stroke", p.stroke);
      path.setAttribute("stroke-width", "1.9");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
    }
    svg.appendChild(path);
  }
  return svg;
}

function renderPreviewTiles() {
  const frag = document.createDocumentFragment();
  SAMPLE_TILES.forEach((tile, idx) => {
    const li = document.createElement("li");
    li.className = "preview-tile";
    li.dataset.id = tile.id;

    const key = document.createElement("span");
    key.className = "preview-tile-key";
    key.setAttribute("aria-hidden", "true");
    key.textContent = String(idx + 1);

    const art = document.createElement("span");
    art.className = "preview-tile-art";
    art.appendChild(buildTileSvg(tile));

    const name = document.createElement("span");
    name.className = "preview-tile-name";
    name.textContent = tile.name;

    li.appendChild(key);
    li.appendChild(art);
    li.appendChild(name);
    frag.appendChild(li);
  });
  previewTilesEl.replaceChildren(frag);
}

function updatePreviewSearch() {
  const raw = previewSearch.value.trim();
  const bangMatch = raw.match(/^!([a-zA-Z]+)(?:\s+(.*))?$/);
  const isBang = Boolean(bangMatch && bangMatch[1].toLowerCase() in BANGS);

  if (isBang) {
    const label = BANGS[bangMatch[1].toLowerCase()];
    const query = (bangMatch[2] || "").trim();
    previewBangBadge.textContent = label;
    previewBangBadge.hidden = false;
    previewHint.textContent = query
      ? `In the extension: Enter searches ${label} for "${query}"`
      : `Type a search term for ${label}`;
  } else {
    previewBangBadge.hidden = true;
    const needle = raw.toLowerCase();
    const matches = needle
      ? SAMPLE_TILES.filter(
          (t) => t.name.toLowerCase().includes(needle) || t.url.toLowerCase().includes(needle)
        )
      : [];
    const matchIds = new Set(matches.map((m) => m.id));

    for (const el of previewTilesEl.querySelectorAll(".preview-tile")) {
      const matched = matchIds.has(el.dataset.id);
      el.classList.toggle("is-dimmed", Boolean(needle) && !matched);
      el.classList.toggle("is-match", Boolean(needle) && matched);
    }

    if (!raw) {
      previewHint.textContent = "Switch themes above or try typing !gh, !yt, or a shortcut name.";
    } else if (matches.length > 0) {
      previewHint.textContent = `Enter: search Google / Shift+Enter: open ${matches[0].name}`;
    } else {
      previewHint.textContent = `Enter to search Google for "${raw}"`;
    }
    return;
  }

  for (const el of previewTilesEl.querySelectorAll(".preview-tile")) {
    el.classList.remove("is-dimmed", "is-match");
  }
}

const THEME_LABELS = {
  amber: "Amber",
  aurora: "Aurora Dark",
  studio: "Studio Light",
  nordic: "Nordic",
};

for (const chip of themeChips) {
  chip.addEventListener("click", () => {
    const target = chip.dataset.themeTarget;
    previewShell.dataset.previewTheme = target;
    if (previewSyncPill) {
      previewSyncPill.textContent = `Synced: ${THEME_LABELS[target] || target}`;
    }
    for (const other of themeChips) {
      other.setAttribute("aria-pressed", String(other === chip));
    }
  });
}

previewSearch.addEventListener("input", updatePreviewSearch);
previewSearchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  previewHint.textContent = "Demo mode — download the extension above to launch live searches.";
});

renderPreviewTiles();
updatePreviewSearch();
schedulePreviewClock();

// ---------------------------------------------------------------------------
// Accessible browser install tabs (with auto-detection and beforematch sync)
// ---------------------------------------------------------------------------
const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

function selectTab(targetTab, focusTab, shouldScroll = false) {
  for (const tab of tabs) {
    const active = tab === targetTab;
    tab.setAttribute("aria-selected", String(active));
    tab.setAttribute("tabindex", active ? "0" : "-1");
  }
  const activePanelId = targetTab.dataset.panel;
  for (const panel of panels) {
    const active = panel.id === activePanelId;
    if (active) {
      panel.removeAttribute("hidden");
      panel.setAttribute("tabindex", "0");
    } else {
      panel.hidden = "until-found";
      panel.removeAttribute("tabindex");
    }
  }
  if (focusTab) {
    targetTab.focus();
  }
  if (shouldScroll) {
    targetTab.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

for (let i = 0; i < tabs.length; i++) {
  const tab = tabs[i];
  tab.addEventListener("click", () => selectTab(tab, false, true));
  tab.addEventListener("keydown", (e) => {
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") nextIdx = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabs.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      selectTab(tabs[nextIdx], true, true);
    }
  });
}

for (const panel of panels) {
  panel.addEventListener("beforematch", () => {
    const matchTab = tabs.find((t) => t.dataset.panel === panel.id);
    if (matchTab) selectTab(matchTab, false, true);
  });
}

// Auto-select matching browser tab on initial visit without scrolling
(function autoSelectBrowserTab() {
  const ua = navigator.userAgent;
  if (navigator.brave) {
    selectTab(document.getElementById("tab-brave"), false, false);
  } else if (/Edg\//i.test(ua)) {
    selectTab(document.getElementById("tab-edge"), false, false);
  } else if (/Chrome\//i.test(ua)) {
    selectTab(document.getElementById("tab-chrome"), false, false);
  }
})();

// ---------------------------------------------------------------------------
// Release verification metadata (size + SHA-256)
// ---------------------------------------------------------------------------
(async function loadReleaseMeta() {
  const metaSize = document.getElementById("release-size");
  const metaSha = document.getElementById("release-sha");
  const copyShaBtn = document.getElementById("copy-sha-btn");
  if (!metaSize || !metaSha || !copyShaBtn) return;
  try {
    const res = await fetch("downloads/release.json", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (typeof data.bytes === "number" && data.bytes > 0) {
      metaSize.textContent = `${Math.max(1, Math.round(data.bytes / 1024))} KB`;
    }
    if (typeof data.sha256 === "string" && /^[0-9a-f]{64}$/i.test(data.sha256)) {
      const shortSha = `${data.sha256.slice(0, 12)}...${data.sha256.slice(-8)}`;
      metaSha.textContent = shortSha;
      metaSha.title = data.sha256;
      copyShaBtn.dataset.copy = data.sha256;
      copyShaBtn.hidden = false;
    }
    if (Array.isArray(data.themes)) {
      for (const theme of data.themes) {
        if (!theme?.id || typeof theme.bytes !== "number") continue;
        const kb = `${Math.max(1, Math.round(theme.bytes / 1024))} KB .zip`;
        for (const el of document.querySelectorAll(`[data-theme-size="${theme.id}"]`)) {
          el.textContent = kb;
        }
      }
    }
  } catch {
    // Keep clean static fallback
  }
})();

// ---------------------------------------------------------------------------
// Copy browser extension URL buttons
// ---------------------------------------------------------------------------
const copyStatus = document.getElementById("copy-status");

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  ta.remove();
}

for (const btn of document.querySelectorAll("[data-copy]")) {
  const originalLabel = btn.textContent;
  let resetTimer = null;
  btn.addEventListener("click", async () => {
    const value = btn.dataset.copy;
    try {
      await copyText(value);
      btn.textContent = "Copied";
      copyStatus.textContent = `Copied ${value} to clipboard.`;
    } catch {
      btn.textContent = "Select text";
      copyStatus.textContent = `Copy failed. Select and copy ${value}.`;
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      btn.textContent = originalLabel;
    }, 2000);
  });
}
