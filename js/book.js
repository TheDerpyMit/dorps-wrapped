/**
 * 3D Interactive Passport Book Engine
 * Handles:
 *  - Smooth mouse-driven 3D tilt (rotateX / rotateY) with spring interpolation
 *  - Hinged 3D leaf flipping with proper z-index stacking
 *  - Keyboard (ArrowLeft / ArrowRight) and click-to-flip navigation
 */

import { buildPassportLeaves } from "./pages.js";

export class PassportBook {
  constructor({ bookEl, tiltRigEl, shadowEl, dotsEl, prevBtn, nextBtn, onOpenNote }) {
    this.bookEl = bookEl;
    this.tiltRigEl = tiltRigEl;
    this.shadowEl = shadowEl;
    this.dotsEl = dotsEl;
    this.prevBtn = prevBtn;
    this.nextBtn = nextBtn;
    this.onOpenNote = onOpenNote;

    this.leaves = [];
    this.currentSpread = 0; // 0 = closed front, 1..6 = open spreads, 7 = closed back
    this.totalStates = 8;

    // 3D Tilt spring state
    this.targetRx = 0;
    this.targetRy = 0;
    this.currentRx = 0;
    this.currentRy = 0;
    this.rafId = null;

    this._bindGlobalControls();
    this._startTiltLoop();
  }

  render(member) {
    const leafDefs = buildPassportLeaves(member);
    this.totalStates = leafDefs.length + 1;
    this.bookEl.innerHTML = "";
    this.leaves = [];

    leafDefs.forEach((def, idx) => {
      const leaf = document.createElement("div");
      leaf.className = "leaf";
      leaf.dataset.index = String(idx);

      const front = document.createElement("div");
      front.className = "leaf-face leaf-front";
      front.innerHTML = def.front;

      const back = document.createElement("div");
      back.className = "leaf-face leaf-back";
      back.innerHTML = def.back;

      leaf.appendChild(front);
      leaf.appendChild(back);

      leaf.addEventListener("click", (e) => {
        if (e.target.closest("[data-no-flip='true']")) {
          return;
        }
        // Clicking an unflipped leaf turns forward; clicking a flipped leaf turns back
        if (leaf.classList.contains("flipped")) {
          this.goTo(idx);
        } else {
          this.goTo(idx + 1);
        }
      });

      this.bookEl.appendChild(leaf);
      this.leaves.push(leaf);
    });

    // Wire up the personal handwritten note button inside Spread 06
    const noteBtn = this.bookEl.querySelector("#open-personal-note-btn");
    if (noteBtn) {
      noteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.onOpenNote) this.onOpenNote(member);
      });
    }

    this._renderDots();
    this.goTo(0, true);
  }

  _renderDots() {
    this.dotsEl.innerHTML = "";
    const labels = [
      "Cover",
      "01 Your Year",
      "02 Messages",
      "03 Timer",
      "04 VC & Leaderboard",
      "05 Quotes",
      "06 Note & Exit",
      "Back Cover",
    ];
    for (let i = 0; i < this.totalStates; i++) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "spread-dot";
      dot.title = labels[i] || `Page ${i}`;
      dot.setAttribute("aria-label", labels[i] || `Go to spread ${i}`);
      dot.addEventListener("click", () => this.goTo(i));
      this.dotsEl.appendChild(dot);
    }
  }

  goTo(targetSpread, instant = false) {
    const clamped = Math.max(0, Math.min(this.totalStates - 1, targetSpread));
    this.currentSpread = clamped;

    const total = this.leaves.length;
    this.leaves.forEach((leaf, idx) => {
      const isFlipped = idx < clamped;
      leaf.classList.toggle("flipped", isFlipped);

      // Layering: unflipped stack descends from top, flipped stack ascends
      const z = isFlipped ? idx + 1 : total - idx;
      if (instant) {
        leaf.style.zIndex = String(z);
      } else {
        // Delay z-index swap slightly at mid-flip so turning leaf never clips through neighbor
        window.setTimeout(() => {
          leaf.style.zIndex = String(z);
        }, 220);
      }
    });

    if (clamped === 0) {
      this.bookEl.dataset.state = "closed-front";
      this.shadowEl.classList.remove("is-open");
    } else if (clamped === this.totalStates - 1) {
      this.bookEl.dataset.state = "closed-back";
      this.shadowEl.classList.remove("is-open");
    } else {
      this.bookEl.dataset.state = "open";
      this.shadowEl.classList.add("is-open");
    }

    this.prevBtn.disabled = clamped === 0;
    this.nextBtn.disabled = clamped === this.totalStates - 1;

    Array.from(this.dotsEl.children).forEach((dot, idx) => {
      dot.classList.toggle("active", idx === clamped);
    });
  }

  next() {
    this.goTo(this.currentSpread + 1);
  }

  prev() {
    this.goTo(this.currentSpread - 1);
  }

  _bindGlobalControls() {
    this.prevBtn.addEventListener("click", () => this.prev());
    this.nextBtn.addEventListener("click", () => this.next());

    window.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") this.next();
      if (e.key === "ArrowLeft") this.prev();
    });

    // Mouse-driven 3D parallax tilt across the viewport
    window.addEventListener("mousemove", (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1; // -1..1
      const ny = (e.clientY / window.innerHeight) * 2 - 1; // -1..1
      this.targetRy = nx * 11; // subtle natural 3D tilt left/right
      this.targetRx = -ny * 8.5; // subtle natural 3D tilt up/down
    });

    window.addEventListener("mouseleave", () => {
      this.targetRx = 0;
      this.targetRy = 0;
    });
  }

  _startTiltLoop() {
    const tick = () => {
      this.currentRx += (this.targetRx - this.currentRx) * 0.08;
      this.currentRy += (this.targetRy - this.currentRy) * 0.08;
      this.tiltRigEl.style.transform =
        `rotateX(${this.currentRx.toFixed(2)}deg) rotateY(${this.currentRy.toFixed(2)}deg)`;
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }
}
