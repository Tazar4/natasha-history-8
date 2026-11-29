export const QUIZ_TOPICS = [
  {
    "id": "t_pp_vs_ppc",
    "badge": "Главная тема",
    "color": "teal",
    "emoji": "⚡",
    "title": "Дуэль: Present Perfect vs Present Perfect Continuous",
    "tagline": "Результат и «сколько штук» против длительности и «следов налицо» (потный, устал, вкусно пахнет)"
  },
  {
    "id": "t_traps",
    "badge": "Ловушки на «5+»",
    "color": "rose",
    "emoji": "⚠️",
    "title": "Капканы: Глаголы состояния (Stative) и Gone vs Been",
    "tagline": "Почему НЕЛЬЗЯ сказать have been knowing и чем Sheila has gone отличается от Robin has been"
  },
  {
    "id": "t_questions_neg",
    "badge": "Формулы +/-/?",
    "color": "indigo",
    "emoji": "❓",
    "title": "Вопросы и отрицания в PP и PPC",
    "tagline": "How long vs How much/many, порядок слов в вопросе, yet / never / ever и has vs have"
  },
  {
    "id": "t_mix4",
    "badge": "Как у учителя",
    "color": "amber",
    "emoji": "🎯",
    "title": "Микс всех 4 Present Tenses + двойные скобки",
    "tagline": "Present Simple, Continuous, Perfect и Perfect Continuous вперемешку — точь-в-точь формат карточки!"
  },
  {
    "id": "t_photo_bench",
    "badge": "Разбор с фото",
    "color": "emerald",
    "emoji": "📄",
    "title": "Тренажёр по образцам Spotlight 8 и Вариантов 1–2",
    "tagline": "Все типовые предложения с твоих школьных распечаток и Progress Check с пошаговым разбором"
  }
];

