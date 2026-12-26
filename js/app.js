(function () {
const { parseWordbookText, downloadCsvTemplate } = window.VocabParser;
const { speakWord } = window.VocabAudio;
const {
  LEVEL_CONFIGS,
  getDailyWordSlice,
  generateLevelQuestions,
  generateBonusQuestions,
} = window.VocabLevels;
const { getHeroSpriteSvg, getMonsterSpriteSvg } = window.VocabSprites;

const STORAGE_KEY = "vocab_hero_state_v3";

const BASE_BOOKS = {
  cet4: { name: "大学英语四级 (CET-4)" },
  cet6: { name: "大学英语六级 (CET-6)" },
  ielts: { name: "雅思考试 (IELTS)" },
};

const state = {
  bookId: "", // "cet4" | "cet6" | "ielts" | "custom"
  bookName: "",
  allWords: [],
  dailyGoal: 20,
  dayOffset: 0,
  unlockedLevel: 1,
  levelStars: {}, // { [level]: 1|2|3 }
  wrongWords: [], // array of lowercase words
  heroHp: 10,
  heroMaxHp: 10,
  nextMonsterBonusHp: 0,
};

const battle = {
  levelNum: 1,
  config: null,
  questions: [],
  index: 0,
  heroHp: 10,
  maxHeroHp: 10,
  monsterHp: 10,
  monsterMaxHp: 10,
  bonusHp: 0,
  combo: 0,
  maxCombo: 0,
  correctCount: 0,
  wrongInBattle: [],
  hintCharges: 2,
  healCharges: 1,
  answered: false,
  pactChosen: false,
};

// DOM Elements
const viewSetup = document.getElementById("view-setup");
const viewMap = document.getElementById("view-map");
const viewBattle = document.getElementById("view-battle");
const topbarStats = document.getElementById("topbar-stats");

const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const uploadStatus = document.getElementById("upload-status");
const btnStartAdventure = document.getElementById("btn-start-adventure");

async function init() {
  await loadState();
  bindEvents();

  if (state.allWords.length >= 4) {
    showMapView();
  } else {
    showSetupView();
  }
}

async function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    state.bookId = saved.bookId || "";
    state.bookName = saved.bookName || "";
    state.dailyGoal = saved.dailyGoal || 20;
    state.dayOffset = saved.dayOffset || 0;
    state.unlockedLevel = saved.unlockedLevel || 1;
    state.levelStars = saved.levelStars || {};
    state.wrongWords = saved.wrongWords || [];
    state.heroHp = typeof saved.heroHp === "number" ? saved.heroHp : 10;
    state.heroMaxHp = typeof saved.heroMaxHp === "number" ? saved.heroMaxHp : 10;
    state.nextMonsterBonusHp = typeof saved.nextMonsterBonusHp === "number" ? saved.nextMonsterBonusHp : 0;

    if (state.bookId && BASE_BOOKS[state.bookId] && window.VOCAB_DICTS && window.VOCAB_DICTS[state.bookId]) {
      state.allWords = window.VOCAB_DICTS[state.bookId];
    } else if (state.bookId === "custom" && Array.isArray(saved.customWords)) {
      state.allWords = saved.customWords;
    }
  } catch {
    // Ignore corrupted storage
  }
}

