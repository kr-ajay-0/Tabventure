export const STORAGE_KEY = "tabventure_state";
export const DATA_VERSION = 2;

export const HEARTBEAT_INTERVAL_MS = 5000;
export const SCROLL_THROTTLE_MS = 200;
export const INTERACTION_THROTTLE_MS = 1200;

export const DEFAULT_SETTINGS = {
  trackingPaused: false,
  excludedDomains: [],
  inactivityTimeoutMs: 45000,
  visitCooldownMs: 20000,
  minVisitActiveMs: 6000,
  minVisitInteractions: 1,
  minVisitScrollPx: 80,
  engagedSessionMinActiveMs: 60000,
  engagedSessionMinInteractions: 4,
  engagedSessionMinScrollPx: 600,
  dailyMeaningfulActiveMs: 3 * 60 * 1000,
  dailyMeaningfulInteractions: 6,
};

export const XP_REWARDS = {
  activeVisit: { overall: 8, explorer: 4, diver: 0, focus: 4 },
  newDomain: { overall: 20, explorer: 20, diver: 0, focus: 0 },
  scrollMilestone: { overall: 5, explorer: 0, diver: 8, focus: 0 },
  focusMilestone: { overall: 6, explorer: 0, diver: 0, focus: 10 },
  engagedSession: { overall: 30, explorer: 0, diver: 8, focus: 24 },
  dailyMeaningful: { overall: 25, explorer: 4, diver: 4, focus: 12 },
  streakStep: { overall: 10, explorer: 0, diver: 0, focus: 8 },
};

export const MILESTONES = {
  scrollPx: 1200,
  focusActiveMs: 3 * 60 * 1000,
};

export const LEVELING = {
  overallBase: 120,
  overallGrowth: 1.2,
  trackBase: 80,
  trackGrowth: 1.16,
};

export const RECENT_ACHIEVEMENTS_LIMIT = 8;
export const MAX_DAILY_ENTRIES = 120;
