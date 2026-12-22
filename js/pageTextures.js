/**
 * High-DPI Canvas Texture Renderer for 3D WebGL Book Pages
 * --------------------------------------------------------
 * Draws each cover and spread page cleanly at 1024x1380 with Inter & JetBrains Mono
 * so the curved 3D WebGL page meshes stay razor-sharp under directional lighting.
 */

import * as THREE from "https://esm.sh/three@0.170.0";
import { CONFIG, SERVER_STATS } from "../data/members.js";

const TEX_W = 1024;
const TEX_H = 1380;

const SANS = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const HAND = '"Caveat", cursive';

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function makeCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = TEX_W;
  canvas.height = TEX_H;
  const ctx = canvas.getContext("2d");
  return { canvas, ctx };
}

function toTexture(canvas, maxAnisotropy = 8) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPaperBase(ctx, bgColor, side) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Subtle organic paper grain
  ctx.save();
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * TEX_W;
    const y = Math.random() * TEX_H;
    ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.018)" : "rgba(255,255,255,0.025)";
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  // Soft spine gutter shading
  const grad =
    side === "right"
      ? ctx.createLinearGradient(0, 0, 110, 0)
      : ctx.createLinearGradient(TEX_W, 0, TEX_W - 110, 0);
  grad.addColorStop(0, "rgba(20, 14, 8, 0.24)");
  grad.addColorStop(0.28, "rgba(20, 14, 8, 0.08)");
  grad.addColorStop(1, "rgba(20, 14, 8, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(side === "right" ? 0 : TEX_W - 110, 0, 110, TEX_H);

  // Subtle outer margin vignette
  ctx.strokeStyle = "rgba(0,0,0,0.05)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, TEX_W - 4, TEX_H - 4);
}

