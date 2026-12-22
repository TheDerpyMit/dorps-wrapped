/**
 * Unified Three.js WebGL 3D Sunlit Desk + Curved Bending-Page Hardcover Book
 * --------------------------------------------------------------------------
 * Everything — walnut tabletop, ceramic coffee mug + steam, brass pen, spectacles,
 * swaying 3D foliage shadows, hardcover book, arc-length-preserved bending 3D paper
 * pages, and the tucked-in handwritten note slip — lives in one real-time 3D scene.
 */

import * as THREE from "https://esm.sh/three@0.170.0";
import { buildBookTextures } from "./pageTextures.js";

const PAGE_W = 3.25;
const PAGE_H = 4.38;
const SEG_X = 36;
const SEG_Z = 4;
const LEAF_THICK = 0.022;

const SPRING_K = 42;
const SPRING_DAMP = 10.5;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// ============================================================================
// Procedural Textures for 3D Desk Props & Tucked-In Note Slip
// ============================================================================

function createWoodTextures() {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  const b = document.createElement("canvas");
  b.width = size;
  b.height = size;
  const bCtx = b.getContext("2d");

  ctx.fillStyle = "#6e4c30";
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  const plankCount = 5;
  const plankH = size / plankCount;
  const tones = ["#765235", "#69472c", "#7c5739", "#654329", "#724e31"];

  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    ctx.fillStyle = tones[p % tones.length];
    ctx.fillRect(0, y0, size, plankH);

    for (let i = 0; i < 190; i++) {
      const gy = y0 + Math.random() * plankH;
      const alpha = 0.04 + Math.random() * 0.09;
      const dark = Math.random() > 0.35;
      ctx.strokeStyle = dark
        ? `rgba(38, 22, 10, ${alpha})`
        : `rgba(176, 134, 92, ${alpha * 0.85})`;
      ctx.lineWidth = 0.8 + Math.random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      const amp = 1.5 + Math.random() * 5;
      const freq = 0.004 + Math.random() * 0.008;
      const phase = Math.random() * Math.PI * 2;
      for (let x = 0; x <= size; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * freq + phase) * amp);
      }
      ctx.stroke();

      bCtx.strokeStyle = dark
        ? `rgba(92, 92, 92, ${alpha * 1.4})`
        : `rgba(164, 164, 164, ${alpha})`;
      bCtx.lineWidth = ctx.lineWidth;
      bCtx.beginPath();
      bCtx.moveTo(0, gy);
      for (let x = 0; x <= size; x += 32) {
        bCtx.lineTo(x, gy + Math.sin(x * freq + phase) * amp);
      }
      bCtx.stroke();
    }

    if (p > 0) {
      ctx.fillStyle = "rgba(28, 15, 6, 0.42)";
      ctx.fillRect(0, y0 - 1, size, 2.2);
      bCtx.fillStyle = "#303030";
      bCtx.fillRect(0, y0 - 1, size, 2.5);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.6, 1.2);

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.6, 1.2);

  return { map, bumpMap };
}

function createCorkTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#a97e51";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(74,48,24,0.28)" : "rgba(215,180,132,0.28)";
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLinenBumpTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? "#929292" : "#6e6e6e";
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 3) {
    ctx.fillStyle = x % 6 === 0 ? "rgba(155,155,155,0.55)" : "rgba(95,95,95,0.55)";
    ctx.fillRect(x, 0, 1.5, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 8);
  return tex;
}

function createNoteSlipTexture(shortName) {
  const c = document.createElement("canvas");
  c.width = 360;
  c.height = 500;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 360, 500);
  grad.addColorStop(0, "#fdfaf0");
  grad.addColorStop(1, "#efe5cf");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 360, 500);

  ctx.strokeStyle = "#d5c7ab";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 356, 496);

  // Folded top-right corner
  ctx.fillStyle = "#dfd2b7";
  ctx.beginPath();
  ctx.moveTo(310, 0);
  ctx.lineTo(360, 50);
  ctx.lineTo(310, 50);
  ctx.closePath();
  ctx.fill();

  // Crimson wax seal dot near bottom-right sticking-out edge
  const sealGrad = ctx.createRadialGradient(294, 424, 6, 300, 430, 28);
  sealGrad.addColorStop(0, "#e55d61");
  sealGrad.addColorStop(1, "#9a1f24");
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(300, 430, 26, 0, Math.PI * 2);
  ctx.fill();

  // Handwritten vertical label along the sticking-out right margin
  ctx.save();
  ctx.translate(298, 225);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = "center";
  ctx.fillStyle = "#2b2e38";
  ctx.font = '700 44px "Caveat", cursive';
  ctx.fillText(`for ${shortName.toLowerCase()}`, 0, 12);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ============================================================================
