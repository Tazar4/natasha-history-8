import { CHAPTERS, TOPICS } from "../data/topics.js";
import { QUESTIONS_CH1 } from "../data/questions_ch1.js";
import { QUESTIONS_CH2 } from "../data/questions_ch2.js";
import { QUESTIONS_CH3 } from "../data/questions_ch3.js";

const ALL_QUESTIONS = [...QUESTIONS_CH1, ...QUESTIONS_CH2, ...QUESTIONS_CH3];
const TOPIC_MAP = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
const QUESTION_MAP = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));

const STORAGE_KEY = "natasha_history8_v1";

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error("empty");
    const parsed = JSON.parse(raw);
    return {
      theme: parsed.theme === "dark" ? "dark" : "light",
      knownCards: parsed.knownCards || {},
      topicBest: parsed.topicBest || {},
      answeredRight: parsed.answeredRight || {},
      mistakes: parsed.mistakes || {}
    };
  } catch {
    return {
      theme: "light",
      knownCards: {},
      topicBest: {},
      answeredRight: {},
      mistakes: {}
    };
  }
}

let store = loadStore();

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors in private browsing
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
  "🎯 В самую точку, Наташа! Молодец!",
  "✨ Абсолютно верно! Отличная память!",
  "🌟 Супер! Так держать!",
  "👏 Правильно! Ещё один балл в копилку!",
  "🔥 Блестяще! Ты отлично ориентируешься в теме!"
];

function randomPraise() {
  return PRAISE_LINES[Math.floor(Math.random() * PRAISE_LINES.length)];
}

// Build unified Flashcards deck from TOPICS
const ALL_FLASHCARDS = [];
for (const topic of TOPICS) {
  (topic.dates || []).forEach((d, idx) => {
    ALL_FLASHCARDS.push({
      id: `date_${topic.id}_${idx}`,
      kind: "dates",
      topicId: topic.id,
      para: topic.para,
      chapter: topic.chapter,
      front: d.date,
      back: d.event,
      extra: d.hint || "",
      official: Boolean(d.official)
    });
  });
  (topic.terms || []).forEach((t, idx) => {
    ALL_FLASHCARDS.push({
      id: `term_${topic.id}_${idx}`,
      kind: "terms",
      topicId: topic.id,
      para: topic.para,
      chapter: topic.chapter,
      front: t.term,
      back: t.definition,
      extra: t.simple ? `Простыми словами: ${t.simple}` : "",
      official: Boolean(t.official)
    });
  });
}

// UI State
const state = {
  mode: "study", // "study" | "cards" | "quiz" | "mistakes"
  studyTopicId: null,
  studySubtab: "summary", // "summary" | "dates" | "terms"

  cardsKind: "all", // "all" | "dates" | "terms"
  cardsScope: "all", // "all" | "ch1" | "ch2" | "ch3" | topicId
  cardsOnlyUnlearned: false,
  cardsReverse: false,
  cardsDeck: [],
  cardsIndex: 0,
  cardsFlipped: false,

  activeQuiz: null // null or quiz session object
};

// Theme & Topbar setup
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
  const count = Object.keys(store.mistakes).filter((id) => QUESTION_MAP[id]).length;
  if (count > 0) {
    mistakesBadgeEl.textContent = String(count);
    mistakesBadgeEl.classList.remove("hidden");
  } else {
    mistakesBadgeEl.classList.add("hidden");
  }
}

