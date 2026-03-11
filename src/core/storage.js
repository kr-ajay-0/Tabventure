import {
  DATA_VERSION,
  DEFAULT_SETTINGS,
  MAX_DAILY_ENTRIES,
  STORAGE_KEY,
} from "./constants.js";
import { refreshLevelSnapshots } from "./progression.js";
import { evaluateTitles } from "./titles.js";

let cachedState = null;
let operationQueue = Promise.resolve();

const LEGACY_V1_SETTINGS = {
  visitCooldownMs: 45000,
  minVisitActiveMs: 10000,
  minVisitInteractions: 2,
  minVisitScrollPx: 120,
  engagedSessionMinActiveMs: 90000,
  engagedSessionMinInteractions: 6,
  engagedSessionMinScrollPx: 900,
  dailyMeaningfulActiveMs: 5 * 60 * 1000,
  dailyMeaningfulInteractions: 10,
};

function clone(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }

  return JSON.parse(JSON.stringify(value));
}

function createDefaultDaily() {
  return {
    visits: 0,
    uniqueDomains: 0,
    scrollPx: 0,
    activeMs: 0,
    engagedSessions: 0,
    interactions: 0,
    xp: 0,
    isMeaningful: false,
  };
}

export function createDefaultState() {
  const nowIso = new Date().toISOString();

  const defaultState = {
    version: DATA_VERSION,
    createdAt: nowIso,
    updatedAt: nowIso,
    totals: {
      visits: 0,
      uniqueDomains: 0,
      scrollPx: 0,
      activeMs: 0,
      engagedSessions: 0,
      xp: 0,
      explorerXp: 0,
      diverXp: 0,
      focusXp: 0,
      overallLevel: 1,
      explorerLevel: 1,
      diverLevel: 1,
      focusLevel: 1,
      streakDays: 0,
      longestStreak: 0,
      activeDays: 0,
      lastMeaningfulDate: null,
    },
    levels: {
      overall: {
        level: 1,
        currentLevelXp: 0,
        nextLevelXp: 120,
        progress: 0,
      },
      explorer: {
        level: 1,
        currentLevelXp: 0,
        nextLevelXp: 80,
        progress: 0,
      },
      diver: {
        level: 1,
        currentLevelXp: 0,
        nextLevelXp: 80,
        progress: 0,
      },
      focus: {
        level: 1,
        currentLevelXp: 0,
        nextLevelXp: 80,
        progress: 0,
      },
    },
    progress: {
      scrollMilestones: 0,
      focusMilestones: 0,
    },
    daily: {},
    domains: {},
    achievements: {
      unlocked: {},
      recent: [],
    },
    titles: {
      unlocked: ["rookie_adventurer"],
      current: "rookie_adventurer",
      autoSelect: true,
    },
    settings: {
      ...DEFAULT_SETTINGS,
    },
  };

  refreshLevelSnapshots(defaultState);
  evaluateTitles(defaultState);

  return defaultState;
}

function deepMerge(defaultValue, storedValue) {
  if (Array.isArray(defaultValue)) {
    return Array.isArray(storedValue) ? storedValue : clone(defaultValue);
  }

  if (
    defaultValue &&
    typeof defaultValue === "object" &&
    !Array.isArray(defaultValue)
  ) {
    const merged = { ...defaultValue };
    if (storedValue && typeof storedValue === "object") {
      for (const [key, value] of Object.entries(storedValue)) {
        if (Object.prototype.hasOwnProperty.call(defaultValue, key)) {
          merged[key] = deepMerge(defaultValue[key], value);
        } else {
          merged[key] = value;
        }
      }
    }

    return merged;
  }

  return storedValue !== undefined ? storedValue : defaultValue;
}

