import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const manifestPath = path.join(root, "manifest.json");
const pkgPath = path.join(root, "package.json");
const outDir = path.join(root, "dist");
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
  errors.push("version must be numeric dot-separated (e.g. 1.2.0)");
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

const stageDir = fs.mkdtempSync(path.join(outDir, ".stage-"));
const skip = new Set([
  "assets",
  "dist",
  "docs",
  "scripts",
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

try {
  for (const entry of fs.readdirSync(root)) {
    if (skip.has(entry) || entry.startsWith(".") || entry.endsWith(".zip")) continue;
    fs.cpSync(path.join(root, entry), path.join(stageDir, entry), { recursive: true });
  }

  if (process.platform === "win32") {
    runWindowsZip(stageDir.replace(/'/g, "''"), zipPath.replace(/'/g, "''"));
  } else {
    execFileSync("zip", ["-qr", zipPath, "."], { cwd: stageDir, stdio: "inherit" });
  }

  console.log(`Packaged ${path.relative(root, zipPath)}`);

  // Mirror distributable zip, release metadata, and icons into docs/ for GitHub Pages
  const docsDownloads = path.join(root, "docs", "downloads");
  const docsAssets = path.join(root, "docs", "assets");
  fs.mkdirSync(docsDownloads, { recursive: true });
  fs.mkdirSync(docsAssets, { recursive: true });

  const latestZip = path.join(docsDownloads, `${slug || "extension"}-latest.zip`);
  fs.copyFileSync(zipPath, latestZip);

  const zipBytes = fs.readFileSync(latestZip);
  const sha256 = crypto.createHash("sha256").update(zipBytes).digest("hex");
  const releaseMeta = {
    version: manifest.version,
    filename: zipName,
    bytes: zipBytes.length,
    sha256,
  };
  fs.writeFileSync(path.join(docsDownloads, "release.json"), JSON.stringify(releaseMeta, null, 2) + "\n");

  for (const iconFile of ["icon-32.png", "icon-128.png"]) {
    const srcIcon = path.join(root, "icons", iconFile);
    if (fs.existsSync(srcIcon)) {
      fs.copyFileSync(srcIcon, path.join(docsAssets, iconFile));
    }
  }

  console.log(`Updated ${path.relative(root, latestZip)} (${zipBytes.length} bytes, sha256=${sha256})`);
} finally {
  fs.rmSync(stageDir, { recursive: true, force: true });
}