// 3D Desk Props
// ============================================================================

function buildCoffeeMug() {
  const group = new THREE.Group();

  const coaster = new THREE.Mesh(
    new THREE.CylinderGeometry(1.14, 1.18, 0.09, 48),
    new THREE.MeshStandardMaterial({ map: createCorkTexture(), roughness: 0.92, metalness: 0.02 })
  );
  coaster.position.y = 0.045;
  coaster.castShadow = true;
  coaster.receiveShadow = true;
  group.add(coaster);

  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.74, 0.0),
    new THREE.Vector2(0.82, 0.12),
    new THREE.Vector2(0.86, 1.42),
    new THREE.Vector2(0.84, 1.5),
    new THREE.Vector2(0.77, 1.5),
    new THREE.Vector2(0.74, 1.4),
    new THREE.Vector2(0.7, 0.18),
    new THREE.Vector2(0.0, 0.18),
  ];
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xf1eadf, roughness: 0.28, metalness: 0.04 });
  const mug = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), ceramicMat);
  mug.position.y = 0.09;
  mug.castShadow = true;
  mug.receiveShadow = true;
  group.add(mug);

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(0.4, 0.09, 18, 36, Math.PI * 1.15),
    ceramicMat
  );
  handle.position.set(0.8, 0.85, 0);
  handle.rotation.z = -Math.PI * 0.56;
  handle.castShadow = true;
  handle.receiveShadow = true;
  group.add(handle);

  const coffee = new THREE.Mesh(
    new THREE.CircleGeometry(0.74, 40),
    new THREE.MeshStandardMaterial({ color: 0x1d1109, roughness: 0.08, metalness: 0.15 })
  );
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 1.35;
  group.add(coffee);

  const steamGroup = new THREE.Group();
  const steamGeo = new THREE.TorusGeometry(0.22, 0.04, 8, 24);
  for (let i = 0; i < 3; i++) {
    const wisp = new THREE.Mesh(
      steamGeo,
      new THREE.MeshBasicMaterial({ color: 0xfff7ea, transparent: true, opacity: 0.1, depthWrite: false })
    );
    wisp.rotation.x = Math.PI / 2;
    wisp.position.y = 1.6 + i * 0.4;
    wisp.userData = { phase: i * 2.1 };
    steamGroup.add(wisp);
  }
  group.add(steamGroup);
  group.userData.steamGroup = steamGroup;

  return group;
}

function buildBrassPen() {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a14e, roughness: 0.24, metalness: 0.86 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.4, metalness: 0.65 });

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.11, 2.6, 24), brassMat);
  barrel.rotation.z = Math.PI / 2;
  barrel.castShadow = true;
  group.add(barrel);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.56, 24), darkMat);
  cone.rotation.z = -Math.PI / 2;
  cone.position.x = 1.58;
  cone.castShadow = true;
  group.add(cone);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 16), brassMat);
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 1.92;
  group.add(tip);

  const clip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.055), brassMat);
  clip.position.set(-0.52, 0.13, 0);
  clip.castShadow = true;
  group.add(clip);

  group.position.y = 0.11;
  return group;
}

function buildSpectacles() {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xb68d40, roughness: 0.28, metalness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.06,
  });

  [-0.74, 0.74].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.038, 14, 40), frameMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, 0.05, 0);
    rim.castShadow = true;
    group.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.56, 32), glassMat);
    lens.rotation.x = -Math.PI / 2;
    lens.position.set(x, 0.05, 0);
    group.add(lens);
  });

  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 12), frameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.06, -0.05);
  bridge.castShadow = true;
  group.add(bridge);

  return group;
}

