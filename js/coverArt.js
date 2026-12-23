/**
 * Bespoke Per-Member Front & Back Cover Generator
 * ----------------------------------------------
 * Shared by both LeafThrough (1024x1380) and the 3D unboxing magazine texture
 * so every member receives a matching themed front and back cover.
 */

const SANS = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

const W = 1024;
const H = 1380;

function drawSpineShadow(ctx, darkBg = true) {
  const grad = ctx.createLinearGradient(0, 0, 74, 0);
  if (darkBg) {
    grad.addColorStop(0, "rgba(0,0,0,0.48)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.08)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
  } else {
    grad.addColorStop(0, "rgba(18,22,30,0.22)");
    grad.addColorStop(0.55, "rgba(18,22,30,0.04)");
    grad.addColorStop(1, "rgba(18,22,30,0)");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 74, H);
}

function drawBackSpineShadow(ctx, darkBg = true) {
  const grad = ctx.createLinearGradient(W, 0, W - 74, 0);
  if (darkBg) {
    grad.addColorStop(0, "rgba(0,0,0,0.42)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
  } else {
    grad.addColorStop(0, "rgba(18,22,30,0.18)");
    grad.addColorStop(1, "rgba(18,22,30,0)");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(W - 74, 0, 74, H);
}

function drawFrontTypography(ctx, member, year, palette) {
  const {
    kicker = "rgba(255,255,255,0.82)",
    titleStart = "#ffffff",
    titleEnd = "#e6e6e6",
    name = "#ffffff",
    edition = "rgba(255,255,255,0.68)",
    shadow = null,
    titleY = 238,
    kickerY = 162,
    nameY = H - 178,
  } = palette;

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 3;
  }

  ctx.fillStyle = kicker;
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText("LE DORPS SERVER", W / 2, kickerY);

  const tg = ctx.createLinearGradient(0, titleY - 58, 0, titleY + 12);
  tg.addColorStop(0, titleStart);
  tg.addColorStop(1, titleEnd);
  ctx.fillStyle = tg;
  ctx.font = `800 64px ${SANS}`;
  ctx.fillText("DORPS WRAPPED 26", W / 2, titleY);

  ctx.fillStyle = name;
  ctx.font = `700 30px ${MONO}`;
  const label = (member?.name || "LE DORPS").toUpperCase();
  ctx.fillText(label, W / 2, nameY);

  ctx.fillStyle = edition;
  ctx.font = `600 18px ${MONO}`;
  ctx.fillText(`EDITION ${year || 2026}`, W / 2, nameY + 42);
  ctx.restore();
}

function drawBackFooter(ctx, color, border = null) {
  ctx.save();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.strokeRect(68, 68, W - 136, H - 136);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(82, 82, W - 164, H - 164);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.font = `600 19px ${MONO}`;
  ctx.fillText("LE DORPS SERVER · DORPS WRAPPED 26", W / 2, H - 134);
  ctx.restore();
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function drawSparkle(ctx, cx, cy, r, color) {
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

function drawSnowflake(ctx, cx, cy, r, color, lw = 3) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(-r * 0.2, -r * 0.74);
    ctx.moveTo(0, -r * 0.56);
    ctx.lineTo(r * 0.2, -r * 0.74);
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(-r * 0.12, -r * 0.9);
    ctx.moveTo(0, -r * 0.8);
    ctx.lineTo(r * 0.12, -r * 0.9);
    ctx.stroke();
    ctx.rotate(Math.PI / 3);
  }
  ctx.restore();
}

function drawFleurDeLis(ctx, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = color;

  // Center petal
  ctx.beginPath();
  ctx.moveTo(0, -100);
  ctx.bezierCurveTo(32, -52, 26, -8, 10, 26);
  ctx.lineTo(-10, 26);
  ctx.bezierCurveTo(-26, -8, -32, -52, 0, -100);
  ctx.fill();

  // Left petal
  ctx.beginPath();
  ctx.moveTo(-12, 22);
  ctx.bezierCurveTo(-55, -2, -88, -38, -68, -62);
  ctx.bezierCurveTo(-48, -72, -32, -34, -14, -4);
  ctx.closePath();
  ctx.fill();

  // Right petal
  ctx.beginPath();
  ctx.moveTo(12, 22);
  ctx.bezierCurveTo(55, -2, 88, -38, 68, -62);
  ctx.bezierCurveTo(48, -72, 32, -34, 14, -4);
  ctx.closePath();
  ctx.fill();

  // Crossbar
  ctx.beginPath();
  ctx.roundRect(-42, 18, 84, 16, 8);
  ctx.fill();

  // Base
  ctx.beginPath();
  ctx.moveTo(-14, 34);
  ctx.quadraticCurveTo(0, 74, 0, 82);
  ctx.quadraticCurveTo(0, 74, 14, 34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPalmTree(ctx, baseX, baseY, scale, flip = 1) {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(scale * flip, scale);
  ctx.fillStyle = "#160d2a";

  // Curved trunk
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-8, -190, 62, -340);
  ctx.lineTo(80, -334);
  ctx.quadraticCurveTo(22, -180, 14, 0);
  ctx.closePath();
  ctx.fill();

  // Crown
  ctx.translate(70, -336);
  const fronds = [
    [-2.5, 195, -45],
    [-2.05, 220, -25],
    [-1.4, 180, -20],
    [-0.7, 210, 20],
    [-0.2, 195, 45],
    [0.35, 165, 55],
  ];
  fronds.forEach(([ang, len, droop]) => {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -36, len, droop);
    ctx.quadraticCurveTo(len * 0.52, -4, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  ctx.restore();
}

function drawChiikawa(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft shadow underneath
  ctx.fillStyle = "rgba(0, 71, 160, 0.12)";
  ctx.beginPath();
  ctx.ellipse(0, 128, 128, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = "#3b2c26";

  // Ears
  [-92, 92].forEach((ex) => {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(ex, -84, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner pink tint
    ctx.fillStyle = "#f9cfd8";
    ctx.beginPath();
    ctx.arc(ex, -80, 16, 0, Math.PI * 2);
    ctx.fill();
  });

  // Main round head/body silhouette
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.ellipse(0, 4, 152, 128, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft blush cheeks
  ctx.fillStyle = "#f9a8b8";
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(-78, 18, 28, 16, -0.06, 0, Math.PI * 2);
  ctx.ellipse(78, 18, 28, 16, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Blush hash lines
  ctx.strokeStyle = "#ec6d86";
  ctx.lineWidth = 3;
  [-86, -74, 72, 84].forEach((bx) => {
    ctx.beginPath();
    ctx.moveTo(bx - 3, 24);
    ctx.lineTo(bx + 3, 12);
    ctx.stroke();
  });

  // Tiny glossy dark eyes
  [-48, 48].forEach((ex) => {
    ctx.fillStyle = "#2b1f1a";
    ctx.beginPath();
    ctx.ellipse(ex, -14, 12.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(ex - 4, -20, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // Sweet eyebrows
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-60, -46);
  ctx.quadraticCurveTo(-48, -54, -36, -46);
  ctx.moveTo(36, -46);
  ctx.quadraticCurveTo(48, -54, 60, -46);
  ctx.stroke();

  // Little "w" mouth
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-20, 12);
  ctx.quadraticCurveTo(-10, 26, 0, 14);
  ctx.quadraticCurveTo(10, 26, 20, 12);
  ctx.stroke();

  // Cute tiny arms holding little flag/sparkle
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = outline;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(-118, 66, 26, 20, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(118, 66, 26, 20, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawTrigram(ctx, cx, cy, angle, broken, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  const barW = 104;
  const barH = 14;
  const gap = 24;
  broken.forEach((isBroken, idx) => {
    const y = (idx - 1) * gap - barH / 2;
    if (isBroken) {
      ctx.fillRect(-barW / 2, y, barW * 0.44, barH);
      ctx.fillRect(barW * 0.06, y, barW * 0.44, barH);
    } else {
      ctx.fillRect(-barW / 2, y, barW, barH);
    }
  });
  ctx.restore();
}

function drawJetSilhouette(ctx, cx, cy, scale, angle, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -140); // nose
  ctx.lineTo(14, -85);
  ctx.lineTo(22, -25);
  ctx.lineTo(130, 56); // right wing tip
  ctx.lineTo(126, 72);
  ctx.lineTo(28, 42);
  ctx.lineTo(26, 95);
  ctx.lineTo(58, 122); // tailplane
  ctx.lineTo(52, 134);
  ctx.lineTo(12, 114);
  ctx.lineTo(0, 122);
  ctx.lineTo(-12, 114);
  ctx.lineTo(-52, 134);
  ctx.lineTo(-58, 122);
  ctx.lineTo(-26, 95);
  ctx.lineTo(-28, 42);
  ctx.lineTo(-126, 72);
  ctx.lineTo(-130, 56);
  ctx.lineTo(-22, -25);
  ctx.lineTo(-14, -85);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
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
  return "classic";
}

// ============================================================================
// Front Covers
// ============================================================================

function drawFrontMiku(ctx, member, year) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#101722");
  bg.addColorStop(0.5, "#15232e");
  bg.addColorStop(1, "#0d161d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle cyan hex/grid lines
  ctx.strokeStyle = "rgba(57, 197, 187, 0.12)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Sweeping twin-tail inspired cyan ribbons
  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = "#39c5bb";
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.bezierCurveTo(180, 420, 210, 760, 40, 1080);
  ctx.lineTo(0, 1080);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(W, 280);
  ctx.bezierCurveTo(W - 190, 420, W - 210, 760, W - 36, 1120);
  ctx.lineTo(W, 1120);
  ctx.closePath();
  ctx.fill();

  // Inner highlight strands
  ctx.strokeStyle = "#88f0e8";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.bezierCurveTo(145, 470, 168, 760, 24, 1010);
  ctx.moveTo(W, 340);
  ctx.bezierCurveTo(W - 150, 470, W - 168, 760, W - 22, 1040);
  ctx.stroke();
  ctx.restore();

  // Diagonal magenta accent band
  ctx.save();
  ctx.fillStyle = "#e41e7f";
  ctx.fillRect(104, 340, W - 208, 12);
  ctx.fillRect(104, H - 300, W - 208, 12);
  ctx.restore();

  // Center holographic dial ring
  ctx.save();
  ctx.translate(W / 2, H / 2 - 12);
  ctx.strokeStyle = "#39c5bb";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(228, 30, 127, 0.72)";
  ctx.lineWidth = 4;
  ctx.setLineDash([22, 14]);
  ctx.beginPath();
  ctx.arc(0, 0, 250, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Equalizer bars behind 01
  const bars = [48, 92, 130, 76, 152, 108, 178, 124, 168, 96, 144, 84, 52];
  bars.forEach((bh, i) => {
    const bx = (i - (bars.length - 1) / 2) * 24;
    ctx.fillStyle = i % 3 === 0 ? "rgba(228, 30, 127, 0.35)" : "rgba(57, 197, 187, 0.32)";
    ctx.fillRect(bx - 7, -bh / 2 + 54, 14, bh);
  });

  // Iconic "01" mark
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#e41e7f";
  ctx.font = `900 186px ${SANS}`;
  ctx.fillText("01", 6, -4);
  ctx.fillStyle = "#f2fffd";
  ctx.fillText("01", 0, -10);

  ctx.fillStyle = "#39c5bb";
  ctx.font = `700 24px ${MONO}`;
  ctx.fillText("CV-01 // DORPS EDITION", 0, 122);
  ctx.restore();

  // Corner brackets
  ctx.strokeStyle = "#39c5bb";
  ctx.lineWidth = 4;
  [
    [60, 60, 1, 1],
    [W - 60, 60, -1, 1],
    [60, H - 60, 1, -1],
    [W - 60, H - 60, -1, -1],
  ].forEach(([x, y, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(x + dx * 52, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * 52);
    ctx.stroke();
  });

  drawSpineShadow(ctx, true);
  drawFrontTypography(ctx, member, year, {
    kicker: "#7df0e6",
    titleStart: "#ffffff",
    titleEnd: "#39c5bb",
    name: "#ffffff",
    edition: "rgba(125,240,230,0.75)",
    shadow: "rgba(0,0,0,0.55)",
  });
}

function drawFrontWhite(ctx, member, year) {
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.35, 60, W * 0.5, H * 0.5, 920);
  bg.addColorStop(0, "#ffffff");
  bg.addColorStop(0.65, "#f3f5f8");
  bg.addColorStop(1, "#e2e6ed");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Fine architectural grid
  ctx.strokeStyle = "rgba(30, 38, 52, 0.055)";
  ctx.lineWidth = 1.5;
  for (let x = 64; x < W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x, H - 64);
    ctx.stroke();
  }
  for (let y = 64; y < H; y += 64) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(W - 64, y);
    ctx.stroke();
  }

  // Swiss gallery blind-embossed concentric rings + arch
  ctx.save();
  ctx.translate(W / 2, H / 2 - 14);
  [280, 232, 184, 136].forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? "rgba(255,255,255,0.95)" : "rgba(160,170,185,0.38)";
    ctx.lineWidth = idx === 0 ? 18 : 3;
    ctx.stroke();
  });

  // Diagonal hairline cross
  ctx.strokeStyle = "rgba(40, 46, 58, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-290, -290);
  ctx.lineTo(290, 290);
  ctx.moveTo(290, -290);
  ctx.lineTo(-290, 290);
  ctx.stroke();

  // Inner embossed diamond plate
  ctx.save();
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(18, 24, 38, 0.12)";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillRect(-108, -108, 216, 216);
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#cbd2dc";
  ctx.lineWidth = 3;
  ctx.strokeRect(-108, -108, 216, 216);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#1e222a";
  ctx.font = `800 94px ${SANS}`;
  ctx.fillText("26", 0, -4);
  ctx.fillStyle = "#7a8290";
  ctx.font = `600 18px ${MONO}`;
  ctx.fillText("MONO // WHITE", 0, 56);
  ctx.restore();

  // Minimal silver foil double frame
  ctx.strokeStyle = "#b8c0cc";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(56, 56, W - 112, H - 112);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  drawSpineShadow(ctx, false);
  drawFrontTypography(ctx, member, year, {
    kicker: "#6c7584",
    titleStart: "#181b22",
    titleEnd: "#454d5c",
    name: "#1e222a",
    edition: "#7b8392",
  });
}

function drawFrontAstolfo(ctx, member, year) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#fbd1e2");
  bg.addColorStop(0.55, "#f099be");
  bg.addColorStop(1, "#df79a8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Diagonal signature black & white stripe ribbon across lower corner
  ctx.save();
  ctx.translate(0, H - 250);
  ctx.rotate(-0.18);
  for (let i = -2; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#1f1d24" : "#ffffff";
    ctx.fillRect(i * 86 - 100, -34, 46, 56);
  }
  ctx.restore();

  // Subtle repeating faint diamonds
  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 2;
  for (let y = 120; y < H - 120; y += 140) {
    for (let x = 120; x < W - 80; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, y - 18);
      ctx.lineTo(x + 18, y);
      ctx.lineTo(x, y + 18);
      ctx.lineTo(x - 18, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Ornate ivory-gold frame
  ctx.strokeStyle = "#fff8fb";
  ctx.lineWidth = 5;
  ctx.strokeRect(64, 64, W - 128, H - 128);
  ctx.strokeStyle = "#d9a94c";
  ctx.lineWidth = 2;
  ctx.strokeRect(78, 78, W - 156, H - 156);

  // Centerpiece: Iconic dark-trimmed pink ribbon bow (NO character!)
  ctx.save();
  ctx.translate(W / 2, H / 2 - 28);

  // Soft white halo ring
  ctx.fillStyle = "rgba(255, 250, 252, 0.34)";
  ctx.beginPath();
  ctx.arc(0, 0, 236, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#d9a94c";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Flowing ribbon tails
  ctx.fillStyle = "#1f1d24";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-24, 18);
  ctx.quadraticCurveTo(-86, 130, -148, 210);
  ctx.lineTo(-96, 196);
  ctx.lineTo(-76, 238);
  ctx.quadraticCurveTo(-24, 148, -6, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(24, 18);
  ctx.quadraticCurveTo(86, 130, 148, 210);
  ctx.lineTo(96, 196);
  ctx.lineTo(76, 238);
  ctx.quadraticCurveTo(24, 148, 6, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Left & right bow loops
  ctx.fillStyle = "#1f1d24";
  ctx.strokeStyle = "#f9d6e5";
  ctx.lineWidth = 6;
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(dir * 92, -138, dir * 246, -98, dir * 212, 18);
    ctx.bezierCurveTo(dir * 184, 96, dir * 68, 72, 0, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner pink bow fold
    ctx.fillStyle = "#ec6ca6";
    ctx.beginPath();
    ctx.moveTo(dir * 26, -2);
    ctx.bezierCurveTo(dir * 86, -80, dir * 168, -62, dir * 150, 8);
    ctx.bezierCurveTo(dir * 134, 48, dir * 68, 40, dir * 26, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1f1d24";
  });

  // Center knot + tiny gold fleur-de-lis emblem
  ctx.fillStyle = "#ec6ca6";
  ctx.strokeStyle = "#fff8fb";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-38, -34, 76, 70, 22);
  ctx.fill();
  ctx.stroke();
  drawFleurDeLis(ctx, 0, 4, 0.34, "#ffe296");
  ctx.restore();

  // Floating four-point sparkles
  drawSparkle(ctx, 210, 410, 28, "#fff8fb");
  drawSparkle(ctx, 818, 390, 24, "#ffe296");
  drawSparkle(ctx, 186, 868, 20, "#ffe296");
  drawSparkle(ctx, 842, 842, 32, "#fff8fb");

  drawSpineShadow(ctx, false);
  drawFrontTypography(ctx, member, year, {
    kicker: "#36192a",
    titleStart: "#24131e",
    titleEnd: "#4c1b39",
    name: "#1f1d24",
    edition: "rgba(36,19,30,0.72)",
  });
}

function drawFrontRezero(ctx, member, year) {
  const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, 920);
  bg.addColorStop(0, "#3b286b");
  bg.addColorStop(0.55, "#1f163b");
  bg.addColorStop(1, "#0f0a21");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ethereal violet mist rings
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#9b7cff";
  ctx.beginPath();
  ctx.ellipse(240, 740, 320, 120, -0.4, 0, Math.PI * 2);
  ctx.ellipse(790, 560, 290, 110, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Floating ice snowflakes (Emilia aesthetic)
  drawSnowflake(ctx, 190, 390, 58, "rgba(210, 232, 255, 0.45)", 3);
  drawSnowflake(ctx, 830, 440, 44, "rgba(210, 232, 255, 0.38)", 2.5);
  drawSnowflake(ctx, 210, 960, 48, "rgba(210, 232, 255, 0.4)", 2.5);
  drawSnowflake(ctx, 820, 920, 62, "rgba(210, 232, 255, 0.48)", 3);

  // Gothic clock / crystal mandala centerpiece
  ctx.save();
  ctx.translate(W / 2, H / 2 - 10);

  ctx.strokeStyle = "rgba(232, 200, 120, 0.65)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 252, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(196, 224, 255, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 228, 0, Math.PI * 2);
  ctx.stroke();

  // Clock tick marks
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 6);
    ctx.fillStyle = i % 3 === 0 ? "#f2d388" : "rgba(210, 232, 255, 0.7)";
    ctx.fillRect(-4, -226, 8, i % 3 === 0 ? 28 : 16);
    ctx.restore();
  }

  // Faceted silver-amethyst diamond crystal
  const crystal = ctx.createLinearGradient(0, -170, 0, 170);
  crystal.addColorStop(0, "#eef7ff");
  crystal.addColorStop(0.5, "#a7b8ff");
  crystal.addColorStop(1, "#6a48b8");
  ctx.fillStyle = crystal;
  ctx.beginPath();
  ctx.moveTo(0, -176);
  ctx.lineTo(126, 0);
  ctx.lineTo(0, 176);
  ctx.lineTo(-126, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#f2d388";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner facet lines
  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -176);
  ctx.lineTo(0, 176);
  ctx.moveTo(-126, 0);
  ctx.lineTo(126, 0);
  ctx.stroke();

  // Delicate white snowflake overlaid on crystal
  drawSnowflake(ctx, 0, 0, 108, "rgba(255,255,255,0.86)", 4);
  ctx.restore();

  // Ornamental gold border
  ctx.strokeStyle = "rgba(242, 211, 136, 0.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, W - 128, H - 128);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(78, 78, W - 156, H - 156);

  drawSpineShadow(ctx, true);
  drawFrontTypography(ctx, member, year, {
    kicker: "#d8e9ff",
    titleStart: "#ffffff",
    titleEnd: "#cfe4ff",
    name: "#f2d388",
    edition: "rgba(216,233,255,0.7)",
    shadow: "rgba(10,6,24,0.7)",
  });
}

function drawFrontWarThunder(ctx, member, year) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#3b4437");
  bg.addColorStop(0.55, "#2b3228");
  bg.addColorStop(1, "#1c211a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle radar grid
  ctx.strokeStyle = "rgba(218, 175, 76, 0.08)";
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= W; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 80) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Steel border & corner rivets
  ctx.strokeStyle = "rgba(205, 200, 178, 0.35)";
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  [
    [88, 88], [W - 88, 88], [88, H - 88], [W - 88, H - 88],
    [W / 2, 88], [W / 2, H - 88],
  ].forEach(([rx, ry]) => {
    ctx.fillStyle = "#5b6454";
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1a1e18";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Tactical radar reticle
  ctx.save();
  ctx.translate(W / 2, H / 2 - 12);
  [270, 210, 145].forEach((r, idx) => {
    ctx.strokeStyle = idx === 1 ? "rgba(229, 173, 52, 0.72)" : "rgba(229, 173, 52, 0.28)";
    ctx.lineWidth = idx === 1 ? 4 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.strokeStyle = "rgba(229, 173, 52, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-300, 0);
  ctx.lineTo(300, 0);
  ctx.moveTo(0, -300);
  ctx.lineTo(0, 300);
  ctx.stroke();

  // Contrails + Fighter jet vector
  ctx.strokeStyle = "rgba(242, 238, 224, 0.35)";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-190, 245);
  ctx.lineTo(80, -10);
  ctx.stroke();
  drawJetSilhouette(ctx, 18, -6, 1.32, 0.42, "#e8e3d2");

  // Military stencil tag
  ctx.fillStyle = "#e5ad34";
  ctx.fillRect(-150, 200, 300, 42);
  ctx.fillStyle = "#1c211a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 22px ${MONO}`;
  ctx.fillText("SQD-26 // AIR · GND", 0, 222);
  ctx.restore();

  drawSpineShadow(ctx, true);
  drawFrontTypography(ctx, member, year, {
    kicker: "#e5ad34",
    titleStart: "#f5f1e4",
    titleEnd: "#cfcab7",
    name: "#e5ad34",
    edition: "rgba(229,173,52,0.72)",
    shadow: "rgba(0,0,0,0.55)",
  });
}

function drawFrontItaly(ctx, member, year) {
  ctx.fillStyle = "#f4ede0";
  ctx.fillRect(0, 0, W, H);

  // Classic Italian tricolor vertical edge stripes
  const sw = 44;
  ctx.fillStyle = "#1f6e43";
  ctx.fillRect(0, 0, sw, H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(sw, 0, sw, H);
  ctx.fillStyle = "#b6322f";
  ctx.fillRect(sw * 2, 0, sw, H);

  // Right matching tricolor slim accent
  ctx.fillStyle = "#1f6e43";
  ctx.fillRect(W - 54, 0, 18, H);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(W - 36, 0, 18, H);
  ctx.fillStyle = "#b6322f";
  ctx.fillRect(W - 18, 0, 18, H);

  // Elegant vintage frame
  ctx.strokeStyle = "#1f6e43";
  ctx.lineWidth = 3;
  ctx.strokeRect(166, 72, W - 262, H - 144);
  ctx.strokeStyle = "#c9a24b";
  ctx.lineWidth = 2;
  ctx.strokeRect(180, 86, W - 290, H - 172);

  // Centerpiece: Laurel wreath & terracotta medallion
  ctx.save();
  ctx.translate(W / 2 + 26, H / 2 - 12);

  ctx.strokeStyle = "#1f6e43";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 198, 0, Math.PI * 2);
  ctx.stroke();

  // Laurel leaves around wreath
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.24;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.rotate(side * (Math.PI * 0.5 + a * 0.85));
      ctx.fillStyle = "#1f6e43";
      ctx.beginPath();
      ctx.ellipse(0, -198, 12, 26, side * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Tricolor ribbon center circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#1f6e43";
  ctx.fillRect(-150, -150, 100, 300);
  ctx.fillStyle = "#faf6ee";
  ctx.fillRect(-50, -150, 100, 300);
  ctx.fillStyle = "#b6322f";
  ctx.fillRect(50, -150, 100, 300);
  ctx.restore();

  // Cream emblem disc
  ctx.fillStyle = "#f4ede0";
  ctx.beginPath();
  ctx.arc(0, 0, 102, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c9a24b";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#1f6e43";
  ctx.font = `800 84px ${SANS}`;
  ctx.fillText("26", 0, -6);
  ctx.fillStyle = "#b6322f";
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText("ITALIA", 0, 48);
  ctx.restore();

  drawSpineShadow(ctx, false);
  drawFrontTypography(ctx, member, year, {
    kicker: "#b6322f",
    titleStart: "#1f6e43",
    titleEnd: "#13472b",
    name: "#b6322f",
    edition: "#524c40",
  });
}

function drawFrontKorea(ctx, member, year) {
  ctx.fillStyle = "#f9f6f0";
  ctx.fillRect(0, 0, W, H);

  // Subtle hanji paper border
  ctx.strokeStyle = "#0047a0";
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 58, W - 116, H - 116);
  ctx.strokeStyle = "#cd2e3a";
  ctx.lineWidth = 2;
  ctx.strokeRect(70, 70, W - 140, H - 140);

  // Four Korean Taegeukgi trigrams around the corners
  const tr = "#232328";
  drawTrigram(ctx, 180, 370, -0.78, [false, false, false], tr); // Geon
  drawTrigram(ctx, W - 180, 370, 0.78, [true, false, true], tr); // Gam
  drawTrigram(ctx, 180, H - 360, 0.78, [false, true, false], tr); // Ri
  drawTrigram(ctx, W - 180, H - 360, -0.78, [true, true, true], tr); // Gon

  // Taegeuk red & blue backdrop ring
  ctx.save();
  ctx.translate(W / 2, H / 2 - 12);
  ctx.beginPath();
  ctx.arc(0, 0, 232, Math.PI, 0);
  ctx.fillStyle = "#cd2e3a";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 232, 0, Math.PI);
  ctx.fillStyle = "#0047a0";
  ctx.fill();

  // Inner soft cream halo for Chiikawa
  ctx.fillStyle = "#fffdf9";
  ctx.beginPath();
  ctx.arc(0, 0, 204, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Adorable Chiikawa right in the center!
  drawChiikawa(ctx, W / 2, H / 2 - 2, 0.96);

  // Tiny cute sparkle accents
  drawSparkle(ctx, 270, 460, 18, "#cd2e3a");
  drawSparkle(ctx, 760, 470, 16, "#0047a0");
  drawSparkle(ctx, 742, 850, 18, "#f9a8b8");

  drawSpineShadow(ctx, false);
  drawFrontTypography(ctx, member, year, {
    kicker: "#0047a0",
    titleStart: "#cd2e3a",
    titleEnd: "#8e1c26",
    name: "#0047a0",
    edition: "#524c44",
  });
}

function drawFrontBosnia(ctx, member, year) {
  // Bosnia & Herzegovina royal navy
  ctx.fillStyle = "#172a68";
  ctx.fillRect(0, 0, W, H);

  // Iconic golden-yellow right triangle sweeping diagonally
  ctx.fillStyle = "#f2c42a";
  ctx.beginPath();
  ctx.moveTo(W * 0.28, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H * 0.68);
  ctx.closePath();
  ctx.fill();

  // Clean diagonal parade of crisp white 5-point stars along hypotenuse
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const sx = W * 0.22 + t * (W * 0.72);
    const sy = 56 + t * (H * 0.66);
    drawStar(ctx, sx, sy, 5, 36, 14);
    ctx.fill();
  }

  // Deep navy frame shadow band OVER triangle/stars for crisp text readability
  ctx.fillStyle = "rgba(14, 26, 68, 0.9)";
  ctx.fillRect(0, 108, W, 174);

  // Subtle embossed golden lily centerpiece
  ctx.save();
  ctx.translate(W * 0.48, H * 0.54);
  ctx.fillStyle = "rgba(23, 42, 104, 0.92)";
  ctx.beginPath();
  ctx.arc(0, 0, 178, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f2c42a";
  ctx.lineWidth = 6;
  ctx.stroke();
  drawFleurDeLis(ctx, 0, 6, 1.32, "#f2c42a");
  ctx.restore();

  drawSpineShadow(ctx, true);
  drawFrontTypography(ctx, member, year, {
    kicker: "#f2c42a",
    titleStart: "#ffffff",
    titleEnd: "#ffe47a",
    name: "#f2c42a",
    edition: "rgba(255,255,255,0.78)",
    shadow: "rgba(8,14,42,0.7)",
  });
}

function drawFrontUkraine(ctx, member, year) {
  // Sky blue top half
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.56);
  sky.addColorStop(0, "#004699");
  sky.addColorStop(1, "#0066d6");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H * 0.54);

  // Wheat / sunflower gold bottom half
  const field = ctx.createLinearGradient(0, H * 0.54, 0, H);
  field.addColorStop(0, "#ffd700");
  field.addColorStop(1, "#e5b200");
  ctx.fillStyle = field;
  ctx.fillRect(0, H * 0.54, W, H * 0.46);

  // Crisp glowing horizon seam
  ctx.fillStyle = "rgba(255, 250, 200, 0.45)";
  ctx.fillRect(0, H * 0.54 - 4, W, 8);

  // Geometric minimalist sunburst rays rising above horizon
  ctx.save();
  ctx.translate(W / 2, H * 0.54);
  for (let i = -8; i <= 8; i++) {
    ctx.save();
    ctx.rotate(i * 0.14);
    ctx.fillStyle = "rgba(255, 232, 102, 0.18)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-22, -460);
    ctx.lineTo(22, -460);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Minimalist heraldic shield / Tryzub-inspired emblem
  ctx.fillStyle = "#004699";
  ctx.strokeStyle = "#fff199";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-140, -140);
  ctx.lineTo(140, -140);
  ctx.lineTo(140, 24);
  ctx.quadraticCurveTo(140, 150, 0, 210);
  ctx.quadraticCurveTo(-140, 150, -140, 24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Clean geometric trident-like gold line mark
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 14;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, -82);
  ctx.lineTo(0, 128);
  ctx.moveTo(-64, -54);
  ctx.lineTo(-64, 54);
  ctx.quadraticCurveTo(-64, 96, 0, 96);
  ctx.quadraticCurveTo(64, 96, 64, 54);
  ctx.lineTo(64, -54);
  ctx.moveTo(-36, 18);
  ctx.lineTo(36, 18);
  ctx.stroke();
  ctx.restore();

  // Double frame
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  drawSpineShadow(ctx, false);
  drawFrontTypography(ctx, member, year, {
    kicker: "#ffe875",
    titleStart: "#ffffff",
    titleEnd: "#ffe875",
    name: "#00397d",
    edition: "rgba(0,57,125,0.75)",
  });
}

function drawFrontGTA6(ctx, member, year) {
  // Lush Vice City sunset gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1d103c");
  bg.addColorStop(0.28, "#6f1f6e");
  bg.addColorStop(0.54, "#db3e85");
  bg.addColorStop(0.76, "#ff7d57");
  bg.addColorStop(1, "#ffca6e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Retro sliced Vice sunset disk
  ctx.save();
  ctx.translate(W / 2, H * 0.56);
  const sunG = ctx.createLinearGradient(0, -230, 0, 230);
  sunG.addColorStop(0, "#fff29e");
  sunG.addColorStop(0.55, "#ff7961");
  sunG.addColorStop(1, "#d92d8f");
  ctx.fillStyle = sunG;
  ctx.beginPath();
  ctx.arc(0, 0, 224, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal sunset slices
  ctx.fillStyle = "#5b195c";
  [26, 70, 108, 142, 172].forEach((sy, idx) => {
    ctx.fillRect(-236, sy, 472, 10 + idx * 4);
  });
  ctx.restore();

  // Dark purple horizon sea bar
  ctx.fillStyle = "#190e33";
  ctx.fillRect(0, H * 0.72, W, H * 0.28);

  // Neon horizon perspective grid
  ctx.strokeStyle = "rgba(255, 75, 190, 0.35)";
  ctx.lineWidth = 2;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 24, H * 0.72);
    ctx.lineTo(W / 2 + i * 165, H);
    ctx.stroke();
  }
  [0.76, 0.81, 0.88, 0.96].forEach((ry) => {
    ctx.beginPath();
    ctx.moveTo(0, H * ry);
    ctx.lineTo(W, H * ry);
    ctx.stroke();
  });

  // Flanking palm tree silhouettes
  drawPalmTree(ctx, 20, H * 0.74, 1.38, 1);
  drawPalmTree(ctx, W - 20, H * 0.74, 1.24, -1);

  // Neon art-deco double frame
  ctx.strokeStyle = "rgba(255, 212, 128, 0.78)";
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  // Bold Vice-style "VI" emblem over the sunset
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 248px ${SANS}`;
  ctx.shadowColor = "rgba(28, 6, 52, 0.85)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#2b0c45";
  ctx.strokeText("VI", W / 2, H * 0.56);
  const viGrad = ctx.createLinearGradient(0, H * 0.56 - 100, 0, H * 0.56 + 100);
  viGrad.addColorStop(0, "#fff8d6");
  viGrad.addColorStop(0.55, "#ffffff");
  viGrad.addColorStop(1, "#ff9ad6");
  ctx.fillStyle = viGrad;
  ctx.fillText("VI", W / 2, H * 0.56);
  ctx.restore();

  drawSpineShadow(ctx, true);
  drawFrontTypography(ctx, member, year, {
    kicker: "#ffd899",
    titleStart: "#ffffff",
    titleEnd: "#ff8fd0",
    name: "#ffcf70",
    edition: "rgba(255, 150, 216, 0.85)",
    shadow: "rgba(24, 6, 48, 0.82)",
  });
}

function drawFrontPedro(ctx, member, year) {
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#7c1826");
  bg.addColorStop(0.55, "#59101c");
  bg.addColorStop(1, "#330810");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Spanish gold band accents
  ctx.fillStyle = "#f2c14e";
  ctx.fillRect(0, 316, W, 14);
  ctx.fillRect(0, H - 310, W, 14);

  ctx.save();
  ctx.translate(W / 2, H / 2 - 12);
  ctx.strokeStyle = "rgba(242, 193, 78, 0.65)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 218, 0, Math.PI * 2);
  ctx.stroke();
  drawJetSilhouette(ctx, 0, 0, 1.38, -0.35, "#f2c14e");
  ctx.restore();

  ctx.strokeStyle = "rgba(242, 193, 78, 0.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  drawSpineShadow(ctx, true);
  drawFrontTypography(ctx, member, year, {
    kicker: "#ffd875",
    titleStart: "#fff6d6",
    titleEnd: "#f2c14e",
    name: "#ffffff",
    edition: "rgba(255,216,117,0.75)",
  });
}

function drawFrontAndrey(ctx, member, year) {
  ctx.fillStyle = "#262930";
  ctx.fillRect(0, 0, W, H);

  // Retro Soviet spacecore / TF2 cream & burnt-orange stripe
  ctx.fillStyle = "#e56a2e";
  ctx.fillRect(0, H * 0.42, W, 180);
  ctx.fillStyle = "#f0e5cf";
  ctx.fillRect(0, H * 0.42 + 24, W, 18);
  ctx.fillRect(0, H * 0.42 + 138, W, 18);

  ctx.save();
  ctx.translate(W / 2, H / 2 - 10);
  ctx.strokeStyle = "#f0e5cf";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 260, 108, -0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fillStyle = "#262930";
  ctx.fill();
  ctx.strokeStyle = "#e56a2e";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = "#f0e5cf";
  drawStar(ctx, 0, 0, 5, 76, 30);
  ctx.fill();
  ctx.restore();

  drawSpineShadow(ctx, true);
  drawFrontTypography(ctx, member, year, {
    kicker: "#f0e5cf",
    titleStart: "#fff4dc",
    titleEnd: "#e56a2e",
    name: "#f0e5cf",
    edition: "rgba(240,229,207,0.7)",
  });
}

function drawFrontSky(ctx, member, year) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1f6fb8");
  bg.addColorStop(0.54, "#7abef0");
  bg.addColorStop(1, "#e5f4ff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft geometric clouds
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  [[220, 820, 110], [340, 790, 130], [470, 830, 96], [680, 500, 100], [800, 480, 116]].forEach(
    ([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  );

  // Warm orange sun badge
  ctx.fillStyle = "#f59c42";
  ctx.beginPath();
  ctx.arc(W / 2, H / 2 - 20, 152, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 68px ${MONO}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OK", W / 2, H / 2 - 20);

  drawSpineShadow(ctx, false);
  drawFrontTypography(ctx, member, year, {
    kicker: "#eef7ff",
    titleStart: "#ffffff",
    titleEnd: "#ffe8cc",
    name: "#154470",
    edition: "rgba(21,68,112,0.78)",
    shadow: "rgba(18, 56, 102, 0.35)",
  });
}

function drawFrontMango(ctx, member, year) {
  ctx.fillStyle = "#f9f1e4";
  ctx.fillRect(0, 0, W, H);

  // Artistic mango-amber & teal paint swooshes
  ctx.fillStyle = "#f4a24d";
  ctx.beginPath();
  ctx.arc(W * 0.25, H * 0.56, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2b82a8";
  ctx.beginPath();
  ctx.arc(W * 0.72, H * 0.44, 210, 0, Math.PI * 2);
  ctx.fill();

  // Sketchbook frame
  ctx.strokeStyle = "#23252c";
  ctx.lineWidth = 4;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  // Center cream circle with "26"
  ctx.fillStyle = "#f9f1e4";
  ctx.beginPath();
  ctx.arc(W / 2, H / 2 - 12, 148, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#23252c";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#23252c";
  ctx.font = `800 92px ${SANS}`;
  ctx.fillText("26", W / 2, H / 2 - 14);

  drawSpineShadow(ctx, false);
  drawFrontTypography(ctx, member, year, {
    kicker: "#2b82a8",
    titleStart: "#23252c",
    titleEnd: "#d97724",
    name: "#23252c",
    edition: "#5c574e",
  });
}

export function drawMemberFrontCover(ctx, member, year = 2026) {
  const theme = getThemeKey(member);
  switch (theme) {
    case "miku": return drawFrontMiku(ctx, member, year);
    case "white": return drawFrontWhite(ctx, member, year);
    case "astolfo": return drawFrontAstolfo(ctx, member, year);
    case "rezero": return drawFrontRezero(ctx, member, year);
    case "warthunder": return drawFrontWarThunder(ctx, member, year);
    case "italy": return drawFrontItaly(ctx, member, year);
    case "korea": return drawFrontKorea(ctx, member, year);
    case "bosnia": return drawFrontBosnia(ctx, member, year);
    case "ukraine": return drawFrontUkraine(ctx, member, year);
    case "gta6": return drawFrontGTA6(ctx, member, year);
    case "pedro": return drawFrontPedro(ctx, member, year);
    case "andrey": return drawFrontAndrey(ctx, member, year);
    case "sky": return drawFrontSky(ctx, member, year);
    case "mango": return drawFrontMango(ctx, member, year);
    default: return drawFrontRezero(ctx, member, year);
  }
}

// ============================================================================
// Back Covers (paired to every front cover!)
// ============================================================================

function drawCenterSeal(ctx, label, sub, stroke, text, bg = null) {
  ctx.save();
  ctx.translate(W / 2, H / 2 - 16);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = text;
  ctx.font = `800 72px ${SANS}`;
  ctx.fillText(label, 0, -10);
  ctx.font = `700 18px ${MONO}`;
  ctx.fillText(sub, 0, 42);
  ctx.restore();
}

export function drawMemberBackCover(ctx, member) {
  const theme = getThemeKey(member);
  switch (theme) {
    case "miku": {
      ctx.fillStyle = "#101722";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#39c5bb";
      ctx.fillRect(0, 0, 28, H);
      ctx.fillStyle = "#e41e7f";
      ctx.fillRect(28, 0, 8, H);
      drawCenterSeal(ctx, "01", "LE DORPS", "#39c5bb", "#e8fffe", "#14222c");
      drawBackFooter(ctx, "#7df0e6", "rgba(57,197,187,0.45)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "white": {
      ctx.fillStyle = "#f4f6f9";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(40,46,58,0.06)";
      ctx.lineWidth = 1.5;
      for (let x = 64; x < W; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 64);
        ctx.lineTo(x, H - 64);
        ctx.stroke();
      }
      drawCenterSeal(ctx, "26", "LE DORPS", "#c1c8d3", "#1e222a", "#ffffff");
      drawBackFooter(ctx, "#6b7482", "#c8ced8");
      drawBackSpineShadow(ctx, false);
      break;
    }
    case "astolfo": {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#f9c6da");
      bg.addColorStop(1, "#e582b0");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Black/white stripe hem
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#1f1d24" : "#ffffff";
        ctx.fillRect(i * 78, H - 56, 78, 56);
      }
      ctx.save();
      ctx.translate(W / 2, H / 2 - 20);
      ctx.fillStyle = "rgba(255,248,252,0.4)";
      ctx.beginPath();
      ctx.arc(0, 0, 146, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d9a94c";
      ctx.lineWidth = 4;
      ctx.stroke();
      drawFleurDeLis(ctx, 0, 4, 0.96, "#1f1d24");
      ctx.restore();
      drawSparkle(ctx, 250, 320, 22, "#fff8fb");
      drawSparkle(ctx, 774, 340, 20, "#ffe296");
      drawBackFooter(ctx, "#2c1422", "rgba(255,248,252,0.75)");
      drawBackSpineShadow(ctx, false);
      break;
    }
    case "rezero": {
      const bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 820);
      bg.addColorStop(0, "#31205d");
      bg.addColorStop(1, "#0f0a21");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      drawSnowflake(ctx, W / 2, H / 2 - 20, 165, "rgba(210,232,255,0.68)", 5);
      drawCenterSeal(ctx, "26", "RE:DORPS", "#f2d388", "#eef7ff", "rgba(22,14,48,0.88)");
      drawBackFooter(ctx, "#cfe4ff", "rgba(242,211,136,0.45)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "warthunder": {
      ctx.fillStyle = "#262d24";
      ctx.fillRect(0, 0, W, H);
      // Hazard stripe footer
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, H - 54, W, 54);
      ctx.clip();
      for (let i = -2; i < 20; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#e5ad34" : "#1c211a";
        ctx.beginPath();
        ctx.moveTo(i * 68, H);
        ctx.lineTo(i * 68 + 34, H);
        ctx.lineTo(i * 68 + 68, H - 54);
        ctx.lineTo(i * 68 + 34, H - 54);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      drawCenterSeal(ctx, "26", "SQD-26", "#e5ad34", "#f5f1e4", "#1c211a");
      drawBackFooter(ctx, "#e5ad34", "rgba(205,200,178,0.35)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "italy": {
      ctx.fillStyle = "#184a31";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#1f6e43";
      ctx.fillRect(W / 2 - 24, 0, 16, H);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(W / 2 - 8, 0, 16, H);
      ctx.fillStyle = "#b6322f";
      ctx.fillRect(W / 2 + 8, 0, 16, H);
      drawCenterSeal(ctx, "26", "ITALIA", "#d9b45b", "#f4ede0", "#184a31");
      drawBackFooter(ctx, "#f4ede0", "rgba(217,180,91,0.5)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "korea": {
      ctx.fillStyle = "#f9f6f0";
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2 - 16);
      ctx.beginPath();
      ctx.arc(0, 0, 128, Math.PI, 0);
      ctx.fillStyle = "#cd2e3a";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 128, 0, Math.PI);
      ctx.fillStyle = "#0047a0";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 66px ${SANS}`;
      ctx.fillText("26", 0, -4);
      ctx.restore();
      drawBackFooter(ctx, "#0047a0", "#cd2e3a");
      drawBackSpineShadow(ctx, false);
      break;
    }
    case "bosnia": {
      ctx.fillStyle = "#172a68";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f2c42a";
      ctx.fillRect(W - 60, 0, 60, H);
      ctx.save();
      ctx.translate(W / 2, H / 2 - 16);
      drawFleurDeLis(ctx, 0, 6, 1.15, "#f2c42a");
      ctx.restore();
      drawBackFooter(ctx, "#f2c42a", "rgba(242,196,42,0.45)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "ukraine": {
      ctx.fillStyle = "#0057b7";
      ctx.fillRect(0, 0, W, H / 2);
      ctx.fillStyle = "#ffd700";
      ctx.fillRect(0, H / 2, W, H / 2);
      drawCenterSeal(ctx, "26", "LE DORPS", "#ffd700", "#ffffff", "#004699");
      drawBackFooter(ctx, "#00397d", "rgba(255,255,255,0.45)");
      drawBackSpineShadow(ctx, false);
      break;
    }
    case "gta6": {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#1d103c");
      bg.addColorStop(1, "#4f1857");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      drawCenterSeal(ctx, "VI", "LE DORPS", "#ff79c6", "#ffcf70", "#221142");
      drawBackFooter(ctx, "#ffcf70", "rgba(255, 121, 198, 0.55)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "pedro": {
      ctx.fillStyle = "#59101c";
      ctx.fillRect(0, 0, W, H);
      drawCenterSeal(ctx, "26", "LE DORPS", "#f2c14e", "#fff6d6", "#420b14");
      drawBackFooter(ctx, "#f2c14e", "rgba(242,193,78,0.45)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "andrey": {
      ctx.fillStyle = "#262930";
      ctx.fillRect(0, 0, W, H);
      drawCenterSeal(ctx, "26", "LE DORPS", "#e56a2e", "#f0e5cf", "#1e2026");
      drawBackFooter(ctx, "#f0e5cf", "rgba(229,106,46,0.5)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    case "sky": {
      ctx.fillStyle = "#5daee8";
      ctx.fillRect(0, 0, W, H);
      drawCenterSeal(ctx, "OK", "LE DORPS", "#ffffff", "#ffffff", "#f59c42");
      drawBackFooter(ctx, "#1e568a", "rgba(255,255,255,0.55)");
      drawBackSpineShadow(ctx, false);
      break;
    }
    case "mango": {
      ctx.fillStyle = "#2b82a8";
      ctx.fillRect(0, 0, W, H);
      drawCenterSeal(ctx, "26", "LE DORPS", "#f4a24d", "#f9f1e4", "#216684");
      drawBackFooter(ctx, "#f9f1e4", "rgba(244,162,77,0.55)");
      drawBackSpineShadow(ctx, true);
      break;
    }
    default: {
      ctx.fillStyle = "#1a2947";
      ctx.fillRect(0, 0, W, H);
      drawCenterSeal(ctx, "26", "LE DORPS", "#e6c678", "#e6c678");
      drawBackFooter(ctx, "#e6c678", "rgba(230,198,120,0.45)");
      drawBackSpineShadow(ctx, true);
    }
  }
}