function drawPageTag(ctx, numStr, kicker, darkTheme = false) {
  ctx.save();
  ctx.fillStyle = darkTheme ? "#ffffff" : "#181a1f";
  roundRect(ctx, 76, 68, 92, 36, 18);
  ctx.fill();

  ctx.fillStyle = darkTheme ? "#354cd1" : "#ffffff";
  ctx.font = `700 18px ${MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(numStr, 122, 87);

  ctx.fillStyle = darkTheme ? "rgba(255,255,255,0.78)" : "rgba(24,26,31,0.65)";
  ctx.font = `600 18px ${MONO}`;
  ctx.textAlign = "left";
  ctx.fillText(kicker, 188, 87);
  ctx.restore();
}

function drawPerforatedWatermark(ctx, dark = false) {
  ctx.save();
  ctx.fillStyle = dark ? "rgba(255,255,255,0.22)" : "rgba(24,26,31,0.18)";
  ctx.font = `600 18px ${MONO}`;
  ctx.textAlign = "center";
  const letters = "LEDORPS".split("");
  letters.forEach((ch, idx) => {
    ctx.fillText(ch, TEX_W - 34, 340 + idx * 46);
  });
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text).split(/\s+/);
  let line = "";
  let cy = y;
  let count = 0;

  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineHeight;
      count++;
      if (count >= maxLines - 1) {
        const rest = words.slice(i).join(" ");
        ctx.fillText(rest, x, cy, maxWidth);
        return cy + lineHeight;
      }
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, cy);
    cy += lineHeight;
  }
  return cy;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// ============================================================================
// Cover Textures
// ============================================================================

async function renderFrontCoverTexture(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  const coverImg = await loadImage("./assets/book-cover.jpg");

  if (coverImg) {
    ctx.drawImage(coverImg, 0, 0, TEX_W, TEX_H);
  } else {
    ctx.fillStyle = "#192744";
    ctx.fillRect(0, 0, TEX_W, TEX_H);
  }

  // Subtle spine shadow & gold border highlight
  const spineGrad = ctx.createLinearGradient(0, 0, 72, 0);
  spineGrad.addColorStop(0, "rgba(0,0,0,0.45)");
  spineGrad.addColorStop(0.55, "rgba(0,0,0,0.06)");
  spineGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 72, TEX_H);

  // Clean gold-foil title in top clear area
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(235, 206, 134, 0.88)";
  ctx.font = `600 22px ${MONO}`;
  ctx.fillText("LE DORPS SERVER", TEX_W / 2, 165);

  const goldGrad = ctx.createLinearGradient(0, 195, 0, 265);
  goldGrad.addColorStop(0, "#fff2cc");
  goldGrad.addColorStop(0.55, "#e4bf6b");
  goldGrad.addColorStop(1, "#b88e3a");
  ctx.fillStyle = goldGrad;
  ctx.font = `800 62px ${SANS}`;
  ctx.fillText("DORPS WRAPPED 26", TEX_W / 2, 245);

  // Member name in bottom clear area
  ctx.fillStyle = "#f4dc9e";
  ctx.font = `600 28px ${MONO}`;
  ctx.fillText(member.name.toUpperCase(), TEX_W / 2, TEX_H - 178);

  ctx.fillStyle = "rgba(235, 206, 134, 0.65)";
  ctx.font = `500 18px ${MONO}`;
  ctx.fillText(`EDITION ${CONFIG.year}`, TEX_W / 2, TEX_H - 134);

  return toTexture(canvas, maxAniso);
}

function renderBackCoverTexture(maxAniso) {
  const { canvas, ctx } = makeCanvas();
  const bg = ctx.createRadialGradient(TEX_W * 0.5, TEX_H * 0.48, 80, TEX_W * 0.5, TEX_H * 0.5, 860);
  bg.addColorStop(0, "#213358");
  bg.addColorStop(1, "#131e36");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Fine woven linen texture
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < TEX_H; y += 6) ctx.fillRect(0, y, TEX_W, 1.5);
  for (let x = 0; x < TEX_W; x += 6) ctx.fillRect(x, 0, 1.5, TEX_H);

  // Gold double border
  ctx.strokeStyle = "rgba(230, 198, 120, 0.45)";
  ctx.lineWidth = 3;
  ctx.strokeRect(72, 72, TEX_W - 144, TEX_H - 144);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(86, 86, TEX_W - 172, TEX_H - 172);

  // Center medallion
  ctx.beginPath();
  ctx.arc(TEX_W / 2, TEX_H / 2 - 20, 110, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(230, 198, 120, 0.5)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#e6c678";
  ctx.font = `800 66px ${SANS}`;
  ctx.fillText("26", TEX_W / 2, TEX_H / 2 - 2);
  ctx.font = `600 18px ${MONO}`;
  ctx.fillText("LE DORPS", TEX_W / 2, TEX_H / 2 + 38);

  ctx.fillStyle = "rgba(230, 198, 120, 0.72)";
  ctx.font = `500 20px ${MONO}`;
  ctx.fillText("LE DORPS SERVER · DORPS WRAPPED 26", TEX_W / 2, TEX_H - 140);

  return toTexture(canvas, maxAniso);
}

// ============================================================================
// Spread 01 — Identity (Left) & Monthly Stamps (Right)
// ============================================================================

async function renderSpread01Left(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "left");
  drawPageTag(ctx, "№ 01", "YOUR YEAR · IDENTITY");

  // Avatar box with coral offset shadow
  const ax = 76;
  const ay = 148;
  const as = 390;
  ctx.fillStyle = "#ee6a6d";
  ctx.fillRect(ax + 16, ay + 16, as, as);
  ctx.fillStyle = "#eaeff9";
  ctx.fillRect(ax, ay, as, as);
  ctx.strokeStyle = "rgba(56, 79, 214, 0.22)";
  ctx.lineWidth = 3;
  ctx.strokeRect(ax, ay, as, as);

  const avatarImg = await loadImage(member.avatarUrl);
  if (avatarImg) {
    ctx.drawImage(avatarImg, ax, ay, as, as);
  } else {
    ctx.beginPath();
    ctx.arc(ax + as / 2, ay + as / 2, 118, 0, Math.PI * 2);
    ctx.fillStyle = "#384fd6";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 96px ${SANS}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(member.initials, ax + as / 2, ay + as / 2 + 4);
  }

  // Quick stats on right of avatar
  const sx = 520;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#62656e";
  ctx.font = `600 20px ${MONO}`;
  ctx.fillText("ACTIVE DAYS", sx, 195);
  ctx.fillStyle = "#384fd6";
  ctx.font = `800 62px ${SANS}`;
  ctx.fillText(fmt(member.activeDays), sx, 266);

  ctx.strokeStyle = "rgba(24,26,31,0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, 304);
  ctx.lineTo(TEX_W - 84, 304);
  ctx.stroke();

  ctx.fillStyle = "#62656e";
  ctx.font = `600 20px ${MONO}`;
  ctx.fillText("TOTAL MESSAGES", sx, 355);
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 62px ${SANS}`;
  ctx.fillText(fmt(member.messagesTotal), sx, 426);

  // Member name
  ctx.fillStyle = "#384fd6";
  ctx.font = `800 84px ${SANS}`;
  ctx.fillText(member.name.toUpperCase(), 76, 680, TEX_W - 152);

  ctx.fillStyle = "#5f636e";
  ctx.font = `500 24px ${MONO}`;
  ctx.fillText(`${member.handle} · LE DORPS SERVER`, 76, 730);

  // Authentic Passport MRZ box
  ctx.fillStyle = "rgba(24,26,31,0.06)";
  roundRect(ctx, 76, TEX_H - 220, TEX_W - 152, 136, 14);
  ctx.fill();

  const cleanName = member.shortName.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const peak = member.busiestMonth.slice(0, 3).toUpperCase();
  const line1 = `P<DORP<<${cleanName}<<LE<DORPS<SERVER<2026`.padEnd(42, "<").slice(0, 42);
  const line2 = `DW26<<${member.activeDays}D<<${member.messagesTotal}MSG<<PEAK<${peak}`.padEnd(42, "<").slice(0, 42);

  ctx.fillStyle = "#484b54";
  ctx.font = `500 21px ${MONO}`;
  ctx.fillText(line1, 102, TEX_H - 162);
  ctx.fillText(line2, 102, TEX_H - 120);

  return toTexture(canvas, maxAniso);
}

