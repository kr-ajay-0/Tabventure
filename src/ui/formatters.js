const numberFormatter = new Intl.NumberFormat();

export function formatNumber(value) {
  const safeValue = Number.isFinite(Number(value)) ? Number(value) : 0;
  return numberFormatter.format(Math.round(safeValue));
}

export function formatDuration(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor((Number(milliseconds) || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m`;
  }

  return `${seconds}s`;
}

export function formatScroll(px) {
  const safePx = Math.max(0, Math.round(Number(px) || 0));
  if (safePx >= 1000000) {
    return `${(safePx / 1000000).toFixed(2)}M px`;
  }

  if (safePx >= 1000) {
    return `${(safePx / 1000).toFixed(1)}k px`;
  }

  return `${safePx} px`;
}

export function formatPercent(value) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  return `${safeValue.toFixed(1)}%`;
}

export function formatDateLabel(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) {
    return dateKey;
  }

  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
