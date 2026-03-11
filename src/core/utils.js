export function getDateKey(timestamp = Date.now()) {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 0, 0, 0, 0);
}

export function isConsecutiveDay(previousDateKey, currentDateKey) {
  if (!previousDateKey || !currentDateKey) {
    return false;
  }

  const previous = parseDateKey(previousDateKey).getTime();
  const current = parseDateKey(currentDateKey).getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;

  return current - previous === oneDayMs;
}

export function normalizeDomain(domain) {
  if (!domain || typeof domain !== "string") {
    return "";
  }

  const normalized = domain.trim().toLowerCase().replace(/^www\./, "");
  const cleaned = normalized.replace(/^\.+|\.+$/g, "");
  if (!cleaned || cleaned.includes("..")) {
    return "";
  }

  if (!/^[a-z0-9.-]+$/.test(cleaned)) {
    return "";
  }

  return cleaned;
}

export function normalizeDomainFromUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") {
    return "";
  }

  try {
    const url = new URL(rawUrl);
    if (!url.hostname) {
      return "";
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }

    return normalizeDomain(url.hostname);
  } catch {
    return "";
  }
}

export function isDomainExcluded(domain, excludedDomains) {
  if (!domain || !Array.isArray(excludedDomains) || excludedDomains.length === 0) {
    return false;
  }

  const normalizedDomain = normalizeDomain(domain);

  return excludedDomains.some((excluded) => {
    const normalizedExcluded = normalizeDomain(excluded);
    if (!normalizedExcluded) {
      return false;
    }

    return (
      normalizedDomain === normalizedExcluded ||
      normalizedDomain.endsWith(`.${normalizedExcluded}`)
    );
  });
}

export function clampNumber(value, min, max) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    return min;
  }

  return Math.max(min, Math.min(max, numericValue));
}

export function clampPositiveInteger(value, maxValue) {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    return 0;
  }

  return Math.min(maxValue, Math.round(numericValue));
}

export function takeLast(array, count) {
  if (!Array.isArray(array) || count <= 0) {
    return [];
  }

  return array.slice(Math.max(0, array.length - count));
}
