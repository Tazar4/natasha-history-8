import { QUIZ_TOPICS, GRAMMAR_LESSONS, FLASHCARDS } from "../data/lessons.js";
import { QUESTIONS_PP_PPC } from "../data/questions_pp_ppc.js";
import { QUESTIONS_MIX4 } from "../data/questions_mix4.js";

const ALL_QUESTIONS = [...QUESTIONS_PP_PPC, ...QUESTIONS_MIX4];
const TOPIC_MAP = Object.fromEntries(QUIZ_TOPICS.map((t) => [t.id, t]));
const QUESTION_MAP = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));

const STORAGE_KEY = "natasha_english8_v1";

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

function formatEnglishPrompt(str) {
  const safe = esc(str);
  return safe
    .replace(/_{3,}/g, '<span class="eng-blank">___</span>')
    .replace(/\(([^)]+)\)/g, '<span class="eng-verb">($1)</span>');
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
  "🎯 Brilliant, Наташа! Абсолютно верно!",
  "✨ Точно в цель! Отличное чувство времени!",
  "🌟 Супер! На контрольной за такой пункт — чистый плюс!",
  "👏 Правильно! Ты отлично видишь слова-маячки!",
  "🔥 Класс! Ловушка пройдена без единой помарки!"
];

function randomPraise() {
  return PRAISE_LINES[Math.floor(Math.random() * PRAISE_LINES.length)];
}

const state = {
  mode: "rules", // "rules" | "cards" | "quiz" | "mistakes"
  openLessonId: null,

  cardsDeckFilter: "all", // "all" | "markers" | "verbs" | "traps"
  cardsOnlyUnlearned: false,
  cardsReverse: false,
  cardsDeck: [],
  cardsIndex: 0,
  cardsFlipped: false,

  activeQuiz: null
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
  const count = Object.keys(store.mistakes).filter((id) => QUESTION_MAP[id]).length;
  if (count > 0) {
    mistakesBadgeEl.textContent = String(count);
    mistakesBadgeEl.classList.remove("hidden");
  } else {
    mistakesBadgeEl.classList.add("hidden");
  }
}

function setMode(mode) {
  state.mode = mode;
  state.openLessonId = null;
  state.activeQuiz = null;

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === mode);
  });

  if (mode === "cards") rebuildFlashcardsDeck();
  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
}

document.querySelectorAll(".nav-tab").forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mode));
});

