import { normalizeDomain } from "../core/utils.js";
import {
  addExcludedDomain,
  exportData,
  importData,
  removeExcludedDomain,
  resetStats,
  setTrackingPaused,
} from "./api.js";

export function bindSettings({ elements, getState, onStateUpdated, setStatus }) {
  function downloadJson(filename, data) {
    const jsonText = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonText], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(objectUrl);
  }

  function createBackupFilename() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    return `tabventure-backup-${year}${month}${day}-${hours}${minutes}${seconds}.json`;
  }

  async function applyPaused(paused) {
    const response = await setTrackingPaused(paused);
    if (!response.ok) {
      setStatus(response.error || "Failed to update pause setting.", true);
      return;
    }

    onStateUpdated(response.state);
    setStatus(paused ? "Tracking paused." : "Tracking resumed.");
  }

  async function addDomain() {
    const rawInput = elements.excludedDomainInput.value;
    const domain = normalizeDomain(rawInput);

    if (!domain) {
      setStatus("Enter a valid domain (example.com).", true);
      return;
    }

    const response = await addExcludedDomain(domain);
    if (!response.ok) {
      setStatus(response.error || "Failed to exclude domain.", true);
      return;
    }

    elements.excludedDomainInput.value = "";
    onStateUpdated(response.state);
    setStatus(`Excluded ${domain}.`);
  }

  async function removeDomain(domain) {
    const response = await removeExcludedDomain(domain);
    if (!response.ok) {
      setStatus(response.error || "Failed to remove domain.", true);
      return;
    }

    onStateUpdated(response.state);
    setStatus(`Removed ${domain} from exclusions.`);
  }

  async function resetAll() {
    const confirmed = window.confirm(
      "Reset all Tabventure progress? This clears stats, achievements, and titles.",
    );

    if (!confirmed) {
      return;
    }

    const response = await resetStats();
    if (!response.ok) {
      setStatus(response.error || "Failed to reset state.", true);
      return;
    }

    onStateUpdated(response.state);
    setStatus("All progress reset.");
  }

  async function exportBackup() {
    const response = await exportData();
    if (!response.ok || !response.backup) {
      setStatus(response.error || "Failed to export backup.", true);
      return;
    }

    downloadJson(createBackupFilename(), response.backup);
    setStatus("Backup exported.");
  }

  async function importBackupFromFile(file) {
    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith(".json")) {
      setStatus("Please choose a JSON backup file.", true);
      return;
    }

    let parsed;
    try {
      const text = await file.text();
      parsed = JSON.parse(text);
    } catch {
      setStatus("Could not read that file as valid JSON.", true);
      return;
    }

    const confirmed = window.confirm(
      "Import backup and replace your current Tabventure data?",
    );
    if (!confirmed) {
      return;
    }

    const response = await importData(parsed);
    if (!response.ok) {
      setStatus(response.error || "Failed to import backup.", true);
      return;
    }

    onStateUpdated(response.state);
    setStatus("Backup imported.");
  }

  function renderExcludedDomains(state) {
    const excluded = state.settings.excludedDomains;

    if (!excluded.length) {
      elements.excludedDomainsList.innerHTML =
        '<li class="empty-row">No excluded domains.</li>';
      return;
    }

    elements.excludedDomainsList.innerHTML = excluded
      .map(
        (domain) => `
          <li>
            <span>${domain}</span>
            <button type="button" data-domain="${domain}">Remove</button>
          </li>
        `,
      )
      .join("");
  }

  function renderSettings(state) {
    if (!state) {
      elements.pauseToggle.checked = false;
      elements.excludedDomainsList.innerHTML =
        '<li class="empty-row">No excluded domains.</li>';
      return;
    }

    elements.pauseToggle.checked = Boolean(state.settings.trackingPaused);
    renderExcludedDomains(state);
  }

  elements.pauseToggle.addEventListener("change", () => {
    void applyPaused(elements.pauseToggle.checked);
  });

  elements.addExcludedDomainButton.addEventListener("click", () => {
    void addDomain();
  });

  elements.excludedDomainInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void addDomain();
    }
  });

  elements.excludedDomainsList.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    const button = target.closest("button[data-domain]");
    if (!button) {
      return;
    }

    const domain = button.getAttribute("data-domain");
    if (!domain) {
      return;
    }

    void removeDomain(domain);
  });

  elements.resetButton.addEventListener("click", () => {
    void resetAll();
  });

  elements.exportDataButton?.addEventListener("click", () => {
    void exportBackup();
  });

  elements.importDataButton?.addEventListener("click", () => {
    elements.importFileInput?.click();
  });

  elements.importFileInput?.addEventListener("change", () => {
    const file = elements.importFileInput.files?.[0] || null;
    void importBackupFromFile(file);
    elements.importFileInput.value = "";
  });

  renderSettings(getState());

  return {
    renderSettings,
  };
}
