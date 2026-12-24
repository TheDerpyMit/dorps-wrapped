/**
 * High-DPI HTMLCanvasElement Page Generator for LeafThrough 3D Book
 * -----------------------------------------------------------------
 * Produces 14 crisp 1024x1380 HTMLCanvasElements (Front Cover, 6 Spreads, Back Cover)
 * passed directly into dmtrbrl/leafthrough's `pages` array.
 */

import { CONFIG } from "../data/members.js?v=71";
import { drawMemberFrontCover, drawMemberBackCover } from "./coverArt.js?v=70";

let SERVER_STATS = { leaderboard: [] };
let CUSTOM_EMOJI_URLS = {};

const W = 1024;
const H = 1380;

const SANS = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const HAND = '"Reenie Beanie", cursive';

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function makeCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  return { canvas, ctx };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPaperBase(ctx, bgColor, side) {
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, W, H);

  // Soft spine crease gradient
  const grad =
    side === "right"
      ? ctx.createLinearGradient(0, 0, 96, 0)
      : ctx.createLinearGradient(W, 0, W - 96, 0);
  grad.addColorStop(0, "rgba(20, 14, 8, 0.22)");
  grad.addColorStop(0.3, "rgba(20, 14, 8, 0.06)");
  grad.addColorStop(1, "rgba(20, 14, 8, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(side === "right" ? 0 : W - 96, 0, 96, H);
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

  ctx.fillStyle = darkTheme ? "rgba(255,255,255,0.8)" : "rgba(24,26,31,0.65)";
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
  "LEDORPS".split("").forEach((ch, idx) => {
    ctx.fillText(ch, W - 34, 340 + idx * 46);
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
// Page 0: Front Cover
// ============================================================================

async function renderFrontCover(member) {
  const { canvas, ctx } = makeCanvas();
  drawMemberFrontCover(ctx, member, CONFIG.year);
  return canvas;
}

// ============================================================================
// Page 1 & 2: Identity + Monthly Stamps
// ============================================================================

async function renderSpread01Left(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "left");
  drawPageTag(ctx, "№ 01", "YOUR YEAR · IDENTITY");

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
  ctx.lineTo(W - 84, 304);
  ctx.stroke();

  ctx.fillStyle = "#62656e";
  ctx.font = `600 20px ${MONO}`;
  ctx.fillText("TOTAL MESSAGES", sx, 355);
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 62px ${SANS}`;
  ctx.fillText(fmt(member.messagesTotal), sx, 426);

  ctx.fillStyle = "#384fd6";
  ctx.font = `800 84px ${SANS}`;
  ctx.fillText(member.name.toUpperCase(), 76, 680, W - 152);

  if (member.nickname) {
    ctx.fillStyle = "#2b2e37";
    ctx.font = `500 28px ${SANS}`;
    wrapText(
      ctx,
      `${member.name.toUpperCase()}, or well let's just say ${member.nickname}.`,
      76,
      732,
      W - 152,
      36,
      2
    );
    ctx.fillStyle = "#5f636e";
    ctx.font = `500 22px ${MONO}`;
    ctx.fillText(`${member.handle} · LE DORPS SERVER`, 76, 804);
  } else {
    ctx.fillStyle = "#5f636e";
    ctx.font = `500 24px ${MONO}`;
    ctx.fillText(`${member.handle} · LE DORPS SERVER`, 76, 730);
  }

  ctx.fillStyle = "rgba(24,26,31,0.06)";
  roundRect(ctx, 76, H - 220, W - 152, 136, 14);
  ctx.fill();

  const cleanName = member.shortName.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const peak = member.busiestMonth.slice(0, 3).toUpperCase();
  const line1 = `P<DORP<<${cleanName}<<LE<DORPS<SERVER<2026`.padEnd(42, "<").slice(0, 42);
  const line2 = `DW26<<${member.activeDays}D<<${member.messagesTotal}MSG<<PEAK<${peak}`.padEnd(42, "<").slice(0, 42);

  ctx.fillStyle = "#484b54";
  ctx.font = `500 21px ${MONO}`;
  ctx.fillText(line1, 102, H - 162);
  ctx.fillText(line2, 102, H - 120);

  return canvas;
}