document.getElementById("brandHomeBtn").addEventListener("click", () => setMode("rules"));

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
  const learnedCards = FLASHCARDS.filter((c) => store.knownCards[c.id]).length;
  const solvedQuestions = Object.keys(store.answeredRight).filter((id) => QUESTION_MAP[id]).length;
  const mistakeCount = Object.keys(store.mistakes).filter((id) => QUESTION_MAP[id]).length;

  settingsModalBody.innerHTML = `
    <div class="list-stack">
      <div class="item-card">
        <div class="item-main">📊 Прогресс Наташи по английскому</div>
        <p class="item-hint" style="border:none;padding-top:4px;">
          • Выучено карточек (маркеры и V3): <strong>${learnedCards} из ${FLASHCARDS.length}</strong><br>
          • Решено тренировочных заданий: <strong>${solvedQuestions} из ${ALL_QUESTIONS.length}</strong><br>
          • В «Работе над ошибками»: <strong>${mistakeCount}</strong>
        </p>
      </div>
      <button class="btn btn-warn" id="resetProgressBtn" type="button">🗑️ Сбросить прогресс по английскому</button>
      <div id="resetConfirmArea" class="hidden" style="text-align:center;padding-top:6px;">
        <p style="margin:0 0 10px;font-weight:700;color:var(--err-text);">Очистить статистику по английскому?</p>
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
    store = { theme: t, knownCards: {}, topicBest: {}, answeredRight: {}, mistakes: {} };
    saveStore();
    settingsModal.classList.add("hidden");
    render();
  });
}

function render() {
  updateMistakesBadge();
  if (state.mode === "rules") {
    if (state.openLessonId) renderLessonDetail(state.openLessonId);
    else renderRulesOverview();
  } else if (state.mode === "cards") {
    renderFlashcards();
  } else if (state.mode === "quiz") {
    if (state.activeQuiz) renderActiveQuiz();
    else renderQuizHub();
  } else if (state.mode === "mistakes") {
    if (state.activeQuiz) renderActiveQuiz();
    else renderMistakesHub();
  }
}

// ============================================================================
// MODE 1: GRAMMAR CHEAT-SHEETS
// ============================================================================
function renderRulesOverview() {
  const solvedQuestions = Object.keys(store.answeredRight).filter((id) => QUESTION_MAP[id]).length;
  const learnedCards = FLASHCARDS.filter((c) => store.knownCards[c.id]).length;

  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">🇬🇧 Готовимся к завтрашней контрольной!</h1>
        <p class="hero-desc">Present Perfect vs Present Perfect Continuous + все ловушки Spotlight 8 и карточек учителя.</p>
      </div>
      <div class="hero-metrics">
        <div class="metric-pill">
          <div class="metric-val">${learnedCards} / ${FLASHCARDS.length}</div>
          <div class="metric-lbl">карточек V3 и маркеров</div>
        </div>
        <div class="metric-pill">
          <div class="metric-val">${solvedQuestions} / ${ALL_QUESTIONS.length}</div>
          <div class="metric-lbl">заданий взято</div>
        </div>
      </div>
    </section>

    <div class="launch-grid" style="margin-bottom:24px;">
      <button class="launch-card featured" id="quickStartExamBtn" type="button">
        <div>
          <h3 class="launch-title">🚀 Сразу начать репетицию контрольной (20 заданий)</h3>
          <p class="launch-sub">Смешанный тест как завтра на уроке — с пошаговым разбором и переводом каждого предложения!</p>
        </div>
        <span style="font-weight:800;">Поехали →</span>
      </button>
    </div>

    <h2 class="chapter-title" style="margin:0 0 12px;">📚 5 быстрых шпаргалок перед тестом</h2>
    <div class="topics-grid">
      ${GRAMMAR_LESSONS.map(
        (l) => `
        <button class="topic-card" data-open-lesson="${esc(l.id)}" type="button">
          <div>
            <div class="topic-card-top">
              <span class="chapter-pill ${esc(l.color)}">${esc(l.emoji)} ${esc(l.badge)}</span>
            </div>
            <h3 class="topic-card-title">${esc(l.title)}</h3>
            <p class="topic-card-tagline">${esc(l.subtitle)}</p>
          </div>
          <div class="topic-card-meta">
            <span>Формулы + живые примеры + капкан</span>
            <span style="color:var(--primary);font-weight:800;">Открыть →</span>
          </div>
        </button>
      `
      ).join("")}
    </div>
  `;

  document.getElementById("quickStartExamBtn").addEventListener("click", () => {
    setMode("quiz");
    startExamSimulation();
  });

  mainEl.querySelectorAll("[data-open-lesson]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.openLessonId = btn.dataset.openLesson;
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });
}

function renderLessonDetail(lessonId) {
  const lesson = GRAMMAR_LESSONS.find((l) => l.id === lessonId);
  if (!lesson) {
    state.openLessonId = null;
    return renderRulesOverview();
  }

  mainEl.innerHTML = `
    <div class="back-bar">
      <button class="btn" id="backToRulesBtn" type="button">← Все 5 шпаргалок</button>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button class="btn btn-soft" id="goCardsFromRuleBtn" type="button">🃏 Повторить V3 и маркеры</button>
        <button class="btn btn-primary" id="goQuizFromRuleBtn" type="button">🎯 Перейти к практике</button>
      </div>
    </div>

    <div class="detail-hero">
      <span class="chapter-pill ${esc(lesson.color)}">${esc(lesson.emoji)} ${esc(lesson.badge)}</span>
      <h1 class="detail-title">${esc(lesson.title)}</h1>
      <p class="hero-desc">${esc(lesson.subtitle)}</p>
      <div class="formula-banner">${esc(lesson.formula)}</div>
    </div>

    <div class="list-stack">
      ${lesson.blocks
        .map(
          (b) => `
        <div class="item-card">
          <h3 class="summary-block-title">${esc(b.heading)}</h3>
          <ul class="summary-points">
            ${b.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}
          </ul>
        </div>
      `
        )
        .join("")}
    </div>

    <div class="trap-box">⚠️ <strong>Главный капкан на контрольной:</strong> ${esc(lesson.trap)}</div>
  `;

  document.getElementById("backToRulesBtn").addEventListener("click", () => {
    state.openLessonId = null;
    render();
  });
  document.getElementById("goCardsFromRuleBtn").addEventListener("click", () => setMode("cards"));
  document.getElementById("goQuizFromRuleBtn").addEventListener("click", () => setMode("quiz"));
}

