/**
 * Page Spread Renderers for Dorps Wrapped 26 — Le Dorps Server Passport
 */

import { CONFIG, SERVER_STATS } from "../data/members.js";

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildDotMatrixEmblem() {
  // Stylized dotted "26" / passport wave emblem matching the reference cover
  const dots = [];
  const cols = 13;
  const rows = 13;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const topBand = r >= 1 && r <= 5 && c >= 2 && c <= 10 && r + c >= 4 && r + c <= 13;
      const botBand = r >= 7 && r <= 11 && c >= 2 && c <= 10 && r + c >= 10 && r + c <= 19;
      if (topBand || botBand) {
        const opacity = (0.45 + ((c / cols) * 0.55)).toFixed(2);
        dots.push(
          `<circle cx="${10 + c * 11}" cy="${10 + r * 11}" r="3.6" fill="#d8e1f5" opacity="${opacity}" />`
        );
      }
    }
  }
  return `<svg class="dot-emblem" viewBox="0 0 156 156" aria-hidden="true">${dots.join("")}</svg>`;
}

function buildMrz(member) {
  const cleanName = member.shortName.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const peak = member.busiestMonth.slice(0, 3).toUpperCase();
  const line1 = `P<DORP<<${cleanName}<<LE<DORPS<SERVER<2026`.padEnd(42, "<").slice(0, 42);
  const line2 = `DW26<<${member.activeDays}D<<${member.messagesTotal}MSG<<PEAK<${peak}`.padEnd(42, "<").slice(0, 42);
  return `${line1}<br>${line2}`;
}