function setMode(mode, opts = {}) {
  state.mode = mode;
  if (mode !== "study") state.studyTopicId = null;
  if (mode !== "quiz" && mode !== "mistakes") state.activeQuiz = null;
  if (mode === "quiz" && !opts.keepQuiz) state.activeQuiz = null;
  if (mode === "mistakes" && !opts.keepQuiz) state.activeQuiz = null;

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  if (mode === "cards") {
    if (opts.scope) state.cardsScope = opts.scope;
    rebuildFlashcardsDeck();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
}

// Navigation listeners
document.querySelectorAll(".nav-tab").forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

document.getElementById("brandHomeBtn").addEventListener("click", () => {
  state.studyTopicId = null;
  state.activeQuiz = null;
  setMode("study");
});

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
  const masteredTopics = TOPICS.filter((t) => {
    const b = store.topicBest[t.id];
    return b && b.total > 0 && b.score / b.total >= 0.8;
  }).length;
  const learnedCards = ALL_FLASHCARDS.filter((c) => store.knownCards[c.id]).length;
  const solvedQuestions = Object.keys(store.answeredRight).filter((id) => QUESTION_MAP[id]).length;
  const mistakeCount = Object.keys(store.mistakes).filter((id) => QUESTION_MAP[id]).length;

  settingsModalBody.innerHTML = `
    <div class="list-stack">
      <div class="item-card">
        <div class="item-main">📊 Статистика подготовки Наташи</div>
        <p class="item-hint" style="border:none;padding-top:4px;">
          • Освоено параграфов (≥80%): <strong>${masteredTopics} из ${TOPICS.length}</strong><br>
          • Выучено карточек: <strong>${learnedCards} из ${ALL_FLASHCARDS.length}</strong><br>
          • Решено уникальных вопросов: <strong>${solvedQuestions} из ${ALL_QUESTIONS.length}</strong><br>
          • Вопросов в «Работе над ошибками»: <strong>${mistakeCount}</strong>
        </p>
      </div>
      <div class="item-card">
        <div class="item-main">📱 Как добавить на экран «Домой» на iPad</div>
        <p class="item-hint" style="border:none;padding-top:4px;">
          В Safari нажми кнопку <strong>«Поделиться»</strong> (квадратик со стрелкой вверх) и выбери <strong>«На экран "Домой"»</strong> — тренажёр откроется во весь экран как приложение!
        </p>
      </div>
      <button class="btn btn-warn" id="resetProgressBtn" type="button">🗑️ Сбросить весь прогресс</button>
      <div id="resetConfirmArea" class="hidden" style="text-align:center;padding-top:6px;">
        <p style="margin:0 0 10px;font-weight:700;color:var(--err-text);">Точно очистить результаты тестов и карточек?</p>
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
    const currentTheme = store.theme;
    store = { theme: currentTheme, knownCards: {}, topicBest: {}, answeredRight: {}, mistakes: {} };
    saveStore();
    settingsModal.classList.add("hidden");
    render();
  });
}

// ============================================================================
// MAIN RENDER DISPATCHER
// ============================================================================
function render() {
  updateMistakesBadge();
  if (state.mode === "study") {
    if (state.studyTopicId) {
      renderTopicDetail(state.studyTopicId);
    } else {
      renderStudyOverview();
    }
  } else if (state.mode === "cards") {
    renderFlashcards();
  } else if (state.mode === "quiz") {
    if (state.activeQuiz) {
      renderActiveQuiz();
    } else {
      renderQuizHub();
    }
  } else if (state.mode === "mistakes") {
    if (state.activeQuiz) {
      renderActiveQuiz();
    } else {
      renderMistakesHub();
    }
  }
}

// ============================================================================
// MODE 1: STUDY OVERVIEW & TOPIC CONSPECT
// ============================================================================
function renderStudyOverview() {
  const masteredTopics = TOPICS.filter((t) => {
    const b = store.topicBest[t.id];
    return b && b.total > 0 && b.score / b.total >= 0.8;
  }).length;
  const learnedCards = ALL_FLASHCARDS.filter((c) => store.knownCards[c.id]).length;
  const solvedQuestions = Object.keys(store.answeredRight).filter((id) => QUESTION_MAP[id]).length;

  let html = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">Привет, Наташа! 👋 Готовимся к контрольной</h1>
        <p class="hero-desc">Здесь собраны ровно те <strong>13 тем</strong>, которые отмечены карандашом в твоём учебнике (без лишних параграфов!).</p>
      </div>
      <div class="hero-metrics">
        <div class="metric-pill">
          <div class="metric-val">${masteredTopics} / ${TOPICS.length}</div>
          <div class="metric-lbl">тем на «5»</div>
        </div>
        <div class="metric-pill">
          <div class="metric-val">${learnedCards} / ${ALL_FLASHCARDS.length}</div>
          <div class="metric-lbl">карточек знаю</div>
        </div>
        <div class="metric-pill">
          <div class="metric-val">${solvedQuestions} / ${ALL_QUESTIONS.length}</div>
          <div class="metric-lbl">вопросов взято</div>
        </div>
      </div>
    </section>
  `;

  for (const ch of CHAPTERS) {
    const chTopics = TOPICS.filter((t) => t.chapter === ch.id);
    html += `
      <section class="chapter-block">
        <div class="chapter-header">
          <span class="chapter-pill ${esc(ch.color)}">${esc(ch.icon)} ${esc(ch.number)}</span>
          <h2 class="chapter-title">${esc(ch.title)}</h2>
        </div>
        <div class="topics-grid">
          ${chTopics.map((t) => renderTopicCardHTML(t)).join("")}
        </div>
      </section>
    `;
  }

  mainEl.innerHTML = html;

  mainEl.querySelectorAll("[data-open-topic]").forEach((card) => {
    card.addEventListener("click", () => {
      state.studyTopicId = card.dataset.openTopic;
      state.studySubtab = "summary";
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });
}

function renderTopicCardHTML(t) {
  const best = store.topicBest[t.id];
  const isMastered = best && best.total > 0 && best.score / best.total >= 0.8;
  const qCount = ALL_QUESTIONS.filter((q) => q.topicId === t.id).length;
  const badgeText = best ? `${isMastered ? "✅ " : ""}${best.score}/${best.total}` : "Не пройден";

  return `
    <button class="topic-card ${isMastered ? "mastered" : ""}" data-open-topic="${esc(t.id)}" type="button">
      <div>
        <div class="topic-card-top">
          <span class="topic-para-badge">${esc(t.emoji)} ${esc(t.para)} · ${esc(t.pages)}</span>
          <span class="topic-score-badge ${isMastered ? "good" : ""}">${esc(badgeText)}</span>
        </div>
        <h3 class="topic-card-title">${esc(t.title)}</h3>
        <p class="topic-card-tagline">${esc(t.tagline)}</p>
      </div>
      <div class="topic-card-meta">
        <span>📅 Дат: ${(t.dates || []).length} · 📖 Слов: ${(t.terms || []).length}</span>
        <span>🎯 Вопросов: ${qCount} →</span>
      </div>
    </button>
  `;
}

function renderTopicDetail(topicId) {
  const topic = TOPIC_MAP[topicId];
  if (!topic) {
    state.studyTopicId = null;
    return renderStudyOverview();
  }
  const ch = CHAPTERS.find((c) => c.id === topic.chapter);

  let bodyHTML = "";
  if (state.studySubtab === "summary") {
    bodyHTML = `
      <div class="list-stack">
        ${(topic.summaryBlocks || [])
          .map(
            (b) => `
          <div class="item-card">
            <h3 class="summary-block-title">${esc(b.heading)}</h3>
            <ul class="summary-points">
              ${(b.points || []).map((pt) => `<li>${esc(pt)}</li>`).join("")}
            </ul>
          </div>
        `
          )
          .join("")}
      </div>
      ${
        topic.trap
          ? `<div class="trap-box">⚠️ <strong>Частая ловушка на контрольной:</strong> ${esc(topic.trap)}</div>`
          : ""
      }
    `;
  } else if (state.studySubtab === "dates") {
    bodyHTML = `
      <div class="list-stack">
        ${(topic.dates || [])
          .map(
            (d) => `
          <div class="item-card">
            <div class="date-row">
              <span class="date-chip">📅 ${esc(d.date)}</span>
              <span class="${d.official ? "official-tag" : "extra-tag"}">
                ${d.official ? "Обязательная дата (стр. 229–230)" : "Важная дата параграфа"}
              </span>
            </div>
            <p class="item-main">${esc(d.event)}</p>
            ${d.hint ? `<p class="item-hint">💡 ${esc(d.hint)}</p>` : ""}
          </div>
        `
          )
          .join("")}
      </div>
    `;
  } else if (state.studySubtab === "terms") {
    bodyHTML = `
      <div class="list-stack">
        ${(topic.terms || [])
          .map(
            (tm) => `
          <div class="item-card">
            <div class="date-row">
              <span class="term-name">📖 ${esc(tm.term)}</span>
              <span class="${tm.official ? "official-tag" : "extra-tag"}">
                ${tm.official ? "Словарь учебника (стр. 222–228)" : "Понятие из текста §"}
              </span>
            </div>
            <p class="item-main">${esc(tm.definition)}</p>
            ${tm.simple ? `<p class="item-hint">💬 <strong>Простыми словами:</strong> ${esc(tm.simple)}</p>` : ""}
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  mainEl.innerHTML = `
    <div class="back-bar">
      <button class="btn" id="backToTopicsBtn" type="button">← Все 13 параграфов</button>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-soft" id="goCardsTopicBtn" type="button">🃏 Карточки по ${esc(topic.para)}</button>
        <button class="btn btn-primary" id="goQuizTopicBtn" type="button">🎯 Тест по ${esc(topic.para)}</button>
      </div>
    </div>

    <div class="detail-hero">
      <span class="chapter-pill ${esc(ch?.color || "indigo")}">${esc(ch?.number || "")} · ${esc(topic.para)} (${esc(topic.pages)})</span>
      <h1 class="detail-title">${esc(topic.emoji)} ${esc(topic.title)}</h1>
      <p class="hero-desc">${esc(topic.tagline)}</p>
    </div>

    <div class="subtabs">
      <button class="subtab-btn ${state.studySubtab === "summary" ? "active" : ""}" data-subtab="summary" type="button">
        ⚡ Суть и личности
      </button>
      <button class="subtab-btn ${state.studySubtab === "dates" ? "active" : ""}" data-subtab="dates" type="button">
        📅 Даты (${(topic.dates || []).length})
      </button>
      <button class="subtab-btn ${state.studySubtab === "terms" ? "active" : ""}" data-subtab="terms" type="button">
        📖 Словарь (${(topic.terms || []).length})
      </button>
    </div>

    ${bodyHTML}
  `;

  document.getElementById("backToTopicsBtn").addEventListener("click", () => {
    state.studyTopicId = null;
    render();
  });
  document.getElementById("goCardsTopicBtn").addEventListener("click", () => {
    setMode("cards", { scope: topic.id });
  });
  document.getElementById("goQuizTopicBtn").addEventListener("click", () => {
    startTopicQuiz(topic.id);
  });
  mainEl.querySelectorAll("[data-subtab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.studySubtab = btn.dataset.subtab;
      render();
    });
  });
}

