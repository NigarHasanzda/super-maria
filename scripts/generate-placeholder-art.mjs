#!/usr/bin/env node
/**
 * Generates placeholder assets with zero dependencies:
 *   assets/sprites/hero.png   – 6×3 grid of 24×24 frames (idle 4, run 6, jump 4)
 *   assets/audio/sfx/*.wav    – tiny square-wave blips (jump, coin, star, hurt, win)
 *
 * Replace these with real art/audio later; keep the same grid layout
 * (or update src/game/sprites/heroSprite.ts) and nothing else changes.
 *
 * Run: npm run gen:art
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------- PNG writer
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
function encodePNG(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------- Sprite sheet
const FRAME = 24;
const COLS = 6;
const ROWS = 3;
const W = FRAME * COLS;
const H = FRAME * ROWS;
const px = Buffer.alloc(W * H * 4);

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C = {
  outline: hex('#16261A'),
  hood: hex('#4FA34A'),
  hoodLight: hex('#7CC85E'),
  leaf: hex('#A6DB6A'),
  skin: hex('#F2C9A0'),
  eye: hex('#16261A'),
  tunic: hex('#8B5A2B'),
  tunicLight: hex('#A8733D'),
  belt: hex('#3B2A1A'),
  pants: hex('#4A3B2A'),
  boot: hex('#2F2218'),
};

function makeFrame() {
  return Array.from({ length: FRAME }, () => new Array(FRAME).fill(null));
}
function rect(f, x, y, w, h, color) {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < FRAME && j < FRAME) f[j][i] = color;
}

/** Draws the hero facing right. `pose` tweaks limbs; `bob` shifts the upper body. */
function drawHero(pose) {
  const f = makeFrame();
  const { bob = 0, legs = [0, 0], legLift = [0, 0], arms = 'down', tuck = false } = pose;
  const b = bob;

  // Hood with leaf tip
  rect(f, 13, 1 + b, 2, 2, C.leaf);
  rect(f, 15, 2 + b, 1, 1, C.leaf);
  rect(f, 8, 3 + b, 8, 2, C.hood);
  rect(f, 7, 5 + b, 10, 6, C.hood);
  rect(f, 9, 3 + b, 3, 1, C.hoodLight);
  rect(f, 8, 5 + b, 2, 3, C.hoodLight);
  // Face
  rect(f, 11, 6 + b, 5, 5, C.skin);
  rect(f, 14, 7 + b, 1, 2, C.eye);
  // Tunic
  rect(f, 8, 11 + b, 8, 6, C.tunic);
  rect(f, 9, 11 + b, 2, 4, C.tunicLight);
  rect(f, 8, 15 + b, 8, 1, C.belt);

  // Arms
  if (arms === 'down') {
    rect(f, 7, 12 + b, 1, 4, C.skin);
    rect(f, 16, 12 + b, 1, 4, C.skin);
  } else if (arms === 'swingA') {
    rect(f, 6, 12 + b, 2, 2, C.skin);
    rect(f, 16, 13 + b, 2, 3, C.skin);
  } else if (arms === 'swingB') {
    rect(f, 6, 13 + b, 2, 3, C.skin);
    rect(f, 16, 12 + b, 2, 2, C.skin);
  } else if (arms === 'up') {
    rect(f, 6, 9 + b, 2, 3, C.skin);
    rect(f, 16, 9 + b, 2, 3, C.skin);
  }

  // Legs: offsets move each foot horizontally; lift raises it.
  const legTop = 17;
  const drawLeg = (baseX, dx, lift) => {
    const x = baseX + dx;
    const len = tuck ? 2 : 4 - lift;
    rect(f, x, legTop, 3, len, C.pants);
    rect(f, x, legTop + len, 3 + (dx >= 0 ? 1 : 0), 2, C.boot);
  };
  drawLeg(8, legs[0], legLift[0]);
  drawLeg(13, legs[1], legLift[1]);

  // Auto outline: any empty pixel touching a filled one.
  const out = makeFrame();
  for (let y = 0; y < FRAME; y++)
    for (let x = 0; x < FRAME; x++) {
      if (f[y][x]) {
        out[y][x] = f[y][x];
        continue;
      }
      const n = [f[y - 1]?.[x], f[y + 1]?.[x], f[y]?.[x - 1], f[y]?.[x + 1]];
      if (n.some(Boolean)) out[y][x] = C.outline;
    }
  return out;
}

