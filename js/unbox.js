/**
 * Interactive 3D Unboxing Parcel + Three.js 3D Vintage Pocket Radio
 * -----------------------------------------------------------------
 * Flow:
 *  1. Drag (or click) the packing tape across the parcel seam to rip it off.
 *  2. Cardboard box flaps swing open in 3D, revealing the 3D Radio & Magazine.
 *  3. Click the Radio to place it down on the desk, then press Play for music.
 *  4. Click the Magazine to place it down & discard the empty box, launching LeafThrough.
 */

import * as THREE from "three";

/**
 * Renders a tactile 3D vintage pocket radio inside a small transparent WebGL canvas.
 */
function mount3DRadioCanvas(canvasHost) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return { setPlaying: () => {}, destroy: () => {} };
  }

  const width = 176;
  const height = 148;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  canvasHost.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);
  camera.position.set(0.35, 1.35, 3.65);
  camera.lookAt(0, 0.08, 0);

  // Studio warm lighting
  scene.add(new THREE.HemisphereLight(0xfff6e8, 0x3b2d22, 1.35));
  const key = new THREE.DirectionalLight(0xffe8c6, 2.1);
  key.position.set(-3, 4.5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xaad2ff, 0.7);
  rim.position.set(4, 2, -2);
  scene.add(rim);

  const radioGroup = new THREE.Group();
  scene.add(radioGroup);

  // Main walnut-wood outer casing
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.55, metalness: 0.08 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf0e7d5, roughness: 0.42, metalness: 0.05 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.22, metalness: 0.88 });
  const darkGrilleMat = new THREE.MeshStandardMaterial({ color: 0x26221e, roughness: 0.75, metalness: 0.2 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.32, 0.78), woodMat);
  radioGroup.add(body);

  // Cream front faceplate
  const face = new THREE.Mesh(new THREE.BoxGeometry(1.98, 1.14, 0.06), creamMat);
  face.position.set(0, 0, 0.39);
  radioGroup.add(face);

  // Speaker grille on left side (recessed dark panel + horizontal chrome slats)
  const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 0.04), darkGrilleMat);
  grilleBack.position.set(-0.42, 0, 0.415);
  radioGroup.add(grilleBack);

  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.032, 0.03), chromeMat);
    slat.position.set(-0.42, i * 0.11, 0.435);
    radioGroup.add(slat);
  }

  // Tuning window (glows warm amber when playing!)
  const dialMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    emissive: 0xffa73b,
    emissiveIntensity: 0.08,
    roughness: 0.2,
    metalness: 0.1,
  });
  const dialWindow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 0.04), dialMat);
  dialWindow.position.set(0.5, 0.24, 0.42);
  radioGroup.add(dialWindow);

  // Red tuning needle
  const needleMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.03), needleMat);
  needle.position.set(0.42, 0.24, 0.445);
  radioGroup.add(needle);

  // Volume & tuning knobs
  const knobGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.12, 24);
  knobGeo.rotateX(Math.PI / 2);
  const knob1 = new THREE.Mesh(knobGeo, chromeMat);
  knob1.position.set(0.32, -0.24, 0.44);
  radioGroup.add(knob1);

  const knob2 = new THREE.Mesh(knobGeo, chromeMat);
  knob2.position.set(0.7, -0.24, 0.44);
  radioGroup.add(knob2);

  // Top carry handle & telescopic chrome antenna
  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.12), chromeMat);
  handleBar.position.set(0, 0.86, 0);
  radioGroup.add(handleBar);

  [-0.6, 0.6].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 12), chromeMat);
    post.position.set(x, 0.74, 0);
    radioGroup.add(post);
  });

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 1.45, 12), chromeMat);
  antenna.position.set(0.84, 1.12, -0.18);
  antenna.rotation.z = -0.24;
  radioGroup.add(antenna);

  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), chromeMat);
  tip.position.set(1.01, 1.81, -0.18);
  radioGroup.add(tip);

  // Status LED
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x442222,
    emissive: 0x4ade80,
    emissiveIntensity: 0,
  });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), ledMat);
  led.position.set(0.82, 0.48, 0.43);
  radioGroup.add(led);

  let playing = false;
  let rafId = null;
  let hoverTilt = 0;

  canvasHost.addEventListener("pointerenter", () => { hoverTilt = 1; });
  canvasHost.addEventListener("pointerleave", () => { hoverTilt = 0; });

  const clock = new THREE.Clock();
  function animate() {
    const t = clock.getElapsedTime();
    const targetRotY = -0.2 + Math.sin(t * 0.9) * 0.08 + hoverTilt * 0.18;
    radioGroup.rotation.y += (targetRotY - radioGroup.rotation.y) * 0.08;

    if (playing) {
      // Subtle rhythmic bounce & warm amber radio glow when music is playing
      const beat = Math.abs(Math.sin(t * 5.05));
      radioGroup.scale.setScalar(1 + beat * 0.022);
      dialMat.emissiveIntensity = 0.55 + beat * 0.25;
      ledMat.emissiveIntensity = 1.6;
      needle.position.x = 0.42 + Math.sin(t * 0.7) * 0.09;
    } else {
      radioGroup.scale.lerp(new THREE.Vector3(1, 1, 1), 0.12);
      dialMat.emissiveIntensity += (0.08 - dialMat.emissiveIntensity) * 0.1;
      ledMat.emissiveIntensity += (0 - ledMat.emissiveIntensity) * 0.1;
    }

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(animate);
  }
  animate();

  return {
    setPlaying(isPlaying) {
      playing = Boolean(isPlaying);
    },
    destroy() {
      if (rafId) window.cancelAnimationFrame(rafId);
      renderer.dispose();
    },
  };
}

