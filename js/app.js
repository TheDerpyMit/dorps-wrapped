/**
 * Dorps Wrapped 26 — Main Application Controller
 * ----------------------------------------------
 * - Minimalistic countdown until Dec 25, 2026 + Discord-only auth (Mit admin bypass + switcher)
 * - Interactive 3D cardboard parcel unboxing -> 3D pocket radio + music + bottom-left mute button
 * - Discards empty box and reveals LeafThrough 3D magazine + hidden burnt-edge note behind back cover
 */

import { CONFIG, MEMBERS } from "../data/members.js?v=26";
import { createCountdown } from "./countdown.js?v=26";
import { buildPageCanvases } from "./pageCanvases.js?v=26";
import { DorpsRadioAudio } from "./radioAudio.js?v=26";
import { createUnboxingExperience } from "./unbox.js?v=26";
import {
  isDiscordConfigured,
  isAdminUser,
  startDiscordLogin,
  clearDiscordUser,
  handleOAuthCallbackIfPresent,
  resolveMemberFromDiscordUser,
} from "./auth.js?v=26";

const els = {
  rulerTop: document.getElementById("ruler-top"),
  rulerBottom: document.getElementById("ruler-bottom"),
  rulerLeft: document.getElementById("ruler-left"),
  rulerRight: document.getElementById("ruler-right"),

  gateScreen: document.getElementById("gate-screen"),
  unboxStage: document.getElementById("unbox-stage"),
  radioHitZone: document.getElementById("radio-hit-zone"),
  radioZoomHud: document.getElementById("radio-zoom-hud"),
  muteBtn: document.getElementById("mute-btn"),

  magazineStage: document.getElementById("magazine-stage"),
  magazineContainer: document.getElementById("magazine-container"),
  hiddenNoteBtn: document.getElementById("hidden-burnt-note"),
  burntMiniText: document.getElementById("burnt-mini-text"),
  bookLoader: document.getElementById("book-loader"),

  adminSwitcher: document.getElementById("admin-switcher"),
  adminSelect: document.getElementById("admin-member-select"),
  adminLogoutBtn: document.getElementById("admin-logout-btn"),

  cdDays: document.getElementById("cd-days"),
  cdHours: document.getElementById("cd-hours"),
  cdMins: document.getElementById("cd-mins"),
  cdSecs: document.getElementById("cd-secs"),
  gateActionBtn: document.getElementById("gate-action-btn"),
  gateStatus: document.getElementById("gate-status"),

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

  const radioAudio = new DorpsRadioAudio();
  let activeMember = null;
  let discordUser = null;
  let isLoggedIn = false;
  let isAdmin = false;
  let isTimerDone = false;
  let currentMagazine = null;
  let currentUnbox = null;
  let stageClickBound = false;
  let renderSeq = 0;

  els.noteModal.addEventListener("click", (e) => {
    if (e.target === els.noteModal) closePersonalNote();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.noteModal.hidden) closePersonalNote();
  });

  if (els.hiddenNoteBtn) {
    els.hiddenNoteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (activeMember) openPersonalNote(activeMember);
    });
  }

  function populateAdminSwitcher(selectedId) {
    if (!els.adminSelect) return;
    const sorted = Object.values(MEMBERS).sort((a, b) => b.messagesTotal - a.messagesTotal);
    els.adminSelect.innerHTML = sorted
      .map(
        (m) =>
          `<option value="${m.id}" ${m.id === selectedId ? "selected" : ""}>${m.nickname || m.name} (@${m.name})</option>`
      )
      .join("");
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
      buildPageCanvases(member),
    ]);

    if (seq !== renderSeq) return;

    const lastPageIndex = pages.length - 1;
    function syncNoteLayer(visiblePages) {
      if (!els.hiddenNoteBtn) return;
      const visible = visiblePages || [];
      const onLastSpread = visible.some((p) => p >= lastPageIndex - 2);
      const onBackCover = visible.includes(lastPageIndex);

      els.hiddenNoteBtn.hidden = !onLastSpread;
      els.hiddenNoteBtn.classList.toggle("is-interactive", onBackCover);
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

  function startUnboxingFlow(member) {
    els.gateScreen.hidden = true;
    els.magazineStage.hidden = true;

    if (isAdmin && els.adminSwitcher) {
      populateAdminSwitcher(member.id);
      els.adminSwitcher.hidden = false;
    }

    currentUnbox = createUnboxingExperience({
      stageEl: els.unboxStage,
      radioHitEl: els.radioHitZone,
      radioZoomHudEl: els.radioZoomHud,
      muteBtnEl: els.muteBtn,
      member,
      radioAudio,
      onCameraZoomChange: (zoomed) => {
        document.body.classList.toggle("is-radio-zoomed", zoomed);
        els.magazineStage.classList.toggle("is-camera-away", zoomed);
      },
      onMagazineReady: () => {
        els.magazineStage.hidden = false;
        mountMemberBook(member);
      },
    });
  }

  if (els.adminSelect) {
    els.adminSelect.addEventListener("change", (e) => {
      if (!isAdmin) return;
      const next = MEMBERS[e.target.value];
      if (next) {
        if (currentUnbox) {
          currentUnbox.skipToBook();
        }
        closePersonalNote();
        els.magazineStage.hidden = false;
        mountMemberBook(next);
      }
    });
  }

  if (els.adminLogoutBtn) {
    els.adminLogoutBtn.addEventListener("click", () => {
      clearDiscordUser();
      window.location.href = window.location.pathname;
    });
  }

  function updateGateUI() {
    if (!isDiscordConfigured()) {
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "Login with Discord";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      els.gateStatus.textContent = "Discord login is not configured yet.";
      els.gateStatus.hidden = false;
      return;
    }

    if (!isLoggedIn) {
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "Login with Discord";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      els.gateStatus.hidden = true;
      return;
    }

    if (!activeMember) {
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "Switch Discord Account";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      els.gateStatus.textContent = `Logged in as @${discordUser.username}, but this account isn't in Le Dorps Wrapped 26.`;
      els.gateStatus.hidden = false;
      return;
    }

    if (isTimerDone || isAdmin) {
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "View your Dorps Wrapped";
      els.gateActionBtn.classList.remove("is-discord");
      els.gateActionBtn.classList.add("is-ready");
      els.gateStatus.textContent =
        isAdmin && !isTimerDone
          ? `Logged in as ${activeMember.nickname || activeMember.name} (Admin access).`
          : "";
      els.gateStatus.hidden = !els.gateStatus.textContent;
    } else {
      els.gateActionBtn.disabled = true;
      els.gateActionBtn.textContent = `Logged in as ${activeMember.nickname || activeMember.name}`;
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      els.gateStatus.textContent = "Unlocks December 25, 2026 when the timer hits 0.";
      els.gateStatus.hidden = false;
    }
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

  els.gateActionBtn.addEventListener("click", () => {
    if (!isDiscordConfigured()) {
      els.gateStatus.textContent = "Add your Discord App Client ID in data/members.js to enable login.";
      els.gateStatus.hidden = false;
      return;
    }

    if (!isLoggedIn) {
      startDiscordLogin();
      return;
    }

    if (!activeMember) {
      clearDiscordUser();
      startDiscordLogin();
      return;
    }

    if (isTimerDone || isAdmin) {
      startUnboxingFlow(activeMember);
    }
  });

  discordUser = await handleOAuthCallbackIfPresent();
  if (discordUser) {
    isLoggedIn = true;
    isAdmin = isAdminUser(discordUser);
    activeMember = resolveMemberFromDiscordUser(discordUser);
  } else {
    activeMember = null;
  }
  updateGateUI();
}

init();
