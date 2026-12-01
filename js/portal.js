import { SUBJECTS, STUDY_MODULES } from "../data/catalog.js";

const PORTAL_STORAGE_KEY = "natasha_portal_v1";

function loadPortalPrefs() {
  try {
    const raw = localStorage.getItem(PORTAL_STORAGE_KEY);
    if (!raw) throw new Error("empty");
    const p = JSON.parse(raw);
    return {
      theme: p.theme === "dark" ? "dark" : "light",
      archivedOverrides: p.archivedOverrides || {}
    };
  } catch {
    return { theme: "light", archivedOverrides: {} };
  }
}

const prefs = loadPortalPrefs();

function savePortalPrefs() {
  try {
    localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

function readModuleStats(mod) {
  if (!mod.storageKey) return null;
  try {
    const raw = localStorage.getItem(mod.storageKey);
    if (!raw) return { solved: 0, cards: 0, mistakes: 0 };
    const data = JSON.parse(raw);
    const solved = Object.keys(data.answeredRight || {}).length;
    const cards = Object.keys(data.knownCards || data.knownOral || {}).length;
    const mistakes = Object.keys(data.mistakes || {}).length;
    return { solved, cards, mistakes };
  } catch {
    return { solved: 0, cards: 0, mistakes: 0 };
  }
}

function isModuleArchived(mod) {
  if (prefs.archivedOverrides[mod.id] !== undefined) {
    return Boolean(prefs.archivedOverrides[mod.id]);
  }
  return Boolean(mod.defaultArchived);
}

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let selectedSubject = "all";
let showArchived = true;

const mainEl = document.getElementById("portalMain");
const themeBtn = document.getElementById("themeToggleBtn");

function applyTheme() {
  document.documentElement.setAttribute("data-theme", prefs.theme);
  themeBtn.textContent = prefs.theme === "dark" ? "☀️" : "🌙";
}

themeBtn.addEventListener("click", () => {
  prefs.theme = prefs.theme === "dark" ? "light" : "dark";
  applyTheme();
  savePortalPrefs();
});

document.getElementById("portalHomeBtn").addEventListener("click", () => {
  selectedSubject = "all";
  renderPortal();
});

function renderModuleCard(mod) {
  const archived = isModuleArchived(mod);
  const stats = readModuleStats(mod);

  let progressHTML = "";
  if (stats && mod.totalQuestions > 0) {
    const pct = Math.min(100, Math.round((stats.solved / mod.totalQuestions) * 100));
    progressHTML = `
      <div class="mc-progress-box">
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:700;">
          <span>🎯 Вопросов взято: ${stats.solved} / ${mod.totalQuestions} (${pct}%)</span>
          <span>🃏 Карточек: ${stats.cards} / ${mod.totalCards}</span>
        </div>
        ${
          stats.mistakes > 0
            ? `<div style="font-size:13px;color:var(--err-text);font-weight:700;margin-top:4px;">🛠️ Есть вопросы в «Работе над ошибками»: ${stats.mistakes}</div>`
            : ""
        }
        <div class="mc-bar-track">
          <div class="mc-bar-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }

  return `
    <article class="module-card accent-${esc(mod.accent || "indigo")}">
      <div>
        <div class="mc-top">
          <span class="mc-subj">${esc(mod.emoji)} ${esc(mod.subjectName)}</span>
          <div style="display:flex;align-items:center;gap:6px;">
            ${!archived && mod.urgentBadge ? `<span class="mc-urgent">${esc(mod.urgentBadge)}</span>` : ""}
            <button class="archive-toggle-btn" data-toggle-archive="${esc(mod.id)}" type="button" title="Переместить между актуальными и архивом">
              ${archived ? "↩ В актуальные" : "✓ Сдала (в архив)"}
            </button>
          </div>
        </div>

        <div class="mc-date">📅 ${esc(mod.dateLabel)}</div>
        <h3 class="mc-title">${esc(mod.title)}</h3>
        <p class="mc-desc">${esc(mod.description)}</p>
      </div>

      <div>
        ${progressHTML}
        <div class="mc-actions" style="margin-top:${progressHTML ? "12px" : "0"};">
          ${
            mod.trainerUrl
              ? `<a class="btn btn-primary" href="${esc(mod.trainerUrl)}">🎯 Открыть тренажёр →</a>`
              : ""
          }
          ${
            mod.pdfUrl
              ? `<a class="btn btn-soft" href="${esc(mod.pdfUrl)}" target="_blank" rel="noopener">📄 Шпаргалка PDF</a>`
              : ""
          }
          ${
            !mod.trainerUrl && mod.sheetHtmlUrl
              ? `<a class="btn" href="${esc(mod.sheetHtmlUrl)}" target="_blank" rel="noopener">🌐 Читать на экране</a>`
              : ""
          }
        </div>
      </div>
    </article>
  `;
}

function renderPortal() {
  const filtered = STUDY_MODULES.filter(
    (m) => selectedSubject === "all" || m.subjectId === selectedSubject
  );

  const activeMods = filtered
    .filter((m) => !isModuleArchived(m))
    .sort((a, b) => a.sortDate.localeCompare(b.sortDate));

  const archivedMods = filtered
    .filter((m) => isModuleArchived(m))
    .sort((a, b) => b.sortDate.localeCompare(a.sortDate));

  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">Привет, Наташа! 👋 Выбирай предмет для подготовки</h1>
        <p class="hero-desc">Все интерактивные тренажёры к контрольным и шпаргалки собраны здесь в одном месте — твой прогресс на iPad сохраняется автоматически.</p>
      </div>
      <div class="hero-metrics">
        <div class="metric-pill">
          <div class="metric-val">${STUDY_MODULES.filter((m) => !isModuleArchived(m)).length}</div>
          <div class="metric-lbl">актуальные темы</div>
        </div>
        <div class="metric-pill">
          <div class="metric-val">${STUDY_MODULES.length}</div>
          <div class="metric-lbl">всего материалов</div>
        </div>
      </div>
    </section>

    <div class="portal-filters" role="tablist" aria-label="Фильтр по предметам">
      ${SUBJECTS.map((s) => {
        const cnt =
          s.id === "all"
            ? STUDY_MODULES.length
            : STUDY_MODULES.filter((m) => m.subjectId === s.id).length;
        return `
          <button class="subject-chip ${selectedSubject === s.id ? "active" : ""}" data-subj="${esc(s.id)}" type="button">
            <span>${esc(s.emoji)}</span>
            <span>${esc(s.label)} (${cnt})</span>
          </button>
        `;
      }).join("")}
    </div>

    <div class="section-heading-row">
      <h2 class="chapter-title">🔥 Актуальная подготовка к контрольным (${activeMods.length})</h2>
    </div>

    ${
      activeMods.length === 0
        ? `<div class="item-card" style="margin-bottom:24px;color:var(--text-muted);">По выбранному предмету сейчас нет активных контрольных (посмотри в архиве ниже!).</div>`
        : `<div class="modules-grid">${activeMods.map(renderModuleCard).join("")}</div>`
    }

    ${
      archivedMods.length > 0
        ? `
          <div class="section-heading-row">
            <h2 class="chapter-title">🗂️ Прошлые темы и пособия для повторения (${archivedMods.length})</h2>
            <button class="archive-toggle-btn" id="toggleShowArchivedBtn" type="button">
              ${showArchived ? "Скрыть архив" : "Показать архив"}
            </button>
          </div>
          ${
            showArchived
              ? `<div class="modules-grid">${archivedMods.map(renderModuleCard).join("")}</div>`
              : ""
          }
        `
        : ""
    }
  `;

  mainEl.querySelectorAll("[data-subj]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedSubject = btn.dataset.subj;
      renderPortal();
    });
  });

  mainEl.querySelectorAll("[data-toggle-archive]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.toggleArchive;
      const mod = STUDY_MODULES.find((m) => m.id === id);
      if (!mod) return;
      prefs.archivedOverrides[id] = !isModuleArchived(mod);
      savePortalPrefs();
      renderPortal();
    });
  });

  const showArchBtn = document.getElementById("toggleShowArchivedBtn");
  if (showArchBtn) {
    showArchBtn.addEventListener("click", () => {
      showArchived = !showArchived;
      renderPortal();
    });
  }
}

applyTheme();
renderPortal();
