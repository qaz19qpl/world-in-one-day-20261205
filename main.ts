// The World in One Day — Saturday 5 December 2026.
// A newspaper front page drawn entirely in code: no external images,
// no network, no randomness, no clock. Two runs write identical bytes.
//
// Stories verified against live reporting on 5 Dec 2026 (UTC early hours):
//  - Fort Hood: US Supreme Court refuses to halt Nidal Hasan's firing-squad
//    execution, set for 1pm CST Saturday — first US military execution
//    since 1961 (AP via Military Times; BBC, 5 Dec).
//  - Reko Diq: militants seize hostages, incl. foreign nationals, at
//    Barrick's copper-gold project in Balochistan; Balochistan's chief
//    minister confirms the attack on Saturday, rescue operation under
//    way, numbers unconfirmed (Reuters, 5 Dec).
//  - Bitcoin: slides below $50,000 to about $48,000, first time since
//    August 2024; crypto fear index at a record low amid AI/quantum
//    encryption fears after a US warning (WSJ; Decrypt, 5 Dec).
//  - Nvidia: Trump says "Nvidia could collapse without Jensen Huang"
//    amid a Senate hearing into AI chips smuggled into China (NDTV, 5 Dec).
//  - Chess: World Championship Game 9 — Gukesh vs Sindarov drawn in
//    41 moves; Sindarov keeps a two-point lead (The Hindu, 5 Dec).
//  - Cricket: Andhra and Baroda reach the Syed Mushtaq Ali Trophy final;
//    Suryakumar Yadav passes 10,000 T20 runs (Cricbuzz, 5 Dec).
//  - Also: Amarinder Singh rejoins Congress; Mamata Banerjee apologises
//    to Bengal voters (NDTV / Times of India, 5 Dec). 5 December is
//    World Soil Day and International Volunteer Day.

import * as fs from "node:fs";
import * as path from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
const PAPER: RGB = [247, 243, 232];
const CARD: RGB = [255, 253, 247];
const INK: RGB = [20, 20, 20];
const RED: RGB = [178, 38, 30];
const BLUE: RGB = [29, 78, 137];
const GOLD: RGB = [201, 162, 39];
const GREEN: RGB = [46, 110, 58];
const GREY: RGB = [112, 108, 96];
const LIGHT: RGB = [232, 226, 210];
const DARK: RGB = [30, 42, 56];
const WHITE: RGB = [255, 255, 255];

type RGB = [number, number, number];

// ---------------------------------------------------------------- canvas
const px = new Uint8Array(W * H * 3);
function fill(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}
function set(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) set(i, j, c);
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  rect(x, y, t, h, c);
}
function frame(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
  hline(x, y, w, c, t);
  hline(x, y + h - t, w, c, t);
  vline(x, y, h, c, t);
  vline(x + w - t, y, h, c, t);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) set(x, y, c);
}
function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++) {
      set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) set(x, y, c);
    }
  }
}

