"use strict";

const STORAGE_KEY = "newtab_state_v1";
const NOTES_KEY = "newtab_notes_v1";
const BG_STORAGE_KEY = "newtab_custom_bg_v1";
const BG_MAX_FILE_BYTES = 25 * 1024 * 1024;
const BG_MAX_DATA_URL_LEN = 900_000;
const BG_MAX_WIDTH = 1920;
const BG_MAX_HEIGHT = 1080;
const SVG_NS = "http://www.w3.org/2000/svg";
const hasChromeStorage = Boolean(globalThis.chrome?.storage?.local);

const DEFAULT_SHORTCUTS = [
  { id: "github", name: "GitHub", url: "https://github.com/", icon: "github" },
  { id: "gmail", name: "Gmail", url: "https://mail.google.com/", icon: "gmail" },
  { id: "youtube", name: "YouTube", url: "https://youtube.com/", icon: "youtube" },
  { id: "linkedin", name: "LinkedIn", url: "https://linkedin.com/", icon: "linkedin" },
  { id: "drive", name: "Google Drive", url: "https://drive.google.com/", icon: "drive" },
  { id: "calendar", name: "Google Calendar", url: "https://calendar.google.com/", icon: "calendar" },
  { id: "chatgpt", name: "ChatGPT", url: "https://chatgpt.com/", icon: "chatgpt" },
  { id: "vercel", name: "Vercel", url: "https://vercel.com/", icon: "vercel" },
  { id: "mdn", name: "MDN", url: "https://developer.mozilla.org/", icon: "mdn" },
];

const DEFAULT_SETTINGS = {
  showClock: true,
  use24h: true,
  showSearch: true,
  syncBrowserTheme: true,
  engine: "google",
  theme: "aurora",
  tileSize: 112,
};

const BROWSER_THEME_MAP = {
  "Hola Theme — Amber": "amber",
  "Hola Theme — Aurora Dark": "aurora",
  "Hola Theme — Studio Light": "studio",
  "Hola Theme — Nordic": "nordic",
};

const hasChromeManagement = Boolean(globalThis.chrome?.management?.getAll);

const LEGACY_THEME_MAP = {
  "aurora-light": "studio",
  obsidian: "amber",
  slate: "amber",
  midnight: "nordic",
  forest: "nordic",
  moss: "nordic",
};