function buildFoliageShadowCaster() {
  const group = new THREE.Group();
  const leafMat = new THREE.MeshBasicMaterial({ color: 0x1a2c16, side: THREE.DoubleSide });
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.85, 0.65, 0, 2.2);
  shape.quadraticCurveTo(-0.85, 0.65, 0, 0);
  const geo = new THREE.ShapeGeometry(shape);

  const placements = [
    [-6.2, 6.2, -3.5, 0.5, 0.3, 1.4],
    [-4.5, 6.4, -4.2, -0.4, 0.6, 1.6],
    [-6.8, 6.0, -1.6, 0.7, -0.3, 1.5],
    [-2.9, 6.5, -2.9, 0.2, 0.8, 1.2],
    [-5.3, 6.1, -0.2, -0.6, 0.4, 1.4],
    [-2.1, 6.3, -4.8, 0.4, -0.5, 1.3],
    [1.8, 6.4, -5.2, -0.3, 0.4, 1.5],
    [3.5, 6.2, -4.0, 0.6, -0.4, 1.3],
  ];

  placements.forEach(([x, y, z, rx, rz, scale]) => {
    const leaf = new THREE.Mesh(geo, leafMat);
    leaf.position.set(x, y, z);
    leaf.rotation.set(Math.PI / 2 + rx * 0.25, 0, rz);
    leaf.scale.setScalar(scale);
    leaf.castShadow = true;
    group.add(leaf);
  });

  return group;
}

// ============================================================================
// Arc-Length Preserved Curved Page Mesh Builder & Vertex Deformer
// ============================================================================

function createPageGeometry(flipUVX = false) {
  const geo = new THREE.PlaneGeometry(PAGE_W, PAGE_H, SEG_X, SEG_Z);
  // Shift so x ∈ [0, PAGE_W] (spine at x = 0) and lay flat on XZ plane (z ∈ [-PAGE_H/2, PAGE_H/2])
  geo.rotateX(-Math.PI / 2);
  geo.translate(PAGE_W / 2, 0, 0);

  if (flipUVX) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, 1 - uv.getX(i));
    }
    uv.needsUpdate = true;
  }

  return geo;
}

function deformLeafMesh(leaf, totalLeaves) {
  const p = clamp(leaf.progress, 0, 1); // 0 = right stack, 1 = left stack
  const isCover = leaf.isCover;

  // Compute resting stack height on right vs left so pages stack physically without z-fighting
  const rightStackY = (totalLeaves - 1 - leaf.idx) * LEAF_THICK + 0.04;
  const leftStackY = leaf.idx * LEAF_THICK + 0.04;
  const baseY = rightStackY * (1 - p) + leftStackY * p;

  const theta = p * Math.PI; // 0 (right) -> PI (left)
  const turnArc = Math.sin(theta); // 0 when flat, 1 at vertical midpoint
  const ds = PAGE_W / SEG_X;

  // Velocity-responsive paper flex lag (outer edge bends gracefully behind motion)
  const velLag = clamp(leaf.vel * 0.14, -0.42, 0.42);

  // Precompute arc-length-preserved 2D cross-section curve (x[i], y[i]) for i = 0..SEG_X
  const xs = new Float32Array(SEG_X + 1);
  const ys = new Float32Array(SEG_X + 1);
  xs[0] = 0;
  ys[0] = baseY;

  for (let i = 1; i <= SEG_X; i++) {
    const u = i / SEG_X;

    // 1. Subtle natural spine arch when resting open (hardcovers stay much stiffer)
    const restArch = isCover
      ? 0.02 * Math.cos(u * Math.PI)
      : (0.19 * Math.cos(u * Math.PI) * (1 - 0.35 * u)) * (1 - 2 * p);

    // 2. Smooth physical paper curl while turning through the air
    const midBend = isCover
      ? -0.06 * turnArc * u
      : (-0.52 * turnArc * Math.sin(u * Math.PI * 0.85) + velLag * u * u);

    const phi = clamp(theta + restArch + midBend, -0.06, Math.PI + 0.06);

    xs[i] = xs[i - 1] + ds * Math.cos(phi);
    ys[i] = Math.max(0.02, ys[i - 1] + ds * Math.sin(phi));
  }

  // Apply cross-section to both front and back geometries (with tiny normal offset)
  const applyToGeo = (geo, normalOffset) => {
    const pos = geo.attributes.position;
    const cols = SEG_X + 1;
    const rows = SEG_Z + 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const vi = r * cols + c;
        // Tangent for slight front/back face thickness separation
        const cPrev = Math.max(0, c - 1);
        const cNext = Math.min(SEG_X, c + 1);
        const tx = xs[cNext] - xs[cPrev];
        const ty = ys[cNext] - ys[cPrev];
        const len = Math.hypot(tx, ty) || 1;
        const nx = -ty / len;
        const ny = tx / len;

        pos.setX(vi, xs[c] + nx * normalOffset);
        pos.setY(vi, ys[c] + ny * normalOffset);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };

  applyToGeo(leaf.frontMesh.geometry, 0.0025);
  applyToGeo(leaf.backMesh.geometry, -0.0025);
}