function renderSpread01Right(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 68px ${SANS}`;
  ctx.fillText("YOUR YEAR, STAMPED", 84, 160);

  ctx.fillStyle = "#3e414a";
  ctx.font = `400 32px ${SANS}`;
  wrapText(
    ctx,
    `You showed up on ${fmt(member.activeDays)} days in ${CONFIG.year}. ${member.busiestMonth} was your loudest month.`,
    84,
    220,
    TEX_W - 180,
    44
  );

  // 12 Monthly Circular Stamps (4x3 grid)
  const peakCount = Math.max(...member.monthlyActivity.map((m) => m.count), 1);
  const startX = 175;
  const startY = 430;
  const colGap = 205;
  const rowGap = 205;

  member.monthlyActivity.forEach((m, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cx = startX + col * colGap;
    const cy = startY + row * rowGap;
    const isPeak = m.count === peakCount && m.count > 0;
    const isActive = m.count > 0;

    ctx.save();
    ctx.translate(cx, cy);
    if (isPeak) ctx.rotate(-0.1);

    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    if (isPeak) {
      ctx.fillStyle = "#384fd6";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.strokeStyle = "#ee6a6d";
      ctx.lineWidth = 6;
      ctx.stroke();
    } else if (isActive) {
      ctx.fillStyle = "rgba(56, 79, 214, 0.08)";
      ctx.fill();
      ctx.strokeStyle = "#384fd6";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else {
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = "rgba(24,26,31,0.25)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = isPeak ? "#ffffff" : isActive ? "#384fd6" : "#8b8e96";
    ctx.font = `800 30px ${SANS}`;
    ctx.fillText(m.month, 0, -2);
    ctx.font = `600 18px ${MONO}`;
    ctx.fillText(isActive ? `${(m.count / 1000).toFixed(1)}k` : "QUIET", 0, 26);
    ctx.restore();
  });

  // Tilted "HELLO my name is" badge
  ctx.save();
  ctx.translate(TEX_W - 220, TEX_H - 185);
  ctx.rotate(-0.14);
  ctx.shadowColor = "rgba(0,0,0,0.16)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, -150, -92, 300, 184, 18);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = "#dc484d";
  ctx.lineWidth = 8;
  roundRect(ctx, -150, -92, 300, 184, 18);
  ctx.stroke();

  ctx.fillStyle = "#dc484d";
  roundRect(ctx, -150, -92, 300, 66, [18, 18, 0, 0]);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 30px ${SANS}`;
  ctx.fillText("HELLO", 0, -56);
  ctx.font = `500 15px ${SANS}`;
  ctx.fillText("my name is", 0, -35);

  ctx.fillStyle = "#181a1f";
  ctx.font = `700 58px ${HAND}`;
  ctx.fillText(member.shortName, 0, 42);

  ctx.fillStyle = "#dc484d";
  roundRect(ctx, -150, 64, 300, 28, [0, 0, 18, 18]);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `600 13px ${MONO}`;
  ctx.fillText("LE DORPS · CLASS OF 2026", 0, 83);
  ctx.restore();

  return toTexture(canvas, maxAniso);
}

