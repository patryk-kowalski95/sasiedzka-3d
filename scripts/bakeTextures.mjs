#!/usr/bin/env node
/**
 * Build-time procedural texture pre-baker for Sąsiedzka 3D.
 *
 * Executes the exact deterministic HTML5 Canvas 2D generators once inside
 * headless Chromium (Chrome / Edge) and encodes all 51 diffuse, bump, and
 * roughness maps as static WebP assets under `public/textures/*.webp`.
 *
 * Usage:
 *   node scripts/bakeTextures.mjs
 *   CHROME_PATH=/path/to/chrome node scripts/bakeTextures.mjs
 */

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'public', 'textures');

const COLOR_QUALITY = 0.88;
const DATA_QUALITY = 0.92; // Higher quality for bump & roughness maps

function findChromiumBinary() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH;
  }
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      ]
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        ]
      : [
          '/usr/bin/google-chrome',
          '/usr/bin/google-chrome-stable',
          '/usr/bin/chromium',
          '/usr/bin/chromium-browser',
          '/snap/bin/chromium',
        ];

  for (const bin of candidates) {
    if (bin && fs.existsSync(bin)) return bin;
  }
  throw new Error(
    'Could not find Chrome/Chromium/Edge binary. Set CHROME_PATH environment variable to a Chromium executable.'
  );
}