const ANIMS = [
  // row 0: idle (4) – gentle breathing bob
  [{ bob: 0 }, { bob: 0 }, { bob: 1 }, { bob: 1 }],
  // row 1: run (6)
  [
    { legs: [-2, 2], arms: 'swingA', bob: 0 },
    { legs: [-1, 1], legLift: [0, 1], arms: 'swingA', bob: 1 },
    { legs: [0, 0], legLift: [1, 0], arms: 'down', bob: 0 },
    { legs: [2, -2], arms: 'swingB', bob: 0 },
    { legs: [1, -1], legLift: [1, 0], arms: 'swingB', bob: 1 },
    { legs: [0, 0], legLift: [0, 1], arms: 'down', bob: 0 },
  ],
  // row 2: jump (4) – takeoff, rise, apex, fall
  [
    { legs: [-1, 1], arms: 'down', bob: 1 },
    { legs: [-1, 1], legLift: [1, 1], arms: 'up', bob: 0 },
    { tuck: true, arms: 'up', bob: 0 },
    { legs: [-2, 2], legLift: [0, 1], arms: 'swingA', bob: 0 },
  ],
];

ANIMS.forEach((frames, row) =>
  frames.forEach((pose, col) => {
    const f = drawHero(pose);
    for (let y = 0; y < FRAME; y++)
      for (let x = 0; x < FRAME; x++) {
        const c = f[y][x];
        if (!c) continue;
        const i = ((row * FRAME + y) * W + col * FRAME + x) * 4;
        px[i] = c[0];
        px[i + 1] = c[1];
        px[i + 2] = c[2];
        px[i + 3] = 255;
      }
  }),
);

const spritePath = join(root, 'assets/sprites/hero.png');
mkdirSync(dirname(spritePath), { recursive: true });
writeFileSync(spritePath, encodePNG(W, H, px));
console.log(`wrote ${spritePath} (${W}×${H}, frame ${FRAME}px)`);

// ------------------------------------------- Menu background (placeholder)
// Only written if missing: drop your real art at this path to replace it.
const bgPath = join(root, 'assets/backgrounds/menu-forest.png');
if (!existsSync(bgPath)) {
  const BW = 320;
  const BH = 180;
  const bg = Buffer.alloc(BW * BH * 4);
  const sky0 = hex('#9ED9C3');
  const sky1 = hex('#DDF1D2');
  const layers = [
    { c: hex('#7FB58A'), base: 0.62, amp: 0.06, freq: 2.1 },
    { c: hex('#4F8D5E'), base: 0.72, amp: 0.05, freq: 3.7 },
    { c: hex('#2F6844'), base: 0.82, amp: 0.04, freq: 6.3 },
    { c: hex('#5DB04F'), base: 0.9, amp: 0.0, freq: 1 },
  ];
  for (let y = 0; y < BH; y++)
    for (let x = 0; x < BW; x++) {
      const t = y / BH;
      let c = sky0.map((v, i) => Math.round(v + (sky1[i] - v) * t));
      for (const l of layers) {
        const h = l.base + Math.sin((x / BW) * Math.PI * l.freq) * l.amp;
        if (t > h) c = l.c;
      }
      const i = (y * BW + x) * 4;
      bg[i] = c[0];
      bg[i + 1] = c[1];
      bg[i + 2] = c[2];
      bg[i + 3] = 255;
    }
  mkdirSync(dirname(bgPath), { recursive: true });
  writeFileSync(bgPath, encodePNG(BW, BH, bg));
  console.log(`wrote placeholder ${bgPath}`);
}

// --------------------------------------------------------------------- SFX
const RATE = 22050;
function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767 * 0.35, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}
/** Sequence of [freqStart, freqEnd, seconds] square-wave notes with decay. */
function blip(notes) {
  const out = [];
  let phase = 0;
  for (const [f0, f1, dur] of notes) {
    const n = Math.floor(RATE * dur);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      phase += (f0 + (f1 - f0) * t) / RATE;
      out.push((phase % 1 < 0.5 ? 1 : -1) * (1 - t) ** 1.5);
    }
  }
  return out;
}
const SFX = {
  jump: [[300, 620, 0.12]],
  coin: [[988, 988, 0.05], [1319, 1319, 0.12]],
  star: [[784, 784, 0.06], [988, 988, 0.06], [1175, 1175, 0.06], [1568, 1568, 0.16]],
  hurt: [[400, 120, 0.25]],
  win: [[523, 523, 0.1], [659, 659, 0.1], [784, 784, 0.1], [1047, 1047, 0.3]],
};
const sfxDir = join(root, 'assets/audio/sfx');
mkdirSync(sfxDir, { recursive: true });
for (const [name, notes] of Object.entries(SFX)) {
  writeFileSync(join(sfxDir, `${name}.wav`), wav(blip(notes)));
}
console.log(`wrote ${Object.keys(SFX).length} sfx to ${sfxDir}`);