// ============================================================================
// Spread 02 — Coral Messages Sent
// ============================================================================

function renderSpread02Left(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#ee6a6d", "left");
  drawPageTag(ctx, "№ 02", "MESSAGES SENT");

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 186px ${SANS}`;
  ctx.fillText(fmt(member.messagesTotal), 74, 480, TEX_W - 140);

  ctx.font = `500 68px ${SANS}`;
  ctx.fillText("messages sent.", 78, 575);

  ctx.fillStyle = "rgba(24,26,31,0.75)";
  ctx.font = `600 22px ${MONO}`;
  ctx.fillText(`ENOUGH TEXT TO FILL ${member.bookEquivalent.toUpperCase()}`, 78, TEX_H - 96);

  return toTexture(canvas, maxAniso);
}

function renderSpread02Right(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#ee6a6d", "right");
  drawPerforatedWatermark(ctx);

  const rows = [
    { val: fmt(member.avgPerDay), label: "messages per active day" },
    { val: fmt(member.topChannelMessages), label: `in ${member.topChannel}` },
    { val: `${fmt(member.longestStreak)} days`, label: "longest daily streak" },
  ];

  rows.forEach((r, idx) => {
    const y = 175 + idx * 230;
    ctx.strokeStyle = "rgba(24,26,31,0.4)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(86, y);
    ctx.lineTo(TEX_W - 96, y);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#181a1f";
    ctx.font = `700 84px ${SANS}`;
    ctx.fillText(r.val, 86, y + 102);

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(24,26,31,0.85)";
    ctx.font = `500 28px ${SANS}`;
    ctx.fillText(r.label, TEX_W - 96, y + 150);
  });

  // Vintage green archetype stamp
  ctx.save();
  ctx.translate(TEX_W - 255, TEX_H - 180);
  ctx.rotate(-0.08);
  ctx.fillStyle = "#f5f1e7";
  roundRect(ctx, -165, -72, 330, 144, 16);
  ctx.fill();
  ctx.strokeStyle = "#2b7a54";
  ctx.lineWidth = 6;
  roundRect(ctx, -165, -72, 330, 144, 16);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#2b7a54";
  ctx.font = `600 16px ${MONO}`;
  ctx.fillText("LE DORPS SERVER", 0, -32);
  ctx.fillStyle = "#1c5a3c";
  ctx.font = `800 32px ${SANS}`;
  ctx.fillText(member.archetype, 0, 12);
  ctx.fillStyle = "#2b7a54";
  ctx.font = `600 15px ${MONO}`;
  ctx.fillText(member.archetypeSub, 0, 44);
  ctx.restore();

  return toTexture(canvas, maxAniso);
}

// ============================================================================
// Spread 03 — Timer Channel
// ============================================================================

function renderSpread03Left(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "left");
  drawPageTag(ctx, "№ 03", "TIMER CHANNEL");

  ctx.textAlign = "left";
  ctx.fillStyle = "#384fd6";
  ctx.font = `800 148px ${SANS}`;
  ctx.fillText(fmt(member.timerChannel.numbersCounted), 76, 330);

  ctx.fillStyle = "#181a1f";
  ctx.font = `500 42px ${SANS}`;
  ctx.fillText("numbers counted in #timer.", 78, 396);

  ctx.fillStyle = "#384fd6";
  ctx.font = `800 96px ${SANS}`;
  ctx.fillText(`${member.timerChannel.accuracy}%`, 76, 580);

  ctx.fillStyle = "#383b44";
  ctx.font = `400 32px ${SANS}`;
  ctx.fillText("counting accuracy", 390, 545);
  ctx.fillText(
    `(${member.timerChannel.ruinedCount} ruined streak${member.timerChannel.ruinedCount === 1 ? "" : "s"})`,
    390,
    588
  );

  // Milestone Progress Bar
  const bx = 76;
  const by = TEX_H - 250;
  const bw = TEX_W - 152;
  const bh = 82;
  ctx.fillStyle = "rgba(115, 206, 176, 0.18)";
  roundRect(ctx, bx, by, bw, bh, 41);
  ctx.fill();

  ctx.fillStyle = "#73ceb0";
  roundRect(ctx, bx, by, bw * (member.timerChannel.progressPercent / 100), bh, 41);
  ctx.fill();

  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = "rgba(24,26,31,0.35)";
  ctx.lineWidth = 3;
  roundRect(ctx, bx, by, bw, bh, 41);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#0e2d21";
  ctx.font = `600 28px ${SANS}`;
  ctx.fillText(`Road to ${member.timerChannel.progressTarget}`, bx + 34, by + 51);

  ctx.fillStyle = "#62656e";
  ctx.font = `600 18px ${MONO}`;
  ctx.fillText("0", bx, by + 116);
  ctx.textAlign = "center";
  ctx.fillText("2.5K", bx + bw / 2, by + 116);
  ctx.textAlign = "right";
  ctx.fillText(`${member.timerChannel.progressTarget}`, bx + bw, by + 116);

  return toTexture(canvas, maxAniso);
}

function renderSpread03Right(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  // Tilted Marathon Race Bib
  ctx.save();
  ctx.translate(TEX_W / 2 - 10, 470);
  ctx.rotate(-0.04);
  ctx.shadowColor = "rgba(0,0,0,0.12)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, -370, -230, 740, 460, 24);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.fillStyle = "#73ceb0";
  roundRect(ctx, -370, -230, 740, 74, [24, 24, 0, 0]);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#0e3426";
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText("DORPS COUNTING MARATHON · 2026", 0, -184);

  ctx.fillStyle = "#181a1f";
  ctx.font = `800 132px ${SANS}`;
  ctx.fillText(`#${fmt(member.timerChannel.highestNumber)}`, 0, 22);

  ctx.fillStyle = "#62656e";
  ctx.font = `600 21px ${MONO}`;
  ctx.fillText("HIGHEST NUMBER REACHED", 0, 76);

  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = "rgba(24,26,31,0.18)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-340, 128);
  ctx.lineTo(340, 128);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#384fd6";
  ctx.font = `700 24px ${MONO}`;
  ctx.fillText(`SERVER RANK #${member.timerChannel.rank} IN #TIMER`, 0, 186);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillStyle = "#2c2f38";
  ctx.font = `500 36px ${SANS}`;
  wrapText(ctx, member.timerChannel.milestoneLabel, 90, TEX_H - 250, TEX_W - 190, 50);

  return toTexture(canvas, maxAniso);
}