// ============================================================================
// Main Unified 3D Book + Desk Controller
// ============================================================================

export class DorpsBook3D {
  constructor({ containerEl, onOpenNote }) {
    this.containerEl = containerEl;
    this.onOpenNote = onOpenNote;

    this.leaves = [];
    this.drag = null;
    this.hoveredSlip = false;
    this.slipSlide = 0;
    this.bookVisible = false;
    this.pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();

    this._initScene();
    this._bindEvents();
    this.lastTime = performance.now();
    this._animate(this.lastTime);
  }

  _initScene() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.containerEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x3a2617);

    // Studio overhead camera with slight natural angle so 3D page curl & mug depth pop
    this.camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 60);
    this.baseCamPos = new THREE.Vector3(0, 12.6, 2.35);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(0, 0.05, 0.05);

    // Warm golden-hour studio lighting
    this.scene.add(new THREE.HemisphereLight(0xfff4e2, 0x3f2716, 0.92));

    const sun = new THREE.DirectionalLight(0xffecc9, 2.25);
    sun.position.set(-8.5, 13.5, -5.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 36;
    sun.shadow.camera.left = -11;
    sun.shadow.camera.right = 11;
    sun.shadow.camera.top = 9;
    sun.shadow.camera.bottom = -9;
    sun.shadow.bias = -0.0004;
    sun.shadow.radius = 4.2;
    this.scene.add(sun);

    const warmBounce = new THREE.PointLight(0xffdca8, 0.65, 24);
    warmBounce.position.set(6.5, 5.5, 4.5);
    this.scene.add(warmBounce);

    // 3D Walnut Wooden Tabletop
    const { map: woodMap, bumpMap: woodBump } = createWoodTextures();
    const table = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 22),
      new THREE.MeshStandardMaterial({
        map: woodMap,
        bumpMap: woodBump,
        bumpScale: 0.032,
        roughness: 0.68,
        metalness: 0.04,
      })
    );
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    this.scene.add(table);

    // 3D Desk Props positioned cleanly around the book
    this.mug = buildCoffeeMug();
    this.mug.position.set(5.4, 0, -2.15);
    this.mug.rotation.y = -0.65;
    this.scene.add(this.mug);

    const pen = buildBrassPen();
    pen.position.set(-5.3, 0.11, -1.95);
    pen.rotation.y = 0.85;
    this.scene.add(pen);

    const spectacles = buildSpectacles();
    spectacles.position.set(-5.4, 0, 2.35);
    spectacles.rotation.y = 0.42;
    this.scene.add(spectacles);

    // Swaying 3D foliage casting real shadows over BOTH the table AND the 3D book
    this.foliage = buildFoliageShadowCaster();
    this.scene.add(this.foliage);

    // Book Group resting directly on the wooden table
    this.bookGroup = new THREE.Group();
    this.bookGroup.visible = false;
    this.scene.add(this.bookGroup);
  }

  setBookVisible(visible) {
    this.bookVisible = visible;
    this.bookGroup.visible = visible;
  }

  async loadMember(member) {
    // Clear existing book meshes
    while (this.bookGroup.children.length > 0) {
      this.bookGroup.remove(this.bookGroup.children[0]);
    }
    this.leaves = [];
    this.drag = null;

    const maxAniso = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
    const leafTextures = await buildBookTextures(member, maxAniso);
    const linenBump = createLinenBumpTexture();

    // Physical book spine strip resting on table under the gutter
    const spine = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.16, PAGE_H + 0.04),
      new THREE.MeshStandardMaterial({
        color: 0x16223b,
        bumpMap: linenBump,
        bumpScale: 0.012,
        roughness: 0.72,
      })
    );
    spine.position.set(0, 0.08, 0);
    spine.castShadow = true;
    spine.receiveShadow = true;
    this.bookGroup.add(spine);

    // 3D Tucked-In Handwritten Note Slip sticking out of the right edge of the book
    const noteGeo = new THREE.PlaneGeometry(1.35, 1.85);
    noteGeo.rotateX(-Math.PI / 2);
    const noteMat = new THREE.MeshStandardMaterial({
      map: createNoteSlipTexture(member.shortName),
      roughness: 0.84,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    this.noteSlipMesh = new THREE.Mesh(noteGeo, noteMat);
    this.noteSlipBaseX = PAGE_W - 0.18;
    this.noteSlipMesh.position.set(this.noteSlipBaseX, 0.055, 0.35);
    this.noteSlipMesh.rotation.y = -0.06;
    this.noteSlipMesh.castShadow = true;
    this.noteSlipMesh.receiveShadow = true;
    this.noteSlipMesh.userData = { isNoteSlip: true };
    this.bookGroup.add(this.noteSlipMesh);

    // Build all 7 double-sided bending 3D leaves
    leafTextures.forEach((texPair, idx) => {
      const frontGeo = createPageGeometry(false);
      const backGeo = createPageGeometry(true);

      const frontMat = new THREE.MeshStandardMaterial({
        map: texPair.front,
        bumpMap: texPair.isCover && idx === 0 ? linenBump : null,
        bumpScale: texPair.isCover && idx === 0 ? 0.014 : 0,
        roughness: texPair.isCover && idx === 0 ? 0.62 : 0.82,
        metalness: texPair.isCover && idx === 0 ? 0.12 : 0.02,
        side: THREE.FrontSide,
      });

      const backMat = new THREE.MeshStandardMaterial({
        map: texPair.back,
        bumpMap: texPair.isCover && idx === leafTextures.length - 1 ? linenBump : null,
        bumpScale: texPair.isCover && idx === leafTextures.length - 1 ? 0.014 : 0,
        roughness: texPair.isCover && idx === leafTextures.length - 1 ? 0.62 : 0.82,
        metalness: texPair.isCover && idx === leafTextures.length - 1 ? 0.12 : 0.02,
        side: THREE.BackSide,
      });

      const frontMesh = new THREE.Mesh(frontGeo, frontMat);
      frontMesh.castShadow = true;
      frontMesh.receiveShadow = true;
      frontMesh.userData = { leafIdx: idx };

      const backMesh = new THREE.Mesh(backGeo, backMat);
      backMesh.castShadow = true;
      backMesh.receiveShadow = true;
      backMesh.userData = { leafIdx: idx };

      this.bookGroup.add(frontMesh);
      this.bookGroup.add(backMesh);

      const leaf = {
        idx,
        isCover: Boolean(texPair.isCover),
        frontMesh,
        backMesh,
        progress: 0,
        vel: 0,
        target: 0,
        hoverPeel: 0,
      };
      deformLeafMesh(leaf, leafTextures.length);
      this.leaves.push(leaf);
    });

    this.bookGroup.position.x = -PAGE_W / 2;
  }

  getTopRightIndex() {
    return this.leaves.findIndex((l) => l.target < 0.5);
  }

  getTopLeftIndex() {
    for (let i = this.leaves.length - 1; i >= 0; i--) {
      if (this.leaves[i].target >= 0.5) return i;
    }
    return -1;
  }

  next() {
    const idx = this.getTopRightIndex();
    if (idx !== -1) {
      this.leaves[idx].target = 1;
      this.leaves[idx].vel = Math.max(this.leaves[idx].vel, 1.4);
    }
  }

  prev() {
    const idx = this.getTopLeftIndex();
    if (idx !== -1) {
      this.leaves[idx].target = 0;
      this.leaves[idx].vel = Math.min(this.leaves[idx].vel, -1.4);
    }
  }

  _updateNDC(clientX, clientY) {
    this.ndc.x = (clientX / window.innerWidth) * 2 - 1;
    this.ndc.y = -(clientY / window.innerHeight) * 2 + 1;
  }

  _raycastBook(clientX, clientY) {
    if (!this.bookVisible) return [];
    this._updateNDC(clientX, clientY);
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const targets = [];
    if (this.noteSlipMesh && this.noteSlipMesh.visible) {
      targets.push(this.noteSlipMesh);
    }
    const topRight = this.getTopRightIndex();
    const topLeft = this.getTopLeftIndex();
    if (topRight !== -1) {
      targets.push(this.leaves[topRight].frontMesh);
    }
    if (topLeft !== -1) {
      targets.push(this.leaves[topLeft].backMesh);
    }
    return this.raycaster.intersectObjects(targets, false);
  }

  _bindEvents() {
    const canvas = this.renderer.domElement;

    canvas.addEventListener("pointerdown", (e) => {
      if (!this.bookVisible || (e.button !== 0 && e.pointerType === "mouse")) return;

      const hits = this._raycastBook(e.clientX, e.clientY);
      if (hits.length === 0) return;

      const hit = hits[0].object;

      // Clicked the 3D tucked-in personal note slip!
      if (hit.userData.isNoteSlip) {
        if (this.onOpenNote) this.onOpenNote();
        return;
      }

      const leafIdx = hit.userData.leafIdx;
      if (leafIdx === undefined) return;

      const leaf = this.leaves[leafIdx];
      leaf.hoverPeel = 0;
      canvas.style.cursor = "grabbing";

      this.drag = {
        leafIdx,
        startX: e.clientX,
        startProgress: leaf.progress,
        lastX: e.clientX,
        lastTime: performance.now(),
        vel: 0,
        moved: false,
      };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer events
      }
    });

    window.addEventListener("pointermove", (e) => {
      this.pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      this.pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;

      if (this.drag) {
        const leaf = this.leaves[this.drag.leafIdx];
        if (!leaf) return;

        const now = performance.now();
        const dt = Math.max(0.004, (now - this.drag.lastTime) / 1000);
        const dxTotal = e.clientX - this.drag.startX;
        const dxStep = e.clientX - this.drag.lastX;

        if (Math.abs(dxTotal) > 6) this.drag.moved = true;

        // Dragging right-to-left increases progress (0 -> 1); left-to-right decreases (1 -> 0)
        const dragSpanPx = Math.min(window.innerWidth * 0.44, 520);
        const deltaP = -dxTotal / dragSpanPx;
        leaf.progress = clamp(this.drag.startProgress + deltaP, 0, 1);

        const instVel = (-dxStep / dragSpanPx) / dt;
        this.drag.vel = this.drag.vel * 0.55 + instVel * 0.45;
        leaf.vel = clamp(this.drag.vel, -4.5, 4.5);

        this.drag.lastX = e.clientX;
        this.drag.lastTime = now;
        return;
      }

      // Hover feedback: peel top page corner or slide out tucked-in note slip
      if (!this.bookVisible) return;
      const hits = this._raycastBook(e.clientX, e.clientY);
      this.leaves.forEach((l) => {
        l.hoverPeel = 0;
      });
      this.hoveredSlip = false;

      if (hits.length > 0) {
        const hitObj = hits[0].object;
        if (hitObj.userData.isNoteSlip) {
          this.hoveredSlip = true;
          canvas.style.cursor = "pointer";
          return;
        }
        const leafIdx = hitObj.userData.leafIdx;
        if (leafIdx !== undefined) {
          const leaf = this.leaves[leafIdx];
          const localX = hits[0].point.x - this.bookGroup.position.x;
          if (leaf.target < 0.5 && localX > PAGE_W * 0.52) {
            leaf.hoverPeel = 0.045;
          } else if (leaf.target >= 0.5 && localX < -PAGE_W * 0.52) {
            leaf.hoverPeel = -0.045;
          }
          canvas.style.cursor = "grab";
          return;
        }
      }
      canvas.style.cursor = "default";
    });

    const endDrag = () => {
      if (!this.drag) return;
      const leaf = this.leaves[this.drag.leafIdx];
      const { moved, startProgress, vel } = this.drag;
      this.drag = null;
      canvas.style.cursor = "default";

      if (!leaf) return;
      if (!moved) {
        // Short click commits full page turn
        leaf.target = startProgress < 0.5 ? 1 : 0;
        leaf.vel = leaf.target === 1 ? 1.5 : -1.5;
      } else if (vel > 0.9) {
        leaf.target = 1;
      } else if (vel < -0.9) {
        leaf.target = 0;
      } else {
        leaf.target = leaf.progress > 0.44 ? 1 : 0;
      }
    };

    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    window.addEventListener("keydown", (e) => {
      if (!this.bookVisible) return;
      if (e.key === "ArrowRight") this.next();
      if (e.key === "ArrowLeft") this.prev();
    });

    window.addEventListener("resize", () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _animate(now) {
    const dt = Math.min(0.032, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const t = now * 0.001;

    // 1. Subtle 3D camera parallax (keeps book firmly seated on wood while giving real depth)
    this.pointer.x += (this.pointer.tx - this.pointer.x) * 0.045;
    this.pointer.y += (this.pointer.ty - this.pointer.y) * 0.045;
    this.camera.position.x = this.baseCamPos.x + this.pointer.x * 0.36;
    this.camera.position.z = this.baseCamPos.z + this.pointer.y * 0.24;
    this.camera.lookAt(0, 0.05, 0.05);

    // 2. Sway 3D foliage shadows & coffee steam
    if (this.foliage) {
      this.foliage.position.x = Math.sin(t * 0.42) * 0.38;
      this.foliage.position.z = Math.cos(t * 0.33) * 0.24;
      this.foliage.rotation.y = Math.sin(t * 0.26) * 0.04;
    }

    const steamGroup = this.mug?.userData?.steamGroup;
    if (steamGroup) {
      steamGroup.children.forEach((wisp) => {
        const cycle = (t * 0.45 + wisp.userData.phase) % 3;
        wisp.position.y = 1.44 + cycle * 0.5;
        wisp.position.x = Math.sin(t * 1.1 + wisp.userData.phase) * 0.07;
        const s = 0.7 + cycle * 0.34;
        wisp.scale.set(s, s, 1);
        wisp.material.opacity = Math.sin((cycle / 3) * Math.PI) * 0.12;
      });
    }

    // 3. Step spring-damper physics for all 3D curved leaves
    const total = this.leaves.length;
    if (total > 0 && this.bookVisible) {
      for (const leaf of this.leaves) {
        const isDragged = this.drag && this.drag.leafIdx === leaf.idx;
        if (!isDragged) {
          const goal = clamp(leaf.target + leaf.hoverPeel, 0, 1);
          const disp = goal - leaf.progress;
          const accel = disp * SPRING_K - leaf.vel * SPRING_DAMP;
          leaf.vel += accel * dt;
          leaf.progress = clamp(leaf.progress + leaf.vel * dt, 0, 1);

          if (Math.abs(disp) < 0.0008 && Math.abs(leaf.vel) < 0.004) {
            leaf.progress = goal;
            leaf.vel = 0;
          }
        }
        deformLeafMesh(leaf, total);
      }

      // Smoothly center the book on the table as front/back cover opens
      const frontOpen = this.leaves[0].progress;
      const backClosed = this.leaves[total - 1].progress;
      this.bookGroup.position.x = -PAGE_W * 0.5 * (1 - frontOpen) + PAGE_W * 0.5 * backClosed;

      // Animate 3D tucked-in note slip slide on hover & hide if back cover closes
      if (this.noteSlipMesh) {
        this.noteSlipMesh.visible = backClosed < 0.35;
        const targetSlide = this.hoveredSlip ? 0.42 : 0;
        this.slipSlide += (targetSlide - this.slipSlide) * 0.14;
        this.noteSlipMesh.position.x = this.noteSlipBaseX + this.slipSlide;
        this.noteSlipMesh.position.y = 0.055 + this.slipSlide * 0.06;
      }
    }

    this.renderer.render(this.scene, this.camera);
    window.requestAnimationFrame((ts) => this._animate(ts));
  }
}
