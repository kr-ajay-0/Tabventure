import { RECENT_ACHIEVEMENTS_LIMIT } from "./constants.js";

export const ACHIEVEMENTS = [
  {
    id: "first_steps",
    name: "First Steps",
    description: "Log your first meaningful visit.",
    category: "Visits",
    target: 1,
    metric: (state) => state.totals.visits,
  },
  {
    id: "wanderer",
    name: "Wanderer",
    description: "Complete 25 meaningful visits.",
    category: "Visits",
    target: 25,
    metric: (state) => state.totals.visits,
  },
  {
    id: "pathfinder",
    name: "Pathfinder",
    description: "Complete 100 meaningful visits.",
    category: "Visits",
    target: 100,
    metric: (state) => state.totals.visits,
  },
  {
    id: "seasoned_traveler",
    name: "Seasoned Traveler",
    description: "Complete 300 meaningful visits.",
    category: "Visits",
    target: 300,
    metric: (state) => state.totals.visits,
  },
  {
    id: "endless_tabs",
    name: "Endless Tabs",
    description: "Complete 1,000 meaningful visits.",
    category: "Visits",
    target: 1000,
    metric: (state) => state.totals.visits,
  },
  {
    id: "fresh_horizon",
    name: "Fresh Horizon",
    description: "Discover 3 unique domains.",
    category: "Explorer",
    target: 3,
    metric: (state) => state.totals.uniqueDomains,
  },
  {
    id: "explorer",
    name: "Explorer",
    description: "Discover 10 unique domains.",
    category: "Explorer",
    target: 10,
    metric: (state) => state.totals.uniqueDomains,
  },
  {
    id: "cartographer",
    name: "Cartographer",
    description: "Discover 50 unique domains.",
    category: "Explorer",
    target: 50,
    metric: (state) => state.totals.uniqueDomains,
  },
  {
    id: "atlas_master",
    name: "Atlas Master",
    description: "Discover 150 unique domains.",
    category: "Explorer",
    target: 150,
    metric: (state) => state.totals.uniqueDomains,
  },
  {
    id: "worldwalker",
    name: "Worldwalker",
    description: "Discover 300 unique domains.",
    category: "Explorer",
    target: 300,
    metric: (state) => state.totals.uniqueDomains,
  },
  {
    id: "first_descent",
    name: "Into the Depths",
    description: "Scroll 10,000 px in total.",
    category: "Diver",
    target: 10000,
    metric: (state) => state.totals.scrollPx,
  },
  {
    id: "endless_descent",
    name: "Endless Descent",
    description: "Scroll 50,000 px in total.",
    category: "Diver",
    target: 50000,
    metric: (state) => state.totals.scrollPx,
  },
  {
    id: "abyss_walker",
    name: "Abyss Walker",
    description: "Scroll 200,000 px in total.",
    category: "Diver",
    target: 200000,
    metric: (state) => state.totals.scrollPx,
  },
  {
    id: "bedrock_breaker",
    name: "Bedrock Breaker",
    description: "Scroll 500,000 px in total.",
    category: "Diver",
    target: 500000,
    metric: (state) => state.totals.scrollPx,
  },
  {
    id: "day_one_focus",
    name: "First Focus",
    description: "Complete your first engaged session.",
    category: "Focus",
    target: 1,
    metric: (state) => state.totals.engagedSessions,
  },
  {
    id: "session_sage",
    name: "Session Sage",
    description: "Complete 10 engaged sessions.",
    category: "Focus",
    target: 10,
    metric: (state) => state.totals.engagedSessions,
  },
  {
    id: "deep_focus",
    name: "Deep Focus",
    description: "Complete 50 engaged sessions.",
    category: "Focus",
    target: 50,
    metric: (state) => state.totals.engagedSessions,
  },
  {
    id: "mind_forge",
    name: "Mind Forge",
    description: "Complete 200 engaged sessions.",
    category: "Focus",
    target: 200,
    metric: (state) => state.totals.engagedSessions,
  },
  {
    id: "day_one",
    name: "Day One",
    description: "Reach a 1-day streak.",
    category: "Streak",
    target: 1,
    metric: (state) => state.totals.streakDays,
  },
  {
    id: "unbroken",
    name: "Unbroken",
    description: "Reach a 3-day streak.",
    category: "Streak",
    target: 3,
    metric: (state) => state.totals.streakDays,
  },
  {
    id: "steady_path",
    name: "Steady Path",
    description: "Reach a 7-day streak.",
    category: "Streak",
    target: 7,
    metric: (state) => state.totals.streakDays,
  },
  {
    id: "iron_will",
    name: "Iron Will",
    description: "Reach a 30-day streak.",
    category: "Streak",
    target: 30,
    metric: (state) => state.totals.streakDays,
  },
  {
    id: "legendary_routine",
    name: "Legendary Routine",
    description: "Reach a 100-day streak.",
    category: "Streak",
    target: 100,
    metric: (state) => state.totals.streakDays,
  },
  {
    id: "timekeeper",
    name: "Timekeeper",
    description: "Accumulate 1 hour of active time.",
    category: "Focus",
    target: 60 * 60 * 1000,
    metric: (state) => state.totals.activeMs,
  },
  {
    id: "lorekeeper",
    name: "Lorekeeper",
    description: "Accumulate 20 hours of active time.",
    category: "Focus",
    target: 20 * 60 * 60 * 1000,
    metric: (state) => state.totals.activeMs,
  },
  {
    id: "rank_5",
    name: "Adventurer Rank V",
    description: "Reach overall level 5.",
    category: "Level",
    target: 5,
    metric: (state) => state.totals.overallLevel,
  },
  {
    id: "rank_10",
    name: "Adventurer Rank X",
    description: "Reach overall level 10.",
    category: "Level",
    target: 10,
    metric: (state) => state.totals.overallLevel,
  },
  {
    id: "rank_20",
    name: "Adventurer Rank XX",
    description: "Reach overall level 20.",
    category: "Level",
    target: 20,
    metric: (state) => state.totals.overallLevel,
  },
  {
    id: "rank_35",
    name: "Adventurer Rank XXXV",
    description: "Reach overall level 35.",
    category: "Level",
    target: 35,
    metric: (state) => state.totals.overallLevel,
  },
];

const achievementMap = new Map(ACHIEVEMENTS.map((achievement) => [achievement.id, achievement]));

export function getAchievementById(achievementId) {
  return achievementMap.get(achievementId) || null;
}

export function evaluateAchievements(state, unlockedAtIso) {
  const unlocked = state.achievements.unlocked;
  const newlyUnlocked = [];

  for (const achievement of ACHIEVEMENTS) {
    if (unlocked[achievement.id]) {
      continue;
    }

    if (achievement.metric(state) >= achievement.target) {
      unlocked[achievement.id] = unlockedAtIso;
      newlyUnlocked.push({
        id: achievement.id,
        unlockedAt: unlockedAtIso,
      });
    }
  }

  if (newlyUnlocked.length > 0) {
    const recent = [...newlyUnlocked, ...state.achievements.recent];
    state.achievements.recent = recent.slice(0, RECENT_ACHIEVEMENTS_LIMIT);
  }

  return newlyUnlocked;
}

export function getAchievementProgress(achievement, state) {
  const value = achievement.metric(state);
  const progress = achievement.target > 0 ? Math.min(100, (value / achievement.target) * 100) : 100;

  return {
    value,
    target: achievement.target,
    progress,
    isUnlocked: Boolean(state.achievements.unlocked[achievement.id]),
  };
}