// ============================================================================
// Spread 04 — Mustard VC/Reactions + Activity Leaderboard
// ============================================================================

function renderSpread04Left(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#ecc44b", "left");
  drawPageTag(ctx, "№ 04", "VOICE & REACTIONS");

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 176px ${SANS}`;
  ctx.fillText(`${fmt(member.vcHours)}h`, 76, 360);

  ctx.font = `500 36px ${SANS}`;
  wrapText(
    ctx,
    `spent in voice chat across ${fmt(member.vcSessions)} sessions (longest marathon: ${member.longestVcHours} hrs).`,
    78,
    438,
    TEX_W - 156,
    50
  );

  ctx.strokeStyle = "#181a1f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(78, 635);
  ctx.lineTo(TEX_W - 78, 635);
  ctx.stroke();

  ctx.font = `800 108px ${SANS}`;
  ctx.fillText(fmt(member.reactionsSent), 76, 785);
  ctx.font = `500 34px ${SANS}`;
  ctx.fillText("reactions dropped on friends' messages.", 78, 845);

  // Signature emoji pill
  ctx.fillStyle = "rgba(24,26,31,0.12)";
  roundRect(ctx, 78, TEX_H - 165, 360, 74, 37);
  ctx.fill();
  ctx.fillStyle = "#181a1f";
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText(`TOP REACTION   ${member.topEmoji}`, 114, TEX_H - 120);

  return toTexture(canvas, maxAniso);
}

function renderSpread04Right(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 58px ${SANS}`;
  ctx.fillText("Activity Leaderboard", 84, 154);

  ctx.fillStyle = "#62656e";
  ctx.font = `600 20px ${MONO}`;
  ctx.fillText("TOP YAPPERS OF LE DORPS SERVER · 2026", 84, 198);

  ctx.strokeStyle = "rgba(24,26,31,0.2)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(84, 224);
  ctx.lineTo(TEX_W - 96, 224);
  ctx.stroke();

  const maxMsgs = Math.max(...SERVER_STATS.leaderboard.map((r) => r.messages), 1);
  SERVER_STATS.leaderboard.slice(0, 5).forEach((entry, idx) => {
    const y = 278 + idx * 176;
    const isMe = entry.id === member.id;

    ctx.fillStyle = isMe ? "#fff6d6" : "rgba(24,26,31,0.045)";
    roundRect(ctx, 84, y, TEX_W - 180, 146, 18);
    ctx.fill();
    if (isMe) {
      ctx.strokeStyle = "#ecc44b";
      ctx.lineWidth = 4;
      roundRect(ctx, 84, y, TEX_W - 180, 146, 18);
      ctx.stroke();
    }

    ctx.textAlign = "left";
    ctx.fillStyle = isMe ? "#384fd6" : "#62656e";
    ctx.font = `800 40px ${SANS}`;
    ctx.fillText(`#${idx + 1}`, 114, y + 72);

    ctx.fillStyle = "#181a1f";
    ctx.font = `700 34px ${SANS}`;
    ctx.fillText(entry.name, 198, y + 66);

    if (isMe) {
      const nameW = ctx.measureText(entry.name).width;
      ctx.fillStyle = "#384fd6";
      roundRect(ctx, 214 + nameW, y + 36, 70, 34, 17);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 16px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText("YOU", 249 + nameW, y + 59);
    }

    ctx.textAlign = "right";
    ctx.fillStyle = "#181a1f";
    ctx.font = `700 28px ${MONO}`;
    ctx.fillText(fmt(entry.messages), TEX_W - 126, y + 66);

    // Progress bar
    const barX = 198;
    const barY = y + 98;
    const barW = TEX_W - 324;
    ctx.fillStyle = "rgba(24,26,31,0.1)";
    roundRect(ctx, barX, barY, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = entry.color;
    roundRect(ctx, barX, barY, Math.max(36, barW * (entry.messages / maxMsgs)), 14, 7);
    ctx.fill();
  });

  return toTexture(canvas, maxAniso);
}

// ============================================================================
// Spread 05 — Cobalt Rhythm + Quotes About You
// ============================================================================

function renderSpread05Left(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#364cd1", "left");
  drawPageTag(ctx, "№ 05", "YOUR RHYTHM", true);

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.font = `500 38px ${SANS}`;
  ctx.fillText("You're most active on", 78, 212);

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 108px ${SANS}`;
  ctx.fillText(member.peakDay, 76, 326);
  ctx.fillStyle = "#f0c74d";
  ctx.fillText(`${member.peakDayTime}.`, 76, 434);

  // Peak dial
  const cx = TEX_W / 2;
  const cy = 720;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 165, 0, Math.PI * 2);
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(cx, cy, 190, -Math.PI * 0.72, -Math.PI * 0.22);
  ctx.strokeStyle = "#f0c74d";
  ctx.lineWidth = 22;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `600 20px ${MONO}`;
  ctx.fillText("YOUR PEAK", cx, cy - 16);
  ctx.fillStyle = "#f0c74d";
  ctx.font = `800 46px ${SANS}`;
  ctx.fillText(member.peakWindow, cx, cy + 40);
  ctx.restore();

  // Mon-Sun bar chart
  const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const maxD = Math.max(...member.weeklyActivity, 1);
  const baseBottom = TEX_H - 125;
  const barMaxH = 180;
  const colW = (TEX_W - 156) / 7;

  member.weeklyActivity.forEach((v, i) => {
    const h = Math.max(22, (v / maxD) * barMaxH);
    const x = 78 + i * colW + 10;
    const w = colW - 20;
    ctx.fillStyle = v === maxD ? "#f0c74d" : "rgba(255,255,255,0.28)";
    roundRect(ctx, x, baseBottom - h, w, h, [8, 8, 0, 0]);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.font = `600 18px ${MONO}`;
    ctx.fillText(days[i], x + w / 2, baseBottom + 34);
  });

  return toTexture(canvas, maxAniso);
}

function renderSpread05Right(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 54px ${SANS}`;
  ctx.fillText("What Le Dorps", 84, 152);
  ctx.fillText("says about you.", 84, 214);

  // Tilted mini postcard top-right
  ctx.save();
  ctx.translate(TEX_W - 185, 168);
  ctx.rotate(0.08);
  const pcGrad = ctx.createLinearGradient(-85, -75, 85, 75);
  pcGrad.addColorStop(0, "#162942");
  pcGrad.addColorStop(0.65, "#284c75");
  pcGrad.addColorStop(1, "#df9649");
  ctx.fillStyle = pcGrad;
  roundRect(ctx, -95, -76, 190, 152, 10);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 8;
  roundRect(ctx, -95, -76, 190, 152, 10);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `500 18px ${SANS}`;
  ctx.fillText("Greetings from", -74, -40);
  ctx.fillStyle = "#ffe08a";
  ctx.font = `800 24px ${SANS}`;
  ctx.fillText("LE DORPS", -74, 52);
  ctx.restore();

  // 3 Quote cards
  member.quotes.slice(0, 3).forEach((q, idx) => {
    const y = 304 + idx * 316;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 84, y, TEX_W - 180, 274, 18);
    ctx.fill();

    ctx.fillStyle = "#384fd6";
    roundRect(ctx, 84, y, 10, 274, [18, 0, 0, 18]);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = "#181a1f";
    ctx.font = `500 32px ${SANS}`;
    wrapText(ctx, `“${q.text}”`, 122, y + 66, TEX_W - 252, 44, 4);

    ctx.fillStyle = "#62656e";
    ctx.font = `600 20px ${MONO}`;
    ctx.fillText(`— ${q.author}`, 122, y + 234);
    ctx.textAlign = "right";
    ctx.fillText(q.date, TEX_W - 124, y + 234);
  });

  return toTexture(canvas, maxAniso);
}

