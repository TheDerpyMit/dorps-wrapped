/**
 * Dorps Wrapped 26 — Main Application Controller (Clean Desk Edition)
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
  gateScreen: document.getElementById("gate-screen"),
  passportStage: document.getElementById("passport-stage"),

  cdDays: document.getElementById("cd-days"),
  cdHours: document.getElementById("cd-hours"),
  cdMins: document.getElementById("cd-mins"),
  cdSecs: document.getElementById("cd-secs"),

  gateDiscordBtn: document.getElementById("gate-discord-btn"),
  gatePreviewBtn: document.getElementById("gate-preview-btn"),

  bookEl: document.getElementById("book"),
  anchorEl: document.getElementById("book-table-anchor"),
  shadowEl: document.getElementById("book-contact-shadow"),
  stackLeftEl: document.getElementById("stack-left"),
  stackRightEl: document.getElementById("stack-right"),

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
  const book = new PassportBook({
    bookEl: els.bookEl,
    anchorEl: els.anchorEl,
    shadowEl: els.shadowEl,
    stackLeftEl: els.stackLeftEl,
    stackRightEl: els.stackRightEl,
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

  const urlParams = new URLSearchParams(window.location.search);
  const requestedMember = urlParams.get("member");
  let activeMember =
    (requestedMember && MEMBERS[requestedMember]) || MEMBERS[DEFAULT_MEMBER_ID];

  // Check Discord OAuth callback / saved session
  const discordUser = await handleOAuthCallbackIfPresent();
  if (discordUser) {
    const matched = resolveMemberFromDiscordUser(discordUser);
    if (matched) activeMember = matched;
  }

  book.render(activeMember);

  function showPassportView() {
    els.gateScreen.hidden = true;
    els.passportStage.hidden = false;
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

  if (!CONFIG.allowPreviewBypass) {
    els.gatePreviewBtn.hidden = true;
  }
  if (countdown.isUnlocked() || (CONFIG.allowPreviewBypass && urlParams.get("preview") === "true")) {
    showPassportView();
  }

  els.gatePreviewBtn.addEventListener("click", showPassportView);

  els.gateDiscordBtn.addEventListener("click", () => {
    if (isDiscordConfigured()) {
      startDiscordLogin();
    } else {
      showPassportView();
    }
  });
}

init();