function renderSpread01Right(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 66px ${SANS}`;
  ctx.fillText("YOUR YEAR, STAMPED", 84, 160);

  const cappedDays = Math.min(365, member.activeDays || 0);
  const yearSub =
    cappedDays >= 365
      ? `You talked all 365 days this year. ${member.busiestMonth} was your loudest month.`
      : `You showed up on ${fmt(cappedDays)} days in ${CONFIG.year}. ${member.busiestMonth} was your loudest month.`;

  ctx.fillStyle = "#3e414a";
  ctx.font = `400 32px ${SANS}`;
  wrapText(ctx, yearSub, 84, 220, W - 180, 44);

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
  ctx.translate(W - 220, H - 185);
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
  ctx.font = `400 78px ${HAND}`;
  ctx.fillText(member.shortName, 0, 44, 260);

  ctx.fillStyle = "#dc484d";
  roundRect(ctx, -150, 64, 300, 28, [0, 0, 18, 18]);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = `600 13px ${MONO}`;
  ctx.fillText("LE DORPS · CLASS OF 2026", 0, 83);
  ctx.restore();

  return canvas;
}

// ============================================================================
// Page 3 & 4: Coral Messages Sent
// ============================================================================

function renderSpread02Left(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#ee6a6d", "left");
  drawPageTag(ctx, "№ 02", "MESSAGES SENT");

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 186px ${SANS}`;
  ctx.fillText(fmt(member.messagesTotal), 74, 480, W - 140);

  ctx.font = `500 68px ${SANS}`;
  ctx.fillText("messages sent.", 78, 575);

  if (member.messagesPara) {
    ctx.fillStyle = "rgba(24,26,31,0.84)";
    ctx.font = `500 33px ${SANS}`;
    wrapText(ctx, member.messagesPara, 78, 700, W - 160, 48, 8);
  }

  ctx.fillStyle = "rgba(24,26,31,0.75)";
  ctx.font = `600 22px ${MONO}`;
  ctx.fillText(`ENOUGH TEXT TO FILL ${member.bookEquivalent.toUpperCase()}`, 78, H - 96);

  return canvas;
}

function renderSpread02Right(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#ee6a6d", "right");
  drawPerforatedWatermark(ctx);

  const isFullYear = (member.longestStreak || 0) >= 365;
  const streakVal = isFullYear ? "365 days" : `${fmt(member.longestStreak)} days`;
  const streakLabel = isFullYear ? "wow you didn't miss a single day" : "longest daily streak";

  const rows = [
    { val: fmt(member.avgPerDay), label: "messages per active day" },
    { val: fmt(member.topChannelMessages), label: `in ${member.topChannel}` },
    { val: streakVal, label: streakLabel },
  ];

  rows.forEach((r, idx) => {
    const y = 175 + idx * 230;
    ctx.strokeStyle = "rgba(24,26,31,0.4)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(86, y);
    ctx.lineTo(W - 96, y);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#181a1f";
    ctx.font = `700 84px ${SANS}`;
    ctx.fillText(r.val, 86, y + 102);

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(24,26,31,0.85)";
    ctx.font = `500 28px ${SANS}`;
    ctx.fillText(r.label, W - 96, y + 150);
  });

  // Auto-sized vintage green archetype stamp so long titles never overflow
  ctx.save();
  ctx.font = `800 30px ${SANS}`;
  const titleWidth = ctx.measureText(member.archetype).width;
  const boxW = Math.max(330, Math.min(W - 190, titleWidth + 72));
  const boxH = 148;
  ctx.translate(W - 110 - boxW / 2, H - 180);
  ctx.rotate(-0.07);
  ctx.fillStyle = "#f5f1e7";
  roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 16);
  ctx.fill();
  ctx.strokeStyle = "#2b7a54";
  ctx.lineWidth = 6;
  roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 16);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#2b7a54";
  ctx.font = `600 16px ${MONO}`;
  ctx.fillText("LE DORPS SERVER", 0, -34);
  ctx.fillStyle = "#1c5a3c";
  ctx.font = `800 30px ${SANS}`;
  ctx.fillText(member.archetype, 0, 10, boxW - 38);
  ctx.fillStyle = "#2b7a54";
  ctx.font = `600 15px ${MONO}`;
  ctx.fillText(member.archetypeSub, 0, 44);
  ctx.restore();

  return canvas;
}

