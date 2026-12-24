# Hola

![Hola — Open a tab. Breathe.](docs/assets/og-banner.jpg)

**Open a tab. Breathe.** Fast, zero-dependency, strict-CSP New Tab extension for Microsoft Edge, Google Chrome, and Brave.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-0f172a.svg)](manifest.json)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-16a34a.svg)](package.json)
[![Website](https://img.shields.io/badge/Website-GitHub%20Pages-0284c7.svg)](https://belal-waheed.github.io/hola-b/)

Download directly from **[belal-waheed.github.io/hola-b](https://belal-waheed.github.io/hola-b/)** — zero store accounts, zero tracking, zero bloat.

## Why Hola?

| Feature | Hola | Typical New Tab Extensions |
| --- | --- | --- |
| Runtime dependencies | 0 (vanilla HTML/CSS/JS) | React/Vue bundles + CDN fonts |
| Network calls at idle | None (`connect-src 'none'`) | Analytics, weather APIs, feeds |
| Startup flash | Zero-flash synchronous `boot.js` | White flash / layout shift |
| Custom wallpapers | Client-side WebP compression + local cache | External URLs or slow reloads |
| Browser frame sync | Optional zero-permission companion themes | Not supported |
| Install method | Direct `.zip` (no store account) | Store account & telemetry |

## Features
- **Instant zero-flash startup**: Synchronous `boot.js` applies the saved theme, cached custom background, tile size, and clock/search visibility before first paint.
- **Seven calibrated themes**: **Amber**, **Aurora Dark** (default), **Aurora Light**, **Obsidian**, **Studio Light**, **Nordic**, and **Moss**.
- **Optional companion browser-frame themes**: Four zero-permission static Chromium theme packages under `themes/` (**Amber**, **Aurora Dark**, **Studio Light**, **Nordic**). Installing one automatically syncs Hola's New Tab palette via `chrome.management` (toggleable in Settings).
- **Cached custom background upload**: Upload any PNG/JPEG/WebP/AVIF image in Settings. It is resized client-side (max 1920x1080), compressed to WebP (<= 900 KB data URL budget), cached in `localStorage` for instant pre-paint rendering, and synced via `chrome.storage.local`.
- **Faster shortcut navigation**: Combines idle `dns-prefetch` + top-4 `preconnect`, credentialed hover/focus `preconnect` warm-up, and immediate mouse `pointerdown` navigation paired with a dedicated drag handle so drag-detection does not delay clicks.
- **Reliable storage & cross-tab sync**: Instant `localStorage` cache mirrored to `chrome.storage.local` with live updates across open New Tab pages.
- **Keyboard-first search**: Supports bangs (`!g`, `!ddg`, `!gh`, `!yt`, `!mdn`, `!npm`, `!gpt`, `!w`), direct URLs, and live shortcut filtering.

## Install (Direct Sideload)
1. Download [`hola-latest.zip`](https://belal-waheed.github.io/hola-b/downloads/hola-latest.zip) and extract it to a permanent folder (for example, `Documents\hola-ext`).
2. Open your browser's extensions page:
   - Microsoft Edge: `edge://extensions`
   - Google Chrome: `chrome://extensions`
   - Brave: `brave://extensions`
3. Enable **Developer mode**, click **Load unpacked**, and select the extracted folder containing `manifest.json`.
4. Open a new tab (`Ctrl+T`). On Edge, click **Keep changes** when prompted.
5. *(Optional)* Download a matching companion browser-frame theme from [belal-waheed.github.io/hola-b/#install](https://belal-waheed.github.io/hola-b/#install) and load it unpacked. Hola detects it and switches its New Tab theme automatically.

## Keyboard Shortcuts
- `/` — Focus the search bar
- `1`–`9` — Open shortcut tile 1 through 9
- `Enter` — Search the default engine (or open a URL / `!bang` query)
- `Shift+Enter` — Open the first matching shortcut while filtering
- `Alt+N` — Toggle the scratchpad
- `,` — Open Settings
- `Esc` — Close scratchpad, close open dialog, or clear search input

## Project Website (GitHub Pages)
The direct-download landing page and 30-second sideloading guide live in `docs/` (`docs/index.html`, `docs/site.css`, `docs/site.js`, `docs/llms.txt`, `docs/robots.txt`, `docs/sitemap.xml`), with automated CI-gated deployment in `.github/workflows/pages.yml`. Running `pnpm run build` packages `dist/hola-v1.3.0.zip` plus all 4 companion theme zips and refreshes `docs/downloads/` and `docs/assets/icon-*.png`.

## Commands
```bash
pnpm run icons       # Regenerate icons/icon-*.png (monochrome arched-H squircle)
pnpm run check:urls  # Verify no leftover chrome-extension:// URLs exist
pnpm run build       # Validate, package Hola + 4 companion themes, and update docs/downloads/
pnpm run test        # Run manifest, theme, parity, privacy, zip SHA-256, CSP, and emoji checks
```

## License
[MIT](LICENSE) — Belal Waheed (2026)
