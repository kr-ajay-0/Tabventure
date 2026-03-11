import { evaluateAchievements } from "../core/achievements.js";
import { XP_REWARDS } from "../core/constants.js";
import {
  applyMilestoneXp,
  awardXp,
  ensureDailySummary,
  maybeMarkMeaningfulDay,
} from "../core/progression.js";
import {
  getStateSnapshot,
  importProgressState,
  loadState,
  resetProgressState,
  withState,
} from "../core/storage.js";
import { evaluateTitles, setCurrentTitle } from "../core/titles.js";
import {
  clampPositiveInteger,
  getDateKey,
  isDomainExcluded,
  normalizeDomain,
  normalizeDomainFromUrl,
} from "../core/utils.js";

const tabSessions = new Map();
let settingsCache = null;

const MAX_ACTIVE_MS_PER_EVENT = 15000;
const MAX_SCROLL_PX_PER_EVENT = 80000;
const MAX_INTERACTIONS_PER_EVENT = 60;
const SESSION_STALE_MS = 90 * 60 * 1000;

function toPageKey(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }

    return `${url.origin}${url.pathname}`;
  } catch {
    return "";
  }
}

function createSession(tabId, pageKey, url, domain, windowId) {
  const now = Date.now();
  return {
    tabId,
    pageKey,
    url,
    domain,
    windowId,
    startedAt: now,
    lastEventAt: now,
    activeMs: 0,
    scrollPx: 0,
    interactions: 0,
    visitCounted: false,
    engagedCounted: false,
  };
}

function getOrCreateSession(tabId, url, domain, windowId) {
  const pageKey = toPageKey(url);
  if (!pageKey) {
    return null;
  }

  const existing = tabSessions.get(tabId);
  if (existing && existing.pageKey === pageKey) {
    return existing;
  }

  const session = createSession(tabId, pageKey, url, domain, windowId);
  tabSessions.set(tabId, session);
  return session;
}

function cleanupStaleSessions() {
  const now = Date.now();
  for (const [tabId, session] of tabSessions.entries()) {
    if (now - session.lastEventAt > SESSION_STALE_MS) {
      tabSessions.delete(tabId);
    }
  }
}

function shouldCountVisit(state, session, domainStats, nowMs) {
  const settings = state.settings;
  if (session.visitCounted) {
    return false;
  }

  if (session.activeMs < settings.minVisitActiveMs) {
    return false;
  }

  const hasInteractionSignal = session.interactions >= settings.minVisitInteractions;
  const hasScrollSignal = session.scrollPx >= settings.minVisitScrollPx;
  const hasSustainedActiveSignal = session.activeMs >= settings.minVisitActiveMs * 2;
  if (!hasInteractionSignal && !hasScrollSignal && !hasSustainedActiveSignal) {
    return false;
  }

  if (domainStats?.lastVisitCountedAt) {
    const elapsed = nowMs - new Date(domainStats.lastVisitCountedAt).getTime();
    if (elapsed < settings.visitCooldownMs) {
      return false;
    }
  }

  return true;
}

function maybeCountVisit(state, daySummary, session, domain, nowIso, nowMs) {
  const existingDomain = state.domains[domain] || null;
  if (!shouldCountVisit(state, session, existingDomain, nowMs)) {
    return false;
  }

  const isNewDomain = !existingDomain;
  let domainStats = existingDomain;
  if (!domainStats) {
    domainStats = {
      visits: 0,
      activeMs: session.activeMs,
      scrollPx: session.scrollPx,
      firstVisitedAt: nowIso,
      lastVisitedAt: nowIso,
      lastVisitCountedAt: nowIso,
    };

    state.domains[domain] = domainStats;
  }

  domainStats.visits += 1;
  domainStats.lastVisitedAt = nowIso;
  domainStats.lastVisitCountedAt = nowIso;

  state.totals.visits += 1;
  daySummary.visits += 1;
  awardXp(state, XP_REWARDS.activeVisit, daySummary);

  if (isNewDomain) {
    state.totals.uniqueDomains += 1;
    daySummary.uniqueDomains += 1;
    awardXp(state, XP_REWARDS.newDomain, daySummary);
  }

  session.visitCounted = true;
  return true;
}

