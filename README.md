# Scroll Budget — Chrome Extension

> Set daily time limits on your most distracting sites. When your budget runs out, a gentle nudge asks if it was worth it.

---

## Features

- **Time-based budgets** — set a daily minute limit per site (e.g. 10 min on Reddit)
- **Fade overlay** — when budget runs out, the page dims and shows a motivational message
- **Snooze** — grant yourself 5 more minutes if you really need it
- **Auto-reset** — usage resets every midnight automatically
- **Progress tracking** — see how much time you've used per site from the popup
- **Custom sites** — add any domain you want to track

---

## Installation (Developer Mode)

Since this extension isn't on the Chrome Web Store yet, install it manually:

1. Open Chrome and go to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `scroll-budget` folder (this folder)
5. The extension icon appears in your toolbar — pin it for easy access

---

## How to use

1. Click the **Scroll Budget** icon in your toolbar
2. Type a domain (e.g. `reddit.com`) and set a budget in minutes
3. Click **Add**
4. Browse normally — the extension quietly tracks your time in the background
5. When you hit your limit, a full-screen overlay appears with a nudge message
6. Hit **+5 min snooze** to get more time, or **Leave site** to go back

---

## File structure

```
scroll-budget/
├── manifest.json       # Extension config (Manifest V3)
├── background.js       # Service worker: time tracking, daily reset
├── content.js          # Injected into pages: shows overlay, ticks timer
├── popup/
│   ├── popup.html      # Extension popup UI
│   └── popup.js        # Popup logic: add/remove sites, show usage
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## Publishing to Chrome Web Store

When you're ready to publish:

1. Zip the entire `scroll-budget` folder
2. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Pay the one-time $5 developer registration fee
4. Click **New Item** and upload the zip
5. Fill in the store listing (description, screenshots, privacy policy)
6. Submit for review (typically 1–3 business days)

### Privacy policy requirement
Since the extension stores usage data locally, you'll need a simple privacy policy stating:
- No data leaves the user's device
- No analytics or tracking
- Data is stored only in `chrome.storage.local`

---

## Customization tips

- **Change nudge messages**: Edit the `NUDGE_MESSAGES` array in `content.js`
- **Change default budget**: Edit `defaultBudget` in `background.js`
- **Adjust overlay style**: The overlay CSS is embedded in `content.js` inside `createOverlay()`
