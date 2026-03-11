# Tabventure (Chrome Extension, MV3)

Tabventure is a local-only Chrome extension that turns lightweight browsing activity into RPG-style stats, levels, titles, streaks, and achievements.

## Why plain JavaScript

This v1 uses vanilla JavaScript modules so it stays lightweight and easy to inspect:
- no build step
- no framework runtime
- minimal moving parts for extension debugging

## Privacy model

- All data is stored in `chrome.storage.local`
- No backend
- No account/login
- No analytics SDK
- No cloud sync dependency
- Storage is aggregate-oriented (totals, per-day, per-domain counts), not raw browsing logs

## File layout

```text
Tabventure/
  manifest.json
  src/
    background/
      service-worker.js        # MV3 service worker, session/activity orchestration
    content/
      activity-tracker.js      # throttled scroll + interaction + active-time batching
    core/
      constants.js             # tunable thresholds/xp/milestones
      utils.js                 # date/domain helpers and guards
      storage.js               # state schema, migration, queued persistence
      progression.js           # XP, levels, milestones, streak logic
      achievements.js          # achievement definitions and unlock checks
      titles.js                # title definitions, unlock rules, selection logic
    ui/
      api.js                   # background message helpers
      formatters.js            # number/time/scroll formatting helpers
      popup.html
      popup.css
      popup.js                 # compact overview UI
      dashboard.html
      dashboard.css
      dashboard.js             # detailed stats + achievements + titles
      settings.js              # settings interactions (pause/reset/exclusions)
```

## Core behavior (v1)

- **Meaningful visits**: counted after a minimum active-time plus at least one meaningful signal (interaction, scroll, or sustained active time), with cooldown checks
- **Unique domains**: awarded when a meaningful visit occurs on a new domain
- **Scroll tracking**: collected in content script with throttling and periodic batching
- **Active time**: counted only when page is visible and user has interacted recently (inactivity timeout)
- **Engaged sessions**: simple threshold rule (active time + interactions + scroll)
- **Streaks**: day counts only after meaningful daily threshold is met

## XP and progression

Threshold-based rewards are in [`src/core/constants.js`](src/core/constants.js):
- active visit
- new domain bonus
- scroll milestones
- focus milestones
- engaged sessions
- meaningful day + streak steps

Tune formulas by editing:
- `XP_REWARDS`
- `MILESTONES`
- `LEVELING`
- `DEFAULT_SETTINGS`

## Achievements and titles

- 28 achievements across visits, domains, scroll, focus, streaks, and levels
- title system with unlockable profile titles plus optional auto-select by dominant behavior

## Load locally in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder: `Tabventure`

## Settings in dashboard

- Pause tracking
- Reset all progress
- Exclude domains
- Export data to local JSON backup
- Import data from local JSON backup
- Privacy explanation

Open dashboard via popup button or extension options page.