// ============================================================================
// MODE 2: FLASHCARDS (MARKERS, IRREGULAR VERBS V3, TRAPS)
// ============================================================================
function rebuildFlashcardsDeck(doShuffle = false) {
  let pool = FLASHCARDS.filter((c) => {
    if (state.cardsDeckFilter !== "all" && c.deck !== state.cardsDeckFilter) return false;
    if (state.cardsOnlyUnlearned && store.knownCards[c.id]) return false;
    return true;
  });
  if (doShuffle) pool = shuffle(pool);
  state.cardsDeck = pool;
  state.cardsIndex = 0;
  state.cardsFlipped = false;
}

function renderFlashcards() {
  const deck = state.cardsDeck;
  const card = deck[state.cardsIndex] || null;

  let stageHTML = "";
  if (!card) {
    stageHTML = `
      <div class="result-card">
        <div style="font-size:48px;">🎉</div>
        <h2 style="margin:8px 0;">Все карточки в этой колоде выучены!</h2>
        <p class="hero-desc" style="margin-bottom:18px;">Супер! Теперь можно проверить себя в интерактивном тренажёре.</p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button class="btn" id="showAllCardsBtn" type="button">Показать выученные тоже</button>
          <button class="btn btn-primary" id="cardsGoQuizBtn" type="button">🎯 К тренажёру</button>
        </div>
      </div>
    `;
  } else {
    const isKnown = Boolean(store.knownCards[card.id]);
    const frontText = state.cardsReverse ? card.back : card.front;
    const backText = state.cardsReverse ? card.front : card.back;
    const deckLabel =
      card.deck === "markers" ? "🔑 Слово-маячок" : card.deck === "verbs" ? "⚡ Неправильный глагол (V3)" : "🪤 Капкан";

    stageHTML = `
      <div class="flashcard-stage">
        <div class="flashcard-counter">
          Карточка ${state.cardsIndex + 1} из ${deck.length}
          ${isKnown ? " · ✅ Знаю" : ""}
        </div>

        <div class="flashcard-box ${state.cardsFlipped ? "flipped" : ""}" id="flashcardBox" role="button" tabindex="0">
          <div class="fc-top-meta">
            <span>${deckLabel}</span>
            <span>${state.cardsFlipped ? "Ответ" : "Вопрос"}</span>
          </div>

          ${
            !state.cardsFlipped
              ? `
                <div class="fc-front-label">${esc(frontText)}</div>
                <div class="fc-tap-hint">👆 Нажми на карточку, чтобы проверить себя</div>
              `
              : `
                <div class="fc-back-def">${esc(backText)}</div>
                ${card.hint ? `<div class="fc-back-simple">💬 ${esc(card.hint)}</div>` : ""}
                <div class="fc-tap-hint">👆 Нажми ещё раз, чтобы перевернуть обратно</div>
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
        <button class="filter-pill ${state.cardsDeckFilter === "all" ? "active" : ""}" data-cdeck="all" type="button">Все (${FLASHCARDS.length})</button>
        <button class="filter-pill ${state.cardsDeckFilter === "markers" ? "active" : ""}" data-cdeck="markers" type="button">🔑 Маячки</button>
        <button class="filter-pill ${state.cardsDeckFilter === "verbs" ? "active" : ""}" data-cdeck="verbs" type="button">⚡ Глаголы V3</button>
        <button class="filter-pill ${state.cardsDeckFilter === "traps" ? "active" : ""}" data-cdeck="traps" type="button">🪤 Капканы</button>
      </div>

      <div class="pill-group">
        <button class="filter-pill ${state.cardsReverse ? "active" : ""}" id="toggleReverseBtn" type="button">⇄ Наоборот</button>
        <button class="filter-pill ${state.cardsOnlyUnlearned ? "active" : ""}" id="toggleUnlearnedBtn" type="button">🎯 Только невыученные</button>
      </div>
    </div>

    ${stageHTML}
  `;

  mainEl.querySelectorAll("[data-cdeck]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cardsDeckFilter = btn.dataset.cdeck;
      rebuildFlashcardsDeck();
      render();
    });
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
      advanceCard();
    });
    document.getElementById("fcRepeatBtn").addEventListener("click", () => {
      delete store.knownCards[card.id];
      saveStore();
      advanceCard();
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

function advanceCard() {
  if (state.cardsOnlyUnlearned) {
    const prev = state.cardsIndex;
    rebuildFlashcardsDeck();
    if (state.cardsDeck.length > 0) state.cardsIndex = Math.min(prev, state.cardsDeck.length - 1);
  } else if (state.cardsIndex < state.cardsDeck.length - 1) {
    state.cardsIndex += 1;
  } else {
    state.cardsIndex = 0;
  }
  state.cardsFlipped = false;
  render();
}

// ============================================================================
// MODE 3: QUIZ HUB & INTERACTIVE GRAMMAR RUNNER
// ============================================================================
function startExamSimulation() {
  const picked = [];
  for (const t of QUIZ_TOPICS) {
    const pool = shuffle(ALL_QUESTIONS.filter((q) => q.topicId === t.id));
    picked.push(...pool.slice(0, 4));
  }
  launchQuizSession({
    title: "🏆 Генеральная репетиция завтрашней контрольной (20 заданий)",
    questions: shuffle(picked)
  });
}

function renderQuizHub() {
  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">🎯 Практика: Раскрой скобки без единой ошибки</h1>
        <p class="hero-desc">После <strong>любого</strong> ответа сразу высвечивается перевод, формула и простое объяснение «почему так»!</p>
      </div>
    </section>

    <div class="launch-grid">
      <button class="launch-card featured" id="hubStartExamBtn" type="button">
        <div>
          <h3 class="launch-title">🏆 Генеральная репетиция контрольной</h3>
          <p class="launch-sub">20 заданий по всем типам ловушек: PP vs PPC, Stative Verbs, gone/been и 4 Present Tenses</p>
        </div>
        <span style="font-weight:800;">Начать репетицию →</span>
      </button>

      <button class="launch-card" id="hubStartBricksBtn" type="button">
        <div>
          <h3 class="launch-title">🧱 Собери форму по словам</h3>
          <p class="launch-sub">15 заданий-конструкторов: собери have/has + been + V-ing или V3 тапами (супер для письма!)</p>
        </div>
        <span style="color:var(--primary);font-weight:800;">Тренировать сборку →</span>
      </button>
    </div>

    <h2 class="chapter-title" style="margin:20px 0 12px;">📌 Тренировка по разделам</h2>
    <div class="topics-grid">
      ${QUIZ_TOPICS.map((t) => {
        const best = store.topicBest[t.id];
        const isMastered = best && best.total > 0 && best.score / best.total >= 0.8;
        const count = ALL_QUESTIONS.filter((q) => q.topicId === t.id).length;
        return `
          <button class="topic-card ${isMastered ? "mastered" : ""}" data-start-topic="${esc(t.id)}" type="button">
            <div>
              <div class="topic-card-top">
                <span class="chapter-pill ${esc(t.color)}">${esc(t.emoji)} ${esc(t.badge)}</span>
                <span class="topic-score-badge ${isMastered ? "good" : ""}">
                  ${best ? `Лучший: ${best.score}/${best.total}` : `${count} заданий`}
                </span>
              </div>
              <h3 class="topic-card-title">${esc(t.title)}</h3>
              <p class="topic-card-tagline">${esc(t.tagline)}</p>
            </div>
            <div class="topic-card-meta">
              <span>${count} заданий с разбором</span>
              <span style="color:var(--primary);font-weight:800;">Старт →</span>
            </div>
          </button>
        `;
      }).join("")}
    </div>
  `;

  document.getElementById("hubStartExamBtn").addEventListener("click", startExamSimulation);

  document.getElementById("hubStartBricksBtn").addEventListener("click", () => {
    const pool = shuffle(ALL_QUESTIONS.filter((q) => q.type === "word_builder"));
    launchQuizSession({
      title: "🧱 Собери грамматическую форму по кирпичикам",
      questions: pool.slice(0, 15)
    });
  });

  mainEl.querySelectorAll("[data-start-topic]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tid = btn.dataset.startTopic;
      const t = TOPIC_MAP[tid];
      const pool = shuffle(ALL_QUESTIONS.filter((q) => q.topicId === tid));
      launchQuizSession({
        title: `${t.emoji} ${t.title}`,
        questions: pool,
        topicIdForBest: tid
      });
    });
  });
}