export const GRAMMAR_LESSONS = [
  {
    "id": "l_pp",
    "badge": "Шпаргалка 1",
    "color": "indigo",
    "emoji": "✅",
    "title": "Present Perfect — Важен РЕЗУЛЬТАТ и ОПЫТ",
    "formula": "I / you / we / they HAVE + V3 (ed)   |   he / she / it HAS + V3 (ed)",
    "subtitle": "Действие уже свершилось, а его итог важен прямо сейчас!",
    "blocks": [
      {
        "heading": "📌 Когда ставим ТОЛЬКО Present Perfect (3 железных случая)",
        "points": [
          "1️⃣ Готовый РЕЗУЛЬТАТ сейчас: I have lost my keys (потеряла ключи — и сейчас не могу войти!). I have just finished my project (проект готов!).",
          "2️⃣ КОЛИЧЕСТВО («сколько штук / раз / денег»): She has already written THREE letters today. How much has Helen spent? (Как только видишь точное число или How many / How much — это 100% Present Perfect, а НЕ Continuous!)",
          "3️⃣ ЖИЗНЕННЫЙ ОПЫТ (когда-либо / никогда): Have you ever eaten Thai food? Robin has never been abroad."
        ]
      },
      {
        "heading": "🔑 Слова-маячки (Markers)",
        "points": [
          "already (уже — ставим МЕЖДУ have/has и V3: has already done)",
          "just (только что — МЕЖДУ have/has и V3: have just seen)",
          "yet (ещё не / уже? — ставим В САМОМ КОНЦЕ отрицаний и вопросов: haven't bought ... yet)",
          "ever (когда-либо в вопросах), never (никогда — с ним НЕ ставим not: has never been!)",
          "so far (на данный момент), recently / lately (недавно), today / this week"
        ]
      },
      {
        "heading": "🧱 Как строить (+), (–) и (?)",
        "points": [
          "➕ She HAS written. / They HAVE gone.",
          "➖ She HASN'T (has not) written yet. / We HAVEN'T bought presents yet.",
          "❓ HAS she written? / HAVE you ever eaten...? / How much HAS Helen spent?"
        ]
      }
    ],
    "trap": "После HAVE / HAS нужен именно ТРЕТИЙ столбик неправильного глагола (V3), а не второй! Не went, а GONE; не wrote, а WRITTEN; не saw, а SEEN; не ate, а EATEN!"
  },
  {
    "id": "l_ppc",
    "badge": "Шпаргалка 2",
    "color": "teal",
    "emoji": "⏳",
    "title": "Present Perfect Continuous — Важен ПРОЦЕСС и ДЛИТЕЛЬНОСТЬ",
    "formula": "I / you / we / they HAVE BEEN + V-ing   |   he / she / it HAS BEEN + V-ing",
    "subtitle": "Действие тянется уже какое-то время ИЛИ только что закончилось и оставило яркие следы!",
    "blocks": [
      {
        "heading": "📌 Когда ставим Present Perfect Continuous (2 главных случая)",
        "points": [
          "1️⃣ Действие началось в прошлом и ВСЁ ЕЩЁ ИДЁТ сейчас: Joy has been cleaning the house since 9 o'clock (чистит с 9 утра и до сих пор убирается!). They have been waiting for the bus for twenty minutes.",
          "2️⃣ Действие длилось и только что остановилось, а СЛЕДЫ НАЛИЦО прямо сейчас: You look sweaty! Have you been working out? (ты весь потный — тренировался!). The house smells wonderful! Has Mum been baking a cake? (пахнет пирогом!). He looks tired because he has been working all day."
        ]
      },
      {
        "heading": "🔑 Слова-маячки длительности",
        "points": [
          "for + отрезок времени («в течение»): for two hours, for twenty minutes, for three years",
          "since + точка старта («с какого-то момента»): since 9 o'clock, since Monday, since 2015, since last year",
          "How long ...? (Как долго ...?): How long has Tom been saving to buy a new PC?",
          "all day / all morning / all week (весь день / всё утро), very hard recently"
        ]
      },
      {
        "heading": "🧱 Как строить (+), (–) и (?) — не потеряй словечко BEEN!",
        "points": [
          "➕ He HAS BEEN working. / They HAVE BEEN waiting.",
          "➖ He HASN'T BEEN sleeping well.",
          "❓ HAS Mum BEEN baking? / HAVE you BEEN working out? / How long HAS Tom BEEN saving? (между Has и been в вопросе встаёт подлежащее!)"
        ]
      }
    ],
    "trap": "Самая частая описка на контрольной — забыть слово BEEN (написать has working — ТАК НЕЛЬЗЯ!) или перепутать порядок слов в вопросе: пишем «Has Mum been baking?», а не «Has been Mum baking?»!"
  },
  {
    "id": "l_duel",
    "badge": "Шпаргалка 3",
    "color": "rose",
    "emoji": "⚔️",
    "title": "Алгоритм за 5 секунд: КАК выбрать между PP и PPC?",
    "formula": "Что важнее: ГОТОВЫЙ ИТОГ / ШТУКИ (PP)  или  КАК ДОЛГО / ПОБОЧНЫЙ ЭФФЕКТ (PPC)?",
    "subtitle": "Сравни пары с одним и тем же глаголом — сразу почувствуешь разницу!",
    "blocks": [
      {
        "heading": "🔍 Сравни лицом к лицу",
        "points": [
          "📘 She HAS READ this book. (Она ДОЧИТАЛА книгу — результат!)  ↔  ⏳ She HAS BEEN READING this book for two hours. (Читает уже 2 часа — процесс!)",
          "✉️ She HAS WRITTEN three letters today. (Точное число «3 письма» = PP!)  ↔  ⏳ She HAS BEEN WRITING letters all morning. («Всё утро» = процесс, PPC!)",
          "💰 How MUCH has Helen spent? (Сколько денег = итог, PP!)  ↔  ⏳ How LONG has Tom been saving? (Как долго копит = длительность, PPC!)",
          "🎨 Dad HAS PAINTED the door — don't touch it, it's ready! (Дверь покрашена = PP)  ↔  🎨 Dad's hands are covered in paint — he HAS BEEN PAINTING! (Руки в краске = следы процесса, PPC)"
        ]
      }
    ],
    "trap": "Видишь ЧИСЛО или слова How many / How much / already / just / yet / ever / never → смело ставь Present Perfect (have/has + V3)!"
  },
  {
    "id": "l_traps",
    "badge": "Шпаргалка 4 · ВАЖНО!",
    "color": "amber",
    "emoji": "🪤",
    "title": "Два главных капкана: Stative Verbs и GONE vs BEEN",
    "formula": "Глаголы состояния НИКОГДА не берут -ing!   |   GONE = уехал и ещё там, BEEN = уже вернулся",
    "subtitle": "Именно на этих двух правилах построены хитрые пункты в Варианте 1, Варианте 2 и Spotlight 8!",
    "blocks": [
      {
        "heading": "🚫 Капкан №1: Глаголы состояния (Stative Verbs) — БЕЗ -ing!",
        "points": [
          "Глаголы чувств, мыслей и обладания НЕ употребляются ни в Present Continuous, ни в Present Perfect Continuous: know (знать), be (быть), have (иметь), understand (понимать), want (хотеть), need (нуждаться), like / love / hate, believe (верить), remember (помнить), belong (принадлежать).",
          "Поэтому ДАЖЕ если в предложении стоят How long / for / since, вместо PPC мы ОБЯЗАНЫ поставить обычный Present Perfect!",
          "✅ Правильно (из твоих карточек!): How long HAVE you KNOWN your best friend? (НЕЛЬЗЯ: have you been knowing!)",
          "✅ Правильно: I DON'T UNDERSTAND this rule right now. (НЕЛЬЗЯ: am not understanding!)",
          "Осторожно с глаголами-хамелеонами: He LOOKS tired (выглядит = состояние, Simple), The house SMELLS wonderful (пахнет = состояние, Simple)!"
        ]
      },
      {
        "heading": "✈️ Капкан №2: HAVE GONE TO  vs  HAVE BEEN TO  vs  HAVE BEEN IN",
        "points": [
          "🏃 has GONE to = ушёл/уехал туда и ЕЩЁ НЕ ВЕРНУЛСЯ (он сейчас там или в пути!): Sheila HAS GONE to the bazaar. She'll be back in an hour.",
          "🏅 has BEEN to (или been abroad / been there) = БЫВАЛ там и УЖЕ ВЕРНУЛСЯ (жизненный опыт): Robin HAS NEVER BEEN abroad. Have you ever BEEN to London?",
          "🏠 has BEEN in = НАХОДИТСЯ / ЖИВЁТ там уже сколько-то времени: He HAS BEEN IN Moscow for three days."
        ]
      }
    ],
    "trap": "Запомни супер-проверку: с «I» и «You» почти никогда не говорят «have gone to» (ведь если ты разговариваешь со мной здесь, ты уже вернулся — значит, «have been to»!). А если про 3-е лицо написано «вернётся через час / его нет дома» — это 100% «has gone to»!"
  },
  {
    "id": "l_all4",
    "badge": "Шпаргалка 5",
    "color": "emerald",
    "emoji": "🧭",
    "title": "Все 4 Present Tenses на одной странице (под карточку учителя)",
    "formula": "Simple (V/Vs) · Continuous (am/is/are V-ing) · Perfect (have/has V3) · Perf. Cont. (have/has been V-ing)",
    "subtitle": "Шпаргалка для заданий, где перемешаны сразу все четыре настоящих времени!",
    "blocks": [
      {
        "heading": "1️⃣ Present Simple — V1 / V-s(es)  |  do / does",
        "points": [
          "Регулярные действия и привычки: usually, always, often, every day (My brother usually GETS up at 7. Tom always HELPS...).",
          "Расписания поездов/самолётов/уроков: The train LEAVES at 9:30 every morning.",
          "Законы природы и вечные истины: Water BOILS at 100 degrees Celsius.",
          "Глаголы состояния сейчас: I DON'T UNDERSTAND this rule. He LOOKS tired."
        ]
      },
      {
        "heading": "2️⃣ Present Continuous — am / is / are + V-ing",
        "points": [
          "Прямо в момент речи: now, right now, at the moment, Look!, Listen!",
          "Look! The children ARE PLAYING. Listen! Somebody IS SINGING (осторожно: somebody / everyone / nobody = единственное число IS!).",
          "В вопросах am/is/are скачет вперёд: What ARE you DOING now? — I AM WATCHING TV."
        ]
      },
      {
        "heading": "3️⃣ Двойные скобки в одном номере — смотри на каждую часть отдельно!",
        "points": [
          "Пример 1: Why ARE you CRYING (прямо сейчас плачешь = PC)? — I HAVE LOST my keys (уже потеряла, результат = PP).",
          "Пример 2: He LOOKS tired (сейчас выглядит, состояние = PS) because he HAS BEEN WORKING all day (работал весь день, причина усталости = PPC)."
        ]
      }
    ],
    "trap": "Не забывай окончание -S у he / she / it / water / train / my brother в Present Simple (boils, leaves, gets, looks) и согласование Somebody IS / Children ARE!"
  }
];