const SEARCH_ENGINES = {
  google: { label: "Google", url: "https://www.google.com/search?q=" },
  ddg: { label: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  startpage: { label: "Startpage", url: "https://www.startpage.com/do/search?q=" },
  bing: { label: "Bing", url: "https://www.bing.com/search?q=" },
};

const BANGS = {
  g: { label: "Google", url: "https://www.google.com/search?q=" },
  ddg: { label: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  gh: { label: "GitHub", url: "https://github.com/search?q=" },
  yt: { label: "YouTube", url: "https://www.youtube.com/results?search_query=" },
  mdn: { label: "MDN", url: "https://developer.mozilla.org/en-US/search?q=" },
  npm: { label: "npm", url: "https://www.npmjs.com/search?q=" },
  gpt: { label: "ChatGPT", url: "https://chatgpt.com/?q=" },
  w: { label: "Wikipedia", url: "https://en.wikipedia.org/w/index.php?search=" },
};

const ICONS = {
  github: {
    color: "currentColor",
    paths: [
      {
        d: "M12 2C6.48 2 2 6.58 2 12.24c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.48 0-.24-.01-1.03-.01-1.87-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.38-2.22-.26-4.55-1.14-4.55-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.7.12 2.5.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.48A10.25 10.25 0 0 0 22 12.24C22 6.58 17.52 2 12 2Z",
        fill: "currentColor",
      },
    ],
  },
  gmail: {
    color: "#ea4335",
    paths: [
      { d: "M3 6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z", stroke: "currentColor", sw: "2" },
      { d: "M4 6.5 12 13l8-6.5", stroke: "currentColor", sw: "2" },
    ],
  },
  youtube: {
    color: "#e63939",
    paths: [
      { d: "M21.6 7.8a2.7 2.7 0 0 0-1.9-1.9C18 5.4 12 5.4 12 5.4s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9A28 28 0 0 0 2 12a28 28 0 0 0 .4 4.2 2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9A28 28 0 0 0 22 12a28 28 0 0 0-.4-4.2Z", fill: "currentColor" },
      { d: "M10 9.4 15.2 12 10 14.6V9.4Z", fill: "#ffffff" },
    ],
  },
  linkedin: {
    color: "#3b82c4",
    paths: [
      { d: "M4 4h16v16H4z", stroke: "currentColor", sw: "2" },
      { d: "M8 10v6M8 7.5v.1M12 16v-4a2 2 0 0 1 4 0v4", stroke: "currentColor", sw: "2" },
    ],
  },
  drive: {
    color: "#2ea86f",
    paths: [
      { d: "M9 4h6l6 10.5-3 5.5H6l-3-5.5L9 4Z", stroke: "currentColor", sw: "2" },
      { d: "M6 14.5h12M9 4l6 10.5", stroke: "currentColor", sw: "1.8" },
    ],
  },
  calendar: {
    color: "#4a86e8",
    paths: [
      { d: "M4 6h16v14H4z", stroke: "currentColor", sw: "2" },
      { d: "M8 3v4M16 3v4M4 10h16", stroke: "currentColor", sw: "2" },
      { d: "M9 14h2v2H9zM13 14h2v2h-2z", fill: "currentColor" },
    ],
  },
  chatgpt: {
    color: "#1ea67a",
    paths: [
      { d: "M12 3a4.2 4.2 0 0 1 3.7 2.2 4.2 4.2 0 0 1 4.1 6.1A4.2 4.2 0 0 1 17 18.8a4.2 4.2 0 0 1-5 2.2 4.2 4.2 0 0 1-3.7-2.2 4.2 4.2 0 0 1-4.1-6.1A4.2 4.2 0 0 1 7 5.2 4.2 4.2 0 0 1 12 3Z", stroke: "currentColor", sw: "1.8" },
      { d: "M9.5 10.5 12 9l2.5 1.5v3L12 15l-2.5-1.5v-3Z", stroke: "currentColor", sw: "1.8" },
    ],
  },
  vercel: {
    color: "currentColor",
    paths: [{ d: "M12 4 21 19.5H3L12 4Z", fill: "currentColor" }],
  },
  mdn: {
    color: "#2a9d8f",
    paths: [
      { d: "M4 6h16v12H4z", stroke: "currentColor", sw: "2" },
      { d: "M8 15V9l3 3 3-3v6", stroke: "currentColor", sw: "2" },
    ],
  },
  ntfy: {
    color: "#2a9d8f",
    paths: [
      { d: "M18 15V10a6 6 0 1 0-12 0v5l-2 2h16l-2-2Z", stroke: "currentColor", sw: "2" },
      { d: "M10 19a2 2 0 0 0 4 0", stroke: "currentColor", sw: "2" },
    ],
  },
};

const VALID_THEMES = new Set(["aurora", "amber", "studio", "nordic"]);
const LIGHT_THEMES = new Set(["studio"]);
const VALID_ICONS = new Set(["auto", ...Object.keys(ICONS)]);

function normalizeHttpUrl(raw) {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return null;
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function inferIconFromUrl(url) {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    if (host === "github.com" || host.endsWith(".github.com")) return "github";
    if (host === "mail.google.com") return "gmail";
    if (host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be") return "youtube";
    if (host === "linkedin.com" || host.endsWith(".linkedin.com")) return "linkedin";
    if (host === "drive.google.com") return "drive";
    if (host === "calendar.google.com") return "calendar";
    if (host === "chatgpt.com" || host === "chat.openai.com" || host === "openai.com") return "chatgpt";
    if (host === "vercel.com" || host.endsWith(".vercel.com")) return "vercel";
    if (host === "developer.mozilla.org") return "mdn";
    if (host === "ntfy.sh" || host.endsWith(".ntfy.sh")) return "ntfy";
  } catch {
    // Fall back to monogram
  }
  return null;
}

function hashMonoIndex(label) {
  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = ((hash << 5) - hash + label.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 6;
}

function sanitizeState(raw) {
  const settings = { ...DEFAULT_SETTINGS };
  if (raw && typeof raw.settings === "object" && raw.settings !== null) {
    const s = raw.settings;
    if (typeof s.showClock === "boolean") settings.showClock = s.showClock;
    if (typeof s.use24h === "boolean") settings.use24h = s.use24h;
    if (typeof s.showSearch === "boolean") settings.showSearch = s.showSearch;
    if (typeof s.syncBrowserTheme === "boolean") settings.syncBrowserTheme = s.syncBrowserTheme;
    if (typeof s.engine === "string" && s.engine in SEARCH_ENGINES) settings.engine = s.engine;
    const mappedTheme = typeof s.theme === "string" ? LEGACY_THEME_MAP[s.theme] || s.theme : null;
    if (mappedTheme && VALID_THEMES.has(mappedTheme)) settings.theme = mappedTheme;
    if (typeof s.tileSize === "number" && Number.isFinite(s.tileSize)) {
      settings.tileSize = Math.min(136, Math.max(88, Math.round(s.tileSize / 4) * 4));
    }
  }

  let shortcuts = DEFAULT_SHORTCUTS.map((item) => ({ ...item }));
  if (raw && Array.isArray(raw.shortcuts)) {
    const cleaned = [];
    for (const item of raw.shortcuts) {
      if (!item || typeof item !== "object") continue;
      const name = String(item.name ?? "").trim().slice(0, 36);
      const url = normalizeHttpUrl(item.url);
      if (!name || !url) continue;
      const icon = VALID_ICONS.has(item.icon) ? item.icon : "auto";
      const id =
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim().slice(0, 48)
          : `tile-${cleaned.length}-${Date.now()}`;
      cleaned.push({ id, name, url, icon });
    }
    shortcuts = cleaned;
  }

  return { shortcuts, settings };
}

function loadStateFromLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return sanitizeState(null);
    return sanitizeState(JSON.parse(raw));
  } catch {
    return sanitizeState(null);
  }
}

function writeLocalState(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore quota errors in restricted profiles
  }
}

function writeLocalNotes(text) {
  try {
    localStorage.setItem(NOTES_KEY, text);
  } catch {
    // Ignore storage errors
  }
}

function readLocalNotes() {
  try {
    return localStorage.getItem(NOTES_KEY) || "";
  } catch {
    return "";
  }
}

function saveState() {
  writeLocalState(state);
  if (hasChromeStorage) {
    chrome.storage.local.set({ [STORAGE_KEY]: state }).catch(() => {});
  }
}

const state = loadStateFromLocal();
let clockTimer = null;
let dragSourceId = null;
let editingId = null;
let notesSaveTimer = null;
let resetConfirmTimer = null;
let resetArmed = false;

// DOM references
const clockSection = document.getElementById("clock-section");
const clockEl = document.getElementById("clock");
const dateEl = document.getElementById("date");
const searchSection = document.getElementById("search-section");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const bangBadge = document.getElementById("bang-badge");
const searchHint = document.getElementById("search-hint");
const tilesEl = document.getElementById("tiles");

const notesToggle = document.getElementById("notes-toggle");
const notesDrawer = document.getElementById("notes-drawer");
const notesClose = document.getElementById("notes-close");
const notesInput = document.getElementById("notes-input");

const tileDialog = document.getElementById("tile-dialog");
const tileDialogTitle = document.getElementById("tile-dialog-title");
const tileForm = document.getElementById("tile-form");
const tileNameInput = document.getElementById("tile-name");
const tileUrlInput = document.getElementById("tile-url");
const tileIconInput = document.getElementById("tile-icon");
const tileDeleteBtn = document.getElementById("tile-delete");
const tileErrorEl = document.getElementById("tile-error");

const settingsToggle = document.getElementById("settings-toggle");
const settingsDialog = document.getElementById("settings-dialog");
const setShowClock = document.getElementById("set-show-clock");
const set24h = document.getElementById("set-24h");
const setShowSearch = document.getElementById("set-show-search");
const setSyncBrowserTheme = document.getElementById("set-sync-browser-theme");
const setEngine = document.getElementById("set-engine");
const setTheme = document.getElementById("set-theme");
const bgUploadBtn = document.getElementById("bg-upload-btn");
const bgClearBtn = document.getElementById("bg-clear-btn");
const bgFileInput = document.getElementById("bg-file");
const setTileSize = document.getElementById("set-tile-size");
const tileSizeVal = document.getElementById("tile-size-val");
const exportBtn = document.getElementById("export-btn");
const importBtn = document.getElementById("import-btn");
const importFile = document.getElementById("import-file");
const resetBtn = document.getElementById("reset-btn");
const settingsStatus = document.getElementById("settings-status");

// ---------------------------------------------------------------------------
// Minute-aligned clock (zero idle polling)
// ---------------------------------------------------------------------------
function renderClock() {
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: !state.settings.use24h,
  });
  dateEl.textContent = now.toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function scheduleClock() {
  clearTimeout(clockTimer);
  if (document.hidden || !state.settings.showClock) return;
  renderClock();
  const now = new Date();
  const delay = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
  clockTimer = setTimeout(scheduleClock, Math.max(250, delay));
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(clockTimer);
  } else {
    scheduleClock();
  }
});