// Browser-side HTML page executing the exact procedural Canvas 2D generators
const BAKER_HTML = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Texture Baker</title></head>
<body>
<script>
(async function bakeAll() {
  const t0 = performance.now();

  // Seeded PRNG for deterministic procedural textures
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // 1. True 45-deg Oak Herringbone Parquet (diffuse + bump + roughness)
  function createHerringboneCanvases() {
    const size = 1024;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const rghC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rctx = rghC.getContext('2d');

    ctx.fillStyle = '#9c8062';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#787878';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = '#a8a8a8';
    rctx.fillRect(0, 0, size, size);

    const k = 5;
    const numChainsX = 2;
    const numRowsY = 10;
    const a = size / (2 * k * numChainsX);
    const plankW = a * Math.SQRT2;
    const plankL = k * plankW;
    const inset = 0.85;

    const drawPlank = (ox, oy, angleRad, wm, wc, orient) => {
      const ca = Math.cos(angleRad);
      const sa = Math.sin(angleRad);
      const x1 = ox + plankL * ca;
      const y1 = oy + plankL * sa;
      const x2 = ox - plankW * sa;
      const y2 = oy + plankW * ca;
      const x3 = x1 - plankW * sa;
      const y3 = y1 + plankW * ca;
      if (
        Math.max(ox, x1, x2, x3) < -2 || Math.min(ox, x1, x2, x3) > size + 2 ||
        Math.max(oy, y1, y2, y3) < -2 || Math.min(oy, y1, y2, y3) > size + 2
      ) {
        return;
      }

      const seed = ((wm * 73856093) ^ (wc * 19349663) ^ (orient * 83492791) ^ 0x5f3759df) >>> 0;
      const prand = mulberry32(seed);

      const dirShift = orient === 0 ? 4.0 : -4.0;
      const tone = (prand() - 0.5) * 20;
      const warmShift = (prand() - 0.5) * 6;
      const baseR = Math.min(224, Math.max(122, 174 + tone + dirShift + warmShift * 0.5));
      const baseG = Math.min(198, Math.max(98, 142 + tone * 0.86 + dirShift * 0.86 + warmShift * 0.15));
      const baseB = Math.min(166, Math.max(74, 108 + tone * 0.72 + dirShift * 0.72 - warmShift * 0.35));

      const pw = plankL - inset * 2;
      const ph = plankW - inset * 2;

      // A. COLOR
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(angleRad);

      const endDelta = (prand() - 0.5) * 14;
      const baseGrad = ctx.createLinearGradient(inset, 0, inset + pw, 0);
      baseGrad.addColorStop(0, \`rgb(\${(baseR + endDelta) | 0},\${(baseG + endDelta * 0.85) | 0},\${(baseB + endDelta * 0.7) | 0})\`);
      baseGrad.addColorStop(0.5, \`rgb(\${baseR | 0},\${baseG | 0},\${baseB | 0})\`);
      baseGrad.addColorStop(1, \`rgb(\${(baseR - endDelta) | 0},\${(baseG - endDelta * 0.85) | 0},\${(baseB - endDelta * 0.7) | 0})\`);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(inset, inset, pw, ph);

      ctx.beginPath();
      ctx.rect(inset, inset, pw, ph);
      ctx.clip();

      for (let s = 0; s < 6; s++) {
        const sy = inset + prand() * ph;
        const sh = 4 + prand() * 14;
        const darkBand = prand() > 0.45;
        ctx.fillStyle = darkBand
          ? \`rgba(102, 76, 48, \${0.04 + prand() * 0.06})\`
          : \`rgba(226, 206, 174, \${0.04 + prand() * 0.05})\`;
        ctx.fillRect(inset, sy - sh * 0.5, pw, sh);
      }

      const waveFreq = 0.8 + prand() * 1.4;
      const wavePhase = prand() * Math.PI * 2;
      const waveAmp = 2.0 + prand() * 5.5;
      const numFibers = 18;
      for (let f = 0; f < numFibers; f++) {
        const y0 = inset + ((f + prand() * 0.8) / numFibers) * ph;
        const isDark = prand() > 0.25;
        ctx.strokeStyle = isDark
          ? \`rgba(88, 64, 38, \${0.09 + prand() * 0.14})\`
          : \`rgba(224, 204, 172, \${0.06 + prand() * 0.09})\`;
        ctx.lineWidth = 0.7 + prand() * 1.3;
        ctx.beginPath();
        const segs = 6;
        for (let j = 0; j <= segs; j++) {
          const t = j / segs;
          const gx = inset + t * pw;
          const gy = y0 + Math.sin(t * Math.PI * waveFreq + wavePhase + f * 0.22) * waveAmp;
          if (j === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();
      }

      if (prand() < 0.35) {
        const kx = inset + (0.2 + prand() * 0.6) * pw;
        const ky = inset + (0.22 + prand() * 0.56) * ph;
        const krx = 7 + prand() * 10;
        const kry = 2.2 + prand() * 3.2;
        ctx.strokeStyle = 'rgba(84, 58, 34, 0.22)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(kx, ky, krx * 1.7, kry * 1.6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(78, 54, 32, 0.32)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, krx * 0.55, kry * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let p = 0; p < 28; p++) {
        const px = inset + prand() * pw;
        const py = inset + prand() * ph;
        const pl = 4 + prand() * 10;
        ctx.fillStyle = \`rgba(74, 52, 30, \${0.10 + prand() * 0.12})\`;
        ctx.fillRect(px, py, pl, 1);
      }

      ctx.strokeStyle = 'rgba(246, 232, 208, 0.12)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(inset + 0.5, inset + ph - 0.5);
      ctx.lineTo(inset + 0.5, inset + 0.5);
      ctx.lineTo(inset + pw - 0.5, inset + 0.5);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(92, 70, 48, 0.16)';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(inset + 0.4, inset + 0.4, pw - 0.8, ph - 0.8);
      ctx.restore();

      // B. BUMP
      bctx.save();
      bctx.translate(ox, oy);
      bctx.rotate(angleRad);
      const bumpBase = (212 + (prand() - 0.5) * 14) | 0;
      bctx.fillStyle = \`rgb(\${bumpBase},\${bumpBase},\${bumpBase})\`;
      bctx.fillRect(inset, inset, pw, ph);

      bctx.beginPath();
      bctx.rect(inset, inset, pw, ph);
      bctx.clip();
      for (let f = 0; f < 10; f++) {
        const fy = inset + prand() * ph;
        bctx.strokeStyle = prand() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(110,110,110,0.09)';
        bctx.lineWidth = 1.1;
        bctx.beginPath();
        bctx.moveTo(inset, fy);
        bctx.lineTo(inset + pw, fy + (prand() - 0.5) * 4);
        bctx.stroke();
      }
      bctx.strokeStyle = '#bcbcbc';
      bctx.lineWidth = 2.0;
      bctx.strokeRect(inset + 0.8, inset + 0.8, pw - 1.6, ph - 1.6);
      bctx.strokeStyle = '#8a8a8a';
      bctx.lineWidth = 1.0;
      bctx.strokeRect(inset + 0.2, inset + 0.2, pw - 0.4, ph - 0.4);
      bctx.restore();

      // C. ROUGHNESS
      rctx.save();
      rctx.translate(ox, oy);
      rctx.rotate(angleRad);
      const rghVal = Math.min(133, Math.max(97, (114 + (orient === 0 ? -6 : 6) + (prand() - 0.5) * 14) | 0));
      rctx.fillStyle = \`rgb(\${rghVal},\${rghVal},\${rghVal})\`;
      rctx.fillRect(inset, inset, pw, ph);

      rctx.beginPath();
      rctx.rect(inset, inset, pw, ph);
      rctx.clip();
      for (let f = 0; f < 8; f++) {
        const fy = inset + prand() * ph;
        rctx.strokeStyle = 'rgba(155,155,155,0.18)';
        rctx.lineWidth = 1.0;
        rctx.beginPath();
        rctx.moveTo(inset, fy);
        rctx.lineTo(inset + pw, fy + (prand() - 0.5) * 3);
        rctx.stroke();
      }
      rctx.strokeStyle = '#9c9c9c';
      rctx.lineWidth = 1.2;
      rctx.strokeRect(inset + 0.4, inset + 0.4, pw - 0.8, ph - 0.8);
      rctx.restore();
    };

    for (let m = -1; m <= numChainsX + 1; m++) {
      const wm = ((m % numChainsX) + numChainsX) % numChainsX;
      for (let c = -4; c <= numRowsY + 2; c++) {
        const wc = ((c % numRowsY) + numRowsY) % numRowsY;
        const hx = 2 * m * k * a;
        const hy = 2 * c * a;
        drawPlank(hx, hy, Math.PI / 4, wm, wc, 0);
        drawPlank(hx, hy + 2 * a, (3 * Math.PI) / 4, wm, wc, 1);
      }
    }

    return { map: colC, bump: bmpC, rough: rghC };
  }

  // 2. Wood Grain Veneer
  function createWoodCanvases(baseRgb, grainRgb, seed = 202) {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const rghC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rctx = rghC.getContext('2d');
    const rand = mulberry32(seed);

    ctx.fillStyle = \`rgb(\${baseRgb.join(',')})\`;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, size, size);
    rctx.fillStyle = 'rgb(142,142,142)';
    rctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 16; i++) {
      const x = rand() * size;
      const w = 18 + rand() * 44;
      const lighter = rand() > 0.5;
      ctx.fillStyle = lighter
        ? \`rgba(255, 246, 234, \${0.02 + rand() * 0.035})\`
        : \`rgba(\${grainRgb.join(',')}, \${0.03 + rand() * 0.05})\`;
      ctx.fillRect(x, 0, w, size);
      const rv = lighter ? 124 + ((rand() * 14) | 0) : 146 + ((rand() * 16) | 0);
      rctx.fillStyle = \`rgba(\${rv},\${rv},\${rv}, 0.55)\`;
      rctx.fillRect(x, 0, w, size);
    }

    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const w = 0.8 + rand() * 3.0;
      const a = 0.04 + rand() * 0.11;
      ctx.fillStyle = \`rgba(\${grainRgb.join(',')}, \${a})\`;
      ctx.fillRect(x, 0, w, size);
      bctx.fillStyle = \`rgba(110,110,110, \${0.08 + rand() * 0.12})\`;
      bctx.fillRect(x, 0, w * 0.7, size);
      rctx.fillStyle = \`rgba(162,162,162, \${0.14 + rand() * 0.18})\`;
      rctx.fillRect(x, 0, w, size);
    }

    for (let i = 0; i < 60; i++) {
      const x0 = rand() * size;
      const c1 = x0 + (rand() - 0.5) * 16;
      const c2 = x0 + (rand() - 0.5) * 16;
      const x1 = x0 + (rand() - 0.5) * 8;
      const lw = 0.9 + rand() * 1.4;
      ctx.strokeStyle = \`rgba(\${grainRgb.join(',')}, \${0.07 + rand() * 0.10})\`;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.bezierCurveTo(c1, 170, c2, 340, x1, size);
      ctx.stroke();

      bctx.strokeStyle = \`rgba(90,90,90, \${0.14 + rand() * 0.14})\`;
      bctx.lineWidth = lw * 0.85;
      bctx.beginPath();
      bctx.moveTo(x0, 0);
      bctx.bezierCurveTo(c1, 170, c2, 340, x1, size);
      bctx.stroke();
    }

    for (let p = 0; p < 550; p++) {
      const px = rand() * size;
      const py = rand() * size;
      const pl = 4 + rand() * 14;
      ctx.fillStyle = \`rgba(\${grainRgb.join(',')}, \${0.08 + rand() * 0.10})\`;
      ctx.fillRect(px, py, 1.1, pl);
      bctx.fillStyle = \`rgba(56,56,56, \${0.26 + rand() * 0.24})\`;
      bctx.fillRect(px, py, 1.1, pl);
      rctx.fillStyle = 'rgba(164,164,164, 0.35)';
      rctx.fillRect(px, py, 1.2, pl);
    }

    return { map: colC, bump: bmpC, rough: rghC };
  }

  // 3. Terrazzo
  function createTerrazzoCanvas(bgHex, chipColors, density = 420, maxRadius = 11, seed = 303, opts = {}) {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    const rand = mulberry32(seed);
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = \`rgba(110,108,102,\${0.03 + rand() * 0.06})\`;
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }

    const drawChip = (cx, cy, r, color) => {
      const sides = 4 + ((rand() * 4) | 0);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let s = 0; s < sides; s++) {
        const ang = (s / sides) * Math.PI * 2 + rand() * 0.45;
        const rr = r * (0.55 + rand() * 0.62);
        const px = cx + Math.cos(ang) * rr;
        const py = cy + Math.sin(ang) * rr;
        if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    if (opts.largeChips) {
      const { count = 40, minR = 12, maxR = 20, colors = chipColors } = opts.largeChips;
      for (let i = 0; i < count; i++) {
        const cx = rand() * 512;
        const cy = rand() * 512;
        const r = minR + rand() * (maxR - minR);
        drawChip(cx, cy, r, colors[(rand() * colors.length) | 0]);
      }
    }

    const minR = opts.minRadius ?? 2;
    for (let i = 0; i < density; i++) {
      const cx = rand() * 512;
      const cy = rand() * 512;
      const r = minR + rand() * Math.max(1, maxRadius - minR);
      drawChip(cx, cy, r, chipColors[(rand() * chipColors.length) | 0]);
    }

    if (opts.accentFlecks) {
      const { count = 24, minR: fMin = 2, maxR: fMax = 6, colors = ['#8b9682'] } = opts.accentFlecks;
      for (let i = 0; i < count; i++) {
        drawChip(rand() * 512, rand() * 512, fMin + rand() * (fMax - fMin), colors[(rand() * colors.length) | 0]);
      }
    }

    const groutWidth = opts.groutWidth ?? 2;
    if (groutWidth > 0 && opts.groutColor !== 'rgba(0,0,0,0)') {
      ctx.strokeStyle = opts.groutColor || 'rgba(130, 128, 122, 0.22)';
      ctx.lineWidth = groutWidth;
      ctx.strokeRect(1, 1, 510, 510);
    }

    return c;
  }

  // 4. Vertical Zellige / Subway Ceramic Tiles
  function createVerticalTileCanvases(baseHsl, groutColor, cols = 10, rows = 4, seed = 404, pill = false, opts = {}) {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');

    ctx.fillStyle = groutColor;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#303030';
    bctx.fillRect(0, 0, size, size);

    const w = size / cols;
    const h = size / rows;
    const gap = opts.gap ?? (pill ? 1.4 : 2.2);
    const stagger = Boolean(opts.stagger);

    for (let c = 0; c < cols; c++) {
      const yOff = stagger && (c % 2 === 1) ? h * 0.5 : 0;
      const rStart = stagger ? -1 : 0;
      for (let r = rStart; r < rows + (stagger ? 1 : 0); r++) {
        const wr = ((r % rows) + rows) % rows;
        const prand = mulberry32(((c * 73856093) ^ (wr * 19349663) ^ (seed * 83492791)) >>> 0);
        const x = c * w + gap * 0.5;
        const y = r * h + yOff + gap * 0.5;
        const tw = w - gap;
        const th = h - gap;
        const dl = (prand() - 0.5) * (pill ? 2.4 : 7.5);
        const dh = (prand() - 0.5) * (pill ? 2.0 : 5.0);
        ctx.fillStyle = \`hsl(\${baseHsl[0] + dh}, \${baseHsl[1]}%, \${Math.min(98, baseHsl[2] + dl)}%)\`;

        const rad = pill ? tw * 0.48 : 1.8;
        const drawShape = (g) => {
          g.beginPath();
          g.roundRect(x, y, tw, th, rad);
          g.fill();
        };
        drawShape(ctx);

        const grad = ctx.createLinearGradient(x, y, x + tw, y + th);
        grad.addColorStop(0, pill ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.14)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0)');
        grad.addColorStop(1, pill ? 'rgba(0,0,0,0.04)' : 'rgba(0,0,0,0.08)');
        ctx.fillStyle = grad;
        drawShape(ctx);

        bctx.fillStyle = '#ececec';
        drawShape(bctx);
      }
    }

    return { map: colC, bump: bmpC };
  }

  // 5. Equipe Wave Moody Blue
  function createWaveTileCanvases() {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');

    const cols = 8;
    const rows = 8;
    const colW = size / cols;
    const rowH = size / rows;
    const R = colW * 0.5;

    ctx.fillStyle = 'hsl(104, 8%, 56%)';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, size, size);

    for (let r = -1; r <= rows + 1; r++) {
      for (let pass = 0; pass < 2; pass++) {
        for (let c = -1; c <= cols + 1; c++) {
          if ((((c % 2) + 2) % 2) !== pass) continue;
          const wc = ((c % cols) + cols) % cols;
          const wr = ((r % rows) + rows) % rows;
          const prand = mulberry32(((wc * 92821) ^ (wr * 68917) ^ 0x45d9f3b) >>> 0);

          const cx = (c + 0.5) * colW;
          const yArch = r * rowH + (pass === 1 ? rowH * 0.5 : 0);
          const dl = (prand() - 0.5) * 4.5;
          const dh = (prand() - 0.5) * 3.0;

          const traceScale = (g) => {
            g.beginPath();
            g.arc(cx, yArch + R, R, Math.PI, 0, false);
            g.lineTo(cx + R, yArch + R + rowH);
            g.lineTo(cx - R, yArch + R + rowH);
            g.closePath();
          };

          traceScale(ctx);
          ctx.fillStyle = \`hsl(\${104 + dh}, 8%, \${56 + dl}%)\`;
          ctx.fill();

          const shade = ctx.createRadialGradient(cx, yArch + R * 0.65, R * 0.1, cx, yArch + R * 1.15, R * 1.25);
          shade.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
          shade.addColorStop(0.65, 'rgba(255, 255, 255, 0.0)');
          shade.addColorStop(1, 'rgba(42, 48, 40, 0.11)');
          ctx.fillStyle = shade;
          ctx.fill();

          ctx.strokeStyle = '#62695e';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, yArch + R, R - 0.6, Math.PI, 0, false);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx - R + 0.5, yArch + R);
          ctx.lineTo(cx - R + 0.5, yArch + R + rowH * 0.55);
          ctx.moveTo(cx + R - 0.5, yArch + R);
          ctx.lineTo(cx + R - 0.5, yArch + R + rowH * 0.55);
          ctx.stroke();

          traceScale(bctx);
          const bGrad = bctx.createRadialGradient(cx, yArch + R * 0.8, R * 0.1, cx, yArch + R, R);
          bGrad.addColorStop(0, '#ededed');
          bGrad.addColorStop(1, '#c0c0c0');
          bctx.fillStyle = bGrad;
          bctx.fill();

          bctx.strokeStyle = '#484848';
          bctx.lineWidth = 2.2;
          bctx.beginPath();
          bctx.arc(cx, yArch + R, R - 0.6, Math.PI, 0, false);
          bctx.stroke();
        }
      }
    }

    return { map: colC, bump: bmpC };
  }

  // 6. Equipe Kasbah Octagon
  function createKasbahCanvas() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const rand = mulberry32(606);
    ctx.fillStyle = '#c4beb2';
    ctx.fillRect(0, 0, size, size);

    const n = 8;
    const cell = size / n;
    for (let r = 0; r < n; r++) {
      for (let col = 0; col < n; col++) {
        const x = col * cell;
        const y = r * cell;
        const cut = cell * 0.22;
        const v = 1 + (rand() - 0.5) * 0.08;
        const rr = Math.min(250, Math.round(234 * v));
        const gg = Math.min(244, Math.round(227 * v));
        const bb = Math.min(232, Math.round(212 * v));
        ctx.fillStyle = \`rgb(\${rr},\${gg},\${bb})\`;
        ctx.beginPath();
        ctx.moveTo(x + cut, y + 1);
        ctx.lineTo(x + cell - cut, y + 1);
        ctx.lineTo(x + cell - 1, y + cut);
        ctx.lineTo(x + cell - 1, y + cell - cut);
        ctx.lineTo(x + cell - cut, y + cell - 1);
        ctx.lineTo(x + cut, y + cell - 1);
        ctx.lineTo(x + 1, y + cell - cut);
        ctx.lineTo(x + 1, y + cut);
        ctx.closePath();
        ctx.fill();
      }
    }
    for (let r = 0; r <= n; r++) {
      for (let col = 0; col <= n; col++) {
        const cx = col * cell;
        const cy = r * cell;
        const d = cell * 0.20;
        ctx.fillStyle = '#7d8348';
        ctx.beginPath();
        ctx.moveTo(cx, cy - d);
        ctx.lineTo(cx + d, cy);
        ctx.lineTo(cx, cy + d);
        ctx.lineTo(cx - d, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
    return c;
  }

  // 7. WOW Tesserae Play All Mar
  function createTesseraeFloorCanvases() {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rand = mulberry32(7071);

    ctx.fillStyle = '#c8c3b8';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#4a4a4a';
    bctx.fillRect(0, 0, size, size);

    const n = 12;
    const s = size / n;
    const stonePalette = ['#e0dcd3', '#d0cbc0', '#c2bdb1', '#b8b3a7'];

    for (let r = 0; r < n; r++) {
      const lr = r % 6;
      for (let col = 0; col < n; col++) {
        const lc = col % 6;
        const isDot = (lr === 2 || lr === 3) && (lc === 2 || lc === 3);
        ctx.fillStyle = isDot
          ? '#4c524f'
          : stonePalette[(rand() * stonePalette.length) | 0];
        ctx.fillRect(col * s + 1.4, r * s + 1.4, s - 2.8, s - 2.8);

        bctx.fillStyle = isDot ? '#d4d4d4' : '#e6e6e6';
        bctx.fillRect(col * s + 1.4, r * s + 1.4, s - 2.8, s - 2.8);
      }
    }
    return { map: colC, bump: bmpC };
  }

  // 8. Woven Linen / Corridor Wallpaper
  function createLinenWallpaperCanvases(baseHex = '#ded7ca', waveDots = false) {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rand = mulberry32(waveDots ? 808 : 707);

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 3) {
      const a = 0.03 + rand() * 0.045;
      ctx.fillStyle = \`rgba(116, 102, 84, \${a})\`;
      ctx.fillRect(0, y, size, 1);
      bctx.fillStyle = \`rgba(155, 155, 155, \${0.18 + rand() * 0.16})\`;
      bctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += 4) {
      ctx.fillStyle = \`rgba(255, 250, 242, \${0.04 + rand() * 0.05})\`;
      ctx.fillRect(x, 0, 1, size);
      bctx.fillStyle = \`rgba(230, 230, 230, \${0.14 + rand() * 0.14})\`;
      bctx.fillRect(x, 0, 1, size);
    }

    if (waveDots) {
      const numRibbons = 9;
      for (let r = 0; r < numRibbons; r++) {
        const baseY = (r + 0.5) * (size / numRibbons);
        const phase = r * 0.85;
        for (let x = 0; x < size; x += 6) {
          const t = (x / size) * Math.PI * 2;
          const yCenter = baseY + Math.sin(t * 2 + phase) * 14 + Math.cos(t * 3 - phase * 0.5) * 5;
          for (let k = -1; k <= 1; k++) {
            const dy = k * 4.5 + (rand() - 0.5) * 2.2;
            const dx = (rand() - 0.5) * 2.0;
            const rad = k === 0 ? 1.7 + rand() * 0.6 : 1.0 + rand() * 0.5;
            ctx.fillStyle = k === 0 ? 'rgba(196, 183, 166, 0.72)' : 'rgba(196, 183, 166, 0.42)';
            ctx.beginPath();
            ctx.arc(x + dx, yCenter + dy, rad, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    return { map: colC, bump: bmpC };
  }

  // 8b. Cloudy Limewash Plaster
  function createLimewashCanvases() {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rand = mulberry32(8201);

    ctx.fillStyle = '#e3dcd2';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, size, size);

    const washes = [
      { count: 55, rMin: 55, rMax: 135, colors: ['rgba(207,198,185,0.14)', 'rgba(238,233,225,0.16)'] },
      { count: 90, rMin: 24, rMax: 65, colors: ['rgba(207,198,185,0.10)', 'rgba(238,233,225,0.12)', 'rgba(196,187,174,0.08)'] },
      { count: 140, rMin: 10, rMax: 30, colors: ['rgba(207,198,185,0.08)', 'rgba(244,240,233,0.10)'] },
    ];
    for (const layer of washes) {
      for (let i = 0; i < layer.count; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const r = layer.rMin + rand() * (layer.rMax - layer.rMin);
        const col = layer.colors[(rand() * layer.colors.length) | 0];
        const bCol = rand() > 0.5 ? 'rgba(230,230,230,0.08)' : 'rgba(165,165,165,0.08)';
        for (const ox of [-size, 0, size]) {
          for (const oy of [-size, 0, size]) {
            const px = cx + ox;
            const py = cy + oy;
            if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
            const g = ctx.createRadialGradient(px, py, 0, px, py, r);
            g.addColorStop(0, col);
            g.addColorStop(1, 'rgba(227,220,210,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, r, 0, Math.PI * 2);
            ctx.fill();

            const bg = bctx.createRadialGradient(px, py, 0, px, py, r);
            bg.addColorStop(0, bCol);
            bg.addColorStop(1, 'rgba(200,200,200,0)');
            bctx.fillStyle = bg;
            bctx.beginPath();
            bctx.arc(px, py, r, 0, Math.PI * 2);
            bctx.fill();
          }
        }
      }
    }

    return { map: colC, bump: bmpC };
  }

  // 8c. Warm-Quartz Countertop
  function createQuartzCountertopCanvas() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const rand = mulberry32(8305);

    ctx.fillStyle = '#eae4d9';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 45; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 35 + rand() * 85;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rand() > 0.5 ? 'rgba(255,252,246,0.14)' : 'rgba(208,200,188,0.12)');
      g.addColorStop(1, 'rgba(234,228,217,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let v = 0; v < 14; v++) {
      ctx.strokeStyle = \`rgba(182, 172, 158, \${0.14 + rand() * 0.14})\`;
      ctx.lineWidth = 0.8 + rand() * 1.6;
      ctx.beginPath();
      let x = rand() * size;
      let y = rand() * size;
      ctx.moveTo(x, y);
      for (let s = 0; s < 5; s++) {
        x += 35 + rand() * 55;
        y += (rand() - 0.5) * 52;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    for (let f = 0; f < 600; f++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,252,0.22)' : 'rgba(170,162,150,0.12)';
      ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
    }

    return c;
  }

  // 8d. Danish Paper-Cord Woven Seat
  function createPaperCordCanvases(lightHex, darkHex, seed = 8401) {
    const size = 256;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rand = mulberry32(seed);

    ctx.fillStyle = darkHex;
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#404040';
    bctx.fillRect(0, 0, size, size);

    const strands = 32;
    const step = size / strands;

    for (let i = 0; i < strands; i++) {
      for (let j = 0; j < strands; j++) {
        const x = i * step;
        const y = j * step;
        const isHoriz = ((i + j) % 2 === 0);
        const grad = isHoriz
          ? ctx.createLinearGradient(x, y, x, y + step)
          : ctx.createLinearGradient(x, y, x + step, y);
        grad.addColorStop(0, darkHex);
        grad.addColorStop(0.5, lightHex);
        grad.addColorStop(1, darkHex);
        ctx.fillStyle = grad;
        ctx.fillRect(x + 0.5, y + 0.5, step - 1, step - 1);

        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);

        const bGrad = isHoriz
          ? bctx.createLinearGradient(x, y, x, y + step)
          : bctx.createLinearGradient(x, y, x + step, y);
        bGrad.addColorStop(0, '#555555');
        bGrad.addColorStop(0.5, '#f0f0f0');
        bGrad.addColorStop(1, '#555555');
        bctx.fillStyle = bGrad;
        bctx.fillRect(x + 0.5, y + 0.5, step - 1, step - 1);
      }
    }

    return { map: colC, bump: bmpC };
  }

  // 8e. Chunky Cognac-Cinnamon Tweed
  function createChunkyTweedCanvases() {
    const size = 256;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rand = mulberry32(8502);

    ctx.fillStyle = '#5c3921';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#505050';
    bctx.fillRect(0, 0, size, size);

    const cell = 8;
    const yarns = ['#915e38', '#5c3921', '#b8845a', '#7c4c2b'];
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        const horiz = (((x / cell) + (y / cell)) % 2 === 0);
        const col = yarns[(rand() * yarns.length) | 0];
        ctx.fillStyle = col;
        ctx.fillRect(x + 0.8, y + 0.8, cell - 1.6, cell - 1.6);
        ctx.fillStyle = horiz ? 'rgba(255,235,210,0.12)' : 'rgba(20,10,5,0.12)';
        ctx.fillRect(x + 1, y + 1, horiz ? cell - 2 : 2, horiz ? 2 : cell - 2);

        bctx.fillStyle = horiz ? '#e2e2e2' : '#bdbdbd';
        bctx.fillRect(x + 0.8, y + 0.8, cell - 1.6, cell - 1.6);
      }
    }

    return { map: colC, bump: bmpC };
  }

  // 9. Exterior Belgian Brick Slip (Phase 6 calibrated)
  function createExteriorBrickCanvases() {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rand = mulberry32(909);

    ctx.fillStyle = '#e5e0d7';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#555';
    bctx.fillRect(0, 0, size, size);

    const rows = 18;
    const cols = 6;
    const bh = size / rows;
    const bw = size / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + offset + 2.2;
        const y = r * bh + 2.0;
        const dv = ((rand() - 0.5) * 34) | 0;
        const cr = Math.min(246, Math.max(182, 214 + dv));
        const cg = Math.min(242, Math.max(176, 208 + dv));
        const cb = Math.min(234, Math.max(166, 198 + dv));
        ctx.fillStyle = \`rgb(\${cr},\${cg},\${cb})\`;
        ctx.fillRect(x, y, bw - 4.4, bh - 4.0);
        bctx.fillStyle = \`rgb(\${202 + ((rand() - 0.5) * 28) | 0},202,202)\`;
        bctx.fillRect(x, y, bw - 4.4, bh - 4.0);
      }
    }
    return { map: colC, bump: bmpC };
  }

  // 10. Fluted & Pebbled Glass Bump Maps
  function createFlutedBumpCanvas() {
    const c = makeCanvas(256, 64);
    const ctx = c.getContext('2d');
    for (let x = 0; x < 256; x++) {
      const v = Math.floor((Math.sin((x / 256) * Math.PI * 2 * 16) * 0.5 + 0.5) * 255);
      ctx.fillStyle = \`rgb(\${v},\${v},\${v})\`;
      ctx.fillRect(x, 0, 1, 64);
    }
    return c;
  }

  function createPebbledBumpCanvas() {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const rand = mulberry32(1042);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 160; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const r = 10 + rand() * 18;
      const bright = rand() > 0.45;
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const px = cx + ox;
          const py = cy + oy;
          if (px + r < 0 || px - r > size || py + r < 0 || py - r > size) continue;
          const g = ctx.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, bright ? 'rgba(245,245,245,0.42)' : 'rgba(25,25,25,0.38)');
          g.addColorStop(1, 'rgba(128,128,128,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    return c;
  }

  // 10b. Warm Mottled Meadow Grass
  function createGrassCanvas() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    const rand = mulberry32(1099);

    ctx.fillStyle = '#6b7843';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 120; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 24 + rand() * 68;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = rand() > 0.5 ? 'rgba(128,139,78,0.18)' : 'rgba(84,96,52,0.18)';
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(107,120,67,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let b = 0; b < 1800; b++) {
      ctx.fillStyle = rand() > 0.45 ? 'rgba(148,158,92,0.16)' : 'rgba(72,84,42,0.16)';
      ctx.fillRect(rand() * size, rand() * size, 2, 4);
    }
    return c;
  }

  // 11. Modern Barn Flat Concrete Roof Tile (Phase 6 calibrated)
  function createRoofTileCanvases() {
    const size = 512;
    const colC = makeCanvas(size, size);
    const bmpC = makeCanvas(size, size);
    const ctx = colC.getContext('2d');
    const bctx = bmpC.getContext('2d');
    const rand = mulberry32(1111);

    ctx.fillStyle = '#c6cacb';
    ctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#b8b8b8';
    bctx.fillRect(0, 0, size, size);

    const cols = 6;
    const rows = 8;
    const tw = size / cols;
    const th = size / rows;

    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * (tw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const x = col * tw + stagger;
        const y = r * th;
        const v = (rand() - 0.5) * 10;
        const cr = Math.min(232, Math.max(166, 198 + v));
        const cg = Math.min(235, Math.max(170, 202 + v));
        const cb = Math.min(236, Math.max(172, 203 + v));

        const grad = ctx.createLinearGradient(x, y, x, y + th);
        grad.addColorStop(0, \`rgb(\${(cr - 7) | 0},\${(cg - 7) | 0},\${(cb - 6) | 0})\`);
        grad.addColorStop(0.16, \`rgb(\${cr | 0},\${cg | 0},\${cb | 0})\`);
        grad.addColorStop(0.92, \`rgb(\${(cr + 4) | 0},\${(cg + 4) | 0},\${(cb + 4) | 0})\`);
        grad.addColorStop(1, \`rgb(\${(cr - 28) | 0},\${(cg - 28) | 0},\${(cb - 26) | 0})\`);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, tw, th);

        ctx.fillStyle = 'rgba(58, 63, 66, 0.34)';
        ctx.fillRect(x, y, 2.2, th);
        ctx.fillStyle = 'rgba(235, 240, 242, 0.16)';
        ctx.fillRect(x + 2.2, y, 1.4, th);

        ctx.fillStyle = 'rgba(78, 84, 88, 0.12)';
        ctx.fillRect(x + tw * 0.5, y, 1.0, th);

        const bGrad = bctx.createLinearGradient(x, y, x, y + th);
        bGrad.addColorStop(0, '#626262');
        bGrad.addColorStop(0.12, '#bcbcbc');
        bGrad.addColorStop(0.90, '#e4e4e4');
        bGrad.addColorStop(1, '#303030');
        bctx.fillStyle = bGrad;
        bctx.fillRect(x + 2, y, tw - 2, th);
        bctx.fillStyle = '#484848';
        bctx.fillRect(x, y, 2.4, th);
      }

      ctx.fillStyle = 'rgba(46, 52, 56, 0.42)';
      ctx.fillRect(0, (r + 1) * th - 2.5, size, 2.5);
    }

    for (let i = 0; i < 1600; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const bright = rand() > 0.5;
      ctx.fillStyle = bright ? 'rgba(245,248,248,0.06)' : 'rgba(65,70,74,0.07)';
      ctx.fillRect(sx, sy, 2, 2);
    }

    return { map: colC, bump: bmpC };
  }

  function canvasToWebpBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) return reject(new Error('canvas.toBlob returned null'));
        if (blob.type !== 'image/webp') {
          return reject(new Error('Browser encoded as ' + blob.type + ' instead of image/webp'));
        }
        resolve(blob);
      }, 'image/webp', quality);
    });
  }

  let uploadedCount = 0;
  async function emit(name, canvas, isColor) {
    const quality = isColor ? ${COLOR_QUALITY} : ${DATA_QUALITY};
    const blob = await canvasToWebpBlob(canvas, quality);
    const res = await fetch('/upload/' + encodeURIComponent(name + '.webp'), {
      method: 'POST',
      headers: { 'Content-Type': 'image/webp' },
      body: blob,
    });
    if (!res.ok) throw new Error('Upload failed for ' + name + ': HTTP ' + res.status);
    uploadedCount++;
  }

  try {
    // 1. Oak Herringbone
    {
      const t = createHerringboneCanvases();
      await emit('oakHerringbone_map', t.map, true);
      await emit('oakHerringbone_bump', t.bump, false);
      await emit('oakHerringbone_rough', t.rough, false);
    }
    // 2. 4 Oak Wood Species
    for (const [key, baseRgb, grainRgb, seed] of [
      ['naturalOak', [176, 146, 114], [118, 92, 66], 201],
      ['mediumSmokedOak', [112, 94, 76], [58, 46, 36], 204],
      ['darkOak', [82, 66, 54], [38, 29, 22], 202],
      ['winchesterOak', [138, 110, 82], [86, 62, 42], 203],
    ]) {
      const t = createWoodCanvases(baseRgb, grainRgb, seed);
      await emit(key + '_map', t.map, true);
      await emit(key + '_bump', t.bump, false);
      await emit(key + '_rough', t.rough, false);
    }
    // 3. Kasbah & Terrazzos
    await emit('tileKasbah_map', createKasbahCanvas(), true);
    await emit('terrazzoGround_map', createTerrazzoCanvas(
      '#eceae4',
      ['#ffffff', '#f5f2eb', '#e2dfd7', '#d2cfc6', '#c5c1b8'],
      260,
      13,
      301,
      {
        minRadius: 3,
        accentFlecks: { count: 28, minR: 2, maxR: 5.5, colors: ['#8b9682', '#9aa392'] },
        groutColor: 'rgba(138, 136, 128, 0.20)',
        groutWidth: 2.0,
      }
    ), true);
    await emit('terrazzoKids_map', createTerrazzoCanvas(
      '#eeece7',
      ['#c9a86a', '#b8683e', '#5a7682', '#3a4044', '#7d8e7a', '#c8c6be'],
      55,
      22,
      302,
      {
        minRadius: 5,
        groutColor: 'rgba(130, 128, 122, 0.14)',
        groutWidth: 1.8,
      }
    ), true);
    await emit('terrazzoMaster_map', createTerrazzoCanvas(
      '#f2efe8',
      ['#ffffff', '#d6d2c8', '#adaaa0', '#e3dfd5'],
      440,
      8,
      303,
      { groutColor: 'rgba(0,0,0,0)', groutWidth: 0 }
    ), true);

    // 4. Ceramic Tiles
    for (const [key, args] of [
      ['tileMasiaOlive', [[88, 15, 46], '#5f6954', 12, 3, 401, false, { stagger: true, gap: 1.8 }]],
      ['tileCocoWhite', [[38, 14, 90], '#9a9387', 14, 5, 402, false, {}]],
      ['tileCocoVerd', [[64, 28, 42], '#7c7e5e', 14, 5, 403, false, {}]],
      ['tilePillWhite', [[42, 6, 94], '#8a9684', 14, 3, 404, true, { gap: 1.4 }]],
    ]) {
      const t = createVerticalTileCanvases(...args);
      await emit(key + '_map', t.map, true);
      await emit(key + '_bump', t.bump, false);
    }
    {
      const t = createWaveTileCanvases();
      await emit('tileWaveMoodyBlue_map', t.map, true);
      await emit('tileWaveMoodyBlue_bump', t.bump, false);
    }
    {
      const t = createTesseraeFloorCanvases();
      await emit('tileTesseraeFloor_map', t.map, true);
      await emit('tileTesseraeFloor_bump', t.bump, false);
    }

    // 5. Wallpapers, Limewash, Quartz
    {
      const t = createLinenWallpaperCanvases('#ded7ca', false);
      await emit('wallpaperLinen_map', t.map, true);
      await emit('wallpaperLinen_bump', t.bump, false);
    }
    {
      const t = createLinenWallpaperCanvases('#ede7de', true);
      await emit('wallpaperCorridor_map', t.map, true);
      await emit('wallpaperCorridor_bump', t.bump, false);
    }
    {
      const t = createLimewashCanvases();
      await emit('limewashSand_map', t.map, true);
      await emit('limewashSand_bump', t.bump, false);
    }
    await emit('countertopCream_map', createQuartzCountertopCanvas(), true);

    // 6. Woven Fabrics
    {
      const t = createPaperCordCanvases('#cbb896', '#a69170', 8401);
      await emit('paperCordBeige_map', t.map, true);
      await emit('paperCordBeige_bump', t.bump, false);
    }
    {
      const t = createPaperCordCanvases('#23262b', '#141619', 8402);
      await emit('paperCordBlack_map', t.map, true);
      await emit('paperCordBlack_bump', t.bump, false);
    }
    {
      const t = createChunkyTweedCanvases();
      await emit('caramelWoven_map', t.map, true);
      await emit('caramelWoven_bump', t.bump, false);
    }

    // 7. Glass Bump Maps
    await emit('flutedGlass_bump', createFlutedBumpCanvas(), false);
    await emit('pebbledGlass_bump', createPebbledBumpCanvas(), false);

    // 8. Exterior Brick, Roof Tile, Meadow Grass
    {
      const t = createExteriorBrickCanvases();
      await emit('exteriorBrick_map', t.map, true);
      await emit('exteriorBrick_bump', t.bump, false);
    }
    {
      const t = createRoofTileCanvases();
      await emit('roofTile_map', t.map, true);
      await emit('roofTile_bump', t.bump, false);
    }
    await emit('grass_map', createGrassCanvas(), true);

    await fetch('/done', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count: uploadedCount, elapsedMs: Math.round(performance.now() - t0) }),
    });
  } catch (err) {
    await fetch('/error', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: String(err && err.stack ? err.stack : err),
    });
  }
})();
</script>
</body>
</html>`;

async function main() {
  const tStart = Date.now();
  const chromeBin = findChromiumBinary();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const written = new Map();
  let resolveDone;
  let rejectDone;
  const donePromise = new Promise((resolve, reject) => {
    resolveDone = resolve;
    rejectDone = reject;
  });

  const server = http.createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(BAKER_HTML);
      return;
    }

    if (req.method === 'POST' && req.url?.startsWith('/upload/')) {
      const rawName = decodeURIComponent(req.url.slice('/upload/'.length));
      const safeName = path.basename(rawName);
      if (!/^[a-zA-Z0-9_-]+\.webp$/.test(safeName)) {
        res.writeHead(400);
        res.end('Invalid texture filename');
        return;
      }
      const chunks = [];
      req.on('data', (chunk) => chunks.push(chunk));
      req.on('end', () => {
        const buf = Buffer.concat(chunks);
        // Verify WebP RIFF header
        if (buf.length < 12 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') {
          res.writeHead(400);
          res.end('Invalid WebP header');
          return;
        }
        fs.writeFileSync(path.join(OUT_DIR, safeName), buf);
        written.set(safeName, buf.length);
        res.writeHead(200);
        res.end('OK');
      });
      return;
    }

    if (req.method === 'POST' && req.url === '/done') {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        res.writeHead(200);
        res.end('OK');
        try {
          resolveDone(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch {
          resolveDone({ count: written.size, elapsedMs: 0 });
        }
      });
      return;
    }

    if (req.method === 'POST' && req.url === '/error') {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        res.writeHead(200);
        res.end('OK');
        rejectDone(new Error('Browser baker error:\n' + Buffer.concat(chunks).toString('utf8')));
      });
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;
  const tempProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'sasiedzka-texbake-'));

  let child = null;
  let timer = null;
  try {
    child = spawn(
      chromeBin,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-extensions',
        '--mute-audio',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${tempProfile}`,
        url,
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] }
    );

    let stderrLog = '';
    child.stderr.on('data', (d) => {
      stderrLog += d.toString('utf8');
    });

    child.on('error', (err) => rejectDone(err));
    child.on('exit', (code) => {
      if (written.size === 0) {
        rejectDone(new Error(`Headless Chromium exited early (code=${code}). stderr:\n${stderrLog.slice(0, 1200)}`));
      }
    });

    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Texture baking timed out after 60s')), 60000);
    });

    const result = await Promise.race([donePromise, timeoutPromise]);

    const entries = [...written.entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const totalBytes = entries.reduce((sum, [, sz]) => sum + sz, 0);
    const totalWallMs = Date.now() - tStart;

    console.log(`[bakeTextures] Baked ${entries.length} WebP textures -> ${path.relative(ROOT_DIR, OUT_DIR)}`);
    for (const [file, bytes] of entries) {
      console.log(`  ${file.padEnd(32)} ${(bytes / 1024).toFixed(1).padStart(7)} KB`);
    }
    console.log(
      `[bakeTextures] Total: ${(totalBytes / 1024).toFixed(1)} KB (${(totalBytes / (1024 * 1024)).toFixed(2)} MB) | browser=${result.elapsedMs} ms | wall=${totalWallMs} ms`
    );

    if (entries.length !== 51) {
      throw new Error(`Expected 51 textures, baked ${entries.length}`);
    }
  } finally {
    if (timer) clearTimeout(timer);
    if (child && !child.killed) {
      try {
        child.kill('SIGKILL');
      } catch {
        // ignore
      }
    }
    await new Promise((resolve) => server.close(resolve));
    // Give Windows a brief moment to release Chromium profile file locks before cleanup
    await new Promise((resolve) => setTimeout(resolve, 250));
    try {
      fs.rmSync(tempProfile, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup lock on Windows
    }
  }
}

main().catch((err) => {
  console.error('[bakeTextures] FAILED:', err.message || err);
  process.exit(1);
});