// ============================================================================
// Page 5 & 6: Timer Channel
// ============================================================================

function renderSpread03Left(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "left");
  drawPageTag(ctx, "№ 03", "TIMER CHANNEL");

  const tCount = member.timerChannel.numbersCounted || 0;
  const tRank = member.timerChannel.rank || 99;

  ctx.textAlign = "left";
  ctx.fillStyle = "#384fd6";
  ctx.font = `800 176px ${SANS}`;
  ctx.fillText(fmt(tCount), 76, 400);

  ctx.fillStyle = "#181a1f";
  ctx.font = `500 44px ${SANS}`;
  ctx.fillText("numbers counted in #timer.", 78, 474);

  // Unique stat-aware line per member
  ctx.fillStyle = "#383b44";
  ctx.font = `500 40px ${SANS}`;
  const tLine =
    member.timerLine ||
    (tCount === 0
      ? "Watched the counting chaos from the sidelines this year."
      : tRank <= 3
        ? "You sure love counting.."
        : "Every number counts in Le Dorps.");
  wrapText(ctx, tLine, 78, 610, W - 160, 54, 4);

  return canvas;
}

function renderSpread03Right(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  // Compact tilted Marathon Race Bib at top
  ctx.save();
  ctx.translate(W / 2 - 10, 260);
  ctx.rotate(-0.03);
  ctx.shadowColor = "rgba(0,0,0,0.12)";
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, -350, -155, 700, 310, 22);
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.fillStyle = "#73ceb0";
  roundRect(ctx, -350, -155, 700, 62, [22, 22, 0, 0]);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#0e3426";
  ctx.font = `700 20px ${MONO}`;
  ctx.fillText("DORPS COUNTING MARATHON · 2026", 0, -116);

  ctx.fillStyle = "#181a1f";
  ctx.font = `800 108px ${SANS}`;
  ctx.fillText(`#${fmt(member.timerChannel.highestNumber)}`, 0, 32);

  ctx.fillStyle = "#62656e";
  ctx.font = `600 19px ${MONO}`;
  ctx.fillText("HIGHEST NUMBER REACHED", 0, 76);

  ctx.fillStyle = "#384fd6";
  ctx.font = `700 21px ${MONO}`;
  ctx.fillText(`SERVER RANK #${member.timerChannel.rank} IN #TIMER`, 0, 124);
  ctx.restore();

  // #timer Top 5 Leaderboard underneath the race bib
  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 32px ${SANS}`;
  ctx.fillText("#timer Leaderboard", 84, 515);

  const timerTop = [...SERVER_STATS.leaderboard]
    .filter((r) => (r.timerCount || 0) > 0)
    .sort((a, b) => b.timerCount - a.timerCount)
    .slice(0, 5);
  const maxT = Math.max(...timerTop.map((r) => r.timerCount), 1);

  timerTop.forEach((entry, idx) => {
    const y = 550 + idx * 124;
    const isMe = entry.id === member.id;

    ctx.fillStyle = isMe ? "#e8f8f2" : "rgba(24,26,31,0.045)";
    roundRect(ctx, 84, y, W - 180, 102, 16);
    ctx.fill();
    if (isMe) {
      ctx.strokeStyle = "#73ceb0";
      ctx.lineWidth = 4;
      roundRect(ctx, 84, y, W - 180, 102, 16);
      ctx.stroke();
    }

    ctx.textAlign = "left";
    ctx.fillStyle = isMe ? "#1d7a5c" : "#62656e";
    ctx.font = `800 34px ${SANS}`;
    ctx.fillText(`#${idx + 1}`, 112, y + 60);

    ctx.fillStyle = "#181a1f";
    ctx.font = `700 30px ${SANS}`;
    ctx.fillText(entry.name, 192, y + 50);

    if (isMe) {
      const nameW = ctx.measureText(entry.name).width;
      ctx.fillStyle = "#1d7a5c";
      roundRect(ctx, 208 + nameW, y + 24, 66, 30, 15);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 15px ${MONO}`;
      ctx.textAlign = "center";
      ctx.fillText("YOU", 241 + nameW, y + 45);
    }

    ctx.textAlign = "right";
    ctx.fillStyle = "#181a1f";
    ctx.font = `700 26px ${MONO}`;
    ctx.fillText(fmt(entry.timerCount), W - 124, y + 50);

    const bx = 192;
    const by = y + 72;
    const bw = W - 316;
    ctx.fillStyle = "rgba(24,26,31,0.1)";
    roundRect(ctx, bx, by, bw, 10, 5);
    ctx.fill();
    ctx.fillStyle = isMe ? "#384fd6" : "#73ceb0";
    roundRect(ctx, bx, by, Math.max(28, bw * (entry.timerCount / maxT)), 10, 5);
    ctx.fill();
  });

  // Clean bottom line without any em dash
  const cleanLabel = String(member.timerChannel.milestoneLabel || "").replaceAll(" — ", ", ").replaceAll("—", ",");
  ctx.textAlign = "left";
  ctx.fillStyle = "#3e414a";
  ctx.font = `500 28px ${SANS}`;
  wrapText(ctx, cleanLabel, 84, H - 115, W - 180, 38, 2);

  return canvas;
}

// ============================================================================
// Page 7 & 8: Mustard VC/Reactions + Activity Leaderboard
// ============================================================================

async function renderSpread04Left(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#ecc44b", "left");
  drawPageTag(ctx, "№ 04", "MEDIA & EMOJIS");

  const totalMedia = (member.mediaSent || 0) + (member.gifsSent || 0);
  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 168px ${SANS}`;
  ctx.fillText(fmt(totalMedia), 76, 360);

  ctx.font = `500 36px ${SANS}`;
  const mCaption =
    member.mediaCaption ||
    `images, clips & GIFs dropped (${fmt(member.mediaSent)} files · ${fmt(member.gifsSent)} GIFs).`;
  wrapText(ctx, mCaption, 78, 438, W - 156, 50, 3);

  ctx.strokeStyle = "#181a1f";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(78, 635);
  ctx.lineTo(W - 78, 635);
  ctx.stroke();

  ctx.font = `800 108px ${SANS}`;
  ctx.fillText(fmt(member.reactionsReceived), 76, 785);
  ctx.font = `500 34px ${SANS}`;
  ctx.fillText("reactions received on your messages.", 78, 845);

  // Most used emoji pill (supports custom Discord emoji image URLs via CUSTOM_EMOJI_URLS)
  const rawKey = member.topEmojiRaw || "";
  const customUrl = CUSTOM_EMOJI_URLS && CUSTOM_EMOJI_URLS[rawKey];
  const emojiImg = customUrl ? await loadImage(customUrl) : null;
  const displayTok = member.topEmoji || "🔥";

  ctx.fillStyle = "rgba(24,26,31,0.12)";
  roundRect(ctx, 78, H - 175, W - 156, 86, 43);
  ctx.fill();
  ctx.fillStyle = "#181a1f";
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText("MOST USED EMOJI", 114, H - 124);

  if (emojiImg) {
    ctx.drawImage(emojiImg, W - 260, H - 160, 56, 56);
    ctx.textAlign = "right";
    ctx.fillText(`×${fmt(member.topEmojiCount)}`, W - 114, H - 124);
  } else {
    ctx.textAlign = "right";
    ctx.font = `700 34px ${SANS}`;
    ctx.fillText(`${displayTok}`, W - 190, H - 120);
    ctx.font = `700 22px ${MONO}`;
    ctx.fillText(`×${fmt(member.topEmojiCount)}`, W - 114, H - 124);
  }

  return canvas;
}

