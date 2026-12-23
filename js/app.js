/**
 * Dorps Wrapped 26 — Main Application Controller
 * ----------------------------------------------
 * - Minimalistic countdown until Dec 25, 2026 + Discord-only auth
 * - Interactive 3D cardboard parcel unboxing -> 3D pocket radio + music + bottom-left mute button
 * - Discards empty box and reveals LeafThrough 3D magazine + hidden burnt-edge note behind back cover
 */

import { CONFIG, ENCRYPTED_DATA } from "../data/members.js?v=42";
import { createCountdown } from "./countdown.js?v=42";
import { buildPageCanvases } from "./pageCanvases.js?v=42";
import { DorpsRadioAudio } from "./radioAudio.js?v=42";
import { createUnboxingExperience } from "./unbox.js?v=42";
import { decryptVault } from "./cryptoVault.js?v=42";
import {
  isDiscordConfigured,
  startDiscordLogin,
  clearDiscordUser,
  handleOAuthCallbackIfPresent,
  resolveMemberFromDiscordUser,
} from "./auth.js?v=42";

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

  const radioAudio = new DorpsRadioAudio();
  let activeMember = null;
  let discordUser = null;
  let isLoggedIn = false;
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

  function updateGateUI() {
    els.gateStatus.classList.remove("is-error");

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

    if (!isLoggedIn) {
      els.gateActionBtn.hidden = false;
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "Login with Discord";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      if (els.gatePasswordForm) els.gatePasswordForm.hidden = true;
      els.gateStatus.hidden = true;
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
        if (els.gatePasswordInput) els.gatePasswordInput.focus();
      }
      els.gateStatus.textContent = `Logged in as @${discordUser.username}. Enter the password to unlock.`;
      els.gateStatus.hidden = false;
      return;
    }

    if (els.gatePasswordForm) els.gatePasswordForm.hidden = true;
    els.gateActionBtn.hidden = false;

    if (!activeMember) {
      els.gateActionBtn.disabled = false;
      els.gateActionBtn.textContent = "Switch Discord Account";
      els.gateActionBtn.classList.remove("is-ready");
      els.gateActionBtn.classList.add("is-discord");
      els.gateStatus.textContent = `Logged in as @${discordUser.username}, but this account isn't in Le Dorps Wrapped 26.`;
      els.gateStatus.hidden = false;
      return;
    }

    els.gateActionBtn.disabled = false;
    els.gateActionBtn.textContent = "View your Dorps Wrapped";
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

  if (els.gatePasswordForm) {
    els.gatePasswordForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!isLoggedIn || !isTimerDone) return;
      const pw = els.gatePasswordInput ? els.gatePasswordInput.value.trim() : "";
      if (!pw) {
        els.gateStatus.textContent = "Please enter the unlock password.";
        els.gateStatus.classList.add("is-error");
        els.gateStatus.hidden = false;
        return;
      }

      if (els.gateUnlockBtn) {
        els.gateUnlockBtn.disabled = true;
        els.gateUnlockBtn.textContent = "Unlocking…";
      }
      els.gateStatus.classList.remove("is-error");
      els.gateStatus.textContent = "Decrypting your Dorps Wrapped…";
      els.gateStatus.hidden = false;

      try {
        const vault = await decryptVault(ENCRYPTED_DATA, pw);
        unlockedVault = vault;
        activeMember = resolveMemberFromDiscordUser(discordUser, vault.MEMBERS);
        if (els.gatePasswordInput) els.gatePasswordInput.value = "";
        updateGateUI();
      } catch {
        els.gateStatus.textContent = "Incorrect password. Try again.";
        els.gateStatus.classList.add("is-error");
        els.gateStatus.hidden = false;
        if (els.gatePasswordInput) {
          els.gatePasswordInput.select();
          els.gatePasswordInput.focus();
        }
      } finally {
        if (els.gateUnlockBtn) {
          els.gateUnlockBtn.disabled = false;
          els.gateUnlockBtn.textContent = "Unlock";
        }
      }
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
    if (!els.adminKeyModal) return;
    if (els.adminKeyStatus) {
      els.adminKeyStatus.hidden = true;
      els.adminKeyStatus.classList.remove("is-error");
    }
    els.adminKeyModal.hidden = false;
    if (els.adminKeyInput) {
      els.adminKeyInput.value = "";
      els.adminKeyInput.focus();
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
      const key = els.adminKeyInput ? els.adminKeyInput.value.trim() : "";
      if (!key) {
        if (els.adminKeyStatus) {
          els.adminKeyStatus.textContent = "Please enter the unlock key.";
          els.adminKeyStatus.classList.add("is-error");
          els.adminKeyStatus.hidden = false;
        }
        return;
      }

      if (els.adminKeySubmit) {
        els.adminKeySubmit.disabled = true;
        els.adminKeySubmit.textContent = "Unlocking…";
      }
      if (els.adminKeyStatus) {
        els.adminKeyStatus.classList.remove("is-error");
        els.adminKeyStatus.textContent = "Decrypting…";
        els.adminKeyStatus.hidden = false;
      }

      try {
        const vault = await decryptVault(ENCRYPTED_DATA, key);
        unlockedVault = vault;
        const sorted = Object.values(vault.MEMBERS).sort(
          (a, b) => b.messagesTotal - a.messagesTotal
        );
        const initialMember =
          (discordUser && resolveMemberFromDiscordUser(discordUser, vault.MEMBERS)) ||
          sorted[0];
        activeMember = initialMember;

        if (els.adminKeyInput) els.adminKeyInput.value = "";
        closeAdminKeyModal();
        if (els.adminKeyBtn) els.adminKeyBtn.hidden = true;
        if (els.adminSwitcher) {
          populateAdminSwitcher(vault.MEMBERS, initialMember.id);
          els.adminSwitcher.hidden = false;
        }
        startUnboxingFlow(initialMember);
      } catch {
        if (els.adminKeyStatus) {
          els.adminKeyStatus.textContent = "Incorrect key. Try again.";
          els.adminKeyStatus.classList.add("is-error");
          els.adminKeyStatus.hidden = false;
        }
        if (els.adminKeyInput) {
          els.adminKeyInput.select();
          els.adminKeyInput.focus();
        }
      } finally {
        if (els.adminKeySubmit) {
          els.adminKeySubmit.disabled = false;
          els.adminKeySubmit.textContent = "Unlock";
        }
      }
    });
  }

  if (els.adminSelect) {
    els.adminSelect.addEventListener("change", (e) => {
      if (!unlockedVault) return;
      const next = unlockedVault.MEMBERS[e.target.value];
      if (next) {
        activeMember = next;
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

    if (!isLoggedIn) {
      startDiscordLogin();
      return;
    }

    if (isTimerDone && unlockedVault && !activeMember) {
      clearDiscordUser();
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
