/**
 * Dorps Wrapped 26 — Main Application Controller
 * ----------------------------------------------
 * - Minimalistic countdown until Dec 25, 2026 + Discord-only auth
 * - Interactive 3D cardboard parcel unboxing -> 3D pocket radio + music + bottom-left mute button
 * - Discards empty box and reveals LeafThrough 3D magazine + hidden burnt-edge note behind back cover
 */

import { CONFIG, ENCRYPTED_DATA } from "../data/members.js?v=75";
import { createCountdown } from "./countdown.js?v=58";
import { buildPageCanvases } from "./pageCanvases.js?v=76";
import { DorpsRadioAudio } from "./radioAudio.js?v=77";
import { createUnboxingExperience } from "./unbox.js?v=79";
import { buildPdfFromCanvases, downloadBlob } from "./pdfBuilder.js?v=63";
import { decryptVault } from "./cryptoVault.js?v=58";
import { initOneko } from "./oneko.js?v=58";
import {
  isDiscordConfigured,
  startDiscordLogin,
  clearDiscordUser,
  handleOAuthCallbackIfPresent,
  resolveMemberFromDiscordUser,
} from "./auth.js?v=58";

const els = {
  rulerTop: document.getElementById("ruler-top"),
  rulerBottom: document.getElementById("ruler-bottom"),
  rulerLeft: document.getElementById("ruler-left"),
  rulerRight: document.getElementById("ruler-right"),

  gateScreen: document.getElementById("gate-screen"),
  unboxStage: document.getElementById("unbox-stage"),
  radioHitZone: document.getElementById("radio-hit-zone"),
  usbHitZone: document.getElementById("usb-hit-zone"),
  radioZoomHud: document.getElementById("radio-zoom-hud"),
  muteBtn: document.getElementById("mute-btn"),
  lampToggleBtn: document.getElementById("lamp-toggle-btn"),

  deliverySlipOverlay: document.getElementById("delivery-slip-overlay"),
  deliveryTracking: document.getElementById("delivery-tracking"),
  deliveryRecipient: document.getElementById("delivery-recipient"),
  deliveryWeight: document.getElementById("delivery-weight"),
  deliveryQuickBtn: document.getElementById("delivery-quick-btn"),
  deliveryClearBtn: document.getElementById("delivery-clear-btn"),
  deliveryDoneBtn: document.getElementById("delivery-done-btn"),
  deliverySigCanvas: document.getElementById("delivery-sig-canvas"),
  deliveryStamp: document.getElementById("delivery-stamp"),

  magazineStage: document.getElementById("magazine-stage"),
  magazineContainer: document.getElementById("magazine-container"),
  hiddenNoteBtn: document.getElementById("hidden-burnt-note"),
  burntMiniText: document.getElementById("burnt-mini-text"),
  bookLoader: document.getElementById("book-loader"),

  cdDays: document.getElementById("cd-days"),
  cdHours: document.getElementById("cd-hours"),
  cdMins: document.getElementById("cd-mins"),
  cdSecs: document.getElementById("cd-secs"),
  gateActionBtn: document.getElementById("gate-action-btn"),
  gatePasswordForm: document.getElementById("gate-password-form"),
  gatePasswordInput: document.getElementById("gate-password-input"),
  gateUnlockBtn: document.getElementById("gate-unlock-btn"),
  gateStatus: document.getElementById("gate-status"),

  adminKeyBtn: document.getElementById("admin-key-btn"),
  adminKeyModal: document.getElementById("admin-key-modal"),
  adminKeyForm: document.getElementById("admin-key-form"),
  adminKeyInput: document.getElementById("admin-key-input"),
  adminKeySubmit: document.getElementById("admin-key-submit"),
  adminKeyStatus: document.getElementById("admin-key-status"),
  adminSwitcher: document.getElementById("admin-switcher"),
  adminSelect: document.getElementById("admin-member-select"),
  adminLogoutBtn: document.getElementById("admin-logout-btn"),

  noteModal: document.getElementById("note-modal"),
  noteContent: document.getElementById("note-content"),
};

