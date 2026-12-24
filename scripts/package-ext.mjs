import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const manifestPath = path.join(root, "manifest.json");
const pkgPath = path.join(root, "package.json");
const outDir = path.join(root, "dist");
const themesDir = path.join(root, "themes");
const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

if (!fs.existsSync(manifestPath)) {
  throw new Error("Missing manifest.json");
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const errors = [];

if (pkg.version !== manifest.version) {
  errors.push(`Version mismatch: package.json (${pkg.version}) !== manifest.json (${manifest.version})`);
}
if (manifest.manifest_version !== 3) errors.push("manifest_version must be 3");
if (!manifest.name?.trim()) errors.push("name is required");
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version ?? "")) {
  errors.push("version must be numeric dot-separated (e.g. 1.3.0)");
}

const newtab = manifest.chrome_url_overrides?.newtab;
if (!newtab) {
  errors.push("chrome_url_overrides.newtab is required");
} else {
  const newtabPath = path.join(root, newtab);
  if (!fs.existsSync(newtabPath)) {
    errors.push(`Missing newtab file: ${newtab}`);
  } else {
    const html = fs.readFileSync(newtabPath, "utf8");
    if (/<script(?![^>]*\bsrc=)/i.test(html)) {
      errors.push(`${newtab} contains an inline <script> block (blocked by MV3 CSP)`);
    }
    if (/<style\b/i.test(html) || /\sstyle="/i.test(html)) {
      errors.push(`${newtab} contains inline CSS (blocked by strict style-src 'self')`);
    }
    if (/\son[a-z]+\s*=/i.test(html)) {
      errors.push(`${newtab} contains inline event handler attributes (blocked by MV3 CSP)`);
    }
  }
}

if (!fs.existsSync(path.join(root, "boot.js"))) {
  errors.push("Missing boot.js");
}