// ============================================================================
// Spread 06 — Exit 2026 Summary & Cue to 3D Tucked-In Note Slip
// ============================================================================

function renderSpread06Left(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "left");
  drawPageTag(ctx, "№ 06", "EXIT 2026");

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 60px ${SANS}`;
  ctx.fillText("Your year,", 76, 212);
  ctx.fillText("by the numbers.", 76, 280);

  const summary = [
    { val: fmt(member.messagesTotal), pill: "messages sent", bg: "#ee6a6d", fg: "#2b0b0c" },
    { val: `${fmt(member.vcHours)} hrs`, pill: "hours in VC", bg: "#ecc44b", fg: "#2b2104" },
    { val: fmt(member.reactionsSent), pill: "reactions sent", bg: "#73ceb0", fg: "#0a2c20" },
    { val: fmt(member.timerChannel.numbersCounted), pill: "#timer counts", bg: "#ee6a6d", fg: "#2b0b0c" },
  ];

  summary.forEach((row, idx) => {
    const y = 376 + idx * 212;
    ctx.strokeStyle = "rgba(24,26,31,0.16)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(76, y);
    ctx.lineTo(TEX_W - 76, y);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#181a1f";
    ctx.font = `700 84px ${SANS}`;
    ctx.fillText(row.val, 76, y + 124);

    ctx.fillStyle = row.bg;
    roundRect(ctx, TEX_W - 310, y + 66, 234, 58, 29);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = row.fg;
    ctx.font = `600 24px ${SANS}`;
    ctx.fillText(row.pill, TEX_W - 193, y + 104);
  });

  return toTexture(canvas, maxAniso);
}

function renderSpread06Right(member, maxAniso) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  ctx.textAlign = "left";
  ctx.fillStyle = "#cf4347";
  ctx.font = `800 104px ${SANS}`;
  ctx.fillText("READY FOR", 84, 210);
  ctx.fillText("2027?", 84, 314);

  // Clean cue pointing to the physical 3D tucked-in note slip sticking out the right edge
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = "rgba(24,26,31,0.22)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(84, 480);
  ctx.lineTo(TEX_W - 96, 480);
  ctx.moveTo(84, 710);
  ctx.lineTo(TEX_W - 96, 710);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#2b2e37";
  ctx.font = `500 38px ${SANS}`;
  wrapText(
    ctx,
    `There’s a personal handwritten note for ${member.shortName} tucked into the edge of this page. Click the paper sticking out to pull it open.`,
    84,
    552,
    TEX_W - 230,
    52
  );

  ctx.fillStyle = "#cf4347";
  ctx.font = `700 68px ${SANS}`;
  ctx.fillText("→", TEX_W - 146, 616);

  // Rubber EXIT 2026 stamp
  ctx.save();
  ctx.translate(250, TEX_H - 220);
  ctx.rotate(-0.1);
  ctx.strokeStyle = "#181a1f";
  ctx.lineWidth = 6;
  roundRect(ctx, -155, -74, 310, 148, 12);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#181a1f";
  ctx.font = `600 16px ${MONO}`;
  ctx.fillText("LE DORPS SERVER", 0, -34);
  ctx.font = `800 44px ${SANS}`;
  ctx.fillText("EXIT 2026", 0, 16);
  ctx.font = `600 16px ${MONO}`;
  ctx.fillText("CLEARED", 0, 50);
  ctx.restore();

  // Gold foil RENEWED 2027 seal
  ctx.save();
  ctx.translate(TEX_W - 210, TEX_H - 220);
  const sealGrad = ctx.createRadialGradient(-25, -30, 10, 0, 0, 100);
  sealGrad.addColorStop(0, "#ffe9a3");
  sealGrad.addColorStop(0.55, "#d6a32a");
  sealGrad.addColorStop(1, "#9c6d10");
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = "rgba(255, 244, 200, 0.85)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.textAlign = "center";
  ctx.fillStyle = "#483002";
  ctx.font = `700 17px ${MONO}`;
  ctx.fillText("RENEWED", 0, -14);
  ctx.font = `800 42px ${SANS}`;
  ctx.fillText("2027", 0, 32);
  ctx.restore();

  return toTexture(canvas, maxAniso);
}

// ============================================================================
// Public Builder: Returns 7 double-sided { front, back } Three.js Textures
// ============================================================================

export async function buildBookTextures(member, maxAniso = 8) {
  const [frontCover, spread01Left] = await Promise.all([
    renderFrontCoverTexture(member, maxAniso),
    renderSpread01Left(member, maxAniso),
  ]);

  return [
    { front: frontCover, back: spread01Left, isCover: true },
    { front: renderSpread01Right(member, maxAniso), back: renderSpread02Left(member, maxAniso) },
    { front: renderSpread02Right(member, maxAniso), back: renderSpread03Left(member, maxAniso) },
    { front: renderSpread03Right(member, maxAniso), back: renderSpread04Left(member, maxAniso) },
    { front: renderSpread04Right(member, maxAniso), back: renderSpread05Left(member, maxAniso) },
    { front: renderSpread05Right(member, maxAniso), back: renderSpread06Left(member, maxAniso) },
    { front: renderSpread06Right(member, maxAniso), back: renderBackCoverTexture(maxAniso), isCover: true },
  ];
}
