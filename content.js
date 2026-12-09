// content.js - Injected into all pages

const hostname = location.hostname;
let overlayShown = false;
let tickInterval = null;
let checkInterval = null;

const NUDGE_MESSAGES = [
  "Hey, your scroll budget's up. Was this worth it?",
  "You've spent your time here for today. Step away?",
  "Budget reached. What else could you be doing?",
  "That's your limit. Your future self thanks you.",
  "Time's up here. Something more meaningful awaits.",
  "Scroll budget hit. The internet will still be here tomorrow."
];

function getRandomMessage(customMessage) {
  if (customMessage && customMessage.trim()) return customMessage;
  return NUDGE_MESSAGES[Math.floor(Math.random() * NUDGE_MESSAGES.length)];
}

function createOverlay(message, domain, remaining, budget) {
  if (document.getElementById('scroll-budget-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'scroll-budget-overlay';

  const pct = Math.min(100, Math.round(((budget - remaining) / budget) * 100));

  overlay.innerHTML = `
    <div id="sb-backdrop"></div>
    <div id="sb-card">
      <div id="sb-icon">⏱</div>
      <div id="sb-domain">${domain}</div>
      <div id="sb-message">${message}</div>
      <div id="sb-bar-wrap">
        <div id="sb-bar-fill" style="width:${pct}%"></div>
      </div>
      <div id="sb-bar-label">${Math.round(budget / 60)} min daily budget used</div>
      <div id="sb-actions">
        <button id="sb-snooze">+5 min snooze</button>
        <button id="sb-leave">Leave site</button>
      </div>
      <div id="sb-dismiss" title="Dismiss (won't reset budget)">✕ dismiss</div>
    </div>
  `;

  const style = document.createElement('style');
  style.id = 'scroll-budget-styles';
  style.textContent = `
    #scroll-budget-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Georgia', serif;
    }
    #sb-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(10, 8, 20, 0.82);
      backdrop-filter: blur(6px);
      animation: sbFadeIn 0.5s ease forwards;
    }
    #sb-card {
      position: relative;
      background: #0f0e1a;
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 20px;
      padding: 40px 36px 32px;
      max-width: 380px;
      width: 90%;
      text-align: center;
      animation: sbSlideUp 0.45s cubic-bezier(0.22,1,0.36,1) forwards;
      box-shadow: 0 0 80px rgba(100,60,200,0.25), 0 24px 48px rgba(0,0,0,0.6);
    }
    #sb-icon {
      font-size: 40px;
      margin-bottom: 12px;
      animation: sbPulse 2s ease-in-out infinite;
    }
    #sb-domain {
      font-size: 13px;
      letter-spacing: 0.15em;
      text-transform: uppercase;
      color: rgba(180,160,255,0.7);
      margin-bottom: 16px;
    }
    #sb-message {
      font-size: 20px;
      color: #f0eeff;
      line-height: 1.5;
      margin-bottom: 24px;
      font-style: italic;
    }
    #sb-bar-wrap {
      background: rgba(255,255,255,0.08);
      border-radius: 999px;
      height: 6px;
      overflow: hidden;
      margin-bottom: 8px;
    }
    #sb-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #7c4dff, #e040fb);
      border-radius: 999px;
      transition: width 0.4s ease;
    }
    #sb-bar-label {
      font-size: 12px;
      color: rgba(255,255,255,0.3);
      margin-bottom: 28px;
      font-family: monospace;
      letter-spacing: 0.05em;
    }
    #sb-actions {
      display: flex;
      gap: 10px;
      justify-content: center;
      margin-bottom: 16px;
    }
    #sb-snooze, #sb-leave {
      border: none;
      border-radius: 10px;
      padding: 10px 20px;
      font-size: 14px;
      cursor: pointer;
      font-family: 'Georgia', serif;
      transition: transform 0.15s, opacity 0.15s;
    }
    #sb-snooze {
      background: rgba(255,255,255,0.08);
      color: rgba(255,255,255,0.7);
      border: 1px solid rgba(255,255,255,0.12);
    }
    #sb-snooze:hover { opacity: 0.8; transform: scale(0.97); }
    #sb-leave {
      background: linear-gradient(135deg, #7c4dff, #e040fb);
      color: #fff;
    }
    #sb-leave:hover { opacity: 0.85; transform: scale(0.97); }
    #sb-dismiss {
      font-size: 12px;
      color: rgba(255,255,255,0.25);
      cursor: pointer;
      letter-spacing: 0.05em;
      transition: color 0.2s;
    }
    #sb-dismiss:hover { color: rgba(255,255,255,0.5); }
    @keyframes sbFadeIn { from { opacity:0 } to { opacity:1 } }
    @keyframes sbSlideUp { from { opacity:0; transform:translateY(30px) } to { opacity:1; transform:translateY(0) } }
    @keyframes sbPulse { 0%,100% { transform:scale(1) } 50% { transform:scale(1.1) } }
  `;

  document.head.appendChild(style);
  document.body.appendChild(overlay);
  overlayShown = true;

  document.getElementById('sb-leave').addEventListener('click', () => {
    history.back();
    setTimeout(() => { window.location.href = 'chrome://newtab'; }, 200);
  });

  document.getElementById('sb-snooze').addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'SNOOZE', hostname }, () => {
      removeOverlay();
      overlayShown = false;
    });
  });

  document.getElementById('sb-dismiss').addEventListener('click', () => {
    removeOverlay();
  });
}

function removeOverlay() {
  const overlay = document.getElementById('scroll-budget-overlay');
  const style = document.getElementById('scroll-budget-styles');
  if (overlay) overlay.remove();
  if (style) style.remove();
  overlayShown = false;
}

function checkStatus() {
  chrome.runtime.sendMessage({ type: 'GET_SITE_STATUS', hostname }, (res) => {
    if (!res || !res.tracked) return;
    if (res.exceeded && !overlayShown) {
      createOverlay(
        getRandomMessage(res.message),
        res.domain,
        res.remaining,
        res.budgetSeconds
      );
    } else if (!res.exceeded && overlayShown) {
      removeOverlay();
    }
  });
}

function startTracking() {
  // Tick every second to report active time
  tickInterval = setInterval(() => {
    if (document.hidden) return;
    chrome.runtime.sendMessage({ type: 'TICK', hostname });
  }, 1000);

  // Check status every 3 seconds
  checkInterval = setInterval(checkStatus, 3000);

  // Initial check
  checkStatus();
}

// Start only when page is visible
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  startTracking();
} else {
  document.addEventListener('DOMContentLoaded', startTracking);
}

// Pause tracking when tab is hidden
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInterval(tickInterval);
  } else {
    tickInterval = setInterval(() => {
      chrome.runtime.sendMessage({ type: 'TICK', hostname });
    }, 1000);
    checkStatus();
  }
});