// ---------------------------------------------------------------------------
// Safe SVG icon builder
// ---------------------------------------------------------------------------
function buildIconNode(shortcut) {
  const art = document.createElement("span");
  art.className = "tile-art";

  const resolvedKey = shortcut.icon === "auto" ? inferIconFromUrl(shortcut.url) : shortcut.icon;
  const def = resolvedKey ? ICONS[resolvedKey] : null;
  if (!def) {
    art.classList.add(`mono-${hashMonoIndex(shortcut.name || shortcut.url)}`);
    const letter = document.createElement("span");
    letter.className = "tile-monogram";
    letter.textContent = (shortcut.name[0] || "?").toUpperCase();
    art.appendChild(letter);
    return art;
  }

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.style.color = def.color;

  for (const p of def.paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", p.d);
    path.setAttribute("fill", p.fill || "none");
    if (p.stroke) {
      path.setAttribute("stroke", p.stroke);
      path.setAttribute("stroke-width", p.sw || "2");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
    }
    svg.appendChild(path);
  }

  art.appendChild(svg);
  return art;
}

function buildEditSvg() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M4 20h4l10.5-10.5-4-4L4 16v4Z");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  return svg;
}

function buildPlusSvg() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "22");
  svg.setAttribute("height", "22");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M12 5v14M5 12h14");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.75");
  path.setAttribute("stroke-linecap", "round");
  svg.appendChild(path);
  return svg;
}

function buildGripSvg() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "13");
  svg.setAttribute("height", "13");
  svg.setAttribute("aria-hidden", "true");
  const dots = [
    [9, 6],
    [15, 6],
    [9, 12],
    [15, 12],
    [9, 18],
    [15, 18],
  ];
  for (const [cx, cy] of dots) {
    const circle = document.createElementNS(SVG_NS, "circle");
    circle.setAttribute("cx", String(cx));
    circle.setAttribute("cy", String(cy));
    circle.setAttribute("r", "1.6");
    circle.setAttribute("fill", "currentColor");
    svg.appendChild(circle);
  }
  return svg;
}

// ---------------------------------------------------------------------------
// Network warm-up hints (dns-prefetch + preconnect)
// ---------------------------------------------------------------------------
const warmedDns = new Set();
const warmedPreconnect = new Set();

