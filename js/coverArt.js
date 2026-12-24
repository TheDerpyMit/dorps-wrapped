/**
 * Editorial Hand-Drawn Ink & Watercolor Cover Generator
 * -----------------------------------------------------
 * Cohesive cold-press watercolor & dip-pen ink illustration covers shared by
 * LeafThrough (1024x1380), the 3D unboxing magazine texture, and PDF exports.
 * Original procedural covers are preserved in js/coverArt.backup.js.
 */

const SERIF = 'Georgia, "Times New Roman", "Palatino Linotype", serif';
const SANS = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

const W = 1024;
const H = 1380;

// Deterministic seeded PRNG so hand-inked jitter is stable across renders
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getThemeKey(member) {
  const nick = (member?.nickname || "").toLowerCase();
  const id = member?.id || "";
  if (id === "664210806543613973" || nick === "azu") return "miku";
  if (id === "667692667395637250" || nick === "mit") return "white";
  if (id === "1197578748095115404" || nick === "fah") return "astolfo";
  if (id === "1260721130906456140" || nick === "niko") return "rezero";
  if (id === "655602141846568977" || nick === "echo") return "warthunder";
  if (id === "1017499458021380236" || nick === "loris") return "italy";
  if (id === "1243642785953742950" || nick === "dokk") return "korea";
  if (id === "1040538605208223754" || nick === "stud") return "bosnia";
  if (id === "576448081386799104" || nick === "dobr") return "ukraine";
  if (id === "575359352635129864" || nick === "coolo") return "gta6";
  if (id === "823582047791611974" || nick === "pedro") return "pedro";
  if (id === "651130224829923329" || nick === "andrey") return "andrey";
  if (id === "1013122563217567884" || nick === "sky") return "sky";
  if (id === "1193626899625291868" || nick === "mango") return "mango";
  return "rezero";
}

// ============================================================================
// Cold-Press Paper, Watercolor Wash & Dip-Pen Ink Primitives
// ============================================================================

