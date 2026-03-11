import { ACHIEVEMENTS, getAchievementProgress } from "../core/achievements.js";
import { TITLE_DEFINITIONS, getTitleById } from "../core/titles.js";
import { fetchState, setTitle } from "./api.js";
import {
  formatDateLabel,
  formatDuration,
  formatNumber,
  formatScroll,
} from "./formatters.js";
import { bindSettings } from "./settings.js";

const elements = {
  refreshButton: document.getElementById("refresh-state"),
  totalsGrid: document.getElementById("totals-grid"),
  trackLevels: document.getElementById("track-levels"),
  weeklySummary: document.getElementById("weekly-summary"),
  dailyRows: document.getElementById("daily-rows"),
  achievementGallery: document.getElementById("achievement-gallery"),
  titleSelect: document.getElementById("title-select"),
  titleAuto: document.getElementById("title-auto"),
  titleDescription: document.getElementById("title-description"),
  titleList: document.getElementById("title-list"),
  pauseToggle: document.getElementById("pause-toggle"),
  excludedDomainInput: document.getElementById("excluded-domain-input"),
  addExcludedDomainButton: document.getElementById("add-excluded-domain"),
  excludedDomainsList: document.getElementById("excluded-domains-list"),
  exportDataButton: document.getElementById("export-data"),
  importDataButton: document.getElementById("import-data"),
  importFileInput: document.getElementById("import-file"),
  resetButton: document.getElementById("reset-stats"),
  status: document.getElementById("status"),
};

let currentState = null;
let settingsController = null;

function setStatus(message, isError = false) {
  elements.status.textContent = message || "";
  elements.status.classList.toggle("success", Boolean(message) && !isError);
}

function dateKeyFromDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getRecentDateKeys(days) {
  const keys = [];
  const now = new Date();

  for (let offset = 0; offset < days; offset += 1) {
    const date = new Date(now);
    date.setDate(now.getDate() - offset);
    keys.push(dateKeyFromDate(date));
  }

  return keys;
}

function renderTotals(state) {
  const cards = [
    { label: "Overall Level", value: `Lv ${state.levels.overall.level}` },
    { label: "Total XP", value: formatNumber(state.totals.xp) },
    { label: "Meaningful Visits", value: formatNumber(state.totals.visits) },
    { label: "Unique Domains", value: formatNumber(state.totals.uniqueDomains) },
    { label: "Scroll Distance", value: formatScroll(state.totals.scrollPx) },
    { label: "Active Time", value: formatDuration(state.totals.activeMs) },
    { label: "Engaged Sessions", value: formatNumber(state.totals.engagedSessions) },
    { label: "Current Streak", value: `${formatNumber(state.totals.streakDays)} days` },
  ];

  elements.totalsGrid.innerHTML = cards
    .map(
      (card) => `
      <article>
        <p>${card.label}</p>
        <strong>${card.value}</strong>
      </article>
    `,
    )
    .join("");
}

function renderLevels(state) {
  const tracks = [
    {
      label: "Overall",
      level: state.levels.overall.level,
      current: state.levels.overall.currentLevelXp,
      next: state.levels.overall.nextLevelXp,
      progress: state.levels.overall.progress,
    },
    {
      label: "Explorer",
      level: state.levels.explorer.level,
      current: state.levels.explorer.currentLevelXp,
      next: state.levels.explorer.nextLevelXp,
      progress: state.levels.explorer.progress,
    },
    {
      label: "Diver",
      level: state.levels.diver.level,
      current: state.levels.diver.currentLevelXp,
      next: state.levels.diver.nextLevelXp,
      progress: state.levels.diver.progress,
    },
    {
      label: "Focus",
      level: state.levels.focus.level,
      current: state.levels.focus.currentLevelXp,
      next: state.levels.focus.nextLevelXp,
      progress: state.levels.focus.progress,
    },
  ];

  elements.trackLevels.innerHTML = tracks
    .map(
      (track) => `
      <article class="track-card">
        <p class="label">${track.label}</p>
        <div class="value">Lv ${track.level}</div>
        <p class="xp-line">${formatNumber(track.current)} / ${formatNumber(track.next)} XP</p>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${Math.max(
            0,
            Math.min(100, track.progress),
          )}%"></div>
        </div>
      </article>
    `,
    )
    .join("");
}

function renderDailyAndWeekly(state) {
  const weekKeys = getRecentDateKeys(7);
  const weekTotals = {
    visits: 0,
    domains: 0,
    activeMs: 0,
    scrollPx: 0,
    engagedSessions: 0,
    xp: 0,
  };

  for (const key of weekKeys) {
    const day = state.daily[key];
    if (!day) {
      continue;
    }

    weekTotals.visits += day.visits;
    weekTotals.domains += day.uniqueDomains;
    weekTotals.activeMs += day.activeMs;
    weekTotals.scrollPx += day.scrollPx;
    weekTotals.engagedSessions += day.engagedSessions;
    weekTotals.xp += day.xp;
  }

  elements.weeklySummary.innerHTML = `
    <article>
      <p>Weekly Visits</p>
      <strong>${formatNumber(weekTotals.visits)}</strong>
    </article>
    <article>
      <p>Weekly Domains</p>
      <strong>${formatNumber(weekTotals.domains)}</strong>
    </article>
    <article>
      <p>Weekly Active Time</p>
      <strong>${formatDuration(weekTotals.activeMs)}</strong>
    </article>
    <article>
      <p>Weekly XP</p>
      <strong>${formatNumber(weekTotals.xp)}</strong>
    </article>
  `;

  const tableKeys = getRecentDateKeys(14);
  elements.dailyRows.innerHTML = tableKeys
    .map((key) => {
      const day =
        state.daily[key] ||
        ({
          visits: 0,
          uniqueDomains: 0,
          activeMs: 0,
          scrollPx: 0,
          engagedSessions: 0,
          xp: 0,
        });

      return `
        <tr>
          <td>${formatDateLabel(key)}</td>
          <td>${formatNumber(day.visits)}</td>
          <td>${formatNumber(day.uniqueDomains)}</td>
          <td>${formatDuration(day.activeMs)}</td>
          <td>${formatScroll(day.scrollPx)}</td>
          <td>${formatNumber(day.engagedSessions)}</td>
          <td>${formatNumber(day.xp)}</td>
        </tr>
      `;
    })
    .join("");
}

