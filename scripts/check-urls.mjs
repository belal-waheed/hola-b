import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const skip = new Set([
  "node_modules",
  "dist",
  ".git",
  "scripts",
  "package.json",
  "package-lock.json",
  "pnpm-lock.yaml",
]);

const hits = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (/\.(html?|css|js|mjs|json)$/i.test(entry.name)) {
      const content = fs.readFileSync(full, "utf8");
      if (content.includes("chrome-extension://")) {
        hits.push(path.relative(root, full));
      }
    }
  }
}

walk(root);

if (hits.length > 0) {
  console.error("Leftover chrome-extension:// URLs found in:\n- " + hits.join("\n- "));
  process.exit(1);
}

console.log("URL check passed: 0 leftover chrome-extension:// references.");
