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
import { CONFIG } from "../data/members.js?v=20";
import { RADIO_STATIONS } from "./radioAudio.js?v=20";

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
  ctx.fillText("CONTAINS: 1x RADIO · 1x JOURNAL", 0, 32);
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
  grad.addColorStop(0, "#6e4224");
  grad.addColorStop(0.5, "#5a331a");
  grad.addColorStop(1, "#4a2914");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.06) * 10;
    ctx.fillStyle = y % 6 === 0 ? "rgba(24, 11, 4, 0.16)" : "rgba(148, 96, 52, 0.08)";
    ctx.fillRect(0, y + wave * 0.12, 512, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDialTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 224;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 0, 224);
  grad.addColorStop(0, "#24272d");
  grad.addColorStop(1, "#181b20");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 224);

  // Subtle warm inner glow line
  ctx.strokeStyle = "rgba(255, 206, 128, 0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, 492, 204);

  ctx.fillStyle = "#f7d494";
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("LE DORPS FM", 28, 48);

  ctx.fillStyle = "rgba(247, 212, 148, 0.72)";
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.fillText("STEREO · MHz", 484, 48);

  // Frequency scale rail
  ctx.strokeStyle = "rgba(255, 226, 172, 0.78)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(30, 118);
  ctx.lineTo(482, 118);
  ctx.stroke();

  const freqs = ["88", "92", "96", "100", "104", "108"];
  ctx.textAlign = "center";
  for (let i = 0; i <= 25; i++) {
    const x = 34 + (i / 25) * 444;
    const major = i % 5 === 0;
    ctx.strokeStyle = major ? "#ffe5b2" : "rgba(255, 226, 172, 0.48)";
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, major ? 92 : 104);
    ctx.lineTo(x, 128);
    ctx.stroke();

    if (major) {
      ctx.fillStyle = "#ffe6b8";
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(freqs[i / 5], x, 160);
    }
  }

  // Highlight our 3 preset stations as tiny warm dots along the bottom
  ctx.fillStyle = "#fb923c";
  RADIO_STATIONS.forEach((st) => {
    const sx = 34 + st.needleNorm * 444;
    ctx.beginPath();
    ctx.arc(sx, 192, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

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
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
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

function makeRadioLegendTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#5c351b";
  ctx.fillRect(0, 0, 512, 64);

  ctx.fillStyle = "rgba(246, 224, 186, 0.92)";
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PLAY", 132, 34);
  ctx.fillText("TUNE", 296, 34);
  ctx.fillText("STOP", 424, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMagazineCoverTexture(member) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 690;
  const ctx = c.getContext("2d");

  const drawCover = (img) => {
    if (img) {
      ctx.drawImage(img, 0, 0, 512, 690);
    } else {
      ctx.fillStyle = "#192744";
      ctx.fillRect(0, 0, 512, 690);
    }

    const spine = ctx.createLinearGradient(0, 0, 38, 0);
    spine.addColorStop(0, "rgba(0,0,0,0.5)");
    spine.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = spine;
    ctx.fillRect(0, 0, 38, 690);

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(235, 206, 134, 0.92)";
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText("LE DORPS SERVER", 256, 82);

    const gold = ctx.createLinearGradient(0, 96, 0, 136);
    gold.addColorStop(0, "#fff2cc");
    gold.addColorStop(0.55, "#e4bf6b");
    gold.addColorStop(1, "#b88e3a");
    ctx.fillStyle = gold;
    ctx.font = '800 32px "Inter", sans-serif';
    ctx.fillText("DORPS WRAPPED 26", 256, 124);

    ctx.fillStyle = "#f4dc9e";
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(member.name.toUpperCase(), 256, 600);

    ctx.fillStyle = "rgba(235, 206, 134, 0.65)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(`EDITION ${CONFIG.year}`, 256, 624);
  };

  drawCover(null);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    drawCover(img);
    tex.needsUpdate = true;
  };
  img.src = "./assets/book-cover.jpg?v=20";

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
  radioZoomHudEl,
  muteBtnEl,
  member,
  radioAudio,
  onMagazineReady,
  onCameraZoomChange,
}) {
  const nick = member.nickname || member.name;

  stageEl.innerHTML = `
    <div class="desk-3d-wrap" id="desk-3d-wrap"></div>
    <div class="unbox-hint-pill" id="unbox-hint">Drag or click the 3D packing tape to peel it open</div>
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
  hostEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 60);
  const camPosCurrent = new THREE.Vector3(0, 8.6, 6.2);
  const camLookCurrent = new THREE.Vector3(0, 0.5, 0.15);
  const camPosTarget = new THREE.Vector3(0, 7.55, 5.25);
  const camLookTarget = new THREE.Vector3(0, 0.45, 0.1);
  camera.position.copy(camPosCurrent);
  camera.lookAt(camLookCurrent);

  // ---- Studio Desk Lighting + Contact Shadows ----
  scene.add(new THREE.HemisphereLight(0xfff7ea, 0x1e3828, 1.3));

  const sunLight = new THREE.DirectionalLight(0xffeed6, 2.25);
  sunLight.position.set(-5.5, 11.5, 6.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 28;
  sunLight.shadow.camera.left = -9;
  sunLight.shadow.camera.right = 9;
  sunLight.shadow.camera.top = 7;
  sunLight.shadow.camera.bottom = -7;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.radius = 3.5;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xbbe0ff, 0.65);
  rimLight.position.set(6, 4.5, -5);
  scene.add(rimLight);

  // Transparent shadow-catching table floor at y = 0 (sits right on the cutting mat)
  const tableFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.ShadowMaterial({ opacity: 0.34 })
  );
  tableFloor.rotation.x = -Math.PI / 2;
  tableFloor.position.y = 0;
  tableFloor.receiveShadow = true;
  scene.add(tableFloor);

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

  const radioLandingGuide = makeLandingGuide(2.15, 1.35, "PLACE RADIO");
  scene.add(radioLandingGuide);

  const magLandingGuide = makeLandingGuide(2.65, 3.55, "PLACE MAGAZINE");
  magLandingGuide.position.set(0, 0, 0.12);
  scene.add(magLandingGuide);

  // ============================================================================
  // 1. REAL 3D CARDBOARD PARCEL BOX + 4 HINGED FLAPS + 3D VERTEX-PEELING TAPE
  // ============================================================================

  const BW = 4.3;
  const BH = 1.62;
  const BD = 3.05;
  const WT = 0.085;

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
  boxGroup.position.set(0, 2.2, 0.05); // Drops gently onto y = 0 at start
  scene.add(boxGroup);

  const addBoxWall = (w, h, d, x, y, z, mats) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    boxGroup.add(m);
    return m;
  };

  // Bottom slab & 4 outer/inner walls
  addBoxWall(BW, WT, BD, 0, WT / 2, 0, [edgeMat, edgeMat, innerMat, outerMat, edgeMat, edgeMat]);
  addBoxWall(WT, BH, BD, -BW / 2 + WT / 2, BH / 2, 0, [innerMat, outerMat, edgeMat, edgeMat, outerMat, outerMat]);
  addBoxWall(WT, BH, BD, +BW / 2 - WT / 2, BH / 2, 0, [outerMat, innerMat, edgeMat, edgeMat, outerMat, outerMat]);
  addBoxWall(BW - WT * 2, BH, WT, 0, BH / 2, -BD / 2 + WT / 2, [edgeMat, edgeMat, edgeMat, edgeMat, innerMat, outerMat]);
  addBoxWall(BW - WT * 2, BH, WT, 0, BH / 2, +BD / 2 - WT / 2, [edgeMat, edgeMat, edgeMat, edgeMat, outerMat, innerMat]);

  // Crinkled kraft packing paper bed inside the bottom of the box
  const tissueGeo = new THREE.PlaneGeometry(BW - 0.24, BD - 0.24, 14, 10);
  tissueGeo.rotateX(-Math.PI / 2);
  const tPos = tissueGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const px = tPos.getX(i);
    const pz = tPos.getZ(i);
    tPos.setY(i, Math.sin(px * 3.1 + pz * 2.4) * 0.045 + Math.cos(px * 5.2 - pz * 4.1) * 0.025);
  }
  tissueGeo.computeVertexNormals();
  const tissueMesh = new THREE.Mesh(
    tissueGeo,
    new THREE.MeshStandardMaterial({ color: 0xe4d4b7, roughness: 0.96, side: THREE.DoubleSide })
  );
  tissueMesh.position.set(0, 0.14, 0);
  tissueMesh.receiveShadow = true;
  boxGroup.add(tissueMesh);

  // Left & Right inner dust flaps
  const dustFlapW = 1.38;
  const dustFlapD = BD - 0.22;
  const leftDustPivot = new THREE.Group();
  leftDustPivot.position.set(-BW / 2 + WT / 2, BH - 0.03, 0);
  const leftDustMesh = new THREE.Mesh(
    new THREE.BoxGeometry(dustFlapW, 0.048, dustFlapD),
    [edgeMat, edgeMat, outerMat, innerMat, edgeMat, edgeMat]
  );
  leftDustMesh.position.set(dustFlapW / 2, 0, 0);
  leftDustMesh.castShadow = true;
  leftDustMesh.receiveShadow = true;
  leftDustPivot.add(leftDustMesh);
  boxGroup.add(leftDustPivot);

  const rightDustPivot = new THREE.Group();
  rightDustPivot.position.set(BW / 2 - WT / 2, BH - 0.03, 0);
  const rightDustMesh = new THREE.Mesh(
    new THREE.BoxGeometry(dustFlapW, 0.048, dustFlapD),
    [edgeMat, edgeMat, outerMat, innerMat, edgeMat, edgeMat]
  );
  rightDustMesh.position.set(-dustFlapW / 2, 0, 0);
  rightDustMesh.castShadow = true;
  rightDustMesh.receiveShadow = true;
  rightDustPivot.add(rightDustMesh);
  boxGroup.add(rightDustPivot);

  // Back & Front main top flaps (meeting cleanly along z = 0)
  const mainFlapD = BD / 2 - 0.02;
  const backFlapPivot = new THREE.Group();
  backFlapPivot.position.set(0, BH + 0.025, -BD / 2 + WT / 2);
  const backFlapMesh = new THREE.Mesh(
    new THREE.BoxGeometry(BW, 0.056, mainFlapD),
    [edgeMat, edgeMat, backFlapTopMat, innerMat, edgeMat, edgeMat]
  );
  backFlapMesh.position.set(0, 0, mainFlapD / 2);
  backFlapMesh.castShadow = true;
  backFlapMesh.receiveShadow = true;
  backFlapPivot.add(backFlapMesh);
  boxGroup.add(backFlapPivot);

  const frontFlapPivot = new THREE.Group();
  frontFlapPivot.position.set(0, BH + 0.025, BD / 2 - WT / 2);
  const frontFlapMesh = new THREE.Mesh(
    new THREE.BoxGeometry(BW, 0.056, mainFlapD),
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

  // Generous invisible collider along the tape seam so grabbing/clicking is effortless
  const tapeHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(BW + 0.5, 0.45, 0.95),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  tapeHitBox.position.set(0, BH + 0.08, 0);
  tapeHitBox.userData.interact = "tape";
  boxGroup.add(tapeHitBox);

  function updateTapeVertices(peelProgress, hoverLift = 0) {
    const pos = tapeGeo.attributes.position;
    const peelS = peelProgress * (TAPE_LEN - 0.1);
    const topY = BH + 0.064;
    const leftX = -BW / 2 - 0.018;
    const rightX = BW / 2 + 0.018;

    // Position of the peel crease point along the box path
    const getPathPoint = (s) => {
      if (s < TAPE_SIDE) {
        const down = TAPE_SIDE - s;
        const tabLift = s < 0.18 ? (1 - s / 0.18) * (0.08 + hoverLift * 0.14) : 0;
        return { x: leftX - tabLift, y: topY - down + tabLift * 0.35 };
      }
      if (s <= TAPE_SIDE + BW) {
        return { x: -BW / 2 + (s - TAPE_SIDE), y: topY };
      }
      const down = s - (TAPE_SIDE + BW);
      return { x: rightX, y: topY - down };
    };

    const hinge = getPathPoint(peelS);
    const curlR = 0.24;

    for (let iz = 0; iz <= TAPE_SEGS_Z; iz++) {
      const z = (iz / TAPE_SEGS_Z - 0.5) * TAPE_W;
      for (let ix = 0; ix <= TAPE_SEGS_X; ix++) {
        const idx = iz * (TAPE_SEGS_X + 1) + ix;
        const s = (ix / TAPE_SEGS_X) * TAPE_LEN;

        if (s >= peelS) {
          const pt = getPathPoint(s);
          pos.setXYZ(idx, pt.x, pt.y, z);
        } else {
          // Real 3D cylindrical spiral curl peeling backward off the cardboard!
          const d = peelS - s;
          const a = d / curlR;
          const lift = Math.min(d * 0.42, 1.35);
          const cx = hinge.x + d * 0.08 - curlR * Math.sin(a) * Math.exp(-d * 0.18);
          const cy = hinge.y + lift + curlR * (1 - Math.cos(a)) * 0.72;
          const cz = z + Math.sin(a * 0.5) * 0.04;
          pos.setXYZ(idx, cx, cy, cz);
        }
      }
    }
    pos.needsUpdate = true;
    tapeGeo.computeVertexNormals();
  }
  updateTapeVertices(0, 0);

  // ============================================================================
  // 2. REAL 3D RETRO DESK RADIO WITH PHYSICALLY CLICKABLE 3D BUTTONS & KNOBS
  // ============================================================================

  const radioGroup = new THREE.Group();
  const radioBodyPivot = new THREE.Group();
  radioGroup.add(radioBodyPivot);

  const woodMat = new THREE.MeshStandardMaterial({ map: makeWoodTexture(), roughness: 0.52, metalness: 0.08 });
  const creamFaceMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.38, metalness: 0.08 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9dfe8, roughness: 0.2, metalness: 0.9 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.58, metalness: 0.42 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x18191d, roughness: 0.9, metalness: 0.05 });

  // Four rubber feet so bottom rests flush at y = 0
  [
    [-0.74, 0.03, -0.26],
    [0.74, 0.03, -0.26],
    [-0.74, 0.03, 0.26],
    [0.74, 0.03, 0.26],
  ].forEach(([fx, fy, fz]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 16), rubberMat);
    foot.position.set(fx, fy, fz);
    foot.castShadow = true;
    radioBodyPivot.add(foot);
  });

  // Walnut wooden cabinet body (center y = 0.62, top y = 1.18)
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.12, 0.78), woodMat);
  cabinet.position.set(0, 0.62, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  radioBodyPivot.add(cabinet);

  // Recessed walnut front bezel frame bars for authentic depth
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.075, 0.08), woodMat);
  frameTop.position.set(0, 1.142, 0.41);
  radioBodyPivot.add(frameTop);
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.075, 0.08), woodMat);
  frameBot.position.set(0, 0.098, 0.41);
  radioBodyPivot.add(frameBot);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.12, 0.08), woodMat);
  frameL.position.set(-0.912, 0.62, 0.41);
  radioBodyPivot.add(frameL);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.12, 0.08), woodMat);
  frameR.position.set(0.912, 0.62, 0.41);
  radioBodyPivot.add(frameR);

  // Cream aluminum front faceplate
  const faceplate = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.98, 0.04), creamFaceMat);
  faceplate.position.set(0, 0.62, 0.39);
  faceplate.receiveShadow = true;
  radioBodyPivot.add(faceplate);

  // Left speaker cloth + pulsing woofer cone + horizontal chrome louvers
  const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.03), darkMetalMat);
  grilleBack.position.set(-0.43, 0.62, 0.405);
  radioBodyPivot.add(grilleBack);

  const speakerCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.12, 0.04, 24),
    new THREE.MeshStandardMaterial({ color: 0x35312c, roughness: 0.72, metalness: 0.15 })
  );
  speakerCone.rotation.x = Math.PI / 2;
  speakerCone.position.set(-0.43, 0.62, 0.418);
  radioBodyPivot.add(speakerCone);

  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.028, 0.025), chromeMat);
    slat.position.set(-0.43, 0.62 + i * 0.098, 0.428);
    radioBodyPivot.add(slat);
  }

  // Illuminated FM Glass Tuning Dial (upper right)
  const dialTex = makeDialTexture();
  const dialMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    emissive: 0xffa63d,
    emissiveMap: dialTex,
    emissiveIntensity: 0.12,
    roughness: 0.28,
    metalness: 0.05,
  });
  const dialPlate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.03), dialMat);
  dialPlate.position.set(0.42, 0.84, 0.408);
  radioBodyPivot.add(dialPlate);

  // Moving red FM needle (aligned strictly across the MHz tick rail, clear of header text)
  const needleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.145, 0.025),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.35 })
  );
  needleMesh.position.set(0.42, 0.815, 0.428);
  radioBodyPivot.add(needleMesh);

  // Subtle glossy glass window over dial
  const dialGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.34),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.1,
    })
  );
  dialGlass.position.set(0.42, 0.84, 0.442);
  radioBodyPivot.add(dialGlass);

  // Green/Amber Power LED
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x26382b,
    emissive: 0x4ade80,
    emissiveIntensity: 0.05,
    roughness: 0.25,
  });
  const ledMesh = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), ledMat);
  ledMesh.position.set(0.76, 1.045, 0.415);
  radioBodyPivot.add(ledMesh);

  // Two Physical Clickable Rotary Knobs (Volume/Mute & Tune)
  function buildRotaryKnob(x, y, actionName) {
    const g = new THREE.Group();
    g.position.set(x, y, 0.42);
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.145, 0.11, 24), darkMetalMat);
    outer.rotation.x = Math.PI / 2;
    outer.castShadow = true;
    outer.userData.radioAction = actionName;
    g.add(outer);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.125, 24), chromeMat);
    cap.rotation.x = Math.PI / 2;
    cap.userData.radioAction = actionName;
    g.add(cap);

    const notch = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.085, 0.03),
      new THREE.MeshBasicMaterial({ color: 0x181a1f })
    );
    notch.position.set(0, 0.045, 0.062);
    notch.userData.radioAction = actionName;
    g.add(notch);

    radioBodyPivot.add(g);
    return g;
  }

  const volKnob = buildRotaryKnob(0.24, 0.40, "mute");
  const tuneKnob = buildRotaryKnob(0.62, 0.40, "next");
  let volKnobAngle = 0.4;
  let tuneKnobAngle = -0.6;

  // ---- Top Physical Push-Button Deck (3 Real Clickable 3D Keys!) ----
  const deckTrough = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.05, 0.42), darkMetalMat);
  deckTrough.position.set(0.02, 1.175, 0.03);
  radioBodyPivot.add(deckTrough);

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
      new THREE.BoxGeometry(width, 0.16, 0.32),
      [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
    );
    const restY = 1.245;
    mesh.position.set(x, restY, 0.03);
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
      width: 0.30,
      sideColor: 0x202228,
      topTex: stopTex,
      action: "stop",
      label: "Stop",
    }),
  };

  // Telescopic chrome antenna (starts retracted inside box, extends smoothly on desk!)
  const antennaPivot = new THREE.Group();
  antennaPivot.position.set(0.84, 1.16, -0.24);
  antennaPivot.rotation.z = -0.24;
  const antennaRod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 1.25, 12), chromeMat);
  antennaRod.position.y = 0.625;
  antennaPivot.add(antennaRod);
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 14), chromeMat);
  antennaTip.position.y = 1.26;
  antennaPivot.add(antennaTip);
  antennaPivot.scale.set(1, 0.16, 1); // Retracted inside box
  radioBodyPivot.add(antennaPivot);

  // Tag all child meshes of radioGroup so we know when user hovers/clicks the radio body
  radioGroup.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.owner = "radio";
    }
  });

  // Start the 3D radio nestled inside the left side of the cardboard box
  radioGroup.scale.setScalar(0.82);
  radioGroup.position.set(-0.98, 0.16, 0.04);
  radioGroup.rotation.set(0, 0.22, 0);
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

  // Flat-lying 3D magazine mesh (width = 1.62, thickness = 0.14, height/depth = 2.18 -> exact 1024/1380 aspect!)
  const magMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.14, 2.18),
    [magPagesMat, magSpineMat, magCoverMat, magBackMat, magPagesMat, magPagesMat]
  );
  magMesh.position.y = 0.07;
  magMesh.castShadow = true;
  magMesh.receiveShadow = true;
  magMesh.userData.owner = "magazine";
  magGroup.add(magMesh);

  // Start magazine flat inside the right half of the cardboard box
  magGroup.position.set(1.04, 0.18, 0.04);
  magGroup.rotation.set(0, -0.06, 0);
  boxGroup.add(magGroup);

  // ============================================================================
  // Responsive Desk Coordinates & Camera Targets
  // ============================================================================

  function getRadioDeskPlacement() {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    // Keep resting radio comfortably in the left cutting-mat margin clear of open LeafThrough book
    const z = -1.08;
    const estHalfW = 3.35 * aspect;
    const x = -Math.min(5.2, Math.max(3.25, estHalfW * 0.81));
    return {
      pos: new THREE.Vector3(x, 0, z),
      rotY: 0.42,
      scale: aspect < 1.25 ? 0.72 : 0.83,
    };
  }

  function getCameraForRadioZoom() {
    const rPos = radioGroup.position;
    const rRot = radioGroup.rotation.y;
    const rScale = radioGroup.scale.x || 0.88;
    // Offset in the radio's local front/above coordinate frame so dial + top physical buttons fill view
    const localCam = new THREE.Vector3(0.0, 1.48 * rScale, 2.52 * rScale).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rRot
    );
    const localLook = new THREE.Vector3(0.0, 0.68 * rScale, 0.06 * rScale).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rRot
    );
    return {
      pos: rPos.clone().add(localCam),
      look: rPos.clone().add(localLook),
    };
  }

  // ============================================================================
  // Interactive State Machine
  // ============================================================================

  let phase = "sealed"; // "sealed" -> "opening" -> "open" -> "book"
  let mode = "unbox";   // "unbox" | "radio-zoom" | "book"
  let radioState = "in-box"; // "in-box" | "dragging" | "placing" | "on-desk"
  let magState = "in-box";   // "in-box" | "dragging" | "placing" | "handed-off"
  let boxState = "dropping"; // "dropping" | "settled" | "discarding" | "gone"

  let tapePeel = 0;
  let tapePeelTarget = 0;
  let tapeDetached = false;
  let tapeFlyVel = new THREE.Vector3();
  let flapsOpenProgress = 0;
  let antennaExtension = 0.16;

  // Smooth parabolic placement animations
  let radioArc = null;
  let magArc = null;
  let magLandedAt = 0;
  let boxDropY = 2.2;
  let boxDropVel = 0;
  let boxDiscardT = 0;

  // Pointer & drag tracking
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.35);
  let activeDrag = null; // { type: "tape"|"radio"|"magazine", startX, startY, moved, offset }
  let hoveredKey = null;
  let hoveredItem = null; // "tape" | "radio" | "magazine" | null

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
    muteBtnEl.setAttribute("aria-label", muted ? "Unmute radio music" : "Mute radio music");
    muteBtnEl.innerHTML = muted
      ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg><span>Muted</span>`
      : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg><span>Sound On</span>`;
  }

  function syncRadioVisuals() {
    const active = radioAudio.isPlaying && !radioAudio.isMuted;
    // Latch Play/Pause keycap physically down when playing
    radioButtons.play.targetPress = radioAudio.isPlaying ? 0.072 : 0;
    radioButtons.play.topMat.map = radioAudio.isPlaying ? playTexActive : playTexIdle;
    radioButtons.play.topMat.needsUpdate = true;

    updateMuteButton();

    if (radioZoomHudEl) {
      const st = radioAudio.currentStation;
      const stationEl = radioZoomHudEl.querySelector("#radio-zoom-station");
      if (stationEl) {
        stationEl.textContent = `${st.freq} · ${st.name}${radioAudio.isPlaying ? (radioAudio.isMuted ? " (Muted)" : " · ON AIR") : " · STANDBY"}`;
      }
    }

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

  // ---- Radio Camera Zoom Toggle ----
  function enterRadioZoom() {
    if (radioState !== "on-desk" || mode === "radio-zoom") return;
    mode = "radio-zoom";
    stageEl.dataset.mode = "radio-zoom";
    const zoomCam = getCameraForRadioZoom();
    camPosTarget.copy(zoomCam.pos);
    camLookTarget.copy(zoomCam.look);

    if (radioHitEl) radioHitEl.hidden = true;
    if (radioZoomHudEl) {
      radioZoomHudEl.hidden = false;
      syncRadioVisuals();
    }
    setHint("Click the physical 3D buttons on top of the radio · Click outside to zoom back out");
    if (onCameraZoomChange) onCameraZoomChange(true);
  }

  function exitRadioZoom() {
    if (mode !== "radio-zoom") return;
    mode = magState === "handed-off" ? "book" : "unbox";
    stageEl.dataset.mode = mode;

    if (mode === "book") {
      camPosTarget.set(0, 7.55, 5.25);
      camLookTarget.set(0, 0.35, 0.12);
      setHint("");
      if (radioHitEl) radioHitEl.hidden = false;
    } else {
      camPosTarget.set(0, 8.15, 4.1);
      camLookTarget.set(-0.2, 0.45, 0.05);
      setHint(
        radioAudio.isPlaying
          ? "Now drag or click your magazine to place it down on the table"
          : "Click the 3D radio to zoom in & press Play, or grab your magazine"
      );
    }

    if (radioZoomHudEl) radioZoomHudEl.hidden = true;
    if (onCameraZoomChange) onCameraZoomChange(false);
  }

  if (radioHitEl && !radioHitEl.dataset.wired) {
    radioHitEl.dataset.wired = "true";
    radioHitEl.addEventListener("click", () => {
      enterRadioZoom();
    });
  }

  if (radioZoomHudEl) {
    const backBtn = radioZoomHudEl.querySelector("#radio-zoom-back-btn");
    if (backBtn && !backBtn.dataset.wired) {
      backBtn.dataset.wired = "true";
      backBtn.addEventListener("click", () => exitRadioZoom());
    }
  }

  // ---- Physical 3D Radio Button Action Handler ----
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
      tuneKnobAngle += 0.85;
      radioAudio.playButtonClick(true);
      radioAudio.nextStation();
      if (!radioAudio.isPlaying) {
        radioAudio.play();
        radioAudio.setMuted(false);
      }
      syncRadioVisuals();
    } else if (action === "stop") {
      radioButtons.stop.targetPress = 0.072;
      radioButtons.stop.springBackAt = now + 180;
      radioAudio.playButtonClick(false);
      radioAudio.stop();
      syncRadioVisuals();
    } else if (action === "mute") {
      volKnobAngle += 0.9;
      if (!radioAudio.isPlaying) {
        radioAudio.play();
        radioAudio.setMuted(false);
      } else {
        radioAudio.toggleMute();
      }
      radioAudio.playButtonClick(true);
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
    radioAudio.playTapeRip();

    window.setTimeout(() => {
      tapeDetached = true;
      tapeFlyVel.set(3.2, 2.6, -1.1);
      radioAudio.playCardboardOpen();
      phase = "open";
      camPosTarget.set(0, 8.15, 4.1);
      camLookTarget.set(-0.2, 0.45, 0.05);
      setHint("Drag or click the 3D radio to place it on the left side of the table");
    }, 340);
  }

  // ---- Place 3D Radio Physically onto Left Side of Table ----
  function startPlaceRadioArc(customEndPos = null) {
    if (radioState === "placing" || radioState === "on-desk") return;
    reparentToScene(radioGroup);
    radioState = "placing";
    const rest = getRadioDeskPlacement();
    const targetPos = customEndPos ? customEndPos.clone() : rest.pos.clone();
    // Clamp dropped X cleanly to the left side margin so it never lands on top of the book
    targetPos.x = Math.min(rest.pos.x + 0.45, Math.max(rest.pos.x - 0.35, targetPos.x));
    targetPos.z = Math.min(1.4, Math.max(-2.1, targetPos.z));
    targetPos.y = 0;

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

  // ---- Discard Empty Box & Physically Land 3D Magazine on Center of Table ----
  function startPlaceMagazineArc() {
    if (magState === "placing" || magState === "handed-off") return;

    // Ensure radio is safely placed on the left desk before discarding the box
    if (radioState === "in-box") {
      startPlaceRadioArc();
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
      endPos: new THREE.Vector3(0, 0.02, 0.12),
      startRotY: magGroup.rotation.y,
      endRotY: 0,
      startScale: magGroup.scale.x,
      endScale: targetScale,
      peakY: Math.max(magGroup.position.y + 0.6, 2.65),
    };
    setHint("Placing magazine on the table...");
  }

  // ============================================================================
  // Pointer Interaction (Raycasting + 3D Dragging + Physical Button Clicks)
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
      return btn ? { type: "radio-button", action: btn.radioAction, label: btn.radioLabel || btn.radioAction } : null;
    }
    if (mode !== "unbox") return null;

    if (phase === "sealed") {
      const tapeHits = raycaster.intersectObjects([tapeMesh, tapeHitBox], false);
      if (tapeHits.length > 0) return { type: "tape" };
      return null;
    }

    if (phase === "open") {
      const targets = [];
      if (radioState === "in-box" || radioState === "on-desk") targets.push(radioGroup);
      if (magState === "in-box") targets.push(magGroup);
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        const owner = hits[0].object.userData.owner;
        if (owner === "radio") return { type: radioState === "on-desk" ? "radio-desk" : "radio-box" };
        if (owner === "magazine") return { type: "magazine" };
      }
    }
    return null;
  }

  function onPointerDown(e) {
    if (mode === "book") return;
    updatePointerNDC(e);

    if (mode === "radio-zoom") {
      const btn = findRadioActionHit();
      if (btn) {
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

    if (hit.type === "tape" && phase === "sealed") {
      e.preventDefault();
      activeDrag = { type: "tape", startX: e.clientX, startY: e.clientY, moved: false };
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

    if (hit.type === "magazine" && magState === "in-box") {
      e.preventDefault();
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
      if (Math.hypot(dx, dy) > 8) activeDrag.moved = true;

      if (activeDrag.type === "tape" && phase === "sealed") {
        // Drag right (or down-right) to peel the 3D tape along the cardboard seam
        const prog = Math.max(0, Math.min(1, (dx + dy * 0.45) / 260));
        tapePeelTarget = prog;
        if (prog >= 0.62) {
          activeDrag = null;
          renderer.domElement.style.cursor = "default";
          finishTapeAndOpenBox();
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
    hoveredKey = hit && hit.type === "radio-button" ? hit.action : null;
    hoveredItem = hit ? hit.type : null;

    if (hit) {
      renderer.domElement.style.cursor =
        hit.type === "tape" || hit.type === "radio-box" || hit.type === "magazine" ? "grab" : "pointer";
    } else {
      renderer.domElement.style.cursor = mode === "radio-zoom" ? "zoom-out" : "default";
    }
  }

  function onPointerUp() {
    if (!activeDrag) return;
    const drag = activeDrag;
    activeDrag = null;
    renderer.domElement.style.cursor = "default";

    if (drag.type === "tape") {
      if (!drag.moved || tapePeelTarget >= 0.45) {
        finishTapeAndOpenBox();
      } else {
        tapePeelTarget = 0;
      }
      return;
    }

    if (drag.type === "radio") {
      startPlaceRadioArc(drag.moved ? radioGroup.position : null);
      return;
    }

    if (drag.type === "magazine") {
      startPlaceMagazineArc();
    }
  }

  function onKeyDown(e) {
    if (e.key === "Escape" && mode === "radio-zoom") {
      exitRadioZoom();
    }
  }

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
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
    const maxSafeRight = Math.max(left + 120, window.innerWidth * 0.176);
    const width = Math.max(64, Math.min(maxX + pad, maxSafeRight) - left);
    const height = Math.max(64, maxY - minY + pad * 2);
    radioHitEl.style.left = `${left}px`;
    radioHitEl.style.top = `${top}px`;
    radioHitEl.style.width = `${width}px`;
    radioHitEl.style.height = `${height}px`;
  }

  // ---- Resize Handler ----
  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);

    if (radioState === "on-desk") {
      const rest = getRadioDeskPlacement();
      radioGroup.position.copy(rest.pos);
      radioGroup.scale.setScalar(rest.scale);
      if (mode === "radio-zoom") {
        const zc = getCameraForRadioZoom();
        camPosTarget.copy(zc.pos);
        camLookTarget.copy(zc.look);
      }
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

    // 1. Smooth damped 3D camera motion & zoom
    const camLerp = 1 - Math.exp(-6.2 * dt);
    camPosCurrent.lerp(camPosTarget, camLerp);
    camLookCurrent.lerp(camLookTarget, camLerp);
    camera.position.copy(camPosCurrent);
    camera.lookAt(camLookCurrent);

    // 2. Box initial drop onto table
    if (boxState === "dropping") {
      boxDropVel -= 26 * dt;
      boxDropY += boxDropVel * dt;
      if (boxDropY <= 0) {
        boxDropY = 0;
        if (Math.abs(boxDropVel) > 1.8) {
          boxDropVel = -boxDropVel * 0.22;
        } else {
          boxDropVel = 0;
          boxState = "settled";
        }
      }
      boxGroup.position.y = boxDropY;
    }

    // 3. 3D Tape peeling & flying away
    if (!tapeDetached) {
      tapePeel += (tapePeelTarget - tapePeel) * Math.min(1, dt * 12);
      const lift = hoveredItem === "tape" ? 1 : 0;
      updateTapeVertices(tapePeel, lift);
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
        const targetY = hoveredItem === "radio-box" ? 0.36 : 0.16;
        radioGroup.position.y += (targetY - radioGroup.position.y) * Math.min(1, dt * 10);
      }
      if (magState === "in-box") {
        const targetY = hoveredItem === "magazine" ? 0.38 : 0.18;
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
        radioArc = null;
        radioState = "on-desk";
        radioAudio.playDeskThump(true);
        syncRadioVisuals();
        if (mode === "unbox" && magState === "in-box") {
          setHint("Click the 3D radio to zoom in & press Play, or drag/click your magazine");
        }
        if (mode === "book" && radioHitEl) {
          radioHitEl.hidden = false;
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
        magArc = null;
        magState = "handed-off";
        magLandedAt = nowMs;
        radioAudio.playDeskThump(false);

        // Return camera to clean desk reading framing & hand off to LeafThrough
        mode = "book";
        stageEl.dataset.mode = "book";
        camPosTarget.set(0, 7.55, 5.25);
        camLookTarget.set(0, 0.35, 0.12);
        setHint("");
        if (radioHitEl && radioState === "on-desk") radioHitEl.hidden = false;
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

    // 10. 3D Radio physical animations (telescopic antenna, physical button travel, FM needle, speaker pulse)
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

    // Smooth rotary knob turns
    volKnob.rotation.z += (volKnobAngle - volKnob.rotation.z) * Math.min(1, dt * 10);
    tuneKnob.rotation.z += (tuneKnobAngle - tuneKnob.rotation.z) * Math.min(1, dt * 10);

    // Smooth red FM tuning needle sliding along dial scale (exact match to 88..108 MHz ticks)
    const st = radioAudio.currentStation;
    const targetNeedleX = 0.0905 + st.needleNorm * 0.659;
    needleMesh.position.x += (targetNeedleX - needleMesh.position.x) * Math.min(1, dt * 8);

    // Speaker pulse + warm glowing amber dial + LED when music is playing
    const audible = radioAudio.isPlaying && !radioAudio.isMuted;
    if (audible) {
      const beat = Math.abs(Math.sin(t * (Math.PI / (st.bpmMs / 1000))));
      speakerCone.position.z = 0.418 + beat * 0.016;
      radioBodyPivot.scale.setScalar(1 + beat * 0.008);
      dialMat.emissiveIntensity += (0.72 + beat * 0.16 - dialMat.emissiveIntensity) * Math.min(1, dt * 10);
      ledMat.emissive.setHex(0x4ade80);
      ledMat.emissiveIntensity += (1.8 - ledMat.emissiveIntensity) * Math.min(1, dt * 10);
    } else {
      speakerCone.position.z += (0.418 - speakerCone.position.z) * Math.min(1, dt * 10);
      radioBodyPivot.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 10));
      dialMat.emissiveIntensity += ((radioAudio.isPlaying ? 0.3 : 0.1) - dialMat.emissiveIntensity) * Math.min(1, dt * 8);
      ledMat.emissive.setHex(radioAudio.isPlaying ? 0xf59e0b : 0x4ade80);
      ledMat.emissiveIntensity += ((radioAudio.isPlaying ? 0.8 : 0.05) - ledMat.emissiveIntensity) * Math.min(1, dt * 8);
    }

    // Keep book-mode clickable radio hotspot aligned with the 3D radio's exact screen rect
    syncRadioHitOverlay();

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);
  }
  animate();

  // ---- Public API for app.js ----
  return {
    skipToBook() {
      // Used if Mit switches friends mid-unboxing: neatly places radio on left & hides box
      exitRadioZoom();
      boxState = "gone";
      boxGroup.visible = false;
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
        radioState = "on-desk";
        antennaExtension = 1.0;
      }

      mode = "book";
      stageEl.dataset.mode = "book";
      camPosTarget.set(0, 7.55, 5.25);
      camLookTarget.set(0, 0.35, 0.12);
      setHint("");
      syncRadioVisuals();
      if (radioHitEl) radioHitEl.hidden = false;
    },

    exitZoom() {
      exitRadioZoom();
    },

    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    },
  };
}
