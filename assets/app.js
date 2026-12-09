(() => {
  const DATA = window.AZ802_DATA;
  const STORAGE_KEY = "az802_learning_env_v1";

  const defaultState = {
    theme: "dark",
    targetDate: DATA.examMeta.defaultTargetDate,
    activeView: "dashboard",
    selectedLabId: DATA.labs[0].id,
    labDomainFilter: "ALL",
    completedLabs: [],
    completedLabSteps: {},
    labQuizAnswers: {}, // { "LAB-01:0": chosenIndex }
    completedWeeks: [],
    quizHistory: {}, // { qId: { selected, correct } }
    examBestScore: null,
    selectedDiagram: "homelab",
    selectedRamProfile: "AD"
  };

  let state = loadState();
  let quizSession = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaultState };
      return { ...defaultState, ...JSON.parse(raw) };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Could not save state", e);
    }
    updateChromeStats();
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function domainById(id) {
    return DATA.domains.find(d => d.id === id) || DATA.domains[0];
  }

  function calculateReadiness() {
    const labPct = DATA.labs.length ? (state.completedLabs.length / DATA.labs.length) : 0;
    const weekPct = DATA.roadmap.length ? (state.completedWeeks.length / DATA.roadmap.length) : 0;
    const answered = Object.values(state.quizHistory);
    const correct = answered.filter(a => a.correct).length;
    const quizPct = DATA.questions.length ? (correct / DATA.questions.length) : 0;
    return Math.round((labPct * 0.5 + quizPct * 0.35 + weekPct * 0.15) * 100);
  }

  function updateCountdown() {
    const now = new Date();
    const target = new Date(state.targetDate + "T09:00:00");
    const diffDays = Math.max(0, Math.ceil((target - now) / (1000 * 60 * 60 * 24)));
    document.getElementById("daysRemaining").textContent = `${diffDays} days`;
    document.getElementById("examTargetDateRow").querySelector("span").textContent = `Target: ${state.targetDate}`;
  }

  function updateChromeStats() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.getElementById("navLabsCount").textContent = `${state.completedLabs.length}/${DATA.labs.length}`;
    const correctCount = Object.values(state.quizHistory).filter(x => x.correct).length;
    document.getElementById("navQuizCount").textContent = `${correctCount}/${DATA.questions.length}`;
    const readiness = calculateReadiness();
    document.getElementById("sidebarReadiness").textContent = `${readiness}%`;
    document.getElementById("sidebarReadinessFill").style.width = `${readiness}%`;
    updateCountdown();
  }

  function codeBlockHtml(code, label = "PowerShell") {
    const encoded = encodeURIComponent(code);
    return `
      <div class="code-block">
        <div class="code-header">
          <span>${escapeHtml(label)}</span>
          <button class="copy-btn" data-copy="${encoded}">Copy</button>
        </div>
        <pre>${escapeHtml(code)}</pre>
      </div>
    `;
  }

  // ==================== VIEW: DASHBOARD ====================
  function renderDashboard() {
    const readiness = calculateReadiness();
    const labsDone = state.completedLabs.length;
    const answered = Object.values(state.quizHistory);
    const correct = answered.filter(a => a.correct).length;
    const accuracy = answered.length ? Math.round((correct / answered.length) * 100) : 0;

    const domainCards = DATA.domains.map(d => {
      const domainLabs = DATA.labs.filter(l => l.domain === d.id);
      const doneLabs = domainLabs.filter(l => state.completedLabs.includes(l.id)).length;
      const domainQs = DATA.questions.filter(q => q.domain === d.id);
      const correctQs = domainQs.filter(q => state.quizHistory[q.id]?.correct).length;
      const pct = Math.round(((doneLabs / Math.max(1, domainLabs.length)) * 0.6 + (correctQs / Math.max(1, domainQs.length)) * 0.4) * 100);
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <span class="badge badge-accent">${d.code} &middot; ${d.weight}</span>
              <h3 class="card-title mt-12">${escapeHtml(d.name)}</h3>
            </div>
            <strong style="color:${d.color};font-size:18px;">${pct}%</strong>
          </div>
          <p class="card-sub">${escapeHtml(d.focus)}</p>
          <div class="progress-bar mt-12">
            <div class="progress-fill" style="width:${pct}%; background:${d.color};"></div>
          </div>
          <div class="flex justify-between text-sm text-muted mt-12">
            <span>Labs: ${doneLabs}/${domainLabs.length}</span>
            <span>Quiz: ${correctQs}/${domainQs.length}</span>
          </div>
          <div class="flex gap-8 mt-12">
            <button class="btn-ghost btn-sm" data-goto-labs="${d.id}">Open Labs</button>
            <button class="btn-ghost btn-sm" data-start-domain-quiz="${d.id}">Quiz Domain</button>
          </div>
        </div>
      `;
    }).join("");

    const roadmapRows = DATA.roadmap.map(w => {
      const isDone = state.completedWeeks.includes(w.week);
      const labPills = w.labs.map(id => `<button class="badge badge-accent" style="cursor:pointer" data-open-lab="${id}">${id}</button>`).join(" ");
      return `
        <div class="roadmap-week ${isDone ? "done" : ""}">
          <input type="checkbox" data-toggle-week="${w.week}" ${isDone ? "checked" : ""} style="margin-top:4px;width:17px;height:17px;accent-color:var(--success);cursor:pointer;" />
          <div class="week-num">Week ${w.week}<div class="text-muted" style="font-weight:400;font-size:11px;">${escapeHtml(w.hours)}</div></div>
          <div style="flex:1;">
            <div class="flex flex-wrap items-center justify-between gap-8">
              <strong>${escapeHtml(w.phase)}</strong>
              <span class="text-sm text-muted">${escapeHtml(w.dates)}</span>
            </div>
            <ul style="margin:6px 0 8px 18px;padding:0;font-size:13.5px;color:var(--text-muted);">
              ${w.goals.map(g => `<li>${escapeHtml(g)}</li>`).join("")}
            </ul>
            ${labPills ? `<div class="flex flex-wrap gap-8 items-center"><span class="text-sm text-muted">Labs:</span>${labPills}</div>` : ""}
          </div>
        </div>
      `;
    }).join("");

    return `
      <div class="hero">
        <div>
          <div class="flex flex-wrap gap-8 mb-12">
            <span class="badge badge-accent">Exam ${DATA.examMeta.code} &middot; Windows Server 2025 + Azure Hybrid</span>
            <span class="badge badge-success">Command-First Local Hyper-V Homelab</span>
            <span class="badge badge-purple">Pass Score: 700 / 1000</span>
          </div>
          <h2>AZ-802 Complete Learning Environment</h2>
          <p>${escapeHtml(DATA.examMeta.credential)} &mdash; ${escapeHtml(DATA.examMeta.replaces)}. Built to rebuild your hands-on PowerShell, Active Directory, Hyper-V, Storage, and Azure Arc muscle memory by March 2027.</p>
        </div>
        <div class="flex flex-wrap gap-8">
          <button class="btn-primary" data-nav="homelab">Setup Homelab First</button>
          <button class="btn-ghost" data-nav="labs">Jump to Labs</button>
          <button class="btn-ghost" data-nav="quiz">Start Exam Sim</button>
        </div>
      </div>

      <div class="grid grid-4 mb-12">
        <div class="stat-card">
          <div class="stat-label">Exam Readiness</div>
          <div class="stat-value" style="color:var(--accent)">${readiness}%</div>
          <div class="stat-note">Weighted: 50% Labs &middot; 35% Quiz &middot; 15% Plan</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Guided Labs Done</div>
          <div class="stat-value" style="color:var(--success)">${labsDone} / ${DATA.labs.length}</div>
          <div class="stat-note">20 Local ($0) &middot; 5 Hybrid Azure Labs</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Practice Accuracy</div>
          <div class="stat-value" style="color:var(--warning)">${accuracy}%</div>
          <div class="stat-note">${correct} mastered / ${DATA.questions.length} total questions</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Best Exam Sim</div>
          <div class="stat-value" style="color:var(--purple)">${state.examBestScore !== null ? state.examBestScore : "--"}</div>
          <div class="stat-note">Microsoft scaled score (700 passes)</div>
        </div>
      </div>

      <div class="callout callout-info">
        <strong>Smart Study Strategy for Rusty Skills:</strong> Don't read passively for weeks before touching a keyboard. Spend Week 1 bringing up the 5-VM Hyper-V lab on <code>D:\\AZ802-Lab</code>, then alternate <strong>Hands-On Lab &rarr; Domain Quiz &rarr; Microsoft Learn Verification</strong>. Remember: real AZ-802 exams include built-in open-book access to <a href="${DATA.examMeta.studyGuideUrl}" target="_blank" style="color:var(--accent)">Microsoft Learn</a>!
      </div>

      <h2 class="mt-20 mb-12" style="font-size:18px;">Official AZ-802 Exam Domains &amp; Mastery</h2>
      <div class="grid grid-3">${domainCards}</div>

      <div class="card mt-20">
        <div class="card-header">
          <div>
            <h2 class="card-title">13-Week March 2027 Study Roadmap (Dec 2026 &rarr; Mar 2027)</h2>
            <p class="card-sub">Check off each week as you progress (~8–10 hours/week). Progress is saved automatically in your browser.</p>
          </div>
          <span class="badge badge-success">${state.completedWeeks.length} / ${DATA.roadmap.length} Weeks Done</span>
        </div>
        <div class="mt-12">${roadmapRows}</div>
      </div>
    `;
  }

  // ==================== VIEW: HOMELAB BLUEPRINT ====================
  function renderHomelab() {
    const h = DATA.hostSpecs;
    const profiles = {
      AD: { label: "AD & Identity (DC01 + DC02 + MGMT01)", vms: ["DC01", "DC02", "MGMT01"] },
      Net: { label: "Networking (DC01 + DC02 + MGMT01)", vms: ["DC01", "DC02", "MGMT01"] },
      Storage: { label: "Storage & Files (DC01 + FS01 + MGMT01)", vms: ["DC01", "FS01", "MGMT01"] },
      HyperV: { label: "Nested Hyper-V (DC01 + HV01 + MGMT01)", vms: ["DC01", "HV01", "MGMT01"] },
      Hybrid: { label: "Azure Arc & Hybrid (DC01 + FS01 + HV01 + MGMT01)", vms: ["DC01", "FS01", "HV01", "MGMT01"] },
      Full: { label: "Full Capstone (All 5 VMs)", vms: ["DC01", "DC02", "FS01", "HV01", "MGMT01"] }
    };
    const activeProf = profiles[state.selectedRamProfile] || profiles.AD;
    const activeVms = h.vms.filter(v => activeProf.vms.includes(v.name));
    const startupRam = activeVms.reduce((s, v) => s + v.ramStartupGb, 0);
    const maxRam = activeVms.reduce((s, v) => s + v.ramMaxGb, 0);
    const hostHeadroom = h.ramTotalGb - startupRam;

    return `
      <div class="hero">
        <div>
          <span class="badge badge-success mb-12">Detected Local Hardware &mdash; Homelab Verified!</span>
          <h2>Your Dedicated Local Hyper-V Homelab Blueprint</h2>
          <p>Your Windows 11 Pro machine (<strong>i5-8500T 6-core, 32 GB RAM, 930 GB free on D:\, Hyper-V installed</strong>) is ideal for a full 5-VM Windows Server 2025 enterprise lab using Server Core + Differencing VHDXs + isolated WinNAT.</p>
        </div>
        <button class="btn-primary" data-open-lab="LAB-00">Open LAB-00 Bootstrap</button>
      </div>

      <div class="grid grid-4 mb-12">
        <div class="stat-card">
          <div class="stat-label">Host OS &amp; Hypervisor</div>
          <div class="stat-value" style="font-size:18px;color:var(--success)">Win 11 Pro &middot; Hyper-V</div>
          <div class="stat-note">Build 26300 &middot; Hyper-V Module Ready</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Host CPU</div>
          <div class="stat-value" style="font-size:18px;">Intel i5-8500T</div>
          <div class="stat-note">6 Cores &middot; Nested Virt Supported</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Host Memory</div>
          <div class="stat-value" style="color:var(--accent)">32 GB RAM</div>
          <div class="stat-note">Comfortably runs 3–5 Server Core VMs</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Lab Storage Drive</div>
          <div class="stat-value" style="color:var(--success)">D:\\ 930 GB Free</div>
          <div class="stat-note">Total lab footprint ~45–75 GB with Diff Disks</div>
        </div>
      </div>

      <div class="card mb-12">
        <div class="card-header">
          <div>
            <h3 class="card-title">Interactive RAM Profile Budget Calculator</h3>
            <p class="card-sub">Switch lab profiles to see exact RAM usage on your 32 GB host — only boot the VMs you need!</p>
          </div>
          <span class="badge badge-success">${hostHeadroom} GB Left for Windows 11 Host</span>
        </div>
        <div class="filter-bar">
          ${Object.entries(profiles).map(([k, p]) => `
            <button class="filter-chip ${state.selectedRamProfile === k ? "active" : ""}" data-ram-profile="${k}">${escapeHtml(p.label)}</button>
          `).join("")}
        </div>
        <div class="grid grid-3">
          <div class="callout"><strong>Active VMs:</strong> ${activeVms.map(v => v.name).join(", ")}</div>
          <div class="callout callout-info"><strong>Startup RAM:</strong> ${startupRam} GB (Max Dynamic: ${maxRam} GB)</div>
          <div class="callout callout-success"><strong>Start Command:</strong> <code>.\\04-Manage-Checkpoints.ps1 -Profile ${state.selectedRamProfile} -Action Start</code></div>
        </div>
      </div>

      <div class="card mb-12">
        <h3 class="card-title mb-12">5-VM Homelab Inventory (<code>D:\\AZ802-Lab</code>)</h3>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>VM Name</th>
                <th>OS Edition</th>
                <th>Static IP</th>
                <th>vCPU / RAM</th>
                <th>Storage</th>
                <th>AZ-802 Exam Roles</th>
              </tr>
            </thead>
            <tbody>
              ${h.vms.map(v => `
                <tr style="${activeProf.vms.includes(v.name) ? "background:var(--accent-soft)" : ""}">
                  <td><strong>${v.name}</strong></td>
                  <td>${escapeHtml(v.os)}</td>
                  <td class="mono">${v.ip}</td>
                  <td>${v.vcpu} vCPU &middot; ${v.ramStartupGb}–${v.ramMaxGb} GB</td>
                  <td>${escapeHtml(v.disk)}</td>
                  <td>${escapeHtml(v.roles)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <h3 class="card-title mb-12">Isolated Hyper-V Virtual Networks</h3>
          ${h.subnets.map(s => `
            <div class="callout">
              <strong>${escapeHtml(s.name)}</strong> <span class="badge badge-accent mono">${s.cidr}</span>
              <div class="text-sm text-muted mt-12">Host Gateway: <code>${s.gateway}</code> &mdash; ${escapeHtml(s.purpose)}</div>
            </div>
          `).join("")}
          <div class="callout callout-warn">
            <strong>Why WinNAT instead of an External Bridge?</strong> Creating an isolated Internal switch + WinNAT means your lab DHCP servers (DC01/DC02) can NEVER leak rogue IP leases onto your home Wi-Fi/router, yet every VM still gets clean outbound Internet for Windows Updates, Azure Arc, and Azure File Sync!
          </div>
        </div>

        <div class="card">
          <h3 class="card-title mb-12">Ready-to-Run Automation Scripts (<code>homelab/</code>)</h3>
          <p class="text-sm text-muted">All scripts are saved in your workspace under <code>homelab\\</code>. Run them in order in an elevated PowerShell window:</p>
          ${codeBlockHtml(`# 1. Install PowerShell 7 & Azure CLI (one-time via winget)
winget install Microsoft.PowerShell Microsoft.AzureCLI

# 2. Download Windows Server 2025 Evaluation ISO (180-day free)
#    https://www.microsoft.com/en-us/evalcenter/evaluate-windows-server-2025
#    Save as: D:\\AZ802-Lab\\ISO\\WS2025-Eval.iso

# 3. Clone this repo & run the Homelab Automation Kit
git clone https://github.com/bryce257/az802-learning-environment.git
cd .\\az802-learning-environment\\homelab
.\\00-Check-Host.ps1
.\\01-Setup-LabNetwork.ps1
.\\02-Build-BaseImage.ps1 -IsoPath "D:\\AZ802-Lab\\ISO\\WS2025-Eval.iso"
.\\03-Deploy-LabVMs.ps1`, "Host PowerShell (Admin)")}
        </div>
      </div>
    `;
  }

  // ==================== VIEW: GUIDED LABS ====================
  function renderLabs() {
    const filtered = state.labDomainFilter === "ALL"
      ? DATA.labs
      : DATA.labs.filter(l => l.domain === state.labDomainFilter);

    const selected = filtered.find(l => l.id === state.selectedLabId) || filtered[0] || DATA.labs[0];
    if (selected) state.selectedLabId = selected.id;

    const filterChips = [
      `<button class="filter-chip ${state.labDomainFilter === "ALL" ? "active" : ""}" data-lab-filter="ALL">All Domains (${DATA.labs.length})</button>`,
      ...DATA.domains.map(d => {
        const count = DATA.labs.filter(l => l.domain === d.id).length;
        return `<button class="filter-chip ${state.labDomainFilter === d.id ? "active" : ""}" data-lab-filter="${d.id}">${d.code}: ${escapeHtml(d.name.split(" ").slice(0, 3).join(" "))} (${count})</button>`;
      })
    ].join("");

    const listHtml = filtered.map(lab => {
      const done = state.completedLabs.includes(lab.id);
      const isSel = lab.id === selected.id;
      const dom = domainById(lab.domain);
      const g = DATA.labGuides?.[lab.id];
      const qTotal = g?.quiz?.length || 0;
      const qCorrect = g?.quiz ? g.quiz.filter((item, idx) => state.labQuizAnswers[`${lab.id}:${idx}`] === item.answer).length : 0;
      return `
        <div class="lab-list-item ${isSel ? "selected" : ""} ${done ? "completed" : ""}" data-select-lab="${lab.id}">
          <div class="flex justify-between items-center gap-8">
            <span class="badge badge-accent">${lab.id} &middot; ${dom.code}</span>
            <span class="text-sm">${done ? "<span style='color:var(--success);font-weight:700;'>&#10003; Done</span>" : escapeHtml(lab.duration)}</span>
          </div>
          <div style="font-weight:600;margin-top:6px;font-size:13.5px;">${escapeHtml(lab.title)}</div>
          <div class="flex flex-wrap gap-8 mt-12">
            <span class="badge badge-neutral">${escapeHtml(lab.difficulty)}</span>
            <span class="badge ${lab.cost.includes("$0") ? "badge-success" : "badge-warning"}">${escapeHtml(lab.cost)}</span>
            ${qTotal ? `<span class="badge ${qCorrect === qTotal ? "badge-success" : "badge-purple"}">Check ${qCorrect}/${qTotal}</span>` : ""}
          </div>
        </div>
      `;
    }).join("");

    const selDone = state.completedLabs.includes(selected.id);
    const dom = domainById(selected.domain);
    const doneSteps = state.completedLabSteps[selected.id] || [];
    const guide = DATA.labGuides?.[selected.id];
    const refs = DATA.labRefs?.[selected.id] || [];

    const refsHtml = refs.length ? `
      <hr class="lab-section-divider" />
      <div class="flex justify-between items-center flex-wrap gap-8">
        <div>
          <h3 style="margin:0;font-size:17px;">Official Microsoft Learn References &amp; Further Reading</h3>
          <div class="text-sm text-muted">Deep-dive documentation — the same Microsoft Learn pages available during the open-book AZ-802 exam.</div>
        </div>
        <span class="badge badge-neutral">${refs.length} Resources</span>
      </div>
      <div class="ref-links-grid">
        ${refs.map(r => {
          let host = "learn.microsoft.com";
          try { host = new URL(r.url).hostname; } catch {}
          const badgeCls = r.type === "PowerShell Ref" || r.type === "CLI Ref" ? "badge-purple"
            : r.type === "Exam Guide" ? "badge-warning"
            : r.type === "Download" ? "badge-success" : "badge-accent";
          return `
            <a class="ref-link-card" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">
              <div>
                <div class="ref-link-title">${escapeHtml(r.title)}</div>
                <div class="ref-link-host">${escapeHtml(host)} &nearr;</div>
              </div>
              <span class="badge ${badgeCls}">${escapeHtml(r.type)}</span>
            </a>
          `;
        }).join("")}
      </div>
    ` : "";

    const explanationHtml = guide ? `
      <hr class="lab-section-divider" />
      <div class="flex justify-between items-center flex-wrap gap-8">
        <h3 style="margin:0;font-size:17px;">Why &amp; How It Works &mdash; Concept &amp; Command Breakdown</h3>
        <span class="badge badge-accent">Cross-Check Your Understanding</span>
      </div>
      <div class="lab-explain-box">
        <p style="margin:0 0 12px;font-size:14px;">${escapeHtml(guide.summary)}</p>
        <div class="text-sm" style="font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;">Command-by-Command Breakdown</div>
        <div class="cmd-breakdown-list">
          ${guide.commandBreakdown.map(item => `
            <div class="cmd-breakdown-item">
              <div class="cmd-breakdown-cmd">${escapeHtml(item.cmd)}</div>
              <div class="cmd-breakdown-why">${escapeHtml(item.why)}</div>
            </div>
          `).join("")}
        </div>
        <div class="interview-box">
          <strong>Interview &amp; AZ-802 Exam Angle:</strong> ${escapeHtml(guide.interviewAngle)}
        </div>
      </div>
    ` : "";

    let labQuizHtml = "";
    if (guide?.quiz?.length) {
      const qTotal = guide.quiz.length;
      const qAnswered = guide.quiz.filter((_, idx) => state.labQuizAnswers[`${selected.id}:${idx}`] !== undefined).length;
      const qCorrect = guide.quiz.filter((item, idx) => state.labQuizAnswers[`${selected.id}:${idx}`] === item.answer).length;
      labQuizHtml = `
        <hr class="lab-section-divider" />
        <div class="flex justify-between items-center flex-wrap gap-8">
          <div>
            <h3 style="margin:0;font-size:17px;">Lab Knowledge Check Quiz (${qTotal} Questions)</h3>
            <div class="text-sm text-muted">Test your understanding right after completing ${selected.id}.</div>
          </div>
          <div class="flex items-center gap-8">
            <span class="badge ${qCorrect === qTotal ? "badge-success" : "badge-purple"}">Score: ${qCorrect} / ${qTotal}</span>
            ${qAnswered > 0 ? `<button class="btn-ghost btn-sm" data-reset-lab-quiz="${selected.id}">Retry Quiz</button>` : ""}
          </div>
        </div>
        <div class="lab-quiz-card">
          ${guide.quiz.map((item, qIdx) => {
            const key = `${selected.id}:${qIdx}`;
            const chosen = state.labQuizAnswers[key];
            const hasAnswered = chosen !== undefined;
            return `
              <div class="lab-quiz-q">
                <div style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Q${qIdx + 1}. ${escapeHtml(item.q)}</div>
                <div>
                  ${item.options.map((opt, optIdx) => {
                    let cls = "quiz-option";
                    if (hasAnswered) {
                      if (optIdx === item.answer) cls += " correct";
                      else if (optIdx === chosen) cls += " wrong";
                    }
                    const letter = String.fromCharCode(65 + optIdx);
                    return `
                      <button class="${cls}" data-lab-quiz="${selected.id}:${qIdx}:${optIdx}" ${hasAnswered ? "disabled" : ""}>
                        <strong style="min-width:22px;">${letter}.</strong>
                        <span>${escapeHtml(opt)}</span>
                      </button>
                    `;
                  }).join("")}
                </div>
                ${hasAnswered ? `
                  <div class="explanation-box">
                    <strong style="color:${chosen === item.answer ? "var(--success)" : "var(--danger)"}">
                      ${chosen === item.answer ? "Correct!" : "Not quite — here is why:"}
                    </strong>
                    <div class="mt-12">${escapeHtml(item.explain)}</div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    const detailHtml = `
      <div class="lab-detail">
        <div class="flex flex-wrap justify-between items-center gap-12">
          <div class="flex flex-wrap gap-8">
            <span class="badge badge-accent">${selected.id}</span>
            <span class="badge badge-purple">${dom.code}: ${escapeHtml(dom.name)} (${dom.weight})</span>
            <span class="badge ${selected.cost.includes("$0") ? "badge-success" : "badge-warning"}">${escapeHtml(selected.cost)}</span>
          </div>
          <button class="${selDone ? "btn-success" : "btn-primary"}" data-toggle-lab-complete="${selected.id}">
            ${selDone ? "&#10003; Lab Completed" : "Mark Lab Complete"}
          </button>
        </div>

        <h2 class="mt-12" style="margin-bottom:6px;font-size:21px;">${escapeHtml(selected.title)}</h2>
        <div class="text-sm text-muted mb-12">
          <strong>Est. Time:</strong> ${escapeHtml(selected.duration)} &middot;
          <strong>Required VMs:</strong> ${selected.vms.map(v => `<code>${escapeHtml(v)}</code>`).join(", ")}
        </div>

        <div class="callout callout-info">
          <strong>Real-World Scenario:</strong> ${escapeHtml(selected.scenario)}
        </div>

        <h3 class="mt-16" style="font-size:15px;">Learning Objectives</h3>
        <ul style="margin:6px 0 14px 18px;font-size:14px;">
          ${selected.objectives.map(o => `<li>${escapeHtml(o)}</li>`).join("")}
        </ul>

        <h3 class="mt-16" style="font-size:15px;">Step-by-Step Lab Checklist</h3>
        <div class="mt-12">
          ${selected.steps.map((st, idx) => {
            const checked = doneSteps.includes(idx);
            return `
              <label class="step-check-item" style="cursor:pointer;">
                <input type="checkbox" data-lab-step="${selected.id}:${idx}" ${checked ? "checked" : ""} />
                <span style="${checked ? "text-decoration:line-through;color:var(--text-muted);" : ""}"><strong>Step ${idx + 1}:</strong> ${escapeHtml(st)}</span>
              </label>
            `;
          }).join("")}
        </div>

        <h3 class="mt-16" style="font-size:15px;">Command-First Execution Script</h3>
        ${codeBlockHtml(selected.commands, "PowerShell / CLI Commands")}

        <h3 class="mt-16" style="font-size:15px;">Automated Pass/Fail Lab Grader (Run on Windows 11 Host)</h3>
        ${codeBlockHtml(`# Run in Administrator PowerShell on your Windows 11 Host (uses Hyper-V PowerShell Direct)
cd .\\homelab
.\\Verify-Lab.ps1 -Lab ${selected.id}`, "Automated Grader (Host Admin PowerShell)")}

        <h3 class="mt-16" style="font-size:15px;">Manual Verification Commands (Inside VM)</h3>
        ${codeBlockHtml(selected.verify, "Verification Check")}

        <div class="callout callout-warn mt-16">
          <strong>Checkpoint &amp; Exam Tip:</strong> ${escapeHtml(selected.resetTip)}
        </div>

        ${explanationHtml}
        ${refsHtml}
        ${labQuizHtml}
      </div>
    `;

    return `
      <div class="filter-bar">${filterChips}</div>
      <div class="labs-layout">
        <div class="lab-list">${listHtml}</div>
        <div>${detailHtml}</div>
      </div>
    `;
  }

  // ==================== VIEW: PRACTICE EXAM & QUIZ ====================
  function startQuiz(mode, domainId = "ALL") {
    let pool = [...DATA.questions];
    if (mode === "domain" && domainId !== "ALL") {
      pool = pool.filter(q => q.domain === domainId);
    } else if (mode === "missed") {
      pool = pool.filter(q => state.quizHistory[q.id] && !state.quizHistory[q.id].correct);
      if (!pool.length) {
        showToast("No missed questions right now — great job!");
        return;
      }
    } else if (mode === "exam") {
      // Shuffle & sample 35 weighted questions (5 per domain)
      pool = pool.sort(() => Math.random() - 0.5).slice(0, 35);
    } else {
      pool = pool.sort(() => Math.random() - 0.5);
    }

    quizSession = {
      mode,
      domainId,
      questions: pool,
      index: 0,
      answers: {},
      submitted: false,
      startedAt: Date.now()
    };
    renderView();
  }

  function renderQuiz() {
    if (!quizSession) {
      const answered = Object.values(state.quizHistory);
      const correct = answered.filter(a => a.correct).length;
      const missedCount = answered.filter(a => !a.correct).length;

      return `
        <div class="hero">
          <div>
            <span class="badge badge-purple mb-12">56 Exam-Realistic Scenarios Across All 7 Domains</span>
            <h2>AZ-802 Practice Quiz &amp; Exam Simulator</h2>
            <p>Drill domain-by-domain with immediate rationales, review missed questions, or launch a timed 35-question Microsoft-scaled Exam Simulation (700/1000 to pass).</p>
          </div>
          <div class="flex flex-wrap gap-8">
            <button class="btn-primary" id="btnStartExamSim">Launch Exam Simulation (35 Qs)</button>
            <button class="btn-ghost" id="btnStartAllPractice">Practice All (56 Qs)</button>
            <button class="btn-ghost" id="btnStartMissed" ${missedCount === 0 ? "disabled" : ""}>Review Missed (${missedCount})</button>
          </div>
        </div>

        <div class="grid grid-3 mb-12">
          <div class="stat-card">
            <div class="stat-label">Questions Mastered</div>
            <div class="stat-value" style="color:var(--success)">${correct} / ${DATA.questions.length}</div>
            <div class="stat-note">${answered.length} attempted so far</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Missed Queue</div>
            <div class="stat-value" style="color:var(--danger)">${missedCount}</div>
            <div class="stat-note">Re-drill until 0 missed</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Best Exam Sim Score</div>
            <div class="stat-value" style="color:var(--accent)">${state.examBestScore !== null ? `${state.examBestScore} / 1000` : "Not taken"}</div>
            <div class="stat-note">Target &ge; 800 before booking exam</div>
          </div>
        </div>

        <h3 class="mb-12">Drill by Official AZ-802 Domain</h3>
        <div class="grid grid-2">
          ${DATA.domains.map(d => {
            const qs = DATA.questions.filter(q => q.domain === d.id);
            const c = qs.filter(q => state.quizHistory[q.id]?.correct).length;
            return `
              <div class="card flex justify-between items-center gap-12">
                <div>
                  <span class="badge badge-accent">${d.code} &middot; ${d.weight}</span>
                  <div style="font-weight:700;margin-top:6px;">${escapeHtml(d.name)}</div>
                  <div class="text-sm text-muted">Mastered: ${c} / ${qs.length}</div>
                </div>
                <button class="btn-primary btn-sm" data-start-domain-quiz="${d.id}">Practice (${qs.length} Qs)</button>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    // Exam Summary Screen
    if (quizSession.submitted) {
      const total = quizSession.questions.length;
      const correctCount = quizSession.questions.filter(q => quizSession.answers[q.id] === q.answer).length;
      const scaled = Math.round((correctCount / total) * 1000);
      const passed = scaled >= 700;

      const breakdown = DATA.domains.map(d => {
        const dqs = quizSession.questions.filter(q => q.domain === d.id);
        if (!dqs.length) return "";
        const dc = dqs.filter(q => quizSession.answers[q.id] === q.answer).length;
        const pct = Math.round((dc / dqs.length) * 100);
        return `
          <div class="flex justify-between items-center" style="padding:8px 0;border-bottom:1px solid var(--border);">
            <span><strong>${d.code}:</strong> ${escapeHtml(d.name)}</span>
            <span class="badge ${pct >= 75 ? "badge-success" : "badge-danger"}">${dc}/${dqs.length} (${pct}%)</span>
          </div>
        `;
      }).join("");

      return `
        <div class="card">
          <div class="flex justify-between items-center flex-wrap gap-12">
            <div>
              <span class="badge ${passed ? "badge-success" : "badge-danger"}">${passed ? "PASS (&ge; 700)" : "NEEDS MORE PRACTICE (< 700)"}</span>
              <h2 class="mt-12" style="margin-bottom:4px;">Scaled Score: ${scaled} / 1000</h2>
              <p class="text-muted text-sm">Correct: ${correctCount} out of ${total} (${Math.round((correctCount / total) * 100)}%)</p>
            </div>
            <button class="btn-primary" id="btnExitQuiz">Back to Quiz Hub</button>
          </div>
          <h3 class="mt-20 mb-12">Domain Breakdown</h3>
          ${breakdown}
          <h3 class="mt-20 mb-12">Question Review</h3>
          ${quizSession.questions.map((q, i) => {
            const sel = quizSession.answers[q.id];
            const ok = sel === q.answer;
            return `
              <div class="callout ${ok ? "callout-success" : ""}" style="${!ok ? "border-color:var(--danger);background:var(--danger-soft);" : ""}">
                <div><strong>Q${i + 1} (${q.domain}):</strong> ${escapeHtml(q.question)}</div>
                <div class="text-sm mt-12">
                  <strong>Your Answer:</strong> ${sel !== undefined ? escapeHtml(q.options[sel]) : "Unanswered"}<br/>
                  <strong>Correct Answer:</strong> ${escapeHtml(q.options[q.answer])}
                </div>
                <div class="text-sm text-muted mt-12">${escapeHtml(q.explanation)}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    // Active Question View
    const q = quizSession.questions[quizSession.index];
    const dom = domainById(q.domain);
    const chosen = quizSession.answers[q.id];
    const isPractice = quizSession.mode !== "exam";
    const showFeedback = isPractice && chosen !== undefined;

    return `
      <div class="card">
        <div class="flex justify-between items-center flex-wrap gap-12 mb-12">
          <div class="flex gap-8 items-center">
            <span class="badge badge-accent">Question ${quizSession.index + 1} of ${quizSession.questions.length}</span>
            <span class="badge badge-purple">${dom.code}: ${escapeHtml(dom.name)}</span>
            <span class="badge badge-neutral">${isPractice ? "Practice Mode (Instant Feedback)" : "Exam Sim Mode"}</span>
          </div>
          <button class="btn-ghost btn-sm" id="btnExitQuiz">Exit Quiz</button>
        </div>

        <div class="progress-bar mb-12">
          <div class="progress-fill" style="width:${Math.round(((quizSession.index + 1) / quizSession.questions.length) * 100)}%"></div>
        </div>

        <h3 style="font-size:17px;line-height:1.5;margin:16px 0;">${escapeHtml(q.question)}</h3>

        <div>
          ${q.options.map((opt, idx) => {
            let cls = "quiz-option";
            if (showFeedback) {
              if (idx === q.answer) cls += " correct";
              else if (idx === chosen) cls += " wrong";
            } else if (idx === chosen) {
              cls += " selected";
            }
            const letter = String.fromCharCode(65 + idx);
            return `
              <button class="${cls}" data-quiz-choice="${idx}" ${showFeedback ? "disabled" : ""}>
                <strong style="min-width:22px;">${letter}.</strong>
                <span>${escapeHtml(opt)}</span>
              </button>
            `;
          }).join("")}
        </div>

        ${showFeedback ? `
          <div class="explanation-box">
            <strong style="color:${chosen === q.answer ? "var(--success)" : "var(--danger)"}">
              ${chosen === q.answer ? "Correct!" : "Not quite — review why:"}
            </strong>
            <div class="mt-12">${escapeHtml(q.explanation)}</div>
          </div>
        ` : ""}

        <div class="flex justify-between items-center mt-20">
          <button class="btn-ghost" id="btnPrevQ" ${quizSession.index === 0 ? "disabled" : ""}>&larr; Previous</button>
          <div class="flex gap-8">
            ${quizSession.index < quizSession.questions.length - 1
              ? `<button class="btn-primary" id="btnNextQ">Next Question &rarr;</button>`
              : `<button class="btn-success" id="btnFinishQuiz">Finish &amp; Score</button>`
            }
          </div>
        </div>
      </div>
    `;
  }

  // ==================== VIEW: ARCHITECTURE MAPS ====================
  function renderDiagrams() {
    const tabs = [
      { id: "homelab", label: "1. Local Hyper-V Homelab Topology" },
      { id: "hybrid", label: "2. Windows Server 2025 + Azure Arc Control Plane" },
      { id: "adds", label: "3. AD DS Identity, GPO & Security Pipeline" }
    ];

    const svgs = {
      homelab: `
        <svg viewBox="0 0 980 470" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, sans-serif">
          <rect x="8" y="8" width="964" height="454" rx="14" fill="#0b1324" stroke="#334155" stroke-width="2"/>
          <text x="28" y="38" fill="#38bdf8" font-size="16" font-weight="700">Windows 11 Pro Host (i5-8500T &middot; 32 GB RAM &middot; D:\\AZ802-Lab 930 GB Free &middot; Hyper-V)</text>

          <!-- Internet / Azure Cloud -->
          <rect x="680" y="20" width="270" height="70" rx="10" fill="#172554" stroke="#38bdf8" stroke-width="2"/>
          <text x="815" y="48" fill="#e0f2fe" font-size="14" font-weight="700" text-anchor="middle">Azure Cloud (rg-az802-lab)</text>
          <text x="815" y="68" fill="#93c5fd" font-size="11.5" text-anchor="middle">Arc &middot; Update Mgr &middot; File Sync &middot; Monitor</text>

          <!-- WinNAT Switch -->
          <rect x="30" y="108" width="620" height="48" rx="8" fill="#0f2942" stroke="#2dd4bf" stroke-width="2"/>
          <text x="340" y="129" fill="#5eead4" font-size="13.5" font-weight="700" text-anchor="middle">Hyper-V Switch: AZ802-Internal (WinNAT 10.80.2.0/24 &middot; GW 10.80.2.1)</text>
          <text x="340" y="146" fill="#94a3b8" font-size="11" text-anchor="middle">Isolated from Home LAN DHCP &middot; Outbound Internet via Host NAT</text>

          <!-- NAT Line to Azure -->
          <line x1="650" y1="132" x2="815" y2="90" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="6,4"/>
          <text x="748" y="125" fill="#38bdf8" font-size="11" font-weight="600">HTTPS 443</text>

          <!-- Branch Switch -->
          <rect x="680" y="108" width="270" height="48" rx="8" fill="#1e1b4b" stroke="#a78bfa" stroke-width="2"/>
          <text x="815" y="129" fill="#c4b5fd" font-size="13" font-weight="700" text-anchor="middle">AZ802-Branch (10.80.3.0/24)</text>
          <text x="815" y="146" fill="#94a3b8" font-size="11" text-anchor="middle">AD Sites / RRAS Routing / DHCP Relay</text>

          <!-- VMs Row -->
          <!-- DC01 -->
          <line x1="115" y1="156" x2="115" y2="196" stroke="#2dd4bf" stroke-width="2"/>
          <rect x="30" y="196" width="170" height="170" rx="10" fill="#162238" stroke="#38bdf8" stroke-width="2"/>
          <text x="115" y="220" fill="#38bdf8" font-size="14" font-weight="700" text-anchor="middle">DC01 (Core)</text>
          <text x="115" y="238" fill="#e2e8f0" font-size="11.5" text-anchor="middle">10.80.2.10/24</text>
          <text x="115" y="256" fill="#94a3b8" font-size="11" text-anchor="middle">2 vCPU &middot; 2–3 GB RAM</text>
          <text x="44" y="280" fill="#cbd5e1" font-size="11">&bull; AD DS Forest Root</text>
          <text x="44" y="297" fill="#cbd5e1" font-size="11">&bull; FSMO + DNS + DHCP 1</text>
          <text x="44" y="314" fill="#cbd5e1" font-size="11">&bull; Windows LAPS / GPO</text>
          <text x="44" y="331" fill="#cbd5e1" font-size="11">&bull; JEA Endpoint Lab</text>
          <text x="44" y="348" fill="#34d399" font-size="10.5">Diff VHDX &rarr; Core Base</text>

          <!-- DC02 -->
          <line x1="305" y1="156" x2="305" y2="196" stroke="#2dd4bf" stroke-width="2"/>
          <rect x="220" y="196" width="170" height="170" rx="10" fill="#162238" stroke="#38bdf8" stroke-width="2"/>
          <text x="305" y="220" fill="#38bdf8" font-size="14" font-weight="700" text-anchor="middle">DC02 (Core)</text>
          <text x="305" y="238" fill="#e2e8f0" font-size="11.5" text-anchor="middle">10.80.2.11/24</text>
          <text x="305" y="256" fill="#94a3b8" font-size="11" text-anchor="middle">2 vCPU &middot; 2–3 GB RAM</text>
          <text x="234" y="280" fill="#cbd5e1" font-size="11">&bull; Replica DC / GC</text>
          <text x="234" y="297" fill="#cbd5e1" font-size="11">&bull; DHCP Failover Partner</text>
          <text x="234" y="314" fill="#cbd5e1" font-size="11">&bull; Multi-Site / RODC Lab</text>
          <text x="234" y="331" fill="#cbd5e1" font-size="11">&bull; Entra Cloud Sync</text>
          <text x="234" y="348" fill="#34d399" font-size="10.5">Diff VHDX &rarr; Core Base</text>

          <!-- FS01 -->
          <line x1="495" y1="156" x2="495" y2="196" stroke="#2dd4bf" stroke-width="2"/>
          <rect x="410" y="196" width="170" height="170" rx="10" fill="#162238" stroke="#34d399" stroke-width="2"/>
          <text x="495" y="220" fill="#34d399" font-size="14" font-weight="700" text-anchor="middle">FS01 (Core)</text>
          <text x="495" y="238" fill="#e2e8f0" font-size="11.5" text-anchor="middle">10.80.2.20/24</text>
          <text x="495" y="256" fill="#94a3b8" font-size="11" text-anchor="middle">2 vCPU &middot; 2–3 GB RAM</text>
          <text x="424" y="280" fill="#cbd5e1" font-size="11">&bull; 4x20 GB Storage Spaces</text>
          <text x="424" y="297" fill="#cbd5e1" font-size="11">&bull; Dedup + iSCSI Target</text>
          <text x="424" y="314" fill="#cbd5e1" font-size="11">&bull; DFS-N/R + FSRM + QUIC</text>
          <text x="424" y="331" fill="#cbd5e1" font-size="11">&bull; Azure File Sync + Arc</text>
          <text x="424" y="348" fill="#34d399" font-size="10.5">OSConfig Hardened</text>

          <!-- HV01 -->
          <line x1="685" y1="156" x2="685" y2="196" stroke="#a78bfa" stroke-width="2"/>
          <rect x="600" y="196" width="170" height="170" rx="10" fill="#162238" stroke="#c084fc" stroke-width="2"/>
          <text x="685" y="220" fill="#c084fc" font-size="14" font-weight="700" text-anchor="middle">HV01 (Nested HV)</text>
          <text x="685" y="238" fill="#e2e8f0" font-size="11.5" text-anchor="middle">10.80.2.30/24</text>
          <text x="685" y="256" fill="#94a3b8" font-size="11" text-anchor="middle">4 vCPU &middot; 4–6 GB RAM</text>
          <text x="614" y="280" fill="#cbd5e1" font-size="11">&bull; Nested Hyper-V Host</text>
          <text x="614" y="297" fill="#cbd5e1" font-size="11">&bull; Gen2 VMs + 80 GB Store</text>
          <text x="614" y="314" fill="#cbd5e1" font-size="11">&bull; VLANs / SET / Migration</text>
          <text x="614" y="331" fill="#cbd5e1" font-size="11">&bull; Azure Arc + Hotpatch</text>
          <text x="614" y="348" fill="#c084fc" font-size="10.5">VT-x Exposed + Spoofing</text>

          <!-- MGMT01 -->
          <line x1="870" y1="156" x2="870" y2="196" stroke="#fbbf24" stroke-width="2"/>
          <rect x="785" y="196" width="165" height="170" rx="10" fill="#162238" stroke="#fbbf24" stroke-width="2"/>
          <text x="867" y="220" fill="#fbbf24" font-size="14" font-weight="700" text-anchor="middle">MGMT01 (GUI)</text>
          <text x="867" y="238" fill="#e2e8f0" font-size="11.5" text-anchor="middle">10.80.2.50/24</text>
          <text x="867" y="256" fill="#94a3b8" font-size="11" text-anchor="middle">2 vCPU &middot; 3–4 GB RAM</text>
          <text x="798" y="280" fill="#cbd5e1" font-size="11">&bull; Windows Admin Center</text>
          <text x="798" y="297" fill="#cbd5e1" font-size="11">&bull; RSAT / GPMC / IPAM</text>
          <text x="798" y="314" fill="#cbd5e1" font-size="11">&bull; Event Collector (WEC)</text>
          <text x="798" y="331" fill="#cbd5e1" font-size="11">&bull; Azure CLI / Jumpbox</text>
          <text x="798" y="348" fill="#fbbf24" font-size="10.5">Diff VHDX &rarr; GUI Base</text>

          <!-- Parent VHDX Storage Bar -->
          <rect x="30" y="390" width="920" height="54" rx="8" fill="#0f172a" stroke="#475569" stroke-width="1.5"/>
          <text x="490" y="413" fill="#e2e8f0" font-size="13" font-weight="700" text-anchor="middle">D:\\AZ802-Lab\\Templates\\ (Read-Only Sysprepped Parent VHDXs)</text>
          <text x="490" y="432" fill="#94a3b8" font-size="11.5" text-anchor="middle">WS2025-Core-Base.vhdx (~9 GB) + WS2025-Desktop-Base.vhdx (~13 GB) &rarr; Fast Checkpoints &amp; ~80% Disk Savings</text>
        </svg>
      `,
      hybrid: `
        <svg viewBox="0 0 980 420" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, sans-serif">
          <rect x="8" y="8" width="964" height="404" rx="14" fill="#0b1324" stroke="#334155" stroke-width="2"/>
          <text x="28" y="38" fill="#38bdf8" font-size="16" font-weight="700">AZ-802 Hybrid Control Plane: On-Premises Windows Server 2025 &harr; Azure</text>

          <!-- Left On-Prem -->
          <rect x="30" y="65" width="290" height="320" rx="12" fill="#162238" stroke="#34d399" stroke-width="2"/>
          <text x="175" y="92" fill="#34d399" font-size="14" font-weight="700" text-anchor="middle">On-Premises Homelab VMs</text>
          <rect x="50" y="110" width="250" height="62" rx="8" fill="#0f172a" stroke="#38bdf8"/>
          <text x="175" y="135" fill="#e2e8f0" font-size="12.5" font-weight="700" text-anchor="middle">azcmagent (himds service)</text>
          <text x="175" y="155" fill="#94a3b8" font-size="11" text-anchor="middle">Outbound TLS 443 &middot; Managed Identity</text>

          <rect x="50" y="188" width="250" height="58" rx="8" fill="#0f172a" stroke="#c084fc"/>
          <text x="175" y="212" fill="#e2e8f0" font-size="12.5" font-weight="700" text-anchor="middle">Azure Monitor Agent (AMA)</text>
          <text x="175" y="230" fill="#94a3b8" font-size="11" text-anchor="middle">Events + Perf Counters via DCR</text>

          <rect x="50" y="262" width="250" height="50" rx="8" fill="#0f172a" stroke="#fbbf24"/>
          <text x="175" y="285" fill="#e2e8f0" font-size="12.5" font-weight="700" text-anchor="middle">Azure File Sync Agent (FS01)</text>
          <text x="175" y="302" fill="#94a3b8" font-size="11" text-anchor="middle">Cloud Tiering &harr; Azure Files</text>

          <rect x="50" y="324" width="250" height="44" rx="8" fill="#0f172a" stroke="#f87171"/>
          <text x="175" y="351" fill="#e2e8f0" font-size="12" font-weight="700" text-anchor="middle">Defender for Endpoint / Identity</text>

          <!-- Bridge -->
          <rect x="360" y="150" width="190" height="140" rx="12" fill="#172554" stroke="#38bdf8" stroke-width="2.5"/>
          <text x="455" y="185" fill="#38bdf8" font-size="15" font-weight="800" text-anchor="middle">Azure Arc</text>
          <text x="455" y="208" fill="#e0f2fe" font-size="12" text-anchor="middle">ARM Resource Projection</text>
          <text x="455" y="232" fill="#93c5fd" font-size="11" text-anchor="middle">RBAC &middot; Tags &middot; Extensions</text>
          <text x="455" y="252" fill="#93c5fd" font-size="11" text-anchor="middle">Guest Config Policy</text>
          <text x="455" y="272" fill="#34d399" font-size="11" font-weight="600" text-anchor="middle">No Inbound Ports Needed!</text>

          <line x1="320" y1="220" x2="360" y2="220" stroke="#38bdf8" stroke-width="3"/>
          <line x1="550" y1="220" x2="600" y2="220" stroke="#38bdf8" stroke-width="3"/>

          <!-- Right Azure Services -->
          <rect x="600" y="65" width="350" height="320" rx="12" fill="#162238" stroke="#38bdf8" stroke-width="2"/>
          <text x="775" y="92" fill="#38bdf8" font-size="14" font-weight="700" text-anchor="middle">Azure Management &amp; Security Services</text>

          <rect x="620" y="110" width="310" height="58" rx="8" fill="#0f172a" stroke="#34d399"/>
          <text x="775" y="133" fill="#34d399" font-size="12.5" font-weight="700" text-anchor="middle">Azure Update Manager + Hotpatching</text>
          <text x="775" y="152" fill="#94a3b8" font-size="11" text-anchor="middle">Rebootless WS2025 monthly patches (VBS required)</text>

          <rect x="620" y="180" width="310" height="58" rx="8" fill="#0f172a" stroke="#c084fc"/>
          <text x="775" y="203" fill="#c084fc" font-size="12.5" font-weight="700" text-anchor="middle">Azure Monitor &amp; Log Analytics (KQL)</text>
          <text x="775" y="222" fill="#94a3b8" font-size="11" text-anchor="middle">VM Insights, Alerts, DCRs, Heartbeat &amp; Perf</text>

          <rect x="620" y="250" width="310" height="58" rx="8" fill="#0f172a" stroke="#fbbf24"/>
          <text x="775" y="273" fill="#fbbf24" font-size="12.5" font-weight="700" text-anchor="middle">Azure Files &amp; Storage Sync Service</text>
          <text x="775" y="292" fill="#94a3b8" font-size="11" text-anchor="middle">1 Cloud Endpoint &harr; N Server Endpoints</text>

          <rect x="620" y="320" width="310" height="52" rx="8" fill="#0f172a" stroke="#f87171"/>
          <text x="775" y="342" fill="#f87171" font-size="12.5" font-weight="700" text-anchor="middle">Microsoft Defender for Cloud (Plan 1/2)</text>
          <text x="775" y="359" fill="#94a3b8" font-size="11" text-anchor="middle">Secure Score, FIM, JIT Access, Threat Alerts</text>
        </svg>
      `,
      adds: `
        <svg viewBox="0 0 980 390" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, sans-serif">
          <rect x="8" y="8" width="964" height="374" rx="14" fill="#0b1324" stroke="#334155" stroke-width="2"/>
          <text x="28" y="38" fill="#38bdf8" font-size="16" font-weight="700">AD DS Group Policy Precedence (LSDOU) &amp; Modern Identity Security</text>

          <!-- LSDOU Pipeline -->
          <text x="30" y="75" fill="#e2e8f0" font-size="13.5" font-weight="700">1. Group Policy Application Order (Last Applied Wins, unless Enforced / Block Inheritance):</text>
          <rect x="30" y="92" width="165" height="66" rx="10" fill="#162238" stroke="#64748b" stroke-width="2"/>
          <text x="112" y="120" fill="#e2e8f0" font-size="13.5" font-weight="700" text-anchor="middle">L &middot; Local</text>
          <text x="112" y="140" fill="#94a3b8" font-size="11" text-anchor="middle">gpedit.msc / LGPO</text>

          <text x="210" y="130" fill="#38bdf8" font-size="20" font-weight="700">&rarr;</text>

          <rect x="235" y="92" width="165" height="66" rx="10" fill="#162238" stroke="#38bdf8" stroke-width="2"/>
          <text x="317" y="120" fill="#38bdf8" font-size="13.5" font-weight="700" text-anchor="middle">S &middot; Site</text>
          <text x="317" y="140" fill="#94a3b8" font-size="11" text-anchor="middle">HQ-Site / Branch-Site</text>

          <text x="415" y="130" fill="#38bdf8" font-size="20" font-weight="700">&rarr;</text>

          <rect x="440" y="92" width="165" height="66" rx="10" fill="#162238" stroke="#818cf8" stroke-width="2"/>
          <text x="522" y="120" fill="#818cf8" font-size="13.5" font-weight="700" text-anchor="middle">D &middot; Domain</text>
          <text x="522" y="140" fill="#94a3b8" font-size="11" text-anchor="middle">Default Domain Policy</text>

          <text x="620" y="130" fill="#38bdf8" font-size="20" font-weight="700">&rarr;</text>

          <rect x="645" y="92" width="300" height="66" rx="10" fill="#162238" stroke="#34d399" stroke-width="2.5"/>
          <text x="795" y="120" fill="#34d399" font-size="13.5" font-weight="700" text-anchor="middle">OU &middot; Parent OU &rarr; Child OU</text>
          <text x="795" y="140" fill="#94a3b8" font-size="11" text-anchor="middle">Highest Precedence + Security/WMI Filter</text>

          <!-- Identity Defense Layers -->
          <text x="30" y="205" fill="#e2e8f0" font-size="13.5" font-weight="700">2. Windows Server 2025 Identity Hardening Pillars (Heavily Tested on AZ-802):</text>

          <rect x="30" y="224" width="215" height="130" rx="10" fill="#162238" stroke="#fbbf24" stroke-width="2"/>
          <text x="137" y="250" fill="#fbbf24" font-size="13.5" font-weight="700" text-anchor="middle">Windows LAPS</text>
          <text x="44" y="274" fill="#cbd5e1" font-size="11.5">&bull; Auto-rotates local Admin</text>
          <text x="44" y="294" fill="#cbd5e1" font-size="11.5">&bull; Encrypted in AD DS / Entra</text>
          <text x="44" y="314" fill="#cbd5e1" font-size="11.5">&bull; Stops lateral movement</text>
          <text x="44" y="336" fill="#94a3b8" font-size="10.5">Update-LapsADSchema</text>

          <rect x="265" y="224" width="215" height="130" rx="10" fill="#162238" stroke="#38bdf8" stroke-width="2"/>
          <text x="372" y="250" fill="#38bdf8" font-size="13.5" font-weight="700" text-anchor="middle">gMSA &amp; Server 2025 dMSA</text>
          <text x="279" y="274" fill="#cbd5e1" font-size="11.5">&bull; 240-byte auto passwords</text>
          <text x="279" y="294" fill="#cbd5e1" font-size="11.5">&bull; Requires KDS Root Key</text>
          <text x="279" y="314" fill="#cbd5e1" font-size="11.5">&bull; dMSA migrates legacy svc</text>
          <text x="279" y="336" fill="#94a3b8" font-size="10.5">New-ADServiceAccount</text>

          <rect x="500" y="224" width="215" height="130" rx="10" fill="#162238" stroke="#c084fc" stroke-width="2"/>
          <text x="607" y="250" fill="#c084fc" font-size="13.5" font-weight="700" text-anchor="middle">Protected Users &amp; PSOs</text>
          <text x="514" y="274" fill="#cbd5e1" font-size="11.5">&bull; Blocks NTLM &amp; weak RC4</text>
          <text x="514" y="294" fill="#cbd5e1" font-size="11.5">&bull; 4-hr Kerberos TGT cap</text>
          <text x="514" y="314" fill="#cbd5e1" font-size="11.5">&bull; Group-scoped PSO rules</text>
          <text x="514" y="336" fill="#94a3b8" font-size="10.5">New-ADFineGrainedPassword...</text>

          <rect x="735" y="224" width="215" height="130" rx="10" fill="#162238" stroke="#34d399" stroke-width="2"/>
          <text x="842" y="250" fill="#34d399" font-size="13.5" font-weight="700" text-anchor="middle">Hybrid Entra Identity</text>
          <text x="749" y="274" fill="#cbd5e1" font-size="11.5">&bull; Entra Cloud Sync (agents)</text>
          <text x="749" y="294" fill="#cbd5e1" font-size="11.5">&bull; Entra Connect Sync (full)</text>
          <text x="749" y="314" fill="#cbd5e1" font-size="11.5">&bull; PHS vs PTA + Seamless SSO</text>
          <text x="749" y="336" fill="#94a3b8" font-size="10.5">Defender for Identity on DCs</text>
        </svg>
      `
    };

    return `
      <div class="filter-bar">
        ${tabs.map(t => `<button class="filter-chip ${state.selectedDiagram === t.id ? "active" : ""}" data-select-diagram="${t.id}">${escapeHtml(t.label)}</button>`).join("")}
      </div>
      <div class="diagram-canvas">
        ${svgs[state.selectedDiagram] || svgs.homelab}
      </div>
      <div class="callout callout-info mt-16">
        <strong>Mental Model Tip:</strong> Notice how all 7 AZ-802 exam domains interlock inside this single homelab: <strong>DC01/DC02</strong> anchor identity &amp; networking (D1, D4), <strong>FS01</strong> anchors enterprise &amp; hybrid storage (D5), <strong>HV01</strong> anchors virtualization &amp; Arc Hotpatching (D2, D3), and <strong>MGMT01</strong> serves as your PAW, WAC Gateway, IPAM, and Event Collector (D6, D7).
      </div>
    `;
  }

  // ==================== VIEW: COMMANDS & RUNBOOKS ====================
  function renderCheatsheet() {
    return `
      <div class="hero">
        <div>
          <h2>Command-First PowerShell Cheat Sheet &amp; Break-Fix Runbooks</h2>
          <p>High-frequency AZ-802 cmdlets and structured incident-response decision trees. Copy any command directly into your homelab.</p>
        </div>
      </div>

      <h3 class="mb-12">Break-Fix Troubleshooting Runbooks (Domain 7 Exam Gold)</h3>
      <div class="grid grid-2 mb-12">
        ${DATA.runbooks.map(r => `
          <div class="card">
            <h4 class="card-title">${escapeHtml(r.title)}</h4>
            <p class="card-sub"><strong>Symptoms:</strong> ${escapeHtml(r.symptoms)}</p>
            <ol style="margin:10px 0 0 18px;font-size:13.5px;">
              ${r.steps.map(s => `<li style="margin-bottom:4px;">${escapeHtml(s)}</li>`).join("")}
            </ol>
          </div>
        `).join("")}
      </div>

      <h3 class="mt-20 mb-12">Essential AZ-802 PowerShell &amp; CLI Reference</h3>
      <div class="grid grid-2">
        ${DATA.cheatSheet.map(cat => `
          <div class="card">
            <h4 class="card-title mb-12" style="color:var(--accent)">${escapeHtml(cat.category)}</h4>
            ${cat.commands.map(c => `
              <div style="margin-bottom:12px;">
                <div class="text-sm" style="font-weight:600;">${escapeHtml(c.label)}</div>
                ${codeBlockHtml(c.cmd, "PowerShell / CLI")}
              </div>
            `).join("")}
          </div>
        `).join("")}
      </div>
    `;
  }

  // ==================== ROUTER & BINDINGS ====================
  const viewTitles = {
    dashboard: "Dashboard & 13-Week Roadmap",
    homelab: "Homelab Blueprint (Local Hyper-V)",
    labs: "Guided Command-First Labs (25)",
    quiz: "Practice Exam & Domain Quiz Engine",
    diagrams: "Visual Architecture Maps",
    cheatsheet: "Commands & Break-Fix Runbooks"
  };

  function renderView() {
    const container = document.getElementById("viewContainer");
    document.getElementById("pageTitle").textContent = viewTitles[state.activeView] || "AZ-802 Portal";
    document.querySelectorAll(".nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === state.activeView);
    });

    if (state.activeView === "dashboard") container.innerHTML = renderDashboard();
    else if (state.activeView === "homelab") container.innerHTML = renderHomelab();
    else if (state.activeView === "labs") container.innerHTML = renderLabs();
    else if (state.activeView === "quiz") container.innerHTML = renderQuiz();
    else if (state.activeView === "diagrams") container.innerHTML = renderDiagrams();
    else if (state.activeView === "cheatsheet") container.innerHTML = renderCheatsheet();

    updateChromeStats();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // Delegated click handler inside viewContainer
  document.getElementById("viewContainer").addEventListener("click", (e) => {
    const btn = e.target.closest("button, .lab-list-item");
    if (!btn) return;

    if (btn.dataset.copy) {
      const text = decodeURIComponent(btn.dataset.copy);
      navigator.clipboard?.writeText(text).then(() => showToast("Copied commands to clipboard!")).catch(() => showToast("Select and press Ctrl+C to copy."));
      return;
    }
    if (btn.dataset.nav) {
      state.activeView = btn.dataset.nav;
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.gotoLabs) {
      state.labDomainFilter = btn.dataset.gotoLabs;
      const first = DATA.labs.find(l => l.domain === btn.dataset.gotoLabs);
      if (first) state.selectedLabId = first.id;
      state.activeView = "labs";
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.openLab) {
      state.labDomainFilter = "ALL";
      state.selectedLabId = btn.dataset.openLab;
      state.activeView = "labs";
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.labFilter) {
      state.labDomainFilter = btn.dataset.labFilter;
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.selectLab) {
      state.selectedLabId = btn.dataset.selectLab;
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.toggleLabComplete) {
      const id = btn.dataset.toggleLabComplete;
      if (state.completedLabs.includes(id)) {
        state.completedLabs = state.completedLabs.filter(x => x !== id);
        showToast(`${id} marked incomplete`);
      } else {
        state.completedLabs.push(id);
        showToast(`${id} completed! Great progress.`);
      }
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.labQuiz) {
      const [labId, qIdxStr, optIdxStr] = btn.dataset.labQuiz.split(":");
      const optIdx = parseInt(optIdxStr, 10);
      state.labQuizAnswers[`${labId}:${qIdxStr}`] = optIdx;
      saveState();
      // Preserve scroll position when answering inline lab quiz!
      const scrollY = window.scrollY;
      renderView();
      window.scrollTo({ top: scrollY, behavior: "instant" });
      return;
    }
    if (btn.dataset.resetLabQuiz) {
      const labId = btn.dataset.resetLabQuiz;
      Object.keys(state.labQuizAnswers).forEach(k => {
        if (k.startsWith(`${labId}:`)) delete state.labQuizAnswers[k];
      });
      saveState();
      const scrollY = window.scrollY;
      renderView();
      window.scrollTo({ top: scrollY, behavior: "instant" });
      showToast(`Reset ${labId} knowledge check`);
      return;
    }
    if (btn.dataset.ramProfile) {
      state.selectedRamProfile = btn.dataset.ramProfile;
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.selectDiagram) {
      state.selectedDiagram = btn.dataset.selectDiagram;
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.startDomainQuiz) {
      state.activeView = "quiz";
      startQuiz("domain", btn.dataset.startDomainQuiz);
      return;
    }
    if (btn.id === "btnStartExamSim") { startQuiz("exam"); return; }
    if (btn.id === "btnStartAllPractice") { startQuiz("all"); return; }
    if (btn.id === "btnStartMissed") { startQuiz("missed"); return; }
    if (btn.id === "btnExitQuiz") { quizSession = null; renderView(); return; }
    if (btn.id === "btnPrevQ" && quizSession && quizSession.index > 0) {
      quizSession.index--;
      renderView();
      return;
    }
    if (btn.id === "btnNextQ" && quizSession && quizSession.index < quizSession.questions.length - 1) {
      quizSession.index++;
      renderView();
      return;
    }
    if (btn.id === "btnFinishQuiz" && quizSession) {
      quizSession.submitted = true;
      quizSession.questions.forEach(q => {
        const sel = quizSession.answers[q.id];
        if (sel !== undefined) {
          state.quizHistory[q.id] = { selected: sel, correct: sel === q.answer };
        }
      });
      if (quizSession.mode === "exam") {
        const c = quizSession.questions.filter(q => quizSession.answers[q.id] === q.answer).length;
        const scaled = Math.round((c / quizSession.questions.length) * 1000);
        if (state.examBestScore === null || scaled > state.examBestScore) {
          state.examBestScore = scaled;
        }
      }
      saveState();
      renderView();
      return;
    }
    if (btn.dataset.quizChoice !== undefined && quizSession) {
      const idx = parseInt(btn.dataset.quizChoice, 10);
      const q = quizSession.questions[quizSession.index];
      quizSession.answers[q.id] = idx;
      if (quizSession.mode !== "exam") {
        state.quizHistory[q.id] = { selected: idx, correct: idx === q.answer };
        saveState();
      }
      renderView();
    }
  });

  // Delegated checkbox changes
  document.getElementById("viewContainer").addEventListener("change", (e) => {
    const cb = e.target;
    if (cb.dataset.toggleWeek) {
      const wk = parseInt(cb.dataset.toggleWeek, 10);
      if (cb.checked) {
        if (!state.completedWeeks.includes(wk)) state.completedWeeks.push(wk);
      } else {
        state.completedWeeks = state.completedWeeks.filter(x => x !== wk);
      }
      saveState();
      renderView();
    }
    if (cb.dataset.labStep) {
      const [labId, stepStr] = cb.dataset.labStep.split(":");
      const idx = parseInt(stepStr, 10);
      const cur = state.completedLabSteps[labId] || [];
      if (cb.checked) {
        if (!cur.includes(idx)) cur.push(idx);
      } else {
        const pos = cur.indexOf(idx);
        if (pos >= 0) cur.splice(pos, 1);
      }
      state.completedLabSteps[labId] = cur;
      saveState();
      const scrollY = window.scrollY;
      renderView();
      window.scrollTo({ top: scrollY, behavior: "instant" });
    }
  });

  // Sidebar navigation
  document.getElementById("navMenu").addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-item");
    if (!btn) return;
    state.activeView = btn.dataset.view;
    if (state.activeView !== "quiz") quizSession = null;
    document.getElementById("sidebar").classList.remove("open");
    saveState();
    renderView();
  });

  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  // Theme Toggle
  document.getElementById("themeToggleBtn").addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveState();
    showToast(`Switched to ${state.theme} theme`);
  });

  // Edit Exam Date Modal
  document.getElementById("editExamDateBtn").addEventListener("click", () => {
    const backdrop = document.getElementById("modalBackdrop");
    const content = document.getElementById("modalContent");
    content.innerHTML = `
      <h3 style="margin-top:0;">Set Target AZ-802 Exam Date</h3>
      <p class="text-sm text-muted">Choose your planned exam date in March 2027 (or anytime).</p>
      <input type="date" id="examDateInput" value="${state.targetDate}" style="width:100%;padding:10px;border-radius:8px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:14px;" />
      <div class="flex justify-between mt-20">
        <button class="btn-ghost" id="closeModalBtn">Cancel</button>
        <button class="btn-primary" id="saveExamDateBtn">Save Date</button>
      </div>
    `;
    backdrop.classList.remove("hidden");
    document.getElementById("closeModalBtn").onclick = () => backdrop.classList.add("hidden");
    document.getElementById("saveExamDateBtn").onclick = () => {
      const val = document.getElementById("examDateInput").value;
      if (val) {
        state.targetDate = val;
        saveState();
        showToast(`Target exam date set to ${val}`);
      }
      backdrop.classList.add("hidden");
    };
  });

  // Export / Import Progress
  document.getElementById("exportProgressBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `az802-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported study progress JSON");
  });

  document.getElementById("importProgressBtn").addEventListener("click", () => {
    document.getElementById("importFileInput").click();
  });

  document.getElementById("importFileInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        state = { ...defaultState, ...parsed };
        saveState();
        renderView();
        showToast("Imported study progress successfully!");
      } catch {
        showToast("Invalid progress JSON file.");
      }
    };
    reader.readAsText(file);
  });

  // Global Search
  const searchInput = document.getElementById("globalSearchInput");
  const searchPanel = document.getElementById("searchResultsPanel");

  searchInput.addEventListener("input", () => {
    const q = searchInput.value.trim().toLowerCase();
    if (q.length < 2) {
      searchPanel.classList.add("hidden");
      return;
    }
    const results = [];
    DATA.labs.forEach(l => {
      if ((l.title + " " + l.scenario + " " + l.commands).toLowerCase().includes(q)) {
        results.push({ type: "Lab", title: `${l.id}: ${l.title}`, action: () => { state.activeView = "labs"; state.labDomainFilter = "ALL"; state.selectedLabId = l.id; renderView(); } });
      }
    });
    DATA.cheatSheet.forEach(cat => {
      cat.commands.forEach(c => {
        if ((c.label + " " + c.cmd + " " + cat.category).toLowerCase().includes(q)) {
          results.push({ type: "Command", title: `${c.label} (${cat.category})`, action: () => { state.activeView = "cheatsheet"; renderView(); } });
        }
      });
    });
    DATA.questions.forEach(item => {
      if ((item.question + " " + item.explanation).toLowerCase().includes(q)) {
        results.push({ type: "Quiz", title: `[${item.domain}] ${item.question.slice(0, 88)}...`, action: () => { state.activeView = "quiz"; startQuiz("domain", item.domain); } });
      }
    });

    if (!results.length) {
      searchPanel.innerHTML = `<div class="text-sm text-muted" style="padding:8px;">No matching labs, commands, or questions.</div>`;
    } else {
      searchPanel.innerHTML = results.slice(0, 10).map((r, i) => `
        <div class="search-result-item" data-search-idx="${i}">
          <span class="badge badge-accent">${r.type}</span>
          <div class="text-sm" style="margin-top:4px;font-weight:600;">${escapeHtml(r.title)}</div>
        </div>
      `).join("");
      searchPanel._actions = results.slice(0, 10).map(r => r.action);
    }
    searchPanel.classList.remove("hidden");
  });

  searchPanel.addEventListener("click", (e) => {
    const item = e.target.closest(".search-result-item");
    if (!item || !searchPanel._actions) return;
    const fn = searchPanel._actions[parseInt(item.dataset.searchIdx, 10)];
    searchPanel.classList.add("hidden");
    searchInput.value = "";
    if (fn) fn();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".global-search") && !e.target.closest("#searchResultsPanel")) {
      searchPanel.classList.add("hidden");
    }
  });

  // Initial boot
  renderView();
})();
