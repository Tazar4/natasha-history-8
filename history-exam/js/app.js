import { VARIANTS_1_4 } from "../data/variants_1_4.js";
import { VARIANTS_5_8 } from "../data/variants_5_8.js";

const ALL_VARIANTS = [...VARIANTS_1_4, ...VARIANTS_5_8];
const ALL_TASKS = [];
for (const v of ALL_VARIANTS) {
  for (const t of v.tasks) {
    ALL_TASKS.push({
      ...t,
      variantId: v.id,
      variantNum: v.number,
      variantTitle: v.title,
      isReal: Boolean(v.isReal)
    });
  }
}
const TASK_MAP = Object.fromEntries(ALL_TASKS.map((t) => [t.id, t]));

// Build Oral Notebook Self-Check Deck from all Tasks 3, 4 (`term_fact`) and 5 (`causes3`)
const ORAL_CARDS = ALL_TASKS.filter((t) => t.type === "term_fact" || t.type === "causes3").map((t) => ({
  id: `oral_${t.id}`,
  taskId: t.id,
  variantNum: t.variantNum,
  isReal: t.isReal,
  taskNum: t.taskNum,
  type: t.type,
  prompt: t.prompt,
  term: t.term || null,
  notebookModel: t.notebookModel || null,
  notebookPoints: t.notebookPoints || null,
  memoryHook: t.memoryHook || ""
}));

const STORAGE_KEY = "natasha_history_exam8_v1";

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error("empty");
    const p = JSON.parse(raw);
    return {
      theme: p.theme === "dark" ? "dark" : "light",
      shuffleTableDates: p.shuffleTableDates !== false, // default true so she learns real dates!
      variantBest: p.variantBest || {},
      answeredRight: p.answeredRight || {},
      knownOral: p.knownOral || {},
      mistakes: p.mistakes || {}
    };
  } catch {
    return {
      theme: "light",
      shuffleTableDates: true,
      variantBest: {},
      answeredRight: {},
      knownOral: {},
      mistakes: {}
    };
  }
}

let store = loadStore();

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors
  }
  updateMistakesBadge();
}

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const PRAISE_LINES = [
  "🎯 Идеально, Наташа! На контрольной за это максимум баллов!",
  "✨ Блестяще! Все ловушки обойдены чисто!",
  "🌟 Отлично! Точно как по ключу учителя!",
  "👏 Супер! Ещё одно задание контрольной в кармане!",
  "🔥 Молодец! Такой ответ принесёт твёрдую пятёрку!"
];

function randomPraise() {
  return PRAISE_LINES[Math.floor(Math.random() * PRAISE_LINES.length)];
}

const state = {
  mode: "variants", // "variants" | "drills" | "oral" | "mistakes"
  activeSession: null,

  oralFilter: "all", // "all" | "real" | "terms" | "causes"
  oralOnlyUnlearned: false,
  oralDeck: [],
  oralIndex: 0,
  oralFlipped: false
};

const mainEl = document.getElementById("appMain");
const mistakesBadgeEl = document.getElementById("mistakesNavBadge");
const themeToggleBtn = document.getElementById("themeToggleBtn");
const settingsModal = document.getElementById("settingsModal");
const settingsModalBody = document.getElementById("settingsModalBody");

function applyTheme() {
  document.documentElement.setAttribute("data-theme", store.theme);
  themeToggleBtn.textContent = store.theme === "dark" ? "☀️" : "🌙";
}

function updateMistakesBadge() {
  const cnt = Object.keys(store.mistakes).filter((id) => TASK_MAP[id]).length;
  if (cnt > 0) {
    mistakesBadgeEl.textContent = String(cnt);
    mistakesBadgeEl.classList.remove("hidden");
  } else {
    mistakesBadgeEl.classList.add("hidden");
  }
}

function setMode(mode) {
  state.mode = mode;
  state.activeSession = null;
  document.querySelectorAll(".nav-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  if (mode === "oral") rebuildOralDeck();
  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
}

document.querySelectorAll(".nav-tab").forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

document.getElementById("brandHomeBtn").addEventListener("click", () => setMode("variants"));

themeToggleBtn.addEventListener("click", () => {
  store.theme = store.theme === "dark" ? "light" : "dark";
  applyTheme();
  saveStore();
});

document.getElementById("statsModalBtn").addEventListener("click", openSettingsModal);
document.getElementById("closeSettingsBtn").addEventListener("click", () => {
  settingsModal.classList.add("hidden");
});
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) settingsModal.classList.add("hidden");
});

function openSettingsModal() {
  const solvedTasks = Object.keys(store.answeredRight).filter((id) => TASK_MAP[id]).length;
  const oralKnown = ORAL_CARDS.filter((c) => store.knownOral[c.id]).length;
  const mistakesCnt = Object.keys(store.mistakes).filter((id) => TASK_MAP[id]).length;

  settingsModalBody.innerHTML = `
    <div class="list-stack">
      <div class="item-card">
        <div class="item-main">📊 Статистика по формату контрольной</div>
        <p class="item-hint" style="border:none;padding-top:4px;">
          • Решено заданий без ошибок: <strong>${solvedTasks} из ${ALL_TASKS.length}</strong> (в 8 вариантах)<br>
          • Выучено письменных ответов №3–5: <strong>${oralKnown} из ${ORAL_CARDS.length}</strong><br>
          • Заданий в «Работе над ошибками»: <strong>${mistakesCnt}</strong>
        </p>
      </div>
      <button class="btn btn-warn" id="resetProgressBtn" type="button">🗑️ Сбросить прогресс спецтренажёра</button>
      <div id="resetConfirmArea" class="hidden" style="text-align:center;padding-top:6px;">
        <p style="margin:0 0 10px;font-weight:700;color:var(--err-text);">Очистить результаты вариантов?</p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn" id="cancelResetBtn" type="button">Отмена</button>
          <button class="btn btn-warn" id="confirmResetBtn" type="button">Да, сбросить</button>
        </div>
      </div>
    </div>
  `;
  settingsModal.classList.remove("hidden");

  document.getElementById("resetProgressBtn").addEventListener("click", () => {
    document.getElementById("resetConfirmArea").classList.remove("hidden");
  });
  document.getElementById("cancelResetBtn").addEventListener("click", () => {
    document.getElementById("resetConfirmArea").classList.add("hidden");
  });
  document.getElementById("confirmResetBtn").addEventListener("click", () => {
    const t = store.theme;
    store = {
      theme: t,
      shuffleTableDates: true,
      variantBest: {},
      answeredRight: {},
      knownOral: {},
      mistakes: {}
    };
    saveStore();
    settingsModal.classList.add("hidden");
    render();
  });
}