function hexToRgba(hex, alpha = 1) {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function drawColdPressPaper(ctx, baseHex = "#f5efe1", rng) {
  // Warm paper base
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient warm-to-cool paper tone gradient
  const pg = ctx.createRadialGradient(W * 0.45, H * 0.38, 80, W * 0.5, H * 0.5, 960);
  pg.addColorStop(0, "rgba(255,252,244,0.38)");
  pg.addColorStop(0.7, "rgba(224,210,185,0.06)");
  pg.addColorStop(1, "rgba(130,108,78,0.16)");
  ctx.fillStyle = pg;
  ctx.fillRect(0, 0, W, H);

  // Fine cold-press tooth & cotton fibers
  for (let i = 0; i < 3600; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const s = 1 + rng() * 2.4;
    ctx.fillStyle = rng() > 0.5 ? "rgba(70,52,32,0.028)" : "rgba(255,255,255,0.055)";
    ctx.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 420; i++) {
    const x = rng() * W;
    const y = rng() * H;
    const len = 6 + rng() * 22;
    const ang = rng() * Math.PI;
    ctx.strokeStyle = rng() > 0.5 ? "rgba(110,88,60,0.045)" : "rgba(255,250,238,0.07)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
}

/**
 * Draws an organic translucent watercolor blotch with wet-edge pooling
 * and subtle granulation speckles.
 */
function washBlob(ctx, cx, cy, rx, ry, colorHex, alpha, rng, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const steps = 28;
  const pts = [];
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wob =
      1 +
      Math.sin(a * 3 + p1) * 0.11 +
      Math.cos(a * 5 + p2) * 0.065 +
      Math.sin(a * 7 + p3) * 0.035;
    pts.push([Math.cos(a) * rx * wob, Math.sin(a) * ry * wob]);
  }

  const trace = () => {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const next = pts[(i + 1) % pts.length];
      const mx = (p[0] + next[0]) * 0.5;
      const my = (p[1] + next[1]) * 0.5;
      if (i === 0) {
        const last = pts[pts.length - 1];
        ctx.moveTo((last[0] + p[0]) * 0.5, (last[1] + p[1]) * 0.5);
      }
      ctx.quadraticCurveTo(p[0], p[1], mx, my);
    });
    ctx.closePath();
  };

  // Multi-pass wet-on-wet pigment fill
  trace();
  const rg = ctx.createRadialGradient(-rx * 0.15, -ry * 0.15, rx * 0.06, 0, 0, Math.max(rx, ry) * 1.15);
  rg.addColorStop(0, hexToRgba(colorHex, alpha * 0.58));
  rg.addColorStop(0.72, hexToRgba(colorHex, alpha * 0.85));
  rg.addColorStop(1, hexToRgba(colorHex, alpha * 1.15)); // Wet-edge ring
  ctx.fillStyle = rg;
  ctx.fill();

  // Soft darker capillary edge stroke
  ctx.strokeStyle = hexToRgba(colorHex, Math.min(0.45, alpha * 0.72));
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Subtle pigment granulation clipped inside blotch
  ctx.save();
  trace();
  ctx.clip();
  const grainCount = Math.min(180, Math.floor((rx * ry) / 140));
  for (let i = 0; i < grainCount; i++) {
    const gx = (rng() - 0.5) * rx * 2.2;
    const gy = (rng() - 0.5) * ry * 2.2;
    ctx.fillStyle = hexToRgba(colorHex, alpha * (0.25 + rng() * 0.45));
    ctx.beginPath();
    ctx.arc(gx, gy, 0.8 + rng() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

function paintSplatter(ctx, cx, cy, spread, count, colorHex, alpha, rng, minR = 1.2, maxR = 5.5) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.pow(rng(), 0.65) * spread;
    const x = cx + Math.cos(ang) * dist;
    const y = cy + Math.sin(ang) * dist;
    const r = minR + rng() * (maxR - minR);
    ctx.fillStyle = hexToRgba(colorHex, alpha * (0.45 + rng() * 0.55));
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Hand-drawn slightly jittered dip-pen ink line.
 */
function inkLine(ctx, x1, y1, x2, y2, color, lw = 2.2, jitter = 1.6, rng) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const segs = Math.max(4, Math.floor(dist / 24));
  const nx = dist > 0 ? -(y2 - y1) / dist : 0;
  const ny = dist > 0 ? (x2 - x1) / dist : 0;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rng() - 0.5) * jitter * 2;
    ctx.lineTo(x1 + (x2 - x1) * t + nx * off, y1 + (y2 - y1) * t + ny * off);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function inkCircle(ctx, cx, cy, r, color, lw = 2.2, jitter = 2.2, rng, passes = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let p = 0; p < passes; p++) {
    ctx.lineWidth = p === 0 ? lw : lw * 0.55;
    ctx.globalAlpha = p === 0 ? 1 : 0.45;
    const steps = 40;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const rr = r + (rng() - 0.5) * jitter * 2;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function inkRect(ctx, x, y, w, h, color, lw = 2.0, jitter = 1.4, rng) {
  inkLine(ctx, x, y, x + w, y, color, lw, jitter, rng);
  inkLine(ctx, x + w, y, x + w, y + h, color, lw, jitter, rng);
  inkLine(ctx, x + w, y + h, x, y + h, color, lw, jitter, rng);
  inkLine(ctx, x, y + h, x, y, color, lw, jitter, rng);
}

function inkHatch(ctx, cx, cy, w, h, spacing, angle, color, alpha = 0.25, rng) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = hexToRgba(color, alpha);
  ctx.lineWidth = 1.1;
  ctx.lineCap = "round";
  for (let y = -h / 2; y <= h / 2; y += spacing) {
    const j1 = (rng() - 0.5) * 3;
    const j2 = (rng() - 0.5) * 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + j1, y + (rng() - 0.5) * 1.4);
    ctx.lineTo(w / 2 + j2, y + (rng() - 0.5) * 1.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBookEdgeShadow(ctx, isBack = false) {
  const grad = isBack
    ? ctx.createLinearGradient(W, 0, W - 70, 0)
    : ctx.createLinearGradient(0, 0, 70, 0);
  grad.addColorStop(0, "rgba(28,20,12,0.22)");
  grad.addColorStop(0.5, "rgba(28,20,12,0.05)");
  grad.addColorStop(1, "rgba(28,20,12,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(isBack ? W - 70 : 0, 0, 70, H);
}

function drawEditorialFrame(ctx, inkColor, accentHex, rng) {
  const outer = 52;
  const inner = 66;
  inkRect(ctx, outer, outer, W - outer * 2, H - outer * 2, hexToRgba(inkColor, 0.72), 2.4, 1.3, rng);
  inkRect(ctx, inner, inner, W - inner * 2, H - inner * 2, hexToRgba(inkColor, 0.34), 1.2, 1.0, rng);

  // Subtle botanical/diamond corner ticks
  const corners = [
    [inner, inner, 1, 1],
    [W - inner, inner, -1, 1],
    [inner, H - inner, 1, -1],
    [W - inner, H - inner, -1, -1],
  ];
  corners.forEach(([x, y, dx, dy]) => {
    ctx.save();
    ctx.fillStyle = hexToRgba(accentHex, 0.85);
    ctx.beginPath();
    ctx.arc(x + dx * 12, y + dy * 12, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawEditorialTypography(ctx, member, year, inkColor, accentHex, rng) {
  const nameLabel = String(member?.nickname || member?.name || "LE DORPS").toUpperCase();

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Top kicker
  ctx.fillStyle = hexToRgba(inkColor, 0.72);
  ctx.font = `600 18px ${MONO}`;
  ctx.fillText("LE  DORPS  SERVER", W / 2, 146);

  // Main editorial serif title
  ctx.fillStyle = inkColor;
  ctx.font = `700 66px ${SERIF}`;
  ctx.fillText("DORPS WRAPPED 26", W / 2, 224);

  // Hand-drawn horizontal ink divider under title
  inkLine(ctx, W / 2 - 190, 252, W / 2 + 190, 252, hexToRgba(accentHex, 0.82), 2.4, 1.2, rng);

  // Bottom name divider + member name + edition
  inkLine(ctx, W / 2 - 140, H - 228, W / 2 + 140, H - 228, hexToRgba(inkColor, 0.32), 1.4, 1.0, rng);

  ctx.fillStyle = inkColor;
  ctx.font = `700 42px ${SERIF}`;
  ctx.fillText(nameLabel, W / 2, H - 170);

  ctx.fillStyle = hexToRgba(inkColor, 0.65);
  ctx.font = `600 16px ${MONO}`;
  ctx.fillText(`EDITION ${year || 2026}  ·  ILLUSTRATED ARCHIVE`, W / 2, H - 130);

  ctx.restore();
}

// ============================================================================
// Reusable Hand-Inked Illustration Helpers
// ============================================================================

function drawInkSparkle(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawInkSnowflake(ctx, cx, cy, r, color, lw = 2.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(-r * 0.22, -r * 0.74);
    ctx.moveTo(0, -r * 0.55);
    ctx.lineTo(r * 0.22, -r * 0.74);
    ctx.stroke();
    ctx.rotate(Math.PI / 3);
  }
  ctx.restore();
}

function drawLeafSprig(ctx, x, y, angle, len, fillHex, inkColor, rng) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  inkLine(ctx, 0, 0, 0, -len, inkColor, 2.0, 1.0, rng);
  for (let i = 1; i <= 5; i++) {
    const t = i / 5.5;
    const ly = -len * t;
    [-1, 1].forEach((side) => {
      const lw = (1 - t * 0.35) * 34;
      ctx.save();
      ctx.translate(0, ly);
      ctx.rotate(side * 0.65);
      ctx.fillStyle = hexToRgba(fillHex, 0.42 + rng() * 0.22);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(lw * 0.5, -14, lw, 0);
      ctx.quadraticCurveTo(lw * 0.5, 14, 0, 0);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(inkColor, 0.72);
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    });
  }
  ctx.restore();
}

function drawInkPalm(ctx, bx, by, scale, flip, inkColor, rng) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(scale * flip, scale);
  ctx.strokeStyle = inkColor;
  ctx.fillStyle = inkColor;
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-24, -140, 38, -280);
  ctx.stroke();

  ctx.translate(38, -280);
  const fronds = [-2.5, -1.95, -1.35, -0.75, -0.15, 0.4];
  fronds.forEach((ang) => {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(75, -28, 152, 26 + (rng() - 0.5) * 14);
    ctx.quadraticCurveTo(75, -2, 0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

// ============================================================================
// 14 Bespoke Ink & Watercolor Editorial Theme Renderers
// ============================================================================

const THEMES = {
  miku: {
    paper: "#f1f6f5",
    ink: "#16242c",
    accent: "#2ca8a0",
    wash1: "#39c5bb",
    wash2: "#e44c93",
    seal: "01",
    drawArt(ctx, rng) {
      washBlob(ctx, W * 0.36, H * 0.46, 260, 210, "#39c5bb", 0.32, rng, -0.3);
      washBlob(ctx, W * 0.65, H * 0.56, 230, 180, "#e44c93", 0.24, rng, 0.4);
      washBlob(ctx, W * 0.5, H * 0.52, 165, 165, "#78dcd5", 0.26, rng, 0);
      paintSplatter(ctx, W / 2, H / 2, 310, 48, "#2ca8a0", 0.36, rng);
      paintSplatter(ctx, W / 2, H / 2, 290, 28, "#e44c93", 0.32, rng);

      // Sweeping hand-inked twin-tail soundwave ribbons
      ctx.save();
      ctx.strokeStyle = "#16242c";
      ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        ctx.lineWidth = 3.2 - i * 0.5;
        ctx.globalAlpha = 0.72 - i * 0.14;
        ctx.beginPath();
        ctx.moveTo(118, 490 + i * 24);
        ctx.bezierCurveTo(320, 340 + i * 18, 690, 860 - i * 24, W - 118, 610 + i * 18);
        ctx.stroke();
      }
      ctx.restore();

      inkCircle(ctx, W / 2, H / 2 - 6, 178, "#16242c", 2.8, 2.2, rng, 2);
      inkCircle(ctx, W / 2, H / 2 - 6, 204, "#e44c93", 1.8, 2.6, rng, 1);

      // Editorial serif "01" centerpiece
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = hexToRgba("#39c5bb", 0.55);
      ctx.font = `700 184px ${SERIF}`;
      ctx.fillText("01", W / 2 + 8, H / 2 - 4);
      ctx.fillStyle = "#16242c";
      ctx.fillText("01", W / 2, H / 2 - 12);
      ctx.restore();
    },
  },

  white: {
    paper: "#f7f5f0",
    ink: "#262b33",
    accent: "#7c8798",
    wash1: "#cbd4e0",
    wash2: "#e3dfd5",
    seal: "26",
    drawArt(ctx, rng) {
      washBlob(ctx, W * 0.5, H * 0.52, 270, 290, "#cfd6e0", 0.34, rng, 0.1);
      washBlob(ctx, W * 0.44, H * 0.44, 180, 150, "#e7e1d4", 0.42, rng, -0.2);

      // Hand-inked classical architectural arch & concentric drafting circles
      ctx.save();
      ctx.translate(W / 2, H / 2 + 30);
      inkCircle(ctx, 0, -40, 195, "#262b33", 2.4, 2.0, rng, 2);
      inkCircle(ctx, 0, -40, 165, hexToRgba("#262b33", 0.45), 1.3, 1.4, rng, 1);

      // Tall arched doorway outline
      ctx.strokeStyle = "#262b33";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-115, 220);
      ctx.lineTo(-115, -35);
      ctx.arc(0, -35, 115, Math.PI, 0);
      ctx.lineTo(115, 220);
      ctx.stroke();

      inkHatch(ctx, 56, 70, 96, 210, 8, -0.55, "#4d5563", 0.2, rng);

      // Delicate olive/laurel sprigs framing the arch
      drawLeafSprig(ctx, -135, 190, -0.32, 210, "#9aa6b5", "#262b33", rng);
      drawLeafSprig(ctx, 135, 190, 0.32, 210, "#b8b2a2", "#262b33", rng);
      ctx.restore();

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#262b33";
      ctx.font = `700 96px ${SERIF}`;
      ctx.fillText("26", W / 2, H / 2 - 2);
      ctx.restore();
    },
  },

  astolfo: {
    paper: "#fbf2f4",
    ink: "#2d1d26",
    accent: "#d65d91",
    wash1: "#f099be",
    wash2: "#e8c47d",
    seal: "✦",
    drawArt(ctx, rng) {
      washBlob(ctx, W * 0.5, H * 0.5, 290, 250, "#f29cc0", 0.38, rng, -0.2);
      washBlob(ctx, W * 0.34, H * 0.62, 160, 140, "#e6b970", 0.22, rng, 0.4);
      paintSplatter(ctx, W / 2, H / 2, 280, 42, "#d65d91", 0.26, rng);

      // Hand-inked flowing couture satin ribbon bow
      ctx.save();
      ctx.translate(W / 2, H / 2 - 20);
      inkCircle(ctx, 0, 10, 224, "#d9a648", 2.0, 2.5, rng, 2);

      // Flowing tails
      ctx.fillStyle = hexToRgba("#2d1d26", 0.88);
      ctx.strokeStyle = "#2d1d26";
      ctx.lineWidth = 3;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(dir * 16, 18);
        ctx.quadraticCurveTo(dir * 96, 130, dir * 164, 212);
        ctx.lineTo(dir * 104, 198);
        ctx.lineTo(dir * 82, 240);
        ctx.quadraticCurveTo(dir * 32, 148, dir * 6, 32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // Bow loops with soft blush watercolor inner fill
      [-1, 1].forEach((dir) => {
        ctx.fillStyle = hexToRgba("#2d1d26", 0.9);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(dir * 96, -148, dir * 256, -104, dir * 218, 18);
        ctx.bezierCurveTo(dir * 188, 98, dir * 70, 74, 0, 18);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = hexToRgba("#f29cc0", 0.9);
        ctx.beginPath();
        ctx.moveTo(dir * 26, -2);
        ctx.bezierCurveTo(dir * 86, -82, dir * 166, -64, dir * 150, 8);
        ctx.bezierCurveTo(dir * 134, 48, dir * 68, 40, dir * 26, 12);
        ctx.closePath();
        ctx.fill();
      });

      // Center knot
      ctx.fillStyle = "#e878aa";
      ctx.strokeStyle = "#2d1d26";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(-38, -34, 76, 68, 22);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      drawInkSparkle(ctx, 224, 440, 22, "#d9a648");
      drawInkSparkle(ctx, 812, 412, 18, "#d65d91");
      drawInkSparkle(ctx, 200, 848, 16, "#d65d91");
      drawInkSparkle(ctx, 826, 862, 24, "#d9a648");
    },
  },

  rezero: {
    paper: "#f3f0f8",
    ink: "#1c1533",
    accent: "#6e4db8",
    wash1: "#7f63c7",
    wash2: "#4d86c7",
    seal: "❄",
    drawArt(ctx, rng) {
      washBlob(ctx, W * 0.5, H * 0.48, 290, 280, "#6c4db5", 0.36, rng, -0.2);
      washBlob(ctx, W * 0.62, H * 0.58, 210, 200, "#4b8cc9", 0.25, rng, 0.3);
      paintSplatter(ctx, W / 2, H / 2, 330, 56, "#5d43a3", 0.26, rng);

      ctx.save();
      ctx.translate(W / 2, H / 2 - 8);
      inkCircle(ctx, 0, 0, 228, "#b89643", 2.4, 2.2, rng, 2);
      inkCircle(ctx, 0, 0, 198, hexToRgba("#1c1533", 0.55), 1.4, 1.8, rng, 1);

      // Clock dial tick marks
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        inkLine(ctx, Math.cos(a) * 188, Math.sin(a) * 188, Math.cos(a) * 214, Math.sin(a) * 214, "#1c1533", 2.2, 0.8, rng);
      }

      // Faceted watercolor amethyst crystal
      ctx.fillStyle = hexToRgba("#8e6cd9", 0.62);
      ctx.beginPath();
      ctx.moveTo(0, -158);
      ctx.lineTo(106, -34);
      ctx.lineTo(74, 118);
      ctx.lineTo(0, 162);
      ctx.lineTo(-74, 118);
      ctx.lineTo(-106, -34);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = hexToRgba("#c8e4ff", 0.45);
      ctx.beginPath();
      ctx.moveTo(0, -158);
      ctx.lineTo(0, 162);
      ctx.lineTo(-106, -34);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#1c1533";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -158);
      ctx.lineTo(106, -34);
      ctx.lineTo(74, 118);
      ctx.lineTo(0, 162);
      ctx.lineTo(-74, 118);
      ctx.lineTo(-106, -34);
      ctx.closePath();
      ctx.moveTo(0, -158);
      ctx.lineTo(0, 162);
      ctx.moveTo(-106, -34);
      ctx.lineTo(106, -34);
      ctx.stroke();

      ctx.restore();

      drawInkSnowflake(ctx, 212, 420, 40, hexToRgba("#2f4f85", 0.65), 2.2);
      drawInkSnowflake(ctx, 818, 460, 34, hexToRgba("#6e4db8", 0.62), 2.0);
      drawInkSnowflake(ctx, 232, 910, 30, hexToRgba("#4b8cc9", 0.6), 2.0);
      drawInkSnowflake(ctx, 790, 900, 44, hexToRgba("#1c1533", 0.55), 2.2);
    },
  },

  warthunder: {
    paper: "#f0f2f4",
    ink: "#1c232d",
    accent: "#b56a36",
    wash1: "#586f8a",
    wash2: "#d18f54",
    seal: "✦",
    drawArt(ctx, rng) {
      washBlob(ctx, W * 0.45, H * 0.42, 310, 190, "#5e7694", 0.36, rng, -0.15);
      washBlob(ctx, W * 0.62, H * 0.62, 240, 160, "#c98548", 0.28, rng, 0.2);
      paintSplatter(ctx, W / 2, H / 2, 300, 36, "#3a4a5e", 0.25, rng);

      // Subtle compass drafting ring
      inkCircle(ctx, W / 2, H / 2 - 10, 218, hexToRgba("#1c232d", 0.55), 1.8, 1.8, rng, 2);
      inkLine(ctx, W / 2 - 250, H / 2 - 10, W / 2 + 250, H / 2 - 10, hexToRgba("#1c232d", 0.25), 1.2, 1.0, rng);
      inkLine(ctx, W / 2, H / 2 - 258, W / 2, H / 2 + 238, hexToRgba("#1c232d", 0.25), 1.2, 1.0, rng);

      // Hand-inked jet motion streaks
      for (let i = 0; i < 6; i++) {
        const yOff = (i - 2.5) * 44;
        inkLine(ctx, 180, 740 + yOff, 460 + i * 24, 560 + yOff, hexToRgba("#b56a36", 0.48), 2.0, 1.5, rng);
      }

      // Dramatic inked delta fighter jet silhouette banking upwards-right
      ctx.save();
      ctx.translate(W / 2 + 12, H / 2 - 16);
      ctx.rotate(0.62);
      ctx.scale(1.28, 1.28);
      ctx.fillStyle = "#1c232d";
      ctx.beginPath();
      ctx.moveTo(0, -148);
      ctx.lineTo(14, -84);
      ctx.lineTo(24, -20);
      ctx.lineTo(132, 62);
      ctx.lineTo(126, 78);
      ctx.lineTo(28, 44);
      ctx.lineTo(26, 98);
      ctx.lineTo(62, 128);
      ctx.lineTo(54, 140);
      ctx.lineTo(12, 118);
      ctx.lineTo(0, 126);
      ctx.lineTo(-12, 118);
      ctx.lineTo(-54, 140);
      ctx.lineTo(-62, 128);
      ctx.lineTo(-26, 98);
      ctx.lineTo(-28, 44);
      ctx.lineTo(-126, 78);
      ctx.lineTo(-132, 62);
      ctx.lineTo(-24, -20);
      ctx.lineTo(-14, -84);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
  },

  italy: {
    paper: "#f7f1e5",
    ink: "#26201a",
    accent: "#b53c34",
    wash1: "#3d7850",
    wash2: "#c75b3d",
    seal: "IT",
    drawArt(ctx, rng) {
      // Painterly watercolor tricolor ribbon accent along left margin
      washBlob(ctx, 108, H * 0.5, 22, 460, "#2c7246", 0.55, rng, 0);
      washBlob(ctx, 148, H * 0.5, 20, 440, "#b83b32", 0.52, rng, 0);

      // Rolling Tuscan hills watercolor wash
      washBlob(ctx, W * 0.44, H * 0.62, 310, 150, "#6c8c58", 0.38, rng, -0.08);
      washBlob(ctx, W * 0.64, H * 0.68, 280, 140, "#c87a4a", 0.34, rng, 0.12);
      washBlob(ctx, W * 0.52, H * 0.42, 190, 140, "#efd088", 0.34, rng, 0);

      // Hand-inked Tuscan horizon & terracotta villa roof
      inkLine(ctx, 180, 770, 860, 758, "#26201a", 2.2, 3.0, rng);
      inkLine(ctx, 210, 825, 840, 818, hexToRgba("#26201a", 0.55), 1.6, 3.0, rng);

      // Sunlit cypress trees
      const drawCypress = (cx, by, h) => {
        ctx.fillStyle = hexToRgba("#2c5438", 0.78);
        ctx.beginPath();
        ctx.moveTo(cx, by - h);
        ctx.bezierCurveTo(cx + 24, by - h * 0.7, cx + 22, by - h * 0.15, cx, by - 12);
        ctx.bezierCurveTo(cx - 22, by - h * 0.15, cx - 24, by - h * 0.7, cx, by - h);
        ctx.fill();
        ctx.strokeStyle = "#26201a";
        ctx.lineWidth = 2.0;
        ctx.stroke();
        inkLine(ctx, cx, by - 14, cx, by + 18, "#26201a", 3.0, 0.8, rng);
      };
      drawCypress(330, 772, 220);
      drawCypress(386, 774, 170);
      drawCypress(712, 764, 240);
      drawCypress(660, 766, 165);

      // Minimal inked Tuscan archway center
      ctx.save();
      ctx.translate(W / 2, 665);
      ctx.strokeStyle = "#26201a";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-78, 96);
      ctx.lineTo(-78, -28);
      ctx.arc(0, -28, 78, Math.PI, 0);
      ctx.lineTo(78, 96);
      ctx.stroke();
      inkHatch(ctx, 0, 26, 118, 120, 9, 0.6, "#8c422c", 0.22, rng);
      ctx.restore();
    },
  },

  korea: {
    paper: "#faf6ed",
    ink: "#1e1f26",
    accent: "#c2343e",
    wash1: "#25589e",
    wash2: "#df8f9e",
    seal: "KR",
    drawArt(ctx, rng) {
      // Soft dawn mountain sumi-ink washes
      washBlob(ctx, W * 0.5, H * 0.68, 340, 120, "#68788c", 0.26, rng, 0);
      washBlob(ctx, W * 0.48, H * 0.5, 195, 195, "#e8edf2", 0.4, rng, 0);

      // Minimalist Taegeuk red/blue watercolor brush circle centerpiece
      ctx.save();
      ctx.translate(W / 2, H / 2 - 14);
      ctx.beginPath();
      ctx.arc(0, 0, 128, Math.PI, 0);
      ctx.arc(64, 0, 64, 0, Math.PI, false);
      ctx.arc(-64, 0, 64, 0, Math.PI, true);
      ctx.fillStyle = hexToRgba("#c83640", 0.85);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, 128, 0, Math.PI);
      ctx.arc(-64, 0, 64, Math.PI, 0, false);
      ctx.arc(64, 0, 64, Math.PI, 0, true);
      ctx.fillStyle = hexToRgba("#1e549e", 0.85);
      ctx.fill();

      inkCircle(ctx, 0, 0, 130, "#1e1f26", 2.2, 2.0, rng, 2);
      ctx.restore();

      // Hand-inked sweeping cherry blossom branch with watercolor petal dabs
      ctx.strokeStyle = "#2b201b";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(100, 410);
      ctx.quadraticCurveTo(320, 450, 450, 390);
      ctx.moveTo(270, 424);
      ctx.quadraticCurveTo(360, 495, 420, 520);
      ctx.stroke();

      const blossoms = [
        [220, 420], [278, 430], [340, 410], [404, 400], [452, 390],
        [355, 488], [412, 514], [190, 455], [308, 390],
      ];
      blossoms.forEach(([bx, by]) => {
        washBlob(ctx, bx, by, 22 + rng() * 14, 18 + rng() * 10, "#ea96ab", 0.68, rng, rng() * 3);
      });
      paintSplatter(ctx, 320, 460, 200, 22, "#e88da4", 0.45, rng, 2, 4.5);

      // Four minimal hand-inked trigrams around the Taegeuk
      const drawTri = (cx, cy, ang, broken) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.fillStyle = "#1e1f26";
        broken.forEach((isB, idx) => {
          const y = (idx - 1) * 20 - 5;
          if (isB) {
            ctx.fillRect(-38, y, 33, 10);
            ctx.fillRect(5, y, 33, 10);
          } else {
            ctx.fillRect(-38, y, 76, 10);
          }
        });
        ctx.restore();
      };
      drawTri(W / 2 - 205, H / 2 - 190, -0.78, [false, false, false]);
      drawTri(W / 2 + 205, H / 2 - 190, 0.78, [true, false, true]);
      drawTri(W / 2 - 205, H / 2 + 165, 0.78, [false, true, false]);
      drawTri(W / 2 + 205, H / 2 + 165, -0.78, [true, true, true]);
    },
  },

  bosnia: {
    paper: "#f3f1eb",
    ink: "#162038",
    accent: "#d9a627",
    wash1: "#1f3e7a",
    wash2: "#e8be42",
    seal: "BiH",
    drawArt(ctx, rng) {
      // Twilight Prussian blue & golden-ochre watercolor sky wash
      washBlob(ctx, W * 0.5, H * 0.42, 340, 210, "#1c3870", 0.42, rng, 0);
      washBlob(ctx, W * 0.5, H * 0.56, 260, 110, "#eab838", 0.45, rng, 0);
      // Emerald river wash below
      washBlob(ctx, W * 0.5, H * 0.72, 320, 100, "#2c7a78", 0.38, rng, 0);

      // Hand-inked iconic Stari Most arched stone bridge
      ctx.save();
      ctx.translate(W / 2, 700);
      ctx.fillStyle = hexToRgba("#efe4cb", 0.92);
      ctx.strokeStyle = "#162038";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-290, 56);
      ctx.lineTo(-290, 6);
      ctx.lineTo(0, -108);
      ctx.lineTo(290, 6);
      ctx.lineTo(290, 56);
      ctx.lineTo(190, 56);
      ctx.arc(0, 56, 190, 0, Math.PI, true);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate stone watchtowers on each bank
      [-248, 196].forEach((tx) => {
        inkRect(ctx, tx, -84, 52, 138, "#162038", 2.4, 1.2, rng);
        inkHatch(ctx, tx + 26, -16, 40, 120, 10, 0, "#162038", 0.16, rng);
      });

      // Shimmering watercolor river ripples underneath the arch
      for (let i = 0; i < 9; i++) {
        const y = 78 + i * 20;
        const w = 190 - i * 12;
        inkLine(ctx, -w, y, w, y, hexToRgba("#162038", 0.38), 1.6, 2.2, rng);
      }
      ctx.restore();

      // Diagonal cluster of golden ink stars echoing the flag
      for (let i = 0; i < 7; i++) {
        const sx = 280 + i * 74;
        const sy = 490 - i * 24;
        drawInkSparkle(ctx, sx, sy, 12 + (i % 2) * 5, "#ffffff");
      }
    },
  },

  ukraine: {
    paper: "#f7f4eb",
    ink: "#16294a",
    accent: "#d6a418",
    wash1: "#1a64c2",
    wash2: "#f0c429",
    seal: "UA",
    drawArt(ctx, rng) {
      // Iconic cobalt sky wash meeting sunlit golden-ochre wheat field
      washBlob(ctx, W * 0.5, H * 0.42, 370, 210, "#1c67c4", 0.48, rng, 0);
      washBlob(ctx, W * 0.5, H * 0.65, 370, 185, "#f0c224", 0.52, rng, 0);
      washBlob(ctx, W * 0.5, H * 0.54, 170, 90, "#fff2ad", 0.48, rng, 0);

      // Crisp inked horizon line
      inkLine(ctx, 130, 742, W - 130, 742, hexToRgba("#16294a", 0.7), 2.4, 2.6, rng);

      // Hand-inked golden wheat stalks rising across foreground
      const stalks = [240, 310, 390, 465, 558, 635, 712, 784];
      stalks.forEach((sx, idx) => {
        const h = 150 + (idx % 3) * 44;
        const lean = (idx - 3.5) * 14;
        ctx.save();
        ctx.strokeStyle = "#16294a";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sx, 890);
        ctx.quadraticCurveTo(sx + lean * 0.4, 890 - h * 0.55, sx + lean, 890 - h);
        ctx.stroke();

        // Wheat grain kernels
        for (let k = 0; k < 5; k++) {
          const t = 0.52 + k * 0.1;
          const kx = sx + lean * t;
          const ky = 890 - h * t;
          [-1, 1].forEach((side) => {
            ctx.fillStyle = "#e8b41c";
            ctx.strokeStyle = "#16294a";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(kx + side * 9, ky, 5, 11, side * 0.45, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }
        ctx.restore();
      });
    },
  },

  gta6: {
    paper: "#f9f1f4",
    ink: "#22122e",
    accent: "#db3e85",
    wash1: "#db3e85",
    wash2: "#ff9b54",
    seal: "VI",
    drawArt(ctx, rng) {
      // Wet-on-wet Vice City sunset watercolor wash
      washBlob(ctx, W * 0.5, H * 0.44, 340, 210, "#5b2482", 0.34, rng, 0);
      washBlob(ctx, W * 0.48, H * 0.54, 310, 170, "#e3428b", 0.38, rng, 0);
      washBlob(ctx, W * 0.54, H * 0.64, 280, 140, "#ff9952", 0.38, rng, 0);

      // Sliced retro sunset disc
      ctx.save();
      ctx.translate(W / 2, H * 0.56);
      const sg = ctx.createLinearGradient(0, -170, 0, 170);
      sg.addColorStop(0, "#fff29e");
      sg.addColorStop(0.55, "#ff7961");
      sg.addColorStop(1, "#d92d8f");
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 168, 0, Math.PI * 2);
      ctx.fill();
      // Subtle paper slices across bottom half of sun
      ctx.fillStyle = "#f9f1f4";
      [48, 86, 118].forEach((sy, i) => {
        ctx.fillRect(-176, sy, 352, 8 + i * 3);
      });
      inkCircle(ctx, 0, 0, 170, "#22122e", 2.4, 2.2, rng, 2);
      ctx.restore();

      // Hand-inked shoreline palm tree silhouettes framing the sunset
      drawInkPalm(ctx, 215, 920, 1.15, 1, "#1e1029", rng);
      drawInkPalm(ctx, 815, 920, 1.05, -1, "#1e1029", rng);

      // Calm horizon water ink lines
      inkLine(ctx, 140, 812, W - 140, 812, "#22122e", 2.4, 2.0, rng);
      for (let i = 0; i < 6; i++) {
        inkLine(ctx, 240 + i * 18, 836 + i * 16, W - 240 - i * 18, 836 + i * 16, hexToRgba("#22122e", 0.45), 1.4, 2.0, rng);
      }
    },
  },

  pedro: {
    paper: "#f7efe4",
    ink: "#2d1218",
    accent: "#b82d3a",
    wash1: "#8c1d2c",
    wash2: "#e0ad43",
    seal: "ES",
    drawArt(ctx, rng) {
      washBlob(ctx, W * 0.5, H * 0.5, 290, 250, "#8c1d2c", 0.34, rng, 0);
      washBlob(ctx, W * 0.5, H * 0.44, 190, 160, "#e6b44c", 0.34, rng, 0.2);

      // Hand-inked ornate Moorish horseshoe arch (Seville)
      ctx.save();
      ctx.translate(W / 2, 690);
      inkCircle(ctx, 0, -52, 206, "#c49430", 2.4, 2.0, rng, 2);

      ctx.strokeStyle = "#2d1218";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-124, 155);
      ctx.lineTo(-124, 22);
      ctx.arc(0, -48, 142, 2.6, 0.54, false);
      ctx.lineTo(124, 155);
      ctx.stroke();

      // Delicate hanging brass lantern inside arch
      inkLine(ctx, 0, -190, 0, -76, "#2d1218", 2.2, 0.8, rng);
      ctx.fillStyle = "#e6b44c";
      ctx.strokeStyle = "#2d1218";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -78);
      ctx.lineTo(28, -32);
      ctx.lineTo(18, 22);
      ctx.lineTo(0, 42);
      ctx.lineTo(-18, 22);
      ctx.lineTo(-28, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      inkHatch(ctx, 0, 96, 210, 82, 10, -0.5, "#59151f", 0.18, rng);
      ctx.restore();
    },
  },

  andrey: {
    paper: "#f1efe9",
    ink: "#1f232c",
    accent: "#d95d24",
    wash1: "#3a4152",
    wash2: "#e06c32",
    seal: "✦",
    drawArt(ctx, rng) {
      washBlob(ctx, W * 0.5, H * 0.5, 290, 260, "#3a4152", 0.34, rng, -0.1);
      washBlob(ctx, W * 0.58, H * 0.44, 180, 140, "#e56a2e", 0.38, rng, 0.25);
      paintSplatter(ctx, W / 2, H / 2, 320, 46, "#1f232c", 0.3, rng, 1.2, 4.0);

      ctx.save();
      ctx.translate(W / 2, H / 2 - 12);
      // Hand-inked orbital ellipses
      ctx.strokeStyle = "#1f232c";
      ctx.lineWidth = 2.2;
      [-0.45, 0.35].forEach((rot) => {
        ctx.save();
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 250, 92, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // Retro ringed planet in burnt orange watercolor
      ctx.fillStyle = hexToRgba("#e56a2e", 0.85);
      ctx.beginPath();
      ctx.arc(0, 0, 108, 0, Math.PI * 2);
      ctx.fill();
      inkHatch(ctx, 36, 22, 128, 128, 9, -0.7, "#1f232c", 0.24, rng);
      inkCircle(ctx, 0, 0, 108, "#1f232c", 3.0, 2.0, rng, 2);

      // Tiny inked satellite star orbiting upper right
      drawInkSparkle(ctx, 185, -135, 18, "#d95d24");
      drawInkSparkle(ctx, -195, 125, 15, "#1f232c");
      ctx.restore();
    },
  },

  sky: {
    paper: "#f0f7fc",
    ink: "#1a385c",
    accent: "#2980c7",
    wash1: "#6eb6ed",
    wash2: "#f5c458",
    seal: "☀",
    drawArt(ctx, rng) {
      // Airy cerulean watercolor sky & buttercream clouds
      washBlob(ctx, W * 0.5, H * 0.42, 340, 220, "#63b1eb", 0.36, rng, 0);
      washBlob(ctx, W * 0.36, H * 0.62, 220, 110, "#9ad0f5", 0.38, rng, 0);
      washBlob(ctx, W * 0.66, H * 0.58, 190, 95, "#ffffff", 0.65, rng, 0);
      washBlob(ctx, W * 0.56, H * 0.4, 90, 90, "#f5be42", 0.72, rng, 0);

      inkCircle(ctx, W * 0.56, H * 0.4, 78, "#1a385c", 2.0, 2.2, rng, 2);

      // Hand-inked soaring paper plane & dashed trail
      ctx.save();
      ctx.setLineDash([12, 12]);
      ctx.strokeStyle = hexToRgba("#1a385c", 0.5);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(190, 810);
      ctx.quadraticCurveTo(390, 740, 480, 620);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.translate(532, 578);
      ctx.rotate(-0.42);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#1a385c";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-70, -18);
      ctx.lineTo(86, 0);
      ctx.lineTo(-42, 52);
      ctx.lineTo(-22, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      inkLine(ctx, -22, 10, 86, 0, "#1a385c", 2.0, 0.8, rng);
      ctx.restore();
    },
  },

  mango: {
    paper: "#faf3e6",
    ink: "#2b2018",
    accent: "#c95b38",
    wash1: "#e89a38",
    wash2: "#4b7aa8",
    seal: "✎",
    drawArt(ctx, rng) {
      // Expressive studio watercolor washes behind the palette
      washBlob(ctx, W * 0.44, H * 0.46, 250, 190, "#f0c26e", 0.34, rng, -0.25);
      washBlob(ctx, W * 0.62, H * 0.56, 220, 170, "#e06d53", 0.24, rng, 0.32);
      washBlob(ctx, W * 0.38, H * 0.6, 175, 145, "#5b8ab8", 0.22, rng, 0.12);

      // Sweeping expressive brushstroke arc around the centerpiece
      ctx.save();
      ctx.strokeStyle = hexToRgba("#c95b38", 0.28);
      ctx.lineWidth = 22;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 + 4, 242, -2.55, -0.65);
      ctx.stroke();

      ctx.strokeStyle = hexToRgba("#4b7aa8", 0.24);
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 + 4, 252, 0.45, 2.2);
      ctx.stroke();
      ctx.restore();

      // ---- Hand-inked Wooden Artist Palette ----
      ctx.save();
      ctx.translate(W / 2, H / 2 + 12);
      ctx.rotate(-0.14);

      const tracePalette = () => {
        ctx.beginPath();
        ctx.moveTo(-210, -28);
        ctx.bezierCurveTo(-228, -162, -62, -206, 98, -162);
        ctx.bezierCurveTo(222, -126, 254, -8, 212, 92);
        ctx.bezierCurveTo(176, 178, 68, 198, -18, 152);
        ctx.bezierCurveTo(-72, 122, -48, 56, -108, 44);
        ctx.bezierCurveTo(-162, 34, -198, 56, -210, -28);
        ctx.closePath();
      };

      // Warm cream-oak wood wash fill
      tracePalette();
      const woodGrad = ctx.createRadialGradient(-40, -50, 20, 10, 10, 245);
      woodGrad.addColorStop(0, "#f2e1c2");
      woodGrad.addColorStop(0.68, "#dfc194");
      woodGrad.addColorStop(1, "#bd9362");
      ctx.fillStyle = woodGrad;
      ctx.fill();

      // Subtle clipped wood-grain hatching
      ctx.save();
      tracePalette();
      ctx.clip();
      inkHatch(ctx, 18, 42, 380, 220, 16, 0.14, "#6e4c2a", 0.14, rng);
      ctx.restore();

      // Crisp double-pass dip-pen outline
      tracePalette();
      ctx.strokeStyle = "#2b2018";
      ctx.lineWidth = 3.4;
      ctx.lineJoin = "round";
      ctx.stroke();

      // Thumb hole (carved open back to paper color)
      ctx.save();
      ctx.translate(-128, -18);
      ctx.rotate(-0.3);
      ctx.fillStyle = "#faf3e6";
      ctx.strokeStyle = "#2b2018";
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 6 lush watercolor paint dabs around the palette rim
      const dabs = [
        [-94, -124, "#e05a3a", 28],
        [-4, -138, "#f0b429", 30],
        [88, -110, "#4b7aa8", 27],
        [152, -38, "#4c9160", 28],
        [140, 56, "#8658a8", 26],
        [68, 122, "#d97d1c", 27],
      ];
      dabs.forEach(([dx, dy, col, r]) => {
        washBlob(ctx, dx, dy, r * 1.15, r * 0.9, col, 0.88, rng, rng() * 3);
        ctx.save();
        ctx.strokeStyle = hexToRgba("#2b2018", 0.65);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(dx, dy, r * 0.98, r * 0.78, rng() * 0.4, 0, Math.PI * 2);
        ctx.stroke();
        // Tiny gouache specular highlight
        ctx.fillStyle = "rgba(255,255,255,0.58)";
        ctx.beginPath();
        ctx.arc(dx - r * 0.28, dy - r * 0.26, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();

      // ---- Crossed Fine Artist Paintbrush (tilted diagonally across palette) ----
      ctx.save();
      ctx.translate(W / 2 - 22, H / 2 + 6);
      ctx.rotate(-0.72);

      // Tapered wooden handle
      ctx.fillStyle = "#8a4f2d";
      ctx.strokeStyle = "#2b2018";
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-245, -7);
      ctx.quadraticCurveTo(-80, -14, 92, -13);
      ctx.lineTo(92, 13);
      ctx.quadraticCurveTo(-80, 14, -245, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Brushed silver metal ferrule
      ctx.fillStyle = "#c9ced6";
      ctx.beginPath();
      ctx.rect(92, -13, 56, 26);
      ctx.fill();
      ctx.stroke();
      inkLine(ctx, 112, -12, 112, 12, "#2b2018", 1.4, 0.4, rng);
      inkLine(ctx, 134, -12, 134, 12, "#2b2018", 1.4, 0.4, rng);

      // Tapered sable bristles dipped in warm vermilion pigment
      ctx.fillStyle = "#2b2018";
      ctx.beginPath();
      ctx.moveTo(148, -12);
      ctx.quadraticCurveTo(188, -18, 224, 0);
      ctx.quadraticCurveTo(188, 18, 148, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#e05a3a";
      ctx.beginPath();
      ctx.moveTo(192, -9);
      ctx.quadraticCurveTo(212, -6, 228, 0);
      ctx.quadraticCurveTo(212, 6, 192, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // ---- Crossed Classic Dip Pen Nib (echoing ink illustration) ----
      ctx.save();
      ctx.translate(W / 2 + 24, H / 2 + 12);
      ctx.rotate(0.68);

      // Slender ebony pen holder
      ctx.fillStyle = "#2b2018";
      ctx.beginPath();
      ctx.moveTo(-235, -5);
      ctx.quadraticCurveTo(-75, -12, 92, -10);
      ctx.lineTo(92, 10);
      ctx.quadraticCurveTo(-75, 12, -235, 5);
      ctx.closePath();
      ctx.fill();

      // Brass/gold nib silhouette
      ctx.fillStyle = "#e6b85c";
      ctx.strokeStyle = "#2b2018";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(92, -11);
      ctx.lineTo(136, -24);
      ctx.quadraticCurveTo(176, -12, 214, 0);
      ctx.quadraticCurveTo(176, 12, 136, 24);
      ctx.lineTo(92, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Breather hole & split tine ink line
      ctx.fillStyle = "#2b2018";
      ctx.beginPath();
      ctx.arc(146, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      inkLine(ctx, 151, 0, 212, 0, "#2b2018", 2.0, 0.2, rng);
      ctx.restore();

      // Playful painter splatters around the tools
      paintSplatter(ctx, W / 2 + 130, H / 2 - 140, 120, 18, "#e05a3a", 0.55, rng, 1.5, 4.5);
      paintSplatter(ctx, W / 2 - 145, H / 2 + 135, 120, 18, "#4b7aa8", 0.5, rng, 1.5, 4.2);
      paintSplatter(ctx, W / 2 + 140, H / 2 + 140, 100, 14, "#f0b429", 0.55, rng, 1.5, 4.0);
    },
  },
};

// ============================================================================
// Public Cover Renderers
// ============================================================================

export function drawMemberFrontCover(ctx, member, year = 2026) {
  const key = getThemeKey(member);
  const theme = THEMES[key] || THEMES.rezero;
  // Seed deterministically from theme key so renders are rock-steady
  let seed = 1337;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  const rng = mulberry32(seed);

  drawColdPressPaper(ctx, theme.paper, rng);
  theme.drawArt(ctx, rng);
  drawEditorialFrame(ctx, theme.ink, theme.accent, rng);
  drawBookEdgeShadow(ctx, false);
  drawEditorialTypography(ctx, member, year, theme.ink, theme.accent, rng);
}

export function drawMemberBackCover(ctx, member) {
  const key = getThemeKey(member);
  const theme = THEMES[key] || THEMES.rezero;
  let seed = 4242;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) >>> 0;
  const rng = mulberry32(seed);

  drawColdPressPaper(ctx, theme.paper, rng);
  washBlob(ctx, W / 2, H / 2 - 12, 220, 210, theme.wash1, 0.28, rng, -0.2);
  washBlob(ctx, W / 2 + 40, H / 2 + 30, 145, 135, theme.wash2, 0.2, rng, 0.3);
  paintSplatter(ctx, W / 2, H / 2, 260, 26, theme.accent, 0.22, rng);

  // Hand-inked centered publisher seal
  inkCircle(ctx, W / 2, H / 2 - 12, 118, theme.ink, 2.6, 2.2, rng, 2);
  inkCircle(ctx, W / 2, H / 2 - 12, 102, hexToRgba(theme.accent, 0.72), 1.4, 1.8, rng, 1);

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = theme.ink;
  ctx.font = `700 66px ${SERIF}`;
  ctx.fillText(theme.seal || "26", W / 2, H / 2 - 18);
  ctx.fillStyle = hexToRgba(theme.ink, 0.7);
  ctx.font = `600 15px ${MONO}`;
  ctx.fillText("LE DORPS", W / 2, H / 2 + 34);
  ctx.restore();

  drawEditorialFrame(ctx, theme.ink, theme.accent, rng);
  drawBookEdgeShadow(ctx, true);

  ctx.save();
  ctx.textAlign = "center";
  ctx.fillStyle = hexToRgba(theme.ink, 0.65);
  ctx.font = `600 16px ${MONO}`;
  ctx.fillText("LE DORPS SERVER  ·  DORPS WRAPPED 26", W / 2, H - 134);
  ctx.restore();
}
