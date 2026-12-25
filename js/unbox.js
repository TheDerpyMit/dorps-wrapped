/**
 * Physical 3D Desk Unboxing & Persistent Interactive 3D Radio Scene (Three.js)
 * ----------------------------------------------------------------------------
 * Full-viewport real 3D WebGL scene sitting over the cutting-mat table:
 *  1. Sealed 3D cardboard parcel box (4 hinged 3D flaps, corrugated kraft textures,
 *     shipping label, inner packing tissue) sealed with a real 3D vertex-peeling tape strip.
 *  2. Drag (or click) the 3D packing tape to physically curl & peel it off -> flaps swing open.
 *  3. Drag (or click) the 3D vintage radio out of the box and physically place it on the
 *     left side of the cutting mat (telescopic antenna extends on landing!).
 *  4. Click the 3D radio anytime (before OR after opening the book) -> the 3D camera
 *     smoothly moves over and zooms right onto the radio so you can physically press its
 *     3D tactile buttons (PLAY/PAUSE, TUNE/NEXT STATION, STOP) and turn its knobs!
 *  5. Drag (or click) the 3D Dorps Wrapped 26 magazine out of the box -> the empty 3D box
 *     physically slides off the table and the magazine lands flat on center, handing off
 *     cleanly into LeafThrough while the 3D radio stays live on the left side of the desk.
 */

import * as THREE from "three";
import { CONFIG } from "../data/members.js?v=75";
import { RADIO_STATIONS } from "./radioAudio.js?v=77";
import { drawMemberFrontCover } from "./coverArt.js?v=70";

// ============================================================================
// Procedural High-Res Canvas Textures
// ============================================================================

