(function (root) {
function buildPixelSvg(grid, palette, size = 84) {
  const rows = grid.length;
  const cols = grid[0].length;
  let rects = "";

  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    for (let x = 0; x < cols; x++) {
      const ch = row[x];
      if (ch === "." || !palette[ch]) continue;
      rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${palette[ch]}" />`;
    }
  }

  return `<svg viewBox="0 0 ${cols} ${rows}" width="${size}" height="${size}" shape-rendering="crispEdges" class="pixel-svg" aria-hidden="true">${rects}</svg>`;
}

const HERO_SPRITE = {
  palette: {
    G: "#fbbf24", // gold plume & trim
    H: "#94a3b8", // helmet / steel
    D: "#475569", // dark steel
    F: "#fde68a", // face / skin
    E: "#0f172a", // eyes / outline
    B: "#3b82f6", // blue armor
    C: "#1d4ed8", // dark blue
    S: "#e2e8f0", // sword blade
    W: "#92400e", // wood / shield rim
  },
  grid: [
    "......GGGG......",
    ".....GGGGGG.....",
    "....HHHHHHHH....",
    "....HDDDDDDH....",
    "....HFFFFFFH....",
    "....HFEFFEFH....",
    "....HHHHHHHH....",
    "..SS..BBBB..WW..",
    "..SS.BBBBBB.WW..",
    "..SS.BBGGBB.WWD.",
    "..GG.CCCCCC.WWD.",
    ".....BBBBBB.WW..",
    ".....BB..BB.....",
    ".....DD..DD.....",
    "....DDD..DDD....",
    "................",
  ],
};

const MONSTER_SPRITES = {
  // Level 1: Slime
  slime: {
    palette: {
      L: "#34d399",
      M: "#10b981",
      D: "#047857",
      W: "#ecfdf5",
      E: "#064e3b",
    },
    grid: [
      "................",
      "................",
      "......MMMM......",
      "....MMLLLLMM....",
      "...MLLLLLLLLM...",
      "..MLLWWLLLLLLM..",
      "..MLLLLLLLLLLM..",
      ".MLLLEELLLEELLM.",
      ".MLLLEELLLEELLM.",
      ".MMMMMMMMMMMMMM.",
      ".MMMMDDDDDDMMMM.",
      ".DDDDDDDDDDDDDD.",
      "..DDDDDDDDDDDD..",
      "................",
      "................",
      "................",
    ],
  },
  // Level 2: Goblin
  goblin: {
    palette: {
      G: "#84cc16",
      D: "#4d7c0f",
      E: "#ef4444",
      B: "#78350f",
      W: "#f8fafc",
      K: "#1e293b",
    },
    grid: [
      "................",
      ".GG..........GG.",
      ".GGG.GGGGGG.GGG.",
      "..GGGGGGGGGGGG..",
      "...GGEEGGEEGG...",
      "...GGGGGGGGGG...",
      "....GGWWWWGG....",
      ".....DDDDDD.....",
      "...BBBBBBBBBB...",
      "..KBBBBBBBBBB...",
      "..K..BBBBBB.....",
      "..K..DDDDDD.....",
      ".....DD..DD.....",
      ".....BB..BB.....",
      "....BBB..BBB....",
      "................",
    ],
  },
  // Level 3: Mini-Boss 1 Gargoyle
  gargoyle: {
    palette: {
      S: "#94a3b8",
      D: "#475569",
      P: "#7e22ce",
      Y: "#f59e0b",
      W: "#e2e8f0",
    },
    grid: [
      ".P............P.",
      ".PP...SSSS...PP.",
      ".PPP.SDDDDS.PPP.",
      ".PPPSDDDDDDSPPP.",
      "..PPSDYDDYDSPP..",
      "..PPSDDDDDDSPP..",
      "...SSSWWWWSSS...",
      "....SSSSSSSS....",
      "...DDDDDDDDDD...",
      "..SDDDDDDDDDDS..",
      "..S..DDDDDD..S..",
      ".....DD..DD.....",
      ".....SS..SS.....",
      "....SSS..SSS....",
      "................",
      "................",
    ],
  },
  // Level 4: Ghost Mage
  ghost: {
    palette: {
      B: "#bae6fd",
      M: "#38bdf8",
      D: "#0369a1",
      E: "#fef08a",
    },
    grid: [
      "......BBBB......",
      "....BBBBBBBB....",
      "...BBBBBBBBBB...",
      "..BBBBBBBBBBBB..",
      "..BBBEBBBBBEBB..",
      "..BBBEBBBBBEBB..",
      "..BBBBBBBBBBBB..",
      "..MMMMMMMMMMMM..",
      "..MMMMMMMMMMMM..",
      "..DDDDDDDDDDDD..",
      "..DDDDDDDDDDDD..",
      "..DD.DDD.DDD.D..",
      "..D...D...D..D..",
      "................",
      "................",
      "................",
    ],
  },
  // Level 5: Sonic Bat
  bat: {
    palette: {
      P: "#a855f7",
      D: "#581c87",
      R: "#ef4444",
      W: "#f8fafc",
    },
    grid: [
      "................",
      "....P......P....",
      ".P..PP....PP..P.",
      ".PP.PPPPPPPP.PP.",
      ".PPPPPRPPPRPPPP.",
      ".PPPPPPPPPPPPPP.",
      ".PPPDDWPPWDDPPP.",
      "..PPDDDDDDDDPP..",
      "..P..DDDDDD..P..",
      ".....DDDDDD.....",
      "......DDDD......",
      "......P..P......",
      "................",
      "................",
      "................",
      "................",
    ],
  },
  // Level 6: Mini-Boss 2 Abyssal Knight
  knight: {
    palette: {
      K: "#1e293b",
      D: "#334155",
      R: "#ef4444",
      O: "#f97316",
      S: "#cbd5e1",
    },
    grid: [
      "..RR........RR..",
      "...RR.KKKK.RR...",
      "...KKKKKKKKKK...",
      "...KKRRRRRRKK...",
      "...KKKKKKKKKK...",
      "....KDDDDDDK....",
      "..SS.KKKKKK.....",
      "..SSKKKKKKKKK...",
      "..SSKKOOKKOOKK..",
      "..RRKKKKKKKKKK..",
      ".....KKKKKK.....",
      ".....DD..DD.....",
      ".....KK..KK.....",
      "....KKK..KKK....",
      "................",
      "................",
    ],
  },
  // Level 7: Thunder Golem
  golem: {
    palette: {
      G: "#64748b",
      D: "#334155",
      Y: "#facc15",
      B: "#38bdf8",
    },
    grid: [
      "....GGGGGGGG....",
      "...GDDDDDDDDG...",
      "...GDBBGGDBBG...",
      "...GDDDDDDDDG...",
      "....GGYYYYGG....",
      "..GGGGGGGGGGGG..",
      ".GDDDDYYYYDDDDG.",
      ".GDDDDDDDDDDDDG.",
      ".GDD.DDDDDD.DDG.",
      ".GG..DDDDDD..GG.",
      ".....DD..DD.....",
      ".....GG..GG.....",
      "....GGG..GGG....",
      "................",
      "................",
      "................",
    ],
  },
  // Level 8: Void Dragon
  dragon: {
    palette: {
      V: "#7c3aed",
      D: "#4c1d95",
      C: "#22d3ee",
      W: "#f8fafc",
    },
    grid: [
      ".C............C.",
      ".VV..VV..VV..VV.",
      ".VVVVVV..VVVVVV.",
      "..VVCCV..VCCVV..",
      "..VVVVVVVVVVVV..",
      "...DDDDDDDDDD...",
      "..VVDDDDDDDDVV..",
      ".VVVDDDDDDDDVVV.",
      ".VV..DDDDDD..VV.",
      ".....DDCCDD.....",
      ".....DD..DD.....",
      "....VVV..VVV....",
      "................",
      "................",
      "................",
      "................",
    ],
  },
  // Level 9: Final Boss Demon King
  demonking: {
    palette: {
      G: "#fbbf24",
      R: "#dc2626",
      D: "#7f1d1d",
      K: "#0f172a",
      Y: "#fef08a",
      P: "#9333ea",
    },
    grid: [
      ".G..G..GG..G..G.",
      "..GGGGGGGGGGGG..",
      "..RRKKKKKKKKRR..",
      "..KKKKKKKKKKKK..",
      "..KKYYKKKKYYKK..",
      "..KKKKKKKKKKKK..",
      "...KRRRRRRRRK...",
      ".PPKKKKKKKKKKPP.",
      ".PPKDDDDDDDDKPP.",
      ".PPKDDGGGGDDKPP.",
      ".PP.KKKKKKKK.PP.",
      "....KKK..KKK....",
      "....RRR..RRR....",
      "...RRRR..RRRR...",
      "................",
      "................",
    ],
  },
};

function getHeroSpriteSvg(size = 84) {
  return buildPixelSvg(HERO_SPRITE.grid, HERO_SPRITE.palette, size);
}

function getMonsterSpriteSvg(spriteKey, size = 84) {
  const spec = MONSTER_SPRITES[spriteKey] || MONSTER_SPRITES.slime;
  return buildPixelSvg(spec.grid, spec.palette, size);
}

root.VocabSprites = { getHeroSpriteSvg, getMonsterSpriteSvg };
})(window);