// ============================================================================
// MODE 2: FLASHCARDS
// ============================================================================
function rebuildFlashcardsDeck(doShuffle = false) {
  let pool = ALL_FLASHCARDS.filter((c) => {
    if (state.cardsKind !== "all" && c.kind !== state.cardsKind) return false;
    if (state.cardsScope === "ch1" && c.chapter !== 1) return false;
    if (state.cardsScope === "ch2" && c.chapter !== 2) return false;
    if (state.cardsScope === "ch3" && c.chapter !== 3) return false;
    if (
      state.cardsScope !== "all" &&
      state.cardsScope !== "ch1" &&
      state.cardsScope !== "ch2" &&
      state.cardsScope !== "ch3" &&
      c.topicId !== state.cardsScope
    ) {
      return false;
    }
    if (state.cardsOnlyUnlearned && store.knownCards[c.id]) return false;
    return true;
  });

  if (doShuffle) pool = shuffle(pool);
  state.cardsDeck = pool;
  state.cardsIndex = 0;
  state.cardsFlipped = false;
}

function renderFlashcards() {
  if (!state.cardsDeck) rebuildFlashcardsDeck();
  const deck = state.cardsDeck;
  const card = deck[state.cardsIndex] || null;

  const scopeOptionsHTML = [
    `<option value="all" ${state.cardsScope === "all" ? "selected" : ""}>Все 13 отмеченных тем</option>`,
    `<option value="ch1" ${state.cardsScope === "ch1" ? "selected" : ""}>Глава I. Век перемен</option>`,
    `<option value="ch2" ${state.cardsScope === "ch2" ? "selected" : ""}>Глава II. Революции и Наполеон</option>`,
    `<option value="ch3" ${state.cardsScope === "ch3" ? "selected" : ""}>Глава III. Страны Востока</option>`,
    ...TOPICS.map(
      (t) =>
        `<option value="${esc(t.id)}" ${state.cardsScope === t.id ? "selected" : ""}>${esc(t.para)}. ${esc(t.title)}</option>`
    )
  ].join("");

  let stageHTML = "";
  if (!card) {
    stageHTML = `
      <div class="result-card">
        <div style="font-size:48px;">🎉</div>
        <h2 style="margin:8px 0;">Все карточки в этой выборке выучены!</h2>
        <p class="hero-desc" style="margin-bottom:18px;">Отличная работа! Можешь показать все карточки заново или перейти к тестированию.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button class="btn" id="showAllCardsBtn" type="button">Показать выученные тоже</button>
          <button class="btn btn-primary" id="cardsGoQuizBtn" type="button">🎯 Перейти к тестам</button>
        </div>
      </div>
    `;
  } else {
    const isKnown = Boolean(store.knownCards[card.id]);
    const frontText = state.cardsReverse ? card.back : card.front;
    const backMain = state.cardsReverse ? card.front : card.back;
    const kindLabel = card.kind === "dates" ? "📅 Дата" : "📖 Термин";

    stageHTML = `
      <div class="flashcard-stage">
        <div class="flashcard-counter">
          Карточка ${state.cardsIndex + 1} из ${deck.length}
          ${isKnown ? " · ✅ Уже отмечена «Знаю»" : ""}
        </div>

        <div class="flashcard-box ${state.cardsFlipped ? "flipped" : ""}" id="flashcardBox" role="button" tabindex="0">
          <div class="fc-top-meta">
            <span>${esc(card.para)} · ${kindLabel}</span>
            <span>${state.cardsFlipped ? "Оборот (ответ)" : "Лицевая сторона"}</span>
          </div>

          ${
            !state.cardsFlipped
              ? `
                <div class="fc-front-label">${esc(frontText)}</div>
                <div class="fc-tap-hint">👆 Нажми на карточку, чтобы перевернуть и проверить себя</div>
              `
              : `
                <div class="fc-back-def">${esc(backMain)}</div>
                ${card.extra ? `<div class="fc-back-simple">💡 ${esc(card.extra)}</div>` : ""}
                <div class="fc-tap-hint">👆 Нажми ещё раз, чтобы вернуть вопрос</div>
              `
          }
        </div>

        <div class="fc-actions">
          <button class="btn btn-warn" id="fcRepeatBtn" type="button">🔄 Повторить ещё</button>
          <button class="btn btn-ok" id="fcKnowBtn" type="button">✅ Знаю твёрдо!</button>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:12px;">
          <button class="btn" id="fcPrevBtn" type="button" ${state.cardsIndex === 0 ? "disabled" : ""}>← Назад</button>
          <button class="btn" id="fcShuffleBtn" type="button">🔀 Перемешать</button>
          <button class="btn" id="fcNextBtn" type="button" ${state.cardsIndex >= deck.length - 1 ? "disabled" : ""}>Вперёд →</button>
        </div>
      </div>
    `;
  }

  mainEl.innerHTML = `
    <div class="controls-panel">
      <div class="pill-group">
        <button class="filter-pill ${state.cardsKind === "all" ? "active" : ""}" data-ckind="all" type="button">Все</button>
        <button class="filter-pill ${state.cardsKind === "dates" ? "active" : ""}" data-ckind="dates" type="button">📅 Даты</button>
        <button class="filter-pill ${state.cardsKind === "terms" ? "active" : ""}" data-ckind="terms" type="button">📖 Слова</button>
      </div>

      <select class="topic-select" id="cardsScopeSelect" aria-label="Выбор темы карточек">
        ${scopeOptionsHTML}
      </select>

      <div class="pill-group">
        <button class="filter-pill ${state.cardsReverse ? "active" : ""}" id="toggleReverseBtn" type="button">
          ⇄ Наоборот
        </button>
        <button class="filter-pill ${state.cardsOnlyUnlearned ? "active" : ""}" id="toggleUnlearnedBtn" type="button">
          🎯 Только невыученные
        </button>
      </div>
    </div>

    ${stageHTML}
  `;

  mainEl.querySelectorAll("[data-ckind]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cardsKind = btn.dataset.ckind;
      rebuildFlashcardsDeck();
      render();
    });
  });

  document.getElementById("cardsScopeSelect").addEventListener("change", (e) => {
    state.cardsScope = e.target.value;
    rebuildFlashcardsDeck();
    render();
  });

  document.getElementById("toggleReverseBtn").addEventListener("click", () => {
    state.cardsReverse = !state.cardsReverse;
    state.cardsFlipped = false;
    render();
  });

  document.getElementById("toggleUnlearnedBtn").addEventListener("click", () => {
    state.cardsOnlyUnlearned = !state.cardsOnlyUnlearned;
    rebuildFlashcardsDeck();
    render();
  });

  const showAllBtn = document.getElementById("showAllCardsBtn");
  if (showAllBtn) {
    showAllBtn.addEventListener("click", () => {
      state.cardsOnlyUnlearned = false;
      rebuildFlashcardsDeck();
      render();
    });
  }
  const goQuizBtn = document.getElementById("cardsGoQuizBtn");
  if (goQuizBtn) {
    goQuizBtn.addEventListener("click", () => setMode("quiz"));
  }

  if (card) {
    document.getElementById("flashcardBox").addEventListener("click", () => {
      state.cardsFlipped = !state.cardsFlipped;
      render();
    });

    document.getElementById("fcKnowBtn").addEventListener("click", () => {
      store.knownCards[card.id] = true;
      saveStore();
      advanceFlashcard();
    });

    document.getElementById("fcRepeatBtn").addEventListener("click", () => {
      delete store.knownCards[card.id];
      saveStore();
      advanceFlashcard();
    });

    document.getElementById("fcPrevBtn").addEventListener("click", () => {
      if (state.cardsIndex > 0) {
        state.cardsIndex -= 1;
        state.cardsFlipped = false;
        render();
      }
    });

    document.getElementById("fcNextBtn").addEventListener("click", () => {
      if (state.cardsIndex < deck.length - 1) {
        state.cardsIndex += 1;
        state.cardsFlipped = false;
        render();
      }
    });

    document.getElementById("fcShuffleBtn").addEventListener("click", () => {
      rebuildFlashcardsDeck(true);
      render();
    });
  }
}

