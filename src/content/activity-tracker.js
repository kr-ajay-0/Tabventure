(() => {
  const HEARTBEAT_INTERVAL_MS = 5000;
  const SCROLL_THROTTLE_MS = 200;
  const INTERACTION_THROTTLE_MS = 1200;
  const INACTIVITY_TIMEOUT_MS = 45000;

  let lastScrollY = window.scrollY || 0;
  let lastTickAt = Date.now();
  let lastInteractionAt = Date.now();

  let pendingScrollPx = 0;
  let pendingInteractions = 0;
  let pendingActiveMs = 0;

  function throttle(fn, delayMs) {
    let lastRanAt = 0;
    return (...args) => {
      const now = Date.now();
      if (now - lastRanAt >= delayMs) {
        lastRanAt = now;
        fn(...args);
      }
    };
  }

  function sendActivity(force = false) {
    if (
      !force &&
      pendingScrollPx < 40 &&
      pendingInteractions < 1 &&
      pendingActiveMs < 250
    ) {
      return;
    }

    const payload = {
      type: "TABVENTURE_ACTIVITY",
      url: window.location.href,
      scrollPx: Math.round(pendingScrollPx),
      interactions: pendingInteractions,
      activeMs: Math.round(pendingActiveMs),
      sentAt: Date.now(),
    };

    pendingScrollPx = 0;
    pendingInteractions = 0;
    pendingActiveMs = 0;

    try {
      chrome.runtime.sendMessage(payload, () => {
        void chrome.runtime.lastError;
      });
    } catch {
      // Ignore runtime failures on unsupported pages.
    }
  }

  function updateActiveTime() {
    const now = Date.now();
    const elapsed = now - lastTickAt;
    lastTickAt = now;

    const isVisible = document.visibilityState === "visible";
    const isRecentlyInteractive = now - lastInteractionAt <= INACTIVITY_TIMEOUT_MS;

    if (isVisible && isRecentlyInteractive) {
      pendingActiveMs += elapsed;
    }
  }

  const onScroll = throttle(() => {
    const nextScrollY = window.scrollY || 0;
    pendingScrollPx += Math.abs(nextScrollY - lastScrollY);
    lastScrollY = nextScrollY;
    lastInteractionAt = Date.now();
  }, SCROLL_THROTTLE_MS);

  const onInteraction = throttle(() => {
    pendingInteractions += 1;
    lastInteractionAt = Date.now();
  }, INTERACTION_THROTTLE_MS);

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("click", onInteraction, { passive: true });
  window.addEventListener("keydown", onInteraction, { passive: true });
  window.addEventListener("pointerdown", onInteraction, { passive: true });
  window.addEventListener("wheel", onInteraction, { passive: true });
  window.addEventListener("touchstart", onInteraction, { passive: true });
  window.addEventListener("mousemove", onInteraction, { passive: true });

  document.addEventListener("visibilitychange", () => {
    updateActiveTime();
    sendActivity(true);
  });

  window.addEventListener("beforeunload", () => {
    updateActiveTime();
    sendActivity(true);
  });

  window.addEventListener("pagehide", () => {
    updateActiveTime();
    sendActivity(true);
  });

  setInterval(() => {
    updateActiveTime();
    sendActivity(false);
  }, HEARTBEAT_INTERVAL_MS);

  // Initial ping allows the background worker to open a fresh session.
  sendActivity(true);
})();
