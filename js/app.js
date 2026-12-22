/**
 * Dorps Wrapped 26 — Main Application Controller (dmtrbrl/leafthrough + Cutting Mat)
 */

import { CONFIG, MEMBERS, DEFAULT_MEMBER_ID } from "../data/members.js?v=8";
import { createCountdown } from "./countdown.js?v=8";
import { buildPageCanvases } from "./pageCanvases.js?v=8";
import {
  isDiscordConfigured,
  startDiscordLogin,
  handleOAuthCallbackIfPresent,
  resolveMemberFromDiscordUser,
} from "./auth.js?v=8";

const els = {
  rulerTop: document.getElementById("ruler-top"),
  rulerBottom: document.getElementById("ruler-bottom"),
  rulerLeft: document.getElementById("ruler-left"),
  rulerRight: document.getElementById("ruler-right"),

  gateScreen: document.getElementById("gate-screen"),
  magazineStage: document.getElementById("magazine-stage"),
  magazineContainer: document.getElementById("magazine-container"),
  noteSlip: document.getElementById("tucked-note-slip"),
  slipLabel: document.getElementById("slip-hand-label"),

  cdDays: document.getElementById("cd-days"),
  cdHours: document.getElementById("cd-hours"),
  cdMins: document.getElementById("cd-mins"),
  cdSecs: document.getElementById("cd-secs"),
  gateActionBtn: document.getElementById("gate-action-btn"),
  gateDemoBtn: document.getElementById("gate-demo-btn"),
  gateStatus: document.getElementById("gate-status"),

  noteModal: document.getElementById("note-modal"),
  noteClose: document.getElementById("note-close"),
  noteSalutation: document.getElementById("note-salutation"),
  noteBody: document.getElementById("note-body"),
  noteSignoff: document.getElementById("note-signoff"),
  noteSignature: document.getElementById("note-signature"),
  notePs: document.getElementById("note-ps"),
};

function populateCuttingMatRulers() {
  const horiz = Array.from({ length: 21 }, (_, i) => `<span>${i + 1}</span>`).join("");
  const vert = Array.from({ length: 11 }, (_, i) => `<span>${i + 1}</span>`).join("");
  if (els.rulerTop) els.rulerTop.innerHTML = horiz;
  if (els.rulerBottom) els.rulerBottom.innerHTML = horiz;
  if (els.rulerLeft) els.rulerLeft.innerHTML = vert;
  if (els.rulerRight) els.rulerRight.innerHTML = vert;
}

function openPersonalNote(member) {
  const note = member.personalNote;
  if (!note) return;

  els.noteSalutation.textContent = note.salutation;
  els.noteBody.innerHTML = note.paragraphs
    .map((p) => `<p>${p.replaceAll("<", "&lt;")}</p>`)
    .join("");
  els.noteSignoff.textContent = note.signOff;
  els.noteSignature.textContent = note.signature;
  els.notePs.textContent = note.postscript || "";
  els.notePs.hidden = !note.postscript;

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

  // Note modal close handlers
  els.noteClose.addEventListener("click", closePersonalNote);
  els.noteModal.addEventListener("click", (e) => {
    if (e.target === els.noteModal) closePersonalNote();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.noteModal.hidden) closePersonalNote();
  });

  // Tucked-in personal note paper slip
  if (els.noteSlip) {
    els.noteSlip.addEventListener("click", (e) => {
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

    if (els.slipLabel) {
      els.slipLabel.textContent = `for ${activeMember.shortName.toLowerCase()}`;
    }

    // Ensure fonts are loaded before rendering crisp page canvases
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

    new LeafThrough(els.magazineContainer, {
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

  // 1. Start countdown immediately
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

  // 2. Resolve Discord OAuth callback if present
  discordUser = await handleOAuthCallbackIfPresent();
  if (discordUser) {
    isLoggedIn = true;
    const matched = resolveMemberFromDiscordUser(discordUser);
    if (matched) activeMember = matched;
    updateGateButton();
  }
}

init();