function advanceFlashcard() {
  if (state.cardsOnlyUnlearned) {
    const prevIdx = state.cardsIndex;
    rebuildFlashcardsDeck();
    if (state.cardsDeck.length > 0) {
      state.cardsIndex = Math.min(prevIdx, state.cardsDeck.length - 1);
    }
  } else if (state.cardsIndex < state.cardsDeck.length - 1) {
    state.cardsIndex += 1;
  } else {
    state.cardsIndex = 0;
  }
  state.cardsFlipped = false;
  render();
}

// ============================================================================
// MODE 3: QUIZ HUB & QUIZ ENGINE (ALL 4 TOUCH MECHANICS)
// ============================================================================
function renderQuizHub() {
  let html = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">🎯 Интерактивное тестирование</h1>
        <p class="hero-desc">После <strong>каждого</strong> ответа (и правильного, и ошибочного!) открывается понятное объяснение и запоминалка.</p>
      </div>
    </section>

    <div class="launch-grid">
      <button class="launch-card featured" id="startExamQuizBtn" type="button">
        <div>
          <h3 class="launch-title">🏆 Генеральная репетиция контрольной</h3>
          <p class="launch-sub">26 вопросов: по 2 вопроса из каждой из 13 отмеченных тем во всех форматах</p>
        </div>
        <span style="font-weight:800;">Начать репетицию →</span>
      </button>

      <button class="launch-card" id="startDatesBlitzBtn" type="button">
        <div>
          <h3 class="launch-title">📅 Блиц по датам</h3>
          <p class="launch-sub">16 вопросов на годы, войны, правления и хронологические цепочки</p>
        </div>
        <span style="color:var(--primary);font-weight:800;">Запустить блиц →</span>
      </button>

      <button class="launch-card" id="startTermsBlitzBtn" type="button">
        <div>
          <h3 class="launch-title">📖 Блиц по словам и терминам</h3>
          <p class="launch-sub">16 вопросов строго по словарю учебника и ловушкам понятий</p>
        </div>
        <span style="color:var(--primary);font-weight:800;">Запустить блиц →</span>
      </button>
    </div>

    <div class="launch-grid">
      <button class="launch-card" data-chquiz="1" type="button">
        <div>
          <span class="chapter-pill indigo">🏛️ Глава I</span>
          <h3 class="launch-title" style="margin-top:8px;">Век перемен (§ 2, 5–6, 7, 8–9, 11)</h3>
          <p class="launch-sub">18 вопросов по Просвещению, равновесию сил, Франции, Германии и науке</p>
        </div>
        <span style="color:var(--primary);font-weight:800;">Тест по Главе I →</span>
      </button>

      <button class="launch-card" data-chquiz="2" type="button">
        <div>
          <span class="chapter-pill rose">🔥 Глава II</span>
          <h3 class="launch-title" style="margin-top:8px;">Начало революционной эпохи (§ 14–18, 20–22)</h3>
          <p class="launch-sub">20 вопросов: промышленный переворот, США, Французская революция и Наполеон</p>
        </div>
        <span style="color:var(--primary);font-weight:800;">Тест по Главе II →</span>
      </button>

      <button class="launch-card" data-chquiz="3" type="button">
        <div>
          <span class="chapter-pill emerald">🌏 Глава III</span>
          <h3 class="launch-title" style="margin-top:8px;">Страны Востока (§ 25, § 27)</h3>
          <p class="launch-sub">16 вопросов: Османская империя, Иран, закрытие Китая и Японии</p>
        </div>
        <span style="color:var(--primary);font-weight:800;">Тест по Главе III →</span>
      </button>
    </div>

    <h2 class="chapter-title" style="margin:24px 0 12px;">📌 Тренировка по отдельным параграфам</h2>
    <div class="topics-grid">
      ${TOPICS.map((t) => {
        const best = store.topicBest[t.id];
        const isMastered = best && best.total > 0 && best.score / best.total >= 0.8;
        const count = ALL_QUESTIONS.filter((q) => q.topicId === t.id).length;
        return `
          <button class="topic-card ${isMastered ? "mastered" : ""}" data-start-topic-quiz="${esc(t.id)}" type="button">
            <div class="topic-card-top">
              <span class="topic-para-badge">${esc(t.emoji)} ${esc(t.para)}</span>
              <span class="topic-score-badge ${isMastered ? "good" : ""}">
                ${best ? `Лучший: ${best.score}/${best.total}` : `${count} вопр.`}
              </span>
            </div>
            <h3 class="topic-card-title">${esc(t.title)}</h3>
            <div class="topic-card-meta">
              <span>Все форматы + разбор каждого ответа</span>
              <span style="color:var(--primary);font-weight:800;">Старт →</span>
            </div>
          </button>
        `;
      }).join("")}
    </div>
  `;

  mainEl.innerHTML = html;

  document.getElementById("startExamQuizBtn").addEventListener("click", () => {
    const picked = [];
    for (const t of TOPICS) {
      const qs = shuffle(ALL_QUESTIONS.filter((q) => q.topicId === t.id));
      picked.push(...qs.slice(0, 2));
    }
    launchQuizSession({
      title: "🏆 Генеральная репетиция контрольной",
      questions: shuffle(picked),
      topicIdForBest: null
    });
  });

  document.getElementById("startDatesBlitzBtn").addEventListener("click", () => {
    const pool = shuffle(ALL_QUESTIONS.filter((q) => q.category === "dates" || q.type === "timeline_order"));
    launchQuizSession({
      title: "📅 Блиц по датам и хронологии",
      questions: pool.slice(0, 16),
      topicIdForBest: null
    });
  });

  document.getElementById("startTermsBlitzBtn").addEventListener("click", () => {
    const pool = shuffle(ALL_QUESTIONS.filter((q) => q.category === "terms"));
    launchQuizSession({
      title: "📖 Блиц по словам и терминам",
      questions: pool.slice(0, 16),
      topicIdForBest: null
    });
  });

  mainEl.querySelectorAll("[data-chquiz]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const chNum = Number(btn.dataset.chquiz);
      const count = chNum === 1 ? 18 : chNum === 2 ? 20 : 16;
      const pool = shuffle(ALL_QUESTIONS.filter((q) => q.chapter === chNum));
      launchQuizSession({
        title: `Глава ${chNum === 1 ? "I" : chNum === 2 ? "II" : "III"} — Проверочный тест`,
        questions: pool.slice(0, count),
        topicIdForBest: null
      });
    });
  });

  mainEl.querySelectorAll("[data-start-topic-quiz]").forEach((btn) => {
    btn.addEventListener("click", () => startTopicQuiz(btn.dataset.startTopicQuiz));
  });
}

function startTopicQuiz(topicId) {
  const topic = TOPIC_MAP[topicId];
  if (!topic) return;
  const qs = shuffle(ALL_QUESTIONS.filter((q) => q.topicId === topicId));
  state.mode = "quiz";
  document.querySelectorAll(".nav-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === "quiz");
  });
  launchQuizSession({
    title: `${topic.para}. ${topic.title}`,
    questions: qs,
    topicIdForBest: topicId
  });
}

function prepareQuestionRuntime(q) {
  if (q.type === "single_choice") {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answerIndex }));
    const shuffled = shuffle(indexed);
    return {
      shuffledOptions: shuffled,
      pickedIdx: null
    };
  }
  if (q.type === "true_false") {
    return {
      pickedBool: null
    };
  }
  if (q.type === "match_pairs") {
    const leftItems = q.pairs.map((p, idx) => ({ pairId: idx, text: p.left }));
    const rightItems = shuffle(q.pairs.map((p, idx) => ({ pairId: idx, text: p.right })));
    return {
      leftItems,
      rightItems,
      selectedLeftIdx: null,
      links: {} // leftIdx -> rightIdx
    };
  }
  if (q.type === "timeline_order") {
    const cards = shuffle(q.items.map((it, origIdx) => ({ origIdx, label: it.label, year: it.year })));
    return {
      cards,
      pickedOrder: [] // array of indices in `cards`
    };
  }
  return {};
}

function launchQuizSession({ title, questions, topicIdForBest = null, isMistakesMode = false }) {
  if (!questions || questions.length === 0) return;
  state.activeQuiz = {
    title,
    questions,
    topicIdForBest,
    isMistakesMode,
    index: 0,
    score: 0,
    wrongIdsThisRun: [],
    finished: false,
    answered: false,
    isCurrentCorrect: false,
    mistakeGraduatedMsg: "",
    runtime: prepareQuestionRuntime(questions[0])
  };
  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
}

function recordAnswerOutcome(q, isCorrect) {
  const qz = state.activeQuiz;
  qz.answered = true;
  qz.isCurrentCorrect = isCorrect;
  qz.mistakeGraduatedMsg = "";

  if (isCorrect) {
    qz.score += 1;
    store.answeredRight[q.id] = true;
    if (store.mistakes[q.id]) {
      store.mistakes[q.id].streak = (store.mistakes[q.id].streak || 0) + 1;
      if (store.mistakes[q.id].streak >= 2) {
        delete store.mistakes[q.id];
        qz.mistakeGraduatedMsg = "🏅 Супер! Ты ответила на этот трудный вопрос 2 раза подряд — он убран из списка ошибок!";
      } else {
        qz.mistakeGraduatedMsg = "👍 Отлично (1 из 2)! Ответь верно ещё один раз в будущем, и ошибка полностью закроется.";
      }
    }
  } else {
    qz.wrongIdsThisRun.push(q.id);
    const prev = store.mistakes[q.id];
    store.mistakes[q.id] = {
      streak: 0,
      wrongCount: (prev?.wrongCount || 0) + 1,
      lastWrongAt: Date.now()
    };
  }

  saveStore();
  render();

  requestAnimationFrame(() => {
    const expEl = document.getElementById("explanationBox");
    if (expEl) {
      expEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
}

function typeLabel(type) {
  switch (type) {
    case "single_choice": return "Выбор 1 из 4";
    case "true_false": return "Правда или ловушка?";
    case "match_pairs": return "Соедини 4 пары";
    case "timeline_order": return "Хронология событий";
    default: return "Вопрос";
  }
}

function buildCorrectAnswerSummaryHTML(q) {
  if (q.type === "single_choice") {
    return `<div class="exp-correct-solution">✅ <strong>Правильный ответ:</strong> ${esc(q.options[q.answerIndex])}</div>`;
  }
  if (q.type === "true_false") {
    return `<div class="exp-correct-solution">✅ <strong>Правильный ответ:</strong> ${
      q.answer ? "Правда (утверждение верно)" : "Ловушка! Утверждение неверно"
    }</div>`;
  }
  if (q.type === "match_pairs") {
    return `
      <div class="exp-correct-solution">
        <strong>✅ Верные пары:</strong>
        <ul style="margin:6px 0 0;padding-left:18px;">
          ${q.pairs.map((p) => `<li><strong>${esc(p.left)}</strong> — ${esc(p.right)}</li>`).join("")}
        </ul>
      </div>
    `;
  }
  if (q.type === "timeline_order") {
    return `
      <div class="exp-correct-solution">
        <strong>✅ Точный хронологический порядок:</strong>
        <ol style="margin:6px 0 0;padding-left:20px;">
          ${q.items.map((it) => `<li><strong>${esc(it.year)}</strong> — ${esc(it.label)}</li>`).join("")}
        </ol>
      </div>
    `;
  }
  return "";
}

function renderActiveQuiz() {
  const qz = state.activeQuiz;
  if (qz.finished) {
    return renderQuizFinished(qz);
  }

  const q = qz.questions[qz.index];
  const topic = TOPIC_MAP[q.topicId];
  const pct = Math.round(((qz.index + (qz.answered ? 1 : 0)) / qz.questions.length) * 100);

  let interactionHTML = "";
  const rt = qz.runtime;

  if (q.type === "single_choice") {
    const letters = ["А", "Б", "В", "Г"];
    interactionHTML = `
      <div class="options-list">
        ${rt.shuffledOptions
          .map((opt, idx) => {
            let cls = "";
            if (qz.answered) {
              if (opt.isCorrect) cls = "correct";
              else if (rt.pickedIdx === idx) cls = "wrong";
            }
            return `
              <button class="option-btn ${cls}" data-pick-opt="${idx}" type="button" ${qz.answered ? "disabled" : ""}>
                <span class="opt-letter">${letters[idx] || idx + 1}</span>
                <span>${esc(opt.text)}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  } else if (q.type === "true_false") {
    let trueCls = "";
    let falseCls = "";
    if (qz.answered) {
      if (q.answer === true) trueCls = "correct";
      else if (rt.pickedBool === true) trueCls = "wrong";

      if (q.answer === false) falseCls = "correct";
      else if (rt.pickedBool === false) falseCls = "wrong";
    }
    interactionHTML = `
      <div class="tf-grid">
        <button class="tf-btn ${trueCls}" data-pick-tf="true" type="button" ${qz.answered ? "disabled" : ""}>
          ✅ Правда
        </button>
        <button class="tf-btn ${falseCls}" data-pick-tf="false" type="button" ${qz.answered ? "disabled" : ""}>
          ❌ Ловушка (Неверно)
        </button>
      </div>
    `;
  } else if (q.type === "match_pairs") {
    const rightToLeft = {};
    Object.entries(rt.links).forEach(([lIdx, rIdx]) => {
      rightToLeft[rIdx] = Number(lIdx);
    });
    const linkedCount = Object.keys(rt.links).length;

    interactionHTML = `
      <p class="helper-note">👆 Нажми карточку слева, затем подходящую карточку справа (нажми ещё раз, если хочешь передумать).</p>
      <div class="pairs-grid">
        <div class="pairs-col">
          ${rt.leftItems
            .map((item, lIdx) => {
              const hasLink = rt.links[lIdx] !== undefined;
              let cls = "";
              if (qz.answered) {
                const rIdx = rt.links[lIdx];
                const isPairRight = rIdx !== undefined && rt.rightItems[rIdx].pairId === item.pairId;
                cls = isPairRight ? "correct" : "wrong";
              } else if (rt.selectedLeftIdx === lIdx) {
                cls = "selected";
              } else if (hasLink) {
                cls = `pair-c${lIdx}`;
              }
              return `
                <button class="pair-btn ${cls}" data-left-idx="${lIdx}" type="button" ${qz.answered ? "disabled" : ""}>
                  <span>${esc(item.text)}</span>
                  ${hasLink ? `<span class="pair-num">${lIdx + 1}</span>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>
        <div class="pairs-col">
          ${rt.rightItems
            .map((item, rIdx) => {
              const lIdx = rightToLeft[rIdx];
              const hasLink = lIdx !== undefined;
              let cls = "";
              if (qz.answered && hasLink) {
                const isPairRight = rt.leftItems[lIdx].pairId === item.pairId;
                cls = isPairRight ? "correct" : "wrong";
              } else if (hasLink) {
                cls = `pair-c${lIdx}`;
              }
              return `
                <button class="pair-btn ${cls}" data-right-idx="${rIdx}" type="button" ${qz.answered ? "disabled" : ""}>
                  <span>${esc(item.text)}</span>
                  ${hasLink ? `<span class="pair-num">${lIdx + 1}</span>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>
      </div>
      ${
        !qz.answered
          ? `
            <div class="submit-bar">
              <button class="btn" id="clearPairsBtn" type="button" ${linkedCount === 0 ? "disabled" : ""}>Сбросить</button>
              <button class="btn btn-primary" id="submitPairsBtn" type="button" ${linkedCount < 4 ? "disabled" : ""}>
                Проверить пары ✓
              </button>
            </div>
          `
          : ""
      }
    `;
  } else if (q.type === "timeline_order") {
    const totalItems = rt.cards.length;
    interactionHTML = `
      <p class="helper-note">👆 Нажимай на события по очереди: от самого раннего (1) к самому позднему (${totalItems}).</p>
      <div class="options-list">
        ${rt.cards
          .map((card, cIdx) => {
            const stepPos = rt.pickedOrder.indexOf(cIdx);
            const isPicked = stepPos !== -1;
            let cls = isPicked ? "picked" : "";
            if (qz.answered) {
              const isPosCorrect = stepPos === card.origIdx;
              cls = isPosCorrect ? "correct" : "wrong";
            }
            return `
              <button class="timeline-btn option-btn ${cls}" data-tl-idx="${cIdx}" type="button" ${qz.answered ? "disabled" : ""}>
                <span class="tl-step">${isPicked ? stepPos + 1 : "•"}</span>
                <span>
                  ${esc(card.label)}
                  ${qz.answered ? `<strong style="display:block;font-size:14px;margin-top:2px;">📅 ${esc(card.year)}</strong>` : ""}
                </span>
              </button>
            `;
          })
          .join("")}
      </div>
      ${
        !qz.answered
          ? `
            <div class="submit-bar">
              <button class="btn" id="clearTimelineBtn" type="button" ${rt.pickedOrder.length === 0 ? "disabled" : ""}>Сбросить</button>
              <button class="btn btn-primary" id="submitTimelineBtn" type="button" ${rt.pickedOrder.length < totalItems ? "disabled" : ""}>
                Проверить порядок ✓
              </button>
            </div>
          `
          : ""
      }
    `;
  }

  const isLast = qz.index >= qz.questions.length - 1;
  const explanationHTML = qz.answered
    ? `
      <div class="explanation-box ${qz.isCurrentCorrect ? "is-correct" : "is-wrong"}" id="explanationBox">
        <h3 class="exp-status ${qz.isCurrentCorrect ? "ok" : "err"}">
          ${qz.isCurrentCorrect ? esc(qz.praiseText || randomPraise()) : "💡 Почти получилось! Давай разберёмся:"}
        </h3>
        ${
          !qz.isCurrentCorrect || q.type === "timeline_order" || q.type === "match_pairs"
            ? buildCorrectAnswerSummaryHTML(q)
            : ""
        }
        <p class="exp-text">${esc(q.explanation)}</p>
        ${q.memoryHook ? `<div class="exp-hook">🧠 <strong>Запоминалка:</strong> ${esc(q.memoryHook)}</div>` : ""}
        ${
          qz.mistakeGraduatedMsg
            ? `<p style="font-size:15px;font-weight:700;color:var(--ok-text);margin:0 0 12px;">${esc(qz.mistakeGraduatedMsg)}</p>`
            : ""
        }
        <button class="btn btn-primary next-q-btn" id="nextQuestionBtn" type="button">
          ${isLast ? "Посмотреть итоги теста 🏆" : "Понятно, дальше →"}
        </button>
      </div>
    `
    : "";

  mainEl.innerHTML = `
    <div class="quiz-container">
      <div class="quiz-topbar">
        <div>
          <strong style="font-size:16px;">${esc(qz.title)}</strong>
          <div style="font-size:13.5px;color:var(--text-soft);">
            Вопрос ${qz.index + 1} из ${qz.questions.length} · Верно: ${qz.score}
          </div>
        </div>
        <button class="btn" id="quitQuizBtn" type="button" style="min-height:42px;padding:7px 14px;font-size:14.5px;">
          ✕ Завершить
        </button>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>

      <div class="question-card">
        <div class="q-badges">
          ${topic ? `<span class="q-badge">${esc(topic.emoji)} ${esc(topic.para)} · ${esc(topic.title)}</span>` : ""}
          <span class="q-badge">${esc(typeLabel(q.type))}</span>
        </div>

        <h2 class="q-prompt">${esc(q.prompt)}</h2>

        ${interactionHTML}
        ${explanationHTML}
      </div>
    </div>
  `;

  document.getElementById("quitQuizBtn").addEventListener("click", () => {
    state.activeQuiz = null;
    render();
  });

  if (!qz.answered) {
    // Bind interactive handlers per question type
    if (q.type === "single_choice") {
      mainEl.querySelectorAll("[data-pick-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.pickOpt);
          rt.pickedIdx = idx;
          const isRight = Boolean(rt.shuffledOptions[idx]?.isCorrect);
          qz.praiseText = randomPraise();
          recordAnswerOutcome(q, isRight);
        });
      });
    } else if (q.type === "true_false") {
      mainEl.querySelectorAll("[data-pick-tf]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const picked = btn.dataset.pickTf === "true";
          rt.pickedBool = picked;
          qz.praiseText = randomPraise();
          recordAnswerOutcome(q, picked === q.answer);
        });
      });
    } else if (q.type === "match_pairs") {
      mainEl.querySelectorAll("[data-left-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const lIdx = Number(btn.dataset.leftIdx);
          if (rt.links[lIdx] !== undefined) {
            delete rt.links[lIdx];
            rt.selectedLeftIdx = lIdx;
          } else {
            rt.selectedLeftIdx = rt.selectedLeftIdx === lIdx ? null : lIdx;
          }
          render();
        });
      });

      mainEl.querySelectorAll("[data-right-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const rIdx = Number(btn.dataset.rightIdx);
          // Check if rIdx is already linked to some left item
          let existingLeft = null;
          Object.entries(rt.links).forEach(([l, r]) => {
            if (r === rIdx) existingLeft = Number(l);
          });

          if (rt.selectedLeftIdx !== null) {
            if (existingLeft !== null) delete rt.links[existingLeft];
            rt.links[rt.selectedLeftIdx] = rIdx;
            rt.selectedLeftIdx = null;
            render();
          } else if (existingLeft !== null) {
            delete rt.links[existingLeft];
            render();
          }
        });
      });

      const clearBtn = document.getElementById("clearPairsBtn");
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          rt.links = {};
          rt.selectedLeftIdx = null;
          render();
        });
      }

      const subBtn = document.getElementById("submitPairsBtn");
      if (subBtn) {
        subBtn.addEventListener("click", () => {
          const allRight = rt.leftItems.every((lItem, lIdx) => {
            const rIdx = rt.links[lIdx];
            return rIdx !== undefined && rt.rightItems[rIdx].pairId === lItem.pairId;
          });
          qz.praiseText = randomPraise();
          recordAnswerOutcome(q, allRight);
        });
      }
    } else if (q.type === "timeline_order") {
      mainEl.querySelectorAll("[data-tl-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cIdx = Number(btn.dataset.tlIdx);
          const pos = rt.pickedOrder.indexOf(cIdx);
          if (pos !== -1) {
            rt.pickedOrder.splice(pos, 1);
          } else {
            rt.pickedOrder.push(cIdx);
          }
          render();
        });
      });

      const clearTl = document.getElementById("clearTimelineBtn");
      if (clearTl) {
        clearTl.addEventListener("click", () => {
          rt.pickedOrder = [];
          render();
        });
      }

      const subTl = document.getElementById("submitTimelineBtn");
      if (subTl) {
        subTl.addEventListener("click", () => {
          const allRight = rt.pickedOrder.every((cIdx, stepIdx) => rt.cards[cIdx].origIdx === stepIdx);
          qz.praiseText = randomPraise();
          recordAnswerOutcome(q, allRight);
        });
      }
    }
  } else {
    document.getElementById("nextQuestionBtn").addEventListener("click", () => {
      if (qz.index < qz.questions.length - 1) {
        qz.index += 1;
        qz.answered = false;
        qz.isCurrentCorrect = false;
        qz.mistakeGraduatedMsg = "";
        qz.runtime = prepareQuestionRuntime(qz.questions[qz.index]);
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
      } else {
        qz.finished = true;
        if (qz.topicIdForBest) {
          const prev = store.topicBest[qz.topicIdForBest];
          if (!prev || qz.score > prev.score) {
            store.topicBest[qz.topicIdForBest] = {
              score: qz.score,
              total: qz.questions.length
            };
            saveStore();
          }
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        render();
      }
    });
  }
}

function renderQuizFinished(qz) {
  const pct = Math.round((qz.score / qz.questions.length) * 100);
  let emoji = "🌟";
  let verdict = "Блестящий результат! Ты отлично готова к контрольной!";
  if (pct < 55) {
    emoji = "💪";
    verdict = "Хорошее начало! Все трудные вопросы мы уже сложили в «Ошибки» — давай спокойно их дожмём.";
  } else if (pct < 80) {
    emoji = "👏";
    verdict = "Крепкий результат! Осталось повторить пару моментов, и будет твёрдая пятёрка!";
  }

  mainEl.innerHTML = `
    <div class="result-card">
      <div style="font-size:54px;">${emoji}</div>
      <div style="font-size:15px;font-weight:700;color:var(--text-soft);margin-top:6px;">${esc(qz.title)}</div>
      <div class="result-score">${qz.score} из ${qz.questions.length} (${pct}%)</div>
      <p class="hero-desc" style="margin:10px auto 22px;max-width:480px;">${esc(verdict)}</p>

      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
        ${
          qz.wrongIdsThisRun.length > 0
            ? `<button class="btn btn-primary" id="retryWrongNowBtn" type="button">🛠️ Разобрать ошибки этого теста (${qz.wrongIdsThisRun.length})</button>`
            : ""
        }
        <button class="btn btn-soft" id="restartSameQuizBtn" type="button">🔄 Пройти ещё раз</button>
        <button class="btn" id="backToHubBtn" type="button">← К списку тестов</button>
      </div>
    </div>
  `;

  const retryWrongBtn = document.getElementById("retryWrongNowBtn");
  if (retryWrongBtn) {
    retryWrongBtn.addEventListener("click", () => {
      const wrongQs = qz.wrongIdsThisRun.map((id) => QUESTION_MAP[id]).filter(Boolean);
      launchQuizSession({
        title: "🛠️ Разбор ошибок только что пройденного теста",
        questions: shuffle(wrongQs),
        isMistakesMode: true
      });
    });
  }

  document.getElementById("restartSameQuizBtn").addEventListener("click", () => {
    launchQuizSession({
      title: qz.title,
      questions: shuffle(qz.questions),
      topicIdForBest: qz.topicIdForBest,
      isMistakesMode: qz.isMistakesMode
    });
  });

  document.getElementById("backToHubBtn").addEventListener("click", () => {
    state.activeQuiz = null;
    render();
  });
}

// ============================================================================
// MODE 4: MISTAKES ("РАБОТА НАД ОШИБКАМИ")
// ============================================================================
function renderMistakesHub() {
  const mistakeEntries = Object.entries(store.mistakes)
    .filter(([id]) => QUESTION_MAP[id])
    .sort((a, b) => (b[1].lastWrongAt || 0) - (a[1].lastWrongAt || 0));

  if (mistakeEntries.length === 0) {
    mainEl.innerHTML = `
      <div class="result-card">
        <div style="font-size:54px;">🏆</div>
        <h2 style="margin:8px 0;">Список ошибок пуст!</h2>
        <p class="hero-desc" style="margin-bottom:20px;">
          У тебя сейчас нет незакрытых ошибок. Если в любом тесте попадётся каверзный вопрос, он автоматически появится здесь для закрепления!
        </p>
        <button class="btn btn-primary" id="mistakesGoQuizBtn" type="button">🎯 Выбрать тест</button>
      </div>
    `;
    document.getElementById("mistakesGoQuizBtn").addEventListener("click", () => setMode("quiz"));
    return;
  }

  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">🛠️ Работа над ошибками (${mistakeEntries.length})</h1>
        <p class="hero-desc">Чтобы вопрос исчез из этого списка, ответь на него правильно <strong>2 раза подряд</strong>!</p>
      </div>
      <button class="btn btn-primary" id="startMistakesRunBtn" type="button">
        🚀 Тренировать ошибки (${Math.min(mistakeEntries.length, 15)})
      </button>
    </section>

    <div class="list-stack">
      ${mistakeEntries
        .map(([qId, meta]) => {
          const q = QUESTION_MAP[qId];
          const t = TOPIC_MAP[q.topicId];
          return `
            <div class="item-card">
              <div class="date-row">
                <span class="official-tag">${t ? `${esc(t.para)} · ${esc(t.title)}` : ""}</span>
                <span class="extra-tag">Закрепление: ${meta.streak || 0} / 2</span>
              </div>
              <p class="item-main" style="margin-bottom:0;">${esc(q.prompt)}</p>
            </div>
          `;
        })
        .join("")}
    </div>
  `;

  document.getElementById("startMistakesRunBtn").addEventListener("click", () => {
    const qs = shuffle(mistakeEntries.map(([id]) => QUESTION_MAP[id]).filter(Boolean)).slice(0, 15);
    launchQuizSession({
      title: "🛠️ Работа над ошибками",
      questions: qs,
      isMistakesMode: true
    });
  });
}

// Boot application
applyTheme();
rebuildFlashcardsDeck();
render();