function renderSpread04Right(member) {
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
  ctx.lineTo(W - 96, 224);
  ctx.stroke();

  const maxMsgs = Math.max(...SERVER_STATS.leaderboard.map((r) => r.messages), 1);
  SERVER_STATS.leaderboard.slice(0, 5).forEach((entry, idx) => {
    const y = 278 + idx * 176;
    const isMe = entry.id === member.id;

    ctx.fillStyle = isMe ? "#fff6d6" : "rgba(24,26,31,0.045)";
    roundRect(ctx, 84, y, W - 180, 146, 18);
    ctx.fill();
    if (isMe) {
      ctx.strokeStyle = "#ecc44b";
      ctx.lineWidth = 4;
      roundRect(ctx, 84, y, W - 180, 146, 18);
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
    ctx.fillText(fmt(entry.messages), W - 126, y + 66);

    const barX = 198;
    const barY = y + 98;
    const barW = W - 324;
    ctx.fillStyle = "rgba(24,26,31,0.1)";
    roundRect(ctx, barX, barY, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = entry.color;
    roundRect(ctx, barX, barY, Math.max(36, barW * (entry.messages / maxMsgs)), 14, 7);
    ctx.fill();
  });

  return canvas;
}

// ============================================================================
// Page 9 & 10: Cobalt Rhythm + Quotes About You
// ============================================================================

function renderSpread05Left(member) {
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

  const cx = W / 2;
  const cy = 720;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 186, 0, Math.PI * 2);
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(cx, cy, 212, -Math.PI * 0.72, -Math.PI * 0.22);
  ctx.strokeStyle = "#f0c74d";
  ctx.lineWidth = 22;
  ctx.stroke();

  const rawWin = String(member.peakWindow || "").trim();
  const hasUtc = /\bUTC$/i.test(rawWin);
  const timeMain = hasUtc ? rawWin.replace(/\s*UTC$/i, "").trim() : rawWin;

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `600 18px ${MONO}`;
  ctx.fillText("YOUR PEAK", cx, cy - 36);
  ctx.fillStyle = "#f0c74d";
  ctx.font = `800 44px ${SANS}`;
  ctx.fillText(timeMain, cx, cy + 16, 300);
  if (hasUtc) {
    ctx.fillStyle = "rgba(255,255,255,0.68)";
    ctx.font = `600 18px ${MONO}`;
    ctx.fillText("UTC", cx, cy + 52);
  }
  ctx.restore();

  const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const maxD = Math.max(...member.weeklyActivity, 1);
  const baseBottom = H - 125;
  const barMaxH = 180;
  const colW = (W - 156) / 7;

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

  return canvas;
}

function renderSpread05Right(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 54px ${SANS}`;
  ctx.fillText("What Le Dorps", 84, 152);
  ctx.fillText("says about you.", 84, 214);

  ctx.save();
  ctx.translate(W - 185, 168);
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

  member.quotes.slice(0, 3).forEach((q, idx) => {
    const y = 304 + idx * 316;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 84, y, W - 180, 274, 18);
    ctx.fill();

    ctx.fillStyle = "#384fd6";
    roundRect(ctx, 84, y, 10, 274, [18, 0, 0, 18]);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = "#181a1f";
    ctx.font = `500 32px ${SANS}`;
    wrapText(ctx, `“${q.text}”`, 122, y + 66, W - 252, 44, 4);

    ctx.fillStyle = "#62656e";
    ctx.font = `600 20px ${MONO}`;
    ctx.fillText(`— ${q.author}`, 122, y + 234);
    ctx.textAlign = "right";
    ctx.fillText(q.date, W - 124, y + 234);
  });

  return canvas;
}

// ============================================================================
// Bonus Spread: Unfiltered #general Archive (6 Funniest Messages on One Page)
// ============================================================================

function renderUnfilteredIntro(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#14161c", "left");
  drawPageTag(ctx, "№ 05B", "UNFILTERED", true);

  // Subtle archive ledger horizontal lines
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1.5;
  for (let y = 180; y < H - 140; y += 64) {
    ctx.beginPath();
    ctx.moveTo(76, y);
    ctx.lineTo(W - 76, y);
    ctx.stroke();
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 84px ${SANS}`;
  ctx.fillText("No filter.", 76, 405);
  ctx.fillStyle = "#f25c54";
  ctx.fillText("No context.", 76, 496);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = `500 30px ${SANS}`;
  wrapText(
    ctx,
    `Pulled straight from 467,953 messages in #general — six real, unedited, deeply questionable classics sent by ${member.nickname || member.name}.`,
    76,
    592,
    W - 152,
    44,
    4
  );

  // Tilted red archive rubber stamp
  ctx.save();
  ctx.translate(W / 2 - 40, 920);
  ctx.rotate(-0.11);
  ctx.strokeStyle = "#f25c54";
  ctx.lineWidth = 8;
  roundRect(ctx, -230, -76, 460, 152, 12);
  ctx.stroke();
  ctx.lineWidth = 3;
  roundRect(ctx, -214, -60, 428, 120, 8);
  ctx.stroke();

  ctx.fillStyle = "#f25c54";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 42px ${MONO}`;
  ctx.fillText("EXHIBITS 01–06", 0, -14);
  ctx.font = `600 20px ${MONO}`;
  ctx.fillText("VERIFIED #GENERAL LOGS", 0, 32);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.52)";
  ctx.font = `600 18px ${MONO}`;
  ctx.fillText(`TOTAL SENT: ${fmt(member.messagesTotal)} MESSAGES`, 76, H - 118);

  return canvas;
}

function renderFunnyMessagesPage(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  const nick = member.nickname || member.name;
  const msgs = Array.isArray(member.funnyMessages) ? member.funnyMessages.slice(0, 6) : [];

  ctx.textAlign = "left";
  ctx.fillStyle = "#181a1f";
  ctx.font = `800 46px ${SANS}`;
  ctx.fillText(`${nick}’s 6 Most`, 76, 126);
  ctx.fillStyle = "#c93d35";
  ctx.fillText("Unhinged Messages.", 76, 178);

  ctx.fillStyle = "#62656e";
  ctx.font = `600 16px ${MONO}`;
  ctx.fillText("STRAIGHT FROM #GENERAL · UNEDITED & UNFILTERED", 76, 214);

  // Clean 6 stacked receipt cards fitting comfortably on one single page
  const startY = 248;
  const gap = 18;
  const cardH = 160;
  const cardW = W - 152;

  msgs.forEach((m, idx) => {
    const y = startY + idx * (cardH + gap);
    const num = String(idx + 1).padStart(2, "0");

    // Soft card shadow + crisp cream-white receipt card
    ctx.save();
    ctx.shadowColor = "rgba(18, 22, 30, 0.08)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 76, y, cardW, cardH, 14);
    ctx.fill();
    ctx.restore();

    // Accent bar alternating crimson / slate-blue
    ctx.fillStyle = idx % 2 === 0 ? "#c93d35" : "#222938";
    roundRect(ctx, 76, y, 10, cardH, [14, 0, 0, 14]);
    ctx.fill();

    // Top-left exhibit badge & top-right date
    ctx.textAlign = "left";
    ctx.fillStyle = idx % 2 === 0 ? "#c93d35" : "#384fd6";
    ctx.font = `700 16px ${MONO}`;
    ctx.fillText(`#${num}`, 108, y + 32);

    ctx.textAlign = "right";
    ctx.fillStyle = "#7a7f8a";
    ctx.font = `600 15px ${MONO}`;
    ctx.fillText(m.date || "2026", 76 + cardW - 22, y + 32);

    // Actual verbatim message text (auto-sizes slightly for longer lines)
    const txt = `“${m.text || ""}”`;
    const fontPx = txt.length > 95 ? 22 : txt.length > 68 ? 25 : 28;
    const lineH = Math.round(fontPx * 1.28);
    ctx.textAlign = "left";
    ctx.fillStyle = "#181a1f";
    ctx.font = `600 ${fontPx}px ${SANS}`;
    wrapText(ctx, txt, 108, y + 72, cardW - 58, lineH, 3);
  });

  return canvas;
}