function maybeCountEngagedSession(state, daySummary, session) {
  if (session.engagedCounted || !session.visitCounted) {
    return false;
  }

  const settings = state.settings;
  if (session.activeMs < settings.engagedSessionMinActiveMs) {
    return false;
  }

  if (session.interactions < settings.engagedSessionMinInteractions) {
    return false;
  }

  if (session.scrollPx < settings.engagedSessionMinScrollPx) {
    return false;
  }

  session.engagedCounted = true;
  state.totals.engagedSessions += 1;
  daySummary.engagedSessions += 1;
  awardXp(state, XP_REWARDS.engagedSession, daySummary);
  return true;
}

async function handleActivityMessage(message, sender) {
  const tab = sender.tab;
  if (typeof tab?.id !== "number") {
    return { ok: false, error: "Missing tab context." };
  }

  const pageUrl =
    (typeof message.url === "string" && message.url) ||
    (typeof sender.url === "string" && sender.url) ||
    (typeof tab.url === "string" && tab.url) ||
    "";

  if (!pageUrl) {
    return { ok: true, ignored: "missing_url" };
  }

  const domain = normalizeDomainFromUrl(pageUrl);
  if (!domain) {
    return { ok: true, ignored: "unsupported_url" };
  }

  cleanupStaleSessions();

  if (!settingsCache) {
    const state = await loadState();
    settingsCache = { ...state.settings };
  }

  if (settingsCache.trackingPaused) {
    return { ok: true, ignored: "paused" };
  }

  if (isDomainExcluded(domain, settingsCache.excludedDomains)) {
    return { ok: true, ignored: "excluded_domain" };
  }

  const activeMsIncrement = clampPositiveInteger(message.activeMs, MAX_ACTIVE_MS_PER_EVENT);
  const scrollPxIncrement = clampPositiveInteger(message.scrollPx, MAX_SCROLL_PX_PER_EVENT);
  const interactionsIncrement = clampPositiveInteger(
    message.interactions,
    MAX_INTERACTIONS_PER_EVENT,
  );

  if (
    activeMsIncrement <= 0 &&
    scrollPxIncrement <= 0 &&
    interactionsIncrement <= 0
  ) {
    return { ok: true, ignored: "empty_payload" };
  }

  const session = getOrCreateSession(
    tab.id,
    pageUrl,
    domain,
    typeof tab.windowId === "number" ? tab.windowId : -1,
  );

  if (!session) {
    return { ok: true, ignored: "invalid_page_key" };
  }

  session.lastEventAt = Date.now();
  session.activeMs += activeMsIncrement;
  session.scrollPx += scrollPxIncrement;
  session.interactions += interactionsIncrement;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const dateKey = getDateKey(nowMs);

  await withState((state) => {
    const daySummary = ensureDailySummary(state, dateKey);

    state.totals.activeMs += activeMsIncrement;
    state.totals.scrollPx += scrollPxIncrement;

    daySummary.activeMs += activeMsIncrement;
    daySummary.scrollPx += scrollPxIncrement;
    daySummary.interactions += interactionsIncrement;

    const domainStats = state.domains[domain];
    if (domainStats) {
      domainStats.activeMs += activeMsIncrement;
      domainStats.scrollPx += scrollPxIncrement;
    }

    maybeCountVisit(state, daySummary, session, domain, nowIso, nowMs);
    maybeCountEngagedSession(state, daySummary, session);

    applyMilestoneXp(state, daySummary);
    maybeMarkMeaningfulDay(state, dateKey);
    evaluateAchievements(state, nowIso);
    evaluateTitles(state);

    return null;
  });

  return { ok: true };
}

async function handleGetState() {
  const state = await getStateSnapshot();
  settingsCache = { ...state.settings };
  return {
    ok: true,
    state,
  };
}

async function handleSetTrackingPaused(message) {
  const paused = Boolean(message.paused);
  const { state } = await withState((currentState) => {
    currentState.settings.trackingPaused = paused;
    return null;
  });

  settingsCache = { ...state.settings };
  return {
    ok: true,
    state,
  };
}