function getHttpOrigin(url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function addResourceHint(rel, href) {
  const cache = rel === "preconnect" ? warmedPreconnect : warmedDns;
  if (cache.has(href)) return;
  cache.add(href);
  const link = document.createElement("link");
  link.rel = rel;
  link.href = href;
  document.head.appendChild(link);
}

function warmOrigin(url) {
  const origin = getHttpOrigin(url);
  if (!origin) return;
  addResourceHint("dns-prefetch", origin);
  addResourceHint("preconnect", origin);
}

function warmShortcutsOnIdle() {
  const run = () => {
    const seen = new Set();
    let preconnected = 0;
    for (const shortcut of state.shortcuts) {
      const origin = getHttpOrigin(shortcut.url);
      if (!origin || seen.has(origin)) continue;
      seen.add(origin);
      addResourceHint("dns-prefetch", origin);
      if (preconnected < 4) {
        addResourceHint("preconnect", origin);
        preconnected++;
      }
    }
  };
  if (typeof globalThis.requestIdleCallback === "function") {
    globalThis.requestIdleCallback(run, { timeout: 600 });
  } else {
    setTimeout(run, 0);
  }
}

// ---------------------------------------------------------------------------
// Tiles rendering + instant pointerdown navigation + drag handle reordering
// ---------------------------------------------------------------------------
function renderTiles() {
  const frag = document.createDocumentFragment();

  for (let i = 0; i < state.shortcuts.length; i++) {
    const shortcut = state.shortcuts[i];
    const li = document.createElement("li");
    li.className = "tile-item";
    li.dataset.id = shortcut.id;

    const a = document.createElement("a");
    a.className = "tile-link";
    a.href = shortcut.url;
    a.setAttribute("aria-label", i < 9 ? `${shortcut.name} (shortcut ${i + 1})` : shortcut.name);

    const nameSpan = document.createElement("span");
    nameSpan.className = "tile-name";
    nameSpan.textContent = shortcut.name;

    a.appendChild(buildIconNode(shortcut));
    a.appendChild(nameSpan);

    let navigatingFromPointerDown = false;
    let pointerResetTimer = null;
    const clearPointerNav = () => {
      navigatingFromPointerDown = false;
      clearTimeout(pointerResetTimer);
      pointerResetTimer = null;
    };
    a.addEventListener("pointerenter", () => warmOrigin(shortcut.url), { passive: true });
    a.addEventListener("focusin", () => warmOrigin(shortcut.url));
    a.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
        navigatingFromPointerDown = true;
        clearTimeout(pointerResetTimer);
        pointerResetTimer = setTimeout(clearPointerNav, 1500);
        window.location.assign(shortcut.url);
      }
    });
    a.addEventListener("pointercancel", clearPointerNav);
    a.addEventListener("click", (e) => {
      if (navigatingFromPointerDown) {
        clearPointerNav();
        e.preventDefault();
      }
    });

    if (i < 9) {
      const keyBadge = document.createElement("span");
      keyBadge.className = "tile-key";
      keyBadge.setAttribute("aria-hidden", "true");
      keyBadge.textContent = String(i + 1);
      li.appendChild(keyBadge);
    }

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "tile-edit-btn";
    editBtn.setAttribute("aria-label", `Edit ${shortcut.name}`);
    editBtn.title = `Edit ${shortcut.name}`;
    editBtn.appendChild(buildEditSvg());
    editBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openTileDialog(shortcut.id);
    });

    const dragBtn = document.createElement("button");
    dragBtn.type = "button";
    dragBtn.className = "tile-drag-btn";
    dragBtn.draggable = true;
    dragBtn.setAttribute("aria-label", `Reorder ${shortcut.name}`);
    dragBtn.title = "Drag to reorder";
    dragBtn.appendChild(buildGripSvg());
    dragBtn.addEventListener("dragstart", (e) => {
      dragSourceId = shortcut.id;
      li.classList.add("is-dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", shortcut.id);
        e.dataTransfer.setDragImage(li, li.offsetWidth / 2, li.offsetHeight / 2);
      }
    });
    dragBtn.addEventListener("dragend", () => {
      dragSourceId = null;
      li.classList.remove("is-dragging");
      for (const el of tilesEl.querySelectorAll(".is-drag-over")) {
        el.classList.remove("is-drag-over");
      }
    });

    li.addEventListener("dragover", (e) => {
      if (!dragSourceId || dragSourceId === shortcut.id) return;
      e.preventDefault();
      li.classList.add("is-drag-over");
    });

    li.addEventListener("dragleave", (e) => {
      if (li.contains(e.relatedTarget)) return;
      li.classList.remove("is-drag-over");
    });

    li.addEventListener("drop", (e) => {
      e.preventDefault();
      li.classList.remove("is-drag-over");
      if (!dragSourceId || dragSourceId === shortcut.id) return;
      const fromIdx = state.shortcuts.findIndex((s) => s.id === dragSourceId);
      const toIdx = state.shortcuts.findIndex((s) => s.id === shortcut.id);
      if (fromIdx === -1 || toIdx === -1) return;
      const [moved] = state.shortcuts.splice(fromIdx, 1);
      state.shortcuts.splice(toIdx, 0, moved);
      saveState();
      renderTiles();
      updateSearchState();
    });

    li.appendChild(a);
    li.appendChild(editBtn);
    li.appendChild(dragBtn);
    frag.appendChild(li);
  }

  const addLi = document.createElement("li");
  addLi.className = "tile-item";
  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.className = "tile-add-btn";
  addBtn.setAttribute("aria-label", "Add shortcut");
  addBtn.title = "Add shortcut";
  addBtn.appendChild(buildPlusSvg());
  addBtn.addEventListener("click", () => openTileDialog(null));
  addLi.appendChild(addBtn);
  frag.appendChild(addLi);

  tilesEl.replaceChildren(frag);
}