function render() {
  updateMistakesBadge();
  if (state.activeSession) {
    return renderActiveSession();
  }
  if (state.mode === "variants") renderVariantsHub();
  else if (state.mode === "drills") renderDrillsHub();
  else if (state.mode === "oral") renderOralMode();
  else if (state.mode === "mistakes") renderMistakesHub();
}

// ============================================================================
// MODE 1: 8 FULL EXAM VARIANTS (2 REAL + 6 FORECAST)
// ============================================================================
function renderVariantsHub() {
  const realVars = ALL_VARIANTS.filter((v) => v.isReal);
  const forecastVars = ALL_VARIANTS.filter((v) => !v.isReal);
  const solvedTasks = Object.keys(store.answeredRight).filter((id) => TASK_MAP[id]).length;

  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">📝 Спецтренажёр под реальную контрольную!</h1>
        <p class="hero-desc">Точная копия бланка параллельного 8 класса: <strong>№1</strong> таблица 10×10, <strong>№2</strong> хронология А–Б–В, <strong>№3–4</strong> понятие + факт, <strong>№5</strong> причины.</p>
      </div>
      <div class="hero-metrics">
        <div class="metric-pill">
          <div class="metric-val">${solvedTasks} / ${ALL_TASKS.length}</div>
          <div class="metric-lbl">заданий взято</div>
        </div>
        <div class="metric-pill">
          <div class="metric-val">${ALL_VARIANTS.length}</div>
          <div class="metric-lbl">полных вариантов</div>
        </div>
      </div>
    </section>

    <div class="chapter-header">
      <span class="real-tag">⭐ ПРОРЕШАТЬ В ПЕРВУЮ ОЧЕРЕДЬ!</span>
      <h2 class="chapter-title">Реальные варианты параллельного класса (с фото)</h2>
    </div>
    <div class="topics-grid" style="margin-bottom:26px;">
      ${realVars.map((v) => renderVariantCardHTML(v)).join("")}
    </div>

    <div class="launch-grid" style="margin-bottom:26px;">
      <button class="launch-card featured" id="randomMixVariantBtn" type="button">
        <div>
          <h3 class="launch-title">🎲 Случайный сборный вариант (5 заданий)</h3>
          <p class="launch-sub">Собирает свежий билет из №1, №2, №3, №4 и №5 из разных вариантов — лучшая проверка перед уроком!</p>
        </div>
        <span style="font-weight:800;">Собрать билет →</span>
      </button>
    </div>

    <div class="chapter-header">
      <span class="chapter-pill indigo">🎯 ПРОГНОЗ НА ДРУГИЕ ВАРИАНТЫ</span>
      <h2 class="chapter-title">Ещё 6 вариантов по остальным отмеченным параграфам</h2>
    </div>
    <div class="topics-grid">
      ${forecastVars.map((v) => renderVariantCardHTML(v)).join("")}
    </div>
  `;

  mainEl.querySelectorAll("[data-start-variant]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const vid = btn.dataset.startVariant;
      const v = ALL_VARIANTS.find((x) => x.id === vid);
      if (!v) return;
      const tasks = v.tasks.map((t) => TASK_MAP[t.id]);
      launchSession({
        title: v.title,
        tasks,
        variantIdForBest: v.id
      });
    });
  });

  document.getElementById("randomMixVariantBtn").addEventListener("click", () => {
    const t1 = shuffle(ALL_TASKS.filter((t) => t.taskNum === 1))[0];
    const t2 = shuffle(ALL_TASKS.filter((t) => t.taskNum === 2))[0];
    const t34 = shuffle(ALL_TASKS.filter((t) => t.taskNum === 3 || t.taskNum === 4)).slice(0, 2);
    const t5 = shuffle(ALL_TASKS.filter((t) => t.taskNum === 5))[0];
    launchSession({
      title: "🎲 Случайный сборный вариант контрольной",
      tasks: [t1, t2, t34[0], t34[1], t5]
    });
  });
}

function renderVariantCardHTML(v) {
  const best = store.variantBest[v.id];
  const isDone = best && best.score === best.total;
  return `
    <button class="topic-card ${v.isReal ? "real-variant-card" : ""} ${isDone ? "mastered" : ""}" data-start-variant="${esc(v.id)}" type="button">
      <div>
        <div class="topic-card-top">
          ${
            v.isReal
              ? `<span class="real-tag">⭐ Реальный бланк 8Б</span>`
              : `<span class="topic-para-badge">📋 Вариант ${v.number}</span>`
          }
          <span class="topic-score-badge ${isDone ? "good" : ""}">
            ${best ? `${isDone ? "✅ " : ""}Лучший: ${best.score}/${best.total}` : "5 заданий"}
          </span>
        </div>
        <h3 class="topic-card-title">${esc(v.title)}</h3>
        <p class="topic-card-tagline">${esc(v.subtitle)}</p>
      </div>
      <div class="topic-card-meta">
        <span>№1 таблица · №2 хроно · №3–4 термины · №5 причины</span>
        <span style="color:var(--primary);font-weight:800;">Решать →</span>
      </div>
    </button>
  `;
}

// ============================================================================
// MODE 2: DRILLS BY TASK NUMBER (№1, №2, №3–4, №5)
// ============================================================================
function renderDrillsHub() {
  const t1Pool = ALL_TASKS.filter((t) => t.type === "table10");
  const t2Pool = ALL_TASKS.filter((t) => t.type === "chrono3");
  const t34Pool = ALL_TASKS.filter((t) => t.type === "term_fact");
  const t5Pool = ALL_TASKS.filter((t) => t.type === "causes3");

  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">🎯 Отработка по номерам заданий</h1>
        <p class="hero-desc">Хочешь набить руку отдельно на больших таблицах 10×10 или на понятиях с фактами? Выбирай нужный номер!</p>
      </div>
    </section>

    <div class="topics-grid">
      <button class="topic-card" id="drillT1Btn" type="button">
        <div>
          <span class="chapter-pill rose">📊 Задание №1 (${t1Pool.length} шт.)</span>
          <h3 class="topic-card-title" style="margin-top:8px;">Большие таблицы соответствия 10×10 (Дата ↔ Событие)</h3>
          <p class="topic-card-tagline">Все 80 пар дат и событий с автопереходом по буквам А–М и разбором ловушек (1789 vs 14 июля 1789, опечатка с Канси и др.).</p>
        </div>
        <div class="topic-card-meta">
          <span>Начни с реальных таблиц Варианта 1 и 2</span>
          <span style="color:var(--primary);font-weight:800;">Тренировать №1 →</span>
        </div>
      </button>

      <button class="topic-card" id="drillT2Btn" type="button">
        <div>
          <span class="chapter-pill indigo">⏳ Задание №2 (${t2Pool.length} шт.)</span>
          <h3 class="topic-card-title" style="margin-top:8px;">Хронологическая последовательность (А, Б, В)</h3>
          <p class="topic-card-tagline">Быстрые цепочки из 3 событий: расставь от самого раннего к самому позднему и проверь годы.</p>
        </div>
        <div class="topic-card-meta">
          <span>${t2Pool.length} цепочек подряд</span>
          <span style="color:var(--primary);font-weight:800;">Тренировать №2 →</span>
        </div>
      </button>

      <button class="topic-card" id="drillT34Btn" type="button">
        <div>
          <span class="chapter-pill emerald">📖 Задания №3 и №4 (${t34Pool.length} шт.)</span>
          <h3 class="topic-card-title" style="margin-top:8px;">Смысл понятия + Исторический факт / Доказательство</h3>
          <p class="topic-card-tagline">Двухшаговый конструктор: выбери точное определение И конкретный исторический факт, который засчитает учитель + готовая запись в тетрадь!</p>
        </div>
        <div class="topic-card-meta">
          <span>Просвещение, блокада, коалиция, пром. переворот и др.</span>
          <span style="color:var(--primary);font-weight:800;">Тренировать №3–4 →</span>
        </div>
      </button>

      <button class="topic-card" id="drillT5Btn" type="button">
        <div>
          <span class="chapter-pill amber" style="background:var(--hook-bg);color:var(--hook-text);">💡 Задание №5 (${t5Pool.length} шт.)</span>
          <h3 class="topic-card-title" style="margin-top:8px;">Объясни причины: «Почему произошло событие?»</h3>
          <p class="topic-card-tagline">Найди 3 настоящие исторические причины из 6 вариантов и запомни 3 коротких пункта для записи ручкой на контрольной.</p>
        </div>
        <div class="topic-card-meta">
          <span>Англия, закрытие Китая, Франция, США, Наполеон, Турция</span>
          <span style="color:var(--primary);font-weight:800;">Тренировать №5 →</span>
        </div>
      </button>
    </div>
  `;

  // Put Real Variants 1 & 2 first in drills so Natasha always sees the parallel class items first!
  const realFirstSort = (arr) => [
    ...arr.filter((x) => x.isReal),
    ...shuffle(arr.filter((x) => !x.isReal))
  ];

  document.getElementById("drillT1Btn").addEventListener("click", () => {
    launchSession({ title: "📊 Тренировка Задания №1 (Таблицы 10×10)", tasks: realFirstSort(t1Pool) });
  });
  document.getElementById("drillT2Btn").addEventListener("click", () => {
    launchSession({ title: "⏳ Тренировка Задания №2 (Хронология А–Б–В)", tasks: realFirstSort(t2Pool) });
  });
  document.getElementById("drillT34Btn").addEventListener("click", () => {
    launchSession({ title: "📖 Тренировка Заданий №3–4 (Понятие + Факт)", tasks: realFirstSort(t34Pool) });
  });
  document.getElementById("drillT5Btn").addEventListener("click", () => {
    launchSession({ title: "💡 Тренировка Задания №5 (Причины событий)", tasks: realFirstSort(t5Pool) });
  });
}