function sanitizeState(state) {
  const previousVersion = Number(state.version) || 1;
  const nowIso = new Date().toISOString();
  state.version = DATA_VERSION;
  state.createdAt = state.createdAt || nowIso;
  state.updatedAt = nowIso;

  if (!state.daily || typeof state.daily !== "object") {
    state.daily = {};
  }

  if (!state.domains || typeof state.domains !== "object") {
    state.domains = {};
  }

  if (!state.achievements || typeof state.achievements !== "object") {
    state.achievements = { unlocked: {}, recent: [] };
  }

  if (!state.achievements.unlocked || typeof state.achievements.unlocked !== "object") {
    state.achievements.unlocked = {};
  }

  if (!Array.isArray(state.achievements.recent)) {
    state.achievements.recent = [];
  }

  if (!state.settings || typeof state.settings !== "object") {
    state.settings = { ...DEFAULT_SETTINGS };
  } else {
    state.settings = {
      ...DEFAULT_SETTINGS,
      ...state.settings,
    };
  }

  if (previousVersion < 2) {
    for (const [key, legacyValue] of Object.entries(LEGACY_V1_SETTINGS)) {
      if (state.settings[key] === legacyValue) {
        state.settings[key] = DEFAULT_SETTINGS[key];
      }
    }
  }

  if (!state.titles || typeof state.titles !== "object") {
    state.titles = {
      unlocked: ["rookie_adventurer"],
      current: "rookie_adventurer",
      autoSelect: true,
    };
  }

  if (!Array.isArray(state.titles.unlocked)) {
    state.titles.unlocked = ["rookie_adventurer"];
  }

  if (!state.progress || typeof state.progress !== "object") {
    state.progress = {
      scrollMilestones: 0,
      focusMilestones: 0,
    };
  }

  state.progress.scrollMilestones = Math.max(0, Number(state.progress.scrollMilestones) || 0);
  state.progress.focusMilestones = Math.max(0, Number(state.progress.focusMilestones) || 0);

  for (const [dateKey, daySummary] of Object.entries(state.daily)) {
    state.daily[dateKey] = {
      ...createDefaultDaily(),
      ...daySummary,
    };
  }

  const sortedDailyKeys = Object.keys(state.daily).sort();
  if (sortedDailyKeys.length > MAX_DAILY_ENTRIES) {
    const keysToDelete = sortedDailyKeys.slice(0, sortedDailyKeys.length - MAX_DAILY_ENTRIES);
    for (const key of keysToDelete) {
      delete state.daily[key];
    }
  }

  state.totals.uniqueDomains = Object.keys(state.domains).length;
  refreshLevelSnapshots(state);
  evaluateTitles(state);

  return state;
}

async function readStoredState() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return stored[STORAGE_KEY] || null;
}

export async function saveState(state) {
  await chrome.storage.local.set({
    [STORAGE_KEY]: state,
  });

  cachedState = state;
  return state;
}

export async function loadState(forceRefresh = false) {
  if (cachedState && !forceRefresh) {
    return cachedState;
  }

  const storedState = await readStoredState();
  let state;

  if (!storedState) {
    state = createDefaultState();
    await saveState(state);
    return state;
  }

  const merged = deepMerge(createDefaultState(), storedState);
  state = sanitizeState(merged);
  await saveState(state);

  return state;
}

export function withState(mutator) {
  const run = operationQueue.then(async () => {
    const state = await loadState();
    const result = await mutator(state);
    state.updatedAt = new Date().toISOString();
    sanitizeState(state);
    await saveState(state);

    return {
      state,
      result,
    };
  });

  operationQueue = run.then(
    () => undefined,
    () => undefined,
  );

  return run;
}

export async function getStateSnapshot() {
  const state = await loadState();
  return clone(state);
}

export async function resetProgressState() {
  const { state } = await withState((currentState) => {
    const preservedSettings = {
      ...DEFAULT_SETTINGS,
      ...currentState.settings,
    };

    const freshState = createDefaultState();
    freshState.settings = preservedSettings;

    for (const key of Object.keys(currentState)) {
      delete currentState[key];
    }

    Object.assign(currentState, freshState);

    return null;
  });

  return clone(state);
}

export async function importProgressState(payload) {
  const run = operationQueue.then(async () => {
    if (!payload || typeof payload !== "object") {
      throw new Error("Invalid import payload.");
    }

    const candidateState =
      payload.format === "tabventure-backup" && payload.state && typeof payload.state === "object"
        ? payload.state
        : payload;

    if (!candidateState || typeof candidateState !== "object") {
      throw new Error("Backup file does not contain a valid state object.");
    }

    const merged = deepMerge(createDefaultState(), candidateState);
    const state = sanitizeState(merged);
    await saveState(state);

    return clone(state);
  });

  operationQueue = run.then(
    () => undefined,
    () => undefined,
  );

  return run;
}
