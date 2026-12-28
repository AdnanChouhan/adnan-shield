// Used by the background worker, the popup and the content script.
var AdnanShield = (function () {
  'use strict';

  var DEFAULTS = { shieldEnabled: true, ytMode: true, cosmetic: true, pausedSites: [] };
  var PAUSE_RULE_ID = 1000;

  // Paused entries that cover this host. Pausing example.com also covers mail.example.com.
  function pausedEntriesFor(host, pausedSites) {
    return (pausedSites || []).filter(function (site) {
      return host === site || host.endsWith('.' + site);
    });
  }

  // Up to v1.3.0 paused sites were stored only as dynamic rules. Bring them into storage once.
  async function loadSettings() {
    var saved = await chrome.storage.local.get(null);
    if (!saved.pausedSites) {
      var rules = await chrome.declarativeNetRequest.getDynamicRules();
      var sites = [];
      rules.forEach(function (r) {
        if (r.action.type === 'allowAllRequests') {
          sites = sites.concat(r.condition.requestDomains || []);
        }
      });
      saved.pausedSites = Array.from(new Set(sites));
      await chrome.storage.local.set({ pausedSites: saved.pausedSites });
    }
    return Object.assign({}, DEFAULTS, saved);
  }

  // Make Chrome's blocking rules match the saved settings. Throws if Chrome refuses.
  async function syncRules() {
    var s = await loadSettings();
    var dnr = chrome.declarativeNetRequest;
    var existing = await dnr.getDynamicRules();
    await dnr.updateDynamicRules({
      removeRuleIds: existing.map(function (r) { return r.id; }),
      addRules: s.pausedSites.length ? [{
        id: PAUSE_RULE_ID,
        priority: 10,
        action: { type: 'allowAllRequests' },
        condition: { requestDomains: s.pausedSites, resourceTypes: ['main_frame', 'sub_frame'] }
      }] : []
    });
    await dnr.updateEnabledRulesets(s.shieldEnabled
      ? { enableRulesetIds: ['ad_rules'] }
      : { disableRulesetIds: ['ad_rules'] });
  }

  return {
    DEFAULTS: DEFAULTS,
    pausedEntriesFor: pausedEntriesFor,
    loadSettings: loadSettings,
    syncRules: syncRules
  };
})();
