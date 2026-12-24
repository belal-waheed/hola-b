import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const sizes = [16, 32, 48, 128];
const outDir = path.join(process.cwd(), "icons");
fs.mkdirSync(outDir, { recursive: true });

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function squircleSdf(x, y, halfSize, cornerR) {
  const qx = Math.abs(x) - halfSize + cornerR;
  const qy = Math.abs(y) - halfSize + cornerR;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - cornerR;
}

function capsuleSdf(px, py, ax, ay, bx, by, radius) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(0, Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h) - radius;
}

function archedHSdf(nx, ny, size) {
  // Two balanced vertical rounded pill pillars bridged by an upward-curving arch
  const pillarX = 0.21;
  const pillarHalfH = 0.22;
  const pillarR = size <= 16 ? 0.088 : 0.072;

  const left = capsuleSdf(nx, ny, -pillarX, -pillarHalfH, -pillarX, pillarHalfH, pillarR);
  const right = capsuleSdf(nx, ny, pillarX, -pillarHalfH, pillarX, pillarHalfH, pillarR);

  // Upward-curving quadratic bridge between left and right pillar centers
  const archHalfW = pillarX;
  const archRise = 0.068;
  const archBaseY = 0.045;
  const archR = size <= 16 ? 0.046 : 0.036;

  let arch = Infinity;
  if (Math.abs(nx) <= archHalfW + 0.02) {
    const t = Math.max(-1, Math.min(1, nx / archHalfW));
    const curveY = archBaseY - archRise * (1 - t * t);
    const slope = (2 * archRise * t) / (archHalfW * archHalfW);
    const dist = Math.abs(ny - curveY) / Math.hypot(1, slope * archHalfW);
    arch = dist - archR;
  }

  return Math.min(left, right, arch);
}

function samplePixel(nx, ny, size) {
  // Matte obsidian (#0B0D12) rounded squircle with transparent outer corners
  const outer = squircleSdf(nx, ny, 0.48, 0.165);
  if (outer > 0) return [0, 0, 0, 0];

  // Crisp pure white (#FFFFFF) arched-H emblem
  if (archedHSdf(nx, ny, size) <= 0) {
    return [255, 255, 255, 255];
  }

  return [11, 13, 18, 255];
}

function renderIconPng(size) {
  const samples = size <= 32 ? 6 : 4;
  const raw = Buffer.alloc((size * 4 + 1) * size);

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const nx = (x + (sx + 0.5) / samples) / size - 0.5;
          const ny = (y + (sy + 0.5) / samples) / size - 0.5;
          const [pr, pg, pb, pa] = samplePixel(nx, ny, size);
          sumR += pr * pa;
          sumG += pg * pa;
          sumB += pb * pa;
          sumA += pa;
        }
      }

      const count = samples * samples;
      const idx = rowStart + 1 + x * 4;
      if (sumA === 0) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
      } else {
        raw[idx] = Math.round(sumR / sumA);
        raw[idx + 1] = Math.round(sumG / sumA);
        raw[idx + 2] = Math.round(sumB / sumA);
        raw[idx + 3] = Math.round(sumA / count);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

for (const size of sizes) {
  const filePath = path.join(outDir, `icon-${size}.png`);
  fs.writeFileSync(filePath, renderIconPng(size));
  console.log(`Wrote ${path.relative(process.cwd(), filePath)}`);
}