// ============================================================================
// Page 13 & 14: Exit 2026 Summary + Tucked Note Cue
// ============================================================================

function renderSpread06Left(member) {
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
    { val: fmt((member.mediaSent || 0) + (member.gifsSent || 0)), pill: "media & GIFs", bg: "#ecc44b", fg: "#2b2104" },
    { val: fmt(member.reactionsReceived), pill: "reactions", bg: "#73ceb0", fg: "#0a2c20" },
    { val: fmt(member.timerChannel.numbersCounted), pill: "#timer counts", bg: "#ee6a6d", fg: "#2b0b0c" },
  ];

  summary.forEach((row, idx) => {
    const y = 376 + idx * 212;
    ctx.strokeStyle = "rgba(24,26,31,0.16)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(76, y);
    ctx.lineTo(W - 76, y);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#181a1f";
    ctx.font = `700 84px ${SANS}`;
    ctx.fillText(row.val, 76, y + 124);

    ctx.fillStyle = row.bg;
    roundRect(ctx, W - 310, y + 66, 234, 58, 29);
    ctx.fill();
    ctx.textAlign = "center";
    ctx.fillStyle = row.fg;
    ctx.font = `600 24px ${SANS}`;
    ctx.fillText(row.pill, W - 193, y + 104);
  });

  return canvas;
}

