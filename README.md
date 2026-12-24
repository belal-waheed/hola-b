# New Tab (Manifest V3)

Fast, zero-dependency, strict-CSP New Tab extension for Microsoft Edge and Chromium browsers, built with vanilla HTML, CSS, and JavaScript.

## Features
- **Instant zero-flash startup**: Synchronous `boot.js` applies the saved theme, cached custom background, tile size, and clock/search visibility before first paint.
- **Aurora Dark & Aurora Light themes**: Restored original Aurora gradient as the default dark theme, paired with a matching Aurora Light theme, plus Obsidian, Studio Light, Nordic, and Moss.
- **Cached custom background upload**: Upload any PNG/JPEG/WebP/AVIF image in Settings. It is resized client-side (max 1920x1080), compressed to WebP (<= 1.5 MB), cached in `localStorage` for instant pre-paint rendering, and synced via `chrome.storage.local`.
- **Faster shortcut navigation**: Combines idle `dns-prefetch` + top-4 `preconnect`, hover/focus `preconnect` warm-up, and immediate `pointerdown` navigation paired with a dedicated drag handle so drag-detection does not delay clicks.
- **Reliable storage & cross-tab sync**: Instant `localStorage` cache mirrored to `chrome.storage.local` with live updates across open New Tab pages.
- **Keyboard-first search**: Supports bangs (`!g`, `!ddg`, `!gh`, `!yt`, `!mdn`, `!npm`, `!gpt`, `!w`), direct URLs, and live shortcut filtering.

## Set as Default New Tab in Microsoft Edge
1. Open `edge://extensions` in Microsoft Edge.
2. Enable **Developer mode** in the left sidebar.
3. Click **Load unpacked** and select `V:\projects\blank`.
4. Open a new tab (`Ctrl+T`).
5. When Edge asks whether to keep the change to your new tab page, click **Keep changes**.

## Keyboard Shortcuts
- `/` — Focus the search bar
- `1`–`9` — Open shortcut tile 1 through 9
- `Enter` — Search the default engine (or open a URL / `!bang` query)
- `Shift+Enter` — Open the first matching shortcut while filtering
- `Alt+N` — Toggle the scratchpad
- `,` — Open Settings
- `Esc` — Close scratchpad, close open dialog, or clear search input

## Project Website (GitHub Pages)
The direct-download landing page and 30-second sideloading guide live in `docs/` (`docs/index.html`, `docs/site.css`, `docs/site.js`), with automated deployment configured in `.github/workflows/pages.yml`. Running `pnpm run build` packages the extension and automatically refreshes `docs/downloads/new-tab-latest.zip` and `docs/assets/icon-*.png`.

## Commands
```bash
pnpm run icons       # Regenerate icons/icon-*.png
pnpm run test        # Run manifest, boot, PNG, CSP, URL, and emoji checks
pnpm run check:urls  # Verify no leftover chrome-extension:// URLs exist
pnpm run build       # Validate and package dist/new-tab-v1.2.0.zip
```
