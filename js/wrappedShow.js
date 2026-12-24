/**
 * Dorps Wrapped 26 — 2D Spotify-Wrapped-Style Animated Server Slideshow
 * ---------------------------------------------------------------------
 * Triggered from the top-center "Want to see more?" button after the 3D
 * desk & booklet collapse away. Renders 7 kinetic slides comparing every
 * member in the decrypted vault, including an animated monthly wave chart,
 * head-to-head superlative duels, a 7-day chaos heatmap, and an interactive
 * physics-driven Word & Member Mesh Network Chart.
 */

const PALETTES = [
  {
    bg: "radial-gradient(circle at 20% 20%, #24104f 0%, #090912 70%)",
    blobs: ["#ff2e93", "#5b3dff", "#00f0ff"],
    marquee: "LE DORPS 2026 • WRAPPED • FULL BREAKDOWN • ",
    durationMs: 7500,
  },
  {
    bg: "radial-gradient(circle at 80% 20%, #3d0c2e 0%, #0b0812 72%)",
    blobs: ["#ff5f6d", "#ffc371", "#c938ff"],
    marquee: "WHO TALKED THE MOST • MESSAGE RACE • ",
    durationMs: 8500,
  },
  {
    bg: "radial-gradient(circle at 25% 80%, #0a2e38 0%, #070b12 72%)",
    blobs: ["#00f5d4", "#3a86ff", "#8338ec"],
    marquee: "JANUARY TO DECEMBER • SERVER PULSE • ",
    durationMs: 9000,
  },
  {
    bg: "radial-gradient(circle at 75% 75%, #2e1d06 0%, #0b0a10 72%)",
    blobs: ["#ffbe0b", "#fb5607", "#ff006e"],
    marquee: "SERVER SUPERLATIVES • HEAD TO HEAD • ",
    durationMs: 9000,
  },
  {
    bg: "radial-gradient(circle at 30% 25%, #122e1a 0%, #080d0b 72%)",
    blobs: ["#80ff72", "#00d4ff", "#7b2cbf"],
    marquee: "WEEKLY CHAOS MATRIX • MON TO SUN • ",
    durationMs: 9000,
  },
  {
    bg: "radial-gradient(circle at 50% 45%, #1b1042 0%, #070812 74%)",
    blobs: ["#00f0ff", "#ff2e93", "#d9ff66"],
    marquee: "COMMON WORDS MESH • SHARED VOCABULARY • ",
    durationMs: 13000,
  },
  {
    bg: "radial-gradient(circle at 50% 25%, #2b0f47 0%, #08080f 74%)",
    blobs: ["#d9ff66", "#ff3b8d", "#4cc9f0"],
    marquee: "SEE YOU IN 2027 • LE DORPS FOREVER • ",
    durationMs: 12000,
  },
];

const SERIES_COLORS = [
  "#d9ff66",
  "#ff4d94",
  "#00e5ff",
  "#ffbe3b",
  "#a855f7",
  "#4ade80",
];

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "you", "your", "have", "from",
  "are", "was", "were", "but", "not", "just", "like", "all", "can", "out",
  "one", "what", "when", "who", "how", "why", "its", "they", "them", "their",
  "our", "has", "had", "been", "into", "about", "there", "then", "than",
  "more", "some", "very", "here", "will", "would", "could", "should", "dont",
  "cant", "wont", "didnt", "isnt", "im", "ive", "youre", "hes", "shes",
  "thats", "really", "actually", "literally", "always", "never", "every",
  "still", "going", "got", "get", "make", "made", "know", "think", "time",
  "day", "year", "people", "even", "only", "also", "back", "over", "well",
]);

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function displayName(m) {
  return m?.nickname || m?.shortName || m?.name || "Member";
}