// ------------------------------------------------------- 5x7 bitmap font
// Each glyph: 7 rows, 5 bits, bit 4 = leftmost pixel. Hand-built.
const FONT: Record<string, number[]> = {
  A: [0b01110, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  B: [0b11110, 0b10001, 0b10001, 0b11110, 0b10001, 0b10001, 0b11110],
  C: [0b01110, 0b10001, 0b10000, 0b10000, 0b10000, 0b10001, 0b01110],
  D: [0b11110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b11110],
  E: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b11111],
  F: [0b11111, 0b10000, 0b10000, 0b11110, 0b10000, 0b10000, 0b10000],
  G: [0b01110, 0b10001, 0b10000, 0b10111, 0b10001, 0b10001, 0b01111],
  H: [0b10001, 0b10001, 0b10001, 0b11111, 0b10001, 0b10001, 0b10001],
  I: [0b01110, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  J: [0b00111, 0b00010, 0b00010, 0b00010, 0b00010, 0b10010, 0b01100],
  K: [0b10001, 0b10010, 0b10100, 0b11000, 0b10100, 0b10010, 0b10001],
  L: [0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b10000, 0b11111],
  M: [0b10001, 0b11011, 0b10101, 0b10101, 0b10001, 0b10001, 0b10001],
  N: [0b10001, 0b11001, 0b10101, 0b10011, 0b10001, 0b10001, 0b10001],
  O: [0b01110, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  P: [0b11110, 0b10001, 0b10001, 0b11110, 0b10000, 0b10000, 0b10000],
  Q: [0b01110, 0b10001, 0b10001, 0b10001, 0b10101, 0b10010, 0b01101],
  R: [0b11110, 0b10001, 0b10001, 0b11110, 0b10100, 0b10010, 0b10001],
  S: [0b01111, 0b10000, 0b10000, 0b01110, 0b00001, 0b00001, 0b11110],
  T: [0b11111, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0b00100],
  U: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01110],
  V: [0b10001, 0b10001, 0b10001, 0b10001, 0b10001, 0b01010, 0b00100],
  W: [0b10001, 0b10001, 0b10001, 0b10101, 0b10101, 0b11011, 0b10001],
  X: [0b10001, 0b10001, 0b01010, 0b00100, 0b01010, 0b10001, 0b10001],
  Y: [0b10001, 0b10001, 0b01010, 0b00100, 0b00100, 0b00100, 0b00100],
  Z: [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b10000, 0b11111],
  "0": [0b01110, 0b10001, 0b10011, 0b10101, 0b11001, 0b10001, 0b01110],
  "1": [0b00100, 0b01100, 0b00100, 0b00100, 0b00100, 0b00100, 0b01110],
  "2": [0b01110, 0b10001, 0b00001, 0b00110, 0b01000, 0b10000, 0b11111],
  "3": [0b11111, 0b00010, 0b00100, 0b00010, 0b00001, 0b10001, 0b01110],
  "4": [0b00010, 0b00110, 0b01010, 0b10010, 0b11111, 0b00010, 0b00010],
  "5": [0b11111, 0b10000, 0b11110, 0b00001, 0b00001, 0b10001, 0b01110],
  "6": [0b00110, 0b01000, 0b10000, 0b11110, 0b10001, 0b10001, 0b01110],
  "7": [0b11111, 0b00001, 0b00010, 0b00100, 0b01000, 0b01000, 0b01000],
  "8": [0b01110, 0b10001, 0b10001, 0b01110, 0b10001, 0b10001, 0b01110],
  "9": [0b01110, 0b10001, 0b10001, 0b01111, 0b00001, 0b00010, 0b01100],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0b01100, 0b01100],
  ",": [0, 0, 0, 0, 0b01100, 0b00100, 0b01000],
  ":": [0, 0b01100, 0b01100, 0, 0b01100, 0b01100, 0],
  ";": [0, 0b01100, 0b01100, 0, 0b01100, 0b00100, 0b01000],
  "!": [0b00100, 0b00100, 0b00100, 0b00100, 0b00100, 0, 0b00100],
  "?": [0b01110, 0b10001, 0b00001, 0b00110, 0b00100, 0, 0b00100],
  "'": [0b00100, 0b00100, 0b01000, 0, 0, 0, 0],
  '"': [0b01010, 0b01010, 0, 0, 0, 0, 0],
  "-": [0, 0, 0, 0b11111, 0, 0, 0],
  "—": [0, 0, 0, 0b11111, 0, 0, 0],
  "/": [0b00001, 0b00010, 0b00010, 0b00100, 0b01000, 0b01000, 0b10000],
  "(": [0b00010, 0b00100, 0b01000, 0b01000, 0b01000, 0b00100, 0b00010],
  ")": [0b01000, 0b00100, 0b00010, 0b00010, 0b00010, 0b00100, 0b01000],
  "%": [0b11001, 0b11010, 0b00010, 0b00100, 0b01000, 0b01011, 0b10011],
  $: [0b00100, 0b01111, 0b10100, 0b01110, 0b00101, 0b11110, 0b00100],
  "&": [0b01100, 0b10010, 0b10100, 0b01000, 0b10101, 0b10010, 0b01101],
  "+": [0, 0b00100, 0b00100, 0b11111, 0b00100, 0b00100, 0],
  "=": [0, 0, 0b11111, 0, 0b11111, 0, 0],
  "•": [0, 0, 0b01100, 0b01100, 0b01100, 0, 0],
  "#": [0b01010, 0b01010, 0b11111, 0b01010, 0b11111, 0b01010, 0b01010],
  "*": [0, 0b00100, 0b10101, 0b01110, 0b10101, 0b00100, 0],
  ">": [0b01000, 0b00100, 0b00010, 0b00001, 0b00010, 0b00100, 0b01000],
};

