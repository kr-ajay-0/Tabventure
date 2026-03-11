function normalizeResponse(response, fallbackError) {
  if (response && typeof response === "object") {
    return response;
  }

  return {
    ok: false,
    error: fallbackError,
  };
}

export function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        resolve({
          ok: false,
          error: chrome.runtime.lastError.message,
        });
        return;
      }

      resolve(normalizeResponse(response, "No response from background worker."));
    });
  });
}

export async function fetchState() {
  const response = await sendMessage({
    type: "TABVENTURE_GET_STATE",
  });

  if (!response.ok) {
    throw new Error(response.error || "Failed to fetch state.");
  }

  return response.state;
}

export async function setTrackingPaused(paused) {
  return sendMessage({
    type: "TABVENTURE_SET_TRACKING_PAUSED",
    paused,
  });
}

export async function addExcludedDomain(domain) {
  return sendMessage({
    type: "TABVENTURE_ADD_EXCLUDED_DOMAIN",
    domain,
  });
}

export async function removeExcludedDomain(domain) {
  return sendMessage({
    type: "TABVENTURE_REMOVE_EXCLUDED_DOMAIN",
    domain,
  });
}

export async function resetStats() {
  return sendMessage({
    type: "TABVENTURE_RESET_STATS",
  });
}

export async function setTitle(titleId, auto = false) {
  return sendMessage({
    type: "TABVENTURE_SET_CURRENT_TITLE",
    titleId,
    auto,
  });
}

export async function openDashboard() {
  return sendMessage({
    type: "TABVENTURE_OPEN_DASHBOARD",
  });
}

export async function exportData() {
  return sendMessage({
    type: "TABVENTURE_EXPORT_DATA",
  });
}

export async function importData(payload) {
  return sendMessage({
    type: "TABVENTURE_IMPORT_DATA",
    payload,
  });
}
