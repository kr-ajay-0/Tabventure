import { LEVELING, MILESTONES, XP_REWARDS } from "./constants.js";
import { isConsecutiveDay } from "./utils.js";

function xpRequiredForLevel(level, base, growth) {
  const safeLevel = Math.max(1, level);
  return Math.floor(base * Math.pow(growth, safeLevel - 1));
}

function calculateProgress(totalXp, base, growth) {
  let level = 1;
  let spentXp = 0;
  let xpForNext = xpRequiredForLevel(level, base, growth);

  while (totalXp >= spentXp + xpForNext) {
    spentXp += xpForNext;
    level += 1;
    xpForNext = xpRequiredForLevel(level, base, growth);
  }

  const currentLevelXp = totalXp - spentXp;
  const progress = xpForNext > 0 ? (currentLevelXp / xpForNext) * 100 : 0;

  return {
    level,
    currentLevelXp,
    nextLevelXp: xpForNext,
    progress,
  };
}

export function ensureDailySummary(state, dateKey) {
  if (!state.daily[dateKey]) {
    state.daily[dateKey] = {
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

  return state.daily[dateKey];
}

export function awardXp(state, reward, daySummary) {
  if (!reward) {
    return;
  }

  const overall = reward.overall || 0;
  const explorer = reward.explorer || 0;
  const diver = reward.diver || 0;
  const focus = reward.focus || 0;

  state.totals.xp += overall;
  state.totals.explorerXp += explorer;
  state.totals.diverXp += diver;
  state.totals.focusXp += focus;

  if (daySummary) {
    daySummary.xp += overall;
  }

  refreshLevelSnapshots(state);
}

export function refreshLevelSnapshots(state) {
  state.levels = {
    overall: calculateProgress(
      state.totals.xp,
      LEVELING.overallBase,
      LEVELING.overallGrowth,
    ),
    explorer: calculateProgress(
      state.totals.explorerXp,
      LEVELING.trackBase,
      LEVELING.trackGrowth,
    ),
    diver: calculateProgress(
      state.totals.diverXp,
      LEVELING.trackBase,
      LEVELING.trackGrowth,
    ),
    focus: calculateProgress(
      state.totals.focusXp,
      LEVELING.trackBase,
      LEVELING.trackGrowth,
    ),
  };

  state.totals.overallLevel = state.levels.overall.level;
  state.totals.explorerLevel = state.levels.explorer.level;
  state.totals.diverLevel = state.levels.diver.level;
  state.totals.focusLevel = state.levels.focus.level;
}

export function applyMilestoneXp(state, daySummary) {
  const scrollMilestonesReached = Math.floor(state.totals.scrollPx / MILESTONES.scrollPx);
  while (state.progress.scrollMilestones < scrollMilestonesReached) {
    state.progress.scrollMilestones += 1;
    awardXp(state, XP_REWARDS.scrollMilestone, daySummary);
  }

  const focusMilestonesReached = Math.floor(
    state.totals.activeMs / MILESTONES.focusActiveMs,
  );
  while (state.progress.focusMilestones < focusMilestonesReached) {
    state.progress.focusMilestones += 1;
    awardXp(state, XP_REWARDS.focusMilestone, daySummary);
  }
}

export function maybeMarkMeaningfulDay(state, dateKey) {
  const daySummary = ensureDailySummary(state, dateKey);
  if (daySummary.isMeaningful) {
    return false;
  }

  const settings = state.settings;
  const qualifies =
    daySummary.activeMs >= settings.dailyMeaningfulActiveMs &&
    daySummary.interactions >= settings.dailyMeaningfulInteractions;

  if (!qualifies) {
    return false;
  }

  daySummary.isMeaningful = true;
  awardXp(state, XP_REWARDS.dailyMeaningful, daySummary);

  const previousDate = state.totals.lastMeaningfulDate;
  if (!previousDate) {
    state.totals.streakDays = 1;
    state.totals.activeDays += 1;
    state.totals.lastMeaningfulDate = dateKey;
  } else if (previousDate === dateKey) {
    return true;
  } else if (previousDate < dateKey) {
    state.totals.activeDays += 1;

    if (isConsecutiveDay(previousDate, dateKey)) {
      state.totals.streakDays += 1;
      awardXp(state, XP_REWARDS.streakStep, daySummary);
    } else {
      state.totals.streakDays = 1;
    }

    state.totals.lastMeaningfulDate = dateKey;
  }

  state.totals.longestStreak = Math.max(
    state.totals.longestStreak,
    state.totals.streakDays,
  );

  return true;
}