// ============================================================================
// MODE 3: ORAL / NOTEBOOK SELF-CHECK CARDS FOR WRITTEN TASKS №3, №4, №5
// ============================================================================
function rebuildOralDeck() {
  state.oralDeck = ORAL_CARDS.filter((c) => {
    if (state.oralFilter === "real" && !c.isReal) return false;
    if (state.oralFilter === "terms" && c.type !== "term_fact") return false;
    if (state.oralFilter === "causes" && c.type !== "causes3") return false;
    if (state.oralOnlyUnlearned && store.knownOral[c.id]) return false;
    return true;
  });
  state.oralIndex = 0;
  state.oralFlipped = false;
}

function renderOralMode() {
  const deck = state.oralDeck;
  const card = deck[state.oralIndex] || null;

  let cardHTML = "";
  if (!card) {
    cardHTML = `
      <div class="result-card">
        <div style="font-size:48px;">🎉</div>
        <h2 style="margin:8px 0;">Все письменные формулировки в этой выборке выучены!</h2>
        <p class="hero-desc" style="margin-bottom:18px;">Можешь показать выученные карточки заново или пройти полный вариант.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button class="btn" id="showAllOralBtn" type="button">Показать все</button>
          <button class="btn btn-primary" id="oralGoVarsBtn" type="button">📝 К вариантам</button>
        </div>
      </div>
    `;
  } else {
    const isKnown = Boolean(store.knownOral[card.id]);
    let answerBodyHTML = "";
    if (card.type === "term_fact" && card.notebookModel) {
      answerBodyHTML = `
        <div class="notebook-box" style="text-align:left;width:100%;margin-top:18px;">
          <div class="notebook-title">✍️ Как коротко записать в тетрадь на 5 баллов:</div>
          <p class="notebook-line">${esc(card.notebookModel.defLine)}</p>
          <p class="notebook-line">${esc(card.notebookModel.factLine)}</p>
        </div>
      `;
    } else if (card.type === "causes3" && card.notebookPoints) {
      answerBodyHTML = `
        <div class="notebook-box" style="text-align:left;width:100%;margin-top:18px;">
          <div class="notebook-title">✍️ 3 чётких пункта для записи в тетрадь:</div>
          ${card.notebookPoints.map((pt) => `<p class="notebook-line">${esc(pt)}</p>`).join("")}
        </div>
      `;
    }

    cardHTML = `
      <div class="flashcard-stage">
        <div class="flashcard-counter">
          Вопрос ${state.oralIndex + 1} из ${deck.length}
          ${isKnown ? " · ✅ Запомнила" : ""}
        </div>

        <div class="flashcard-box ${state.oralFlipped ? "flipped" : ""}" id="oralCardBox" role="button" tabindex="0">
          <div class="fc-top-meta">
            <span>${card.isReal ? "⭐ Реальный бланк 8Б" : `Вариант ${card.variantNum}`} · Задание №${card.taskNum}</span>
            <span>${state.oralFlipped ? "Эталон для тетради" : "Проговори ответ про себя"}</span>
          </div>

          <div class="fc-front-label" style="font-size:21px;margin-bottom:8px;">${esc(card.prompt)}</div>

          ${
            !state.oralFlipped
              ? `<div class="fc-tap-hint">👆 Сначала проговори ответ устно (смысл + факт / 3 причины), затем нажми, чтобы сверить с образцом!</div>`
              : `
                ${answerBodyHTML}
                ${card.memoryHook ? `<div class="fc-back-simple" style="width:100%;text-align:left;">🧠 <strong>Запоминалка:</strong> ${esc(card.memoryHook)}</div>` : ""}
              `
          }
        </div>

        <div class="fc-actions">
          <button class="btn btn-warn" id="oralRepeatBtn" type="button">🔄 Повторить ещё</button>
          <button class="btn btn-ok" id="oralKnowBtn" type="button">✅ Назвала верно!</button>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:12px;">
          <button class="btn" id="oralPrevBtn" type="button" ${state.oralIndex === 0 ? "disabled" : ""}>← Назад</button>
          <button class="btn" id="oralNextBtn" type="button" ${state.oralIndex >= deck.length - 1 ? "disabled" : ""}>Вперёд →</button>
        </div>
      </div>
    `;
  }

  mainEl.innerHTML = `
    <div class="controls-panel">
      <div class="pill-group">
        <button class="filter-pill ${state.oralFilter === "all" ? "active" : ""}" data-ofilt="all" type="button">Все (${ORAL_CARDS.length})</button>
        <button class="filter-pill ${state.oralFilter === "real" ? "active" : ""}" data-ofilt="real" type="button">⭐ С фото 8Б (6)</button>
        <button class="filter-pill ${state.oralFilter === "terms" ? "active" : ""}" data-ofilt="terms" type="button">📖 №3–4 Понятия</button>
        <button class="filter-pill ${state.oralFilter === "causes" ? "active" : ""}" data-ofilt="causes" type="button">💡 №5 Почему?</button>
      </div>
      <div class="pill-group">
        <button class="filter-pill ${state.oralOnlyUnlearned ? "active" : ""}" id="toggleOralUnlearned" type="button">🎯 Только невыученные</button>
      </div>
    </div>

    ${cardHTML}
  `;

  mainEl.querySelectorAll("[data-ofilt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.oralFilter = btn.dataset.ofilt;
      rebuildOralDeck();
      render();
    });
  });

  document.getElementById("toggleOralUnlearned").addEventListener("click", () => {
    state.oralOnlyUnlearned = !state.oralOnlyUnlearned;
    rebuildOralDeck();
    render();
  });

  const showAllBtn = document.getElementById("showAllOralBtn");
  if (showAllBtn) {
    showAllBtn.addEventListener("click", () => {
      state.oralOnlyUnlearned = false;
      rebuildOralDeck();
      render();
    });
  }
  const goVarsBtn = document.getElementById("oralGoVarsBtn");
  if (goVarsBtn) goVarsBtn.addEventListener("click", () => setMode("variants"));

  if (card) {
    document.getElementById("oralCardBox").addEventListener("click", () => {
      state.oralFlipped = !state.oralFlipped;
      render();
    });
    document.getElementById("oralKnowBtn").addEventListener("click", () => {
      store.knownOral[card.id] = true;
      saveStore();
      advanceOral();
    });
    document.getElementById("oralRepeatBtn").addEventListener("click", () => {
      delete store.knownOral[card.id];
      saveStore();
      advanceOral();
    });
    document.getElementById("oralPrevBtn").addEventListener("click", () => {
      if (state.oralIndex > 0) {
        state.oralIndex -= 1;
        state.oralFlipped = false;
        render();
      }
    });
    document.getElementById("oralNextBtn").addEventListener("click", () => {
      if (state.oralIndex < deck.length - 1) {
        state.oralIndex += 1;
        state.oralFlipped = false;
        render();
      }
    });
  }
}

