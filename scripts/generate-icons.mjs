#!/usr/bin/env node
// `npm run icons` — draws the PWA icons (desert sun + road) with a dependency-free PNG encoder.
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const C = { bg: hex('#122b2c'), sun: hex('#edc18b'), ground: hex('#b86a49'), road: hex('#192c30'), dash: hex('#f4e9d8') };

/** Colour at unit coords (u, v). `pad` shrinks the art toward the centre (maskable safe zone). */
function paint(u, v, pad) {
  const x = 0.5 + (u - 0.5) / (1 - 2 * pad), y = 0.5 + (v - 0.5) / (1 - 2 * pad);
  const horizon = 0.6;
  if (y >= horizon) {
    const t = (y - horizon) / (1 - horizon);           // 0 at horizon → 1 at bottom
    const half = 0.02 + t * 0.24;                       // road widens toward the viewer
    if (Math.abs(x - 0.5) < half) {
      const dash = Math.abs(x - 0.5) < 0.006 + t * 0.018 && Math.floor(t * 7) % 2 === 0;
      return dash ? C.dash : C.road;
    }
    return C.ground;
  }
  if ((x - 0.5) ** 2 + (y - 0.42) ** 2 < 0.17 ** 2) return C.sun;
  return C.bg;
}

function png(size, pad = 0) {
  const ss = 4, raw = Buffer.alloc(size * (size * 3 + 1));
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0; // filter: none
    for (let px = 0; px < size; px++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const c = paint((px + (sx + .5) / ss) / size, (py + (sy + .5) / ss) / size, pad);
        acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
      }
      const o = py * (size * 3 + 1) + 1 + px * 3;
      for (let k = 0; k < 3; k++) raw[o + k] = Math.round(acc[k] / (ss * ss));
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', png(192));
writeFileSync('public/icons/icon-512.png', png(512));
writeFileSync('public/icons/maskable-512.png', png(512, 0.1));
writeFileSync('public/icons/apple-touch-icon.png', png(180, 0.06));
console.log('Icons written to public/icons/');
