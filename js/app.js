/**
 * Dorps Wrapped 26 — Main Application Controller (dmtrbrl/leafthrough + Cutting Mat)
 */

import { CONFIG, MEMBERS, DEFAULT_MEMBER_ID } from "../data/members.js?v=10";
import { createCountdown } from "./countdown.js?v=10";
import { buildPageCanvases } from "./pageCanvases.js?v=10";
import {
  isDiscordConfigured,
  startDiscordLogin,
  handleOAuthCallbackIfPresent,
  resolveMemberFromDiscordUser,
} from "./auth.js?v=10";

const els = {
  rulerTop: document.getElementById("ruler-top"),
  rulerBottom: document.getElementById("ruler-bottom"),
  rulerLeft: document.getElementById("ruler-left"),
  rulerRight: document.getElementById("ruler-right"),

  gateScreen: document.getElementById("gate-screen"),
  magazineStage: document.getElementById("magazine-stage"),
  magazineContainer: document.getElementById("magazine-container"),
  hiddenNoteBtn: document.getElementById("hidden-burnt-note"),
  burntMiniText: document.getElementById("burnt-mini-text"),

  cdDays: document.getElementById("cd-days"),
  cdHours: document.getElementById("cd-hours"),
  cdMins: document.getElementById("cd-mins"),
  cdSecs: document.getElementById("cd-secs"),
  gateActionBtn: document.getElementById("gate-action-btn"),
  gateDemoBtn: document.getElementById("gate-demo-btn"),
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

  const urlParams = new URLSearchParams(window.location.search);
  const requestedMember = urlParams.get("member");
  let activeMember =
    (requestedMember && MEMBERS[requestedMember]) || MEMBERS[DEFAULT_MEMBER_ID];

  // Note modal close handlers (click outside or Escape)
  els.noteModal.addEventListener("click", (e) => {
    if (e.target === els.noteModal) closePersonalNote();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.noteModal.hidden) closePersonalNote();
  });

  // Clicking the small hidden burnt note revealed behind the last page
  if (els.hiddenNoteBtn) {
    els.hiddenNoteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openPersonalNote(activeMember);
    });
  }

  let isUnlocked = false;
  let isLoggedIn = false;
  let discordUser = null;
  let magazineMounted = false;

  async function showBookScene() {
    els.gateScreen.hidden = true;
    els.magazineStage.hidden = false;

    if (magazineMounted) return;
    magazineMounted = true;

    if (els.burntMiniText) {
      els.burntMiniText.textContent = formatPlainNote(activeMember.personalNote);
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
      buildPageCanvases(activeMember),
    ]);

    function syncNoteLayer(visiblePages) {
      if (!els.hiddenNoteBtn) return;
      const visible = visiblePages || [];
      const onLastSpread = visible.some((p) => p >= lastPageIndex - 2);
      const onBackCover = visible.includes(lastPageIndex);

      // Keep note physically in place BEHIND the right page as soon as you reach Spread 06
      // so dragging the last page over smoothly uncovers it (never pops in late!)
      els.hiddenNoteBtn.hidden = !onLastSpread;
      els.hiddenNoteBtn.classList.toggle("is-interactive", onBackCover);
    }

    const lastPageIndex = pages.length - 1;
    const magazine = new LeafThrough(els.magazineContainer, {
      pages,
      layout: "auto",
      pageAspect: 1380 / 1024,
      bleed: true,
      startPage: 0,
      label: `Dorps Wrapped 26 — ${activeMember.name}`,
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

    // Clicking on the revealed note area when on the back cover opens the note cleanly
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
        openPersonalNote(activeMember);
      }
    });
  }

  function updateGateButton() {
    if (isUnlocked) {
      els.gateActionBtn.textContent = "View your Dorps Wrapped";
      els.gateActionBtn.classList.remove("is-discord");
      els.gateActionBtn.classList.add("is-ready");
      els.gateStatus.hidden = true;
      return;
    }

    if (isLoggedIn && isDiscordConfigured()) {
      els.gateActionBtn.textContent = `Logged in as ${discordUser?.globalName || activeMember.shortName}`;
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      els.gateStatus.textContent = "Unlocks automatically when the countdown reaches zero.";
      els.gateStatus.hidden = false;
    } else {
      els.gateActionBtn.textContent = "Login with Discord";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      els.gateStatus.hidden = true;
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
      isUnlocked = true;
      updateGateButton();
    },
  });
  countdown.start();

  if (countdown.isUnlocked() || (CONFIG.allowPreviewBypass && urlParams.get("preview") === "true")) {
    isUnlocked = true;
  }
  updateGateButton();

  if (els.gateDemoBtn) {
    els.gateDemoBtn.hidden = !CONFIG.allowPreviewBypass;
    els.gateDemoBtn.addEventListener("click", showBookScene);
  }

  els.gateActionBtn.addEventListener("click", () => {
    if (isUnlocked) {
      showBookScene();
      return;
    }

    if (isDiscordConfigured()) {
      if (!isLoggedIn) startDiscordLogin();
      return;
    }

    isUnlocked = true;
    updateGateButton();
  });

  discordUser = await handleOAuthCallbackIfPresent();
  if (discordUser) {
    isLoggedIn = true;
    const matched = resolveMemberFromDiscordUser(discordUser);
    if (matched) activeMember = matched;
    updateGateButton();
  }
}

init();