function advanceOral() {
  if (state.oralOnlyUnlearned) {
    const prev = state.oralIndex;
    rebuildOralDeck();
    if (state.oralDeck.length > 0) state.oralIndex = Math.min(prev, state.oralDeck.length - 1);
  } else if (state.oralIndex < state.oralDeck.length - 1) {
    state.oralIndex += 1;
  } else {
    state.oralIndex = 0;
  }
  state.oralFlipped = false;
  render();
}

// ============================================================================
// SESSION RUNNER FOR ALL 4 EXAM TASK TYPES (table10, chrono3, term_fact, causes3)
// ============================================================================
function prepareTaskRuntime(task) {
  if (task.type === "table10") {
    const baseDates = task.dates.map((label, origIdx) => ({ origIdx, label }));
    const displayDates = store.shuffleTableDates ? shuffle(baseDates) : baseDates;
    return {
      displayDates, // length 10: { origIdx, label }
      activeEventIdx: 0, // 0..9
      picks: {} // eventIdx (0..9) -> displayIdx (0..9)
    };
  }
  if (task.type === "chrono3") {
    return {
      pickedLetters: [] // e.g. ["А", "В", "Б"]
    };
  }
  if (task.type === "term_fact") {
    const defs = shuffle(
      task.defOptions.map((text, idx) => ({ text, isCorrect: idx === task.correctDefIndex }))
    );
    const facts = shuffle(
      task.factOptions.map((text, idx) => ({ text, isCorrect: idx === task.correctFactIndex }))
    );
    return {
      defs,
      facts,
      pickedDefIdx: null,
      pickedFactIdx: null
    };
  }
  if (task.type === "causes3") {
    return {
      shuffledOpts: shuffle(task.options.map((o) => ({ ...o }))),
      pickedSet: [] // indices into shuffledOpts (up to 3)
    };
  }
  return {};
}