export const FLASHCARDS = [
  { "id": "m_01", "deck": "markers", "front": "already / just (в середине предложения)", "back": "Present Perfect (have / has + V3)", "hint": "She has already written 3 letters. I have just finished." },
  { "id": "m_02", "deck": "markers", "front": "yet (в конце отрицаний и вопросов)", "back": "Present Perfect (haven't / hasn't + V3 ... yet)", "hint": "We haven't bought presents yet." },
  { "id": "m_03", "deck": "markers", "front": "ever / never (когда-либо / никогда — опыт)", "back": "Present Perfect (have / has + V3)", "hint": "Have you ever eaten Thai food? Robin has never been abroad." },
  { "id": "m_04", "deck": "markers", "front": "How much ...? / How many ...? / точное число штук", "back": "Present Perfect (have / has + V3)", "hint": "Считаем количество/результат: How much has Helen spent? Three letters today!" },
  { "id": "m_05", "deck": "markers", "front": "for two hours / since 9 o'clock (с глаголом действия)", "back": "Present Perfect Continuous (have / has + been + V-ing)", "hint": "Joy has been cleaning since 9 o'clock." },
  { "id": "m_06", "deck": "markers", "front": "How long ...? + обычный глагол действия (save, wait, rain)", "back": "Present Perfect Continuous (have / has + been + V-ing)", "hint": "How long has Tom been saving to buy a PC?" },
  { "id": "m_07", "deck": "markers", "front": "How long ...? + глагол состояния (know, be, have)", "back": "ТОЛЬКО Present Perfect (have / has + V3)!", "hint": "Ловушка! How long HAVE you KNOWN your best friend?" },
  { "id": "m_08", "deck": "markers", "front": "Видимые следы прямо сейчас (look sweaty / tired / smells good / eyes red)", "back": "Present Perfect Continuous (have / has + been + V-ing)", "hint": "You look sweaty! Have you been working out?" },
  { "id": "m_09", "deck": "markers", "front": "Look! / Listen! / now / at the moment (действие на глазах)", "back": "Present Continuous (am / is / are + V-ing)", "hint": "Listen! Somebody is singing in the next room." },
  { "id": "m_10", "deck": "markers", "front": "usually / always / every day / расписание / закон природы", "back": "Present Simple (V1 / V-s, do / does)", "hint": "The train leaves at 9:30. Water boils at 100°C." },

  { "id": "v_01", "deck": "verbs", "front": "be (быть, находиться)", "back": "be — was/were — BEEN", "hint": "Robin has never BEEN abroad." },
  { "id": "v_02", "deck": "verbs", "front": "go (идти, ехать)", "back": "go — went — GONE", "hint": "Sheila has GONE to the bazaar." },
  { "id": "v_03", "deck": "verbs", "front": "do (делать)", "back": "do — did — DONE", "hint": "I have already DONE my homework." },
  { "id": "v_04", "deck": "verbs", "front": "write (писать)", "back": "write — wrote — WRITTEN (две t!)", "hint": "She has already WRITTEN three letters." },
  { "id": "v_05", "deck": "verbs", "front": "eat (есть, кушать)", "back": "eat — ate — EATEN", "hint": "Have you ever EATEN Thai food?" },
  { "id": "v_06", "deck": "verbs", "front": "see (видеть)", "back": "see — saw — SEEN", "hint": "We haven't SEEN this film yet." },
  { "id": "v_07", "deck": "verbs", "front": "know (знать — stative!)", "back": "know — knew — KNOWN", "hint": "How long have you KNOWN your best friend?" },
  { "id": "v_08", "deck": "verbs", "front": "lose (терять)", "back": "lose — lost — LOST", "hint": "I have LOST my keys." },
  { "id": "v_09", "deck": "verbs", "front": "buy (покупать)", "back": "buy — bought — BOUGHT", "hint": "We haven't BOUGHT presents yet." },
  { "id": "v_10", "deck": "verbs", "front": "spend (тратить / проводить время)", "back": "spend — spent — SPENT", "hint": "How much has Helen SPENT on books?" },
  { "id": "v_11", "deck": "verbs", "front": "read (читать)", "back": "read — read — READ (пишется одинаково!)", "hint": "Произносится [red], но пишется READ!" },
  { "id": "v_12", "deck": "verbs", "front": "leave (уходить, отправляться, оставлять)", "back": "leave — left — LEFT", "hint": "He has just LEFT the office." },
  { "id": "v_13", "deck": "verbs", "front": "break (ломать, разбивать)", "back": "break — broke — BROKEN", "hint": "Someone has BROKEN the window." },
  { "id": "v_14", "deck": "verbs", "front": "take (брать)", "back": "take — took — TAKEN", "hint": "Who has TAKEN my pen?" },
  { "id": "v_15", "deck": "verbs", "front": "make (делать, создавать, печь)", "back": "make — made — MADE", "hint": "Mum has MADE two cakes." },
  { "id": "v_16", "deck": "verbs", "front": "forget (забывать)", "back": "forget — forgot — FORGOTTEN (две t!)", "hint": "I have FORGOTTEN her phone number." },
  { "id": "v_17", "deck": "verbs", "front": "find (находить)", "back": "find — found — FOUND", "hint": "Dad has finally FOUND his glasses." },
  { "id": "v_18", "deck": "verbs", "front": "give (давать)", "back": "give — gave — GIVEN", "hint": "The teacher has GIVEN us a test." },
  { "id": "v_19", "deck": "verbs", "front": "drink (пить)", "back": "drink — drank — DRUNK (через U!)", "hint": "He has DRUNK three cups of coffee today." },
  { "id": "v_20", "deck": "verbs", "front": "swim (плавать) / sing (петь) / begin (начинать)", "back": "swum / sung / begun (везде буква U в V3!)", "hint": "Запомни рифму i → a → u: sing – sang – SUNG!" },
  { "id": "v_21", "deck": "verbs", "front": "choose (выбирать)", "back": "choose — chose — CHOSEN (одна O!)", "hint": "Have you CHOSEN a gift yet?" },
  { "id": "v_22", "deck": "verbs", "front": "pay (платить) / say (сказать)", "back": "paid / said (пишется через -AID, не -ayed!)", "hint": "I have already PAID the bill." },
  { "id": "v_23", "deck": "verbs", "front": "teach (учить кого-то) / catch (ловить)", "back": "taught / caught (-AUGHT)", "hint": "Mr Smith has TAUGHT English for 10 years." },
  { "id": "v_24", "deck": "verbs", "front": "run (бегать) / come (приходить)", "back": "run — ran — RUN  |  come — came — COME (V3 = V1!)", "hint": "В 3-й форме возвращаются к 1-й: has come, has run!" },

  { "id": "tr_01", "deck": "traps", "front": "Уехал в магазин и ЕЩЁ НЕ ВЕРНУЛСЯ (будет через час)", "back": "has GONE to (Sheila has gone to the bazaar)", "hint": "GONE = ушёл и сейчас там." },
  { "id": "tr_02", "deck": "traps", "front": "Съездил / побывал за границей (и сейчас уже дома)", "back": "has BEEN to / has BEEN abroad", "hint": "BEEN = съездил туда-обратно (жизненный опыт)." },
  { "id": "tr_03", "deck": "traps", "front": "Глаголы know, understand, want, need, believe, belong", "back": "Stative Verbs — НИКОГДА не ставятся в -ing!", "hint": "С for/since ставим Present Perfect (have known), а для «сейчас» — Present Simple (don't understand)." },
  { "id": "tr_04", "deck": "traps", "front": "Somebody / Everyone / Nobody в подлежащем", "back": "Грамматически ЕДИНСТВЕННОЕ число → IS / HAS / V-s!", "hint": "Listen! Somebody IS singing. Everyone HAS finished." },
  { "id": "tr_05", "deck": "traps", "front": "He (look) tired because he (work) all day.", "back": "He LOOKS tired because he HAS BEEN WORKING all day.", "hint": "Выглядит сейчас (состояние → Simple) + пахал весь день (причина → PPC)!" },
  { "id": "tr_06", "deck": "traps", "front": "Why you (cry)? — I (lose) my keys.", "back": "Why ARE you CRYING? — I HAVE LOST my keys.", "hint": "Плачет прямо на глазах (PC) + потеряла ключи, итог налицо (PP)!" }
];
