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

function roundedBoxSdf(x, y, halfW, halfH, radius) {
  const qx = Math.abs(x) - halfW + radius;
  const qy = Math.abs(y) - halfH + radius;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
}

function samplePixel(nx, ny, size) {
  // Normalized coordinates centered at (0, 0) spanning [-0.5, 0.5]
  const outer = roundedBoxSdf(nx, ny, 0.45, 0.45, 0.12);
  if (outer > 0) return [0, 0, 0, 0];

  // Warm obsidian body
  let r = 22;
  let g = 22;
  let b = 20;

  // Subtle hairline inner border
  const borderWidth = Math.max(0.022, 1.2 / size);
  if (outer > -borderWidth) {
    r = 62;
    g = 60;
    b = 54;
  }

  // Architectural warm-brass ring + center dot
  const dist = Math.hypot(nx, ny);
  const ringMid = 0.22;
  const ringHalf = size <= 16 ? 0.055 : 0.042;
  const dotR = size <= 16 ? 0.075 : 0.068;

  if (Math.abs(dist - ringMid) <= ringHalf || dist <= dotR) {
    r = 229;
    g = 169;
    b = 60;
  }

  return [r, g, b, 255];
}

function renderIconPng(size) {
  const samples = size <= 32 ? 4 : 3;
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