function populateCuttingMatRulers() {
  const horiz = Array.from({ length: 21 }, (_, i) => `<span>${i + 1}</span>`).join("");
  const vert = Array.from({ length: 11 }, (_, i) => `<span>${i + 1}</span>`).join("");
  if (els.rulerTop) els.rulerTop.innerHTML = horiz;
  if (els.rulerBottom) els.rulerBottom.innerHTML = horiz;
  if (els.rulerLeft) els.rulerLeft.innerHTML = vert;
  if (els.rulerRight) els.rulerRight.innerHTML = vert;
}

function formatPlainNote(note) {
  if (!note) return "";
  const parts = [
    note.salutation,
    "",
    ...(note.paragraphs || []).flatMap((p) => [p, ""]),
    note.signOff,
    note.signature,
  ];
  if (note.postscript) {
    parts.push("", note.postscript);
  }
  return parts.filter((v) => v !== undefined && v !== null).join("\n").trim();
}

function openPersonalNote(member) {
  const text = formatPlainNote(member.personalNote);
  if (!text) return;
  els.noteContent.textContent = text;
  els.noteModal.hidden = false;
}

function closePersonalNote() {
  els.noteModal.hidden = true;
}

async function init() {
  populateCuttingMatRulers();

  let oneko = initOneko({
    container: els.gateScreen,
    spriteUrl: "./assets/oneko.gif?v=58",
  });
  const radioAudio = new DorpsRadioAudio();
  let activeMember = null;
  let discordUser = null;
  let isLoggedIn = false;
  let isTimerDone = false;
  let unlockedVault = null;
  let isAdminKeyUnlocked = false;
  let loginErrorMsg = "";
  let failedKeyAttempts = 0;
  let cooldownUntil = 0;
  let cooldownInterval = null;
  let currentMagazine = null;
  let currentPages = null;
  let currentPagesMemberId = null;
  let hasFinishedBook = false;
  let isSavingPdf = false;
  let currentUnbox = null;
  let stageClickBound = false;
  let renderSeq = 0;

  els.noteModal.addEventListener("click", (e) => {
    if (e.target === els.noteModal) closePersonalNote();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.noteModal.hidden) closePersonalNote();
  });

  let isNightLamp = false;
  if (els.lampToggleBtn) {
    els.lampToggleBtn.addEventListener("click", () => {
      isNightLamp = !isNightLamp;
      document.body.classList.toggle("night-mode", isNightLamp);
      els.lampToggleBtn.dataset.night = isNightLamp ? "true" : "false";
      radioAudio.playLampSwitch(isNightLamp);
      currentUnbox?.setNightMode?.(isNightLamp);
    });
  }

  if (els.hiddenNoteBtn) {
    els.hiddenNoteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeMember) {
        radioAudio.playPaperUnfold();
        openPersonalNote(activeMember);
      }
    });
  }

  function showBookLoader() {
    if (!els.bookLoader) return;
    els.bookLoader.classList.remove("is-leaving");
    els.bookLoader.hidden = false;
  }

  function hideBookLoader() {
    if (!els.bookLoader) return;
    els.bookLoader.classList.add("is-leaving");
    window.setTimeout(() => {
      if (els.bookLoader.classList.contains("is-leaving")) {
        els.bookLoader.hidden = true;
      }
    }, 360);
  }

  async function mountMemberBook(member) {
    const seq = ++renderSeq;
    activeMember = member;
    showBookLoader();

    if (currentMagazine && typeof currentMagazine.destroy === "function") {
      try {
        currentMagazine.destroy();
      } catch {
        // Ignore teardown issues
      }
    }
    currentMagazine = null;
    els.magazineContainer.innerHTML = "";

    if (els.hiddenNoteBtn) {
      els.hiddenNoteBtn.hidden = true;
      els.hiddenNoteBtn.classList.remove("is-interactive");
    }
    if (els.burntMiniText) {
      els.burntMiniText.textContent = formatPlainNote(member.personalNote);
    }

    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((r) => window.setTimeout(r, 1500)),
        ]);
      } catch {
        // Fallback safely
      }
    }

    const [{ LeafThrough }, pages] = await Promise.all([
      import("leafthrough"),
      buildPageCanvases(
        member,
        unlockedVault?.SERVER_STATS,
        unlockedVault?.CUSTOM_EMOJI_URLS
      ),
    ]);

    if (seq !== renderSeq) return;

    currentPages = pages;
    currentPagesMemberId = member.id;
    hasFinishedBook = false;
    currentUnbox?.setUsbReady?.(false);

    const lastPageIndex = pages.length - 1;
    function syncNoteLayer(visiblePages) {
      if (!els.hiddenNoteBtn) return;
      const visible = visiblePages || [];
      const onLastSpread = visible.some((p) => p >= lastPageIndex - 2);
      const onBackCover = visible.includes(lastPageIndex);

      els.hiddenNoteBtn.hidden = !onLastSpread;
      els.hiddenNoteBtn.classList.toggle("is-interactive", onBackCover);

      if (onBackCover && !hasFinishedBook) {
        hasFinishedBook = true;
        currentUnbox?.setUsbReady?.(true);
      }
    }

    const magazine = new LeafThrough(els.magazineContainer, {
      pages,
      layout: "auto",
      pageAspect: 1380 / 1024,
      bleed: true,
      startPage: 0,
      label: `Dorps Wrapped 26 — ${member.nickname || member.name}`,
      paper: {
        grain: true,
        grainStrength: 0.14,
        inkGloss: 0.28,
        showThrough: 0.03,
        bulge: 1.0,
        wrinkles: 0.7,
        backColor: "#f5f1e7",
      },
      lighting: {
        shadows: true,
        shadowMapSize: 2048,
        floorShadow: 0.24,
      },
      motion: {
        speed: 1.0,
        curl: 1.05,
        dragDistance: 0.75,
        commitThreshold: 0.2,
      },
      onPageChange: (detail) => {
        syncNoteLayer(detail?.visiblePages);
      },
    });

    magazine.addEventListener("pagechange", (e) => {
      syncNoteLayer(e?.detail?.visiblePages);
    });

    currentMagazine = magazine;

    if (!stageClickBound) {
      stageClickBound = true;
      els.magazineStage.addEventListener("click", (e) => {
        if (!els.hiddenNoteBtn || els.hiddenNoteBtn.hidden) return;
        if (!els.hiddenNoteBtn.classList.contains("is-interactive")) return;
        const rect = els.hiddenNoteBtn.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          if (activeMember) openPersonalNote(activeMember);
        }
      });
    }

    // Wait briefly for LeafThrough's first rendered frames before fading out the blurred loader
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (seq === renderSeq) {
          hideBookLoader();
        }
      });
    });
  }

  async function renderPersonalNotePageCanvas(noteText) {
    const W = 1024;
    const H = 1380;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Draw photorealistic generated paper image full-bleed (fallback to parchment gradient)
    let drewPhoto = false;
    try {
      const paperImg = await new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = "./assets/note-paper.jpg?v=66";
      });
      ctx.drawImage(paperImg, 0, 0, W, H);
      drewPhoto = true;
    } catch {
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.08, W * 0.5, H * 0.5, H * 0.68);
      bg.addColorStop(0, "#f2e4c6");
      bg.addColorStop(0.68, "#e4cd9f");
      bg.addColorStop(0.9, "#c39d62");
      bg.addColorStop(1, "#6e3d16");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    if (!drewPhoto) {
      for (let i = 0; i < 1600; i++) {
        const x = Math.random() * W;
        const y = Math.random() * H;
        const len = 4 + Math.random() * 18;
        ctx.fillStyle = Math.random() > 0.5 ? "rgba(72, 38, 12, 0.04)" : "rgba(255, 244, 218, 0.045)";
        ctx.fillRect(x, y, len, 1.4);
      }
    }

    // Subtle soft warm edge vignette
    const edgeVig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.34, W * 0.5, H * 0.5, H * 0.64);
    edgeVig.addColorStop(0, "rgba(34, 13, 3, 0)");
    edgeVig.addColorStop(0.84, "rgba(56, 26, 7, 0.08)");
    edgeVig.addColorStop(1, "rgba(34, 13, 3, 0.28)");
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, W, H);

    // Word-wrap helper that preserves explicit blank lines & handles long tokens
    const wrapLines = (text, maxWidth) => {
      const out = [];
      const rawLines = String(text).replace(/\r\n/g, "\n").split("\n");
      for (const raw of rawLines) {
        if (raw.trim() === "") {
          out.push("");
          continue;
        }
        const words = raw.split(/\s+/);
        let current = "";
        for (const word of words) {
          const test = current ? `${current} ${word}` : word;
          if (ctx.measureText(test).width <= maxWidth) {
            current = test;
          } else {
            if (current) out.push(current);
            if (ctx.measureText(word).width > maxWidth) {
              let chunk = "";
              for (const ch of word) {
                if (chunk && ctx.measureText(chunk + ch).width > maxWidth) {
                  out.push(chunk);
                  chunk = ch;
                } else {
                  chunk += ch;
                }
              }
              current = chunk;
            } else {
              current = word;
            }
          }
        }
        if (current) out.push(current);
      }
      return out;
    };

    const padX = 102;
    const padY = 112;
    const maxW = W - padX * 2;
    const maxH = H - padY * 2;

    // Dynamically pick the largest handwritten font size that fits cleanly on ONE page
    let fontSize = 62;
    let lineHeight = fontSize * 1.24;
    let wrapped = [];
    while (fontSize >= 18) {
      ctx.font = `400 ${fontSize}px "Reenie Beanie", cursive`;
      lineHeight = fontSize * 1.24;
      wrapped = wrapLines(noteText, maxW);
      const totalH = wrapped.length * lineHeight;
      if (totalH <= maxH) break;
      fontSize -= 2;
    }

    // Blend dark ink into the real paper grain and fold crease
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "rgba(30, 18, 8, 0.9)";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = `400 ${fontSize}px "Reenie Beanie", cursive`;

    const totalH = wrapped.length * lineHeight;
    let y = totalH < maxH * 0.85 ? padY + (maxH - totalH) * 0.42 : padY;
    for (const line of wrapped) {
      if (line !== "") {
        ctx.fillText(line, padX, y);
      }
      y += lineHeight;
    }
    ctx.restore();

    return canvas;
  }

  async function saveMemberBookletPdf(member) {
    if (!member || isSavingPdf) return false;
    isSavingPdf = true;
    currentUnbox?.setUsbSaving?.(true, "Preparing booklet PDF...");

    try {
      let pages = currentPages && currentPagesMemberId === member.id ? currentPages : null;
      if (document.fonts && typeof document.fonts.load === "function") {
        try {
          await Promise.race([
            Promise.all([
              document.fonts.load('400 62px "Reenie Beanie"'),
              document.fonts.ready,
            ]),
            new Promise((r) => window.setTimeout(r, 1500)),
          ]);
        } catch {
          // Fallback safely
        }
      }

      if (!pages || pages.length === 0) {
        pages = await buildPageCanvases(
          member,
          unlockedVault?.SERVER_STATS,
          unlockedVault?.CUSTOM_EMOJI_URLS
        );
      }

      const exportPages = [...pages];
      const noteText = formatPlainNote(member.personalNote);
      if (noteText) {
        exportPages.push(await renderPersonalNotePageCanvas(noteText));
      }

      const pdfBlob = await buildPdfFromCanvases(exportPages, {
        pageW: 512,
        pageH: 690,
        quality: 0.92,
        onProgress: (done, total) => {
          currentUnbox?.setUsbSaving?.(true, `Building PDF (${done}/${total})...`);
        },
      });

      const rawName = String(member.nickname || member.name || "member");
      const safeSlug = rawName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "member";
      const fileName = `Dorps-Wrapped-26-${safeSlug}.pdf`;
      downloadBlob(pdfBlob, fileName);
      currentUnbox?.setUsbSaving?.(false, `Saved ${fileName}`, 3200);
      return true;
    } catch (err) {
      console.error("Failed to save booklet PDF:", err);
      const reason = err?.message ? ` (${String(err.message).slice(0, 60)})` : "";
      currentUnbox?.setUsbSaving?.(false, `Could not save PDF${reason}`, 3800);
      return false;
    } finally {
      isSavingPdf = false;
    }
  }

  function showDeliverySlip(member, onSigned) {
    const overlay = els.deliverySlipOverlay;
    const canvas = els.deliverySigCanvas;
    if (!overlay || !canvas) {
      onSigned(null);
      return;
    }

    const nick = String(member.nickname || member.name || "MEMBER").toUpperCase();
    const initials = String(member.initials || nick.slice(0, 2)).toUpperCase();
    const totalMsgs = Number(member.messagesTotal || 0).toLocaleString("en-US");

    if (els.deliveryTracking) els.deliveryTracking.textContent = `DRP-2026-${initials}`;
    if (els.deliveryRecipient) els.deliveryRecipient.textContent = nick;
    if (els.deliveryWeight) els.deliveryWeight.textContent = `${totalMsgs} MSGS`;

    const sigWrap = canvas.parentElement;
    if (sigWrap) sigWrap.classList.remove("has-ink");
    if (els.deliveryStamp) els.deliveryStamp.classList.remove("is-stamped");
    overlay.classList.remove("is-leaving");
    overlay.hidden = false;

    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = "#19264a";

    // Ring the courier doorbell + knocks!
    try { radioAudio.playDoorbell(); } catch {}

    let drawing = false;
    let inkDist = 0;
    let finished = false;
    let lastX = 0;
    let lastY = 0;

    function toCanvasPt(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
        y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
      };
    }

    function completeSigning() {
      if (finished) return;
      finished = true;
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (els.deliveryQuickBtn) els.deliveryQuickBtn.onclick = null;
      if (els.deliveryClearBtn) els.deliveryClearBtn.onclick = null;
      if (els.deliveryDoneBtn) {
        els.deliveryDoneBtn.onclick = null;
        els.deliveryDoneBtn.disabled = true;
      }

      try { radioAudio.playStampThump(); } catch {}
      if (els.deliveryStamp) els.deliveryStamp.classList.add("is-stamped");

      window.setTimeout(() => {
        overlay.classList.add("is-leaving");
        window.setTimeout(() => {
          overlay.hidden = true;
          onSigned(canvas);
        }, 420);
      }, 620);
    }

    if (els.deliveryDoneBtn) els.deliveryDoneBtn.disabled = true;

    function onDown(e) {
      if (finished) return;
      e.preventDefault();
      drawing = true;
      const pt = toCanvasPt(e);
      lastX = pt.x;
      lastY = pt.y;
      if (sigWrap) sigWrap.classList.add("has-ink");
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      canvas.setPointerCapture?.(e.pointerId);
    }

    function onMove(e) {
      if (!drawing || finished) return;
      e.preventDefault();
      const pt = toCanvasPt(e);
      const d = Math.hypot(pt.x - lastX, pt.y - lastY);
      if (d < 0.5) return;
      inkDist += d;
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastX = pt.x;
      lastY = pt.y;
      if (inkDist >= 10 && els.deliveryDoneBtn) {
        els.deliveryDoneBtn.disabled = false;
      }
    }

    function onUp() {
      if (!drawing || finished) return;
      drawing = false;
    }

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    if (els.deliveryClearBtn) {
      els.deliveryClearBtn.onclick = () => {
        if (finished) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        inkDist = 0;
        if (sigWrap) sigWrap.classList.remove("has-ink");
        if (els.deliveryDoneBtn) els.deliveryDoneBtn.disabled = true;
      };
    }

    if (els.deliveryDoneBtn) {
      els.deliveryDoneBtn.onclick = () => {
        if (finished || inkDist < 10) return;
        completeSigning();
      };
    }

    if (els.deliveryQuickBtn) {
      els.deliveryQuickBtn.onclick = () => {
        if (finished) return;
        if (sigWrap) sigWrap.classList.add("has-ink");
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Auto-write a quick cursive signature if user clicks Quick Stamp
        ctx.save();
        ctx.font = '400 66px "Reenie Beanie", cursive';
        ctx.fillStyle = "#19264a";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(member.nickname || member.name || "Signed", canvas.width * 0.48, canvas.height * 0.54);
        ctx.restore();
        completeSigning();
      };
    }
  }

  function startUnboxingFlow(member) {
    els.magazineStage.hidden = true;

    // Remove oneko immediately so the cat never appears inside the 3D unboxing or book
    if (oneko) {
      oneko.destroy();
      oneko = null;
    }

    if (els.adminKeyBtn) els.adminKeyBtn.hidden = true;
    if (isAdminKeyUnlocked && unlockedVault && els.adminSwitcher) {
      populateAdminSwitcher(unlockedVault.MEMBERS, member.id);
      els.adminSwitcher.hidden = false;
    }

    // Reuse the blurred spinning loader while Three.js compiles shaders & warms up
    showBookLoader();

    // Let the loader paint for a frame before synchronous WebGL/texture setup
    window.requestAnimationFrame(() => {
      currentUnbox = createUnboxingExperience({
        stageEl: els.unboxStage,
        radioHitEl: els.radioHitZone,
        usbHitEl: els.usbHitZone,
        radioZoomHudEl: els.radioZoomHud,
        muteBtnEl: els.muteBtn,
        member,
        radioAudio,
        waitForStartThrow: true,
        onUsbClick: () => (activeMember ? saveMemberBookletPdf(activeMember) : Promise.resolve(false)),
        onUsbExportStateChange: (active) => {
          els.magazineStage.classList.toggle("is-usb-exporting", Boolean(active));
        },
        onSceneReady: () => {
          // Reveal the green cutting-mat grid, fade out the loader, show Desk Lamp toggle & Delivery Slip!
          els.gateScreen.classList.add("is-leaving");
          window.setTimeout(() => {
            els.gateScreen.hidden = true;
          }, 660);
          hideBookLoader();
          if (els.lampToggleBtn) {
            els.lampToggleBtn.hidden = false;
            els.lampToggleBtn.dataset.night = isNightLamp ? "true" : "false";
          }
          currentUnbox?.setNightMode?.(isNightLamp);
          window.setTimeout(() => {
            showDeliverySlip(member, (sigCanvas) => {
              if (sigCanvas) currentUnbox?.applySignatureStamp?.(sigCanvas);
              if (currentUnbox && typeof currentUnbox.startThrow === "function") {
                currentUnbox.startThrow();
              }
            });
          }, 220);
        },
        onCameraZoomChange: (zoomed) => {
          document.body.classList.toggle("is-radio-zoomed", zoomed);
          els.magazineStage.classList.toggle("is-camera-away", zoomed);
        },
        onMagazineReady: () => {
          els.magazineStage.hidden = false;
          mountMemberBook(member);
        },
      });
    });
  }

  function updateGateUI() {
    els.gateStatus.classList.remove("is-error");

    // Disable and hide the top-right code unlock icon once the countdown ends
    if (isTimerDone) {
      if (els.adminKeyBtn) els.adminKeyBtn.hidden = true;
      if (els.adminKeyModal) els.adminKeyModal.hidden = true;
    }

    if (!isDiscordConfigured()) {
      els.gateActionBtn.hidden = false;
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "Login with Discord";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      if (els.gatePasswordForm) els.gatePasswordForm.hidden = true;
      els.gateStatus.textContent = "Discord login is not configured yet.";
      els.gateStatus.hidden = false;
      return;
    }

    // If unlocked via top-right code icon key, unlock "See your wrapped" directly on the gate!
    if (isAdminKeyUnlocked && unlockedVault && activeMember) {
      if (els.gatePasswordForm) els.gatePasswordForm.hidden = true;
      els.gateActionBtn.hidden = false;
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "See your wrapped";
      els.gateActionBtn.classList.remove("is-discord");
      els.gateActionBtn.classList.add("is-ready");
      els.gateStatus.textContent = "";
      els.gateStatus.hidden = true;
      return;
    }

    if (!isLoggedIn) {
      els.gateActionBtn.hidden = false;
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "Login with Discord";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      if (els.gatePasswordForm) els.gatePasswordForm.hidden = true;
      if (loginErrorMsg) {
        els.gateStatus.textContent = loginErrorMsg;
        els.gateStatus.classList.add("is-error");
        els.gateStatus.hidden = false;
      } else {
        els.gateStatus.hidden = true;
      }
      return;
    }

    if (!isTimerDone) {
      els.gateActionBtn.hidden = false;
      els.gateActionBtn.disabled = true;
      els.gateActionBtn.textContent = `Logged in as @${discordUser.username}`;
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      if (els.gatePasswordForm) els.gatePasswordForm.hidden = true;
      els.gateStatus.textContent = "Unlocks December 25, 2026 at 2:30 PM GMT when the timer hits 0.";
      els.gateStatus.hidden = false;
      return;
    }

    if (!unlockedVault) {
      els.gateActionBtn.hidden = true;
      if (els.gatePasswordForm) {
        els.gatePasswordForm.hidden = false;
        if (els.gatePasswordInput && Date.now() >= cooldownUntil) {
          els.gatePasswordInput.focus();
        }
      }
      els.gateStatus.textContent = `Logged in as @${discordUser.username}. Enter the password to unlock.`;
      els.gateStatus.hidden = false;
      return;
    }

    if (els.gatePasswordForm) els.gatePasswordForm.hidden = true;
    els.gateActionBtn.hidden = false;

    if (!activeMember) {
      const badName = discordUser?.username || "this account";
      clearDiscordUser();
      discordUser = null;
      isLoggedIn = false;
      loginErrorMsg = `Sorry, there's no Dorps Wrapped for @${badName}.`;
      updateGateUI();
      return;
    }

    els.gateActionBtn.disabled = false;
    els.gateActionBtn.textContent = "See your wrapped";
    els.gateActionBtn.classList.remove("is-discord");
    els.gateActionBtn.classList.add("is-ready");
    els.gateStatus.textContent = "";
    els.gateStatus.hidden = true;
  }

  const countdown = createCountdown({
    targetISO: CONFIG.unlockDateISO,
    onTick: ({ days, hours, mins, secs }) => {
      els.cdDays.textContent = days;
      els.cdHours.textContent = hours;
      els.cdMins.textContent = mins;
      els.cdSecs.textContent = secs;
    },
    onUnlock: () => {
      isTimerDone = true;
      updateGateUI();
    },
  });
  countdown.start();
  if (countdown.isUnlocked()) {
    isTimerDone = true;
  }

  function applyCooldownUI(statusEl, inputEl, submitBtn) {
    if (cooldownInterval) {
      window.clearInterval(cooldownInterval);
      cooldownInterval = null;
    }
    const tick = () => {
      const remaining = Math.ceil((cooldownUntil - Date.now()) / 1000);
      if (remaining > 0) {
        if (inputEl) inputEl.disabled = true;
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Unlock";
        }
        if (statusEl) {
          statusEl.textContent = `Too many attempts. Try again in ${remaining}s.`;
          statusEl.classList.add("is-error");
          statusEl.hidden = false;
        }
        return false;
      }
      if (inputEl) inputEl.disabled = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Unlock";
      }
      if (cooldownInterval) {
        window.clearInterval(cooldownInterval);
        cooldownInterval = null;
      }
      if (statusEl) {
        statusEl.textContent = "Incorrect key. Try again.";
      }
      return true;
    };
    if (!tick()) {
      cooldownInterval = window.setInterval(tick, 250);
    }
  }

  async function tryUnlockWithKey(rawKey, statusEl, inputEl, submitBtn) {
    if (Date.now() < cooldownUntil) {
      applyCooldownUI(statusEl, inputEl, submitBtn);
      return null;
    }
    const key = (rawKey || "").trim();
    if (!key) {
      if (statusEl) {
        statusEl.textContent = "Please enter the unlock key.";
        statusEl.classList.add("is-error");
        statusEl.hidden = false;
      }
      return null;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Unlocking…";
    }
    if (statusEl) {
      statusEl.classList.remove("is-error");
      statusEl.textContent = "Decrypting…";
      statusEl.hidden = false;
    }

    let vault = null;
    try {
      vault = await decryptVault(ENCRYPTED_DATA, key);
    } catch {
      failedKeyAttempts += 1;
      if (failedKeyAttempts >= 3) {
        cooldownUntil = Date.now() + 10000;
        applyCooldownUI(statusEl, inputEl, submitBtn);
      } else {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Unlock";
        }
        if (statusEl) {
          statusEl.textContent = "Incorrect key. Try again.";
          statusEl.classList.add("is-error");
          statusEl.hidden = false;
        }
        if (inputEl) {
          inputEl.select();
          inputEl.focus();
        }
      }
      return null;
    }

    failedKeyAttempts = 0;
    cooldownUntil = 0;
    if (cooldownInterval) {
      window.clearInterval(cooldownInterval);
      cooldownInterval = null;
    }
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Unlock";
    }
    return vault;
  }

  if (els.gatePasswordForm) {
    els.gatePasswordForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isLoggedIn || !isTimerDone) return;
      const vault = await tryUnlockWithKey(
        els.gatePasswordInput?.value,
        els.gateStatus,
        els.gatePasswordInput,
        els.gateUnlockBtn
      );
      if (!vault) return;

      unlockedVault = vault;
      activeMember = resolveMemberFromDiscordUser(discordUser, vault.MEMBERS);
      if (els.gatePasswordInput) els.gatePasswordInput.value = "";
      updateGateUI();
    });
  }

  function populateAdminSwitcher(membersMap, selectedId) {
    if (!els.adminSelect || !membersMap) return;
    const sorted = Object.values(membersMap).sort((a, b) => b.messagesTotal - a.messagesTotal);
    els.adminSelect.innerHTML = sorted
      .map(
        (m) =>
          `<option value="${m.id}" ${m.id === selectedId ? "selected" : ""}>${m.nickname || m.name} (@${m.name})</option>`
      )
      .join("");
  }

  function openAdminKeyModal() {
    if (isTimerDone || !els.adminKeyModal) return;
    if (Date.now() < cooldownUntil) {
      els.adminKeyModal.hidden = false;
      applyCooldownUI(els.adminKeyStatus, els.adminKeyInput, els.adminKeySubmit);
      return;
    }
    if (els.adminKeyStatus) {
      els.adminKeyStatus.hidden = true;
      els.adminKeyStatus.classList.remove("is-error");
    }
    els.adminKeyModal.hidden = false;
    if (els.adminKeyInput) {
      els.adminKeyInput.disabled = false;
      els.adminKeyInput.value = "";
      els.adminKeyInput.focus();
    }
    if (els.adminKeySubmit) {
      els.adminKeySubmit.disabled = false;
      els.adminKeySubmit.textContent = "Unlock";
    }
  }

  function closeAdminKeyModal() {
    if (els.adminKeyModal) els.adminKeyModal.hidden = true;
  }

  if (els.adminKeyBtn) {
    els.adminKeyBtn.addEventListener("click", openAdminKeyModal);
  }
  if (els.adminKeyModal) {
    els.adminKeyModal.addEventListener("click", (e) => {
      if (e.target === els.adminKeyModal) closeAdminKeyModal();
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && els.adminKeyModal && !els.adminKeyModal.hidden) {
      closeAdminKeyModal();
    }
  });

  if (els.adminKeyForm) {
    els.adminKeyForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (isTimerDone) return;
      const vault = await tryUnlockWithKey(
        els.adminKeyInput?.value,
        els.adminKeyStatus,
        els.adminKeyInput,
        els.adminKeySubmit
      );
      if (!vault) return;

      unlockedVault = vault;
      isAdminKeyUnlocked = true;
      const sorted = Object.values(vault.MEMBERS).sort(
        (a, b) => b.messagesTotal - a.messagesTotal
      );
      activeMember =
        (discordUser && resolveMemberFromDiscordUser(discordUser, vault.MEMBERS)) ||
        sorted[0];

      if (els.adminKeyInput) els.adminKeyInput.value = "";
      closeAdminKeyModal();
      if (els.adminKeyBtn) els.adminKeyBtn.hidden = true;
      updateGateUI();
    });
  }

  if (els.adminSelect) {
    els.adminSelect.addEventListener("change", (e) => {
      if (!isAdminKeyUnlocked || !unlockedVault) return;
      const next = unlockedVault.MEMBERS[e.target.value];
      if (next) {
        activeMember = next;
        if (els.deliverySlipOverlay) els.deliverySlipOverlay.hidden = true;
        if (currentUnbox) currentUnbox.skipToBook();
        closePersonalNote();
        els.magazineStage.hidden = false;
        mountMemberBook(next);
      }
    });
  }

  if (els.adminLogoutBtn) {
    els.adminLogoutBtn.addEventListener("click", () => {
      unlockedVault = null;
      isAdminKeyUnlocked = false;
      activeMember = null;
      window.location.href = window.location.pathname;
    });
  }

  els.gateActionBtn.addEventListener("click", () => {
    if (!isDiscordConfigured()) {
      els.gateStatus.textContent = "Add your Discord App Client ID in data/members.js to enable login.";
      els.gateStatus.hidden = false;
      return;
    }

    if (isAdminKeyUnlocked && unlockedVault && activeMember) {
      startUnboxingFlow(activeMember);
      return;
    }

    if (!isLoggedIn) {
      loginErrorMsg = "";
      startDiscordLogin();
      return;
    }

    if (isTimerDone && unlockedVault && activeMember) {
      startUnboxingFlow(activeMember);
    }
  });

  discordUser = await handleOAuthCallbackIfPresent();
  if (discordUser) {
    isLoggedIn = true;
  }
  activeMember = null;
  updateGateUI();
}

init();
