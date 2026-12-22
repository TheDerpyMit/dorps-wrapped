/**
 * Dorps Wrapped 26 — Main Application Controller
 * ----------------------------------------------
 * - Normal countdown + 1 button ("Login with Discord" -> "View your Dorps Wrapped")
 * - Boots unified Three.js WebGL 3D wooden desk + curved bending-page book
 * - Opens personal handwritten note sheet when clicking the 3D tucked-in paper slip
 */

import { CONFIG, MEMBERS, DEFAULT_MEMBER_ID } from "../data/members.js";
import { DorpsBook3D } from "./book3d.js";
import { createCountdown } from "./countdown.js";
import {
  isDiscordConfigured,
  startDiscordLogin,
  handleOAuthCallbackIfPresent,
  resolveMemberFromDiscordUser,
} from "./auth.js";

const els = {
  scene3d: document.getElementById("scene-3d"),
  gateScreen: document.getElementById("gate-screen"),
  cdDays: document.getElementById("cd-days"),
  cdHours: document.getElementById("cd-hours"),
  cdMins: document.getElementById("cd-mins"),
  cdSecs: document.getElementById("cd-secs"),
  gateActionBtn: document.getElementById("gate-action-btn"),
  gateStatus: document.getElementById("gate-status"),

  noteModal: document.getElementById("note-modal"),
  noteClose: document.getElementById("note-close"),
  noteSalutation: document.getElementById("note-salutation"),
  noteBody: document.getElementById("note-body"),
  noteSignoff: document.getElementById("note-signoff"),
  noteSignature: document.getElementById("note-signature"),
  notePs: document.getElementById("note-ps"),
};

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
  // Wait for Inter & JetBrains Mono web fonts before drawing crisp CanvasTextures
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback sans-serif if font loading fails
    }
  }

  const urlParams = new URLSearchParams(window.location.search);
  const requestedMember = urlParams.get("member");
  let activeMember =
    (requestedMember && MEMBERS[requestedMember]) || MEMBERS[DEFAULT_MEMBER_ID];

  const discordUser = await handleOAuthCallbackIfPresent();
  if (discordUser) {
    const matched = resolveMemberFromDiscordUser(discordUser);
    if (matched) activeMember = matched;
  }

  // Boot unified Three.js 3D desk + curved-page book
  const book3d = new DorpsBook3D({
    containerEl: els.scene3d,
    onOpenNote: () => openPersonalNote(activeMember),
  });
  await book3d.loadMember(activeMember);

  // Note modal close handlers
  els.noteClose.addEventListener("click", closePersonalNote);
  els.noteModal.addEventListener("click", (e) => {
    if (e.target === els.noteModal) closePersonalNote();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.noteModal.hidden) closePersonalNote();
  });

  let isUnlocked = false;
  let isLoggedIn = Boolean(discordUser);

  function showBookScene() {
    els.gateScreen.hidden = true;
    book3d.setBookVisible(true);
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

  // Support ?preview=true to test the unlocked state immediately
  if (countdown.isUnlocked() || (CONFIG.allowPreviewBypass && urlParams.get("preview") === "true")) {
    isUnlocked = true;
  }
  updateGateButton();

  els.gateActionBtn.addEventListener("click", () => {
    if (isUnlocked) {
      showBookScene();
      return;
    }

    if (isDiscordConfigured()) {
      if (!isLoggedIn) {
        startDiscordLogin();
      }
      return;
    }

    // Demo mode (before Discord Client ID is pasted): clicking Login transitions
    // directly into the unlocked "View your Dorps Wrapped" button so you can test it!
    isUnlocked = true;
    updateGateButton();
  });
}

init();
