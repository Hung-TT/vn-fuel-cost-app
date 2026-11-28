import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = path.resolve(__dirname, '../public/icons');

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([signature, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function sdRoundedRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
}

function blendPixel(buf, idx, r, g, b, alpha) {
  if (alpha <= 0) return;
  const a = Math.min(1, alpha);
  const inv = 1 - a;
  buf[idx] = Math.round(r * a + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * a + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * a + buf[idx + 2] * inv);
  buf[idx + 3] = 255;
}

function renderIcon(size, { maskable = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.78 : 1.0;
  const aa = 1.5 / size;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const nx = (x + 0.5) / size;
      const ny = (y + 0.5) / size;

      // Deep ocean blue gradient background (#0b2d4d -> #1565a8)
      const t = (nx + ny) * 0.5;
      const bgR = Math.round(11 + (21 - 11) * t);
      const bgG = Math.round(45 + (101 - 45) * t);
      const bgB = Math.round(77 + (168 - 77) * t);

      if (maskable) {
        rgba[idx] = bgR;
        rgba[idx + 1] = bgG;
        rgba[idx + 2] = bgB;
        rgba[idx + 3] = 255;
      } else {
        const bgDist = sdRoundedRect(nx, ny, 0.5, 0.5, 0.5, 0.5, 0.22);
        const bgAlpha = Math.max(0, Math.min(1, 0.5 - bgDist / aa));
        rgba[idx] = bgR;
        rgba[idx + 1] = bgG;
        rgba[idx + 2] = bgB;
        rgba[idx + 3] = Math.round(bgAlpha * 255);
      }

      // Map into normalized 512-space centered around (0.5, 0.5)
      const sx = (nx - 0.5) / scale + 0.5;
      const sy = (ny - 0.5) / scale + 0.5;

      // Pump body (white)
      const bodyDist = sdRoundedRect(sx, sy, 0.433, 0.492, 0.168, 0.281, 0.055);
      blendPixel(rgba, idx, 255, 255, 255, 0.5 - bodyDist / aa);

      // Base bar (slate-200)
      const baseDist = sdRoundedRect(sx, sy, 0.433, 0.777, 0.207, 0.027, 0.027);
      blendPixel(rgba, idx, 226, 232, 240, 0.5 - baseDist / aa);

      // Pump display screen (primary blue)
      const screenDist = sdRoundedRect(sx, sy, 0.433, 0.352, 0.113, 0.082, 0.027);
      blendPixel(rgba, idx, 15, 76, 129, 0.5 - screenDist / aa);

      // Amber fuel droplet inside screen
      const dx = sx - 0.433;
      const dy = sy - 0.365;
      const dropDist = Math.hypot(dx, dy * 0.88) - 0.042;
      const tipDist = sdRoundedRect(sx, sy + (sx - 0.433) * 0, 0.433, 0.328, 0.022 * Math.max(0, 1 - (0.35 - sy) * 8), 0.028, 0.01);
      const droplet = Math.min(dropDist, Math.max(tipDist, sy - 0.36));
      blendPixel(rgba, idx, 245, 158, 11, 0.5 - droplet / aa);

      // Pump nozzle hose & handle (amber)
      const hoseVert = sdRoundedRect(sx, sy, 0.695, 0.535, 0.022, 0.165, 0.022);
      const hoseTop = sdRoundedRect(sx, sy, 0.648, 0.39, 0.055, 0.022, 0.022);
      const hoseBottom = sdRoundedRect(sx, sy, 0.738, 0.68, 0.064, 0.022, 0.022);
      const hoseRight = sdRoundedRect(sx, sy, 0.781, 0.52, 0.022, 0.18, 0.022);
      const nozzle = sdRoundedRect(sx, sy, 0.752, 0.312, 0.037, 0.052, 0.02);
      const hoseUnion = Math.min(hoseVert, hoseTop, hoseBottom, hoseRight, nozzle);
      blendPixel(rgba, idx, 245, 158, 11, 0.5 - hoseUnion / aa);
    }
  }

  return encodePng(size, size, rgba);
}

await mkdir(ICONS_DIR, { recursive: true });
await Promise.all([
  writeFile(path.join(ICONS_DIR, 'icon-192.png'), renderIcon(192)),
  writeFile(path.join(ICONS_DIR, 'icon-512.png'), renderIcon(512)),
  writeFile(path.join(ICONS_DIR, 'icon-maskable-512.png'), renderIcon(512, { maskable: true }))
]);
console.log('Generated PNG icons in public/icons/');