export function createUnboxingExperience({
  stageEl,
  radioDockEl,
  muteBtnEl,
  member,
  radioAudio,
  onMagazineReady,
}) {
  const nick = member.nickname || member.name;

  stageEl.innerHTML = `
    <div class="unbox-wrap" id="unbox-wrap">
      <div class="parcel-box" id="parcel-box" data-phase="sealed">
        <!-- Box interior revealed once flaps swing open -->
        <div class="parcel-interior">
          <div class="parcel-packing-paper"></div>

          <!-- Item 1: 3D Radio nestled inside the box -->
          <button class="parcel-item parcel-radio-item" id="parcel-radio-btn" type="button" aria-label="Take out 3D radio">
            <div class="radio-3d-slot" id="box-radio-canvas"></div>
            <span class="parcel-item-tag">Place Radio</span>
          </button>

          <!-- Item 2: Dorps Wrapped 26 Magazine nestled inside the box -->
          <button class="parcel-item parcel-mag-item" id="parcel-mag-btn" type="button" aria-label="Take out Dorps Wrapped 26 magazine">
            <div class="mini-mag-cover">
              <span class="mini-mag-kicker">LE DORPS</span>
              <span class="mini-mag-title">DORPS<br>WRAPPED 26</span>
              <span class="mini-mag-owner">${nick}</span>
            </div>
            <span class="parcel-item-tag">Place Magazine</span>
          </button>
        </div>

        <!-- 3D Hinged Cardboard Flaps -->
        <div class="parcel-flap parcel-flap-left">
          <div class="shipping-label">
            <span class="ship-top">LE DORPS POST · 2026</span>
            <strong class="ship-to">TO: ${nick.toUpperCase()}</strong>
            <span class="ship-sub">HANDLE WITH CARE</span>
          </div>
        </div>
        <div class="parcel-flap parcel-flap-right">
          <div class="parcel-stamp-fragile">WRAPPED ’26</div>
        </div>

        <!-- Peelable Packing Tape across center seam -->
        <div class="parcel-tape" id="parcel-tape" role="button" tabindex="0" aria-label="Drag or click tape to open box">
          <div class="tape-pull-tab">PEEL ↓</div>
        </div>
      </div>

      <p class="unbox-hint" id="unbox-hint">Drag or click the tape to open your package</p>
    </div>
  `;

  stageEl.hidden = false;

  const wrapEl = stageEl.querySelector("#unbox-wrap");
  const boxEl = stageEl.querySelector("#parcel-box");
  const tapeEl = stageEl.querySelector("#parcel-tape");
  const radioItemBtn = stageEl.querySelector("#parcel-radio-btn");
  const magItemBtn = stageEl.querySelector("#parcel-mag-btn");
  const boxRadioHost = stageEl.querySelector("#box-radio-canvas");
  const hintEl = stageEl.querySelector("#unbox-hint");

  // Mount the live 3D WebGL radio inside the parcel first
  const boxRadio3D = mount3DRadioCanvas(boxRadioHost);
  let dockRadio3D = null;

  let tapeOpened = false;
  let radioPlaced = false;
  let magPlaced = false;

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

  function ripTapeAndOpenBox() {
    if (tapeOpened) return;
    tapeOpened = true;
    tapeEl.classList.add("is-ripped");
    window.setTimeout(() => {
      boxEl.dataset.phase = "open";
      hintEl.textContent = "Click the 3D radio to place it down on the desk";
    }, 260);
  }

  // Interactive drag-to-peel OR click on the packing tape
  let tapeDrag = null;
  tapeEl.addEventListener("pointerdown", (e) => {
    if (tapeOpened) return;
    e.preventDefault();
    tapeDrag = { startY: e.clientY, moved: false };
    try { tapeEl.setPointerCapture(e.pointerId); } catch {}
  });

  window.addEventListener("pointermove", (e) => {
    if (!tapeDrag || tapeOpened) return;
    const dy = Math.max(0, e.clientY - tapeDrag.startY);
    if (dy > 6) tapeDrag.moved = true;
    const progress = Math.min(1, dy / 170);
    tapeEl.style.transform = `translateX(-50%) translateY(${(progress * 110).toFixed(1)}px) scaleY(${(1 - progress * 0.55).toFixed(3)})`;
    tapeEl.style.opacity = String(1 - progress * 0.55);
    if (progress >= 0.72) {
      tapeDrag = null;
      ripTapeAndOpenBox();
    }
  });

  window.addEventListener("pointerup", () => {
    if (!tapeDrag || tapeOpened) return;
    const wasClick = !tapeDrag.moved;
    tapeDrag = null;
    if (wasClick) {
      ripTapeAndOpenBox();
    } else {
      // Snap tape back if user barely pulled it
      tapeEl.style.transform = "";
      tapeEl.style.opacity = "";
    }
  });

  tapeEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      ripTapeAndOpenBox();
    }
  });

  function placeRadioOnDesk() {
    if (radioPlaced) return;
    radioPlaced = true;
    radioItemBtn.classList.add("is-taken");

    // Mount persistent 3D Radio docked on the top-left of the desk
    radioDockEl.innerHTML = `
      <div class="desk-radio-card">
        <div class="desk-radio-canvas" id="dock-radio-canvas"></div>
        <button class="radio-play-btn" id="radio-play-btn" type="button">
          ▶ Play Radio
        </button>
      </div>
    `;
    radioDockEl.hidden = false;
    dockRadio3D = mount3DRadioCanvas(radioDockEl.querySelector("#dock-radio-canvas"));

    const playBtn = radioDockEl.querySelector("#radio-play-btn");
    const syncPlayUI = () => {
      const playing = radioAudio.isPlaying && !radioAudio.isMuted;
      dockRadio3D.setPlaying(playing);
      playBtn.textContent = radioAudio.isPlaying ? "⏸ Pause" : "▶ Play Radio";
      playBtn.classList.toggle("is-playing", radioAudio.isPlaying);
      updateMuteButton();
    };

    playBtn.addEventListener("click", () => {
      radioAudio.togglePlay();
      if (radioAudio.isPlaying && radioAudio.isMuted) {
        radioAudio.setMuted(false);
      }
      syncPlayUI();
      if (!magPlaced) {
        hintEl.textContent = "Now click the magazine to place it down and toss the box";
      }
    });

    if (muteBtnEl && !muteBtnEl.dataset.wired) {
      muteBtnEl.dataset.wired = "true";
      muteBtnEl.addEventListener("click", () => {
        if (!radioAudio.isPlaying) {
          radioAudio.play();
          radioAudio.setMuted(false);
        } else {
          radioAudio.toggleMute();
        }
        syncPlayUI();
      });
    }

    updateMuteButton();
    hintEl.textContent = "Press Play on the radio, then click your magazine to unbox it";
  }

  radioItemBtn.addEventListener("click", () => {
    if (!tapeOpened) return;
    placeRadioOnDesk();
  });

  magItemBtn.addEventListener("click", () => {
    if (!tapeOpened || magPlaced) return;
    magPlaced = true;

    // If user grabbed the magazine first, also place the radio neatly on the desk
    if (!radioPlaced) {
      placeRadioOnDesk();
    }

    magItemBtn.classList.add("is-taken");
    hintEl.textContent = "Tossing the empty box...";

    // Discard the empty cardboard box off the cutting mat
    window.setTimeout(() => {
      wrapEl.classList.add("is-discarded");
    }, 240);

    // Reveal the full LeafThrough 3D magazine once box clears
    window.setTimeout(() => {
      boxRadio3D.destroy();
      stageEl.hidden = true;
      stageEl.innerHTML = "";
      if (onMagazineReady) onMagazineReady();
    }, 820);
  });

  return {
    skip() {
      boxRadio3D.destroy();
      stageEl.hidden = true;
      stageEl.innerHTML = "";
    },
  };
}