export function buildPassportLeaves(member) {
  const peakMonthCount = Math.max(...member.monthlyActivity.map((m) => m.count), 1);
  const maxLeaderboardMsgs = Math.max(...SERVER_STATS.leaderboard.map((r) => r.messages), 1);

  const avatarMarkup = member.avatarUrl
    ? `<img src="${escapeHtml(member.avatarUrl)}" alt="${escapeHtml(member.name)} avatar" />`
    : `<div class="avatar-initials">${escapeHtml(member.initials)}</div>`;

  const monthStampsHtml = member.monthlyActivity
    .map((m) => {
      const isPeak = m.count === peakMonthCount && m.count > 0;
      const isActive = m.count > 0;
      const cls = isPeak ? "month-stamp peak" : isActive ? "month-stamp active" : "month-stamp";
      const label = isActive ? `${(m.count / 1000).toFixed(1)}k` : "QUIET";
      return `
        <div class="${cls}">
          <span class="month-stamp-m">${m.month}</span>
          <span class="month-stamp-v">${label}</span>
        </div>
      `;
    })
    .join("");

  const leaderboardHtml = SERVER_STATS.leaderboard
    .slice(0, 5)
    .map((entry, idx) => {
      const isMe = entry.id === member.id;
      const pct = Math.max(12, Math.round((entry.messages / maxLeaderboardMsgs) * 100));
      return `
        <div class="lb-row ${isMe ? "is-me" : ""}">
          <div class="lb-rank">#${idx + 1}</div>
          <div class="lb-name-wrap">
            <div class="lb-name">
              <span>${escapeHtml(entry.name)}</span>
              ${isMe ? `<span class="lb-you-pill">YOU</span>` : ""}
            </div>
            <div class="lb-bar-track">
              <div class="lb-bar-fill" style="width:${pct}%;background:${entry.color};"></div>
            </div>
          </div>
          <div class="lb-val">${fmt(entry.messages)}</div>
        </div>
      `;
    })
    .join("");

  const dayLabels = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
  const maxDayVal = Math.max(...member.weeklyActivity, 1);
  const weeklyBarsHtml = member.weeklyActivity
    .map((val, idx) => {
      const isPeak = val === maxDayVal;
      const h = Math.max(12, Math.round((val / maxDayVal) * 100));
      return `
        <div class="w-bar-col">
          <div class="w-bar ${isPeak ? "peak" : ""}" style="height:${h}%"></div>
          <span class="w-bar-day">${dayLabels[idx]}</span>
        </div>
      `;
    })
    .join("");

  const quotesHtml = member.quotes
    .map(
      (q) => `
        <article class="quote-card">
          <p class="quote-text">“${escapeHtml(q.text)}”</p>
          <div class="quote-meta">
            <span>— ${escapeHtml(q.author)}</span>
            <span>${escapeHtml(q.date)}</span>
          </div>
        </article>
      `
    )
    .join("");

  // 7 double-sided leaves -> 8 visual states (Closed Front, 6 Spreads, Closed Back)
  return [
    // LEAF 0: Front Cover | Spread 01 Left (Identity)
    {
      front: `
        <div class="peek-postcard">Greetings from</div>
        <div class="peek-nametag"></div>
        <div class="cover-leather">
          <div class="cover-spine-groove"></div>
          <div class="cover-top-row">
            <span>LE DORPS</span>
            <div class="cover-title-stack">
              <div class="cover-main-title">DORPS<br>WRAPPED 26</div>
            </div>
            <span>${CONFIG.year}</span>
          </div>
          <div class="cover-emblem-wrap">
            ${buildDotMatrixEmblem()}
          </div>
          <div>
            <div class="cover-owner">${escapeHtml(member.name)}</div>
            <div class="cover-tap-hint">CLICK TO OPEN PASSPORT →</div>
          </div>
        </div>
      `,
      back: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="page-tag-row">
              <span class="page-pill">№ 01</span>
              <span class="page-kicker">YOUR YEAR · IDENTITY</span>
            </div>
            <div class="id-top-grid">
              <div class="avatar-frame">${avatarMarkup}</div>
              <div class="id-quick-stats">
                <div class="id-stat-block">
                  <div class="id-stat-label">ACTIVE DAYS</div>
                  <div class="id-stat-val">${fmt(member.activeDays)}</div>
                </div>
                <div class="id-stat-block">
                  <div class="id-stat-label">TOTAL MESSAGES</div>
                  <div class="id-stat-val dark">${fmt(member.messagesTotal)}</div>
                </div>
              </div>
            </div>
            <div class="id-display-name">${escapeHtml(member.name)}</div>
            <div class="id-handle">${escapeHtml(member.handle)} · LE DORPS SERVER</div>
            <div class="mrz-box">${buildMrz(member)}</div>
          </div>
        </div>
      `,
    },

    // LEAF 1: Spread 01 Right (Monthly Stamps) | Spread 02 Left (Coral Messages Total)
    {
      front: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="perforated-edge">LEDORPS</div>
            <h2 class="stamped-headline">YOUR YEAR, STAMPED</h2>
            <p class="stamped-sub">
              You showed up on ${fmt(member.activeDays)} days in ${CONFIG.year}.
              ${escapeHtml(member.busiestMonth)} was your loudest month.
            </p>
            <div class="month-stamps-grid">${monthStampsHtml}</div>
            <div class="hello-sticker">
              <div class="hello-sticker-top">
                <strong>HELLO</strong>
                <span>my name is</span>
              </div>
              <div class="hello-sticker-name">${escapeHtml(member.shortName)}</div>
              <div class="hello-sticker-foot">LE DORPS · CLASS OF 2026</div>
            </div>
          </div>
        </div>
      `,
      back: `
        <div class="page-shell">
          <div class="page-surface theme-coral">
            <div class="page-tag-row">
              <span class="page-pill">№ 02</span>
              <span class="page-kicker">MESSAGES SENT</span>
            </div>
            <div class="giant-stat-num">${fmt(member.messagesTotal)}</div>
            <div class="giant-stat-caption">messages sent.</div>
            <div class="coral-subnote">
              ENOUGH TEXT TO FILL ${escapeHtml(member.bookEquivalent.toUpperCase())}
            </div>
          </div>
        </div>
      `,
    },

    // LEAF 2: Spread 02 Right (Coral Breakdown) | Spread 03 Left (Timer Channel)
    {
      front: `
        <div class="page-shell">
          <div class="page-surface theme-coral">
            <div class="perforated-edge">LEDORPS</div>
            <div class="ruled-breakdown">
              <div class="ruled-row">
                <span class="ruled-num">${fmt(member.avgPerDay)}</span>
                <span class="ruled-label">messages per active day</span>
              </div>
              <div class="ruled-row">
                <span class="ruled-num">${fmt(member.topChannelMessages)}</span>
                <span class="ruled-label">in ${escapeHtml(member.topChannel)}</span>
              </div>
              <div class="ruled-row">
                <span class="ruled-num">${fmt(member.longestStreak)} days</span>
                <span class="ruled-label">longest daily streak</span>
              </div>
            </div>
            <div class="archetype-stamp">
              <div class="archetype-stamp-top">LE DORPS SERVER</div>
              <div class="archetype-stamp-main">${escapeHtml(member.archetype)}</div>
              <div class="archetype-stamp-sub">${escapeHtml(member.archetypeSub)}</div>
            </div>
          </div>
        </div>
      `,
      back: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="page-tag-row">
              <span class="page-pill">№ 03</span>
              <span class="page-kicker">TIMER CHANNEL</span>
            </div>
            <div class="blue-hero-num">${fmt(member.timerChannel.numbersCounted)}</div>
            <div class="serif-stat-label">numbers counted in #timer.</div>

            <div class="secondary-blue-row">
              <span class="secondary-blue-num">${member.timerChannel.accuracy}%</span>
              <span class="secondary-blue-text">
                counting accuracy.<br>
                (${member.timerChannel.ruinedCount} ruined streak${member.timerChannel.ruinedCount === 1 ? "" : "s"})
              </span>
            </div>

            <div class="milestone-track-wrap">
              <div class="milestone-pill">
                <div class="milestone-fill" style="width:${member.timerChannel.progressPercent}%"></div>
                <span class="milestone-text">Road to ${escapeHtml(member.timerChannel.progressTarget)}</span>
              </div>
              <div class="milestone-ticks">
                <span>0</span>
                <span>2.5K</span>
                <span>${escapeHtml(member.timerChannel.progressTarget)} 🏁</span>
              </div>
            </div>
          </div>
        </div>
      `,
    },

    // LEAF 3: Spread 03 Right (Counting Marathon Bib) | Spread 04 Left (VC & Reactions)
    {
      front: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="perforated-edge">LEDORPS</div>
            <div class="race-bib">
              <div class="race-bib-header">DORPS COUNTING MARATHON · 2026</div>
              <div class="race-bib-body">
                <div class="race-bib-big">#${fmt(member.timerChannel.highestNumber)}</div>
                <div class="race-bib-sub">HIGHEST NUMBER REACHED</div>
              </div>
              <div class="race-bib-footer">SERVER RANK #${member.timerChannel.rank} IN #TIMER</div>
            </div>

            <div class="milestone-track-wrap">
              <p class="serif-stat-label" style="font-size:17px;">
                ${escapeHtml(member.timerChannel.milestoneLabel)}
              </p>
            </div>
          </div>
        </div>
      `,
      back: `
        <div class="page-shell">
          <div class="page-surface theme-mustard">
            <div class="page-tag-row">
              <span class="page-pill">№ 04</span>
              <span class="page-kicker">VOICE & REACTIONS</span>
            </div>
            <div class="mustard-big">${fmt(member.vcHours)}h</div>
            <div class="mustard-copy">
              spent in voice chat across ${fmt(member.vcSessions)} sessions
              (longest marathon: ${member.longestVcHours} hrs).
            </div>

            <div class="mustard-divider"></div>

            <div class="mustard-secondary">
              <span class="mustard-sec-num">${fmt(member.reactionsSent)}</span>
              <span class="mustard-sec-text">
                reactions dropped on your friends' messages.
              </span>
            </div>

            <div class="top-emoji-chip">
              <span>SIGNATURE REACTION</span>
              <span style="font-size:16px;">${member.topEmoji}</span>
            </div>
          </div>
        </div>
      `,
    },

    // LEAF 4: Spread 04 Right (Activity Leaderboard) | Spread 05 Left (Cobalt Rhythm)
    {
      front: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="perforated-edge">LEDORPS</div>
            <h2 class="lb-title">Activity Leaderboard.</h2>
            <div class="lb-sub">TOP YAPPERS OF LE DORPS SERVER · 2026</div>
            <div class="lb-list">${leaderboardHtml}</div>
          </div>
        </div>
      `,
      back: `
        <div class="page-shell">
          <div class="page-surface theme-cobalt">
            <div class="page-tag-row">
              <span class="page-pill">№ 05</span>
              <span class="page-kicker">YOUR RHYTHM</span>
            </div>
            <div class="cobalt-kicker">You're most active on</div>
            <div class="cobalt-big-serif">
              ${escapeHtml(member.peakDay)}
              <span>${escapeHtml(member.peakDayTime)}.</span>
            </div>

            <div class="rhythm-dial">
              <span class="rhythm-peak-label">YOUR PEAK</span>
              <span class="rhythm-peak-time">${escapeHtml(member.peakWindow)}</span>
            </div>

            <div class="weekly-bars">${weeklyBarsHtml}</div>
          </div>
        </div>
      `,
    },

    // LEAF 5: Spread 05 Right (Quotes About You) | Spread 06 Left (Exit 2026 Numbers)
    {
      front: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="perforated-edge">LEDORPS</div>
            <div class="quotes-header-row">
              <h2 class="quotes-title">What Le Dorps<br>says about you.</h2>
              <div class="mini-postcard">
                <div class="mini-postcard-top">Greetings from</div>
                <div class="mini-postcard-bot">LE DORPS</div>
              </div>
            </div>
            <div class="quotes-stack">${quotesHtml}</div>
          </div>
        </div>
      `,
      back: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="page-tag-row">
              <span class="page-pill">№ 06</span>
              <span class="page-kicker">EXIT 2026</span>
            </div>
            <h2 class="exit-title">Your year,<br>by the numbers.</h2>

            <div class="summary-row">
              <span class="summary-num">${fmt(member.messagesTotal)}</span>
              <span class="summary-pill coral">messages sent</span>
            </div>
            <div class="summary-row">
              <span class="summary-num">${fmt(member.vcHours)} hrs</span>
              <span class="summary-pill mustard">hours in VC</span>
            </div>
            <div class="summary-row">
              <span class="summary-num">${fmt(member.reactionsSent)}</span>
              <span class="summary-pill mint">reactions sent</span>
            </div>
            <div class="summary-row">
              <span class="summary-num">${fmt(member.timerChannel.numbersCounted)}</span>
              <span class="summary-pill coral">#timer counts</span>
            </div>
          </div>
        </div>
      `,
    },

    // LEAF 6: Spread 06 Right (Personal Handwritten Note + Stamps) | Back Cover
    {
      front: `
        <div class="page-shell">
          <div class="page-surface">
            <div class="perforated-edge">LEDORPS</div>
            <h2 class="exit-big-red">READY FOR<br>2027?</h2>

            <button class="note-envelope-btn" id="open-personal-note-btn" type="button" data-no-flip="true">
              <div class="envelope-flap"></div>
              <div class="envelope-content">
                <div>
                  <div class="envelope-label">HANDWRITTEN LETTER INSIDE</div>
                  <div class="envelope-title">A personal note for ${escapeHtml(member.shortName)}</div>
                  <div class="envelope-cta">CLICK TO BREAK SEAL &amp; OPEN →</div>
                </div>
                <div class="wax-seal">LD</div>
              </div>
            </button>

            <div class="exit-stamps-row">
              <div class="rubber-exit-stamp">
                <span>LE DORPS SERVER</span>
                <strong>EXIT 2026</strong>
                <span>CLEARED</span>
              </div>
              <div class="gold-foil-seal">
                <span>RENEWED</span>
                <strong>2027</strong>
              </div>
            </div>
          </div>
        </div>
      `,
      back: `
        <div class="cover-leather">
          <div class="cover-spine-groove"></div>
          <div class="cover-top-row">
            <span></span>
            <span></span>
          </div>
          <div class="cover-emblem-wrap">
            ${buildDotMatrixEmblem()}
          </div>
          <div class="cover-owner">LE DORPS SERVER · DORPS WRAPPED 26</div>
        </div>
      `,
    },
  ];
}