function saveState() {
  const payload = {
    bookId: state.bookId,
    bookName: state.bookName,
    dailyGoal: state.dailyGoal,
    dayOffset: state.dayOffset,
    unlockedLevel: state.unlockedLevel,
    levelStars: state.levelStars,
    wrongWords: state.wrongWords,
    heroHp: state.heroHp,
    heroMaxHp: state.heroMaxHp,
    nextMonsterBonusHp: state.nextMonsterBonusHp,
    customWords: state.bookId === "custom" ? state.allWords : undefined,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

async function selectBaseBook(bookId) {
  const info = BASE_BOOKS[bookId];
  if (!info) return;

  document.querySelectorAll(".book-card").forEach((c) => {
    c.classList.toggle("active", c.dataset.book === bookId);
  });

  try {
    const words = (window.VOCAB_DICTS && window.VOCAB_DICTS[bookId]) || [];
    if (words.length < 4) throw new Error("词库文件加载失败");

    state.bookId = bookId;
    state.bookName = info.name;
    state.allWords = words;
    state.dayOffset = 0;
    state.unlockedLevel = 1;
    state.levelStars = {};
    state.wrongWords = [];
    state.heroHp = 10;
    state.heroMaxHp = 10;
    state.nextMonsterBonusHp = 0;

    showUploadStatus(`✅ 已选择「${info.name}」（共 ${words.length} 个单词）`, "ok");
    btnStartAdventure.disabled = false;
  } catch (err) {
    showUploadStatus(`❌ ${err.message}`, "err");
  }
}

function bindEvents() {
  // Setup events
  dropZone.addEventListener("click", () => fileInput.click());
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    if (e.dataTransfer.files[0]) handleFileUpload(e.dataTransfer.files[0]);
  });

  fileInput.addEventListener("change", (e) => {
    if (e.target.files[0]) handleFileUpload(e.target.files[0]);
  });

  document.querySelectorAll(".book-card").forEach((card) => {
    card.addEventListener("click", () => selectBaseBook(card.dataset.book));
  });

  document.getElementById("btn-download-template").addEventListener("click", downloadCsvTemplate);

  document.querySelectorAll(".goal-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".goal-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.dailyGoal = Number(btn.dataset.goal);
    });
  });

  btnStartAdventure.addEventListener("click", () => {
    saveState();
    showMapView();
  });

  document.getElementById("btn-change-setup").addEventListener("click", () => {
    showSetupView();
  });

  // Map events
  document.getElementById("btn-preview-words").addEventListener("click", openPreviewModal);
  document.getElementById("btn-close-preview").addEventListener("click", () => {
    document.getElementById("modal-preview").classList.add("hidden");
  });
  document.getElementById("btn-wrong-book").addEventListener("click", openWrongBookModal);
  document.getElementById("btn-close-wrong").addEventListener("click", () => {
    document.getElementById("modal-wrong").classList.add("hidden");
  });

  document.getElementById("btn-next-day").addEventListener("click", () => {
    state.dayOffset += 1;
    state.unlockedLevel = 1;
    state.levelStars = {};
    state.wrongWords = [];
    state.heroHp = 10;
    state.heroMaxHp = 10;
    state.nextMonsterBonusHp = 0;
    saveState();
    renderMap();
  });

  // Battle events
  document.getElementById("btn-exit-battle").addEventListener("click", () => {
    if (battle.heroHp < state.heroHp) {
      state.heroHp = Math.max(1, battle.heroHp);
      saveState();
    }
    showMapView();
  });
  document.getElementById("btn-speak").addEventListener("click", () => {
    const q = battle.questions[battle.index];
    if (q) speakWord(q.wordEntry.word);
  });

  document.getElementById("spelling-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (battle.answered) return;
    const input = document.getElementById("spelling-input");
    const val = input.value.trim().toLowerCase();
    if (!val) return;
    submitAnswer(val);
  });

  document.getElementById("btn-next-q").addEventListener("click", nextQuestion);
  document.getElementById("btn-skill-hint").addEventListener("click", useHintSkill);
  document.getElementById("btn-skill-heal").addEventListener("click", useHealSkill);

  // Feedback modal events
  document.getElementById("btn-open-feedback").addEventListener("click", openFeedbackModal);
  document.getElementById("btn-close-feedback").addEventListener("click", () => {
    document.getElementById("modal-feedback").classList.add("hidden");
  });

  let selectedRating = 5;
  document.querySelectorAll("#star-picker .star-pick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedRating = Number(btn.dataset.star);
      document.querySelectorAll("#star-picker .star-pick-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.star) <= selectedRating);
      });
    });
  });

  document.getElementById("feedback-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const content = document.getElementById("feedback-content").value.trim();
    if (!content) return;

    const text = `【词境勇者反馈】评分：${"⭐".repeat(selectedRating)}（${selectedRating}/5）\n建议：${content}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Clipboard fallback ignored if blocked
    }

    document.getElementById("feedback-content").value = "";
    const toast = document.getElementById("feedback-toast");
    toast.classList.remove("hidden");
    setTimeout(() => toast.classList.add("hidden"), 2500);
  });

  // Pact choice buttons
  document.querySelectorAll(".pact-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyPactChoice(btn.dataset.pact, btn));
  });

  // Result modal events
  document.getElementById("btn-result-map").addEventListener("click", () => {
    document.getElementById("modal-result").classList.add("hidden");
    showMapView();
  });
  document.getElementById("btn-result-retry").addEventListener("click", () => {
    document.getElementById("modal-result").classList.add("hidden");
    startBattle(battle.levelNum);
  });
  document.getElementById("btn-result-next").addEventListener("click", () => {
    document.getElementById("modal-result").classList.add("hidden");
    startBattle(Math.min(9, battle.levelNum + 1));
  });

  // Keyboard shortcuts in battle
  document.addEventListener("keydown", (e) => {
    if (viewBattle.classList.contains("hidden")) return;
    if (!document.getElementById("modal-result").classList.contains("hidden")) return;

    const q = battle.questions[battle.index];
    if (!q) return;

    if (battle.answered) {
      if (e.key === "Enter") {
        e.preventDefault();
        nextQuestion();
      }
      return;
    }

    if (q.type === "choice" && ["1", "2", "3", "4"].includes(e.key)) {
      const idx = Number(e.key) - 1;
      const btns = document.querySelectorAll("#options-grid .option-btn");
      if (btns[idx] && !btns[idx].disabled && !btns[idx].classList.contains("eliminated")) {
        btns[idx].click();
      }
    }
  });
}

async function handleFileUpload(file) {
  try {
    const text = await file.text();
    const words = parseWordbookText(text, file.name);
    document.querySelectorAll(".book-card").forEach((c) => c.classList.remove("active"));
    state.bookId = "custom";
    state.bookName = file.name.replace(/\.[^.]+$/, "");
    state.allWords = words;
    state.dayOffset = 0;
    state.unlockedLevel = 1;
    state.levelStars = {};
    state.wrongWords = [];
    state.heroHp = 10;
    state.heroMaxHp = 10;
    state.nextMonsterBonusHp = 0;
    showUploadStatus(`✅ 成功解析自定义词书「${state.bookName}」（共 ${words.length} 个有效单词）`, "ok");
    btnStartAdventure.disabled = false;
  } catch (err) {
    showUploadStatus(`❌ ${err.message}`, "err");
  }
}

function showUploadStatus(msg, type) {
  uploadStatus.textContent = msg;
  uploadStatus.className = `upload-status ${type}`;
  uploadStatus.classList.remove("hidden");
}

function showSetupView() {
  viewSetup.classList.remove("hidden");
  viewMap.classList.add("hidden");
  viewBattle.classList.add("hidden");
  topbarStats.classList.add("hidden");

  document.querySelectorAll(".book-card").forEach((c) => {
    c.classList.toggle("active", c.dataset.book === state.bookId);
  });
  document.querySelectorAll(".goal-btn").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.goal) === state.dailyGoal);
  });

  if (state.allWords.length >= 4) {
    btnStartAdventure.disabled = false;
    showUploadStatus(`当前已加载「${state.bookName}」（${state.allWords.length} 词）`, "ok");
  }
}

function showMapView() {
  viewSetup.classList.add("hidden");
  viewMap.classList.remove("hidden");
  viewBattle.classList.add("hidden");
  topbarStats.classList.remove("hidden");
  renderMap();
}

function renderMap() {
  const dailyWords = getDailyWordSlice(state.allWords, state.dailyGoal, state.dayOffset);
  document.getElementById("stat-book").textContent = `📚 ${state.bookName} (${state.allWords.length}词)`;
  document.getElementById("stat-goal").textContent = `🎯 每日 ${dailyWords.length} 词`;
  document.getElementById("stat-day").textContent = `📅 第 ${state.dayOffset + 1} 天`;
  document.getElementById("stat-hero-hp").textContent = `❤️ ${state.heroHp} / ${state.heroMaxHp}`;
  document.getElementById("wrong-book-count").textContent = state.wrongWords.length;

  const note =
    dailyWords.length < state.dailyGoal
      ? `（词书共 ${state.allWords.length} 词，已按实际词数生成）`
      : "";
  document.getElementById("map-subtitle").textContent =
    `今日目标：${dailyWords.length} 词 ${note} · 第 3、6 关为小 Boss 抽检，第 9 关为最终魔王全量考核`;

  const nextDayBtn = document.getElementById("btn-next-day");
  if (state.levelStars[9]) {
    nextDayBtn.classList.remove("hidden");
  } else {
    nextDayBtn.classList.add("hidden");
  }

  const grid = document.getElementById("levels-grid");
  grid.innerHTML = "";

  LEVEL_CONFIGS.forEach((cfg) => {
    const unlocked = cfg.level <= state.unlockedLevel;
    const stars = state.levelStars[cfg.level] || 0;
    const isCurrent = cfg.level === state.unlockedLevel && !stars;

    const card = document.createElement("div");
    card.className = [
      "level-card",
      cfg.type,
      unlocked ? "unlocked" : "locked",
      stars > 0 ? "cleared" : "",
      isCurrent ? "current" : "",
    ]
      .filter(Boolean)
      .join(" ");

    const starStr = stars > 0 ? "⭐".repeat(stars) : unlocked ? "待挑战" : "🔒 未解锁";

    card.innerHTML = `
      <div class="level-top">
        <span class="level-num-pill">第 ${cfg.level} 关</span>
        <span class="level-diff-pill">${cfg.difficulty}</span>
      </div>
      <div class="level-icon-row">
        <span class="level-icon">${getMonsterSpriteSvg(cfg.sprite, 40)}</span>
        <div>
          <div class="level-name">${cfg.name}</div>
          <div class="level-monster">${cfg.monster}</div>
        </div>
      </div>
      <div class="level-desc">${cfg.description}</div>
      <div class="level-footer">
        <span>${starStr}</span>
        <span>${unlocked ? "点击出战 →" : ""}</span>
      </div>
    `;

    if (unlocked) {
      card.addEventListener("click", () => startBattle(cfg.level));
    }
    grid.appendChild(card);
  });
}

function openPreviewModal() {
  const dailyWords = getDailyWordSlice(state.allWords, state.dailyGoal, state.dayOffset);
  document.getElementById("preview-count").textContent = dailyWords.length;
  const list = document.getElementById("preview-list");
  list.innerHTML = "";

  dailyWords.forEach((w, i) => {
    const row = document.createElement("div");
    row.className = "preview-item";
    row.innerHTML = `
      <div>
        <strong>${i + 1}. ${w.word}</strong>
        <span class="muted">${w.phonetic || ""} ${w.pos || ""}</span>
        <div class="muted">${w.meaning}</div>
      </div>
      <button class="btn btn-ghost btn-sm">🔊</button>
    `;
    row.querySelector("button").addEventListener("click", () => speakWord(w.word));
    list.appendChild(row);
  });

  document.getElementById("modal-preview").classList.remove("hidden");
}

function openWrongBookModal() {
  const list = document.getElementById("wrong-book-list");
  list.innerHTML = "";

  if (state.wrongWords.length === 0) {
    list.innerHTML = `<div class="muted" style="text-align:center;padding:24px;">🎉 暂无错题，继续保持！</div>`;
  } else {
    const wordMap = new Map(state.allWords.map((w) => [w.word.toLowerCase(), w]));
    state.wrongWords.forEach((key, i) => {
      const entry = wordMap.get(key);
      if (!entry) return;
      const row = document.createElement("div");
      row.className = "preview-item";
      row.innerHTML = `
        <div>
          <strong>${i + 1}. ${entry.word}</strong>
          <span class="muted">${entry.phonetic || ""} ${entry.pos || ""}</span>
          <div class="muted">${entry.meaning}</div>
        </div>
        <button class="btn btn-ghost btn-sm">🔊</button>
      `;
      row.querySelector("button").addEventListener("click", () => speakWord(entry.word));
      list.appendChild(row);
    });
  }

  document.getElementById("modal-wrong").classList.remove("hidden");
}

function openFeedbackModal() {
  document.getElementById("modal-feedback").classList.remove("hidden");
}

function startBattle(levelNum) {
  const cfg = LEVEL_CONFIGS.find((c) => c.level === levelNum);
  const dailyWords = getDailyWordSlice(state.allWords, state.dailyGoal, state.dayOffset);
  const wrongSet = new Set(state.wrongWords);
  let questions = generateLevelQuestions(levelNum, dailyWords, state.allWords, wrongSet);

  const bonusHp = state.nextMonsterBonusHp || 0;
  if (bonusHp > 0) {
    const extra = generateBonusQuestions(bonusHp, dailyWords, state.allWords, wrongSet);
    questions = [...questions, ...extra];
    state.nextMonsterBonusHp = 0;
    saveState();
  }

  battle.levelNum = levelNum;
  battle.config = cfg;
  battle.questions = questions;
  battle.index = 0;
  battle.maxHeroHp = state.heroMaxHp;
  battle.heroHp = state.heroHp > 0 ? state.heroHp : state.heroMaxHp;
  battle.bonusHp = bonusHp;
  battle.monsterMaxHp = questions.length;
  battle.monsterHp = battle.monsterMaxHp;
  battle.combo = 0;
  battle.maxCombo = 0;
  battle.correctCount = 0;
  battle.wrongInBattle = [];
  battle.hintCharges = cfg.type === "normal" ? 2 : 3;
  battle.healCharges = 1;
  battle.answered = false;
  battle.pactChosen = false;

  viewMap.classList.add("hidden");
  viewBattle.classList.remove("hidden");

  document.getElementById("battle-level-badge").textContent = `第 ${levelNum} 关`;
  document.getElementById("battle-level-name").textContent = cfg.name;
  document.getElementById("monster-name").textContent = cfg.monster;
  document.getElementById("hero-sprite-wrap").innerHTML = getHeroSpriteSvg(92);
  document.getElementById("monster-sprite-wrap").innerHTML = getMonsterSpriteSvg(cfg.sprite, 92);

  const bonusTag = document.getElementById("monster-bonus-tag");
  if (bonusHp > 0) {
    bonusTag.textContent = `+${bonusHp} 血量`;
    bonusTag.classList.remove("hidden");
  } else {
    bonusTag.classList.add("hidden");
  }

  const bossTag = document.getElementById("monster-boss-tag");
  if (cfg.type === "miniboss" || cfg.type === "finalboss") {
    bossTag.textContent = cfg.type === "finalboss" ? "FINAL BOSS" : "MINI BOSS";
    bossTag.classList.remove("hidden");
  } else {
    bossTag.classList.add("hidden");
  }

  updateCombatHud();
  renderQuestion();
}

function updateCombatHud() {
  const heroPct = Math.max(0, Math.round((battle.heroHp / battle.maxHeroHp) * 100));
  document.getElementById("hero-hp-fill").style.width = `${heroPct}%`;
  document.getElementById("hero-hp-text").textContent = `HP ${battle.heroHp} / ${battle.maxHeroHp}`;
  document.getElementById("stat-hero-hp").textContent = `❤️ ${battle.heroHp} / ${battle.maxHeroHp}`;

  const comboBadge = document.getElementById("combo-badge");
  if (battle.combo >= 2) {
    comboBadge.textContent = `🔥 连击 x${battle.combo}`;
    comboBadge.classList.remove("hidden");
  } else {
    comboBadge.classList.add("hidden");
  }

  const pct = Math.max(0, Math.round((battle.monsterHp / battle.monsterMaxHp) * 100));
  document.getElementById("monster-hp-fill").style.width = `${pct}%`;
  document.getElementById("monster-hp-text").textContent = `HP ${battle.monsterHp} / ${battle.monsterMaxHp}`;

  document.getElementById("hint-charges").textContent = battle.hintCharges;
  document.getElementById("heal-charges").textContent = battle.healCharges;
  document.getElementById("btn-skill-hint").disabled = battle.hintCharges <= 0 || battle.answered;
  document.getElementById("btn-skill-heal").disabled = battle.healCharges <= 0 || battle.heroHp >= battle.maxHeroHp;
}

function renderQuestion() {
  const q = battle.questions[battle.index];
  battle.answered = false;

  document.getElementById("battle-progress").textContent = `${battle.index + 1} / ${battle.questions.length}`;
  document.getElementById("q-type-tag").textContent = q.promptTitle;
  document.getElementById("q-main").textContent = q.promptMain;
  document.getElementById("q-sub").textContent = q.promptSub || "";

  const hintEl = document.getElementById("q-hint-pattern");
  if (q.hintPattern) {
    hintEl.textContent = q.hintPattern;
    hintEl.classList.remove("hidden");
  } else {
    hintEl.classList.add("hidden");
  }

  const optionsGrid = document.getElementById("options-grid");
  const spellingForm = document.getElementById("spelling-form");
  const feedbackBox = document.getElementById("feedback-box");
  feedbackBox.classList.add("hidden");

  if (q.type === "choice") {
    spellingForm.classList.add("hidden");
    optionsGrid.classList.remove("hidden");
    optionsGrid.innerHTML = "";

    q.options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.className = "option-btn";
      btn.dataset.value = opt.value;
      btn.innerHTML = `<span class="keycap">${i + 1}</span><span>${opt.label}</span>`;
      btn.addEventListener("click", () => submitAnswer(opt.value, btn));
      optionsGrid.appendChild(btn);
    });
  } else {
    optionsGrid.classList.add("hidden");
    spellingForm.classList.remove("hidden");
    const input = document.getElementById("spelling-input");
    input.value = "";
    input.disabled = false;
    setTimeout(() => input.focus(), 50);
  }

  if (q.autoSpeak) {
    speakWord(q.wordEntry.word);
  }

  updateCombatHud();
}

function submitAnswer(userValue, clickedBtn = null) {
  if (battle.answered) return;
  battle.answered = true;

  const q = battle.questions[battle.index];
  const isCorrect = userValue === q.correctValue;

  if (q.type === "choice") {
    document.querySelectorAll("#options-grid .option-btn").forEach((btn) => {
      btn.disabled = true;
      if (btn.dataset.value === q.correctValue) {
        btn.classList.add("correct");
      } else if (btn === clickedBtn && !isCorrect) {
        btn.classList.add("wrong");
      }
    });
  } else {
    document.getElementById("spelling-input").disabled = true;
  }

  const feedbackBox = document.getElementById("feedback-box");
  const feedbackText = document.getElementById("feedback-text");

  if (isCorrect) {
    battle.correctCount += 1;
    battle.combo += 1;
    battle.maxCombo = Math.max(battle.maxCombo, battle.combo);

    const dmg = 1;
    battle.monsterHp = Math.max(0, battle.monsterHp - dmg);
    let comboNote = "";
    if (battle.combo > 0 && battle.combo % 3 === 0 && battle.hintCharges < 3) {
      battle.hintCharges += 1;
      comboNote = " · 洞察+1!";
    }
    triggerCombatAnimation("hero-attacks", `-${dmg}${comboNote}`, "#10b981");

    feedbackBox.className = "feedback-box ok";
    feedbackText.textContent = `⚔️ 命中！${q.wordEntry.word} — ${q.wordEntry.meaning}`;
  } else {
    battle.combo = 0;
    battle.heroHp = Math.max(0, battle.heroHp - 1);
    battle.wrongInBattle.push(q.wordEntry);
    if (!state.wrongWords.includes(q.wordEntry.word.toLowerCase())) {
      state.wrongWords.push(q.wordEntry.word.toLowerCase());
      saveState();
    }
    triggerCombatAnimation("monster-attacks", "-1 HP", "#ef4444");

    feedbackBox.className = "feedback-box err";
    feedbackText.textContent = `💥 答错了！正确答案：${q.correctDisplay}`;
  }

  speakWord(q.wordEntry.word);
  feedbackBox.classList.remove("hidden");
  updateCombatHud();
}

function nextQuestion() {
  if (battle.heroHp <= 0) {
    finishBattle(false);
    return;
  }

  battle.index += 1;
  if (battle.index >= battle.questions.length || battle.monsterHp <= 0) {
    finishBattle(true);
    return;
  }

  renderQuestion();
}

function useHintSkill() {
  if (battle.hintCharges <= 0 || battle.answered) return;
  const q = battle.questions[battle.index];
  battle.hintCharges -= 1;

  if (q.type === "choice") {
    const wrongBtns = Array.from(document.querySelectorAll("#options-grid .option-btn")).filter(
      (b) => b.dataset.value !== q.correctValue && !b.classList.contains("eliminated")
    );
    wrongBtns.slice(0, 2).forEach((b) => b.classList.add("eliminated"));
  } else {
    const word = q.wordEntry.word;
    const hintEl = document.getElementById("q-hint-pattern");
    hintEl.textContent = `提示：${word.slice(0, Math.min(3, word.length))}... (${word.length}个字母)`;
    hintEl.classList.remove("hidden");
  }
  updateCombatHud();
}

function useHealSkill() {
  if (battle.healCharges <= 0 || battle.heroHp >= battle.maxHeroHp) return;
  battle.healCharges -= 1;
  battle.heroHp = Math.min(battle.maxHeroHp, battle.heroHp + 1);
  triggerHitFloat("hero", "+1 HP", "#10b981");
  updateCombatHud();
}

function triggerCombatAnimation(mode, text, color) {
  const heroWrap = document.getElementById("hero-sprite-wrap");
  const monsterWrap = document.getElementById("monster-sprite-wrap");
  const clashFx = document.getElementById("arena-clash-fx");

  heroWrap.classList.remove("lunge-right", "shake");
  monsterWrap.classList.remove("lunge-left", "shake");
  clashFx.classList.remove("show");
  void heroWrap.offsetWidth;

  if (mode === "hero-attacks") {
    heroWrap.classList.add("lunge-right");
    monsterWrap.classList.add("shake");
    clashFx.textContent = "⚔️";
    clashFx.classList.add("show");
    triggerHitFloat("monster", text, color);
  } else {
    monsterWrap.classList.add("lunge-left");
    heroWrap.classList.add("shake");
    clashFx.textContent = "💥";
    clashFx.classList.add("show");
    triggerHitFloat("hero", text, color);
  }
}

function triggerHitFloat(target, text, color) {
  const floatEl = document.getElementById(`${target}-dmg-float`);
  floatEl.textContent = text;
  floatEl.style.color = color;
  floatEl.classList.remove("show");
  void floatEl.offsetWidth;
  floatEl.classList.add("show");
}

function applyPactChoice(pactType, clickedBtn) {
  if (battle.pactChosen) return;
  battle.pactChosen = true;

  document.querySelectorAll(".pact-btn").forEach((b) => {
    b.classList.toggle("selected", b === clickedBtn);
    b.disabled = true;
  });

  if (pactType === "heal1") {
    state.heroHp = Math.min(state.heroMaxHp, battle.heroHp + 1);
    state.nextMonsterBonusHp = 0;
  } else if (pactType === "boost2") {
    state.heroMaxHp += 2;
    state.heroHp = battle.heroHp + 2;
    state.nextMonsterBonusHp = 2;
  } else if (pactType === "boost3") {
    state.heroMaxHp += 3;
    state.heroHp = battle.heroHp + 3;
    state.nextMonsterBonusHp = 3;
  }

  saveState();
  document.getElementById("stat-hero-hp").textContent = `❤️ ${state.heroHp} / ${state.heroMaxHp}`;
  document.getElementById("btn-result-map").disabled = false;
  document.getElementById("btn-result-next").disabled = false;
}

function finishBattle(victory) {
  const answeredTotal = battle.correctCount + battle.wrongInBattle.length;
  const total = Math.max(1, answeredTotal);
  const accuracy = Math.round((battle.correctCount / total) * 100);
  const wasAlreadyCleared = Boolean(state.levelStars[battle.levelNum]);

  let stars = 0;
  if (victory) {
    stars = accuracy >= 90 && battle.heroHp >= battle.maxHeroHp - 2 ? 3 : accuracy >= 75 ? 2 : 1;
    state.levelStars[battle.levelNum] = Math.max(state.levelStars[battle.levelNum] || 0, stars);
    state.heroHp = battle.heroHp;
    if (battle.levelNum >= state.unlockedLevel && battle.levelNum < 9) {
      state.unlockedLevel = battle.levelNum + 1;
    }
    saveState();
  } else {
    state.heroHp = state.heroMaxHp;
    saveState();
  }

  document.getElementById("result-icon").textContent = victory ? (battle.levelNum === 9 ? "👑" : "🏆") : "💀";
  document.getElementById("result-title").textContent = victory
    ? battle.levelNum === 9
      ? "恭喜通关！你击败了词汇魔王！"
      : `第 ${battle.levelNum} 关胜利！`
    : "勇者力竭倒下了…";
  document.getElementById("result-stars").textContent = victory ? "⭐".repeat(stars) : "💔 挑战失败（已恢复满血）";
  document.getElementById("result-summary").textContent = `正确率 ${accuracy}%（${battle.correctCount}/${total}）· 最高连击 ${battle.maxCombo} · 剩余生命 ${battle.heroHp}/${battle.maxHeroHp}`;

  const pactSection = document.getElementById("result-pact-section");
  const mapBtn = document.getElementById("btn-result-map");
  const nextBtn = document.getElementById("btn-result-next");

  document.querySelectorAll(".pact-btn").forEach((b) => {
    b.classList.remove("selected");
    b.disabled = false;
  });

  if (victory && battle.levelNum < 9 && !wasAlreadyCleared) {
    pactSection.classList.remove("hidden");
    mapBtn.disabled = true;
    nextBtn.disabled = true;
    nextBtn.classList.remove("hidden");
  } else {
    pactSection.classList.add("hidden");
    mapBtn.disabled = false;
    nextBtn.disabled = false;
    if (victory && battle.levelNum < 9) {
      nextBtn.classList.remove("hidden");
    } else {
      nextBtn.classList.add("hidden");
    }
  }

  const wrongSection = document.getElementById("result-wrong-section");
  const wrongList = document.getElementById("result-wrong-list");
  if (battle.wrongInBattle.length > 0) {
    wrongSection.classList.remove("hidden");
    wrongList.innerHTML = battle.wrongInBattle
      .map((w) => `<div>• <strong>${w.word}</strong> — ${w.meaning}</div>`)
      .join("");
  } else {
    wrongSection.classList.add("hidden");
  }

  document.getElementById("modal-result").classList.remove("hidden");
}

init();
})();
