import { getAchievementById } from "../core/achievements.js";
import { getTitleById } from "../core/titles.js";
import { fetchState, openDashboard } from "./api.js";
import { formatDuration, formatNumber, formatScroll } from "./formatters.js";

const elements = {
  currentTitle: document.getElementById("current-title"),
  overallLevel: document.getElementById("overall-level"),
  xpCurrent: document.getElementById("xp-current"),
  xpNext: document.getElementById("xp-next"),
  xpFill: document.getElementById("xp-fill"),
  explorerLevel: document.getElementById("explorer-level"),
  diverLevel: document.getElementById("diver-level"),
  focusLevel: document.getElementById("focus-level"),
  visits: document.getElementById("visits"),
  domains: document.getElementById("domains"),
  scroll: document.getElementById("scroll"),
  activeTime: document.getElementById("active-time"),
  engaged: document.getElementById("engaged"),
  streak: document.getElementById("streak"),
  achievementCount: document.getElementById("achievement-count"),
  recentAchievements: document.getElementById("recent-achievements"),
  openDashboard: document.getElementById("open-dashboard"),
  status: document.getElementById("status"),
};

function setStatus(message, isError = false) {
  elements.status.textContent = message || "";
  elements.status.classList.toggle("success", !isError && Boolean(message));
}

function renderRecentAchievements(state) {
  const recent = state.achievements.recent.slice(0, 3);
  elements.achievementCount.textContent = formatNumber(
    Object.keys(state.achievements.unlocked).length,
  );

  if (recent.length === 0) {
    elements.recentAchievements.innerHTML =
      '<li class="achievement-item"><h3>No unlocks yet</h3><p>Start browsing to earn your first badge.</p></li>';
    return;
  }

  elements.recentAchievements.innerHTML = recent
    .map((entry) => {
      const achievement = getAchievementById(entry.id);
      if (!achievement) {
        return "";
      }

      return `
        <li class="achievement-item">
          <h3>${achievement.name}</h3>
          <p>${achievement.description}</p>
        </li>
      `;
    })
    .join("");
}

function renderState(state) {
  const title = getTitleById(state.titles.current);
  elements.currentTitle.textContent = title ? title.name : "Rookie Adventurer";

  elements.overallLevel.textContent = `Lv ${state.levels.overall.level}`;
  elements.xpCurrent.textContent = `${formatNumber(
    state.levels.overall.currentLevelXp,
  )} XP`;
  elements.xpNext.textContent = `${formatNumber(state.levels.overall.nextLevelXp)} XP`;
  elements.xpFill.style.width = `${Math.max(
    0,
    Math.min(100, state.levels.overall.progress),
  )}%`;

  elements.explorerLevel.textContent = `Lv ${state.levels.explorer.level}`;
  elements.diverLevel.textContent = `Lv ${state.levels.diver.level}`;
  elements.focusLevel.textContent = `Lv ${state.levels.focus.level}`;

  elements.visits.textContent = formatNumber(state.totals.visits);
  elements.domains.textContent = formatNumber(state.totals.uniqueDomains);
  elements.scroll.textContent = formatScroll(state.totals.scrollPx);
  elements.activeTime.textContent = formatDuration(state.totals.activeMs);
  elements.engaged.textContent = formatNumber(state.totals.engagedSessions);
  elements.streak.textContent = `${formatNumber(state.totals.streakDays)}d`;

  renderRecentAchievements(state);
}

async function refreshPopup() {
  try {
    const state = await fetchState();
    renderState(state);
    setStatus("");
  } catch (error) {
    setStatus(
      error instanceof Error ? error.message : "Failed to load Tabventure state.",
      true,
    );
  }
}

elements.openDashboard.addEventListener("click", async () => {
  const response = await openDashboard();
  if (!response.ok) {
    setStatus(response.error || "Failed to open dashboard.", true);
    return;
  }

  setStatus("Dashboard opened.");
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.tabventure_state) {
    refreshPopup();
  }
});

refreshPopup();