function glyph(ch: string): number[] {
  return FONT[ch] ?? FONT["?"];
}
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawChar(x: number, y: number, ch: string, scale: number, c: RGB): void {
  const g = glyph(ch);
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if ((g[r] >> (4 - col)) & 1) rect(x + col * scale, y + r * scale, scale, scale, c);
    }
  }
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let i = 0; i < up.length; i++) drawChar(x + i * 6 * scale, y, up[i], scale, c);
}
function drawTextCenter(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
// Greedy word wrap; returns lines (already upper-cased by drawText).
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur === "" ? w : cur + " " + w;
    if (textWidth(trial, scale) <= maxW) {
      cur = trial;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function paragraph(x: number, y: number, maxW: number, s: string, scale: number, c: RGB, lh: number): number {
  const lines = wrap(s, maxW, scale);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * lh, lines[i], scale, c);
  return y + lines.length * lh;
}

// ------------------------------------------------------------- illustrations
function drawFlag(x: number, y: number, w: number, h: number): void {
  // Simplified US flag: 7 stripes, blue canton, star dots.
  const stripe = Math.floor(h / 7);
  for (let i = 0; i < 7; i++) rect(x, y + i * stripe, w, stripe, i % 2 === 0 ? RED : WHITE);
  rect(x, y, Math.floor(w * 0.42), stripe * 4, BLUE);
  for (let r = 0; r < 3; r++)
    for (let cI = 0; cI < 5; cI++)
      disc(x + 8 + cI * 13, y + 7 + r * 9, 2, WHITE);
  frame(x, y, w, h, INK, 2);
}
function drawCourthouse(x: number, y: number, w: number, h: number): void {
  // Pediment + columns.
  tri(x, y + 26, x + w, y + 26, x + Math.floor(w / 2), y, INK);
  disc(x + Math.floor(w / 2), y + 12, 5, PAPER);
  const n = 4;
  const gap = Math.floor(w / n);
  for (let i = 0; i < n; i++) {
    const cx = x + Math.floor(gap / 2) + i * gap;
    rect(cx - 5, y + 30, 10, h - 44, INK);
    rect(cx - 8, y + 28, 16, 4, INK);
    rect(cx - 8, y + h - 16, 16, 4, INK);
  }
  rect(x, y + h - 12, w, 10, INK);
}
function drawMine(x: number, y: number, w: number, h: number): void {
  // Desert mountains + headframe tower.
  tri(x, y + h, x + Math.floor(w * 0.45), y + h, x + Math.floor(w * 0.2), y + 18, [150, 118, 84]);
  tri(x + Math.floor(w * 0.35), y + h, x + w, y + h, x + Math.floor(w * 0.72), y + 6, [120, 92, 62]);
  disc(x + w - 26, y + 22, 14, GOLD);
  const tx = x + Math.floor(w * 0.42);
  line(tx, y + h, tx - 16, y + 26, INK);
  line(tx, y + h, tx + 16, y + 26, INK);
  line(tx - 16, y + 26, tx + 16, y + 26, INK);
  line(tx - 11, y + 52, tx + 11, y + 52, INK);
  line(tx, y + 26, tx, y + h, INK);
  rect(x, y + h - 8, w, 8, [120, 92, 62]);
}
function drawBitcoin(x: number, y: number, w: number, h: number): void {
  // Falling chart + gold coin.
  const base = y + h - 22;
  line(x + 8, base, x + w - 8, base, INK);
  const pts: [number, number][] = [
    [x + 14, y + 10],
    [x + 52, y + 18],
    [x + 90, y + 14],
    [x + 128, y + 28],
    [x + 166, y + 24],
    [x + 204, y + 38],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], RED);
    line(pts[i][0], pts[i][1] + 1, pts[i + 1][0], pts[i + 1][1] + 1, RED);
  }
  // Arrow head at the end.
  line(pts[5][0], pts[5][1], pts[5][0] - 12, pts[5][1] - 2, RED);
  line(pts[5][0], pts[5][1], pts[5][0] - 2, pts[5][1] - 12, RED);
  const cx = x + w - 52;
  const cy = y + 30;
  disc(cx, cy, 26, GOLD);
  ring(cx, cy, 26, [140, 108, 20], 3);
  drawTextCenter(cx, cy - 11, "B", 3, [90, 66, 8]);
  drawText(x + 10, base + 6, "BELOW $50,000", 1, RED);
}
function drawChip(x: number, y: number, w: number, h: number): void {
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2);
  const s = 34;
  for (let i = 0; i < 4; i++) {
    rect(cx - s / 2 - 9, cy - s / 2 + 4 + i * 10, 9, 3, INK);
    rect(cx + s / 2, cy - s / 2 + 4 + i * 10, 9, 3, INK);
    rect(cx - s / 2 + 4 + i * 10, cy - s / 2 - 9, 3, 9, INK);
    rect(cx - s / 2 + 4 + i * 10, cy + s / 2, 3, 9, INK);
  }
  rect(cx - s / 2, cy - s / 2, s, s, DARK);
  frame(cx - s / 2, cy - s / 2, s, s, INK, 3);
  rect(cx - 11, cy - 11, 22, 22, BLUE);
  frame(cx - 11, cy - 11, 22, 22, INK, 2);
  drawTextCenter(cx, cy - 7, "AI", 2, WHITE);
}
function drawChess(x: number, y: number, w: number, h: number): void {
  const size = 8;
  const cell = Math.floor(Math.min(w, h) / size);
  const ox = x + Math.floor((w - cell * size) / 2);
  const oy = y + Math.floor((h - cell * size) / 2);
  for (let r = 0; r < size; r++)
    for (let cI = 0; cI < size; cI++)
      rect(ox + cI * cell, oy + r * cell, cell, cell, (r + cI) % 2 === 0 ? WHITE : INK);
  frame(ox, oy, cell * size, cell * size, INK, 2);
  // Two kings: white on a dark square, black on a light square.
  disc(ox + 2 * cell + Math.floor(cell / 2), oy + 5 * cell + Math.floor(cell / 2), Math.floor(cell / 2) - 2, WHITE);
  ring(ox + 2 * cell + Math.floor(cell / 2), oy + 5 * cell + Math.floor(cell / 2), Math.floor(cell / 2) - 2, INK, 2);
  disc(ox + 5 * cell + Math.floor(cell / 2), oy + 2 * cell + Math.floor(cell / 2), Math.floor(cell / 2) - 2, INK);
  ring(ox + 5 * cell + Math.floor(cell / 2), oy + 2 * cell + Math.floor(cell / 2), Math.floor(cell / 2) - 2, WHITE, 1);
}
function drawCricket(x: number, y: number, w: number, h: number): void {
  // Stumps, bat, ball.
  const bx = x + 30;
  const by = y + Math.floor(h / 2);
  for (let i = 0; i < 3; i++) rect(bx + i * 12, by - 34, 8, 68, GOLD);
  rect(bx - 2, by - 38, 42, 5, GOLD);
  disc(x + w - 46, by + 6, 12, RED);
  ring(x + w - 46, by + 6, 12, [120, 20, 16], 2);
  // Bat: handle + blade, leaning.
  line(x + w - 110, by - 52, x + w - 84, by + 34, INK);
  line(x + w - 104, by - 52, x + w - 78, by + 34, INK);
  rect(x + w - 112, by - 58, 10, 10, INK);
}