function renderSpread06Right(member) {
  const { canvas, ctx } = makeCanvas();
  drawPaperBase(ctx, "#f5f1e7", "right");
  drawPerforatedWatermark(ctx);

  ctx.textAlign = "left";
  ctx.fillStyle = "#cf4347";
  ctx.font = `800 84px ${SANS}`;
  wrapText(ctx, "are ya ready for 2027 mate?", 84, 185, W - 180, 92, 3);

  ctx.strokeStyle = "rgba(24,26,31,0.18)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(84, 420);
  ctx.lineTo(W - 96, 420);
  ctx.stroke();

  ctx.save();
  ctx.translate(250, H - 220);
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

  ctx.save();
  ctx.translate(W - 210, H - 220);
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

  return canvas;
}

// ============================================================================
// Page 13: Back Cover
// ============================================================================

function renderBackCover(member) {
  const { canvas, ctx } = makeCanvas();
  drawMemberBackCover(ctx, member);
  return canvas;
}

export async function buildPageCanvases(member, serverStats, customEmojiUrls) {
  if (serverStats) SERVER_STATS = serverStats;
  if (customEmojiUrls) CUSTOM_EMOJI_URLS = customEmojiUrls;
  if (document.fonts && typeof document.fonts.load === "function") {
    try {
      await Promise.all([
        document.fonts.load('400 78px "Reenie Beanie"'),
        document.fonts.ready,
      ]);
    } catch {
      // Fallback gracefully if font API fails
    }
  }

  const [frontCover, spread01Left, spread04Left] = await Promise.all([
    renderFrontCover(member),
    renderSpread01Left(member),
    renderSpread04Left(member),
  ]);

  return [
    { src: frontCover, alt: `Dorps Wrapped 26 front cover for ${member.name}` },
    { src: spread01Left, alt: `Identity page for ${member.name}` },
    { src: renderSpread01Right(member), alt: `Monthly stamps for ${member.name}` },
    { src: renderSpread02Left(member), alt: `Total messages sent: ${member.messagesTotal}` },
    { src: renderSpread02Right(member), alt: `Message breakdown and archetype` },
    { src: renderSpread03Left(member), alt: `Timer channel counting stats` },
    { src: renderSpread03Right(member), alt: `Counting marathon race bib` },
    { src: spread04Left, alt: `Media, GIFs, and most used emoji` },
    { src: renderSpread04Right(member), alt: `Le Dorps Server activity leaderboard` },
    { src: renderSpread05Left(member), alt: `Weekly rhythm and peak activity hours` },
    { src: renderSpread05Right(member), alt: `Quotes from Le Dorps friends` },
    { src: renderUnfilteredIntro(member), alt: `Unfiltered #general archive cover for ${member.name}` },
    { src: renderFunnyMessagesPage(member), alt: `6 funniest unfiltered messages from ${member.name}` },
    { src: renderSpread06Left(member), alt: `Year by the numbers recap` },
    { src: renderSpread06Right(member), alt: `Ready for 2027 and tucked-in note cue` },
    { src: renderBackCover(member), alt: `Dorps Wrapped 26 back cover for ${member.name}` },
  ];
}