function makeCardboardTexture(baseHex = "#c79b68", darkHex = "#a67948", addFlutes = false) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, baseHex);
  grad.addColorStop(1, darkHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic kraft paper fibers
  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 4 + Math.random() * 24;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(62, 36, 14, 0.055)" : "rgba(255, 238, 210, 0.05)";
    ctx.fillRect(x, y, w, 1.4);
  }

  if (addFlutes) {
    // Corrugated cardboard flute pattern along cut edges
    ctx.fillStyle = "rgba(48, 26, 8, 0.42)";
    for (let x = 0; x < 512; x += 14) {
      ctx.beginPath();
      ctx.arc(x + 7, 256, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBackFlapTexture(nickname) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, "#cda270");
  grad.addColorStop(1, "#b48653");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(62,36,14,0.05)" : "rgba(255,240,214,0.045)";
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 6 + Math.random() * 26, 1.5);
  }

  // Crisp printed shipping label on the upper-left area of the back flap
  ctx.save();
  ctx.translate(290, 256);
  ctx.rotate(-0.045);

  ctx.shadowColor = "rgba(32, 18, 6, 0.22)";
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = "#f7f3e8";
  ctx.fillRect(-200, -130, 400, 260);
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = "#222429";
  ctx.lineWidth = 4;
  ctx.strokeRect(-186, -116, 372, 232);

  // Header band
  ctx.fillStyle = "#1c1e24";
  ctx.fillRect(-186, -116, 372, 46);
  ctx.fillStyle = "#f7f3e8";
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("LE DORPS POST · PRIORITY", -168, -86);

  ctx.fillStyle = "#5c606a";
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText("DELIVER TO:", -168, -36);

  ctx.fillStyle = "#16181d";
  ctx.font = '800 42px "Inter", sans-serif';
  ctx.fillText(String(nickname || "FRIEND").toUpperCase(), -168, 16, 336);

  ctx.fillStyle = "#5c606a";
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText("EDITION 2026 · HANDLE WITH CARE", -168, 48);

  // Crisp barcode at bottom of shipping label
  ctx.fillStyle = "#181a1f";
  let bx = -168;
  for (let i = 0; i < 42; i++) {
    const bw = (i * 7 + 3) % 4 === 0 ? 6 : (i * 5) % 3 === 0 ? 4 : 2;
    ctx.fillRect(bx, 66, bw, 36);
    bx += bw + ((i * 3) % 2 === 0 ? 3 : 5);
    if (bx > 165) break;
  }

  ctx.restore();

  // Small dark postal routing ink on right side of flap
  ctx.save();
  ctx.translate(770, 240);
  ctx.strokeStyle = "rgba(38, 24, 12, 0.45)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(38, 24, 12, 0.52)";
  ctx.textAlign = "center";
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.fillText("DEC 25", 0, -6);
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText("2026", 0, 26);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeFrontFlapTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, "#ca9f6d");
  grad.addColorStop(1, "#b18350");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(62,36,14,0.05)" : "rgba(255,240,214,0.045)";
    ctx.fillRect(Math.random() * 1024, Math.random() * 512, 6 + Math.random() * 26, 1.5);
  }

  // Tilted red postal rubber stamp
  ctx.save();
  ctx.translate(715, 270);
  ctx.rotate(0.14);
  ctx.strokeStyle = "rgba(182, 42, 42, 0.78)";
  ctx.lineWidth = 8;
  ctx.strokeRect(-180, -68, 360, 136);
  ctx.lineWidth = 3;
  ctx.strokeRect(-168, -56, 336, 112);

  ctx.fillStyle = "rgba(182, 42, 42, 0.82)";
  ctx.textAlign = "center";
  ctx.font = '800 34px "JetBrains Mono", monospace';
  ctx.fillText("WRAPPED ’26", 0, -4);
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText("LE DORPS ARCHIVE", 0, 34);
  ctx.restore();

  // Subtle dark ink arrows on lower left
  ctx.save();
  ctx.translate(160, 310);
  ctx.fillStyle = "rgba(44, 26, 12, 0.44)";
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText("↑↑ THIS SIDE UP", 0, 0);
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText("CONTAINS: 1x RADIO · 1x USB · 1x JOURNAL", 0, 32);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeTapeTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "rgba(222, 188, 134, 0.92)");
  grad.addColorStop(0.5, "rgba(235, 206, 156, 0.96)");
  grad.addColorStop(1, "rgba(210, 174, 120, 0.92)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 128);

  // Subtle glossy longitudinal tape sheen streaks
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.fillRect(0, 16, 1024, 12);
  ctx.fillRect(0, 96, 1024, 8);

  // Bright coral pull-tab wrap + clearly readable PEEL arrow on the top-left seam
  ctx.fillStyle = "#c9463d";
  ctx.fillRect(0, 0, 265, 128);
  ctx.fillStyle = "#fff7ec";
  ctx.font = '800 34px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PEEL →", 184, 66);

  // Subtle repeated sealing pattern along the rest of the tape
  ctx.fillStyle = "rgba(92, 60, 28, 0.34)";
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText("LE DORPS · SEALED", 455, 66);
  ctx.fillText("LE DORPS · SEALED", 785, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeWoodTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#754626");
  grad.addColorStop(0.5, "#5e351a");
  grad.addColorStop(1, "#482712");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Rich fine walnut wood grain streaks + subtle organic pores
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.13) * 4;
    ctx.fillStyle = y % 6 === 0 ? "rgba(22, 10, 3, 0.2)" : "rgba(164, 106, 58, 0.09)";
    ctx.fillRect(0, y + wave * 0.12, 512, 1.5);
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = "rgba(24, 11, 4, 0.14)";
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 12 + Math.random() * 34, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFaceplateTexture() {
  const W = 1024;
  const H = 576;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  // Warm brushed champagne-aluminum faceplate base
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#f4ecdc");
  grad.addColorStop(0.55, "#eae0cc");
  grad.addColorStop(1, "#ded3bc");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal brushed-metal hairline grain
  for (let y = 0; y < H; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? "rgba(255, 255, 255, 0.12)" : "rgba(70, 58, 42, 0.035)";
    ctx.fillRect(0, y, W, 1);
  }

  // Exact world -> faceplate UV coordinate helpers (faceplate: w=1.78, h=1.00, center=(0, 0.62))
  const px = (wx) => ((wx + 0.89) / 1.78) * W;
  const py = (wy) => ((1.12 - wy) / 1.0) * H;

  // Fine architectural divider hairline between speaker side & tuner/control bay
  ctx.strokeStyle = "rgba(42, 36, 30, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px(-0.015), py(1.06));
  ctx.lineTo(px(-0.015), py(0.17));
  ctx.stroke();

  // Helper: silk-screen radial tick scale around a physical rotary dial
  function drawDialScale(wx, wy, radPx, label, leftTag, rightTag, ticks = 11) {
    const cx = px(wx);
    const cy = py(wy);

    ctx.save();
    for (let i = 0; i < ticks; i++) {
      const frac = i / (ticks - 1);
      // Sweep clockwise from lower-left (-225deg / 135deg) over top to lower-right (45deg)
      const ang = (135 + frac * 270) * (Math.PI / 180);
      const major = i === 0 || i === ticks - 1 || i === Math.floor(ticks / 2);
      const r0 = radPx + 8;
      const r1 = radPx + (major ? 22 : 15);
      ctx.strokeStyle = major ? "#24221f" : "rgba(36, 34, 31, 0.52)";
      ctx.lineWidth = major ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }

    ctx.fillStyle = "#2b2824";
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + radPx + 51);
    ctx.restore();
  }

  // Exact silk-screened scale rings aligned to our 3 physical knurled dials
  drawDialScale(0.16, 0.43, 66, "VOLUME", null, null, 11);
  drawDialScale(0.44, 0.43, 66, "TONE", null, null, 11);
  drawDialScale(0.73, 0.43, 82, "TUNING", null, null, 15);

  // Lower-left labels aligned directly to Headphone jack, POWER switch, and BASS switch
  ctx.fillStyle = "#2b2824";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillText("PHONES", px(-0.74), py(0.148));

  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillStyle = "#b94a24";
  ctx.fillText("ON", px(-0.48), py(0.278));
  ctx.fillStyle = "#2b2824";
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillText("POWER", px(-0.48), py(0.148));

  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillStyle = "#b94a24";
  ctx.fillText("BOOST", px(-0.22), py(0.278));
  ctx.fillStyle = "#2b2824";
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillText("BASS", px(-0.22), py(0.148));

  // Top-right STEREO indicator label beside jewel LED
  ctx.fillStyle = "rgba(43, 40, 36, 0.72)";
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.fillText("STEREO · FM", px(0.735), py(1.068));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeSpeakerClothTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "#1c1a18";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven dark acoustic cloth + warm metallic speckle grid
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 512; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      ctx.fillStyle = alt ? "#2d2823" : "#151311";
      ctx.fillRect(x, y, 6, 6);
      if (alt) {
        ctx.fillStyle = "rgba(218, 186, 134, 0.14)";
        ctx.fillRect(x + 1, y + 1, 2, 2);
      }
    }
  }

  // Soft dark circular acoustic cavity shadow hinting at the woofer behind the mesh
  const rg = ctx.createRadialGradient(256, 256, 30, 256, 256, 210);
  rg.addColorStop(0, "rgba(0, 0, 0, 0.52)");
  rg.addColorStop(0.62, "rgba(0, 0, 0, 0.28)");
  rg.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeBrassBadgeTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 256, 72);
  grad.addColorStop(0, "#ebd091");
  grad.addColorStop(0.5, "#c99f4f");
  grad.addColorStop(1, "#9a742e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 72);

  ctx.strokeStyle = "#4d3512";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeDialTexture() {
  const W = 640;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");

  // Dark illuminated vintage dial backing
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#23262c");
  grad.addColorStop(1, "#16181d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle warm recessed inner bezel border
  ctx.strokeStyle = "rgba(255, 206, 128, 0.32)";
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  // ---- LEFT 68%: FM FREQUENCY DIAL ----
  ctx.fillStyle = "#f7d494";
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("FM", 26, 46);

  ctx.fillStyle = "rgba(247, 212, 148, 0.72)";
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.fillText("MHz", 422, 46);

  // Frequency scale rail (x = 34 to 414)
  ctx.strokeStyle = "rgba(255, 226, 172, 0.82)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(30, 124);
  ctx.lineTo(418, 124);
  ctx.stroke();

  const freqs = ["88", "92", "96", "100", "104", "108"];
  ctx.textAlign = "center";
  for (let i = 0; i <= 25; i++) {
    const x = 34 + (i / 25) * 380;
    const major = i % 5 === 0;
    ctx.strokeStyle = major ? "#ffe8ba" : "rgba(255, 226, 172, 0.48)";
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, major ? 96 : 108);
    ctx.lineTo(x, 134);
    ctx.stroke();

    if (major) {
      ctx.fillStyle = "#ffe8ba";
      ctx.font = '700 19px "JetBrains Mono", monospace';
      ctx.fillText(freqs[i / 5], x, 168);
    }
  }

  // Station preset orange indicator dots along bottom of FM dial
  ctx.fillStyle = "#fb923c";
  RADIO_STATIONS.forEach((st) => {
    const sx = 34 + st.needleNorm * 380;
    ctx.beginPath();
    ctx.arc(sx, 206, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // ---- CHROME VERTICAL DIVIDER ----
  ctx.fillStyle = "#525760";
  ctx.fillRect(438, 12, 8, H - 24);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(440, 12, 2, H - 24);

  // ---- RIGHT 32%: WARM BACKLIT ANALOG VU METER ----
  const vuX = 452;
  const vuW = 176;
  const vuGrad = ctx.createLinearGradient(vuX, 14, vuX, H - 14);
  vuGrad.addColorStop(0, "#fdf2d8");
  vuGrad.addColorStop(1, "#e8d2a2");
  ctx.fillStyle = vuGrad;
  ctx.fillRect(vuX, 16, vuW, H - 32);

  // VU meter arc scale (pivoted near bottom center of VU bay)
  const vcx = vuX + vuW / 2;
  const vcy = H - 24;
  const vr = 142;

  // Normal zone (-20..0 dB) in dark ink
  ctx.strokeStyle = "#231e18";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(vcx, vcy, vr, -Math.PI * 0.69, -Math.PI * 0.42);
  ctx.stroke();

  // Overload peak zone (0..+3 dB) in warm red
  ctx.strokeStyle = "#dc2626";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(vcx, vcy, vr, -Math.PI * 0.42, -Math.PI * 0.31);
  ctx.stroke();

  // VU scale ticks & dB markings
  const vuLabels = [
    { a: -0.68, t: "-20", red: false },
    { a: -0.58, t: "-7", red: false },
    { a: -0.50, t: "-3", red: false },
    { a: -0.42, t: "0", red: false },
    { a: -0.32, t: "+3", red: true },
  ];
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  vuLabels.forEach((m) => {
    const rad = m.a * Math.PI;
    ctx.strokeStyle = m.red ? "#dc2626" : "#231e18";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(vcx + Math.cos(rad) * (vr - 12), vcy + Math.sin(rad) * (vr - 12));
    ctx.lineTo(vcx + Math.cos(rad) * (vr + 5), vcy + Math.sin(rad) * (vr + 5));
    ctx.stroke();

    ctx.fillStyle = m.red ? "#dc2626" : "#231e18";
    ctx.fillText(m.t, vcx + Math.cos(rad) * (vr - 29), vcy + Math.sin(rad) * (vr - 29));
  });

  ctx.fillStyle = "#2b241c";
  ctx.font = '800 24px "Inter", sans-serif';
  ctx.fillText("VU", vcx, 174);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeKeycapTexture(symbol, bgHex, fgHex, sublabel = "") {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext("2d");

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 192);

  // Subtle recessed keycap top border
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 172);

  ctx.fillStyle = fgHex;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '800 72px "Inter", sans-serif';
  ctx.fillText(symbol, 128, sublabel ? 80 : 98);

  if (sublabel) {
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(sublabel, 128, 146);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeMagazineCoverTexture(member) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1380;
  const ctx = c.getContext("2d");
  drawMemberFrontCover(ctx, member, CONFIG.year);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makePageEdgesTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#efe9db";
  ctx.fillRect(0, 0, 64, 256);
  ctx.fillStyle = "rgba(110, 96, 76, 0.28)";
  for (let x = 2; x < 64; x += 4) {
    ctx.fillRect(x, 0, 1.2, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// Main 3D Physical Desk Scene Controller
// ============================================================================

export function createUnboxingExperience({
  stageEl,
  radioHitEl,
  usbHitEl = null,
  radioZoomHudEl,
  muteBtnEl,
  member,
  radioAudio,
  onMagazineReady,
  onCameraZoomChange,
  onUsbClick = null,
  onUsbExportStateChange = null,
  waitForStartThrow = false,
  onSceneReady = null,
}) {
  const nick = member.nickname || member.name;

  stageEl.innerHTML = `
    <div class="desk-3d-wrap" id="desk-3d-wrap"></div>
    <div class="unbox-hint-pill" id="unbox-hint">Grab and pull the packing tape all the way across to peel it off</div>
  `;
  stageEl.hidden = false;
  stageEl.dataset.mode = "unbox";

  const hostEl = stageEl.querySelector("#desk-3d-wrap");
  const hintEl = stageEl.querySelector("#unbox-hint");

  // ---- WebGL Renderer & Scene ----
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.localClippingEnabled = true;
  hostEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Grounded high-angle overhead desk camera (~10 deg parallax) so objects sit flat on the cutting mat
  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 60);
  const DESK_CAM_POS = new THREE.Vector3(0, 10.6, 2.05);
  const DESK_CAM_LOOK = new THREE.Vector3(0, 0.25, 0.02);
  const OPEN_CAM_POS = new THREE.Vector3(0, 10.35, 2.35);
  const OPEN_CAM_LOOK = new THREE.Vector3(-0.15, 0.28, 0.02);

  const camPosCurrent = new THREE.Vector3(0, 11.4, 2.4);
  const camLookCurrent = DESK_CAM_LOOK.clone();
  const camPosTarget = DESK_CAM_POS.clone();
  const camLookTarget = DESK_CAM_LOOK.clone();
  camera.position.copy(camPosCurrent);
  camera.lookAt(camLookCurrent);

  // ---- Studio Desk Lighting + Grounded Contact Shadows ----
  const hemiLight = new THREE.HemisphereLight(0xfff7ea, 0x162d1f, 1.25);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffeed6, 2.3);
  sunLight.position.set(-4.6, 11.8, 4.4);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 28;
  sunLight.shadow.camera.left = -9;
  sunLight.shadow.camera.right = 9;
  sunLight.shadow.camera.top = 7;
  sunLight.shadow.camera.bottom = -7;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.radius = 3.2;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xbbe0ff, 0.6);
  rimLight.position.set(5.5, 5.0, -4.5);
  scene.add(rimLight);

  // Warm overhead desk-lamp spotlight (fades in smoothly when Night Mode is toggled)
  const lampLight = new THREE.SpotLight(0xffbe73, 0, 26, Math.PI / 3.4, 0.62, 1.1);
  lampLight.position.set(1.2, 9.6, 1.4);
  lampLight.target.position.set(0, 0, 0);
  scene.add(lampLight);
  scene.add(lampLight.target);

  // Transparent shadow-catching table floor at y = 0 (sits right on the cutting mat)
  const tableFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.ShadowMaterial({ opacity: 0.42 })
  );
  tableFloor.rotation.x = -Math.PI / 2;
  tableFloor.position.y = 0;
  tableFloor.receiveShadow = true;
  scene.add(tableFloor);

  // Soft ambient-occlusion contact shadow helper (uses polygonOffset so it never Z-fights with floor/bases)
  function makeContactShadow(w, d, opacity = 0.46) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    ctx.filter = "blur(18px)";
    ctx.fillStyle = `rgba(4, 14, 8, ${opacity})`;
    ctx.fillRect(36, 36, 184, 184);
    ctx.filter = "blur(6px)";
    ctx.fillStyle = `rgba(2, 10, 5, ${Math.min(0.7, opacity + 0.16)})`;
    ctx.fillRect(52, 52, 152, 152);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.003;
    return mesh;
  }

  // ---- Subtle 3D Cutting-Mat Landing Zones (shown while dragging/unboxing) ----
  function makeLandingGuide(w, d, labelText) {
    const group = new THREE.Group();
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.strokeStyle = "rgba(235, 250, 240, 0.58)";
    ctx.lineWidth = 10;
    ctx.setLineDash([28, 20]);
    ctx.strokeRect(24, 24, 464, 464);

    ctx.fillStyle = "rgba(235, 250, 240, 0.08)";
    ctx.fillRect(24, 24, 464, 464);

    ctx.fillStyle = "rgba(235, 250, 240, 0.78)";
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labelText, 256, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.012;
    group.add(mesh);
    group.userData.mat = mat;
    return group;
  }

  const radioLandingGuide = makeLandingGuide(2.25, 1.35, "PLACE RADIO");
  scene.add(radioLandingGuide);

  const magLandingGuide = makeLandingGuide(2.65, 3.55, "PLACE MAGAZINE");
  magLandingGuide.position.set(0, 0, 0.12);
  scene.add(magLandingGuide);

  // ============================================================================
  // 1. REAL 3D CARDBOARD PARCEL BOX + 4 HINGED FLAPS + 3D VERTEX-PEELING TAPE
  // ============================================================================

  const BW = 4.35;
  const BH = 1.85;
  const BD = 3.1;
  const WT = 0.105;
  const BOX_BASE_Y = 0.01; // Clean clearance above contact shadow plane (y = 0.003)

  const kraftOuterTex = makeCardboardTexture("#c89d6b", "#ab7d4c", false);
  const kraftInnerTex = makeCardboardTexture("#9c7246", "#7d5832", false);
  const kraftEdgeTex = makeCardboardTexture("#a37544", "#7b532b", true);

  const outerMat = new THREE.MeshStandardMaterial({ map: kraftOuterTex, roughness: 0.88, metalness: 0.02 });
  const innerMat = new THREE.MeshStandardMaterial({ map: kraftInnerTex, roughness: 0.94, metalness: 0.01 });
  const edgeMat = new THREE.MeshStandardMaterial({ map: kraftEdgeTex, roughness: 0.95, metalness: 0.0 });
  const backFlapTopMat = new THREE.MeshStandardMaterial({
    map: makeBackFlapTexture(nick),
    roughness: 0.84,
    metalness: 0.02,
  });
  const frontFlapTopMat = new THREE.MeshStandardMaterial({
    map: makeFrontFlapTexture(),
    roughness: 0.84,
    metalness: 0.02,
  });

  const boxGroup = new THREE.Group();
  boxGroup.position.set(11.5, 4.6, -3.6); // Thrown onto the table from off-screen right
  boxGroup.rotation.set(-0.22, -0.52, 0.24);
  scene.add(boxGroup);

  const boxContactShadow = makeContactShadow(BW + 1.0, BD + 1.0, 0.5);
  boxGroup.add(boxContactShadow);

  const addBoxWall = (w, h, d, x, y, z, mats) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    boxGroup.add(m);
    return m;
  };

  // Bottom slab (y = BOX_BASE_Y .. BOX_BASE_Y + WT) & 4 non-overlapping corrugated walls above it
  const wallH = BH - WT - BOX_BASE_Y;
  const wallMidY = BOX_BASE_Y + WT + wallH / 2;
  addBoxWall(BW, WT, BD, 0, BOX_BASE_Y + WT / 2, 0, [edgeMat, edgeMat, innerMat, outerMat, edgeMat, edgeMat]);
  addBoxWall(WT, wallH, BD, -BW / 2 + WT / 2, wallMidY, 0, [innerMat, outerMat, edgeMat, edgeMat, outerMat, outerMat]);
  addBoxWall(WT, wallH, BD, +BW / 2 - WT / 2, wallMidY, 0, [outerMat, innerMat, edgeMat, edgeMat, outerMat, outerMat]);
  addBoxWall(BW - WT * 2 - 0.004, wallH, WT, 0, wallMidY, -BD / 2 + WT / 2, [edgeMat, edgeMat, edgeMat, edgeMat, innerMat, outerMat]);
  addBoxWall(BW - WT * 2 - 0.004, wallH, WT, 0, wallMidY, +BD / 2 - WT / 2, [edgeMat, edgeMat, edgeMat, edgeMat, outerMat, innerMat]);

  // Crinkled kraft packing paper bed sitting cleanly above the bottom slab (zero intersection)
  const tissueGeo = new THREE.PlaneGeometry(BW - WT * 2 - 0.14, BD - WT * 2 - 0.14, 14, 10);
  tissueGeo.rotateX(-Math.PI / 2);
  const tPos = tissueGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const px = tPos.getX(i);
    const pz = tPos.getZ(i);
    tPos.setY(i, Math.sin(px * 3.1 + pz * 2.4) * 0.026 + Math.cos(px * 5.2 - pz * 4.1) * 0.014);
  }
  tissueGeo.computeVertexNormals();
  const tissueMesh = new THREE.Mesh(
    tissueGeo,
    new THREE.MeshStandardMaterial({ color: 0xe4d4b7, roughness: 0.96, side: THREE.DoubleSide })
  );
  tissueMesh.position.set(0, BOX_BASE_Y + WT + 0.065, 0);
  tissueMesh.receiveShadow = true;
  boxGroup.add(tissueMesh);

  // Left & Right inner dust flaps (inset cleanly below main flaps and between front/back walls)
  const dustFlapW = 1.32;
  const dustFlapD = BD - WT * 2 - 0.08;
  const leftDustPivot = new THREE.Group();
  leftDustPivot.position.set(-BW / 2 + WT + 0.004, BH - 0.032, 0);
  const leftDustMesh = new THREE.Mesh(
    new THREE.BoxGeometry(dustFlapW, 0.04, dustFlapD),
    [edgeMat, edgeMat, outerMat, innerMat, edgeMat, edgeMat]
  );
  leftDustMesh.position.set(dustFlapW / 2, 0, 0);
  leftDustMesh.castShadow = true;
  leftDustMesh.receiveShadow = true;
  leftDustPivot.add(leftDustMesh);
  boxGroup.add(leftDustPivot);

  const rightDustPivot = new THREE.Group();
  rightDustPivot.position.set(BW / 2 - WT - 0.004, BH - 0.032, 0);
  const rightDustMesh = new THREE.Mesh(
    new THREE.BoxGeometry(dustFlapW, 0.04, dustFlapD),
    [edgeMat, edgeMat, outerMat, innerMat, edgeMat, edgeMat]
  );
  rightDustMesh.position.set(-dustFlapW / 2, 0, 0);
  rightDustMesh.castShadow = true;
  rightDustMesh.receiveShadow = true;
  rightDustPivot.add(rightDustMesh);
  boxGroup.add(rightDustPivot);

  // Back & Front main top flaps (bottom sits cleanly at BH + 0.008, top at BH + 0.060 -> zero Z-fighting!)
  const mainFlapD = BD / 2 - 0.024;
  const backFlapPivot = new THREE.Group();
  backFlapPivot.position.set(0, BH + 0.034, -BD / 2 + WT / 2);
  const backFlapMesh = new THREE.Mesh(
    new THREE.BoxGeometry(BW, 0.052, mainFlapD),
    [edgeMat, edgeMat, backFlapTopMat, innerMat, edgeMat, edgeMat]
  );
  backFlapMesh.position.set(0, 0, mainFlapD / 2);
  backFlapMesh.castShadow = true;
  backFlapMesh.receiveShadow = true;
  backFlapPivot.add(backFlapMesh);
  boxGroup.add(backFlapPivot);

  const frontFlapPivot = new THREE.Group();
  frontFlapPivot.position.set(0, BH + 0.034, BD / 2 - WT / 2);
  const frontFlapMesh = new THREE.Mesh(
    new THREE.BoxGeometry(BW, 0.052, mainFlapD),
    [edgeMat, edgeMat, frontFlapTopMat, innerMat, edgeMat, edgeMat]
  );
  frontFlapMesh.position.set(0, 0, -mainFlapD / 2);
  frontFlapMesh.castShadow = true;
  frontFlapMesh.receiveShadow = true;
  frontFlapPivot.add(frontFlapMesh);
  boxGroup.add(frontFlapPivot);

  // ---- Real 3D Packing Tape Ribbon with Vertex-by-Vertex Peel Curl ----
  const TAPE_SIDE = 0.56;
  const TAPE_LEN = TAPE_SIDE + BW + TAPE_SIDE;
  const TAPE_W = 0.48;
  const TAPE_SEGS_X = 64;
  const TAPE_SEGS_Z = 4;

  const tapeGeo = new THREE.PlaneGeometry(TAPE_LEN, TAPE_W, TAPE_SEGS_X, TAPE_SEGS_Z);
  const tapeMat = new THREE.MeshStandardMaterial({
    map: makeTapeTexture(),
    transparent: true,
    opacity: 0.95,
    roughness: 0.24,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const tapeMesh = new THREE.Mesh(tapeGeo, tapeMat);
  tapeMesh.castShadow = true;
  tapeMesh.userData.interact = "tape";
  boxGroup.add(tapeMesh);

  // Generous invisible collider along the tape seam so grabbing is effortless
  const tapeHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(BW + 0.5, 0.45, 0.95),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  tapeHitBox.position.set(0, BH + 0.09, 0);
  tapeHitBox.userData.interact = "tape";
  boxGroup.add(tapeHitBox);

  function updateTapeVertices(peelProgress, hoverLift = 0, pullZ = 0) {
    const pos = tapeGeo.attributes.position;
    const peelS = peelProgress * (TAPE_LEN - 0.08);
    const topY = BH + 0.072; // Clean 0.012 offset above main flaps (BH + 0.060)
    const leftX = -BW / 2 - 0.024;
    const rightX = BW / 2 + 0.024;

    const getPathPoint = (s) => {
      if (s < TAPE_SIDE) {
        const down = TAPE_SIDE - s;
        const tabLift = s < 0.22 ? (1 - s / 0.22) * (0.09 + hoverLift * 0.16) : 0;
        return { x: leftX - tabLift, y: topY - down + tabLift * 0.35 };
      }
      if (s <= TAPE_SIDE + BW) {
        return { x: -BW / 2 + (s - TAPE_SIDE), y: topY };
      }
      const down = s - (TAPE_SIDE + BW);
      return { x: rightX, y: topY - down };
    };

    const hinge = getPathPoint(peelS);
    const curlR = 0.22;

    for (let iz = 0; iz <= TAPE_SEGS_Z; iz++) {
      const z = (iz / TAPE_SEGS_Z - 0.5) * TAPE_W;
      for (let ix = 0; ix <= TAPE_SEGS_X; ix++) {
        const idx = iz * (TAPE_SEGS_X + 1) + ix;
        const s = (ix / TAPE_SEGS_X) * TAPE_LEN;

        if (s >= peelS) {
          const pt = getPathPoint(s);
          pos.setXYZ(idx, pt.x, pt.y, z);
        } else {
          // Physical sticky-tape spiral curl + elastic hand pull along Z
          const d = peelS - s;
          const a = d / curlR;
          const lift = Math.min(d * 0.48, 1.55);
          const cx = hinge.x + d * 0.1 - curlR * Math.sin(a) * Math.exp(-d * 0.22);
          const cy = hinge.y + lift + curlR * (1 - Math.cos(a)) * 0.68;
          const cz = z + pullZ * Math.min(1, d * 0.65) + Math.sin(a * 0.6) * 0.035;
          pos.setXYZ(idx, cx, cy, cz);
        }
      }
    }
    pos.needsUpdate = true;
    tapeGeo.computeVertexNormals();
  }
  updateTapeVertices(0, 0, 0);

  // ============================================================================
  // 2. HIGH-DETAIL 3D VINTAGE HI-FI RADIO (MODEL DW-26) WITH PHYSICAL DIALS & CONTROLS
  // ============================================================================

  const radioGroup = new THREE.Group();
  const radioBodyPivot = new THREE.Group();
  radioGroup.add(radioBodyPivot);

  const woodMat = new THREE.MeshStandardMaterial({ map: makeWoodTexture(), roughness: 0.48, metalness: 0.08 });
  const faceplateTex = makeFaceplateTexture();
  const faceplateFrontMat = new THREE.MeshStandardMaterial({
    map: faceplateTex,
    roughness: 0.34,
    metalness: 0.22,
  });
  const creamEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe4dac6, roughness: 0.42, metalness: 0.14 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e7ef, roughness: 0.18, metalness: 0.92 });
  const brushedAlumMat = new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.28, metalness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd8b15e, roughness: 0.32, metalness: 0.82 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.52, metalness: 0.48 });
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x2e323a, roughness: 0.42, metalness: 0.62 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.92, metalness: 0.04 });
  const pointerOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.18,
    roughness: 0.3,
  });

  // Four rubber feet so bottom rests flush cleanly above contact shadow plane
  [
    [-0.76, 0.034, -0.28],
    [0.76, 0.034, -0.28],
    [-0.76, 0.034, 0.28],
    [0.76, 0.034, 0.28],
  ].forEach(([fx, fy, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.056, 16), rubberMat);
    foot.position.set(fx, fy, fz);
    foot.castShadow = true;
    radioBodyPivot.add(foot);
  });

  // Walnut wooden cabinet body (1.94 x 1.14 x 0.80, y = 0.062..1.202, z = -0.40..+0.40)
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.14, 0.8), woodMat);
  cabinet.position.set(0, 0.632, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  radioBodyPivot.add(cabinet);

  // Video-game-style selectable hover outline (BackSide inverted hull hugging the cabinet)
  const cabinetOutlineMat = new THREE.MeshBasicMaterial({
    color: 0xfff3cc,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const cabinetOutline = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.24, 0.9), cabinetOutlineMat);
  cabinetOutline.position.set(0, 0.632, 0);
  radioBodyPivot.add(cabinetOutline);

  // Non-overlapping recessed walnut front bezel bars (strictly z = 0.402..0.462, L/R strictly between Top/Bot!)
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.072, 0.06), woodMat);
  frameTop.position.set(0, 1.166, 0.432);
  radioBodyPivot.add(frameTop);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.072, 0.06), woodMat);
  frameBot.position.set(0, 0.098, 0.432);
  radioBodyPivot.add(frameBot);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.992, 0.06), woodMat);
  frameL.position.set(-0.93, 0.632, 0.432);
  radioBodyPivot.add(frameL);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.992, 0.06), woodMat);
  frameR.position.set(0.93, 0.632, 0.432);
  radioBodyPivot.add(frameR);

  // Side ventilation cooling slots & brass corner screws (strictly outside x = ±0.970)
  [-1, 1].forEach((sideSign) => {
    for (let i = -2; i <= 2; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.032, 0.44), rubberMat);
      vent.position.set(sideSign * 0.978, 0.632 + i * 0.11, -0.04);
      radioBodyPivot.add(vent);
    }
    [-0.38, 0.38].forEach((sy) => {
      const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 10), brassMat);
      screw.rotation.z = Math.PI / 2;
      screw.position.set(sideSign * 0.979, 0.632 + sy, 0.3);
      radioBodyPivot.add(screw);
    });
  });

  // Silk-screened brushed champagne-aluminum front faceplate (strictly z = 0.402..0.412, front face at z = 0.412)
  const faceplate = new THREE.Mesh(new THREE.BoxGeometry(1.776, 0.99, 0.01), [
    creamEdgeMat,
    creamEdgeMat,
    creamEdgeMat,
    creamEdgeMat,
    faceplateFrontMat,
    creamEdgeMat,
  ]);
  faceplate.position.set(0, 0.632, 0.407);
  faceplate.receiveShadow = true;
  radioBodyPivot.add(faceplate);

  // ---- Left Side: Recessed Acoustic Woven Speaker Grille + Woofer + Brass Badge ----
  const spkX = -0.46;
  const spkY = 0.702;
  const spkW = 0.74;
  const spkH = 0.7;

  // Machined chrome speaker surround frame (z = 0.414..0.428)
  const spkBezel = new THREE.Mesh(new THREE.BoxGeometry(spkW + 0.04, spkH + 0.04, 0.014), brushedAlumMat);
  spkBezel.position.set(spkX, spkY, 0.421);
  radioBodyPivot.add(spkBezel);

  // Woven acoustic mesh cloth panel (strictly in front of spkBezel: z = 0.429..0.435)
  const speakerClothMat = new THREE.MeshStandardMaterial({
    map: makeSpeakerClothTexture(),
    roughness: 0.88,
    metalness: 0.08,
  });
  const grilleCloth = new THREE.Mesh(new THREE.BoxGeometry(spkW, spkH, 0.006), speakerClothMat);
  grilleCloth.position.set(spkX, spkY, 0.432);
  radioBodyPivot.add(grilleCloth);

  // Subtle woofer cone & dust cap cleanly behind chrome louvers (z = 0.436..0.448)
  const speakerCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.09, 0.012, 24),
    new THREE.MeshStandardMaterial({ color: 0x292522, roughness: 0.78, metalness: 0.14 })
  );
  speakerCone.rotation.x = Math.PI / 2;
  speakerCone.position.set(spkX, spkY, 0.44);
  radioBodyPivot.add(speakerCone);

  const dustCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), gunmetalMat);
  dustCap.scale.set(1, 1, 0.35);
  dustCap.position.set(spkX, spkY, 0.445);
  radioBodyPivot.add(dustCap);

  // Precision horizontal brushed-chrome acoustic louvers (z = 0.449..0.461)
  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(spkW - 0.03, 0.018, 0.012), chromeMat);
    slat.position.set(spkX, spkY + i * 0.088, 0.455);
    radioBodyPivot.add(slat);
  }

  // 4 tiny corner mounting hex screws on speaker bezel (cleanly proud of cloth/bezel)
  [
    [-spkW / 2 + 0.03, spkH / 2 - 0.03],
    [spkW / 2 - 0.03, spkH / 2 - 0.03],
    [-spkW / 2 + 0.03, -spkH / 2 + 0.03],
    [spkW / 2 - 0.03, -spkH / 2 + 0.03],
  ].forEach(([ox, oy]) => {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.014, 6), chromeMat);
    sc.rotation.x = Math.PI / 2;
    sc.position.set(spkX + ox, spkY + oy, 0.442);
    radioBodyPivot.add(sc);
  });

  // Riveted brushed-brass LE DORPS badge cleanly proud of louvers (z = 0.462..0.474)
  const brassBadge = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.068, 0.012),
    new THREE.MeshStandardMaterial({ map: makeBrassBadgeTexture(), roughness: 0.34, metalness: 0.7 })
  );
  brassBadge.position.set(spkX + 0.21, spkY - 0.27, 0.468);
  radioBodyPivot.add(brassBadge);

  // ---- Lower-Left Hardware Bay: 3.5mm PHONES Jack + POWER & BASS Metallic Toggle Switches ----
  const jackHex = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.024, 6), chromeMat);
  jackHex.rotation.x = Math.PI / 2;
  jackHex.position.set(-0.74, 0.227, 0.426);
  radioBodyPivot.add(jackHex);
  const jackBore = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14), rubberMat);
  jackBore.rotation.x = Math.PI / 2;
  jackBore.position.set(-0.74, 0.227, 0.436);
  radioBodyPivot.add(jackBore);

  // Reusable physical chrome bat-handle toggle switch builder
  function buildToggleSwitch(x, y, action, label) {
    const baseGroup = new THREE.Group();
    baseGroup.position.set(x, y, 0.414);

    const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.01, 18), brushedAlumMat);
    washer.rotation.x = Math.PI / 2;
    washer.position.z = 0.005;
    washer.userData.radioAction = action;
    washer.userData.radioLabel = label;
    baseGroup.add(washer);

    const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.018, 6), chromeMat);
    hexNut.rotation.x = Math.PI / 2;
    hexNut.position.z = 0.019;
    hexNut.userData.radioAction = action;
    hexNut.userData.radioLabel = label;
    baseGroup.add(hexNut);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.018, 14), gunmetalMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 0.036;
    collar.userData.radioAction = action;
    collar.userData.radioLabel = label;
    baseGroup.add(collar);

    const leverPivot = new THREE.Group();
    leverPivot.position.set(0, 0, 0.042);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.115, 14), chromeMat);
    stem.rotation.x = Math.PI / 2;
    stem.position.z = 0.056;
    stem.castShadow = true;
    stem.userData.radioAction = action;
    stem.userData.radioLabel = label;
    leverPivot.add(stem);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 14), chromeMat);
    tip.position.z = 0.114;
    tip.castShadow = true;
    tip.userData.radioAction = action;
    tip.userData.radioLabel = label;
    leverPivot.add(tip);

    // Invisible generous hit-sphere so flipping toggle switches feels effortless
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 10, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.position.z = 0.06;
    hitSphere.userData.radioAction = action;
    hitSphere.userData.radioLabel = label;
    baseGroup.add(hitSphere);

    baseGroup.add(leverPivot);
    radioBodyPivot.add(baseGroup);
    return leverPivot;
  }

  const powerSwitchPivot = buildToggleSwitch(-0.48, 0.227, "power", "Power Switch");
  const bassSwitchPivot = buildToggleSwitch(-0.22, 0.227, "bass", "Bass Boost Switch");
  let powerSwitchAngle = 0.48; // DOWN = OFF/STANDBY, -0.48 = UP/ON
  let bassSwitchAngle = 0.48;  // DOWN = FLAT, -0.48 = UP/BOOST

  // ---- Upper-Right: Recessed Dual-Gauge Illuminated Glass Display (strictly layered in Z) ----
  const dialX = 0.44;
  const dialY = 0.872;
  const dialW = 0.78;
  const dialH = 0.34;

  // Bezel (z = 0.414..0.428)
  const dialBezel = new THREE.Mesh(new THREE.BoxGeometry(dialW + 0.036, dialH + 0.036, 0.014), gunmetalMat);
  dialBezel.position.set(dialX, dialY, 0.421);
  radioBodyPivot.add(dialBezel);

  // Backlit Dial Plate (z = 0.429..0.437, cleanly proud of bezel)
  const dialTex = makeDialTexture();
  const dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: 0xffad4a,
    emissiveMap: dialTex,
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.05,
  });
  const dialPlate = new THREE.Mesh(new THREE.BoxGeometry(dialW, dialH, 0.008), dialMat);
  dialPlate.position.set(dialX, dialY, 0.433);
  radioBodyPivot.add(dialPlate);

  // Moving red FM needle (z = 0.441..0.451)
  const needleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.135, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.42 })
  );
  needleMesh.position.set(0.24, 0.848, 0.446);
  radioBodyPivot.add(needleMesh);

  // Live bouncing physical 3D Analog VU Meter Needle (z = 0.446)
  const vuNeedlePivot = new THREE.Group();
  vuNeedlePivot.position.set(0.71, 0.74, 0.446);
  const vuNeedleBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.01, 0.175, 0.008),
    new THREE.MeshBasicMaterial({ color: 0x1a1512 })
  );
  vuNeedleBar.position.y = 0.092;
  vuNeedlePivot.add(vuNeedleBar);
  const vuCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14), darkMetalMat);
  vuCap.rotation.x = Math.PI / 2;
  vuCap.position.z = 0.004;
  vuNeedlePivot.add(vuCap);
  vuNeedlePivot.rotation.z = 0.66; // Resting at -20 dB left
  radioBodyPivot.add(vuNeedlePivot);
  let vuNeedleAngle = 0.66;

  // Glossy protective glass window cleanly in front of both needles (z = 0.460)
  const dialGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(dialW, dialH),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.07,
      metalness: 0.1,
    })
  );
  dialGlass.position.set(dialX, dialY, 0.46);
  radioBodyPivot.add(dialGlass);

  // Chrome-ringed Jewel Power / Stereo LED (cleanly layered on faceplate z = 0.414)
  const ledCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.018, 16), chromeMat);
  ledCollar.rotation.x = Math.PI / 2;
  ledCollar.position.set(0.785, 1.08, 0.423);
  radioBodyPivot.add(ledCollar);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x243629,
    emissive: 0x4ade80,
    emissiveIntensity: 0.06,
    roughness: 0.2,
  });
  const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 14), ledMat);
  ledMesh.position.set(0.785, 1.08, 0.432);
  radioBodyPivot.add(ledMesh);

  // ---- Lower-Right: 3 Machined Knurled Physical 3D Rotary Dials (strictly non-overlapping in Z) ----
  function buildKnurledDial({ x, y, radius, depth, ridgeCount, isFlywheel, action, label }) {
    const g = new THREE.Group();
    g.position.set(x, y, 0.414);

    // Base collar flange flush on faceplate (z = 0..0.022)
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.07, radius * 1.12, 0.022, 28),
      gunmetalMat
    );
    flange.rotation.x = Math.PI / 2;
    flange.position.z = 0.011;
    g.add(flange);

    // Main knurled barrel body (z = 0.023..0.023 + depth)
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.96, radius, depth, 28),
      isFlywheel ? brushedAlumMat : darkMetalMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.023 + depth * 0.5;
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    g.add(barrel);

    // Real 3D machined knurling ribs protruding cleanly outside barrel radius
    const ribMat = isFlywheel ? chromeMat : gunmetalMat;
    for (let i = 0; i < ridgeCount; i++) {
      const ang = (i / ridgeCount) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.012, 0.014, depth * 0.84),
        ribMat
      );
      rib.position.set(
        Math.cos(ang) * radius * 1.015,
        Math.sin(ang) * radius * 1.015,
        0.023 + depth * 0.5
      );
      rib.rotation.z = ang;
      g.add(rib);
    }

    // Spun-aluminum chamfered front cap (z = 0.024 + depth .. 0.054 + depth)
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.78, radius * 0.92, 0.03, 28),
      chromeMat
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.039 + depth;
    cap.castShadow = true;
    g.add(cap);

    if (isFlywheel) {
      // Recessed finger dimple crater cleanly proud of cap front (z = 0.055 + depth)
      const dimple = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.24, radius * 0.18, 0.01, 18),
        gunmetalMat
      );
      dimple.rotation.x = Math.PI / 2;
      dimple.position.set(0, radius * 0.44, 0.059 + depth);
      g.add(dimple);

      const fineMark = new THREE.Mesh(new THREE.BoxGeometry(0.016, radius * 0.36, 0.012), pointerOrangeMat);
      fineMark.position.set(0, -radius * 0.44, 0.06 + depth);
      g.add(fineMark);
    } else {
      // High-contrast orange indicator pointer line cleanly proud of cap front
      const pointer = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, radius * 0.74, 0.012),
        pointerOrangeMat
      );
      pointer.position.set(0, radius * 0.35, 0.06 + depth);
      g.add(pointer);
    }

    // Generous invisible collider cylinder so dragging/clicking the dial is effortless
    const hitCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.24, radius * 1.24, depth + 0.09, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitCyl.rotation.x = Math.PI / 2;
    hitCyl.position.z = depth * 0.5 + 0.03;
    g.add(hitCyl);

    g.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.radioAction = action;
        obj.userData.radioLabel = label;
        obj.userData.isDial = true;
      }
    });

    radioBodyPivot.add(g);
    return g;
  }

  const volKnob = buildKnurledDial({
    x: 0.16,
    y: 0.442,
    radius: 0.102,
    depth: 0.115,
    ridgeCount: 18,
    isFlywheel: false,
    action: "dial-volume",
    label: "Volume Dial",
  });

  const toneKnob = buildKnurledDial({
    x: 0.44,
    y: 0.442,
    radius: 0.102,
    depth: 0.115,
    ridgeCount: 18,
    isFlywheel: false,
    action: "dial-tone",
    label: "Tone Dial",
  });

  const tuneKnob = buildKnurledDial({
    x: 0.73,
    y: 0.442,
    radius: 0.128,
    depth: 0.132,
    ridgeCount: 24,
    isFlywheel: true,
    action: "dial-tune",
    label: "FM Tuning Wheel",
  });

  const normToDialAngle = (norm) => 2.35 - norm * 4.7; // 0 -> +135deg (MIN), 1 -> -135deg (MAX)
  let volKnobAngle = normToDialAngle(radioAudio.volume);
  let toneKnobAngle = normToDialAngle(radioAudio.tone);
  let tuneKnobAngle = normToDialAngle(radioAudio.currentStation.needleNorm);
  let tuneNeedleNorm = radioAudio.currentStation.needleNorm;

  // ---- Top Recessed Transport Deck (strictly sitting ON cabinet top y = 1.202) ----
  const deckTrough = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.032, 0.44), darkMetalMat);
  deckTrough.position.set(0.02, 1.219, 0.05);
  radioBodyPivot.add(deckTrough);

  // 4 tiny top deck screws cleanly proud of deckTrough top (1.235)
  [
    [-0.7, -0.14],
    [0.74, -0.14],
    [-0.7, 0.24],
    [0.74, 0.24],
  ].forEach(([sx, sz]) => {
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 8), chromeMat);
    sc.position.set(sx, 1.242, sz);
    radioBodyPivot.add(sc);
  });

  const playTexIdle = makeKeycapTexture("▶", "#e87a2e", "#fff8ef", "PLAY");
  const playTexActive = makeKeycapTexture("⏸", "#f59e0b", "#181a1f", "PAUSE");
  const nextTex = makeKeycapTexture("⏭", "#f0e7d6", "#1c1e24", "TUNE");
  const stopTex = makeKeycapTexture("■", "#2e3139", "#f5f1e7", "STOP");

  function createPhysicalButton({ x, width, sideColor, topTex, action, label }) {
    const sideMat = new THREE.MeshStandardMaterial({
      color: sideColor,
      roughness: 0.35,
      metalness: 0.12,
      emissive: sideColor,
      emissiveIntensity: 0,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: topTex,
      roughness: 0.3,
      metalness: 0.08,
      emissive: 0xffffff,
      emissiveIntensity: 0,
    });
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.14, 0.32),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    const restY = 1.298;
    mesh.position.set(x, restY, 0.05);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.radioAction = action;
    mesh.userData.radioLabel = label;
    radioBodyPivot.add(mesh);

    return {
      mesh,
      sideMat,
      topMat,
      restY,
      currentPress: 0,
      targetPress: 0,
      springBackAt: 0,
    };
  }

  const radioButtons = {
    play: createPhysicalButton({
      x: -0.35,
      width: 0.48,
      sideColor: 0xc95d1a,
      topTex: playTexIdle,
      action: "play",
      label: "Play / Pause",
    }),
    next: createPhysicalButton({
      x: 0.16,
      width: 0.38,
      sideColor: 0xd6cab6,
      topTex: nextTex,
      action: "next",
      label: "Next Station",
    }),
    stop: createPhysicalButton({
      x: 0.56,
      width: 0.3,
      sideColor: 0x202228,
      topTex: stopTex,
      action: "stop",
      label: "Stop",
    }),
  };

  // ---- Rear Brushed-Chrome Folding Carry Handle (strictly sitting ON cabinet top y = 1.202) ----
  const handleGroup = new THREE.Group();
  handleGroup.position.set(0, 1.203, -0.31);
  [-0.74, 0.74].forEach((hx) => {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.072, 0.075), brushedAlumMat);
    lug.position.set(hx, 0.036, 0);
    handleGroup.add(lug);
  });
  const handleRail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.54, 14), chromeMat);
  handleRail.rotation.z = Math.PI / 2;
  handleRail.position.set(0, 0.068, -0.055);
  handleRail.castShadow = true;
  handleGroup.add(handleRail);
  [-0.74, 0.74].forEach((hx) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, 0.095), chromeMat);
    arm.position.set(hx, 0.065, -0.025);
    handleGroup.add(arm);
  });
  radioBodyPivot.add(handleGroup);

  // ---- 3-Section Stepped Telescopic Chrome Antenna (base strictly ON cabinet top y = 1.202) ----
  const antennaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.038, 14), brushedAlumMat);
  antennaBase.position.set(0.85, 1.222, -0.26);
  radioBodyPivot.add(antennaBase);

  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(0.85, 1.24, -0.26);
  antennaPivot.rotation.z = -0.22;
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.46, 12), chromeMat);
  seg1.position.y = 0.23;
  antennaPivot.add(seg1);
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.023, 0.44, 12), chromeMat);
  seg2.position.y = 0.66;
  antennaPivot.add(seg2);
  const seg3 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.42, 12), chromeMat);
  seg3.position.y = 1.07;
  antennaPivot.add(seg3);
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), chromeMat);
  antennaTip.position.y = 1.3;
  antennaPivot.add(antennaTip);
  antennaPivot.scale.set(1, 0.16, 1); // Retracted inside box
  radioBodyPivot.add(antennaPivot);

  // Tag all child meshes of radioGroup so we know when user hovers/clicks the radio body
  radioGroup.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.owner = "radio";
    }
  });

  // Contact AO shadow directly underneath radio's rubber feet
  const radioContactShadow = makeContactShadow(2.45, 1.35, 0.52);
  radioContactShadow.visible = false; // Enabled once placed on the cutting mat
  radioGroup.add(radioContactShadow);

  // Start the 3D radio nestled cleanly above the crinkled tissue bed inside the box
  radioGroup.scale.setScalar(0.8);
  radioGroup.position.set(-0.98, BOX_BASE_Y + WT + 0.115, 0.04);
  radioGroup.rotation.set(0, 0.08, 0);
  boxGroup.add(radioGroup);

  // ============================================================================
  // 3. REAL 3D DORPS WRAPPED 26 MAGAZINE NESTLED INSIDE THE RIGHT SIDE OF THE BOX
  // ============================================================================

  const magGroup = new THREE.Group();
  const magCoverTex = makeMagazineCoverTexture(member);
  const pageEdgeTex = makePageEdgesTexture();

  const magCoverMat = new THREE.MeshStandardMaterial({ map: magCoverTex, roughness: 0.42, metalness: 0.08 });
  const magSpineMat = new THREE.MeshStandardMaterial({ color: 0x16223c, roughness: 0.55, metalness: 0.06 });
  const magBackMat = new THREE.MeshStandardMaterial({ color: 0x192744, roughness: 0.5, metalness: 0.06 });
  const magPagesMat = new THREE.MeshStandardMaterial({ map: pageEdgeTex, roughness: 0.85, metalness: 0.0 });

  // Flat-lying 3D magazine mesh with real thickness (cleanly above y = 0.008)
  const magMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.18, 2.18),
    [magPagesMat, magSpineMat, magCoverMat, magBackMat, magPagesMat, magPagesMat]
  );
  magMesh.position.y = 0.098;
  magMesh.castShadow = true;
  magMesh.receiveShadow = true;
  magMesh.userData.owner = "magazine";
  magGroup.add(magMesh);

  const magContactShadow = makeContactShadow(2.1, 2.65, 0.44);
  magContactShadow.visible = false;
  magGroup.add(magContactShadow);

  // Start magazine flat cleanly above the tissue bed inside the right half of the box
  magGroup.position.set(1.04, BOX_BASE_Y + WT + 0.12, 0.04);
  magGroup.rotation.set(0, -0.04, 0);
  boxGroup.add(magGroup);

  // ============================================================================
  // 4. MINIMAL UNBRANDED 3D PEN DRIVE — DRAG ANYWHERE, PLUG INTO CENTER PORT
  // ============================================================================

  // Shared vertical-sweeping clipping plane that wipes both the pen drive & magic port into nothing
  const usbWipePlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);

  const usbGroup = new THREE.Group();
  const usbBodyMat = new THREE.MeshStandardMaterial({
    color: 0x262932,
    roughness: 0.36,
    metalness: 0.56,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });
  const usbPlugMetalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e7ef,
    roughness: 0.18,
    metalness: 0.92,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });
  const usbCollarMat = new THREE.MeshStandardMaterial({
    color: 0xc9ced6,
    roughness: 0.28,
    metalness: 0.78,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });
  const usbDarkMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.9,
    metalness: 0.05,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });
  const usbTongueMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.55,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });
  const usbOutlineMat = new THREE.MeshBasicMaterial({
    color: 0xfff3cc,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // Clean unbranded matte dark-slate chassis (no logo, no text, no LED dot)
  const usbBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.18, 0.44),
    usbBodyMat
  );
  usbBody.position.set(-0.08, 0.105, 0);
  usbBody.castShadow = true;
  usbBody.receiveShadow = true;
  usbGroup.add(usbBody);

  // Subtle inverted-hull selectable hover outline matching the radio
  const usbOutline = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 0.52), usbOutlineMat);
  usbOutline.position.set(-0.08, 0.105, 0);
  usbGroup.add(usbOutline);

  // Subtle brushed aluminum collar right behind the USB-A plug
  const usbCollar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.38), usbCollarMat);
  usbCollar.position.set(0.4, 0.102, 0);
  usbCollar.castShadow = true;
  usbGroup.add(usbCollar);

  // Shiny chrome USB-A connector plug extending along +X
  const usbPlug = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.3), usbPlugMetalMat);
  usbPlug.position.set(0.6, 0.098, 0);
  usbPlug.castShadow = true;
  usbPlug.receiveShadow = true;
  usbGroup.add(usbPlug);

  // Classic dual rectangular punch holes on top of the USB-A metal shield
  [-0.072, 0.072].forEach((hz) => {
    const hole = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.008, 0.068), usbDarkMat);
    hole.position.set(0.62, 0.155, hz);
    usbGroup.add(hole);
  });

  // Recessed interior dark cavity + classic white USB tongue visible from plug end
  const usbPlugEnd = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.086, 0.26), usbDarkMat);
  usbPlugEnd.position.set(0.78, 0.098, 0);
  usbGroup.add(usbPlugEnd);
  const usbTongue = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.03, 0.24), usbTongueMat);
  usbTongue.position.set(0.785, 0.112, 0);
  usbGroup.add(usbTongue);

  // Brushed metal lanyard loop ring on the back end (-X)
  const usbRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 10, 22), usbPlugMetalMat);
  usbRing.rotation.x = Math.PI / 2;
  usbRing.position.set(-0.62, 0.095, 0);
  usbRing.castShadow = true;
  usbGroup.add(usbRing);

  // Generous invisible collider box so grabbing & clicking the pen drive is effortless
  const usbHitCollider = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.54, 0.82),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  usbHitCollider.position.set(0.06, 0.16, 0);
  usbGroup.add(usbHitCollider);

  // Tag all child meshes of usbGroup with owner = "usb"
  usbGroup.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.owner = "usb";
    }
  });

  // Contact AO shadow directly underneath the pen drive (enabled once on the desk)
  const usbContactShadow = makeContactShadow(1.68, 0.84, 0.44);
  usbContactShadow.visible = false;
  usbGroup.add(usbContactShadow);

  // Start nestled cleanly in front of the radio on the left half of the box
  const USB_BOX_POS = new THREE.Vector3(-0.96, BOX_BASE_Y + WT + 0.085, 0.88);
  usbGroup.position.copy(USB_BOX_POS);
  usbGroup.rotation.set(0, 0.2, 0);
  usbGroup.scale.setScalar(0.95);
  boxGroup.add(usbGroup);

  // ---- Magic Center 3D USB Port Receptacle (hidden until PDF export!) ----
  const usbPortGroup = new THREE.Group();
  const usbPortBodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e2128,
    roughness: 0.34,
    metalness: 0.62,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });
  const usbPortMetalMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae3,
    roughness: 0.22,
    metalness: 0.88,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });
  const usbPortSlotMat = new THREE.MeshStandardMaterial({
    color: 0x0b0c0f,
    roughness: 0.92,
    metalness: 0.1,
    clippingPlanes: [usbWipePlane],
    transparent: true,
    opacity: 1,
  });

  // Compact solid dock housing sitting flat at the center of the cutting mat
  const portHousing = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 0.72), usbPortBodyMat);
  portHousing.position.set(0, 0.175, 0);
  portHousing.castShadow = true;
  portHousing.receiveShadow = true;
  usbPortGroup.add(portHousing);

  // Brushed-metal top accent chamfer plate
  const portTopPlate = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.025, 0.64), usbPortMetalMat);
  portTopPlate.position.set(0, 0.352, 0);
  usbPortGroup.add(portTopPlate);

  // Metallic USB-A female bezel frame on the -X face (left side, welcoming the USB plug!)
  const portBezel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.42), usbPortMetalMat);
  portBezel.position.set(-0.485, 0.12, 0);
  usbPortGroup.add(portBezel);

  // Dark recessed USB-A slot opening facing -X
  const portSlot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.145, 0.35), usbPortSlotMat);
  portSlot.position.set(-0.498, 0.12, 0);
  usbPortGroup.add(portSlot);

  const usbPortContactShadow = makeContactShadow(1.42, 1.12, 0.5);
  usbPortGroup.add(usbPortContactShadow);

  const USB_PORT_CENTER = new THREE.Vector3(0.56, 0, 0.12);
  usbPortGroup.position.copy(USB_PORT_CENTER);
  usbPortGroup.visible = false;
  scene.add(usbPortGroup);

  // ============================================================================
  // Responsive Desk Coordinates & Camera Targets
  // ============================================================================

  function getRadioDeskPlacement() {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    // Sit flat and squarely on the left cutting-mat margin clear of the open LeafThrough book
    const z = -0.95;
    const estHalfW = 3.55 * aspect;
    const x = -Math.min(5.25, Math.max(3.35, estHalfW * 0.78));
    return {
      pos: new THREE.Vector3(x, 0, z),
      rotY: 0.12,
      scale: aspect < 1.25 ? 0.74 : 0.86,
    };
  }

  function getUsbDeskPlacement() {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    // Default neat spot on the right side of the cutting mat (user can drag it anywhere!)
    const z = 1.05;
    const estHalfW = 3.55 * aspect;
    const x = Math.min(5.05, Math.max(3.3, estHalfW * 0.76));
    return {
      pos: new THREE.Vector3(x, 0, z),
      rotY: -0.35,
      scale: aspect < 1.25 ? 0.92 : 1.08,
    };
  }

  function clampUsbToDesk(x, z) {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const maxX = Math.max(3.5, Math.min(5.6, 3.55 * aspect - 0.52));
    return {
      x: THREE.MathUtils.clamp(x, -maxX, maxX),
      z: THREE.MathUtils.clamp(z, -2.8, 2.65),
    };
  }

  function clampRadioToDesk(x, z) {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const maxX = Math.max(3.8, Math.min(5.75, 3.55 * aspect - 0.85));
    return {
      x: THREE.MathUtils.clamp(x, -maxX, maxX),
      z: THREE.MathUtils.clamp(z, -2.75, 2.55),
    };
  }

  let radioZoomFactor = 1.0;
  const radioPanOffset = new THREE.Vector2(0, 0);

  function getCameraForRadioZoom(zoom = 1.0, pan = radioPanOffset) {
    const rPos = radioGroup.position;
    const rRot = radioGroup.rotation.y;
    const rScale = radioGroup.scale.x || 0.86;
    const yAxis = new THREE.Vector3(0, 1, 0);
    // Macro eye-level front close-up framing top keycaps AND every front dial, switch, FM & VU gauge
    const localBaseLook = new THREE.Vector3(0.0, 0.64 * rScale, 0.06 * rScale);
    const localBaseCam = new THREE.Vector3(0.0, 1.48 * rScale, 2.7 * rScale);
    const localOffset = localBaseCam.clone().sub(localBaseLook).multiplyScalar(zoom);
    const localPan = new THREE.Vector3(pan.x * rScale, pan.y * rScale, 0);
    const localLook = localBaseLook.clone().add(localPan).applyAxisAngle(yAxis, rRot);
    const localCam = localBaseLook.clone().add(localPan).add(localOffset).applyAxisAngle(yAxis, rRot);
    return {
      pos: rPos.clone().add(localCam),
      look: rPos.clone().add(localLook),
    };
  }

  function applyRadioZoomCameraTarget() {
    const zoomCam = getCameraForRadioZoom(radioZoomFactor, radioPanOffset);
    camPosTarget.copy(zoomCam.pos);
    camLookTarget.copy(zoomCam.look);
  }

  // ============================================================================
  // 5. 3D UTILITY BOX CUTTER, FOAM PACKING PEANUTS & IMPACT DUST PARTICLES
  // ============================================================================

  // ---- 3D Yellow Utility Box Cutter (rests beside the sealed box) ----
  const cutterGroup = new THREE.Group();
  const CUTTER_REST_POS = new THREE.Vector3(3.15, 0.08, 0.55);
  const CUTTER_REST_ROT_Y = -0.48;
  cutterGroup.position.copy(CUTTER_REST_POS);
  cutterGroup.rotation.set(0, CUTTER_REST_ROT_Y, 0);
  cutterGroup.visible = false;

  const cutterBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf4b41a,
    roughness: 0.42,
    metalness: 0.08,
  });
  const cutterGripMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.85,
    metalness: 0.05,
  });
  const cutterBladeMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    roughness: 0.22,
    metalness: 0.88,
  });

  // Ergonomic handle body
  const cutterHandle = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.14, 0.24), cutterBodyMat);
  cutterHandle.castShadow = true;
  cutterHandle.userData.owner = "cutter";
  cutterGroup.add(cutterHandle);

  // Dark rubber thumb slider + side grip
  const cutterGrip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.155, 0.2), cutterGripMat);
  cutterGrip.position.set(0.14, 0.005, 0);
  cutterGrip.userData.owner = "cutter";
  cutterGroup.add(cutterGrip);

  const cutterSlider = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.12), cutterGripMat);
  cutterSlider.position.set(-0.22, 0.09, 0);
  cutterSlider.userData.owner = "cutter";
  cutterGroup.add(cutterSlider);

  // Steel blade tip protruding from the front (-X end)
  const cutterBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.12), cutterBladeMat);
  cutterBlade.position.set(-0.68, 0.0, 0);
  cutterBlade.castShadow = true;
  cutterBlade.userData.owner = "cutter";
  cutterGroup.add(cutterBlade);

  // Generous invisible hit-box so grabbing the cutter feels effortless
  const cutterHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.5, 0.72),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  cutterHit.position.set(-0.08, 0.1, 0);
  cutterHit.userData.owner = "cutter";
  cutterGroup.add(cutterHit);

  const cutterContactShadow = makeContactShadow(1.65, 0.56, 0.36);
  cutterContactShadow.position.set(-0.05, -0.075, 0);
  cutterGroup.add(cutterContactShadow);
  scene.add(cutterGroup);

  // ---- Impact Kraft-Dust Particle Pool (triggered when heavy parcel hits the mat) ----
  const dustParticles = [];
  const dustGeo = new THREE.SphereGeometry(0.055, 6, 6);
  function spawnDustBurst(cx, cy, cz, count = 22) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xe6d3b3 : 0xc8a97e,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(dustGeo, mat);
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const dist = 1.45 + Math.random() * 0.95;
      mesh.position.set(
        cx + Math.cos(angle) * dist,
        cy + 0.04 + Math.random() * 0.18,
        cz + Math.sin(angle) * dist * 0.75
      );
      const speed = 1.1 + Math.random() * 1.9;
      scene.add(mesh);
      dustParticles.push({
        mesh,
        mat,
        vx: Math.cos(angle) * speed,
        vy: 0.45 + Math.random() * 0.9,
        vz: Math.sin(angle) * speed * 0.8,
        age: 0,
        life: 0.55 + Math.random() * 0.45,
        scale: 0.7 + Math.random() * 1.35,
      });
    }
  }

  // ---- 3D Foam Packing Peanuts (burst out of box when flaps pop open) ----
  const peanuts = [];
  const peanutGeo = new THREE.CapsuleGeometry(0.072, 0.16, 4, 8);
  const peanutMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e3,
    roughness: 0.92,
    metalness: 0.0,
  });

  function burstPeanuts(count = 20) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(peanutGeo, peanutMat);
      mesh.castShadow = true;
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const r = 0.25 + Math.random() * 1.1;
      mesh.position.set(
        Math.cos(angle) * r,
        1.15 + Math.random() * 0.55,
        Math.sin(angle) * r * 0.7
      );
      mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      const spd = 1.8 + Math.random() * 2.8;
      scene.add(mesh);
      peanuts.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 2.1 + Math.random() * 2.4,
        vz: Math.sin(angle) * spd * 0.85,
        rx: (Math.random() - 0.5) * 9,
        ry: (Math.random() - 0.5) * 9,
        rz: (Math.random() - 0.5) * 9,
        settled: false,
      });
    }
  }

  function clearPeanuts() {
    while (peanuts.length > 0) {
      const p = peanuts.pop();
      scene.remove(p.mesh);
    }
  }

  // ============================================================================
  // Interactive State Machine
  // ============================================================================

  let phase = "sealed"; // "sealed" -> "opening" -> "open" -> "book"
  let mode = "unbox";   // "unbox" | "radio-zoom" | "book"
  let radioState = "in-box"; // "in-box" | "dragging" | "placing" | "on-desk"
  let usbState = "in-box";   // "in-box" | "dragging" | "placing" | "on-desk"
  let magState = "in-box";   // "in-box" | "dragging" | "placing" | "handed-off"
  let boxState = "dropping"; // "dropping" | "settled" | "discarding" | "gone"
  let nightMode = false;
  let camShake = 0;
  let cutterParked = true;

  let tapePeel = 0;
  let tapePeelTarget = 0;
  let tapePullZ = 0;
  let tapeDetached = false;
  let tapeFlyVel = new THREE.Vector3();
  let flapsOpenProgress = 0;
  let antennaExtension = 0.16;

  // Smooth parabolic placement animations
  let radioArc = null;
  let usbArc = null;
  let magArc = null;
  let magLandedAt = 0;
  let boxDropY = 4.6;
  let boxDropVel = 0;
  let boxThrowT = 0;
  let boxThrowThudPlayed = false;
  let boxDiscardT = 0;

  let usbSaving = false;
  let usbReady = false;
  let usbExportPhase = "idle"; // "idle" | "appear" | "plug" | "hold" | "wipe" | "done"
  let usbExportT = 0;
  let usbExportResult = null; // null (pending) | true (ok) | false (failed)
  let usbExportStartPos = new THREE.Vector3();
  let usbExportStartRotY = 0;
  let usbExportStartScale = 1;
  let usbWobbleT = 0;
  const usbClipMats = [
    usbBodyMat,
    usbPlugMetalMat,
    usbCollarMat,
    usbDarkMat,
    usbTongueMat,
    usbPortBodyMat,
    usbPortMetalMat,
    usbPortSlotMat,
  ];
  let usbStatusText = "";
  let usbStatusClearTimer = null;

  // Pointer & drag tracking
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.35);
  const tapePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(BH + 0.064));
  let activeDrag = null; // { type: "tape"|"radio"|"usb"|"magazine"|"dial-volume"|"dial-tone"|"dial-tune", ... }
  let hoveredKey = null;
  let hoveredItem = null;
  let lastDialTickMs = 0;

  function setHint(text) {
    if (!hintEl) return;
    hintEl.textContent = text;
    hintEl.hidden = !text;
  }

  function updateMuteButton() {
    if (!muteBtnEl) return;
    muteBtnEl.hidden = false;
    const muted = radioAudio.isMuted || !radioAudio.isPlaying;
    muteBtnEl.dataset.muted = muted ? "true" : "false";
    muteBtnEl.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
    muteBtnEl.title = muted ? "Unmute" : "Mute";
    muteBtnEl.innerHTML = muted
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
  }

  function syncRadioVisuals() {
    const active = radioAudio.isPlaying && !radioAudio.isMuted;
    // Latch Play/Pause keycap physically down when playing
    radioButtons.play.targetPress = radioAudio.isPlaying ? 0.072 : 0;
    radioButtons.play.topMat.map = radioAudio.isPlaying ? playTexActive : playTexIdle;
    radioButtons.play.topMat.needsUpdate = true;

    // Physical metallic toggle switch angles (UP = -0.48, DOWN = +0.48)
    powerSwitchAngle = radioAudio.isPlaying ? -0.48 : 0.48;
    bassSwitchAngle = radioAudio.bassBoost ? -0.48 : 0.48;

    // Physical knurled dial positions
    volKnobAngle = normToDialAngle(radioAudio.isMuted ? 0 : radioAudio.volume);
    toneKnobAngle = normToDialAngle(radioAudio.tone);
    if (!activeDrag || activeDrag.type !== "dial-tune") {
      tuneNeedleNorm = radioAudio.currentStation.needleNorm;
    }

    updateMuteButton();
    return active;
  }

  // Wire bottom-left mute button once
  if (muteBtnEl && !muteBtnEl.dataset.wired) {
    muteBtnEl.dataset.wired = "true";
    muteBtnEl.addEventListener("click", () => {
      if (!radioAudio.isPlaying) {
        radioAudio.play();
        radioAudio.setMuted(false);
      } else {
        radioAudio.toggleMute();
      }
      radioAudio.playButtonClick(true);
      syncRadioVisuals();
    });
  }

  let radioVisited = false;

  // ---- Radio Camera Zoom Toggle ----
  function enterRadioZoom() {
    if (radioState !== "on-desk" || mode === "radio-zoom") return;
    radioVisited = true;
    mode = "radio-zoom";
    stageEl.dataset.mode = "radio-zoom";
    radioZoomFactor = 1.0;
    radioPanOffset.set(0, 0);
    applyRadioZoomCameraTarget();

    if (radioHitEl) radioHitEl.hidden = true;
    if (usbHitEl) usbHitEl.hidden = true;
    if (radioZoomHudEl) {
      radioZoomHudEl.hidden = false;
      syncRadioVisuals();
    }
    setHint("Scroll to zoom · Right-drag to pan · Click dials & switches · Click outside to exit");
    if (onCameraZoomChange) onCameraZoomChange(true);
  }

  function exitRadioZoom() {
    if (mode !== "radio-zoom") return;
    mode = magState === "handed-off" ? "book" : "unbox";
    stageEl.dataset.mode = mode;
    radioZoomFactor = 1.0;
    radioPanOffset.set(0, 0);

    if (mode === "book") {
      camPosTarget.copy(DESK_CAM_POS);
      camLookTarget.copy(DESK_CAM_LOOK);
      setHint(usbStatusText || "");
      if (radioHitEl) radioHitEl.hidden = false;
      if (usbHitEl && usbState === "on-desk") usbHitEl.hidden = false;
    } else {
      camPosTarget.copy(OPEN_CAM_POS);
      camLookTarget.copy(OPEN_CAM_LOOK);
      setHint(
        radioAudio.isPlaying
          ? "Drag the pen drive anywhere, or drag/click your magazine"
          : "Click the 3D radio to zoom in & press Play, or grab your pen drive & magazine"
      );
    }

    if (radioZoomHudEl) radioZoomHudEl.hidden = true;
    if (onCameraZoomChange) onCameraZoomChange(false);
  }

  let radioHitHovered = false;
  let deskRadioDrag = null;
  let radioHighlightLevel = 0;

  let usbHitHovered = false;
  let deskUsbDrag = null;
  let usbHighlightLevel = 0;

  function showTempUsbHint(message, clearAfterMs = 2400) {
    if (usbStatusClearTimer) {
      window.clearTimeout(usbStatusClearTimer);
      usbStatusClearTimer = null;
    }
    usbStatusText = message || "";
    if (mode === "book" || mode === "unbox" || mode === "usb-export") {
      setHint(usbStatusText);
    }
    if (clearAfterMs > 0 && usbStatusText) {
      usbStatusClearTimer = window.setTimeout(() => {
        usbStatusText = "";
        if (mode === "book") setHint("");
      }, clearAfterMs);
    }
  }

  function triggerUsbPdfClick() {
    if (usbSaving || usbState === "gone" || usbExportPhase !== "idle") return;
    if (!usbReady) {
      radioAudio.playKnobTick?.();
      usbWobbleT = 0.36;
      showTempUsbHint("Finish flipping through your booklet first", 2400);
      return;
    }
    // Start the magic center USB port plug-in sequence!
    radioAudio.playButtonClick(true);
    usbExportPhase = "appear";
    usbExportT = 0;
    usbExportResult = null;
    usbExportStartPos.copy(usbGroup.position);
    usbExportStartRotY = usbGroup.rotation.y;
    usbExportStartScale = usbGroup.scale.x;

    // Reset clip plane and materials cleanly before appearing
    usbWipePlane.constant = 10;
    usbClipMats.forEach((m) => { m.opacity = 1; });
    usbPortGroup.visible = true;
    usbPortGroup.scale.setScalar(0.01);
    usbPortGroup.position.set(USB_PORT_CENTER.x, -0.18, USB_PORT_CENTER.z);

    mode = "usb-export";
    stageEl.dataset.mode = "usb-export";
    if (radioHitEl) radioHitEl.hidden = true;
    if (usbHitEl) usbHitEl.hidden = true;
    if (typeof onUsbExportStateChange === "function") onUsbExportStateChange(true);
  }

  if (radioHitEl && !radioHitEl.dataset.wired) {
    radioHitEl.dataset.wired = "true";
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    radioHitEl.addEventListener("pointerenter", () => {
      radioHitHovered = true;
    });
    radioHitEl.addEventListener("pointerleave", () => {
      if (!deskRadioDrag) radioHitHovered = false;
    });

    radioHitEl.addEventListener("pointerdown", (e) => {
      if (mode !== "book" || radioState !== "on-desk") return;
      e.preventDefault();
      updatePointerNDC(e);
      const hitPt = new THREE.Vector3();
      raycaster.ray.intersectPlane(floorPlane, hitPt);
      deskRadioDrag = {
        startX: e.clientX,
        startY: e.clientY,
        offsetX: radioGroup.position.x - hitPt.x,
        offsetZ: radioGroup.position.z - hitPt.z,
        moved: false,
      };
      radioHitEl.setPointerCapture?.(e.pointerId);
      radioHitEl.classList.add("is-dragging");
    });

    radioHitEl.addEventListener("pointermove", (e) => {
      if (!deskRadioDrag) return;
      const dist = Math.hypot(e.clientX - deskRadioDrag.startX, e.clientY - deskRadioDrag.startY);
      if (dist > 6) deskRadioDrag.moved = true;
      if (!deskRadioDrag.moved) return;

      updatePointerNDC(e);
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
        const clamped = clampRadioToDesk(
          hitPt.x + deskRadioDrag.offsetX,
          hitPt.z + deskRadioDrag.offsetZ
        );
        radioGroup.position.x += (clamped.x - radioGroup.position.x) * 0.4;
        radioGroup.position.z += (clamped.z - radioGroup.position.z) * 0.4;
      }
    });

    const endDeskDrag = (e) => {
      if (!deskRadioDrag) return;
      const wasMoved = deskRadioDrag.moved;
      deskRadioDrag = null;
      radioHitEl.classList.remove("is-dragging");
      radioHitEl.releasePointerCapture?.(e.pointerId);
      if (!wasMoved) {
        enterRadioZoom();
      }
    };
    radioHitEl.addEventListener("pointerup", endDeskDrag);
    radioHitEl.addEventListener("pointercancel", endDeskDrag);
  }

  if (usbHitEl && !usbHitEl.dataset.wired) {
    usbHitEl.dataset.wired = "true";
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    usbHitEl.addEventListener("pointerenter", () => {
      usbHitHovered = true;
    });
    usbHitEl.addEventListener("pointerleave", () => {
      if (!deskUsbDrag) usbHitHovered = false;
    });

    usbHitEl.addEventListener("pointerdown", (e) => {
      if (mode !== "book" || usbState !== "on-desk") return;
      e.preventDefault();
      updatePointerNDC(e);
      const hitPt = new THREE.Vector3();
      raycaster.ray.intersectPlane(floorPlane, hitPt);
      deskUsbDrag = {
        startX: e.clientX,
        startY: e.clientY,
        offsetX: usbGroup.position.x - hitPt.x,
        offsetZ: usbGroup.position.z - hitPt.z,
        moved: false,
      };
      usbHitEl.setPointerCapture?.(e.pointerId);
      usbHitEl.classList.add("is-dragging");
    });

    usbHitEl.addEventListener("pointermove", (e) => {
      if (!deskUsbDrag) return;
      const dist = Math.hypot(e.clientX - deskUsbDrag.startX, e.clientY - deskUsbDrag.startY);
      if (dist > 6) deskUsbDrag.moved = true;
      if (!deskUsbDrag.moved) return;

      updatePointerNDC(e);
      const hitPt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(floorPlane, hitPt)) {
        const clamped = clampUsbToDesk(
          hitPt.x + deskUsbDrag.offsetX,
          hitPt.z + deskUsbDrag.offsetZ
        );
        usbGroup.position.x += (clamped.x - usbGroup.position.x) * 0.4;
        usbGroup.position.z += (clamped.z - usbGroup.position.z) * 0.4;
      }
    });

    const endUsbDeskDrag = (e) => {
      if (!deskUsbDrag) return;
      const wasMoved = deskUsbDrag.moved;
      deskUsbDrag = null;
      usbHitEl.classList.remove("is-dragging");
      usbHitEl.releasePointerCapture?.(e.pointerId);
      if (!wasMoved) {
        triggerUsbPdfClick();
      }
    };
    usbHitEl.addEventListener("pointerup", endUsbDeskDrag);
    usbHitEl.addEventListener("pointercancel", endUsbDeskDrag);
  }

  if (radioZoomHudEl) {
    const backBtn = radioZoomHudEl.querySelector("#radio-zoom-back-btn");
    if (backBtn && !backBtn.dataset.wired) {
      backBtn.dataset.wired = "true";
      backBtn.addEventListener("click", () => exitRadioZoom());
    }
  }

  // ---- Physical 3D Radio Button & Toggle Switch Action Handler ----
  function snapNearestStation(norm) {
    let bestIdx = 0;
    let bestDist = Infinity;
    RADIO_STATIONS.forEach((st, idx) => {
      const d = Math.abs(st.needleNorm - norm);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    radioAudio.setStation(bestIdx, true);
    if (!radioAudio.isPlaying) {
      radioAudio.play();
      radioAudio.setMuted(false);
    }
    tuneNeedleNorm = radioAudio.currentStation.needleNorm;
    syncRadioVisuals();
  }

  function triggerRadioAction(action) {
    const now = performance.now();
    if (action === "play") {
      radioAudio.togglePlay();
      if (radioAudio.isPlaying && radioAudio.isMuted) {
        radioAudio.setMuted(false);
      }
      radioAudio.playButtonClick(radioAudio.isPlaying);
      syncRadioVisuals();
    } else if (action === "next") {
      radioButtons.next.targetPress = 0.072;
      radioButtons.next.springBackAt = now + 170;
      tuneKnobAngle -= 1.05;
      radioAudio.playButtonClick(true);
      radioAudio.nextStation();
      if (!radioAudio.isPlaying) {
        radioAudio.play();
        radioAudio.setMuted(false);
      }
      tuneNeedleNorm = radioAudio.currentStation.needleNorm;
      syncRadioVisuals();
    } else if (action === "stop") {
      radioButtons.stop.targetPress = 0.072;
      radioButtons.stop.springBackAt = now + 180;
      radioAudio.playButtonClick(false);
      radioAudio.stop();
      syncRadioVisuals();
    } else if (action === "power") {
      if (radioAudio.isPlaying) {
        radioAudio.stop();
        radioAudio.playSwitchFlip(false);
      } else {
        radioAudio.play();
        radioAudio.setMuted(false);
        radioAudio.playSwitchFlip(true);
      }
      syncRadioVisuals();
    } else if (action === "bass") {
      const on = radioAudio.toggleBassBoost();
      radioAudio.playSwitchFlip(on);
      syncRadioVisuals();
    } else if (action === "dial-volume") {
      // Quick click cycles 25% -> 55% -> 80% -> 100%
      const nextVol = radioAudio.volume < 0.4 ? 0.55 : radioAudio.volume < 0.7 ? 0.8 : radioAudio.volume < 0.95 ? 1.0 : 0.25;
      radioAudio.setVolume(nextVol);
      if (!radioAudio.isPlaying) radioAudio.play();
      radioAudio.playKnobTick();
      syncRadioVisuals();
    } else if (action === "dial-tone") {
      // Quick click steps Warm -> Balanced -> Crisp
      const nextTone = radioAudio.tone < 0.35 ? 0.55 : radioAudio.tone < 0.78 ? 0.92 : 0.15;
      radioAudio.setTone(nextTone);
      radioAudio.playKnobTick();
      syncRadioVisuals();
    } else if (action === "dial-tune") {
      // Quick click snaps flywheel cleanly to next station
      tuneKnobAngle -= 1.25;
      radioAudio.nextStation();
      if (!radioAudio.isPlaying) {
        radioAudio.play();
        radioAudio.setMuted(false);
      }
      tuneNeedleNorm = radioAudio.currentStation.needleNorm;
      syncRadioVisuals();
    }
  }

  // ---- Reparent Helper (keeps exact world transform when lifting out of box!) ----
  function reparentToScene(obj) {
    if (obj.parent === scene) return;
    scene.attach(obj);
  }

  // ---- Complete Tape Peel & Open 3D Flaps ----
  function finishTapeAndOpenBox() {
    if (phase !== "sealed") return;
    phase = "opening";
    tapePeelTarget = 1.05;
    tapePullZ = 0;
    radioAudio.playTapeRip();

    window.setTimeout(() => {
      tapeDetached = true;
      tapeFlyVel.set(3.2, 2.4, -1.0);
      radioAudio.playCardboardOpen();
      phase = "open";
      cutterParked = true;
      burstPeanuts(20);
      camPosTarget.copy(OPEN_CAM_POS);
      camLookTarget.copy(OPEN_CAM_LOOK);
      setHint("Place the 3D radio down on the table and click it first!");
    }, 240);
  }

  // ---- Place 3D Radio Physically onto Left Side of Table ----
  function startPlaceRadioArc(customEndPos = null) {
    if (radioState === "placing" || radioState === "on-desk") return;
    reparentToScene(radioGroup);
    radioState = "placing";
    const rest = getRadioDeskPlacement();
    let targetPos;
    if (customEndPos) {
      const clamped = clampRadioToDesk(customEndPos.x, customEndPos.z);
      targetPos = new THREE.Vector3(clamped.x, 0, clamped.z);
    } else {
      targetPos = rest.pos.clone();
    }

    radioArc = {
      t: 0,
      dur: 0.62,
      startPos: radioGroup.position.clone(),
      endPos: targetPos,
      startRotY: radioGroup.rotation.y,
      endRotY: rest.rotY,
      startScale: radioGroup.scale.x,
      endScale: rest.scale,
      peakY: Math.max(radioGroup.position.y + 0.5, 2.35),
    };
  }

  // ---- Place 3D Pen Drive Anywhere on the Table ----
  function startPlaceUsbArc(customEndPos = null) {
    if (usbState === "placing") return;
    reparentToScene(usbGroup);
    usbState = "placing";
    const rest = getUsbDeskPlacement();
    let targetPos;
    if (customEndPos) {
      const clamped = clampUsbToDesk(customEndPos.x, customEndPos.z);
      targetPos = new THREE.Vector3(clamped.x, 0, clamped.z);
    } else {
      targetPos = rest.pos.clone();
    }

    usbArc = {
      t: 0,
      dur: 0.5,
      startPos: usbGroup.position.clone(),
      endPos: targetPos,
      startRotY: usbGroup.rotation.y,
      endRotY: customEndPos ? usbGroup.rotation.y : rest.rotY,
      startScale: usbGroup.scale.x,
      endScale: rest.scale,
      peakY: Math.max(usbGroup.position.y + 0.45, 2.0),
    };
  }

  // ---- Discard Empty Box & Physically Land 3D Magazine on Center of Table ----
  function startPlaceMagazineArc() {
    if (magState === "placing" || magState === "handed-off") return;

    // Ensure radio and pen drive are safely placed on the desk before discarding the box
    if (radioState === "in-box") {
      startPlaceRadioArc();
    }
    if (usbState === "in-box") {
      startPlaceUsbArc();
    }

    reparentToScene(magGroup);
    magState = "placing";

    // Slide the empty 3D cardboard box smoothly off the right side of the desk!
    if (boxState !== "discarding" && boxState !== "gone") {
      boxState = "discarding";
      boxDiscardT = 0;
      radioAudio.playCardboardOpen();
    }

    // Compute exact scale to visually match LeafThrough closed cover size on screen
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const targetScale = aspect < 1.25 ? 1.55 : 1.72;

    magArc = {
      t: 0,
      dur: 0.78,
      startPos: magGroup.position.clone(),
      endPos: new THREE.Vector3(0, 0.01, 0.08),
      startRotY: magGroup.rotation.y,
      endRotY: 0,
      startScale: magGroup.scale.x,
      endScale: targetScale,
      peakY: Math.max(magGroup.position.y + 0.6, 2.55),
    };
    setHint("Placing magazine on the table...");
  }

  // ============================================================================
  // Pointer Interaction (Raycasting + 3D Dragging + Physical Dials, Switches & Keys)
  // ============================================================================

  function updatePointerNDC(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
  }

  function findRadioActionHit() {
    const hits = raycaster.intersectObjects(radioGroup.children, true);
    for (const hit of hits) {
      if (hit.object.userData && hit.object.userData.radioAction) {
        return hit.object.userData;
      }
    }
    return null;
  }

  function findHoveredOwner() {
    if (mode === "radio-zoom") {
      const btn = findRadioActionHit();
      return btn
        ? {
            type: btn.isDial ? "radio-dial" : "radio-button",
            action: btn.radioAction,
            label: btn.radioLabel || btn.radioAction,
          }
        : null;
    }
    if (mode !== "unbox") return null;

    if (phase === "sealed") {
      if (cutterGroup.visible) {
        const cutterHits = raycaster.intersectObjects(cutterGroup.children, true);
        if (cutterHits.length > 0) return { type: "cutter" };
      }
      const tapeHits = raycaster.intersectObjects([tapeMesh, tapeHitBox], false);
      if (tapeHits.length > 0) return { type: "tape" };
      return null;
    }

    if (phase === "open") {
      const targets = [];
      if (radioState === "in-box" || radioState === "on-desk") targets.push(radioGroup);
      if (usbState === "in-box" || usbState === "on-desk") targets.push(usbGroup);
      if (magState === "in-box") targets.push(magGroup);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        const owner = hits[0].object.userData.owner;
        if (owner === "radio") return { type: radioState === "on-desk" ? "radio-desk" : "radio-box" };
        if (owner === "usb") return { type: usbState === "on-desk" ? "usb-desk" : "usb-box" };
        if (owner === "magazine") return { type: "magazine" };
      }
    }
    return null;
  }

  function onPointerDown(e) {
    if (mode === "book") return;
    updatePointerNDC(e);

    if (mode === "radio-zoom") {
      if (e.button === 2) {
        e.preventDefault();
        activeDrag = {
          type: "radio-pan",
          startX: e.clientX,
          startY: e.clientY,
          startPanX: radioPanOffset.x,
          startPanY: radioPanOffset.y,
          moved: false,
        };
        renderer.domElement.style.cursor = "grabbing";
        return;
      }
      const btn = findRadioActionHit();
      if (btn) {
        if (btn.isDial) {
          // Support smooth physical rotary dragging OR quick click on all 3 knurled dials
          e.preventDefault();
          activeDrag = {
            type: btn.radioAction,
            startX: e.clientX,
            startY: e.clientY,
            moved: false,
            startValue:
              btn.radioAction === "dial-volume"
                ? radioAudio.volume
                : btn.radioAction === "dial-tone"
                  ? radioAudio.tone
                  : tuneNeedleNorm,
            startWheelAngle: tuneKnobAngle,
          };
          renderer.domElement.style.cursor = "grabbing";
          return;
        }
        triggerRadioAction(btn.radioAction);
        return;
      }
      // Clicked outside the radio body -> smoothly zoom camera back out to table!
      const bodyHits = raycaster.intersectObjects(radioGroup.children, true);
      if (bodyHits.length === 0) {
        exitRadioZoom();
      }
      return;
    }

    const hit = findHoveredOwner();
    if (!hit) return;

    if (hit.type === "cutter" && phase === "sealed") {
      e.preventDefault();
      cutterParked = false;
      radioAudio.playBladeSlice(0.5);
      const hitPt = new THREE.Vector3();
      raycaster.ray.intersectPlane(tapePlane, hitPt);
      activeDrag = {
        type: "cutter",
        startX: e.clientX,
        startY: e.clientY,
        lastSfxMs: 0,
        lastPeel: tapePeelTarget,
        moved: false,
      };
      renderer.domElement.style.cursor = "grabbing";
      return;
    }

    if (hit.type === "tape" && phase === "sealed") {
      e.preventDefault();
      const hitPt = new THREE.Vector3();
      raycaster.ray.intersectPlane(tapePlane, hitPt);
      activeDrag = {
        type: "tape",
        startX: e.clientX,
        startY: e.clientY,
        startWorldX: hitPt.x,
        startWorldZ: hitPt.z,
        startPeel: tapePeelTarget,
        lastPeel: tapePeelTarget,
        lastSfxMs: 0,
        moved: false,
      };
      renderer.domElement.style.cursor = "grabbing";
      return;
    }

    if (hit.type === "radio-desk") {
      enterRadioZoom();
      return;
    }

    if (hit.type === "radio-box" && radioState === "in-box") {
      e.preventDefault();
      reparentToScene(radioGroup);
      radioState = "dragging";
      const planeHit = new THREE.Vector3();
      raycaster.ray.intersectPlane(dragPlane, planeHit);
      activeDrag = {
        type: "radio",
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        offset: radioGroup.position.clone().sub(planeHit),
      };
      renderer.domElement.style.cursor = "grabbing";
      return;
    }

    if ((hit.type === "usb-box" && usbState === "in-box") || (hit.type === "usb-desk" && usbState === "on-desk")) {
      e.preventDefault();
      const wasOnDesk = usbState === "on-desk";
      reparentToScene(usbGroup);
      usbState = "dragging";
      const planeHit = new THREE.Vector3();
      raycaster.ray.intersectPlane(dragPlane, planeHit);
      activeDrag = {
        type: "usb",
        wasOnDesk,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        offset: usbGroup.position.clone().sub(planeHit),
      };
      renderer.domElement.style.cursor = "grabbing";
      return;
    }

    if (hit.type === "magazine" && magState === "in-box") {
      e.preventDefault();
      if (!radioVisited) {
        try { radioAudio.playKnobTick?.(); } catch {}
        showTempUsbHint(
          radioState === "on-desk"
            ? "Click the 3D radio first before opening your magazine!"
            : "Take out and click the 3D radio first!",
          2600
        );
        return;
      }
      reparentToScene(magGroup);
      magState = "dragging";
      const planeHit = new THREE.Vector3();
      raycaster.ray.intersectPlane(dragPlane, planeHit);
      activeDrag = {
        type: "magazine",
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        offset: magGroup.position.clone().sub(planeHit),
      };
      renderer.domElement.style.cursor = "grabbing";
    }
  }

  function onPointerMove(e) {
    if (mode === "book") return;
    updatePointerNDC(e);

    if (activeDrag) {
      const dx = e.clientX - activeDrag.startX;
      const dy = e.clientY - activeDrag.startY;
      if (Math.hypot(dx, dy) > 6) activeDrag.moved = true;

      if (activeDrag.type === "radio-pan") {
        const panScale = 0.0042 * radioZoomFactor;
        radioPanOffset.x = THREE.MathUtils.clamp(activeDrag.startPanX - dx * panScale, -1.6, 1.6);
        radioPanOffset.y = THREE.MathUtils.clamp(activeDrag.startPanY + dy * panScale, -1.0, 1.0);
        applyRadioZoomCameraTarget();
        return;
      }

      // Physical 3D Rotary Dial Dragging (drag right or up to turn clockwise!)
      if (activeDrag.type === "dial-volume" || activeDrag.type === "dial-tone" || activeDrag.type === "dial-tune") {
        const delta = (dx - dy * 0.7) / 160;
        const nextVal = Math.max(0, Math.min(1, activeDrag.startValue + delta));
        const now = performance.now();

        if (activeDrag.type === "dial-volume") {
          radioAudio.setVolume(nextVal);
          if (!radioAudio.isPlaying && nextVal > 0.05) radioAudio.play();
          volKnobAngle = normToDialAngle(radioAudio.volume);
          if (now - lastDialTickMs > 75) {
            radioAudio.playKnobTick();
            lastDialTickMs = now;
          }
          syncRadioVisuals();
        } else if (activeDrag.type === "dial-tone") {
          radioAudio.setTone(nextVal);
          toneKnobAngle = normToDialAngle(radioAudio.tone);
          if (now - lastDialTickMs > 75) {
            radioAudio.playKnobTick();
            lastDialTickMs = now;
          }
          syncRadioVisuals();
        } else if (activeDrag.type === "dial-tune") {
          tuneNeedleNorm = nextVal;
          tuneKnobAngle = activeDrag.startWheelAngle - delta * 6.5;
          if (now - lastDialTickMs > 120) {
            radioAudio.playRadioTuneStatic(true);
            lastDialTickMs = now;
          }
        }
        return;
      }

      if (activeDrag.type === "cutter" && phase === "sealed") {
        const hitPt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(tapePlane, hitPt)) {
          // Move 3D box cutter smoothly to cursor with blade angled down into the seam
          cutterGroup.position.x += (hitPt.x + 0.55 - cutterGroup.position.x) * 0.42;
          cutterGroup.position.z += (hitPt.z - cutterGroup.position.z) * 0.42;
          cutterGroup.position.y += (BH + 0.24 - cutterGroup.position.y) * 0.35;
          cutterGroup.rotation.z += (0.38 - cutterGroup.rotation.z) * 0.3;
          cutterGroup.rotation.y += (0.04 - cutterGroup.rotation.y) * 0.3;

          // If blade tip passes along the center seam (|z| < 0.72), slice the packing tape!
          const bladeX = cutterGroup.position.x - 0.68;
          if (Math.abs(hitPt.z - 0.04) < 0.78 && bladeX > -BW / 2 - 0.25 && bladeX < BW / 2 + 0.35) {
            const sliceProgress = THREE.MathUtils.clamp((bladeX + BW / 2) / BW, 0, 1);
            if (sliceProgress > tapePeelTarget) {
              const delta = sliceProgress - activeDrag.lastPeel;
              tapePeelTarget = sliceProgress;
              const now = performance.now();
              if (delta > 0.015 && now - activeDrag.lastSfxMs > 52) {
                radioAudio.playBladeSlice(Math.min(1, 0.45 + delta * 12));
                activeDrag.lastSfxMs = now;
                activeDrag.lastPeel = sliceProgress;
              }
            }
            if (tapePeelTarget >= 0.92) {
              activeDrag = null;
              cutterParked = true;
              renderer.domElement.style.cursor = "default";
              finishTapeAndOpenBox();
            }
          }
        }
        return;
      }

      if (activeDrag.type === "tape" && phase === "sealed") {
        // True manual 1:1 physical peeling tracked directly to the user's cursor across the 3D seam
        const hitPt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(tapePlane, hitPt)) {
          const deltaWorldX = hitPt.x - activeDrag.startWorldX;
          const nextPeel = Math.max(0, Math.min(1, activeDrag.startPeel + deltaWorldX / (BW + 0.15)));
          const deltaPeel = nextPeel - activeDrag.lastPeel;
          tapePeelTarget = nextPeel;
          tapePullZ = THREE.MathUtils.clamp((hitPt.z - activeDrag.startWorldZ) * 0.45, -0.42, 0.42);

          // Real-time sticky tape crackle proportional to actual manual peel speed
          const now = performance.now();
          if (deltaPeel > 0.012 && now - activeDrag.lastSfxMs > 48) {
            radioAudio.playTapePeelStep(Math.min(1, deltaPeel * 14));
            activeDrag.lastSfxMs = now;
            activeDrag.lastPeel = nextPeel;
          } else if (deltaPeel < -0.02) {
            activeDrag.lastPeel = nextPeel;
          }

          if (tapePeelTarget >= 0.94) {
            activeDrag = null;
            renderer.domElement.style.cursor = "default";
            finishTapeAndOpenBox();
          }
        }
        return;
      }

      if (activeDrag.type === "radio") {
        const planeHit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
          radioGroup.position.x += (planeHit.x + activeDrag.offset.x - radioGroup.position.x) * 0.28;
          radioGroup.position.z += (planeHit.z + activeDrag.offset.z - radioGroup.position.z) * 0.28;
          radioGroup.position.y += (1.75 - radioGroup.position.y) * 0.22;
        }
        return;
      }

      if (activeDrag.type === "usb") {
        const planeHit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
          usbGroup.position.x += (planeHit.x + activeDrag.offset.x - usbGroup.position.x) * 0.32;
          usbGroup.position.z += (planeHit.z + activeDrag.offset.z - usbGroup.position.z) * 0.32;
          usbGroup.position.y += (1.55 - usbGroup.position.y) * 0.24;
        }
        return;
      }

      if (activeDrag.type === "magazine") {
        const planeHit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
          magGroup.position.x += (planeHit.x + activeDrag.offset.x - magGroup.position.x) * 0.28;
          magGroup.position.z += (planeHit.z + activeDrag.offset.z - magGroup.position.z) * 0.28;
          magGroup.position.y += (2.15 - magGroup.position.y) * 0.22;
        }
        return;
      }
    }

    // Hover feedback
    const hit = findHoveredOwner();
    hoveredKey = hit && (hit.type === "radio-button" || hit.type === "radio-dial") ? hit.action : null;
    hoveredItem = hit ? hit.type : null;

    // Gently nudge settled packing peanuts when moving the cursor over the mat
    if (mode === "unbox" && peanuts.length > 0) {
      const floorHit = new THREE.Vector3();
      const matPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      if (raycaster.ray.intersectPlane(matPlane, floorHit)) {
        for (const p of peanuts) {
          const dx = p.mesh.position.x - floorHit.x;
          const dz = p.mesh.position.z - floorHit.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < 0.32 && d2 > 0.0001) {
            const inv = 1 / Math.sqrt(d2);
            p.vx += dx * inv * 1.4;
            p.vz += dz * inv * 1.4;
            p.vy = Math.max(p.vy, 0.35);
            p.settled = false;
          }
        }
      }
    }

    if (hit) {
      if (hit.type === "radio-dial") {
        renderer.domElement.style.cursor = "ew-resize";
      } else if (
        hit.type === "cutter" ||
        hit.type === "tape" ||
        hit.type === "radio-box" ||
        hit.type === "usb-box" ||
        hit.type === "magazine"
      ) {
        renderer.domElement.style.cursor = "grab";
      } else {
        renderer.domElement.style.cursor = "pointer";
      }
    } else {
      renderer.domElement.style.cursor = mode === "radio-zoom" ? "zoom-out" : "default";
    }
  }

  function onPointerUp() {
    if (!activeDrag) return;
    const drag = activeDrag;
    activeDrag = null;
    renderer.domElement.style.cursor = "default";

    if (drag.type === "cutter") {
      cutterParked = true;
      if (tapePeelTarget >= 0.9) {
        finishTapeAndOpenBox();
      }
      return;
    }

    if (drag.type === "dial-volume" || drag.type === "dial-tone" || drag.type === "dial-tune") {
      if (!drag.moved) {
        triggerRadioAction(drag.type);
      } else if (drag.type === "dial-tune") {
        snapNearestStation(tuneNeedleNorm);
      } else {
        syncRadioVisuals();
      }
      return;
    }

    if (drag.type === "tape") {
      tapePullZ = 0;
      if (tapePeelTarget >= 0.92) {
        finishTapeAndOpenBox();
      } else if (tapePeelTarget > 0.08) {
        // Stays peeled partway (slight elastic settle-back) so the user keeps full manual control!
        tapePeelTarget = Math.max(0.08, tapePeelTarget - 0.04);
      } else {
        tapePeelTarget = 0;
      }
      return;
    }

    if (drag.type === "radio") {
      startPlaceRadioArc(drag.moved ? radioGroup.position : null);
      return;
    }

    if (drag.type === "usb") {
      if (drag.wasOnDesk && !drag.moved) {
        usbGroup.position.y = 0;
        usbState = "on-desk";
        triggerUsbPdfClick();
      } else {
        startPlaceUsbArc(drag.moved ? usbGroup.position : null);
      }
      return;
    }

    if (drag.type === "magazine") {
      startPlaceMagazineArc();
    }
  }

  // Mouse wheel turns whichever physical 3D dial you are hovering, OR zooms camera in/out!
  function onWheel(e) {
    if (mode !== "radio-zoom") return;
    e.preventDefault();
    updatePointerNDC(e);
    const hit = findRadioActionHit();
    if (!hit || !hit.isDial) {
      const zoomStep = e.deltaY > 0 ? 0.14 : -0.14;
      radioZoomFactor = THREE.MathUtils.clamp(radioZoomFactor + zoomStep, 0.55, 2.2);
      applyRadioZoomCameraTarget();
      return;
    }
    const step = e.deltaY < 0 ? 0.08 : -0.08;
    if (hit.radioAction === "dial-volume") {
      radioAudio.setVolume(radioAudio.volume + step);
      if (!radioAudio.isPlaying && radioAudio.volume > 0.05) radioAudio.play();
      radioAudio.playKnobTick();
      syncRadioVisuals();
    } else if (hit.radioAction === "dial-tone") {
      radioAudio.setTone(radioAudio.tone + step);
      radioAudio.playKnobTick();
      syncRadioVisuals();
    } else if (hit.radioAction === "dial-tune") {
      tuneKnobAngle -= step * 10;
      radioAudio.setStation(radioAudio.stationIndex + (step > 0 ? 1 : -1), true);
      if (!radioAudio.isPlaying) {
        radioAudio.play();
        radioAudio.setMuted(false);
      }
      tuneNeedleNorm = radioAudio.currentStation.needleNorm;
      syncRadioVisuals();
    }
  }

  function onContextMenu(e) {
    if (mode === "radio-zoom") e.preventDefault();
  }

  function onKeyDown(e) {
    if (e.key === "Escape" && mode === "radio-zoom") {
      exitRadioZoom();
    }
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
  renderer.domElement.addEventListener("contextmenu", onContextMenu);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("keydown", onKeyDown);

  // ---- Project Radio Cabinet OBB to Screen for Tight Book-Mode Hit Overlay ----
  const projCorner = new THREE.Vector3();
  const cabinetHalf = { x: 0.96, y: 0.68, z: 0.44 };
  function syncRadioHitOverlay() {
    if (!radioHitEl || mode !== "book" || radioState !== "on-desk") return;
    cabinet.updateWorldMatrix(true, false);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const sxSign of [-1, 1]) {
      for (const sySign of [-1, 1]) {
        for (const szSign of [-1, 1]) {
          projCorner
            .set(sxSign * cabinetHalf.x, sySign * cabinetHalf.y, szSign * cabinetHalf.z)
            .applyMatrix4(cabinet.matrixWorld)
            .project(camera);
          const sx = (projCorner.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-projCorner.y * 0.5 + 0.5) * window.innerHeight;
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
        }
      }
    }
    const pad = 4;
    const left = Math.max(4, minX - pad);
    const top = Math.max(4, minY - pad);
    const width = Math.max(64, Math.min(window.innerWidth - left - 4, maxX - minX + pad * 2));
    const height = Math.max(64, Math.min(window.innerHeight - top - 4, maxY - minY + pad * 2));
    radioHitEl.style.left = `${left}px`;
    radioHitEl.style.top = `${top}px`;
    radioHitEl.style.width = `${width}px`;
    radioHitEl.style.height = `${height}px`;
  }

  const usbHalf = { x: 0.72, y: 0.24, z: 0.34 };
  function syncUsbHitOverlay() {
    if (!usbHitEl || mode !== "book" || usbState !== "on-desk") return;
    usbBody.updateWorldMatrix(true, false);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const sxSign of [-1, 1]) {
      for (const sySign of [-1, 1]) {
        for (const szSign of [-1, 1]) {
          projCorner
            .set(sxSign * usbHalf.x, sySign * usbHalf.y, szSign * usbHalf.z)
            .applyMatrix4(usbBody.matrixWorld)
            .project(camera);
          const sx = (projCorner.x * 0.5 + 0.5) * window.innerWidth;
          const sy = (-projCorner.y * 0.5 + 0.5) * window.innerHeight;
          if (sx < minX) minX = sx;
          if (sx > maxX) maxX = sx;
          if (sy < minY) minY = sy;
          if (sy > maxY) maxY = sy;
        }
      }
    }
    const pad = 8;
    const left = Math.max(4, minX - pad);
    const top = Math.max(4, minY - pad);
    const width = Math.max(52, Math.min(window.innerWidth - left - 4, maxX - minX + pad * 2));
    const height = Math.max(40, Math.min(window.innerHeight - top - 4, maxY - minY + pad * 2));
    usbHitEl.style.left = `${left}px`;
    usbHitEl.style.top = `${top}px`;
    usbHitEl.style.width = `${width}px`;
    usbHitEl.style.height = `${height}px`;
  }

  // ---- Resize Handler ----
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);

    if (radioState === "on-desk") {
      const clampedR = clampRadioToDesk(radioGroup.position.x, radioGroup.position.z);
      radioGroup.position.x = clampedR.x;
      radioGroup.position.z = clampedR.z;
      if (mode === "radio-zoom") {
        const zc = getCameraForRadioZoom();
        camPosTarget.copy(zc.pos);
        camLookTarget.copy(zc.look);
      }
    }
    if (usbState === "on-desk") {
      const clamped = clampUsbToDesk(usbGroup.position.x, usbGroup.position.z);
      usbGroup.position.x = clamped.x;
      usbGroup.position.z = clamped.z;
    }
  }
  window.addEventListener("resize", onResize);

  // ============================================================================
  // Main 60fps Animation Loop
  // ============================================================================

  const clock = new THREE.Clock();
  let rafId = null;

  function animate() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();
    const nowMs = performance.now();

    // 1. Smooth damped 3D camera motion, zoom & impact shake
    const camLerp = 1 - Math.exp(-6.2 * dt);
    camPosCurrent.lerp(camPosTarget, camLerp);
    camLookCurrent.lerp(camLookTarget, camLerp);
    camera.position.copy(camPosCurrent);
    if (camShake > 0.001) {
      camera.position.x += (Math.random() - 0.5) * camShake * 0.9;
      camera.position.y += (Math.random() - 0.5) * camShake * 0.65;
      camera.position.z += (Math.random() - 0.5) * camShake * 0.9;
      camShake *= Math.exp(-11.5 * dt);
    }
    camera.lookAt(camLookCurrent);

    // 1b. Smooth Daylight Studio <-> Warm Night Desk Lamp lighting transition
    const lightLerp = Math.min(1, dt * 4.5);
    hemiLight.intensity += ((nightMode ? 0.34 : 1.25) - hemiLight.intensity) * lightLerp;
    sunLight.intensity += ((nightMode ? 0.42 : 2.3) - sunLight.intensity) * lightLerp;
    rimLight.intensity += ((nightMode ? 0.16 : 0.6) - rimLight.intensity) * lightLerp;
    lampLight.intensity += ((nightMode ? 52.0 : 0.0) - lampLight.intensity) * lightLerp;
    tableFloor.material.opacity += ((nightMode ? 0.68 : 0.42) - tableFloor.material.opacity) * lightLerp;

    // 2. Box thrown onto the table from off-screen upper-right with tactile settle
    if (boxState === "dropping") {
      boxThrowT = Math.min(1, boxThrowT + dt * 1.15);
      const easeOut = 1 - Math.pow(1 - boxThrowT, 3);
      const slideEase = 1 - Math.pow(1 - boxThrowT, 2.4);

      const startX = 11.5;
      const startZ = -3.6;
      const endZ = 0.04;

      boxGroup.position.x = startX * (1 - slideEase);
      boxGroup.position.z = startZ + (endZ - startZ) * slideEase;

      // Parabolic flight (0..0.72) + crisp settling bounce (0.72..1.0)
      if (boxThrowT < 0.72) {
        const u = boxThrowT / 0.72;
        boxDropY = 4.6 * Math.pow(1 - u, 2) + Math.sin(u * Math.PI) * 1.1;
      } else {
        if (!boxThrowThudPlayed) {
          boxThrowThudPlayed = true;
          camShake = 0.24;
          spawnDustBurst(0, 0.05, endZ, 24);
          try { radioAudio.playDeskThud?.(0.85); } catch {}
        }
        const b = (boxThrowT - 0.72) / 0.28;
        boxDropY = Math.sin(b * Math.PI) * 0.28 * (1 - b * 0.5);
      }
      boxGroup.position.y = Math.max(0, boxDropY);

      boxGroup.rotation.x = -0.22 * (1 - easeOut);
      boxGroup.rotation.y = -0.52 * (1 - easeOut);
      boxGroup.rotation.z = 0.24 * (1 - easeOut);

      if (boxThrowT >= 1) {
        boxGroup.position.set(0, 0, endZ);
        boxGroup.rotation.set(0, 0, 0);
        boxDropY = 0;
        boxDropVel = 0;
        boxState = "settled";
        cutterGroup.visible = true;
        setHint("Drag the box cutter across the seam (or peel the tape by hand)");
      }
    }

    // 2b. 3D Box Cutter idle rest / hover lift / discard slide
    if (cutterGroup.visible) {
      if (boxState === "discarding" || boxState === "gone" || mode === "book") {
        cutterGroup.position.x += dt * 16;
        if (cutterGroup.position.x > 11) cutterGroup.visible = false;
      } else if (cutterParked) {
        const hoverY = hoveredItem === "cutter" ? 0.16 : 0.08;
        cutterGroup.position.x += (CUTTER_REST_POS.x - cutterGroup.position.x) * Math.min(1, dt * 10);
        cutterGroup.position.y += (hoverY - cutterGroup.position.y) * Math.min(1, dt * 10);
        cutterGroup.position.z += (CUTTER_REST_POS.z - cutterGroup.position.z) * Math.min(1, dt * 10);
        cutterGroup.rotation.z += (0 - cutterGroup.rotation.z) * Math.min(1, dt * 10);
        cutterGroup.rotation.y += (CUTTER_REST_ROT_Y - cutterGroup.rotation.y) * Math.min(1, dt * 10);
      }
    }

    // 2c. Impact kraft-dust particles
    for (let i = dustParticles.length - 1; i >= 0; i--) {
      const p = dustParticles[i];
      p.age += dt;
      if (p.age >= p.life) {
        scene.remove(p.mesh);
        p.mat.dispose();
        dustParticles.splice(i, 1);
        continue;
      }
      const k = p.age / p.life;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vx *= Math.exp(-3.4 * dt);
      p.vz *= Math.exp(-3.4 * dt);
      p.vy *= Math.exp(-2.8 * dt);
      p.mesh.scale.setScalar(p.scale * (1 + k * 1.4));
      p.mat.opacity = 0.52 * (1 - k);
    }

    // 2d. 3D Foam Packing Peanuts physics (sweep off smoothly when entering book mode)
    for (let i = peanuts.length - 1; i >= 0; i--) {
      const p = peanuts[i];
      if (boxState === "discarding" || boxState === "gone" || mode === "book") {
        p.mesh.position.x += dt * 14;
        p.mesh.rotation.z -= dt * 6;
        if (p.mesh.position.x > 11.5) {
          scene.remove(p.mesh);
          peanuts.splice(i, 1);
        }
        continue;
      }
      if (!p.settled) {
        p.vy -= 11.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rx * dt;
        p.mesh.rotation.y += p.ry * dt;
        p.mesh.rotation.z += p.rz * dt;
        if (p.mesh.position.y <= 0.085) {
          p.mesh.position.y = 0.085;
          if (Math.abs(p.vy) > 0.45) {
            p.vy = -p.vy * 0.36;
          } else {
            p.vy = 0;
          }
          p.vx *= 0.78;
          p.vz *= 0.78;
          p.rx *= 0.7;
          p.ry *= 0.7;
          p.rz *= 0.7;
          if (Math.hypot(p.vx, p.vz) < 0.06 && p.vy === 0) {
            p.settled = true;
          }
        }
      }
    }

    // 3. 3D Tape peeling & flying away
    if (!tapeDetached) {
      tapePeel += (tapePeelTarget - tapePeel) * Math.min(1, dt * 18);
      const lift = hoveredItem === "tape" ? 1 : 0;
      updateTapeVertices(tapePeel, lift, tapePullZ);
    } else if (tapeMesh.visible) {
      tapeFlyVel.y -= 11 * dt;
      tapeMesh.position.addScaledVector(tapeFlyVel, dt);
      tapeMesh.rotation.z -= 3.8 * dt;
      tapeMesh.rotation.x += 1.6 * dt;
      tapeMat.opacity = Math.max(0, tapeMat.opacity - dt * 1.45);
      if (tapeMat.opacity <= 0.02) {
        tapeMesh.visible = false;
        tapeHitBox.visible = false;
      }
    }

    // 4. 3D Box flaps swinging smoothly open
    if (phase === "open") {
      flapsOpenProgress = Math.min(1, flapsOpenProgress + dt * 2.15);
      const easeOutBack = (x) => {
        const c1 = 1.15;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
      };
      const mainE = easeOutBack(flapsOpenProgress);
      const dustRaw = Math.max(0, Math.min(1, (flapsOpenProgress - 0.18) / 0.82));
      const dustE = easeOutBack(dustRaw);

      backFlapPivot.rotation.x = -2.35 * mainE;
      frontFlapPivot.rotation.x = 2.38 * mainE;
      leftDustPivot.rotation.z = 2.22 * dustE;
      rightDustPivot.rotation.z = -2.22 * dustE;
    }

    // 5. Empty 3D cardboard box sliding off table when magazine is taken
    if (boxState === "discarding") {
      boxDiscardT += dt * 1.35;
      const e = boxDiscardT * boxDiscardT;
      boxGroup.position.x = e * 12.5;
      boxGroup.position.y = Math.sin(Math.min(1, boxDiscardT) * Math.PI) * 0.45;
      boxGroup.rotation.y = e * 0.55;
      boxGroup.rotation.z = -e * 0.18;
      if (boxDiscardT >= 1.15) {
        boxState = "gone";
        boxGroup.visible = false;
      }
    }

    // 6. Subtle hover lift on items inside the open box
    if (phase === "open") {
      if (radioState === "in-box") {
        const baseY = BOX_BASE_Y + WT + 0.115;
        const targetY = hoveredItem === "radio-box" ? baseY + 0.2 : baseY;
        radioGroup.position.y += (targetY - radioGroup.position.y) * Math.min(1, dt * 10);
      }
      if (usbState === "in-box") {
        const baseY = USB_BOX_POS.y;
        const targetY = hoveredItem === "usb-box" ? baseY + 0.22 : baseY;
        usbGroup.position.y += (targetY - usbGroup.position.y) * Math.min(1, dt * 10);
      }
      if (magState === "in-box") {
        const baseY = BOX_BASE_Y + WT + 0.12;
        const targetY = hoveredItem === "magazine" ? baseY + 0.2 : baseY;
        magGroup.position.y += (targetY - magGroup.position.y) * Math.min(1, dt * 10);
      }
    }

    // 7. Parabolic physical placement arc for 3D Radio
    if (radioArc) {
      radioArc.t = Math.min(1, radioArc.t + dt / radioArc.dur);
      const u = radioArc.t;
      const ease = 1 - Math.pow(1 - u, 3);
      radioGroup.position.lerpVectors(radioArc.startPos, radioArc.endPos, ease);
      radioGroup.position.y += Math.sin(u * Math.PI) * (radioArc.peakY - radioArc.startPos.y * (1 - u));
      radioGroup.rotation.y = THREE.MathUtils.lerp(radioArc.startRotY, radioArc.endRotY, ease);
      radioGroup.scale.setScalar(THREE.MathUtils.lerp(radioArc.startScale, radioArc.endScale, ease));

      if (u >= 1) {
        radioGroup.position.copy(radioArc.endPos);
        radioGroup.rotation.y = radioArc.endRotY;
        radioGroup.scale.setScalar(radioArc.endScale);
        radioContactShadow.visible = true;
        radioArc = null;
        radioState = "on-desk";
        radioAudio.playDeskThump(true);
        syncRadioVisuals();
        if (mode === "unbox" && magState === "in-box") {
          setHint(
            radioVisited
              ? "Drag the pen drive anywhere, or open your magazine"
              : "Click the 3D radio first to check it out!"
          );
        }
        if (mode === "book" && radioHitEl) {
          radioHitEl.hidden = false;
        }
      }
    }

    // 7b. Parabolic physical placement arc for 3D Pen Drive
    if (usbArc) {
      usbArc.t = Math.min(1, usbArc.t + dt / usbArc.dur);
      const u = usbArc.t;
      const ease = 1 - Math.pow(1 - u, 3);
      usbGroup.position.lerpVectors(usbArc.startPos, usbArc.endPos, ease);
      usbGroup.position.y += Math.sin(u * Math.PI) * (usbArc.peakY - usbArc.startPos.y * (1 - u));
      usbGroup.rotation.y = THREE.MathUtils.lerp(usbArc.startRotY, usbArc.endRotY, ease);
      usbGroup.scale.setScalar(THREE.MathUtils.lerp(usbArc.startScale, usbArc.endScale, ease));

      if (u >= 1) {
        usbGroup.position.copy(usbArc.endPos);
        usbGroup.rotation.y = usbArc.endRotY;
        usbGroup.scale.setScalar(usbArc.endScale);
        usbContactShadow.visible = true;
        usbArc = null;
        usbState = "on-desk";
        radioAudio.playDeskThump(false);
        if (mode === "unbox" && magState === "in-box") {
          setHint(
            radioVisited
              ? "Drag the pen drive anywhere · Click it after flipping to save PDF"
              : "Click the 3D radio first before opening your magazine"
          );
        }
        if (mode === "book" && usbHitEl) {
          usbHitEl.hidden = false;
        }
      }
    }

    // 8. Parabolic physical placement arc for 3D Magazine -> Seamless LeafThrough Handoff
    if (magArc) {
      magArc.t = Math.min(1, magArc.t + dt / magArc.dur);
      const u = magArc.t;
      const ease = 1 - Math.pow(1 - u, 3);
      magGroup.position.lerpVectors(magArc.startPos, magArc.endPos, ease);
      magGroup.position.y += Math.sin(u * Math.PI) * (magArc.peakY - magArc.startPos.y * (1 - u));
      magGroup.rotation.y = THREE.MathUtils.lerp(magArc.startRotY, magArc.endRotY, ease);
      magGroup.scale.setScalar(THREE.MathUtils.lerp(magArc.startScale, magArc.endScale, ease));

      if (u >= 1) {
        magGroup.position.copy(magArc.endPos);
        magGroup.rotation.y = 0;
        magGroup.scale.setScalar(magArc.endScale);
        magContactShadow.visible = true;
        magArc = null;
        magState = "handed-off";
        magLandedAt = nowMs;
        radioAudio.playDeskThump(false);

        // Return camera to flat grounded overhead reading view & hand off to LeafThrough
        mode = "book";
        stageEl.dataset.mode = "book";
        camPosTarget.copy(DESK_CAM_POS);
        camLookTarget.copy(DESK_CAM_LOOK);
        if (!radioVisited && !usbStatusText) {
          showTempUsbHint("Click the radio anytime to check out the music — or drag it anywhere on the mat", 4800);
        } else {
          setHint(usbStatusText || "");
        }
        if (radioHitEl && radioState === "on-desk") radioHitEl.hidden = false;
        if (usbHitEl && usbState === "on-desk") usbHitEl.hidden = false;
        if (onMagazineReady) onMagazineReady();
      }
    }

    // Hide static 3D magazine shortly after LeafThrough mounts cleanly over the landing spot
    if (magState === "handed-off" && magGroup.visible && nowMs - magLandedAt > 260) {
      magGroup.visible = false;
    }

    // 9. Landing target outlines on cutting mat
    const restDesk = getRadioDeskPlacement();
    radioLandingGuide.position.set(restDesk.pos.x, 0, restDesk.pos.z);
    radioLandingGuide.rotation.y = restDesk.rotY;
    const showRadioGuide = phase === "open" && (radioState === "in-box" || radioState === "dragging");
    radioLandingGuide.userData.mat.opacity +=
      ((showRadioGuide ? 0.55 + Math.sin(t * 3.5) * 0.18 : 0) - radioLandingGuide.userData.mat.opacity) *
      Math.min(1, dt * 8);

    const showMagGuide = phase === "open" && magState === "dragging";
    magLandingGuide.userData.mat.opacity +=
      ((showMagGuide ? 0.65 + Math.sin(t * 4) * 0.18 : 0) - magLandingGuide.userData.mat.opacity) *
      Math.min(1, dt * 8);

    // 10. 3D Radio physical animations (telescopic antenna, physical button travel, FM needle, VU meter)
    const targetAntenna = radioState === "on-desk" || radioState === "placing" ? 1.0 : 0.16;
    antennaExtension += (targetAntenna - antennaExtension) * Math.min(1, dt * 6);
    antennaPivot.scale.set(1, antennaExtension, 1);

    Object.entries(radioButtons).forEach(([key, btn]) => {
      if (btn.springBackAt && nowMs >= btn.springBackAt) {
        btn.targetPress = 0;
        btn.springBackAt = 0;
      }
      btn.currentPress += (btn.targetPress - btn.currentPress) * Math.min(1, dt * 18);
      btn.mesh.position.y = btn.restY - btn.currentPress;

      const isHov = mode === "radio-zoom" && hoveredKey === key;
      btn.topMat.emissiveIntensity += ((isHov ? 0.22 : 0) - btn.topMat.emissiveIntensity) * Math.min(1, dt * 14);
    });

    // Smooth rotary dial & chrome toggle switch physics
    volKnob.rotation.z += (volKnobAngle - volKnob.rotation.z) * Math.min(1, dt * 12);
    toneKnob.rotation.z += (toneKnobAngle - toneKnob.rotation.z) * Math.min(1, dt * 12);
    tuneKnob.rotation.z += (tuneKnobAngle - tuneKnob.rotation.z) * Math.min(1, dt * 12);
    powerSwitchPivot.rotation.x += (powerSwitchAngle - powerSwitchPivot.rotation.x) * Math.min(1, dt * 16);
    bassSwitchPivot.rotation.x += (bassSwitchAngle - bassSwitchPivot.rotation.x) * Math.min(1, dt * 16);

    // Smooth red FM tuning needle sliding strictly across left 68% FM rail (88..108 MHz)
    const st = radioAudio.currentStation;
    const targetNeedleX = 0.09144 + tuneNeedleNorm * 0.463125;
    needleMesh.position.x += (targetNeedleX - needleMesh.position.x) * Math.min(1, dt * 10);

    // Live bouncing physical 3D Analog VU Meter Needle driven by audio beat energy
    const vuEnergy = radioAudio.getVuLevel();
    const vuTargetAngle = 0.66 - vuEnergy * 1.18; // +0.66 rad (-20 dB left) -> -0.52 rad (+3 dB red zone)
    vuNeedleAngle += (vuTargetAngle - vuNeedleAngle) * Math.min(1, dt * 14);
    vuNeedlePivot.rotation.z = vuNeedleAngle;

    // Warm glowing amber dual gauge + jewel LED + subtle woofer cone motion (ZERO cabinet shake!)
    const audible = radioAudio.isPlaying && !radioAudio.isMuted;
    if (audible) {
      const beat = Math.abs(Math.sin(t * (Math.PI / (st.bpmMs / 1000))));
      speakerCone.position.z = 0.44 + beat * 0.005;
      dustCap.position.z = 0.445 + beat * 0.005;
      const nightBoost = nightMode ? 0.44 : 0;
      dialMat.emissiveIntensity += (0.68 + nightBoost + beat * 0.1 - dialMat.emissiveIntensity) * Math.min(1, dt * 10);
      ledMat.emissive.setHex(0x4ade80);
      ledMat.emissiveIntensity += ((nightMode ? 2.45 : 1.85) - ledMat.emissiveIntensity) * Math.min(1, dt * 10);
    } else {
      speakerCone.position.z += (0.44 - speakerCone.position.z) * Math.min(1, dt * 10);
      dustCap.position.z += (0.445 - dustCap.position.z) * Math.min(1, dt * 10);
      const nightIdleBoost = nightMode ? 0.34 : 0;
      dialMat.emissiveIntensity += ((radioAudio.isPlaying ? 0.3 : 0.12) + nightIdleBoost - dialMat.emissiveIntensity) * Math.min(1, dt * 8);
      ledMat.emissive.setHex(radioAudio.isPlaying ? 0xf59e0b : 0x4ade80);
      ledMat.emissiveIntensity += ((radioAudio.isPlaying ? 0.85 : 0.06) - ledMat.emissiveIntensity) * Math.min(1, dt * 8);
    }

    // Video-game-style 3D selectable highlight directly on the radio model
    const wantsHighlight =
      mode !== "radio-zoom" &&
      (radioHitHovered ||
        Boolean(deskRadioDrag) ||
        hoveredItem === "radio-box" ||
        hoveredItem === "radio-desk" ||
        (hoveredItem === "magazine" && !radioVisited) ||
        (activeDrag && activeDrag.type === "radio"));
    const needsRadioFirst = phase === "open" && mode === "unbox" && !radioVisited;
    const targetHighlight = wantsHighlight
      ? 1
      : needsRadioFirst
        ? 0.42 + 0.45 * (0.5 + 0.5 * Math.sin(t * 4.2))
        : 0;
    radioHighlightLevel += (targetHighlight - radioHighlightLevel) * Math.min(1, dt * 14);
    cabinetOutlineMat.opacity = radioHighlightLevel * 0.88;
    if (woodMat.emissive) {
      woodMat.emissive.setHex(0xffe6a3);
      woodMat.emissiveIntensity = radioHighlightLevel * 0.14;
    }

    // Video-game-style 3D selectable highlight on the unbranded pen drive (no LED dot)
    const wantsUsbHighlight =
      usbState !== "gone" &&
      usbExportPhase === "idle" &&
      mode !== "radio-zoom" &&
      (usbHitHovered ||
        Boolean(deskUsbDrag) ||
        hoveredItem === "usb-box" ||
        hoveredItem === "usb-desk" ||
        (activeDrag && activeDrag.type === "usb"));
    usbHighlightLevel += ((wantsUsbHighlight ? 1 : 0) - usbHighlightLevel) * Math.min(1, dt * 14);
    usbOutlineMat.opacity = usbHighlightLevel * 0.88;

    // Gentle refusal wobble when clicked before finishing flipping through the booklet
    if (usbWobbleT > 0 && usbExportPhase === "idle") {
      usbWobbleT = Math.max(0, usbWobbleT - dt);
      const decay = usbWobbleT / 0.36;
      usbGroup.rotation.z = Math.sin(usbWobbleT * 48) * 0.14 * decay;
      if (usbWobbleT <= 0) usbGroup.rotation.z = 0;
    }

    // Magic center USB port appear -> plug-in -> hold -> wipe into nothing sequence
    if (usbExportPhase === "appear") {
      usbExportT = Math.min(1, usbExportT + dt / 0.56);
      const u = usbExportT;
      const easeOutBack = (x) => {
        const c1 = 1.45;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
      };
      const ease = 1 - Math.pow(1 - u, 3);
      const portScale = Math.max(0.01, easeOutBack(u));

      usbPortGroup.scale.setScalar(portScale);
      usbPortGroup.position.set(USB_PORT_CENTER.x, -0.18 * (1 - ease), USB_PORT_CENTER.z);

      // Align pen drive cleanly to the left of the port opening pointing +X into the socket
      const alignPos = new THREE.Vector3(-1.12, 0.02, USB_PORT_CENTER.z);
      usbGroup.position.lerpVectors(usbExportStartPos, alignPos, ease);
      usbGroup.position.y += Math.sin(u * Math.PI) * 0.85;
      usbGroup.rotation.y = THREE.MathUtils.lerp(usbExportStartRotY, 0, ease);
      usbGroup.rotation.z = 0;
      usbGroup.scale.setScalar(THREE.MathUtils.lerp(usbExportStartScale, 1.18, ease));

      if (u >= 1) {
        usbPortGroup.scale.setScalar(1);
        usbPortGroup.position.copy(USB_PORT_CENTER);
        usbGroup.position.set(-1.12, 0.02, USB_PORT_CENTER.z);
        usbGroup.rotation.set(0, 0, 0);
        usbGroup.scale.setScalar(1.18);
        usbExportPhase = "plug";
        usbExportT = 0;
      }
    } else if (usbExportPhase === "plug") {
      usbExportT = Math.min(1, usbExportT + dt / 0.42);
      const u = usbExportT;
      const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      usbGroup.position.x = THREE.MathUtils.lerp(-1.12, -0.58, ease);
      usbGroup.position.y = THREE.MathUtils.lerp(0.02, 0.01, ease);

      if (u >= 1) {
        usbGroup.position.x = -0.58;
        usbGroup.position.y = 0.01;
        radioAudio.playDeskThump(false);
        radioAudio.playButtonClick(true);
        usbExportPhase = "hold";
        usbExportT = 0;

        // Kick off actual booklet PDF generation & download right as the USB seats!
        if (typeof onUsbClick === "function") {
          Promise.resolve(onUsbClick())
            .then((ok) => { usbExportResult = Boolean(ok); })
            .catch(() => { usbExportResult = false; });
        } else {
          usbExportResult = true;
        }
      }
    } else if (usbExportPhase === "hold") {
      usbExportT += dt;
      if (usbExportResult === true && usbExportT >= 3.0) {
        usbExportPhase = "wipe";
        usbExportT = 0;
      } else if (usbExportResult === false && usbExportT >= 0.35) {
        // Download failed: gracefully abort wipe and restore USB on desk so user can retry
        usbPortGroup.visible = false;
        usbWipePlane.constant = 10;
        usbClipMats.forEach((m) => { m.opacity = 1; });
        usbGroup.position.copy(usbExportStartPos);
        usbGroup.rotation.set(0, usbExportStartRotY, 0);
        usbGroup.scale.setScalar(usbExportStartScale);
        usbExportPhase = "idle";
        mode = magState === "handed-off" ? "book" : "unbox";
        stageEl.dataset.mode = mode;
        if (typeof onUsbExportStateChange === "function") onUsbExportStateChange(false);
        if (mode === "book") {
          if (radioHitEl && radioState === "on-desk") radioHitEl.hidden = false;
          if (usbHitEl && usbState === "on-desk") usbHitEl.hidden = false;
        }
      }
    } else if (usbExportPhase === "wipe") {
      usbExportT = Math.min(1, usbExportT + dt / 0.62);
      const u = usbExportT;
      const ease = 1 - Math.pow(1 - u, 2.2);
      // Sweep clipping plane across both plugged-in pen drive & magic port so they wipe into nothing
      usbWipePlane.constant = THREE.MathUtils.lerp(1.45, -1.65, ease);
      const fade = Math.max(0, 1 - u * 1.15);
      usbClipMats.forEach((m) => { m.opacity = fade; });
      usbContactShadow.material.opacity = 0.44 * fade;
      usbPortContactShadow.material.opacity = 0.5 * fade;

      if (u >= 1) {
        usbExportPhase = "done";
        usbState = "gone";
        usbGroup.visible = false;
        usbPortGroup.visible = false;
        usbWipePlane.constant = 10;
        mode = magState === "handed-off" ? "book" : "unbox";
        stageEl.dataset.mode = mode;
        if (typeof onUsbExportStateChange === "function") onUsbExportStateChange(false);
        if (mode === "book") {
          if (radioHitEl && radioState === "on-desk") radioHitEl.hidden = false;
        }
        if (usbHitEl) usbHitEl.hidden = true;
      }
    }

    // Keep book-mode clickable/draggable hotspots aligned with 3D screen rects
    syncRadioHitOverlay();
    syncUsbHitOverlay();

    renderer.render(scene, camera);
    if (!sceneReadyFired) {
      warmupFrames += 1;
      if (warmupFrames >= 2) {
        sceneReadyFired = true;
        if (typeof onSceneReady === "function") onSceneReady();
      }
    }
    rafId = window.requestAnimationFrame(animate);
  }
  let warmupFrames = 0;
  let sceneReadyFired = false;
  try {
    renderer.compile(scene, camera);
  } catch {
    // Fallback cleanly if compile isn't supported
  }
  animate();

  // ---- Public API for app.js ----
  return {
    startThrow() {
      if (boxState === "waiting") {
        boxThrowT = 0;
        boxThrowThudPlayed = false;
        boxDropY = 4.6;
        boxDropVel = 0;
        boxGroup.position.set(11.5, 4.6, -3.6);
        boxGroup.rotation.set(-0.22, -0.52, 0.24);
        boxState = "dropping";
      }
    },

    skipToBook() {
      // Used if Mit switches friends mid-unboxing: neatly places radio & pen drive & hides box
      exitRadioZoom();
      boxState = "gone";
      boxGroup.visible = false;
      cutterGroup.visible = false;
      clearPeanuts();
      tapeMesh.visible = false;
      magGroup.visible = false;
      magState = "handed-off";
      phase = "open";

      if (radioState !== "on-desk") {
        reparentToScene(radioGroup);
        const rest = getRadioDeskPlacement();
        radioGroup.position.copy(rest.pos);
        radioGroup.rotation.set(0, rest.rotY, 0);
        radioGroup.scale.setScalar(rest.scale);
        radioContactShadow.visible = true;
        radioState = "on-desk";
        antennaExtension = 1.0;
      }

      if (usbState !== "on-desk") {
        // Restore USB cleanly if switching to another member's booklet
        reparentToScene(usbGroup);
        const usbRest = getUsbDeskPlacement();
        usbGroup.position.copy(usbRest.pos);
        usbGroup.rotation.set(0, usbRest.rotY, 0);
        usbGroup.scale.setScalar(usbRest.scale);
        usbWipePlane.constant = 10;
        usbClipMats.forEach((m) => { m.opacity = 1; });
        usbContactShadow.material.opacity = 0.44;
        usbPortContactShadow.material.opacity = 0.5;
        usbGroup.visible = true;
        usbPortGroup.visible = false;
        usbExportPhase = "idle";
        usbContactShadow.visible = true;
        usbState = "on-desk";
      }

      mode = "book";
      stageEl.dataset.mode = "book";
      camPosTarget.copy(DESK_CAM_POS);
      camLookTarget.copy(DESK_CAM_LOOK);
      setHint(usbStatusText || "");
      syncRadioVisuals();
      if (radioHitEl) radioHitEl.hidden = false;
      if (usbHitEl) usbHitEl.hidden = false;
    },

    setUsbReady(ready) {
      usbReady = Boolean(ready);
    },

    setUsbSaving(saving, message = "", clearAfterMs = 0) {
      usbSaving = Boolean(saving);
      if (usbHitEl) usbHitEl.classList.toggle("is-saving", usbSaving);
      showTempUsbHint(message, clearAfterMs);
    },

    setNightMode(enabled) {
      nightMode = Boolean(enabled);
    },

    applySignatureStamp(sigCanvas) {
      if (!sigCanvas || !backFlapTopMat?.map?.image) return;
      const flapCanvas = backFlapTopMat.map.image;
      const fctx = flapCanvas.getContext("2d");
      if (!fctx) return;
      fctx.save();
      // Stamp the member's drawn signature cleanly onto the lower-right of the shipping label
      fctx.globalAlpha = 0.88;
      fctx.drawImage(sigCanvas, flapCanvas.width * 0.56, flapCanvas.height * 0.62, flapCanvas.width * 0.34, flapCanvas.height * 0.24);
      fctx.strokeStyle = "#b9322c";
      fctx.lineWidth = 4;
      fctx.translate(flapCanvas.width * 0.78, flapCanvas.height * 0.36);
      fctx.rotate(-0.14);
      fctx.strokeRect(-72, -22, 144, 44);
      fctx.fillStyle = "#b9322c";
      fctx.font = '800 20px "JetBrains Mono", monospace';
      fctx.textAlign = "center";
      fctx.textBaseline = "middle";
      fctx.fillText("SIGNED", 0, 1);
      fctx.restore();
      backFlapTopMat.map.needsUpdate = true;
    },

    exitZoom() {
      exitRadioZoom();
    },

    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (usbStatusClearTimer) window.clearTimeout(usbStatusClearTimer);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("wheel", onWheel);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    },
  };
}