// ---------------------------------------------------------------------------
// Search, bangs, direct URLs, and instant tile filtering
// ---------------------------------------------------------------------------
function parseQuery(raw) {
  const q = raw.trim();
  if (!q) return { mode: "empty", query: "" };

  const bangMatch = q.match(/^!([a-zA-Z]+)(?:\s+(.*))?$/);
  if (bangMatch) {
    const key = bangMatch[1].toLowerCase();
    if (key in BANGS) {
      return { mode: "bang", bang: BANGS[key], query: (bangMatch[2] || "").trim() };
    }
  }

  if (/^https?:\/\//i.test(q) || /^localhost(:\d+)?(\/.*)?$/i.test(q) || /^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(q)) {
    const href = normalizeHttpUrl(q);
    if (href) return { mode: "url", href, query: q };
  }

  return { mode: "search", query: q };
}

function getMatchingShortcuts(query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  return state.shortcuts.filter(
    (s) => s.name.toLowerCase().includes(needle) || s.url.toLowerCase().includes(needle)
  );
}

function updateSearchState() {
  const parsed = parseQuery(searchInput.value);

  if (parsed.mode === "bang") {
    bangBadge.textContent = parsed.bang.label;
    bangBadge.hidden = false;
  } else {
    bangBadge.hidden = true;
  }

  const matches = parsed.mode === "search" ? getMatchingShortcuts(parsed.query) : [];
  const matchIds = new Set(matches.map((m) => m.id));

  for (const li of tilesEl.querySelectorAll(".tile-item[data-id]")) {
    const id = li.dataset.id;
    const isMatch = matchIds.has(id);
    li.classList.toggle("is-dimmed", parsed.mode === "search" && !isMatch);
    li.classList.toggle("is-match", parsed.mode === "search" && isMatch);
  }

  if (parsed.mode === "empty") {
    searchHint.textContent = "";
  } else if (parsed.mode === "bang") {
    searchHint.textContent = parsed.query
      ? `Enter to search ${parsed.bang.label} for "${parsed.query}"`
      : `Type a query for ${parsed.bang.label}`;
  } else if (parsed.mode === "url") {
    searchHint.textContent = `Enter to open ${parsed.href}`;
  } else if (matches.length > 0) {
    const engineLabel = SEARCH_ENGINES[state.settings.engine].label;
    searchHint.textContent = `Enter: search ${engineLabel} / Shift+Enter: open ${matches[0].name}`;
  } else {
    searchHint.textContent = `Enter to search ${SEARCH_ENGINES[state.settings.engine].label}`;
  }
}

searchInput.addEventListener("input", updateSearchState);

searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.shiftKey) {
    const parsed = parseQuery(searchInput.value);
    if (parsed.mode === "search") {
      const matches = getMatchingShortcuts(parsed.query);
      if (matches.length > 0) {
        e.preventDefault();
        window.location.assign(matches[0].url);
      }
    }
  }
});

searchForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const parsed = parseQuery(searchInput.value);
  if (parsed.mode === "empty") return;
  if (parsed.mode === "url") {
    window.location.assign(parsed.href);
    return;
  }
  if (parsed.mode === "bang") {
    if (!parsed.query) return;
    window.location.assign(parsed.bang.url + encodeURIComponent(parsed.query));
    return;
  }
  const engine = SEARCH_ENGINES[state.settings.engine] || SEARCH_ENGINES.google;
  window.location.assign(engine.url + encodeURIComponent(parsed.query));
});

// ---------------------------------------------------------------------------
// Add / Edit Shortcut dialog
// ---------------------------------------------------------------------------
function openTileDialog(id) {
  editingId = id;
  tileErrorEl.hidden = true;
  tileErrorEl.textContent = "";

  if (id) {
    const current = state.shortcuts.find((s) => s.id === id);
    if (!current) return;
    tileDialogTitle.textContent = "Edit shortcut";
    tileNameInput.value = current.name;
    tileUrlInput.value = current.url;
    tileIconInput.value = VALID_ICONS.has(current.icon) ? current.icon : "auto";
    tileDeleteBtn.hidden = false;
  } else {
    tileDialogTitle.textContent = "Add shortcut";
    tileNameInput.value = "";
    tileUrlInput.value = "";
    tileIconInput.value = "auto";
    tileDeleteBtn.hidden = true;
  }

  tileDialog.showModal();
  tileNameInput.focus();
}

tileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = tileNameInput.value.trim().slice(0, 36);
  const url = normalizeHttpUrl(tileUrlInput.value);
  const icon = VALID_ICONS.has(tileIconInput.value) ? tileIconInput.value : "auto";

  if (!name || !url) {
    tileErrorEl.textContent = "Enter a name and a valid http(s) URL.";
    tileErrorEl.hidden = false;
    return;
  }

  if (editingId) {
    const target = state.shortcuts.find((s) => s.id === editingId);
    if (target) {
      target.name = name;
      target.url = url;
      target.icon = icon;
    }
  } else {
    state.shortcuts.push({
      id: `tile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      url,
      icon,
    });
  }

  saveState();
  renderTiles();
  updateSearchState();
  tileDialog.close();
});

tileDeleteBtn.addEventListener("click", () => {
  if (!editingId) return;
  state.shortcuts = state.shortcuts.filter((s) => s.id !== editingId);
  saveState();
  renderTiles();
  updateSearchState();
  tileDialog.close();
});

// ---------------------------------------------------------------------------
// Settings + JSON import/export
// ---------------------------------------------------------------------------
function resetConfirmButton() {
  clearTimeout(resetConfirmTimer);
  resetArmed = false;
  resetBtn.textContent = "Reset defaults";
}

function applySettings() {
  const s = state.settings;
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  root.style.colorScheme = LIGHT_THEMES.has(s.theme) ? "light" : "dark";
  root.style.setProperty("--tile", `${s.tileSize}px`);

  if (s.showClock) {
    delete root.dataset.hideClock;
  } else {
    root.dataset.hideClock = "true";
  }

  if (s.showSearch) {
    delete root.dataset.hideSearch;
  } else {
    root.dataset.hideSearch = "true";
  }

  clockSection.hidden = !s.showClock;
  searchSection.hidden = !s.showSearch;

  setShowClock.checked = s.showClock;
  set24h.checked = s.use24h;
  setShowSearch.checked = s.showSearch;
  if (setSyncBrowserTheme) setSyncBrowserTheme.checked = s.syncBrowserTheme;
  setEngine.value = s.engine;
  setTheme.value = s.theme;
  setTileSize.value = String(s.tileSize);
  tileSizeVal.textContent = String(s.tileSize);

  scheduleClock();
  updateSearchState();
}

function openSettingsDialog() {
  settingsStatus.textContent = "";
  resetConfirmButton();
  settingsDialog.showModal();
}

settingsToggle.addEventListener("click", openSettingsDialog);

setShowClock.addEventListener("change", () => {
  state.settings.showClock = setShowClock.checked;
  saveState();
  applySettings();
});

set24h.addEventListener("change", () => {
  state.settings.use24h = set24h.checked;
  saveState();
  applySettings();
});

setShowSearch.addEventListener("change", () => {
  state.settings.showSearch = setShowSearch.checked;
  saveState();
  applySettings();
});

if (setSyncBrowserTheme) {
  setSyncBrowserTheme.addEventListener("change", () => {
    state.settings.syncBrowserTheme = setSyncBrowserTheme.checked;
    saveState();
    if (state.settings.syncBrowserTheme) {
      syncWithBrowserTheme(true);
    } else {
      settingsStatus.textContent = "Browser theme sync paused.";
    }
  });
}

setEngine.addEventListener("change", () => {
  if (setEngine.value in SEARCH_ENGINES) {
    state.settings.engine = setEngine.value;
    saveState();
    applySettings();
  }
});

setTheme.addEventListener("change", () => {
  if (VALID_THEMES.has(setTheme.value)) {
    state.settings.theme = setTheme.value;
    state.settings.syncBrowserTheme = false;
    saveState();
    applySettings();
  }
});

setTileSize.addEventListener("input", () => {
  const nextSize = Number(setTileSize.value);
  state.settings.tileSize = nextSize;
  document.documentElement.style.setProperty("--tile", `${nextSize}px`);
  tileSizeVal.textContent = String(nextSize);
});

setTileSize.addEventListener("change", () => {
  state.settings.tileSize = Number(setTileSize.value);
  saveState();
  applySettings();
});

// ---------------------------------------------------------------------------
// Custom background upload, compression, and caching
// ---------------------------------------------------------------------------
function readLocalCustomBg() {
  try {
    const val = localStorage.getItem(BG_STORAGE_KEY);
    return typeof val === "string" && val.startsWith("data:image/") ? val : null;
  } catch {
    return null;
  }
}

function writeLocalCustomBg(dataUrl) {
  try {
    if (dataUrl) {
      localStorage.setItem(BG_STORAGE_KEY, dataUrl);
    } else {
      localStorage.removeItem(BG_STORAGE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

function applyCustomBackground(dataUrl) {
  const root = document.documentElement;
  if (typeof dataUrl === "string" && dataUrl.startsWith("data:image/")) {
    root.dataset.customBg = "true";
    root.style.setProperty("--custom-bg", `url("${dataUrl}")`);
    bgClearBtn.hidden = false;
  } else {
    delete root.dataset.customBg;
    root.style.removeProperty("--custom-bg");
    bgClearBtn.hidden = true;
  }
}

async function decodeImageForCanvas(file) {
  if (typeof globalThis.createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => bitmap.close(),
    };
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = objectUrl;
    await img.decode();
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

async function compressBackgroundImage(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Select a valid PNG, JPEG, WebP, or AVIF image.");
  }
  if (file.size > BG_MAX_FILE_BYTES) {
    throw new Error("Image is too large (max 25 MB).");
  }

  const decoded = await decodeImageForCanvas(file);
  try {
    const scale = Math.min(1, BG_MAX_WIDTH / decoded.width, BG_MAX_HEIGHT / decoded.height);
    const targetW = Math.max(1, Math.round(decoded.width * scale));
    const targetH = Math.max(1, Math.round(decoded.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Unable to process image in this browser.");
    ctx.drawImage(decoded.source, 0, 0, targetW, targetH);

    const qualities = [0.82, 0.7, 0.58];
    let dataUrl = "";
    for (const mime of ["image/webp", "image/jpeg"]) {
      for (const q of qualities) {
        const candidate = canvas.toDataURL(mime, q);
        if (!candidate.startsWith(`data:${mime}`)) break;
        dataUrl = candidate;
        if (candidate.length <= BG_MAX_DATA_URL_LEN) return candidate;
      }
    }
    if (!dataUrl || !dataUrl.startsWith("data:image/")) {
      throw new Error("Could not encode background image.");
    }
    return dataUrl;
  } finally {
    decoded.cleanup();
  }
}

bgUploadBtn.addEventListener("click", () => bgFileInput.click());

bgFileInput.addEventListener("change", async () => {
  const file = bgFileInput.files?.[0];
  bgFileInput.value = "";
  if (!file) return;
  settingsStatus.textContent = "Optimizing background...";
  try {
    const dataUrl = await compressBackgroundImage(file);
    const cachedLocally = writeLocalCustomBg(dataUrl);
    let savedRemotely = false;
    if (hasChromeStorage) {
      try {
        await chrome.storage.local.set({ [BG_STORAGE_KEY]: dataUrl });
        savedRemotely = true;
      } catch {
        savedRemotely = false;
      }
    }
    if (!cachedLocally && !savedRemotely) {
      settingsStatus.textContent = "Background image exceeds browser storage quota.";
      return;
    }
    applyCustomBackground(dataUrl);
    const kb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
    settingsStatus.textContent = cachedLocally
      ? `Background saved and cached (${kb} KB).`
      : `Background saved (${kb} KB), but too large for instant pre-paint cache.`;
  } catch (err) {
    settingsStatus.textContent = err instanceof Error ? err.message : "Could not load image.";
  }
});

bgClearBtn.addEventListener("click", async () => {
  writeLocalCustomBg(null);
  if (hasChromeStorage) {
    await chrome.storage.local.remove(BG_STORAGE_KEY).catch(() => {});
  }
  applyCustomBackground(null);
  settingsStatus.textContent = "Custom background removed.";
});

exportBtn.addEventListener("click", () => {
  const payload = JSON.stringify({ ...state, notes: notesInput.value }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "newtab-backup.json";
  a.click();
  URL.revokeObjectURL(url);
  settingsStatus.textContent = "Exported newtab-backup.json.";
});

importBtn.addEventListener("click", () => importFile.click());

importFile.addEventListener("change", async () => {
  const file = importFile.files?.[0];
  importFile.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const next = sanitizeState(parsed);
    state.shortcuts = next.shortcuts;
    state.settings = next.settings;
    if (typeof parsed.notes === "string") {
      notesInput.value = parsed.notes;
      writeLocalNotes(parsed.notes);
      if (hasChromeStorage) {
        chrome.storage.local.set({ [NOTES_KEY]: parsed.notes }).catch(() => {});
      }
    }
    saveState();
    renderTiles();
    applySettings();
    settingsStatus.textContent = "Imported settings and shortcuts.";
  } catch {
    settingsStatus.textContent = "Invalid backup JSON file.";
  }
});

resetBtn.addEventListener("click", () => {
  if (!resetArmed) {
    resetArmed = true;
    resetBtn.textContent = "Confirm reset";
    settingsStatus.textContent = "Click again to restore default shortcuts and settings.";
    resetConfirmTimer = setTimeout(() => {
      resetConfirmButton();
      settingsStatus.textContent = "";
    }, 4000);
    return;
  }

  resetConfirmButton();
  const fresh = sanitizeState(null);
  state.shortcuts = fresh.shortcuts;
  state.settings = fresh.settings;
  writeLocalCustomBg(null);
  if (hasChromeStorage) {
    chrome.storage.local.remove(BG_STORAGE_KEY).catch(() => {});
  }
  applyCustomBackground(null);
  saveState();
  renderTiles();
  applySettings();
  settingsStatus.textContent = "Reset to defaults.";
});

for (const btn of document.querySelectorAll("[data-close-dialog]")) {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.closeDialog);
    if (target) target.close();
  });
}

// Fallback light-dismiss for browsers without <dialog closedby="any">
if (!("closedBy" in HTMLDialogElement.prototype)) {
  for (const dialog of [tileDialog, settingsDialog]) {
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (isDialogContent) return;
      dialog.close();
    });
  }
}

settingsDialog.addEventListener("close", resetConfirmButton);

// ---------------------------------------------------------------------------
// Scratchpad drawer + durable cross-tab storage sync
// ---------------------------------------------------------------------------
notesInput.value = readLocalNotes();

function flushNotesToChromeStorage() {
  if (!hasChromeStorage) return;
  chrome.storage.local.set({ [NOTES_KEY]: notesInput.value }).catch(() => {});
}

notesInput.addEventListener("input", () => {
  writeLocalNotes(notesInput.value);
  if (hasChromeStorage) {
    clearTimeout(notesSaveTimer);
    notesSaveTimer = setTimeout(flushNotesToChromeStorage, 250);
  }
});

window.addEventListener("pagehide", () => {
  if (notesSaveTimer) {
    clearTimeout(notesSaveTimer);
    notesSaveTimer = null;
    flushNotesToChromeStorage();
  }
});

function toggleNotes(force) {
  const open = typeof force === "boolean" ? force : notesDrawer.hidden;
  notesDrawer.hidden = !open;
  notesToggle.setAttribute("aria-expanded", String(open));
  if (open) notesInput.focus();
}

notesToggle.addEventListener("click", () => toggleNotes());
notesClose.addEventListener("click", () => toggleNotes(false));

function applyIncomingState(raw) {
  const next = sanitizeState(raw);
  const prevJson = JSON.stringify(state);
  const nextJson = JSON.stringify(next);
  if (prevJson === nextJson) return;
  state.shortcuts = next.shortcuts;
  state.settings = next.settings;
  writeLocalState(state);
  renderTiles();
  applySettings();
}

function applyIncomingNotes(value) {
  if (typeof value !== "string") return;
  if (notesInput.value === value) return;
  if (document.activeElement === notesInput) return;
  notesInput.value = value;
  writeLocalNotes(value);
}

async function hydrateFromChromeStorage() {
  if (!hasChromeStorage) return;
  try {
    const stored = await chrome.storage.local.get([STORAGE_KEY, NOTES_KEY, BG_STORAGE_KEY]);
    const hasRemoteState = stored[STORAGE_KEY] !== undefined;
    const hasRemoteNotes = typeof stored[NOTES_KEY] === "string";
    const remoteBg = stored[BG_STORAGE_KEY];

    if (hasRemoteState) {
      applyIncomingState(stored[STORAGE_KEY]);
    } else if (localStorage.getItem(STORAGE_KEY)) {
      await chrome.storage.local.set({ [STORAGE_KEY]: state });
    }

    if (hasRemoteNotes) {
      applyIncomingNotes(stored[NOTES_KEY]);
    } else {
      const localNotes = readLocalNotes();
      if (localNotes) {
        await chrome.storage.local.set({ [NOTES_KEY]: localNotes });
      }
    }

    if (typeof remoteBg === "string" && remoteBg.startsWith("data:image/")) {
      if (readLocalCustomBg() !== remoteBg) {
        writeLocalCustomBg(remoteBg);
        applyCustomBackground(remoteBg);
      }
    } else if (remoteBg === undefined) {
      const localBg = readLocalCustomBg();
      if (localBg) {
        await chrome.storage.local.set({ [BG_STORAGE_KEY]: localBg });
      }
    }
  } catch {
    // Keep localStorage state if chrome.storage is unavailable
  }
}

if (hasChromeStorage) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;
    if (changes[STORAGE_KEY]?.newValue !== undefined) {
      applyIncomingState(changes[STORAGE_KEY].newValue);
    }
    if (changes[NOTES_KEY]?.newValue !== undefined) {
      applyIncomingNotes(changes[NOTES_KEY].newValue);
    }
    if (BG_STORAGE_KEY in changes) {
      const nextBg = changes[BG_STORAGE_KEY].newValue;
      const valid = typeof nextBg === "string" && nextBg.startsWith("data:image/") ? nextBg : null;
      writeLocalCustomBg(valid);
      applyCustomBackground(valid);
    }
  });
}

window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY && e.newValue) {
    try {
      applyIncomingState(JSON.parse(e.newValue));
    } catch {
      // Ignore malformed JSON
    }
  } else if (e.key === NOTES_KEY && typeof e.newValue === "string") {
    applyIncomingNotes(e.newValue);
  } else if (e.key === BG_STORAGE_KEY) {
    const valid = typeof e.newValue === "string" && e.newValue.startsWith("data:image/") ? e.newValue : null;
    applyCustomBackground(valid);
  }
});

// ---------------------------------------------------------------------------
// Global keyboard shortcuts
// ---------------------------------------------------------------------------
document.addEventListener("keydown", (e) => {
  if (e.altKey && e.key.toLowerCase() === "n") {
    e.preventDefault();
    toggleNotes();
    return;
  }

  if (e.key === "Escape") {
    if (!notesDrawer.hidden) {
      toggleNotes(false);
    } else if (document.activeElement === searchInput && searchInput.value) {
      searchInput.value = "";
      updateSearchState();
    }
    return;
  }

  const tag = document.activeElement?.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  const modalOpen = tileDialog.open || settingsDialog.open;
  if (typing || modalOpen || e.ctrlKey || e.metaKey || e.altKey) return;

  if (e.key === "/" && state.settings.showSearch) {
    e.preventDefault();
    searchInput.focus();
    return;
  }

  if (e.key === ",") {
    e.preventDefault();
    openSettingsDialog();
    return;
  }

  if (/^[1-9]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    const shortcut = state.shortcuts[idx];
    if (shortcut) {
      e.preventDefault();
      window.location.assign(shortcut.url);
    }
  }
});

async function syncWithBrowserTheme(notify = false) {
  if (!hasChromeManagement || !state.settings.syncBrowserTheme) return;
  try {
    const items = await chrome.management.getAll();
    const active = items.find(
      (item) => item.type === "theme" && item.enabled && item.name in BROWSER_THEME_MAP
    );
    if (!active) {
      if (notify) {
        settingsStatus.textContent = "No Hola companion browser theme enabled.";
      }
      return;
    }
    const targetTheme = BROWSER_THEME_MAP[active.name];
    if (state.settings.theme !== targetTheme) {
      state.settings.theme = targetTheme;
      saveState();
      applySettings();
      if (notify) {
        settingsStatus.textContent = `Synced with ${active.name}.`;
      }
    } else if (notify) {
      settingsStatus.textContent = `Already synced with ${active.name}.`;
    }
  } catch {
    // Ignore when management API is unavailable
  }
}

if (hasChromeManagement) {
  const onThemeChange = (info) => {
    if (info?.type === "theme") {
      syncWithBrowserTheme(false);
    }
  };
  chrome.management.onEnabled?.addListener(onThemeChange);
  chrome.management.onDisabled?.addListener(onThemeChange);
}

// Initial boot
applyCustomBackground(readLocalCustomBg());
renderTiles();
applySettings();
warmShortcutsOnIdle();
hydrateFromChromeStorage().then(() => syncWithBrowserTheme(false));
