/**
 * Grounded 3D Book with Real Mouse-Drag & Spring-Damper Page-Turning Physics
 * --------------------------------------------------------------------------
 * - Press & drag any page corner/edge horizontally to turn it 1:1 with your cursor.
 * - Release with velocity (flick) or past midpoint to commit the turn; release early
 *   and the page springs naturally back down onto the stack.
 * - Hovering near the outer edge of the top page gently peels the corner up.
 * - Dynamic per-frame lighting sheen, spine shadow, grounded table contact shadow,
 *   and continuous book-centering as the front/back cover opens and closes.
 */

import { buildPassportLeaves } from "./pages.js";

const STIFFNESS = 165; // Spring stiffness (higher = snappier settle)
const DAMPING = 20;    // Critical-ish damping (smooth organic paper settle)

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class PassportBook {
  constructor({ bookEl, anchorEl, shadowEl, stackLeftEl, stackRightEl, onOpenNote }) {
    this.bookEl = bookEl;
    this.anchorEl = anchorEl;
    this.shadowEl = shadowEl;
    this.stackLeftEl = stackLeftEl;
    this.stackRightEl = stackRightEl;
    this.onOpenNote = onOpenNote;

    this.leaves = []; // { el, frontLight, backLight, angle, vel, target, hoverPeel }
    this.drag = null; // { leafIdx, startX, startAngle, lastX, lastTime, moved, pointerId }
    this.lastFrameTime = performance.now();

    this._bindGlobalEvents();
    this._loop(this.lastFrameTime);
  }

  render(member) {
    const leafDefs = buildPassportLeaves(member);
    this.bookEl.innerHTML = "";
    this.leaves = [];
    this.drag = null;

    leafDefs.forEach((def, idx) => {
      const leafEl = document.createElement("div");
      leafEl.className = "leaf";
      leafEl.dataset.index = String(idx);

      const front = document.createElement("div");
      front.className = "leaf-face leaf-front";
      front.innerHTML = def.front + `<div class="leaf-lighting"></div>`;

      const back = document.createElement("div");
      back.className = "leaf-face leaf-back";
      back.innerHTML = def.back + `<div class="leaf-lighting"></div>`;

      leafEl.appendChild(front);
      leafEl.appendChild(back);
      this.bookEl.appendChild(leafEl);

      const state = {
        idx,
        el: leafEl,
        frontLight: front.querySelector(".leaf-lighting"),
        backLight: back.querySelector(".leaf-lighting"),
        angle: 0,      // 0 (right/unflipped) to -180 (left/flipped)
        vel: 0,        // deg / sec
        target: 0,     // 0 or -180
        hoverPeel: 0,  // subtle corner lift on hover
      };

      leafEl.addEventListener("pointerdown", (e) => this._onLeafPointerDown(e, state));
      this.leaves.push(state);
    });

    const noteBtn = this.bookEl.querySelector("#open-personal-note-btn");
    if (noteBtn) {
      noteBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
      noteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.onOpenNote) this.onOpenNote(member);
      });
    }

    this._applyVisuals();
  }

  getCurrentSpread() {
    // Count how many leaves have target === -180
    return this.leaves.filter((l) => l.target <= -90).length;
  }

  goTo(targetSpread) {
    const clamped = clamp(targetSpread, 0, this.leaves.length);
    this.leaves.forEach((leaf, idx) => {
      leaf.target = idx < clamped ? -180 : 0;
    });
  }

  next() {
    this.goTo(this.getCurrentSpread() + 1);
  }

  prev() {
    this.goTo(this.getCurrentSpread() - 1);
  }

  _onLeafPointerDown(e, state) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("[data-no-flip='true']")) return;

    // Only allow grabbing the topmost visible leaf on either the right or left stack
    const topRightIdx = this.leaves.findIndex((l) => l.target === 0);
    const topLeftIdx = this._findLastFlippedIndex();

    if (state.idx !== topRightIdx && state.idx !== topLeftIdx) {
      return;
    }

    e.preventDefault();
    state.el.classList.add("is-dragging");
    state.hoverPeel = 0;

    this.drag = {
      leafIdx: state.idx,
      startX: e.clientX,
      startAngle: state.angle,
      lastX: e.clientX,
      lastTime: performance.now(),
      velDegPerSec: 0,
      moved: false,
      pointerId: e.pointerId,
    };

    try {
      state.el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointerId
    }
  }

  _findLastFlippedIndex() {
    for (let i = this.leaves.length - 1; i >= 0; i--) {
      if (this.leaves[i].target === -180) return i;
    }
    return -1;
  }

  _bindGlobalEvents() {
    window.addEventListener("pointermove", (e) => {
      if (this.drag) {
        const state = this.leaves[this.drag.leafIdx];
        if (!state) return;

        const now = performance.now();
        const dt = Math.max(0.004, (now - this.drag.lastTime) / 1000);
        const dxTotal = e.clientX - this.drag.startX;
        const dxStep = e.clientX - this.drag.lastX;

        if (Math.abs(dxTotal) > 6) {
          this.drag.moved = true;
        }

        const pageW = state.el.getBoundingClientRect().width || 380;
        // Full horizontal drag across ~1.55x page width maps smoothly to 180°
        const degPerPx = 180 / (pageW * 1.55);
        const nextAngle = clamp(this.drag.startAngle + dxTotal * degPerPx, -180, 0);

        const instantVel = (dxStep * degPerPx) / dt;
        this.drag.velDegPerSec = this.drag.velDegPerSec * 0.55 + instantVel * 0.45;
        this.drag.lastX = e.clientX;
        this.drag.lastTime = now;

        state.angle = nextAngle;
        state.vel = clamp(this.drag.velDegPerSec, -900, 900);
        return;
      }

      // Subtle tactile corner peel when hovering near outer edges of top pages
      if (e.target && e.target.closest && e.target.closest("[data-no-flip='true']")) {
        this.leaves.forEach((leaf) => {
          leaf.hoverPeel = 0;
        });
        return;
      }
      this._updateHoverPeel(e.clientX, e.clientY);
    });

    const endDrag = () => {
      if (!this.drag) return;
      const state = this.leaves[this.drag.leafIdx];
      const { moved, startAngle, velDegPerSec } = this.drag;
      this.drag = null;

      if (!state) return;
      state.el.classList.remove("is-dragging");

      if (!moved) {
        // Quick click flips the clicked leaf cleanly with spring physics
        state.target = startAngle > -90 ? -180 : 0;
        state.vel = state.target === -180 ? -240 : 240;
      } else {
        // Velocity-aware commit: fast flick OR dragged past ~42% commits the flip
        if (velDegPerSec < -180) {
          state.target = -180;
        } else if (velDegPerSec > 180) {
          state.target = 0;
        } else {
          state.target = state.angle < -76 ? -180 : 0;
        }
      }
    };

    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") this.next();
      if (e.key === "ArrowLeft") this.prev();
    });
  }

  _updateHoverPeel(clientX, clientY) {
    const rect = this.anchorEl.getBoundingClientRect();
    const insideY = clientY >= rect.top && clientY <= rect.bottom;
    const topRightIdx = this.leaves.findIndex((l) => l.target === 0);
    const topLeftIdx = this._findLastFlippedIndex();

    this.leaves.forEach((leaf) => {
      leaf.hoverPeel = 0;
    });

    if (!insideY || rect.width === 0) return;

    const spineX = rect.left + rect.width * 0.5;
    const pageW = rect.width * 0.5;

    // Right outer edge hover -> subtle lift on top unflipped leaf
    if (topRightIdx !== -1) {
      const distFromRightEdge = rect.right - clientX;
      if (clientX > spineX + pageW * 0.65 && distFromRightEdge >= -14 && distFromRightEdge <= pageW * 0.35) {
        const proximity = 1 - clamp(distFromRightEdge / (pageW * 0.35), 0, 1);
        this.leaves[topRightIdx].hoverPeel = -5 - proximity * 11;
      }
    }

    // Left outer edge hover -> subtle lift on top flipped leaf
    if (topLeftIdx !== -1) {
      const distFromLeftEdge = clientX - rect.left;
      if (clientX < spineX - pageW * 0.65 && distFromLeftEdge >= -14 && distFromLeftEdge <= pageW * 0.35) {
        const proximity = 1 - clamp(distFromLeftEdge / (pageW * 0.35), 0, 1);
        this.leaves[topLeftIdx].hoverPeel = 5 + proximity * 11;
      }
    }
  }

  _loop(now) {
    const dt = Math.min(0.032, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    // Step spring-damper physics for every non-dragged leaf
    for (const leaf of this.leaves) {
      if (this.drag && this.drag.leafIdx === leaf.idx) continue;

      const goal = clamp(leaf.target + leaf.hoverPeel, -180, 0);
      const disp = goal - leaf.angle;
      const accel = disp * STIFFNESS - leaf.vel * DAMPING;
      leaf.vel += accel * dt;
      leaf.angle = clamp(leaf.angle + leaf.vel * dt, -180, 0);

      if (Math.abs(disp) < 0.04 && Math.abs(leaf.vel) < 0.2) {
        leaf.angle = goal;
        leaf.vel = 0;
      }
    }

    this._applyVisuals();
    window.requestAnimationFrame((t) => this._loop(t));
  }

  _applyVisuals() {
    const total = this.leaves.length;
    if (total === 0) return;

    // 1. Continuous book centering on the wooden desk as cover/back-cover opens
    const frontOpen = clamp(-this.leaves[0].angle / 180, 0, 1);           // 0 = closed front, 1 = open
    const backClosed = clamp(-this.leaves[total - 1].angle / 180, 0, 1);  // 0 = open, 1 = closed back
    // -25% centers right cover, 0% centers open spread, +25% centers left back cover
    const shiftPct = -25 * (1 - frontOpen) + 25 * backClosed;
    this.anchorEl.style.transform = `translate3d(${shiftPct.toFixed(3)}%, 0, 0)`;

    // 2. Grounded contact shadow tracks exact footprint of the book on the table
    const shadowLeftPct = 50 * (1 - frontOpen);
    const shadowWidthPct = 50 + 50 * frontOpen - 50 * backClosed;
    this.shadowEl.style.left = `${shadowLeftPct.toFixed(2)}%`;
    this.shadowEl.style.width = `${shadowWidthPct.toFixed(2)}%`;

    // 3. Physical stacked page edge thickness on left & right sides
    let leftCount = 0;
    let rightCount = 0;
    for (const l of this.leaves) {
      if (l.angle < -90) leftCount++;
      else rightCount++;
    }
    const openFactor = frontOpen * (1 - backClosed);
    if (this.stackLeftEl && this.stackRightEl) {
      const leftW = Math.max(0, (leftCount - 1) * 1.8) * openFactor;
      const rightW = Math.max(0, (rightCount - 1) * 1.8) * openFactor;
      this.stackLeftEl.style.width = `${leftW.toFixed(1)}px`;
      this.stackLeftEl.style.opacity = leftW > 0.5 ? "1" : "0";
      this.stackRightEl.style.width = `${rightW.toFixed(1)}px`;
      this.stackRightEl.style.opacity = rightW > 0.5 ? "1" : "0";
    }

    // 4. Per-leaf 3D transform, exact z-stacking, and dynamic sunlight/shadow shading
    for (let i = 0; i < total; i++) {
      const leaf = this.leaves[i];
      const rad = (-leaf.angle * Math.PI) / 180;
      const liftArc = Math.sin(rad); // 0 when flat, 1 at 90° vertical midpoint

      // Compute exact z-order so turning leaf is ALWAYS cleanly above both stacks
      let zIndex;
      let zOffsetPx;
      if (this.drag && this.drag.leafIdx === i) {
        zIndex = total + 10;
        zOffsetPx = 4 + liftArc * 10;
      } else if (leaf.angle > -90) {
        zIndex = total - i;
        zOffsetPx = (total - i) * 0.45 + liftArc * 6;
      } else {
        zIndex = i + 1;
        zOffsetPx = (i + 1) * 0.45 + liftArc * 6;
      }

      leaf.el.style.zIndex = String(zIndex);
      leaf.el.style.transform = `translateZ(${zOffsetPx.toFixed(2)}px) rotateY(${leaf.angle.toFixed(2)}deg)`;

      // Dynamic lighting on front & back faces as the page tilts toward/away from top-left sun
      const frontShade = clamp(liftArc * 0.85, 0, 0.85);
      leaf.frontLight.style.setProperty("--shade-opacity", frontShade.toFixed(3));
      leaf.frontLight.style.setProperty("--sheen", (liftArc * 0.22).toFixed(3));
      leaf.frontLight.style.setProperty("--darkness", (liftArc * 0.26).toFixed(3));

      leaf.backLight.style.setProperty("--shade-opacity", frontShade.toFixed(3));
      leaf.backLight.style.setProperty("--sheen", (liftArc * 0.26).toFixed(3));
      leaf.backLight.style.setProperty("--darkness", (liftArc * 0.18).toFixed(3));
    }
  }
}
