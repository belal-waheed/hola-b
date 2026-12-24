import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

let passed = 0;

function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

function listZipEntries(zipPath) {
  if (process.platform === "win32") {
    const escaped = zipPath.replace(/'/g, "''");
    const cmd = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::OpenRead('${escaped}').Entries.FullName`;
    let out;
    try {
      out = execFileSync("pwsh", ["-NoProfile", "-Command", cmd], { encoding: "utf8" });
    } catch {
      out = execFileSync("powershell.exe", ["-NoProfile", "-Command", cmd], { encoding: "utf8" });
    }
    return out
      .split(/\r?\n/)
      .map((line) => line.trim().replace(/\\/g, "/"))
      .filter(Boolean);
  }
  const out = execFileSync("unzip", ["-Z1", zipPath], { encoding: "utf8" });
  return out
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\\/g, "/"))
    .filter(Boolean);
}

check("manifest.json is valid MV3 with Hola branding and strict CSP", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, "Hola");
  assert.equal(manifest.chrome_url_overrides?.newtab, "index.html");
  assert.ok(Array.isArray(manifest.permissions) && manifest.permissions.includes("storage"));
  const csp = manifest.content_security_policy?.extension_pages || "";
  assert.ok(csp.includes("script-src 'self'"));
  assert.ok(csp.includes("img-src 'self' data: blob:"));
  assert.ok(csp.includes("style-src 'self'"));
  assert.ok(csp.includes("connect-src 'none'"));
  assert.ok(!/unsafe-eval|unsafe-inline|inline-speculation-rules/i.test(csp));
  for (const rel of ["index.html", "boot.js", "styles.css", "app.js", "LICENSE"]) {
    assert.ok(fs.existsSync(path.join(root, rel)), `Missing required file: ${rel}`);
  }
});

check("version parity across package.json, manifest.json, release.json, and docs/index.html", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const release = JSON.parse(fs.readFileSync(path.join(root, "docs/downloads/release.json"), "utf8"));
  const html = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");

  assert.equal(pkg.version, manifest.version, "package.json version must match manifest.json");
  assert.equal(release.version, manifest.version, "release.json version must match manifest.json");
  assert.equal(release.filename, `hola-v${manifest.version}.zip`);

  const versionMatches = html.match(/v\d+\.\d+\.\d+/g) ?? [];
  assert.ok(versionMatches.length > 0, "Expected version badges/filenames in docs/index.html");
  for (const match of versionMatches) {
    assert.equal(match, `v${manifest.version}`, `Stale version string ${match} in docs/index.html`);
  }
  assert.ok(!html.includes("new-tab-latest.zip"), "Stale new-tab-latest.zip reference in docs/index.html");
});

check("boot.js defaults to aurora and hydrates cached custom background", () => {
  const boot = fs.readFileSync(path.join(root, "boot.js"), "utf8");
  assert.ok(boot.includes('var theme = "aurora";'), "boot.js must default to aurora");
  assert.ok(boot.includes("newtab_custom_bg_v1"), "boot.js must read cached custom background");
});

check("PNG icons exist with valid signature and exact IHDR dimensions", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const entries = Object.entries(manifest.icons || {});
  assert.ok(entries.length >= 4, "Expected at least 4 icon sizes");
  for (const [sizeStr, iconRel] of entries) {
    const full = path.join(root, iconRel);
    assert.ok(fs.existsSync(full), `Missing icon: ${iconRel}`);
    const buf = fs.readFileSync(full);
    assert.ok(buf.length >= 24, `Icon too small: ${iconRel}`);
    assert.ok(buf.subarray(0, 8).equals(PNG_SIG), `Invalid PNG signature: ${iconRel}`);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    const expected = Number(sizeStr);
    assert.equal(width, expected, `Icon width mismatch for ${iconRel}`);
    assert.equal(height, expected, `Icon height mismatch for ${iconRel}`);
  }
});

check("index.html obeys strict CSP, pre-paint boot, and accessible dialogs", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.ok(html.includes('<meta name="color-scheme" content="dark light"'));
  const bootIdx = html.indexOf('src="boot.js"');
  const cssIdx = html.indexOf('href="styles.css"');
  assert.ok(bootIdx > -1 && cssIdx > -1 && bootIdx < cssIdx, "boot.js must load before styles.css");
  assert.ok(html.includes('closedby="any"'), 'Dialogs must use closedby="any"');
  assert.ok(!/<script(?![^>]*\bsrc=)/i.test(html), "Inline <script> is forbidden");
  assert.ok(!/<style\b/i.test(html), "Inline <style> is forbidden");
  assert.ok(!/\sstyle="/i.test(html), "Inline style attribute is forbidden");
  assert.ok(!/\son[a-z]+\s*=/i.test(html), "Inline event handlers are forbidden");
});

check("zero personal URLs or local machine paths in source and docs", () => {
  const filesToScan = [
    "app.js",
    "boot.js",
    "index.html",
    "styles.css",
    "manifest.json",
    "package.json",
    "README.md",
    "docs/index.html",
    "docs/site.css",
    "docs/site.js",
    "docs/llms.txt",
    "docs/robots.txt",
    "docs/sitemap.xml",
  ];
  for (const rel of filesToScan) {
    const content = fs.readFileSync(path.join(root, rel), "utf8");
    assert.ok(!/ntfy\.sh\/belal/i.test(content), `Personal ntfy URL found in ${rel}`);
    assert.ok(!/V:\\/i.test(content), `Local V:\\ path found in ${rel}`);
  }
});

check("scripts/check-urls.mjs passes with zero chrome-extension:// references", () => {
  execFileSync(process.execPath, [path.join(root, "scripts", "check-urls.mjs")], {
    cwd: root,
    stdio: "pipe",
  });
});

check("GitHub Pages docs/ assets, SEO/GEO files, and hola-latest.zip SHA-256 are valid", () => {
  const required = [
    "docs/index.html",
    "docs/site.css",
    "docs/site.js",
    "docs/.nojekyll",
    "docs/robots.txt",
    "docs/sitemap.xml",
    "docs/llms.txt",
    ".github/workflows/pages.yml",
    "docs/assets/icon-32.png",
    "docs/assets/icon-128.png",
    "docs/assets/og-banner.jpg",
    "docs/downloads/hola-latest.zip",
    "docs/downloads/release.json",
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(root, rel)), `Missing website asset: ${rel}`);
  }

  const html = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");
  assert.ok(!/<script(?![^>]*\bsrc=)/i.test(html), "Inline <script> is forbidden in docs/index.html");
  assert.ok(!/\son[a-z]+\s*=/i.test(html), "Inline event handlers are forbidden in docs/index.html");
  assert.ok(!/chromewebstore|microsoftedge\.microsoft\.com\/addons/i.test(html), "Store links are forbidden in docs/index.html");
  assert.ok(!html.includes("chrome-extension://"), "chrome-extension:// is forbidden in docs/index.html");
  assert.ok(html.includes('property="og:image"'), "Missing og:image meta tag");
  assert.ok(html.includes('name="twitter:card"'), "Missing twitter:card meta tag");

  const zipPath = path.join(root, "docs/downloads/hola-latest.zip");
  const zipBuf = fs.readFileSync(zipPath);
  const actualSha = crypto.createHash("sha256").update(zipBuf).digest("hex");
  const release = JSON.parse(fs.readFileSync(path.join(root, "docs/downloads/release.json"), "utf8"));
  assert.equal(actualSha, release.sha256, "hola-latest.zip SHA-256 mismatch vs release.json");
  assert.equal(zipBuf.length, release.bytes, "hola-latest.zip byte size mismatch vs release.json");

  const entries = new Set(listZipEntries(zipPath));
  const mustContain = [
    "manifest.json",
    "index.html",
    "boot.js",
    "styles.css",
    "app.js",
    "icons/icon-16.png",
    "icons/icon-32.png",
    "icons/icon-48.png",
    "icons/icon-128.png",
  ];
  for (const item of mustContain) {
    assert.ok(entries.has(item), `hola-latest.zip missing required file: ${item}`);
  }
});

check("no emojis in extension source, website, or docs", () => {
  const emojiRegex = /\p{Extended_Pictographic}/u;
  const files = [
    "index.html",
    "styles.css",
    "app.js",
    "boot.js",
    "manifest.json",
    "README.md",
    "LICENSE",
    "docs/index.html",
    "docs/site.css",
    "docs/site.js",
    "docs/llms.txt",
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.join(root, rel), "utf8");
    assert.ok(!emojiRegex.test(content), `Unexpected emoji found in ${rel}`);
  }
});

console.log(`\nAll ${passed} checks passed.`);