function launchSession({ title, tasks, variantIdForBest = null }) {
  if (!tasks || tasks.length === 0) return;
  state.activeSession = {
    title,
    tasks,
    variantIdForBest,
    index: 0,
    score: 0,
    wrongIds: [],
    finished: false,
    answered: false,
    isCurrentCorrect: false,
    detailScoreNote: "",
    mistakeGraduatedMsg: "",
    runtime: prepareTaskRuntime(tasks[0])
  };
  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
}

function recordTaskResult(task, isCorrect, detailNote = "") {
  const s = state.activeSession;
  s.answered = true;
  s.isCurrentCorrect = isCorrect;
  s.detailScoreNote = detailNote;
  s.mistakeGraduatedMsg = "";

  if (isCorrect) {
    s.score += 1;
    store.answeredRight[task.id] = true;
    if (store.mistakes[task.id]) {
      store.mistakes[task.id].streak = (store.mistakes[task.id].streak || 0) + 1;
      if (store.mistakes[task.id].streak >= 2) {
        delete store.mistakes[task.id];
        s.mistakeGraduatedMsg = "🏅 Отлично! Ты решила это задание без единой помарки 2 раза подряд — ошибка закрыта!";
      } else {
        s.mistakeGraduatedMsg = "👍 1 из 2! Ещё одно чистое решение в следующий раз, и задание уйдёт из ошибок.";
      }
    }
  } else {
    s.wrongIds.push(task.id);
    const prev = store.mistakes[task.id];
    store.mistakes[task.id] = {
      streak: 0,
      wrongCount: (prev?.wrongCount || 0) + 1,
      lastWrongAt: Date.now()
    };
  }

  saveStore();
  render();

  requestAnimationFrame(() => {
    const exp = document.getElementById("explanationBox");
    if (exp) exp.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function renderActiveSession() {
  const s = state.activeSession;
  if (s.finished) return renderSessionFinished(s);

  const task = s.tasks[s.index];
  const rt = s.runtime;
  const pct = Math.round(((s.index + (s.answered ? 1 : 0)) / s.tasks.length) * 100);

  let bodyHTML = "";
  let notebookHTML = "";

  // ---------------- TASK 1: TABLE 10x10 ----------------
  if (task.type === "table10") {
    const dispToEv = {};
    Object.entries(rt.picks).forEach(([evIdx, dIdx]) => {
      dispToEv[dIdx] = Number(evIdx);
    });
    const filledCount = Object.keys(rt.picks).length;

    bodyHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:-6px 0 12px;">
        <span class="helper-note" style="margin:0;">👆 Выбрана строка слева — просто нажимай подходящую дату справа (переход к следующей букве автоматический!).</span>
        ${
          !s.answered
            ? `<button class="archive-toggle-btn" id="toggleShuffleDatesBtn" type="button">
                ${store.shuffleTableDates ? "🔀 Даты перемешаны (честная проверка)" : "📄 Даты в порядке бланка"}
              </button>`
            : ""
        }
      </div>

      <!-- Exam Blank Strip А..М -->
      <div class="answer-strip">
        ${task.events
          .map((ev, evIdx) => {
            const dIdx = rt.picks[evIdx];
            const hasVal = dIdx !== undefined;
            let cls = "";
            if (s.answered) {
              const isRowOk = hasVal && rt.displayDates[dIdx].origIdx === ev.correctDateIndex;
              cls = isRowOk ? "correct" : "wrong";
            } else if (rt.activeEventIdx === evIdx) {
              cls = "active";
            } else if (hasVal) {
              cls = "filled";
            }
            return `
              <button class="strip-cell ${cls}" data-select-ev="${evIdx}" type="button" ${s.answered ? "disabled" : ""}>
                <span class="strip-letter">${esc(ev.letter)}</span>
                <span class="strip-val">${hasVal ? dIdx + 1 : "—"}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      <div class="t10-grid">
        <div class="t10-col">
          ${task.events
            .map((ev, evIdx) => {
              const dIdx = rt.picks[evIdx];
              const hasVal = dIdx !== undefined;
              let cls = "";
              let rightBadge = "";
              if (s.answered) {
                const isRowOk = hasVal && rt.displayDates[dIdx].origIdx === ev.correctDateIndex;
                cls = isRowOk ? "correct" : "wrong";
                const trueDateStr = task.dates[ev.correctDateIndex];
                if (isRowOk) {
                  rightBadge = `<span class="t10-picked-pill">✅ ${esc(trueDateStr)}</span>`;
                } else {
                  const chosenStr = hasVal ? rt.displayDates[dIdx].label : "нет";
                  rightBadge = `<span class="t10-picked-pill" style="background:var(--err-bg);color:var(--err-text);">❌ ${esc(chosenStr)} → ✅ ${esc(trueDateStr)}</span>`;
                }
              } else {
                if (rt.activeEventIdx === evIdx) cls = "active";
                if (hasVal) {
                  rightBadge = `<span class="t10-picked-pill">№${dIdx + 1} · ${esc(rt.displayDates[dIdx].label)}</span>`;
                }
              }
              return `
                <button class="t10-event-btn ${cls}" data-select-ev="${evIdx}" type="button" ${s.answered ? "disabled" : ""}>
                  <span class="t10-event-left">
                    <span class="t10-letter">${esc(ev.letter)}</span>
                    <span>${esc(ev.text)}</span>
                  </span>
                  ${rightBadge}
                </button>
              `;
            })
            .join("")}
        </div>

        <div class="t10-col">
          ${rt.displayDates
            .map((dObj, dIdx) => {
              const ownerEvIdx = dispToEv[dIdx];
              const isUsed = ownerEvIdx !== undefined;
              const ownerLetter = isUsed ? task.events[ownerEvIdx].letter : null;
              return `
                <button class="t10-date-btn ${isUsed ? "used" : ""}" data-pick-date="${dIdx}" type="button" ${s.answered ? "disabled" : ""}>
                  <span><strong>${dIdx + 1}.</strong> ${esc(dObj.label)}</span>
                  ${ownerLetter ? `<span class="t10-picked-pill">${esc(ownerLetter)}</span>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>
      </div>

      ${
        !s.answered
          ? `
            <div class="submit-bar">
              <button class="btn" id="clearT10Btn" type="button" ${filledCount === 0 ? "disabled" : ""}>Очистить</button>
              <button class="btn btn-primary" id="submitT10Btn" type="button" ${filledCount < 10 ? "disabled" : ""}>
                Проверить таблицу (${filledCount}/10) ✓
              </button>
            </div>
          `
          : ""
      }
    `;
  }

  // ---------------- TASK 2: CHRONOLOGY А-Б-В ----------------
  else if (task.type === "chrono3") {
    bodyHTML = `
      <p class="helper-note">👆 Нажимай на события А, Б, В от самого раннего к самому позднему. Твой ответ: <strong>${
        rt.pickedLetters.length ? rt.pickedLetters.join(" → ") : "пока пусто"
      }</strong></p>
      <div class="options-list">
        ${task.items
          .map((item) => {
            const pos = rt.pickedLetters.indexOf(item.letter);
            const isPicked = pos !== -1;
            let cls = isPicked ? "picked" : "";
            if (s.answered) {
              const expectedPos = task.correctOrder.indexOf(item.letter);
              cls = pos === expectedPos ? "correct" : "wrong";
            }
            return `
              <button class="timeline-btn option-btn ${cls}" data-pick-chrono="${esc(item.letter)}" type="button" ${s.answered ? "disabled" : ""}>
                <span class="tl-step">${isPicked ? pos + 1 : item.letter}</span>
                <span>
                  <strong>${esc(item.letter)})</strong> ${esc(item.text)}
                  ${s.answered ? `<strong style="display:block;font-size:14px;margin-top:3px;">📅 ${esc(item.year)}</strong>` : ""}
                </span>
              </button>
            `;
          })
          .join("")}
      </div>
      ${
        !s.answered
          ? `
            <div class="submit-bar">
              <button class="btn" id="clearChronoBtn" type="button" ${rt.pickedLetters.length === 0 ? "disabled" : ""}>Сбросить</button>
              <button class="btn btn-primary" id="submitChronoBtn" type="button" ${rt.pickedLetters.length < 3 ? "disabled" : ""}>
                Проверить порядок ✓
              </button>
            </div>
          `
          : ""
      }
    `;

    if (s.answered) {
      const orderedDetails = task.correctOrder
        .map((letCode) => {
          const it = task.items.find((x) => x.letter === letCode);
          return `${letCode} (${it.year})`;
        })
        .join("  →  ");
      notebookHTML = `<div class="exp-correct-solution">✅ <strong>Правильная последовательность букв:</strong> <code>${esc(
        task.correctOrder.join(" — ")
      )}</code> &nbsp;(${esc(orderedDetails)})</div>`;
    }
  }

  // ---------------- TASKS 3 & 4: TERM + HISTORICAL FACT ----------------
  else if (task.type === "term_fact") {
    const canSubmit = rt.pickedDefIdx !== null && rt.pickedFactIdx !== null;
    bodyHTML = `
      <div class="step-section">
        <h3 class="step-heading">Шаг 1 из 2. Объясни смысл понятия «${esc(task.term)}»:</h3>
        ${rt.defs
          .map((d, idx) => {
            let cls = rt.pickedDefIdx === idx ? "selected" : "";
            if (s.answered) {
              if (d.isCorrect) cls = "correct";
              else if (rt.pickedDefIdx === idx) cls = "wrong";
            }
            return `
              <button class="choice-card ${cls}" data-pick-def="${idx}" type="button" ${s.answered ? "disabled" : ""}>
                <span class="check-circle">${rt.pickedDefIdx === idx ? "✓" : ""}</span>
                <span>${esc(d.text)}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      <div class="step-section">
        <h3 class="step-heading">Шаг 2 из 2. ${esc(task.factPrompt || "Приведи конкретный исторический факт / доказательство:")}</h3>
        ${rt.facts
          .map((f, idx) => {
            let cls = rt.pickedFactIdx === idx ? "selected" : "";
            if (s.answered) {
              if (f.isCorrect) cls = "correct";
              else if (rt.pickedFactIdx === idx) cls = "wrong";
            }
            return `
              <button class="choice-card ${cls}" data-pick-fact="${idx}" type="button" ${s.answered ? "disabled" : ""}>
                <span class="check-circle">${rt.pickedFactIdx === idx ? "✓" : ""}</span>
                <span>${esc(f.text)}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      ${
        !s.answered
          ? `
            <div class="submit-bar">
              <button class="btn btn-primary" id="submitTermFactBtn" type="button" ${!canSubmit ? "disabled" : ""}>
                Проверить обе части ответа ✓
              </button>
            </div>
          `
          : ""
      }
    `;

    if (s.answered && task.notebookModel) {
      notebookHTML = `
        <div class="notebook-box">
          <div class="notebook-title">✍️ Готовая короткая запись в тетрадь (на максимум баллов):</div>
          <p class="notebook-line">${esc(task.notebookModel.defLine)}</p>
          <p class="notebook-line">${esc(task.notebookModel.factLine)}</p>
        </div>
      `;
    }
  }

  // ---------------- TASK 5: PICK 3 CAUSES OUT OF 6 ----------------
  else if (task.type === "causes3") {
    const pickedCount = rt.pickedSet.length;
    bodyHTML = `
      <p class="helper-note">👆 Отметь ровно <strong>3 верные исторические причины</strong> из 6 карточек (выбрано: <strong>${pickedCount} из 3</strong>).</p>
      <div>
        ${rt.shuffledOpts
          .map((opt, idx) => {
            const isSelected = rt.pickedSet.includes(idx);
            let cls = isSelected ? "selected" : "";
            if (s.answered) {
              if (opt.isCorrect) cls = "correct";
              else if (isSelected) cls = "wrong";
            }
            return `
              <button class="choice-card ${cls}" data-pick-cause="${idx}" type="button" ${s.answered ? "disabled" : ""}>
                <span class="check-circle">${isSelected ? "✓" : ""}</span>
                <span>${esc(opt.text)}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      ${
        !s.answered
          ? `
            <div class="submit-bar">
              <button class="btn" id="clearCausesBtn" type="button" ${pickedCount === 0 ? "disabled" : ""}>Сбросить</button>
              <button class="btn btn-primary" id="submitCausesBtn" type="button" ${pickedCount !== 3 ? "disabled" : ""}>
                Проверить 3 причины ✓
              </button>
            </div>
          `
          : ""
      }
    `;

    if (s.answered && task.notebookPoints) {
      notebookHTML = `
        <div class="notebook-box">
          <div class="notebook-title">✍️ Как коротко записать в тетрадь по пунктам:</div>
          ${task.notebookPoints.map((pt) => `<p class="notebook-line">${esc(pt)}</p>`).join("")}
        </div>
      `;
    }
  }

  const isLast = s.index >= s.tasks.length - 1;
  const explanationHTML = s.answered
    ? `
      <div class="explanation-box ${s.isCurrentCorrect ? "is-correct" : "is-wrong"}" id="explanationBox">
        <h3 class="exp-status ${s.isCurrentCorrect ? "ok" : "err"}">
          ${s.isCurrentCorrect ? esc(s.praiseText || randomPraise()) : "💡 Есть неточность! Давай разберём внимательно:"}
          ${s.detailScoreNote ? `<span style="font-size:15px;margin-left:8px;">(${esc(s.detailScoreNote)})</span>` : ""}
        </h3>
        ${notebookHTML}
        <p class="exp-text">${esc(task.explanation)}</p>
        ${task.memoryHook ? `<div class="exp-hook">🧠 <strong>Запоминалка:</strong> ${esc(task.memoryHook)}</div>` : ""}
        ${
          s.mistakeGraduatedMsg
            ? `<p style="font-size:15px;font-weight:700;color:var(--ok-text);margin:0 0 12px;">${esc(s.mistakeGraduatedMsg)}</p>`
            : ""
        }
        <button class="btn btn-primary next-q-btn" id="nextTaskBtn" type="button">
          ${isLast ? "Посмотреть итоги варианта 🏆" : "Понятно, к следующему заданию →"}
        </button>
      </div>
    `
    : "";

  mainEl.innerHTML = `
    <div class="quiz-container" style="max-width:960px;">
      <div class="quiz-topbar">
        <div>
          <strong style="font-size:16px;">${esc(s.title)}</strong>
          <div style="font-size:13.5px;color:var(--text-soft);">
            Задание ${s.index + 1} из ${s.tasks.length} · Зачтено без ошибок: ${s.score}
          </div>
        </div>
        <button class="btn" id="quitSessionBtn" type="button" style="min-height:42px;padding:7px 14px;font-size:14.5px;">
          ✕ Выйти
        </button>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>

      <div class="question-card">
        <div class="q-badges">
          <span class="q-badge">${task.isReal ? "⭐ Реальный бланк 8Б" : `Вариант ${task.variantNum}`}</span>
          <span class="q-badge">Задание №${task.taskNum}</span>
        </div>

        <h2 class="q-prompt">${esc(task.prompt)}</h2>

        ${bodyHTML}
        ${explanationHTML}
      </div>
    </div>
  `;

  document.getElementById("quitSessionBtn").addEventListener("click", () => {
    state.activeSession = null;
    render();
  });

  if (!s.answered) {
    // Bind interactive handlers
    if (task.type === "table10") {
      const toggleShuffleBtn = document.getElementById("toggleShuffleDatesBtn");
      if (toggleShuffleBtn) {
        toggleShuffleBtn.addEventListener("click", () => {
          store.shuffleTableDates = !store.shuffleTableDates;
          saveStore();
          s.runtime = prepareTaskRuntime(task);
          render();
        });
      }

      mainEl.querySelectorAll("[data-select-ev]").forEach((btn) => {
        btn.addEventListener("click", () => {
          rt.activeEventIdx = Number(btn.dataset.selectEv);
          render();
        });
      });

      mainEl.querySelectorAll("[data-pick-date]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const dIdx = Number(btn.dataset.pickDate);
          // Remove dIdx if previously assigned to another letter
          Object.entries(rt.picks).forEach(([evI, assignedD]) => {
            if (assignedD === dIdx) delete rt.picks[evI];
          });
          rt.picks[rt.activeEventIdx] = dIdx;

          // Auto-advance to the next unfilled letter!
          for (let step = 1; step <= 10; step++) {
            const candidate = (rt.activeEventIdx + step) % 10;
            if (rt.picks[candidate] === undefined) {
              rt.activeEventIdx = candidate;
              break;
            }
          }
          render();
        });
      });

      const clearBtn = document.getElementById("clearT10Btn");
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          rt.picks = {};
          rt.activeEventIdx = 0;
          render();
        });
      }

      const subBtn = document.getElementById("submitT10Btn");
      if (subBtn) {
        subBtn.addEventListener("click", () => {
          let hits = 0;
          task.events.forEach((ev, evIdx) => {
            const dIdx = rt.picks[evIdx];
            if (dIdx !== undefined && rt.displayDates[dIdx].origIdx === ev.correctDateIndex) {
              hits += 1;
            }
          });
          s.praiseText = randomPraise();
          recordTaskResult(task, hits === 10, `Совпало ${hits} из 10 дат`);
        });
      }
    } else if (task.type === "chrono3") {
      mainEl.querySelectorAll("[data-pick-chrono]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const letCode = btn.dataset.pickChrono;
          const pos = rt.pickedLetters.indexOf(letCode);
          if (pos !== -1) rt.pickedLetters.splice(pos, 1);
          else rt.pickedLetters.push(letCode);
          render();
        });
      });

      const clearC = document.getElementById("clearChronoBtn");
      if (clearC) {
        clearC.addEventListener("click", () => {
          rt.pickedLetters = [];
          render();
        });
      }

      const subC = document.getElementById("submitChronoBtn");
      if (subC) {
        subC.addEventListener("click", () => {
          const ok = rt.pickedLetters.join(",") === task.correctOrder.join(",");
          s.praiseText = randomPraise();
          recordTaskResult(task, ok);
        });
      }
    } else if (task.type === "term_fact") {
      mainEl.querySelectorAll("[data-pick-def]").forEach((btn) => {
        btn.addEventListener("click", () => {
          rt.pickedDefIdx = Number(btn.dataset.pickDef);
          render();
        });
      });
      mainEl.querySelectorAll("[data-pick-fact]").forEach((btn) => {
        btn.addEventListener("click", () => {
          rt.pickedFactIdx = Number(btn.dataset.pickFact);
          render();
        });
      });
      const subTF = document.getElementById("submitTermFactBtn");
      if (subTF) {
        subTF.addEventListener("click", () => {
          const defOk = Boolean(rt.defs[rt.pickedDefIdx]?.isCorrect);
          const factOk = Boolean(rt.facts[rt.pickedFactIdx]?.isCorrect);
          s.praiseText = randomPraise();
          const note =
            defOk && factOk
              ? "Обе части верны (2/2)"
              : defOk
              ? "Определение верно, но факт нужно поправить"
              : factOk
              ? "Факт верный, но определение неточное"
              : "Обе части нужно повторить";
          recordTaskResult(task, defOk && factOk, note);
        });
      }
    } else if (task.type === "causes3") {
      mainEl.querySelectorAll("[data-pick-cause]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.pickCause);
          const pos = rt.pickedSet.indexOf(idx);
          if (pos !== -1) {
            rt.pickedSet.splice(pos, 1);
            render();
          } else if (rt.pickedSet.length < 3) {
            rt.pickedSet.push(idx);
            render();
          }
        });
      });
      const clearCs = document.getElementById("clearCausesBtn");
      if (clearCs) {
        clearCs.addEventListener("click", () => {
          rt.pickedSet = [];
          render();
        });
      }
      const subCs = document.getElementById("submitCausesBtn");
      if (subCs) {
        subCs.addEventListener("click", () => {
          const rightPicked = rt.pickedSet.filter((i) => rt.shuffledOpts[i]?.isCorrect).length;
          s.praiseText = randomPraise();
          recordTaskResult(task, rightPicked === 3, `Найдено ${rightPicked} из 3 верных причин`);
        });
      }
    }
  } else {
    document.getElementById("nextTaskBtn").addEventListener("click", () => {
      if (s.index < s.tasks.length - 1) {
        s.index += 1;
        s.answered = false;
        s.isCurrentCorrect = false;
        s.detailScoreNote = "";
        s.mistakeGraduatedMsg = "";
        s.runtime = prepareTaskRuntime(s.tasks[s.index]);
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
      } else {
        s.finished = true;
        if (s.variantIdForBest) {
          const prev = store.variantBest[s.variantIdForBest];
          if (!prev || s.score > prev.score) {
            store.variantBest[s.variantIdForBest] = { score: s.score, total: s.tasks.length };
            saveStore();
          }
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
      }
    });
  }
}

function renderSessionFinished(s) {
  const pct = Math.round((s.score / s.tasks.length) * 100);
  const emoji = pct === 100 ? "🏆" : pct >= 80 ? "🌟" : "💪";
  const verdict =
    pct === 100
      ? "Чистая пятёрка! Все задания решены без единой помарки!"
      : "Отличная тренировка! Задания, где были неточности, добавлены в «Ошибки» — давай сразу прорешаем их повторно.";

  mainEl.innerHTML = `
    <div class="result-card">
      <div style="font-size:54px;">${emoji}</div>
      <div style="font-size:15px;font-weight:700;color:var(--text-soft);margin-top:6px;">${esc(s.title)}</div>
      <div class="result-score">${s.score} из ${s.tasks.length} (${pct}%)</div>
      <p class="hero-desc" style="margin:10px auto 22px;max-width:480px;">${esc(verdict)}</p>

      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
        ${
          s.wrongIds.length > 0
            ? `<button class="btn btn-primary" id="retryWrongSessionBtn" type="button">🛠️ Прорешать ошибки этого варианта (${s.wrongIds.length})</button>`
            : ""
        }
        <button class="btn btn-soft" id="restartSessionBtn" type="button">🔄 Пройти заново</button>
        <button class="btn" id="backVariantsBtn" type="button">← К вариантам</button>
      </div>
    </div>
  `;

  const retryBtn = document.getElementById("retryWrongSessionBtn");
  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      const wTasks = s.wrongIds.map((id) => TASK_MAP[id]).filter(Boolean);
      launchSession({ title: "🛠️ Отработка ошибок", tasks: wTasks });
    });
  }

  document.getElementById("restartSessionBtn").addEventListener("click", () => {
    launchSession({ title: s.title, tasks: s.tasks, variantIdForBest: s.variantIdForBest });
  });

  document.getElementById("backVariantsBtn").addEventListener("click", () => {
    state.activeSession = null;
    render();
  });
}

// ============================================================================
// MODE 4: MISTAKES
// ============================================================================
function renderMistakesHub() {
  const entries = Object.entries(store.mistakes)
    .filter(([id]) => TASK_MAP[id])
    .sort((a, b) => (b[1].lastWrongAt || 0) - (a[1].lastWrongAt || 0));

  if (entries.length === 0) {
    mainEl.innerHTML = `
      <div class="result-card">
        <div style="font-size:54px;">🏆</div>
        <h2 style="margin:8px 0;">Список ошибок пуст!</h2>
        <p class="hero-desc" style="margin-bottom:20px;">Ни одного незакрытого задания! Попробуй прорешать реальные Варианты 1 и 2 или случайный сборный билет.</p>
        <button class="btn btn-primary" id="mistakesGoVarsBtn" type="button">📝 Выбрать вариант</button>
      </div>
    `;
    document.getElementById("mistakesGoVarsBtn").addEventListener("click", () => setMode("variants"));
    return;
  }

  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">🛠️ Работа над ошибками (${entries.length})</h1>
        <p class="hero-desc">Чтобы задание исчезло из списка, реши его чисто без единой ошибки <strong>2 раза подряд</strong>!</p>
      </div>
      <button class="btn btn-primary" id="startMistakesSessionBtn" type="button">
        🚀 Отработать ошибки (${entries.length})
      </button>
    </section>

    <div class="list-stack">
      ${entries
        .map(([tid, meta]) => {
          const t = TASK_MAP[tid];
          return `
            <div class="item-card">
              <div class="date-row">
                <span class="official-tag">${t.isReal ? "⭐ Реальный бланк 8Б" : `Вариант ${t.variantNum}`} · Задание №${t.taskNum}</span>
                <span class="extra-tag">Закрепление: ${meta.streak || 0} / 2</span>
              </div>
              <p class="item-main" style="margin-bottom:0;">${esc(t.prompt)}</p>
            </div>
          `;
        })
        .join("")}
    </div>
  `;

  document.getElementById("startMistakesSessionBtn").addEventListener("click", () => {
    const tasks = entries.map(([id]) => TASK_MAP[id]).filter(Boolean);
    launchSession({ title: "🛠️ Работа над ошибками", tasks });
  });
}

applyTheme();
rebuildOralDeck();
render();