for (const [size, iconPath] of Object.entries(manifest.icons ?? {})) {
  const fullPath = path.join(root, iconPath);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing icon (${size}): ${iconPath}`);
    continue;
  }
  const buf = fs.readFileSync(fullPath);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    errors.push(`Icon (${size}) is not a valid PNG: ${iconPath}`);
    continue;
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const expected = Number(size);
  if (width !== expected || height !== expected) {
    errors.push(`Icon (${size}) dimensions ${width}x${height} do not match ${expected}x${expected}: ${iconPath}`);
  }
}

const csp = manifest.content_security_policy?.extension_pages ?? "";
if (csp && /\bunsafe-eval\b|\bunsafe-inline\b|\binline-speculation-rules\b/.test(csp)) {
  errors.push("CSP contains unsafe-eval, unsafe-inline, or inline-speculation-rules");
}

if (errors.length > 0) {
  console.error("manifest.json validation failed:\n- " + errors.join("\n- "));
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
const slug = manifest.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const zipName = `${slug || "extension"}-v${manifest.version}.zip`;
const zipPath = path.join(outDir, zipName);
if (fs.existsSync(zipPath)) fs.rmSync(zipPath);

const skip = new Set([
  "assets",
  "dist",
  "docs",
  "scripts",
  "themes",
  "node_modules",
  ".git",
  ".github",
  ".gitignore",
  "package.json",
  "package-lock.json",
  "pnpm-lock.yaml",
  "LICENSE",
  "README.md",
  ".DS_Store",
  "Thumbs.db",
]);

function runWindowsZip(psStage, psZip) {
  const cmd = `Compress-Archive -Path '${psStage}\\*' -DestinationPath '${psZip}' -Force`;
  try {
    execFileSync("pwsh", ["-NoProfile", "-Command", cmd], { stdio: "inherit" });
  } catch {
    execFileSync("powershell.exe", ["-NoProfile", "-Command", cmd], { stdio: "inherit" });
  }
}

function createZipFromDir(sourceDir, targetZip) {
  if (fs.existsSync(targetZip)) fs.rmSync(targetZip);
  if (process.platform === "win32") {
    runWindowsZip(sourceDir.replace(/'/g, "''"), targetZip.replace(/'/g, "''"));
  } else {
    execFileSync("zip", ["-qr", targetZip, "."], { cwd: sourceDir, stdio: "inherit" });
  }
}

const docsDownloads = path.join(root, "docs", "downloads");
const docsAssets = path.join(root, "docs", "assets");
fs.mkdirSync(docsDownloads, { recursive: true });
fs.mkdirSync(docsAssets, { recursive: true });

// 1. Package main Hola New Tab extension
const stageDir = fs.mkdtempSync(path.join(outDir, ".stage-"));
let mainBytes;
let mainSha256;
try {
  for (const entry of fs.readdirSync(root)) {
    if (skip.has(entry) || entry.startsWith(".") || entry.endsWith(".zip")) continue;
    fs.cpSync(path.join(root, entry), path.join(stageDir, entry), { recursive: true });
  }

  createZipFromDir(stageDir, zipPath);
  console.log(`Packaged ${path.relative(root, zipPath)}`);

  const latestZip = path.join(docsDownloads, `${slug || "extension"}-latest.zip`);
  fs.copyFileSync(zipPath, latestZip);

  const zipBuf = fs.readFileSync(latestZip);
  mainBytes = zipBuf.length;
  mainSha256 = crypto.createHash("sha256").update(zipBuf).digest("hex");

  for (const iconFile of ["icon-32.png", "icon-128.png"]) {
    const srcIcon = path.join(root, "icons", iconFile);
    if (fs.existsSync(srcIcon)) {
      fs.copyFileSync(srcIcon, path.join(docsAssets, iconFile));
    }
  }
  console.log(`Updated ${path.relative(root, latestZip)} (${mainBytes} bytes, sha256=${mainSha256})`);
} finally {
  fs.rmSync(stageDir, { recursive: true, force: true });
}

// 2. Package companion static browser-frame themes
const packagedThemes = [];
if (fs.existsSync(themesDir)) {
  const themeFolders = fs
    .readdirSync(themesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  for (const folder of themeFolders) {
    const themeManifestPath = path.join(themesDir, folder, "manifest.json");
    if (!fs.existsSync(themeManifestPath)) continue;
    const themeManifest = JSON.parse(fs.readFileSync(themeManifestPath, "utf8"));

    const themeErrors = [];
    if (themeManifest.manifest_version !== 3) themeErrors.push("manifest_version must be 3");
    if (themeManifest.version !== manifest.version) {
      themeErrors.push(`version (${themeManifest.version}) !== main (${manifest.version})`);
    }
    if (!themeManifest.theme?.colors) themeErrors.push("missing theme.colors");
    if (themeManifest.permissions?.length) themeErrors.push("companion themes must have zero permissions");
    if (themeManifest.chrome_url_overrides) themeErrors.push("companion themes cannot override URLs");

    if (themeErrors.length > 0) {
      console.error(`Theme ${folder} validation failed:\n- ` + themeErrors.join("\n- "));
      process.exit(1);
    }

    const themeStage = fs.mkdtempSync(path.join(outDir, `.stage-${folder}-`));
    try {
      fs.copyFileSync(themeManifestPath, path.join(themeStage, "manifest.json"));
      fs.cpSync(path.join(root, "icons"), path.join(themeStage, "icons"), { recursive: true });

      const themeZipName = `${folder.replace(/^hola-/, "hola-theme-")}-v${manifest.version}.zip`;
      const themeZipPath = path.join(outDir, themeZipName);
      createZipFromDir(themeStage, themeZipPath);

      const themeLatestName = `${folder.replace(/^hola-/, "hola-theme-")}-latest.zip`;
      const themeLatestPath = path.join(docsDownloads, themeLatestName);
      fs.copyFileSync(themeZipPath, themeLatestPath);

      const buf = fs.readFileSync(themeLatestPath);
      const sha256 = crypto.createHash("sha256").update(buf).digest("hex");
      packagedThemes.push({
        id: folder.replace(/^hola-/, ""),
        name: themeManifest.name,
        filename: themeZipName,
        latestFilename: themeLatestName,
        bytes: buf.length,
        sha256,
      });
      console.log(`Updated ${path.relative(root, themeLatestPath)} (${buf.length} bytes)`);
    } finally {
      fs.rmSync(themeStage, { recursive: true, force: true });
    }
  }
}

const releaseMeta = {
  version: manifest.version,
  filename: zipName,
  bytes: mainBytes,
  sha256: mainSha256,
  themes: packagedThemes,
};
fs.writeFileSync(path.join(docsDownloads, "release.json"), JSON.stringify(releaseMeta, null, 2) + "\n");
