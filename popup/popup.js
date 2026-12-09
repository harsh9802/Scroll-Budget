// popup.js

function formatTime(seconds) {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

function renderSites(settings, usage) {
  const list = document.getElementById('sites-list');
  if (!settings.sites || settings.sites.length === 0) {
    list.innerHTML = '<div class="empty">No sites tracked yet</div>';
    return;
  }

  list.innerHTML = '';
  settings.sites.forEach((site) => {
    const budgetSec = (site.budget || settings.defaultBudget) * 60;
    const usedSec = usage[site.domain] || 0;
    const pct = Math.min(100, Math.round((usedSec / budgetSec) * 100));
    const exceeded = usedSec >= budgetSec;
    const remaining = Math.max(0, budgetSec - usedSec);

    const item = document.createElement('div');
    item.className = 'site-item';
    item.innerHTML = `
      <div class="site-info">
        <div class="site-domain">${site.domain}</div>
        <div class="site-progress-wrap">
          <div class="site-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="site-meta ${exceeded ? 'exceeded' : ''}">
          ${exceeded
            ? `Budget exceeded · used ${formatTime(usedSec)}`
            : `${formatTime(remaining)} left of ${site.budget || settings.defaultBudget}m`
          }
        </div>
      </div>
      <button class="remove-btn" data-domain="${site.domain}" title="Remove site">✕</button>
    `;
    list.appendChild(item);
  });

  list.querySelectorAll('.remove-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const domain = btn.dataset.domain;
      chrome.storage.local.get(['settings'], (data) => {
        const s = data.settings;
        s.sites = s.sites.filter((x) => x.domain !== domain);
        chrome.storage.local.set({ settings: s }, loadAndRender);
      });
    });
  });
}

function loadAndRender() {
  chrome.storage.local.get(['settings', 'usage'], (data) => {
    const settings = data.settings || { sites: [], defaultBudget: 10 };
    const usage = data.usage || {};
    renderSites(settings, usage);
  });
}

document.getElementById('add-btn').addEventListener('click', () => {
  const domainInput = document.getElementById('domain-input');
  const budgetInput = document.getElementById('budget-input');

  let domain = domainInput.value.trim().toLowerCase();
  const budget = parseInt(budgetInput.value, 10) || 10;

  if (!domain) return;

  // Strip http(s):// and trailing slashes
  domain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

  chrome.storage.local.get(['settings'], (data) => {
    const settings = data.settings || { sites: [], defaultBudget: 10 };
    if (settings.sites.find((s) => s.domain === domain)) {
      domainInput.style.borderColor = '#e040fb';
      setTimeout(() => { domainInput.style.borderColor = ''; }, 1000);
      return;
    }
    settings.sites.push({ domain, budget });
    chrome.storage.local.set({ settings }, () => {
      domainInput.value = '';
      budgetInput.value = '10';
      loadAndRender();
    });
  });
});

document.getElementById('domain-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('add-btn').click();
});

document.getElementById('reset-btn').addEventListener('click', () => {
  chrome.storage.local.set({ usage: {} }, loadAndRender);
});

// Today's date label
const today = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
document.getElementById('today-label').textContent = today;

loadAndRender();
