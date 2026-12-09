// background.js - Service worker for Scroll Budget

const DEFAULT_SETTINGS = {
  sites: [],
  defaultBudget: 10
};

// Initialize storage on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['settings', 'usage'], (data) => {
    if (!data.settings) {
      chrome.storage.local.set({ settings: DEFAULT_SETTINGS });
    }
    if (!data.usage) {
      chrome.storage.local.set({ usage: {} });
    }
  });

  // Alarm to reset usage at midnight
  chrome.alarms.create('dailyReset', {
    when: getNextMidnight(),
    periodInMinutes: 1440
  });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'dailyReset') {
    chrome.storage.local.set({ usage: {} });
    chrome.alarms.create('dailyReset', {
      when: getNextMidnight(),
      periodInMinutes: 1440
    });
  }
});

function getNextMidnight() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return midnight.getTime();
}

// Listen for messages from content script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'GET_SITE_STATUS') {
    const hostname = msg.hostname;
    chrome.storage.local.get(['settings', 'usage'], (data) => {
      const settings = data.settings || DEFAULT_SETTINGS;
      const usage = data.usage || {};

      const site = settings.sites.find(s => hostname.includes(s.domain));
      if (!site) {
        sendResponse({ tracked: false });
        return;
      }

      const budgetMinutes = site.budget || settings.defaultBudget;
      const usedSeconds = usage[site.domain] || 0;
      const budgetSeconds = budgetMinutes * 60;
      const remaining = Math.max(0, budgetSeconds - usedSeconds);
      const exceeded = usedSeconds >= budgetSeconds;

      sendResponse({
        tracked: true,
        domain: site.domain,
        budgetSeconds,
        usedSeconds,
        remaining,
        exceeded,
        message: site.message || "Time to take a break!"
      });
    });
    return true;
  }

  if (msg.type === 'TICK') {
    const hostname = msg.hostname;
    chrome.storage.local.get(['settings', 'usage'], (data) => {
      const settings = data.settings || DEFAULT_SETTINGS;
      const usage = data.usage || {};
      const site = settings.sites.find(s => hostname.includes(s.domain));
      if (!site) return;

      usage[site.domain] = (usage[site.domain] || 0) + 1;
      chrome.storage.local.set({ usage });
    });
  }

  if (msg.type === 'SNOOZE') {
    const hostname = msg.hostname;
    chrome.storage.local.get(['settings', 'usage'], (data) => {
      const settings = data.settings || DEFAULT_SETTINGS;
      const usage = data.usage || {};
      const site = settings.sites.find(s => hostname.includes(s.domain));
      if (!site) return;
      // Snooze: subtract 5 min from usage (give 5 more min)
      usage[site.domain] = Math.max(0, (usage[site.domain] || 0) - 300);
      chrome.storage.local.set({ usage });
      sendResponse({ ok: true });
    });
    return true;
  }
});