function animateCounter(el, targetVal, duration = 1100, suffix = "") {
  const start = performance.now();
  const target = Number(targetVal || 0);
  const step = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = `${fmt(Math.round(target * eased))}${suffix}`;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * Extracts word-frequency & member-connection graph data from the decrypted vault.
 * Supports optional rich `serverStats.wordMap` / `member.topWords` if present,
 * and falls back seamlessly to mining every member's quotes, archetypes, and channels.
 */
function buildWordMeshData(members, serverStats) {
  const wordMap = new Map(); // word -> { word, count, members: Map<id, count> }

  const addWord = (rawWord, memberId, weight = 1) => {
    const cleaned = String(rawWord || "")
      .toLowerCase()
      .replace(/[^a-z0-9'#_-]/g, "")
      .replace(/^['-]+|['-]+$/g, "");
    if (cleaned.length < 3 || STOP_WORDS.has(cleaned) || /^\d+$/.test(cleaned)) return;
    let entry = wordMap.get(cleaned);
    if (!entry) {
      entry = { word: cleaned, count: 0, members: new Map() };
      wordMap.set(cleaned, entry);
    }
    entry.count += weight;
    if (memberId) {
      entry.members.set(memberId, (entry.members.get(memberId) || 0) + weight);
    }
  };

  // 1. Prefer explicit full-chat word frequency maps if present in the vault
  if (Array.isArray(serverStats?.wordMap) && serverStats.wordMap.length > 0) {
    serverStats.wordMap.forEach((item) => {
      if (!item || !item.word) return;
      const byMember = item.members || {};
      const entries = Object.entries(byMember);
      if (entries.length > 0) {
        entries.forEach(([mid, cnt]) => addWord(item.word, mid, Number(cnt) || 1));
      } else {
        addWord(item.word, null, Number(item.count) || 1);
      }
    });
  }

  // 2. Per-member topWords if present
  members.forEach((m) => {
    if (Array.isArray(m.topWords)) {
      m.topWords.forEach((w) => {
        if (typeof w === "string") addWord(w, m.id, 3);
        else if (w && w.word) addWord(w.word, m.id, Number(w.count) || 2);
      });
    }
  });

  // 3. Mine real words from every member's quotes, archetype, and top channel
  if (wordMap.size < 14) {
    members.forEach((m) => {
      const texts = [
        ...(Array.isArray(m.quotes) ? m.quotes.map((q) => q?.text || "") : []),
        m.archetype || "",
        m.topChannel || "",
      ];
      texts.forEach((txt, tIdx) => {
        const weight = tIdx < (m.quotes?.length || 0) ? 2 : 1;
        String(txt)
          .split(/\s+/)
          .forEach((tok) => addWord(tok, m.id, weight));
      });
    });
  }

  const topWords = [...wordMap.values()]
    .sort((a, b) => {
      // Prioritize words shared by multiple members, then overall frequency
      const sharedDiff = b.members.size - a.members.size;
      if (sharedDiff !== 0) return sharedDiff;
      return b.count - a.count;
    })
    .slice(0, 18);

  return topWords;
}

export function createWrappedSlideshow({
  stageEl,
  membersMap,
  serverStats,
  activeMember,
  onExit,
}) {
  const members = Object.values(membersMap || {}).sort(
    (a, b) => (b.messagesTotal || 0) - (a.messagesTotal || 0)
  );
  const me = activeMember || members[0];
  const totalMsgs = members.reduce((s, m) => s + (m.messagesTotal || 0), 0);
  const totalMedia = members.reduce((s, m) => s + (m.mediaSent || 0), 0);
  const totalGifs = members.reduce((s, m) => s + (m.gifsSent || 0), 0);
  const totalReacts = members.reduce((s, m) => s + (m.reactionsReceived || 0), 0);
  const avgMsgs = members.length ? Math.round(totalMsgs / members.length) : 0;
  const myRank = Math.max(1, members.findIndex((m) => m.id === me?.id) + 1);
  const wordMeshData = buildWordMeshData(members, serverStats);

  let currentSlide = 0;
  let paused = false;
  let slideElapsed = 0;
  let lastTickMs = performance.now();
  let timerRaf = null;
  let activeSlideCleanup = null;
  let destroyed = false;

  stageEl.innerHTML = `
    <div class="ws-bg-layer" id="ws-bg">
      <div class="ws-blob ws-blob-1" id="ws-blob-1"></div>
      <div class="ws-blob ws-blob-2" id="ws-blob-2"></div>
      <div class="ws-blob ws-blob-3" id="ws-blob-3"></div>
    </div>
    <div class="ws-grain" aria-hidden="true"></div>
    <div class="ws-marquee-bg" id="ws-marquee" aria-hidden="true"></div>

    <header class="ws-top-chrome">
      <div class="ws-progress-row" id="ws-progress-row">
        ${PALETTES.map(
          (_, idx) =>
            `<button type="button" class="ws-prog-seg" data-idx="${idx}" aria-label="Go to slide ${idx + 1}"><span class="ws-prog-fill"></span></button>`
        ).join("")}
      </div>
      <div class="ws-header-bar">
        <div class="ws-brand-pill">✦ DORPS WRAPPED ’26 · SERVER EDITION</div>
        <div class="ws-header-actions">
          <button type="button" class="ws-ctrl-btn" id="ws-pause-btn">Pause</button>
          <button type="button" class="ws-ctrl-btn" id="ws-exit-btn">← Back to table</button>
        </div>
      </div>
    </header>

    <div class="ws-slide-host" id="ws-slide-host"></div>

    <nav class="ws-bottom-nav" aria-label="Slideshow navigation">
      <button type="button" class="ws-nav-arrow" id="ws-prev-btn">← Prev</button>
      <span class="ws-nav-counter" id="ws-counter">1 / ${PALETTES.length}</span>
      <button type="button" class="ws-nav-arrow" id="ws-next-btn">Next →</button>
    </nav>
  `;

  const bgEl = stageEl.querySelector("#ws-bg");
  const blob1 = stageEl.querySelector("#ws-blob-1");
  const blob2 = stageEl.querySelector("#ws-blob-2");
  const blob3 = stageEl.querySelector("#ws-blob-3");
  const marqueeEl = stageEl.querySelector("#ws-marquee");
  const progFills = [...stageEl.querySelectorAll(".ws-prog-fill")];
  const hostEl = stageEl.querySelector("#ws-slide-host");
  const pauseBtn = stageEl.querySelector("#ws-pause-btn");
  const exitBtn = stageEl.querySelector("#ws-exit-btn");
  const prevBtn = stageEl.querySelector("#ws-prev-btn");
  const nextBtn = stageEl.querySelector("#ws-next-btn");
  const counterEl = stageEl.querySelector("#ws-counter");

  function updatePalette(idx) {
    const p = PALETTES[idx];
    bgEl.style.background = p.bg;
    blob1.style.background = p.blobs[0];
    blob2.style.background = p.blobs[1];
    blob3.style.background = p.blobs[2];
    const line = p.marquee.repeat(4);
    marqueeEl.innerHTML = `
      <div class="ws-marquee-line">${esc(line)}</div>
      <div class="ws-marquee-line">${esc(line)}</div>
      <div class="ws-marquee-line">${esc(line)}</div>
    `;
  }

  function mountMonthlyWaveCanvas(frameEl) {
    const canvas = document.createElement("canvas");
    frameEl.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    // Pick top 5 members + always include `me`
    const featured = members.slice(0, 5);
    if (me && !featured.some((m) => m.id === me.id)) {
      featured[featured.length - 1] = me;
    }
    const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    let globalMax = 1;
    featured.forEach((m) => {
      (m.monthlyActivity || []).forEach((pt) => {
        if ((pt?.count || 0) > globalMax) globalMax = pt.count;
      });
    });

    let rafId = null;
    const startMs = performance.now();

    const render = (now) => {
      const rect = frameEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.max(320, Math.floor(rect.width));
      const H = Math.max(220, Math.floor(rect.height));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const padL = 52;
      const padR = 26;
      const padT = 30;
      const padB = 42;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      // Subtle horizontal gridlines
      ctx.strokeStyle = "rgba(255,255,255,0.1)";
      ctx.lineWidth = 1;
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      for (let g = 0; g <= 4; g++) {
        const y = padT + (plotH * g) / 4;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(W - padR, y);
        ctx.stroke();
        const lblVal = Math.round(globalMax * (1 - g / 4));
        ctx.textAlign = "right";
        ctx.fillText(fmt(lblVal), padL - 8, y + 4);
      }

      // Month x-axis labels
      ctx.textAlign = "center";
      months.forEach((ml, i) => {
        const x = padL + (plotW * i) / 11;
        ctx.fillStyle = "rgba(255,255,255,0.68)";
        ctx.fillText(ml, x, H - 14);
      });

      const progress = Math.min(1, (now - startMs) / 1500);
      const eased = 1 - Math.pow(1 - progress, 3);
      const maxX = padL + plotW * eased;

      ctx.save();
      ctx.beginPath();
      ctx.rect(padL - 4, 0, Math.max(0, maxX - padL + 8), H);
      ctx.clip();

      featured.forEach((m, sIdx) => {
        const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
        const pts = months.map((_, i) => {
          const cnt = m.monthlyActivity?.[i]?.count || 0;
          return {
            x: padL + (plotW * i) / 11,
            y: padT + plotH - (cnt / globalMax) * plotH,
            cnt,
          };
        });

        // Soft glowing area fill
        const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
        grad.addColorStop(0, `${color}38`);
        grad.addColorStop(1, `${color}00`);
        ctx.beginPath();
        pts.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else {
            const prev = pts[i - 1];
            const mx = (prev.x + p.x) / 2;
            ctx.bezierCurveTo(mx, prev.y, mx, p.y, p.x, p.y);
          }
        });
        ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
        ctx.lineTo(pts[0].x, padT + plotH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp neon stroke
        ctx.beginPath();
        pts.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else {
            const prev = pts[i - 1];
            const mx = (prev.x + p.x) / 2;
            ctx.bezierCurveTo(mx, prev.y, mx, p.y, p.x, p.y);
          }
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = m.id === me?.id ? 3.4 : 2.3;
        ctx.stroke();

        // Data dots
        pts.forEach((p) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, m.id === me?.id ? 4 : 3, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        });
      });

      ctx.restore();
      if (progress < 1) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }

  function mountWordMeshCanvas(frameEl) {
    const canvas = document.createElement("canvas");
    frameEl.appendChild(canvas);
    const tooltip = document.createElement("div");
    tooltip.className = "ws-mesh-tooltip";
    tooltip.style.opacity = "0";
    frameEl.appendChild(tooltip);
    const ctx = canvas.getContext("2d");

    const rectInit = frameEl.getBoundingClientRect();
    let W = Math.max(320, Math.floor(rectInit.width));
    let H = Math.max(240, Math.floor(rectInit.height));

    // Build bipartite mesh nodes: top members (outer ring) + top common words (inner floating web)
    const meshMembers = members.slice(0, 10);
    const maxWordCnt = Math.max(...wordMeshData.map((w) => w.count), 1);

    const nodes = [];
    const nodeById = new Map();

    meshMembers.forEach((m, i) => {
      const ang = (i / Math.max(meshMembers.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const rx = W * 0.39;
      const ry = H * 0.38;
      const n = {
        id: `m:${m.id}`,
        kind: "member",
        label: displayName(m),
        member: m,
        x: W * 0.5 + Math.cos(ang) * rx,
        y: H * 0.5 + Math.sin(ang) * ry,
        baseX: W * 0.5 + Math.cos(ang) * rx,
        baseY: H * 0.5 + Math.sin(ang) * ry,
        vx: 0,
        vy: 0,
        r: m.id === me?.id ? 20 : 15,
        color: SERIES_COLORS[i % SERIES_COLORS.length],
        phase: i * 0.7,
      };
      nodes.push(n);
      nodeById.set(n.id, n);
    });

    wordMeshData.forEach((w, i) => {
      const ang = i * 2.39996; // Golden angle spiral for even organic spread
      const radFrac = 0.14 + Math.sqrt((i + 1) / Math.max(wordMeshData.length, 1)) * 0.24;
      const x = W * 0.5 + Math.cos(ang) * W * radFrac;
      const y = H * 0.5 + Math.sin(ang) * H * radFrac;
      const norm = w.count / maxWordCnt;
      const n = {
        id: `w:${w.word}`,
        kind: "word",
        label: w.word,
        count: w.count,
        membersMap: w.members,
        x,
        y,
        baseX: x,
        baseY: y,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: 13 + norm * 16,
        color: i % 3 === 0 ? "#d9ff66" : i % 3 === 1 ? "#00f0ff" : "#ff5fa2",
        phase: i * 1.1,
      };
      nodes.push(n);
      nodeById.set(n.id, n);
    });

    // Build mesh edges (member <-> word, plus word <-> word if shared by same member)
    const edges = [];
    wordMeshData.forEach((w) => {
      const wNode = nodeById.get(`w:${w.word}`);
      if (!wNode) return;
      w.members.forEach((cnt, mid) => {
        const mNode = nodeById.get(`m:${mid}`);
        if (mNode) {
          edges.push({ a: mNode, b: wNode, weight: cnt });
        }
      });
    });
    // Connect nearby word nodes that share at least one member for a true mesh web
    const wordNodes = nodes.filter((n) => n.kind === "word");
    for (let i = 0; i < wordNodes.length; i++) {
      for (let j = i + 1; j < wordNodes.length; j++) {
        let shared = false;
        wordNodes[i].membersMap.forEach((_, mid) => {
          if (wordNodes[j].membersMap.has(mid)) shared = true;
        });
        if (shared) {
          edges.push({ a: wordNodes[i], b: wordNodes[j], weight: 0.6, subtle: true });
        }
      }
    }

    let hoveredNode = null;
    const pointer = { x: -999, y: -999 };

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
      let found = null;
      let bestDist = Infinity;
      for (const n of nodes) {
        const d = Math.hypot(pointer.x - n.x, pointer.y - n.y);
        if (d < n.r + 10 && d < bestDist) {
          bestDist = d;
          found = n;
        }
      }
      hoveredNode = found;
      canvas.style.cursor = found ? "pointer" : "default";
      if (found) {
        if (found.kind === "word") {
          const who = [...found.membersMap.keys()]
            .map((mid) => displayName(membersMap[mid]))
            .filter(Boolean)
            .slice(0, 4)
            .join(", ");
          tooltip.innerHTML = `<strong>“${esc(found.label)}”</strong><br/>Shared by: ${esc(who || "Le Dorps")}`;
        } else {
          tooltip.innerHTML = `<strong>${esc(found.label)}</strong><br/>${fmt(found.member.messagesTotal)} msgs · ${esc(found.member.topEmoji || "💬")}`;
        }
        tooltip.style.left = `${Math.min(W - 220, Math.max(12, pointer.x + 14))}px`;
        tooltip.style.top = `${Math.min(H - 64, Math.max(12, pointer.y - 16))}px`;
        tooltip.style.opacity = "1";
      } else {
        tooltip.style.opacity = "0";
      }
    };
    const onLeave = () => {
      hoveredNode = null;
      tooltip.style.opacity = "0";
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    let rafId = null;
    const render = (now) => {
      const t = now * 0.001;
      const rect = frameEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(320, Math.floor(rect.width));
      H = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // Gentle orbital drift + soft repulsion between word nodes
      nodes.forEach((n) => {
        const amp = n.kind === "word" ? 10 : 5;
        const tx = n.baseX + Math.cos(t * 0.8 + n.phase) * amp;
        const ty = n.baseY + Math.sin(t * 0.95 + n.phase) * amp;
        n.vx += (tx - n.x) * 0.02;
        n.vy += (ty - n.y) * 0.02;
        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;
      });

      // Determine highlighted neighbor set when hovering a node
      const connected = new Set();
      if (hoveredNode) {
        connected.add(hoveredNode.id);
        edges.forEach((e) => {
          if (e.a === hoveredNode) connected.add(e.b.id);
          else if (e.b === hoveredNode) connected.add(e.a.id);
        });
      }

      // Draw glowing mesh edges
      edges.forEach((e) => {
        const isHot = hoveredNode && (e.a === hoveredNode || e.b === hoveredNode);
        const dim = hoveredNode && !isHot;
        ctx.beginPath();
        ctx.moveTo(e.a.x, e.a.y);
        ctx.lineTo(e.b.x, e.b.y);
        if (isHot) {
          ctx.strokeStyle = "rgba(217, 255, 102, 0.78)";
          ctx.lineWidth = 2.2;
        } else if (e.subtle) {
          ctx.strokeStyle = dim ? "rgba(255,255,255,0.03)" : "rgba(0, 240, 255, 0.14)";
          ctx.lineWidth = 1;
        } else {
          ctx.strokeStyle = dim ? "rgba(255,255,255,0.04)" : "rgba(255, 255, 255, 0.22)";
          ctx.lineWidth = 1.25;
        }
        ctx.stroke();
      });

      // Draw nodes
      nodes.forEach((n) => {
        const isHot = hoveredNode && connected.has(n.id);
        const dim = hoveredNode && !isHot;
        const pulse = n.kind === "word" ? 1 + Math.sin(t * 2.4 + n.phase) * 0.05 : 1;
        const r = n.r * pulse * (hoveredNode === n ? 1.18 : 1);

        ctx.save();
        ctx.globalAlpha = dim ? 0.22 : 1;

        if (n.kind === "word") {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle = `${n.color}28`;
          ctx.fill();
          ctx.lineWidth = isHot ? 2.4 : 1.4;
          ctx.strokeStyle = n.color;
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.font = `700 ${Math.max(10.5, Math.min(15, Math.round(r * 0.62)))}px "JetBrains Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(n.label, n.x, n.y);
        } else {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
          ctx.fillStyle = n.color;
          ctx.fill();
          ctx.lineWidth = n.member.id === me?.id ? 3 : 1.8;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();

          ctx.fillStyle = "#0b0c14";
          ctx.font = '800 10.5px "Inter", sans-serif';
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText((n.member.initials || n.label.slice(0, 2)).toUpperCase(), n.x, n.y);

          ctx.fillStyle = "rgba(255,255,255,0.9)";
          ctx.font = '700 11px "Inter", sans-serif';
          ctx.fillText(n.label, n.x, n.y + r + 11);
        }
        ctx.restore();
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }

  function renderSlide(idx) {
    if (activeSlideCleanup) {
      activeSlideCleanup();
      activeSlideCleanup = null;
    }

    currentSlide = Math.max(0, Math.min(PALETTES.length - 1, idx));
    slideElapsed = 0;
    updatePalette(currentSlide);
    counterEl.textContent = `${currentSlide + 1} / ${PALETTES.length}`;

    progFills.forEach((fill, i) => {
      fill.style.width = i < currentSlide ? "100%" : "0%";
    });

    if (currentSlide === 0) {
      // Slide 1: Kinetic Intro + Server Totals
      hostEl.innerHTML = `
        <div class="ws-slide">
          <span class="ws-kicker">LE DORPS SERVER · 2026 RECAP</span>
          <h1 class="ws-hero-title">THE WHOLE SERVER<br/>UNFILTERED.</h1>
          <p class="ws-hero-sub">Every message, late-night spike, media dump, and shared phrase across ${members.length} Le Dorps legends.</p>
          <div class="ws-kpi-grid">
            <div class="ws-kpi-card" style="--i:0"><span class="ws-kpi-val" data-count="${totalMsgs}">0</span><span class="ws-kpi-lbl">Total Messages</span></div>
            <div class="ws-kpi-card" style="--i:1"><span class="ws-kpi-val" data-count="${totalMedia}">0</span><span class="ws-kpi-lbl">Media Shared</span></div>
            <div class="ws-kpi-card" style="--i:2"><span class="ws-kpi-val" data-count="${totalGifs}">0</span><span class="ws-kpi-lbl">GIFs Fired</span></div>
            <div class="ws-kpi-card" style="--i:3"><span class="ws-kpi-val" data-count="${totalReacts}">0</span><span class="ws-kpi-lbl">Reactions</span></div>
          </div>
        </div>
      `;
      hostEl.querySelectorAll("[data-count]").forEach((el) => {
        animateCounter(el, Number(el.dataset.count), 1250);
      });
      return;
    }

    if (currentSlide === 1) {
      // Slide 2: Chatterbox Crown (Animated Bar Race)
      const topMsgs = Math.max(members[0]?.messagesTotal || 1, 1);
      hostEl.innerHTML = `
        <div class="ws-slide">
          <span class="ws-kicker">HEAD-TO-HEAD · MESSAGE VOLUME</span>
          <h2 class="ws-hero-title">WHO CARRIED CHAT?</h2>
          <div class="ws-bars-list">
            ${members
              .map((m, i) => {
                const pct = Math.max(4, Math.round(((m.messagesTotal || 0) / topMsgs) * 100));
                const isMe = m.id === me?.id;
                const grad = isMe
                  ? "linear-gradient(90deg, #d9ff66, #00f5d4)"
                  : `linear-gradient(90deg, ${SERIES_COLORS[i % SERIES_COLORS.length]}, #ff5f9e)`;
                return `
                  <div class="ws-bar-row ${isMe ? "is-me" : ""}" style="--i:${i}">
                    <span class="ws-bar-rank">#${i + 1}</span>
                    <img class="ws-bar-avatar" src="${esc(m.avatarUrl)}" alt="" />
                    <span class="ws-bar-name">${esc(displayName(m))}${isMe ? '<span class="ws-you-tag">YOU</span>' : ""}</span>
                    <div class="ws-bar-track"><div class="ws-bar-fill" data-pct="${pct}" style="--bar-color:${grad}"></div></div>
                    <span class="ws-bar-count">${fmt(m.messagesTotal)}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          hostEl.querySelectorAll(".ws-bar-fill").forEach((el) => {
            el.style.width = `${el.dataset.pct}%`;
          });
        });
      });
      return;
    }

    if (currentSlide === 2) {
      // Slide 3: Monthly Pulse Wave Chart
      const featured = members.slice(0, 5);
      if (me && !featured.some((m) => m.id === me.id)) {
        featured[featured.length - 1] = me;
      }
      hostEl.innerHTML = `
        <div class="ws-slide">
          <span class="ws-kicker">JAN → DEC · ACTIVITY WAVES</span>
          <h2 class="ws-hero-title">THE YEAR IN WAVES</h2>
          <div class="ws-canvas-frame" id="ws-wave-frame"></div>
          <div class="ws-legend-row">
            ${featured
              .map(
                (m, i) =>
                  `<span class="ws-legend-chip"><span class="ws-legend-dot" style="background:${SERIES_COLORS[i % SERIES_COLORS.length]}"></span>${esc(displayName(m))}${m.id === me?.id ? " (You)" : ""}</span>`
              )
              .join("")}
          </div>
        </div>
      `;
      activeSlideCleanup = mountMonthlyWaveCanvas(hostEl.querySelector("#ws-wave-frame"));
      return;
    }

    if (currentSlide === 3) {
      // Slide 4: Server Superlatives / Head-to-Head Awards
      const topBy = (fn) => [...members].sort((a, b) => (fn(b) || 0) - (fn(a) || 0));
      const awards = [
        { title: "Most Reactions", list: topBy((m) => m.reactionsReceived), fmtVal: (m) => `${fmt(m.reactionsReceived)} reacts`, accent: "#ffbe0b" },
        { title: "GIF Menace", list: topBy((m) => m.gifsSent), fmtVal: (m) => `${fmt(m.gifsSent)} GIFs`, accent: "#ff4d94" },
        { title: "Media Dumper", list: topBy((m) => m.mediaSent), fmtVal: (m) => `${fmt(m.mediaSent)} files`, accent: "#00e5ff" },
        { title: "Longest Streak", list: topBy((m) => m.longestStreak), fmtVal: (m) => `${fmt(m.longestStreak)} days`, accent: "#d9ff66" },
        { title: "#timer Demon", list: topBy((m) => m.timerChannel?.numbersCounted), fmtVal: (m) => `${fmt(m.timerChannel?.numbersCounted)} counts`, accent: "#a855f7" },
        { title: "Daily Grinder", list: topBy((m) => m.avgPerDay), fmtVal: (m) => `${fmt(m.avgPerDay)} / day`, accent: "#4ade80" },
      ];
      hostEl.innerHTML = `
        <div class="ws-slide">
          <span class="ws-kicker">HEAD-TO-HEAD · SERVER AWARDS</span>
          <h2 class="ws-hero-title">WHO OWNS EACH CROWN?</h2>
          <div class="ws-awards-grid">
            ${awards
              .map((a, i) => {
                const w = a.list[0];
                const r = a.list[1];
                const myPos = Math.max(1, a.list.findIndex((m) => m.id === me?.id) + 1);
                return `
                  <div class="ws-award-card" style="--i:${i}; --accent:${a.accent}">
                    <span class="ws-award-title">★ ${a.title}</span>
                    <div class="ws-award-winner">
                      <img class="ws-award-avatar" src="${esc(w?.avatarUrl)}" alt="" />
                      <div>
                        <div class="ws-award-name">${esc(displayName(w))}</div>
                        <div class="ws-award-stat">${esc(a.fmtVal(w))}</div>
                      </div>
                    </div>
                    <div class="ws-award-runner">
                      <span>#2 ${esc(displayName(r))}</span>
                      <span>You: #${myPos}</span>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
      return;
    }

    if (currentSlide === 4) {
      // Slide 5: Weekly Rhythm Heatmap Matrix
      const days = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
      hostEl.innerHTML = `
        <div class="ws-slide">
          <span class="ws-kicker">MON → SUN · CHAOS MATRIX</span>
          <h2 class="ws-hero-title">WHEN EVERYONE LOGS ON</h2>
          <div class="ws-heatmap-wrap">
            <div class="ws-heat-head">
              <span style="text-align:left">MEMBER</span>
              ${days.map((d) => `<span>${d}</span>`).join("")}
              <span style="text-align:right">ARCHETYPE</span>
            </div>
            ${members
              .slice(0, 10)
              .map((m, i) => {
                const wk = Array.isArray(m.weeklyActivity) ? m.weeklyActivity : [0, 0, 0, 0, 0, 0, 0];
                const mMax = Math.max(...wk, 1);
                return `
                  <div class="ws-heat-row" style="--i:${i}">
                    <span class="ws-heat-name">${esc(displayName(m))}${m.id === me?.id ? ' <span class="ws-you-tag">YOU</span>' : ""}</span>
                    ${wk
                      .map((v) => {
                        const alpha = (0.12 + (v / mMax) * 0.82).toFixed(2);
                        return `<span class="ws-heat-cell" style="background:rgba(128, 255, 114, ${alpha}); color:${v / mMax > 0.65 ? "#0b1410" : "#ffffff"}">${v > 0 ? Math.round((v / mMax) * 100) + "%" : "—"}</span>`;
                      })
                      .join("")}
                    <span class="ws-heat-arch">${esc(m.archetype || "")}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        </div>
      `;
      return;
    }

    if (currentSlide === 5) {
      // Slide 6: Interactive Common Words & Member Mesh Chart
      hostEl.innerHTML = `
        <div class="ws-slide">
          <span class="ws-kicker">INTERACTIVE NETWORK · HOVER ANY NODE</span>
          <h2 class="ws-hero-title">COMMON WORDS MESH</h2>
          <div class="ws-canvas-frame" id="ws-mesh-frame"></div>
          <p class="ws-hero-sub">Hover over words or members to trace shared vocabulary and connections across Le Dorps.</p>
        </div>
      `;
      activeSlideCleanup = mountWordMeshCanvas(hostEl.querySelector("#ws-mesh-frame"));
      return;
    }

    // Slide 7: Personalized Outro
    const ratio = avgMsgs > 0 ? ((me?.messagesTotal || 0) / avgMsgs).toFixed(1) : "1.0";
    const sharePct = totalMsgs > 0 ? (((me?.messagesTotal || 0) / totalMsgs) * 100).toFixed(1) : "0.0";
    hostEl.innerHTML = `
      <div class="ws-slide">
        <span class="ws-kicker">THAT’S A WRAP · ${esc(displayName(me)).toUpperCase()}</span>
        <h2 class="ws-hero-title">RANK #${myRank} OUT OF ${members.length}</h2>
        <p class="ws-hero-sub">
          You sent <strong>${fmt(me?.messagesTotal)}</strong> messages — <strong>${ratio}×</strong> the server average
          and <strong>${sharePct}%</strong> of all Le Dorps chatter in 2026.
        </p>
        <div class="ws-outro-actions">
          <button type="button" class="ws-cta-primary" id="ws-replay-btn">↻ Replay Slideshow</button>
          <button type="button" class="ws-cta-secondary" id="ws-back-outro-btn">← Back to 3D Table</button>
        </div>
      </div>
    `;
    hostEl.querySelector("#ws-replay-btn")?.addEventListener("click", () => {
      paused = false;
      pauseBtn.textContent = "Pause";
      renderSlide(0);
    });
    hostEl.querySelector("#ws-back-outro-btn")?.addEventListener("click", () => close());
  }

  function nextSlide() {
    if (currentSlide < PALETTES.length - 1) {
      renderSlide(currentSlide + 1);
    } else {
      paused = true;
      pauseBtn.textContent = "Resume";
    }
  }

  function prevSlide() {
    if (currentSlide > 0) {
      renderSlide(currentSlide - 1);
    } else {
      renderSlide(0);
    }
  }

  function tick(now) {
    if (destroyed) return;
    const dt = Math.min(100, now - lastTickMs);
    lastTickMs = now;

    if (!paused) {
      const dur = PALETTES[currentSlide].durationMs;
      slideElapsed += dt;
      const pct = Math.min(100, (slideElapsed / dur) * 100);
      if (progFills[currentSlide]) {
        progFills[currentSlide].style.width = `${pct}%`;
      }
      if (slideElapsed >= dur) {
        if (currentSlide < PALETTES.length - 1) {
          renderSlide(currentSlide + 1);
        } else {
          paused = true;
          pauseBtn.textContent = "Resume";
        }
      }
    }
    timerRaf = requestAnimationFrame(tick);
  }

  const onKeyDown = (e) => {
    if (destroyed) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      nextSlide();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      prevSlide();
    } else if (e.key === " ") {
      e.preventDefault();
      paused = !paused;
      pauseBtn.textContent = paused ? "Resume" : "Pause";
    }
  };

  pauseBtn.addEventListener("click", () => {
    paused = !paused;
    pauseBtn.textContent = paused ? "Resume" : "Pause";
  });
  exitBtn.addEventListener("click", () => close());
  prevBtn.addEventListener("click", prevSlide);
  nextBtn.addEventListener("click", nextSlide);
  stageEl.querySelectorAll(".ws-prog-seg").forEach((seg) => {
    seg.addEventListener("click", () => {
      const targetIdx = Number(seg.dataset.idx);
      if (!Number.isNaN(targetIdx)) renderSlide(targetIdx);
    });
  });
  window.addEventListener("keydown", onKeyDown);

  function close() {
    if (destroyed) return;
    destroyed = true;
    if (timerRaf) cancelAnimationFrame(timerRaf);
    if (activeSlideCleanup) activeSlideCleanup();
    window.removeEventListener("keydown", onKeyDown);
    stageEl.classList.remove("is-visible");
    window.setTimeout(() => {
      stageEl.hidden = true;
      stageEl.innerHTML = "";
      if (typeof onExit === "function") onExit();
    }, 460);
  }

  stageEl.hidden = false;
  renderSlide(0);
  requestAnimationFrame(() => {
    stageEl.classList.add("is-visible");
  });
  lastTickMs = performance.now();
  timerRaf = requestAnimationFrame(tick);

  return { close };
}