// ------------------------------------------------------------------ layout
function kicker(x: number, y: number, s: string): void {
  const w = textWidth(s, 1) + 16;
  rect(x, y, w, 20, RED);
  drawText(x + 8, y + 6, s, 1, WHITE);
}
function panel(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, CARD);
  frame(x, y, w, h, INK, 2);
}
function headline(x: number, y: number, maxW: number, s: string, scale: number): number {
  const lines = wrap(s, maxW, scale);
  for (let i = 0; i < lines.length; i++) drawText(x, y + i * (7 * scale + 6), lines[i], scale, INK);
  return y + lines.length * (7 * scale + 6);
}

function draw(): void {
  fill(PAPER);
  frame(8, 8, W - 16, H - 16, INK, 4);

  // ---- masthead
  drawTextCenter(512, 34, "THE WORLD IN ONE DAY", 5, INK);
  hline(48, 96, 928, INK, 2);
  drawTextCenter(512, 108, "SATURDAY 5 DECEMBER 2026", 2, RED);
  hline(48, 140, 928, RED, 3);
  drawTextCenter(512, 148, "", 1, INK);

  // ---- lead story: Fort Hood (full width)
  const LX = 24;
  const LY = 164;
  const LW = 976;
  const LH = 212;
  panel(LX, LY, LW, LH);
  kicker(LX + 16, LY + 14, "LEAD  •  UNITED STATES");
  const leadHeadY = headline(LX + 16, LY + 46, 640, "SUPREME COURT CLEARS WAY FOR FORT HOOD FIRING SQUAD", 3);
  paragraph(
    LX + 16,
    leadHeadY + 10,
    640,
    "Nidal Hasan, convicted of killing 13 at the Texas base in 2009, is set to die at 1pm CST on Saturday — the first US military execution since 1961. The justices refused his last appeal on Friday, with no noted dissents.",
    2,
    INK,
    20,
  );
  // Flag + courthouse illustration, right side.
  drawFlag(LX + 700, LY + 46, 260, 84);
  drawCourthouse(LX + 700, LY + 146, 260, 54);

  // ---- row 2: Reko Diq | Bitcoin
  const R2Y = 388;
  const R2H = 196;
  const CW = 480;
  // Reko Diq
  panel(LX, R2Y, CW, R2H);
  kicker(LX + 14, R2Y + 12, "PAKISTAN  •  BALOCHISTAN");
  const y1 = headline(LX + 14, R2Y + 42, CW - 28, "HOSTAGES SEIZED AT BARRICK'S REKO DIQ MINE", 2);
  paragraph(
    LX + 14,
    y1 + 6,
    CW - 28,
    "Militants attacked the copper-gold project's camp and took several people hostage, including foreign nationals. The chief minister confirmed it on Saturday; troops launched a rescue operation. Numbers held are unconfirmed.",
    1,
    INK,
    13,
  );
  drawMine(LX + 14, R2Y + 138, CW - 28, 48);
  // Bitcoin
  const RX = LX + 496;
  panel(RX, R2Y, CW, R2H);
  kicker(RX + 14, R2Y + 12, "MARKETS  •  CRYPTO");
  const y2 = headline(RX + 14, R2Y + 42, CW - 28, "BITCOIN SLIDES BELOW $50,000", 2);
  paragraph(
    RX + 14,
    y2 + 6,
    CW - 28,
    "The coin fell to about $48,000, its first trip under $50,000 since August 2024, as fears spread that AI could one day crack its encryption after a US warning. Crypto fear hit a record low.",
    1,
    INK,
    13,
  );
  drawBitcoin(RX + 14, R2Y + 122, CW - 28, 64);

  // ---- row 3: Nvidia | Chess
  const R3Y = 596;
  const R3H = 196;
  panel(LX, R3Y, CW, R3H);
  kicker(LX + 14, R3Y + 12, "TECH  •  ARTIFICIAL INTELLIGENCE");
  const y3 = headline(LX + 14, R3Y + 42, CW - 28, "TRUMP: NVIDIA COULD COLLAPSE WITHOUT HUANG", 2);
  paragraph(
    LX + 14,
    y3 + 6,
    CW - 28,
    "President Trump defended Nvidia chief Jensen Huang during a Senate hearing into AI chips said to have been smuggled into China. Trump said he saw nothing criminal.",
    1,
    INK,
    13,
  );
  drawChip(LX + 14, R3Y + 138, CW - 28, 50);
  panel(RX, R3Y, CW, R3H);
  kicker(RX + 14, R3Y + 12, "SPORT  •  CHESS");
  const y4 = headline(RX + 14, R3Y + 42, CW - 28, "GAME 9 DRAWN: SINDAROV KEEPS TWO-POINT LEAD", 2);
  paragraph(
    RX + 14,
    y4 + 6,
    CW - 28,
    "World champion Gukesh and challenger Javokhir Sindarov drew the ninth game of the World Championship in 41 moves. The Uzbek leads with the match past halfway.",
    1,
    INK,
    13,
  );
  drawChess(RX + 14, R3Y + 128, CW - 28, 58);

  // ---- row 4: cricket (full width)
  const R4Y = 804;
  const R4H = 112;
  panel(LX, R4Y, LW, R4H);
  kicker(LX + 16, R4Y + 12, "SPORT  •  CRICKET");
  const y5 = headline(LX + 16, R4Y + 42, 640, "ANDHRA AND BARODA REACH T20 FINAL", 2);
  paragraph(
    LX + 16,
    y5 + 6,
    640,
    "Andhra and Baroda won their Super League matches to set up the Syed Mushtaq Ali Trophy final. Suryakumar Yadav became the third Indian to 10,000 T20 runs.",
    1,
    INK,
    13,
  );
  drawCricket(LX + 700, R4Y + 14, 260, R4H - 28);

  // ---- footer ticker + sources
  hline(24, 932, 976, INK, 2);
  drawText(
    24,
    944,
    "ALSO TODAY: AMARINDER SINGH REJOINS CONGRESS  •  MAMATA BANERJEE APOLOGISES TO BENGAL VOTERS  •  WORLD SOIL DAY  •  INTERNATIONAL VOLUNTEER DAY",
    1,
    INK,
  );
  drawText(
    24,
    966,
    "SOURCES: AP  •  BBC  •  REUTERS  •  WSJ  •  DECRYPT  •  THE HINDU  •  CRICBUZZ  •  NDTV  —  EVENTS OF SATURDAY 5 DECEMBER 2026",
    1,
    GREY,
  );
  drawTextCenter(512, 988, "ONE DAY, ONE PAGE — THE WORLD IN ONE DAY", 1, GREY);
}

// --------------------------------------------------------------------- PNG
function crc32(buf: Buffer): number {
  let table = (crc32 as unknown as { t?: Int32Array }).t;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    (crc32 as unknown as { t?: Int32Array }).t = table;
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function main(): void {
  draw();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "entry.png");
  fs.writeFileSync(out, encodePNG());
}

main();
