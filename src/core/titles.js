export const TITLE_DEFINITIONS = [
  {
    id: "rookie_adventurer",
    name: "Rookie Adventurer",
    description: "Your journey begins.",
    unlock: () => true,
  },
  {
    id: "explorer",
    name: "Explorer",
    description: "Discover at least 25 unique domains.",
    unlock: (state) => state.totals.uniqueDomains >= 25,
  },
  {
    id: "deep_diver",
    name: "Deep Diver",
    description: "Scroll at least 50,000 px.",
    unlock: (state) => state.totals.scrollPx >= 50000,
  },
  {
    id: "tab_nomad",
    name: "Tab Nomad",
    description: "Complete 250 meaningful visits.",
    unlock: (state) => state.totals.visits >= 250,
  },
  {
    id: "lorekeeper",
    name: "Lorekeeper",
    description: "Complete 40 engaged sessions.",
    unlock: (state) => state.totals.engagedSessions >= 40,
  },
  {
    id: "archive_hunter",
    name: "Archive Hunter",
    description: "Discover 100 domains and complete 80 engaged sessions.",
    unlock: (state) =>
      state.totals.uniqueDomains >= 100 && state.totals.engagedSessions >= 80,
  },
  {
    id: "streakbound",
    name: "Streakbound",
    description: "Maintain a 14-day streak.",
    unlock: (state) => state.totals.streakDays >= 14,
  },
  {
    id: "grand_cartographer",
    name: "Grand Cartographer",
    description: "Discover 200 unique domains.",
    unlock: (state) => state.totals.uniqueDomains >= 200,
  },
  {
    id: "chronicle_sage",
    name: "Chronicle Sage",
    description: "Reach overall level 20.",
    unlock: (state) => state.totals.overallLevel >= 20,
  },
  {
    id: "focus_warden",
    name: "Focus Warden",
    description: "Accumulate 40 active hours.",
    unlock: (state) => state.totals.activeMs >= 40 * 60 * 60 * 1000,
  },
];

const titleMap = new Map(TITLE_DEFINITIONS.map((title) => [title.id, title]));

export function getTitleById(titleId) {
  return titleMap.get(titleId) || null;
}

export function getDominantTrackTitle(state) {
  const trackXp = {
    explorer: state.totals.explorerXp,
    diver: state.totals.diverXp,
    focus: state.totals.focusXp,
  };

  const dominant = Object.entries(trackXp).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (dominant === "explorer" && state.titles.unlocked.includes("explorer")) {
    return "explorer";
  }

  if (dominant === "diver" && state.titles.unlocked.includes("deep_diver")) {
    return "deep_diver";
  }

  if (dominant === "focus" && state.titles.unlocked.includes("lorekeeper")) {
    return "lorekeeper";
  }

  return "rookie_adventurer";
}

export function evaluateTitles(state) {
  const unlockedTitles = new Set(state.titles.unlocked);
  const newlyUnlocked = [];

  for (const title of TITLE_DEFINITIONS) {
    if (unlockedTitles.has(title.id)) {
      continue;
    }

    if (title.unlock(state)) {
      unlockedTitles.add(title.id);
      newlyUnlocked.push(title.id);
    }
  }

  state.titles.unlocked = TITLE_DEFINITIONS
    .map((title) => title.id)
    .filter((titleId) => unlockedTitles.has(titleId));

  if (!state.titles.current || !unlockedTitles.has(state.titles.current)) {
    state.titles.current = "rookie_adventurer";
    state.titles.autoSelect = true;
  }

  if (state.titles.autoSelect) {
    state.titles.current = getDominantTrackTitle(state);
  }

  return newlyUnlocked;
}

export function setCurrentTitle(state, titleId, useAutoSelect = false) {
  if (useAutoSelect) {
    state.titles.autoSelect = true;
    state.titles.current = getDominantTrackTitle(state);
    return true;
  }

  if (!state.titles.unlocked.includes(titleId)) {
    return false;
  }

  state.titles.autoSelect = false;
  state.titles.current = titleId;
  return true;
}