function formatAchievementProgress(achievement, progress) {
  if (achievement.id === "timekeeper" || achievement.id === "lorekeeper") {
    return `${formatDuration(progress.value)} / ${formatDuration(progress.target)}`;
  }

  if (achievement.id.includes("descent") || achievement.id.includes("walker") || achievement.id.includes("bedrock")) {
    return `${formatScroll(progress.value)} / ${formatScroll(progress.target)}`;
  }

  return `${formatNumber(progress.value)} / ${formatNumber(progress.target)}`;
}

function renderAchievements(state) {
  elements.achievementGallery.innerHTML = ACHIEVEMENTS.map((achievement) => {
    const progress = getAchievementProgress(achievement, state);
    const unlockedAt = state.achievements.unlocked[achievement.id];

    return `
      <article class="achievement-card ${progress.isUnlocked ? "unlocked" : "locked"}">
        <h3>${achievement.name}</h3>
        <p class="achievement-meta">${achievement.category}</p>
        <p class="achievement-meta">${achievement.description}</p>
        <p class="achievement-progress">${formatAchievementProgress(
          achievement,
          progress,
        )}</p>
        <div class="progress-bar">
          <div class="progress-fill" style="width:${Math.max(
            0,
            Math.min(100, progress.progress),
          )}%"></div>
        </div>
        <p class="achievement-meta">
          ${progress.isUnlocked ? `Unlocked ${new Date(unlockedAt).toLocaleDateString()}` : "Locked"}
        </p>
      </article>
    `;
  }).join("");
}

function renderTitles(state) {
  const unlockedIds = new Set(state.titles.unlocked);
  const unlockedTitles = TITLE_DEFINITIONS.filter((title) => unlockedIds.has(title.id));

  elements.titleSelect.innerHTML = unlockedTitles
    .map(
      (title) => `<option value="${title.id}">${title.name}</option>`,
    )
    .join("");

  elements.titleSelect.value = state.titles.current;
  elements.titleAuto.checked = Boolean(state.titles.autoSelect);
  elements.titleSelect.disabled = Boolean(state.titles.autoSelect);

  const currentTitle = getTitleById(state.titles.current);
  elements.titleDescription.textContent = currentTitle
    ? currentTitle.description
    : "Select an unlocked title.";

  elements.titleList.innerHTML = TITLE_DEFINITIONS.map((title) => {
    const unlocked = unlockedIds.has(title.id);
    const isCurrent = state.titles.current === title.id;

    return `
      <li class="${isCurrent ? "active" : ""}">
        <strong>${title.name}</strong>
        <p>${title.description}</p>
        <p>${unlocked ? "Unlocked" : "Locked"}</p>
      </li>
    `;
  }).join("");
}

function renderAll(state) {
  renderTotals(state);
  renderLevels(state);
  renderDailyAndWeekly(state);
  renderAchievements(state);
  renderTitles(state);

  if (settingsController) {
    settingsController.renderSettings(state);
  }
}

function updateState(nextState) {
  currentState = nextState;
  renderAll(currentState);
}

async function refreshState() {
  try {
    const nextState = await fetchState();
    updateState(nextState);
    setStatus("");
  } catch (error) {
    setStatus(
      error instanceof Error ? error.message : "Failed to refresh dashboard.",
      true,
    );
  }
}

async function handleTitleChange() {
  if (!currentState) {
    return;
  }

  const response = await setTitle(elements.titleSelect.value, false);
  if (!response.ok) {
    setStatus(response.error || "Failed to set title.", true);
    return;
  }

  updateState(response.state);
  setStatus("Title updated.");
}

async function handleTitleAutoToggle() {
  if (!currentState) {
    return;
  }

  if (elements.titleAuto.checked) {
    const response = await setTitle("", true);
    if (!response.ok) {
      setStatus(response.error || "Failed to enable auto-title.", true);
      return;
    }

    updateState(response.state);
    setStatus("Auto-title enabled.");
    return;
  }

  const response = await setTitle(elements.titleSelect.value, false);
  if (!response.ok) {
    setStatus(response.error || "Failed to disable auto-title.", true);
    return;
  }

  updateState(response.state);
  setStatus("Auto-title disabled.");
}

function init() {
  settingsController = bindSettings({
    elements,
    getState: () => currentState,
    onStateUpdated: (state) => {
      updateState(state);
    },
    setStatus,
  });

  elements.refreshButton.addEventListener("click", () => {
    void refreshState();
  });

  elements.titleSelect.addEventListener("change", () => {
    void handleTitleChange();
  });

  elements.titleAuto.addEventListener("change", () => {
    void handleTitleAutoToggle();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.tabventure_state) {
      void refreshState();
    }
  });

  void refreshState();
}

init();
