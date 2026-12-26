(function (root) {
const LEVEL_CONFIGS = [
  {
    level: 1,
    name: "迷雾森林",
    monster: "史莱姆斥候",
    icon: "🟢",
    sprite: "slime",
    type: "normal",
    difficulty: "入门",
    description: "初识新词：看英文选出正确中文释义",
  },
  {
    level: 2,
    name: "哥布林营地",
    monster: "哥布林哨兵",
    icon: "👺",
    sprite: "goblin",
    type: "normal",
    difficulty: "简单",
    description: "巩固记忆：继续扩展今日词库（英译中）",
  },
  {
    level: 3,
    name: "石像鬼桥头",
    monster: "暗影守卫",
    icon: "🗿",
    sprite: "gargoyle",
    type: "miniboss",
    difficulty: "小 Boss",
    description: "小 Boss 检验：随机抽取部分单词考察词义与字母补全拼写",
  },
  {
    level: 4,
    name: "风语峡谷",
    monster: "幽灵法师",
    icon: "👻",
    sprite: "ghost",
    type: "normal",
    difficulty: "中等",
    description: "反向提取：根据中文释义选出正确的英文单词",
  },
  {
    level: 5,
    name: "回声洞窟",
    monster: "音波蝙蝠王",
    icon: "🦇",
    sprite: "bat",
    type: "normal",
    difficulty: "进阶",
    description: "听音辨义：聆听单词发音并选出准确释义",
  },
  {
    level: 6,
    name: "熔岩要塞",
    monster: "深渊骑士",
    icon: "🛡️",
    sprite: "knight",
    type: "miniboss",
    difficulty: "小 Boss",
    description: "小 Boss 检验：抽检高难度词与错题的词义与拼写",
  },
  {
    level: 7,
    name: "雷鸣高塔",
    monster: "雷霆魔像",
    icon: "⚡",
    sprite: "golem",
    type: "normal",
    difficulty: "困难",
    description: "拼写试炼：根据中文释义拼写单词（提供首字母提示）",
  },
  {
    level: 8,
    name: "星辰断崖",
    monster: "虚空双头龙",
    icon: "🐉",
    sprite: "dragon",
    type: "normal",
    difficulty: "极难",
    description: "终极备战：听音+释义完成后半程词汇的精准拼写",
  },
  {
    level: 9,
    name: "魔王殿堂",
    monster: "词汇魔王 · 虚空领主",
    icon: "👑",
    sprite: "demonking",
    type: "finalboss",
    difficulty: "最终 Boss",
    description: "终极决战：考验今日全部单词的【词义】与【完整拼写】！",
  },
];

function getDailyWordSlice(allWords, dailyGoal, dayOffset = 0) {
  if (!allWords || allWords.length === 0) return [];
  const start = (dayOffset * dailyGoal) % allWords.length;
  const count = Math.min(dailyGoal, allWords.length);
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push(allWords[(start + i) % allWords.length]);
  }
  return result;
}

function generateLevelQuestions(levelNum, dailyWords, allWordsPool, wrongWordsSet = new Set()) {
  const total = dailyWords.length;
  const half = Math.max(1, Math.ceil(total / 2));
  const firstHalf = dailyWords.slice(0, half);
  const secondHalf = dailyWords.slice(half).length > 0 ? dailyWords.slice(half) : dailyWords;

  const pool = allWordsPool.length >= 4 ? allWordsPool : dailyWords;

  switch (levelNum) {
    case 1:
      return shuffle(firstHalf).map((w) => makeEnToCnQuestion(w, pool));

    case 2:
      return shuffle(secondHalf).map((w) => makeEnToCnQuestion(w, pool));

    case 3: {
      // Mini-Boss 1: sample ~40% of daily words (prioritizing wrong words)
      const sampleCount = Math.max(3, Math.ceil(total * 0.4));
      const sampled = sampleWithPriority(dailyWords, sampleCount, wrongWordsSet);
      const questions = [];
      sampled.forEach((w, idx) => {
        if (idx % 2 === 0) {
          questions.push(makeCnToEnQuestion(w, pool));
        } else {
          questions.push(makePartialSpellingQuestion(w));
        }
      });
      return shuffle(questions);
    }

    case 4:
      return shuffle(firstHalf).map((w) => makeCnToEnQuestion(w, pool));

    case 5:
      return shuffle(secondHalf).map((w) => makeAudioToCnQuestion(w, pool));

    case 6: {
      // Mini-Boss 2: sample ~50% of daily words (prioritizing wrong words), harder mix
      const sampleCount = Math.max(4, Math.ceil(total * 0.5));
      const sampled = sampleWithPriority(dailyWords, sampleCount, wrongWordsSet);
      const questions = [];
      sampled.forEach((w, idx) => {
        if (idx % 3 === 0) {
          questions.push(makeCnToEnQuestion(w, pool));
        } else {
          questions.push(makePartialSpellingQuestion(w));
        }
      });
      return shuffle(questions);
    }

    case 7:
      return shuffle(firstHalf).map((w) => makeFullSpellingQuestion(w, true));

    case 8:
      return shuffle(secondHalf).map((w) => makeFullSpellingQuestion(w, true));

    case 9: {
      // Final Boss: Tests ALL daily words on BOTH meaning and full spelling!
      const meaningQuestions = shuffle(dailyWords).map((w) =>
        Math.random() > 0.5 ? makeEnToCnQuestion(w, pool) : makeCnToEnQuestion(w, pool)
      );
      const spellingQuestions = shuffle(dailyWords).map((w) => makeFullSpellingQuestion(w, false));
      // Wave 1: Meaning check across all words; Wave 2: Full spelling across all words
      return [...meaningQuestions, ...spellingQuestions];
    }

    default:
      return [];
  }
}

function makeEnToCnQuestion(target, pool) {
  const distractors = pickDistractors(target, pool, 3);
  const options = shuffle([target, ...distractors]).map((item) => ({
    label: item.meaning,
    value: item.word.toLowerCase(),
  }));

  return {
    id: `en2cn_${target.word}`,
    type: "choice",
    subtype: "en_to_cn",
    promptTitle: "看词选义",
    promptMain: target.word,
    promptSub: [target.phonetic, target.pos].filter(Boolean).join("  "),
    wordEntry: target,
    options,
    correctValue: target.word.toLowerCase(),
    correctDisplay: target.meaning,
  };
}

function makeCnToEnQuestion(target, pool) {
  const distractors = pickDistractors(target, pool, 3);
  const options = shuffle([target, ...distractors]).map((item) => ({
    label: item.word,
    value: item.word.toLowerCase(),
  }));

  return {
    id: `cn2en_${target.word}`,
    type: "choice",
    subtype: "cn_to_en",
    promptTitle: "看义选词",
    promptMain: target.meaning,
    promptSub: target.pos ? `词性：${target.pos}` : "",
    wordEntry: target,
    options,
    correctValue: target.word.toLowerCase(),
    correctDisplay: target.word,
  };
}

function makeAudioToCnQuestion(target, pool) {
  const distractors = pickDistractors(target, pool, 3);
  const options = shuffle([target, ...distractors]).map((item) => ({
    label: item.meaning,
    value: item.word.toLowerCase(),
  }));

  return {
    id: `audio2cn_${target.word}`,
    type: "choice",
    subtype: "audio_to_cn",
    promptTitle: "听音辨义（点击喇叭播放发音）",
    promptMain: "🔊 聆听单词发音",
    promptSub: target.phonetic ? `音标辅助：${target.phonetic}` : "选出正确的中文释义",
    autoSpeak: true,
    wordEntry: target,
    options,
    correctValue: target.word.toLowerCase(),
    correctDisplay: `${target.word} — ${target.meaning}`,
  };
}

function makePartialSpellingQuestion(target) {
  const masked = maskWord(target.word);
  return {
    id: `partial_${target.word}`,
    type: "spelling",
    subtype: "partial_spelling",
    promptTitle: "补全拼写",
    promptMain: target.meaning,
    promptSub: `${target.pos ? target.pos + " " : ""}${target.phonetic || ""}`.trim(),
    hintPattern: masked,
    wordEntry: target,
    correctValue: target.word.toLowerCase(),
    correctDisplay: target.word,
  };
}

function makeFullSpellingQuestion(target, withFirstLetterHint) {
  const firstLetter = target.word[0] || "";
  const hintPattern = withFirstLetterHint
    ? `${firstLetter} ${"_ ".repeat(Math.max(0, target.word.length - 1)).trim()} (${target.word.length}个字母)`
    : `共 ${target.word.length} 个字母`;

  return {
    id: `spell_${target.word}_${withFirstLetterHint ? "h" : "nh"}`,
    type: "spelling",
    subtype: "full_spelling",
    promptTitle: withFirstLetterHint ? "拼写试炼（含首字母提示）" : "魔王终极拼写",
    promptMain: target.meaning,
    promptSub: `${target.pos ? target.pos + " " : ""}${target.phonetic || ""}`.trim(),
    hintPattern,
    wordEntry: target,
    correctValue: target.word.toLowerCase(),
    correctDisplay: target.word,
  };
}

function maskWord(word) {
  if (word.length <= 2) return word[0] + " _";
  return word
    .split("")
    .map((ch, idx) => {
      if (idx === 0 || idx === word.length - 1 || ch === "-" || ch === " ") return ch;
      return idx % 2 === 1 ? "_" : ch;
    })
    .join(" ");
}

function pickDistractors(target, pool, count) {
  const candidates = pool.filter((w) => w.word.toLowerCase() !== target.word.toLowerCase());
  return shuffle(candidates).slice(0, count);
}

function sampleWithPriority(words, count, wrongWordsSet) {
  const wrong = words.filter((w) => wrongWordsSet.has(w.word.toLowerCase()));
  const rest = words.filter((w) => !wrongWordsSet.has(w.word.toLowerCase()));
  const combined = [...shuffle(wrong), ...shuffle(rest)];
  return combined.slice(0, Math.min(count, words.length));
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateBonusQuestions(count, dailyWords, allWordsPool, wrongWordsSet = new Set()) {
  if (count <= 0) return [];
  const pool = allWordsPool.length >= 4 ? allWordsPool : dailyWords;
  const picked = sampleWithPriority(dailyWords, count, wrongWordsSet);
  const extra = [];
  for (let i = 0; i < count; i++) {
    const w = picked[i % picked.length];
    extra.push(i % 2 === 0 ? makeCnToEnQuestion(w, pool) : makePartialSpellingQuestion(w));
  }
  return extra;
}

root.VocabLevels = {
  LEVEL_CONFIGS,
  getDailyWordSlice,
  generateLevelQuestions,
  generateBonusQuestions,
};
})(window);