async function handleAddExcludedDomain(message) {
  const domain = normalizeDomain(message.domain);
  if (!domain) {
    return {
      ok: false,
      error: "Invalid domain.",
    };
  }

  const { state } = await withState((currentState) => {
    const excluded = new Set(currentState.settings.excludedDomains.map(normalizeDomain));
    excluded.add(domain);
    currentState.settings.excludedDomains = Array.from(excluded).sort();
    return null;
  });

  settingsCache = { ...state.settings };
  return {
    ok: true,
    state,
  };
}

async function handleRemoveExcludedDomain(message) {
  const domain = normalizeDomain(message.domain);
  if (!domain) {
    return {
      ok: false,
      error: "Invalid domain.",
    };
  }

  const { state } = await withState((currentState) => {
    currentState.settings.excludedDomains = currentState.settings.excludedDomains
      .map(normalizeDomain)
      .filter((excludedDomain) => excludedDomain && excludedDomain !== domain);
    return null;
  });

  settingsCache = { ...state.settings };
  return {
    ok: true,
    state,
  };
}

async function handleSetCurrentTitle(message) {
  const titleId = typeof message.titleId === "string" ? message.titleId : "";
  const useAuto = Boolean(message.auto);

  const { state, result } = await withState((currentState) => {
    const changed = setCurrentTitle(currentState, titleId, useAuto);
    evaluateTitles(currentState);
    return changed;
  });

  if (!result) {
    return {
      ok: false,
      error: "Title is not unlocked.",
    };
  }

  return {
    ok: true,
    state,
  };
}

async function handleExportData() {
  const state = await getStateSnapshot();
  return {
    ok: true,
    backup: {
      format: "tabventure-backup",
      exportedAt: new Date().toISOString(),
      extensionVersion: chrome.runtime.getManifest().version,
      dataVersion: state.version,
      state,
    },
  };
}

async function handleImportData(message) {
  const payload = message.payload;
  const state = await importProgressState(payload);
  settingsCache = { ...state.settings };
  tabSessions.clear();

  return {
    ok: true,
    state,
  };
}

async function handleResetStats() {
  const state = await resetProgressState();
  settingsCache = { ...state.settings };
  tabSessions.clear();

  return {
    ok: true,
    state,
  };
}

chrome.runtime.onInstalled.addListener(async () => {
  const state = await loadState();
  settingsCache = { ...state.settings };
});

chrome.runtime.onStartup.addListener(async () => {
  const state = await loadState();
  settingsCache = { ...state.settings };
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabSessions.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "loading" || (changeInfo.url && tab.active)) {
    tabSessions.delete(tabId);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== "object") {
    return false;
  }

  (async () => {
    switch (message.type) {
      case "TABVENTURE_ACTIVITY": {
        const response = await handleActivityMessage(message, sender);
        sendResponse(response);
        return;
      }
      case "TABVENTURE_GET_STATE": {
        sendResponse(await handleGetState());
        return;
      }
      case "TABVENTURE_SET_TRACKING_PAUSED": {
        sendResponse(await handleSetTrackingPaused(message));
        return;
      }
      case "TABVENTURE_ADD_EXCLUDED_DOMAIN": {
        sendResponse(await handleAddExcludedDomain(message));
        return;
      }
      case "TABVENTURE_REMOVE_EXCLUDED_DOMAIN": {
        sendResponse(await handleRemoveExcludedDomain(message));
        return;
      }
      case "TABVENTURE_SET_CURRENT_TITLE": {
        sendResponse(await handleSetCurrentTitle(message));
        return;
      }
      case "TABVENTURE_EXPORT_DATA": {
        sendResponse(await handleExportData());
        return;
      }
      case "TABVENTURE_IMPORT_DATA": {
        sendResponse(await handleImportData(message));
        return;
      }
      case "TABVENTURE_RESET_STATS": {
        sendResponse(await handleResetStats());
        return;
      }
      case "TABVENTURE_OPEN_DASHBOARD": {
        await chrome.runtime.openOptionsPage();
        sendResponse({ ok: true });
        return;
      }
      default:
        sendResponse({ ok: false, error: "Unknown message type." });
    }
  })().catch((error) => {
    sendResponse({
      ok: false,
      error: error instanceof Error ? error.message : "Unknown error.",
    });
  });

  return true;
});

loadState().then((state) => {
  settingsCache = { ...state.settings };
});
