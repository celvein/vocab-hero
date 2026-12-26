(function (root) {
function parseWordbookText(content, filename = "") {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error("文件内容为空，请检查后重新上传。");
  }

  const lowerName = filename.toLowerCase();
  if (lowerName.endsWith(".json") || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    return parseJsonWordbook(trimmed);
  }

  return parseDelimitedWordbook(trimmed);
}

function parseJsonWordbook(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("JSON 格式解析失败，请确认文件格式正确。");
  }

  const list = Array.isArray(data) ? data : data.words;
  if (!Array.isArray(list)) {
    throw new Error("JSON 词书应为数组，或包含 words 数组字段。");
  }

  return normalizeEntries(
    list.map((item) => ({
      word: String(item.word || item.english || item.term || "").trim(),
      meaning: String(item.meaning || item.chinese || item.definition || item.translation || "").trim(),
      phonetic: String(item.phonetic || item.ipa || "").trim(),
      pos: String(item.pos || item.partOfSpeech || "").trim(),
    }))
  );
}

function parseDelimitedWordbook(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const rawEntries = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const parts = splitLine(line);
    if (parts.length < 2) continue;

    const first = parts[0].toLowerCase();
    // Skip common CSV header rows
    if (i === 0 && (first === "word" || first === "单词" || first === "english")) {
      continue;
    }

    if (parts.length >= 4) {
      rawEntries.push({
        word: parts[0],
        phonetic: parts[1],
        pos: parts[2],
        meaning: parts.slice(3).join("，"),
      });
    } else if (parts.length === 3) {
      rawEntries.push({
        word: parts[0],
        phonetic: parts[1].startsWith("/") || parts[1].startsWith("[") ? parts[1] : "",
        pos: parts[1].startsWith("/") || parts[1].startsWith("[") ? "" : parts[1],
        meaning: parts[2],
      });
    } else {
      rawEntries.push({
        word: parts[0],
        phonetic: "",
        pos: "",
        meaning: parts[1],
      });
    }
  }

  return normalizeEntries(rawEntries);
}

function splitLine(line) {
  // Handle basic CSV quoted fields first
  if (line.includes(",")) {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    if (result.length >= 2) return result;
  }

  if (line.includes("\t")) {
    return line.split("\t").map((s) => s.trim()).filter(Boolean);
  }

  // Fallback for "word - meaning" or "word   meaning"
  const dashMatch = line.match(/^([a-zA-Z\s'-]+?)\s+[-–—:]\s+(.+)$/);
  if (dashMatch) {
    return [dashMatch[1].trim(), dashMatch[2].trim()];
  }

  const spaceMatch = line.match(/^([a-zA-Z'-]+)\s+(.+)$/);
  if (spaceMatch) {
    return [spaceMatch[1].trim(), spaceMatch[2].trim()];
  }

  return [line];
}

function normalizeEntries(entries) {
  const seen = new Set();
  const valid = [];

  for (const item of entries) {
    const word = (item.word || "").trim();
    const meaning = (item.meaning || "").trim();
    if (!word || !meaning) continue;

    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    valid.push({
      word,
      meaning,
      phonetic: item.phonetic || "",
      pos: item.pos || "",
    });
  }

  if (valid.length < 4) {
    throw new Error(`有效单词仅解析出 ${valid.length} 个（至少需要 4 个单词才能生成四选一关卡）。`);
  }

  return valid;
}

function downloadCsvTemplate() {
  const csv = [
    "word,phonetic,pos,meaning",
    'abandon,/əˈbændən/,v.,"放弃，抛弃"',
    'ability,/əˈbɪləti/,n.,"能力，才能"',
    'absorb,/əbˈzɔːrb/,v.,"吸收，吸引"',
    'achieve,/əˈtʃiːv/,v.,"达到，实现"',
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "vocab_hero_template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

root.VocabParser = { parseWordbookText, downloadCsvTemplate };
})(window);