function prepareQuestionRuntime(q) {
  if (q.type === "single_choice") {
    const shuffledOptions = shuffle(
      q.options.map((text, idx) => ({ text, isCorrect: idx === q.answerIndex }))
    );
    return { shuffledOptions, pickedIdx: null };
  }
  if (q.type === "word_builder") {
    const allWords = shuffle([...q.targetWords, ...(q.distractors || [])]);
    return {
      bankWords: allWords,
      pickedIndices: [] // indices into bankWords
    };
  }
  if (q.type === "true_false") {
    return { pickedBool: null };
  }
  if (q.type === "match_pairs") {
    return {
      leftItems: q.pairs.map((p, idx) => ({ pairId: idx, text: p.left })),
      rightItems: shuffle(q.pairs.map((p, idx) => ({ pairId: idx, text: p.right }))),
      selectedLeftIdx: null,
      links: {}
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

function recordOutcome(q, isCorrect) {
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
        qz.mistakeGraduatedMsg = "🏅 Ура! Ты ответила на этот хитрый пункт 2 раза подряд — он убран из ошибок!";
      } else {
        qz.mistakeGraduatedMsg = "👍 1 из 2! Ещё один верный ответ в следующий раз, и ошибка закроется.";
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
    const exp = document.getElementById("explanationBox");
    if (exp) exp.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

function typeLabel(type) {
  switch (type) {
    case "single_choice": return "Раскрой скобки (1 из 4)";
    case "word_builder": return "Собери форму по словам";
    case "true_false": return "Верно или ошибка?";
    case "match_pairs": return "Соедини 4 пары";
    default: return "Задание";
  }
}

function buildSolutionHTML(q) {
  if (q.type === "single_choice") {
    return `<div class="exp-correct-solution">✅ <strong>Правильный ответ:</strong> <code style="font-size:16.5px;font-weight:800;">${esc(q.options[q.answerIndex])}</code> <span class="official-tag" style="margin-left:6px;">${esc(q.tenseTag || "")}</span></div>`;
  }
  if (q.type === "word_builder") {
    return `<div class="exp-correct-solution">✅ <strong>Правильная форма:</strong> <code style="font-size:16.5px;font-weight:800;">${esc(q.targetWords.join(" "))}</code> <span class="official-tag" style="margin-left:6px;">${esc(q.tenseTag || "")}</span></div>`;
  }
  if (q.type === "true_false") {
    return `<div class="exp-correct-solution">✅ <strong>Вердикт:</strong> ${
      q.answer ? "Предложение построено ВЕРНО" : "В предложении ГРАММАТИЧЕСКАЯ ОШИБКА (ловушка!)"
    } <span class="official-tag" style="margin-left:6px;">${esc(q.tenseTag || "")}</span></div>`;
  }
  if (q.type === "match_pairs") {
    return `
      <div class="exp-correct-solution">
        <strong>✅ Верные пары:</strong>
        <ul style="margin:6px 0 0;padding-left:18px;">
          ${q.pairs.map((p) => `<li><strong>${esc(p.left)}</strong> → ${esc(p.right)}</li>`).join("")}
        </ul>
      </div>
    `;
  }
  return "";
}

function renderActiveQuiz() {
  const qz = state.activeQuiz;
  if (qz.finished) return renderQuizFinished(qz);

  const q = qz.questions[qz.index];
  const topic = TOPIC_MAP[q.topicId];
  const pct = Math.round(((qz.index + (qz.answered ? 1 : 0)) / qz.questions.length) * 100);
  const rt = qz.runtime;

  let interactionHTML = "";

  if (q.type === "single_choice") {
    const letters = ["A", "B", "C", "D"];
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
                <span class="opt-letter">${letters[idx]}</span>
                <span>${esc(opt.text)}</span>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  } else if (q.type === "word_builder") {
    const pickedWords = rt.pickedIndices.map((bIdx) => rt.bankWords[bIdx]);
    let slotCls = "";
    if (qz.answered) {
      slotCls = qz.isCurrentCorrect ? "correct" : "wrong";
    }
    interactionHTML = `
      <p class="helper-note">👆 Нажимай на слова снизу по порядку, чтобы собрать точную форму для пропуска (нажми на слово в рамке, чтобы убрать его).</p>
      <div class="wb-answer-slot ${slotCls}">
        ${
          pickedWords.length === 0
            ? `<span class="wb-placeholder">Собери форму глагола здесь...</span>`
            : rt.pickedIndices
                .map(
                  (bIdx, slotPos) => `
                  <button class="word-chip in-slot" data-remove-slot="${slotPos}" type="button" ${qz.answered ? "disabled" : ""}>
                    ${esc(rt.bankWords[bIdx])}
                  </button>
                `
                )
                .join("")
        }
      </div>
      <div class="wb-bank">
        ${rt.bankWords
          .map((word, bIdx) => {
            const isUsed = rt.pickedIndices.includes(bIdx);
            return `
              <button class="word-chip ${isUsed ? "used" : ""}" data-bank-idx="${bIdx}" type="button" ${qz.answered || isUsed ? "disabled" : ""}>
                ${esc(word)}
              </button>
            `;
          })
          .join("")}
      </div>
      ${
        !qz.answered
          ? `
            <div class="submit-bar">
              <button class="btn" id="clearWbBtn" type="button" ${pickedWords.length === 0 ? "disabled" : ""}>Сбросить</button>
              <button class="btn btn-primary" id="submitWbBtn" type="button" ${pickedWords.length === 0 ? "disabled" : ""}>
                Проверить форму ✓
              </button>
            </div>
          `
          : ""
      }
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
          ✅ Верно (без ошибок)
        </button>
        <button class="tf-btn ${falseCls}" data-pick-tf="false" type="button" ${qz.answered ? "disabled" : ""}>
          ❌ Ошибка / Ловушка!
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
      <p class="helper-note">👆 Нажми карточку слева, затем подходящее продолжение справа.</p>
      <div class="pairs-grid">
        <div class="pairs-col">
          ${rt.leftItems
            .map((item, lIdx) => {
              const hasLink = rt.links[lIdx] !== undefined;
              let cls = "";
              if (qz.answered) {
                const rIdx = rt.links[lIdx];
                cls = rIdx !== undefined && rt.rightItems[rIdx].pairId === item.pairId ? "correct" : "wrong";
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
                cls = rt.leftItems[lIdx].pairId === item.pairId ? "correct" : "wrong";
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
  }

  const isLast = qz.index >= qz.questions.length - 1;
  const explanationHTML = qz.answered
    ? `
      <div class="explanation-box ${qz.isCurrentCorrect ? "is-correct" : "is-wrong"}" id="explanationBox">
        <h3 class="exp-status ${qz.isCurrentCorrect ? "ok" : "err"}">
          ${qz.isCurrentCorrect ? esc(qz.praiseText || randomPraise()) : "💡 Почти! Давай разберём по шагам:"}
        </h3>
        ${buildSolutionHTML(q)}
        ${
          q.translation
            ? `<div class="translation-line">🇷🇺 <strong>Смысл на русском:</strong> ${esc(q.translation)}</div>`
            : ""
        }
        <p class="exp-text">${esc(q.explanation)}</p>
        ${q.memoryHook ? `<div class="exp-hook">🧠 <strong>Правило-выручалка:</strong> ${esc(q.memoryHook)}</div>` : ""}
        ${
          qz.mistakeGraduatedMsg
            ? `<p style="font-size:15px;font-weight:700;color:var(--ok-text);margin:0 0 12px;">${esc(qz.mistakeGraduatedMsg)}</p>`
            : ""
        }
        <button class="btn btn-primary next-q-btn" id="nextQuestionBtn" type="button">
          ${isLast ? "Посмотреть результат 🏆" : "Понятно, дальше →"}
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
            Задание ${qz.index + 1} из ${qz.questions.length} · Верно: ${qz.score}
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
          ${topic ? `<span class="q-badge">${esc(topic.emoji)} ${esc(topic.badge)}</span>` : ""}
          <span class="q-badge">${esc(typeLabel(q.type))}</span>
        </div>

        <h2 class="q-prompt">${formatEnglishPrompt(q.prompt)}</h2>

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
    if (q.type === "single_choice") {
      mainEl.querySelectorAll("[data-pick-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.pickOpt);
          rt.pickedIdx = idx;
          qz.praiseText = randomPraise();
          recordOutcome(q, Boolean(rt.shuffledOptions[idx]?.isCorrect));
        });
      });
    } else if (q.type === "word_builder") {
      mainEl.querySelectorAll("[data-bank-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const bIdx = Number(btn.dataset.bankIdx);
          if (!rt.pickedIndices.includes(bIdx)) {
            rt.pickedIndices.push(bIdx);
            render();
          }
        });
      });

      mainEl.querySelectorAll("[data-remove-slot]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pos = Number(btn.dataset.removeSlot);
          rt.pickedIndices.splice(pos, 1);
          render();
        });
      });

      const clearWb = document.getElementById("clearWbBtn");
      if (clearWb) {
        clearWb.addEventListener("click", () => {
          rt.pickedIndices = [];
          render();
        });
      }

      const subWb = document.getElementById("submitWbBtn");
      if (subWb) {
        subWb.addEventListener("click", () => {
          const assembled = rt.pickedIndices.map((i) => rt.bankWords[i]).join(" ");
          const target = q.targetWords.join(" ");
          qz.praiseText = randomPraise();
          recordOutcome(q, assembled === target);
        });
      }
    } else if (q.type === "true_false") {
      mainEl.querySelectorAll("[data-pick-tf]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.dataset.pickTf === "true";
          rt.pickedBool = val;
          qz.praiseText = randomPraise();
          recordOutcome(q, val === q.answer);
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

      const clearP = document.getElementById("clearPairsBtn");
      if (clearP) {
        clearP.addEventListener("click", () => {
          rt.links = {};
          rt.selectedLeftIdx = null;
          render();
        });
      }

      const subP = document.getElementById("submitPairsBtn");
      if (subP) {
        subP.addEventListener("click", () => {
          const allRight = rt.leftItems.every((lItem, lIdx) => {
            const rIdx = rt.links[lIdx];
            return rIdx !== undefined && rt.rightItems[rIdx].pairId === lItem.pairId;
          });
          qz.praiseText = randomPraise();
          recordOutcome(q, allRight);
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
            store.topicBest[qz.topicIdForBest] = { score: qz.score, total: qz.questions.length };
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
  const emoji = pct >= 80 ? "🌟" : pct >= 55 ? "👏" : "💪";
  const verdict =
    pct >= 80
      ? "Great job! Ты отлично различаешь Present Perfect и Continuous — завтра всё напишешь уверенно!"
      : "Хорошая тренировка! Давай разберём вопросы, где попались капканы, чтобы завтра на уроке щёлкать их как орешки.";

  mainEl.innerHTML = `
    <div class="result-card">
      <div style="font-size:54px;">${emoji}</div>
      <div style="font-size:15px;font-weight:700;color:var(--text-soft);margin-top:6px;">${esc(qz.title)}</div>
      <div class="result-score">${qz.score} из ${qz.questions.length} (${pct}%)</div>
      <p class="hero-desc" style="margin:10px auto 22px;max-width:500px;">${esc(verdict)}</p>

      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
        ${
          qz.wrongIdsThisRun.length > 0
            ? `<button class="btn btn-primary" id="retryWrongNowBtn" type="button">🛠️ Отработать ошибки этого теста (${qz.wrongIdsThisRun.length})</button>`
            : ""
        }
        <button class="btn btn-soft" id="restartQuizBtn" type="button">🔄 Ещё раз</button>
        <button class="btn" id="backQuizHubBtn" type="button">← К разделам</button>
      </div>
    </div>
  `;

  const retryBtn = document.getElementById("retryWrongNowBtn");
  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      const wrongQs = qz.wrongIdsThisRun.map((id) => QUESTION_MAP[id]).filter(Boolean);
      launchQuizSession({
        title: "🛠️ Отработка ошибок",
        questions: shuffle(wrongQs),
        isMistakesMode: true
      });
    });
  }

  document.getElementById("restartQuizBtn").addEventListener("click", () => {
    launchQuizSession({
      title: qz.title,
      questions: shuffle(qz.questions),
      topicIdForBest: qz.topicIdForBest,
      isMistakesMode: qz.isMistakesMode
    });
  });

  document.getElementById("backQuizHubBtn").addEventListener("click", () => {
    state.activeQuiz = null;
    render();
  });
}

// ============================================================================
// MODE 4: MISTAKES
// ============================================================================
function renderMistakesHub() {
  const entries = Object.entries(store.mistakes)
    .filter(([id]) => QUESTION_MAP[id])
    .sort((a, b) => (b[1].lastWrongAt || 0) - (a[1].lastWrongAt || 0));

  if (entries.length === 0) {
    mainEl.innerHTML = `
      <div class="result-card">
        <div style="font-size:54px;">🏆</div>
        <h2 style="margin:8px 0;">Ошибок нет!</h2>
        <p class="hero-desc" style="margin-bottom:20px;">Все капканы закрыты. Попробуй генеральную репетицию контрольной!</p>
        <button class="btn btn-primary" id="mistakesGoQuizBtn" type="button">🎯 К тренажёру</button>
      </div>
    `;
    document.getElementById("mistakesGoQuizBtn").addEventListener("click", () => setMode("quiz"));
    return;
  }

  mainEl.innerHTML = `
    <section class="hero-card">
      <div>
        <h1 class="hero-greeting">🛠️ Работа над ошибками (${entries.length})</h1>
        <p class="hero-desc">Ответь правильно <strong>2 раза подряд</strong> на каждое предложение, чтобы закрепить правило на автомате!</p>
      </div>
      <button class="btn btn-primary" id="startMistakesBtn" type="button">
        🚀 Тренировать ошибки (${Math.min(entries.length, 15)})
      </button>
    </section>

    <div class="list-stack">
      ${entries
        .map(([qId, meta]) => {
          const q = QUESTION_MAP[qId];
          const t = TOPIC_MAP[q.topicId];
          return `
            <div class="item-card">
              <div class="date-row">
                <span class="official-tag">${t ? `${esc(t.emoji)} ${esc(t.badge)}` : ""}</span>
                <span class="extra-tag">Закрепление: ${meta.streak || 0} / 2</span>
              </div>
              <p class="item-main" style="margin-bottom:0;">${formatEnglishPrompt(q.prompt)}</p>
            </div>
          `;
        })
        .join("")}
    </div>
  `;

  document.getElementById("startMistakesBtn").addEventListener("click", () => {
    const qs = shuffle(entries.map(([id]) => QUESTION_MAP[id]).filter(Boolean)).slice(0, 15);
    launchQuizSession({
      title: "🛠️ Работа над ошибками",
      questions: qs,
      isMistakesMode: true
    });
  });
}

applyTheme();
rebuildFlashcardsDeck();
render();
