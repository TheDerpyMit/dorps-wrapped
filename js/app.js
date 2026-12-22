/**
 * Dorps Wrapped 26 — Main Application Controller
 */

import { CONFIG, MEMBERS, DEFAULT_MEMBER_ID } from "../data/members.js";
import { PassportBook } from "./book.js";
import { createCountdown } from "./countdown.js";
import {
  isDiscordConfigured,
  startDiscordLogin,
  handleOAuthCallbackIfPresent,
  resolveMemberFromDiscordUser,
} from "./auth.js";

const els = {
  rulerTop: document.getElementById("ruler-top"),
  rulerBottom: document.getElementById("ruler-bottom"),
  rulerLeft: document.getElementById("ruler-left"),
  rulerRight: document.getElementById("ruler-right"),

  gateScreen: document.getElementById("gate-screen"),
  passportStage: document.getElementById("passport-stage"),

  cdDays: document.getElementById("cd-days"),
  cdHours: document.getElementById("cd-hours"),
  cdMins: document.getElementById("cd-mins"),
  cdSecs: document.getElementById("cd-secs"),

  gateDiscordBtn: document.getElementById("gate-discord-btn"),
  gatePreviewBtn: document.getElementById("gate-preview-btn"),
  topDiscordBtn: document.getElementById("btn-discord-auth"),
  discordBtnText: document.getElementById("discord-btn-text"),
  toggleLockBtn: document.getElementById("btn-toggle-lock"),

  memberSwitcherWrap: document.getElementById("member-switcher-wrap"),
  memberSelect: document.getElementById("member-select"),

  bookEl: document.getElementById("book"),
  tiltRigEl: document.getElementById("book-tilt-rig"),
  shadowEl: document.getElementById("book-shadow"),
  dotsEl: document.getElementById("spread-dots"),
  prevBtn: document.getElementById("btn-prev"),
  nextBtn: document.getElementById("btn-next"),

  noteModal: document.getElementById("note-modal"),
  noteClose: document.getElementById("note-close"),
  noteSalutation: document.getElementById("note-salutation"),
  noteBody: document.getElementById("note-body"),
  noteSignoff: document.getElementById("note-signoff"),
  noteSignature: document.getElementById("note-signature"),
  notePs: document.getElementById("note-ps"),

  toast: document.getElementById("toast"),
};

let toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    els.toast.hidden = true;
  }, 3400);
}

function populateCuttingMatRulers() {
  const horiz = Array.from({ length: 21 }, (_, i) => `<span>${i + 1}</span>`).join("");
  const vert = Array.from({ length: 11 }, (_, i) => `<span>${i + 1}</span>`).join("");
  els.rulerTop.innerHTML = horiz;
  els.rulerBottom.innerHTML = horiz;
  els.rulerLeft.innerHTML = vert;
  els.rulerRight.innerHTML = vert;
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

function populateMemberSwitcher(selectedId) {
  els.memberSelect.innerHTML = Object.values(MEMBERS)
    .map(
      (m) =>
        `<option value="${m.id}" ${m.id === selectedId ? "selected" : ""}>${m.name} (${m.handle})</option>`
    )
    .join("");
}

async function init() {
  populateCuttingMatRulers();

  const book = new PassportBook({
    bookEl: els.bookEl,
    tiltRigEl: els.tiltRigEl,
    shadowEl: els.shadowEl,
    dotsEl: els.dotsEl,
    prevBtn: els.prevBtn,
    nextBtn: els.nextBtn,
    onOpenNote: openPersonalNote,
  });

  // Note modal close handlers
  els.noteClose.addEventListener("click", closePersonalNote);
  els.noteModal.addEventListener("click", (e) => {
    if (e.target === els.noteModal) closePersonalNote();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.noteModal.hidden) closePersonalNote();
  });

  let activeMember = MEMBERS[DEFAULT_MEMBER_ID];

  // Check Discord OAuth callback / saved session
  const discordUser = await handleOAuthCallbackIfPresent();
  if (discordUser) {
    const matched = resolveMemberFromDiscordUser(discordUser);
    if (matched) {
      activeMember = matched;
      els.discordBtnText.textContent = `Signed in: ${discordUser.globalName}`;
      showToast(`Welcome back, ${discordUser.globalName}! Your passport is loaded.`);
    } else {
      els.discordBtnText.textContent = `${discordUser.globalName} (Guest)`;
      showToast("Discord signed in, but your ID isn't in data/members.js yet — showing demo passport.");
    }
  }

  populateMemberSwitcher(activeMember.id);
  book.render(activeMember);

  els.memberSelect.addEventListener("change", (e) => {
    const nextMember = MEMBERS[e.target.value];
    if (nextMember) {
      activeMember = nextMember;
      book.render(activeMember);
      showToast(`Previewing ${activeMember.name}'s passport`);
    }
  });

  function showPassportView() {
    els.gateScreen.hidden = true;
    els.passportStage.hidden = false;
    els.memberSwitcherWrap.hidden = !CONFIG.allowPreviewBypass;
    els.toggleLockBtn.hidden = !CONFIG.allowPreviewBypass;
  }

  function showGateView() {
    els.gateScreen.hidden = false;
    els.passportStage.hidden = true;
    els.memberSwitcherWrap.hidden = true;
    els.toggleLockBtn.hidden = true;
  }

  // Countdown Gate
  const countdown = createCountdown({
    targetISO: CONFIG.unlockDateISO,
    onTick: ({ days, hours, mins, secs }) => {
      els.cdDays.textContent = days;
      els.cdHours.textContent = hours;
      els.cdMins.textContent = mins;
      els.cdSecs.textContent = secs;
    },
    onUnlock: () => {
      showPassportView();
    },
  });
  countdown.start();

  // Preview mode button / URL param (?preview=true)
  const urlParams = new URLSearchParams(window.location.search);
  if (!CONFIG.allowPreviewBypass) {
    els.gatePreviewBtn.hidden = true;
  }
  if (countdown.isUnlocked() || (CONFIG.allowPreviewBypass && urlParams.get("preview") === "true")) {
    showPassportView();
  }

  els.gatePreviewBtn.addEventListener("click", () => {
    showPassportView();
    showToast("Demo Preview unlocked — switch members in the top bar!");
  });

  els.toggleLockBtn.addEventListener("click", () => {
    showGateView();
  });

  function handleDiscordAuthClick() {
    if (isDiscordConfigured()) {
      startDiscordLogin();
    } else {
      showPassportView();
      showToast("Add your Discord Client ID in data/members.js to enable live OAuth — opened Demo Mode!");
    }
  }

  els.gateDiscordBtn.addEventListener("click", handleDiscordAuthClick);
  els.topDiscordBtn.addEventListener("click", handleDiscordAuthClick);
}

init();
