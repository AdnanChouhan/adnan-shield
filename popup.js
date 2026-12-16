(function () {
  'use strict';

  var DEFAULTS = { shieldEnabled: true, ytMode: true, cosmetic: true };
  var tab = null;
  var host = '';
  var isWeb = false;
  var pausedRuleIds = [];
  var settings = {};
  var ruleTotal = 0;

  function $(id) { return document.getElementById(id); }

  function matchesHost(rule) {
    if (!rule || !rule.action || rule.action.type !== 'allowAllRequests') { return false; }
    var c = rule.condition || {};
    if (c.requestDomains && c.requestDomains.indexOf(host) !== -1) { return true; }
    if (c.urlFilter && c.urlFilter.indexOf(host) !== -1) { return true; }
    if (c.regexFilter && c.regexFilter.indexOf(host.replace(/\./g, '\\.')) !== -1) { return true; }
    return false;
  }

  function render() {
    var on = settings.shieldEnabled;
    $('power').className = on ? 'power' : 'power off';
    $('state').className = on ? 'state' : 'state off';
    $('state').textContent = on ? 'Protection on' : 'Protection off';
    $('sub').textContent = on ? 'Blocking ads and trackers' : 'Nothing is being blocked';
    $('rules').textContent = on ? String(ruleTotal) : '0';

    var pause = $('pause');
    if (!isWeb) {
      pause.textContent = 'Not available on this page';
      pause.className = 'pause';
      pause.disabled = true;
    } else if (!on) {
      pause.textContent = 'Turn protection on first';
      pause.className = 'pause';
      pause.disabled = true;
    } else if (pausedRuleIds.length > 0) {
      pause.textContent = 'Resume on this site';
      pause.className = 'pause resume';
      pause.disabled = false;
    } else {
      pause.textContent = 'Pause on this site';
      pause.className = 'pause';
      pause.disabled = false;
    }

    $('ytMode').checked = !!settings.ytMode;
    $('cosmetic').checked = !!settings.cosmetic;
  }

  async function refreshBlocked() {
    if (!tab) { return; }
    try {
      var text = await chrome.action.getBadgeText({ tabId: tab.id });
      var n = parseInt(text, 10);
      $('blocked').textContent = isNaN(n) ? '0' : String(n);
    } catch (e) {
      $('blocked').textContent = '0';
    }
  }

  async function loadRuleCount() {
    try {
      var res = await fetch(chrome.runtime.getURL('rules.json'));
      var list = await res.json();
      ruleTotal = list.length;
    } catch (e) {
      ruleTotal = 0;
    }
  }

  async function loadPauseState() {
    var rules = await chrome.declarativeNetRequest.getDynamicRules();
    pausedRuleIds = rules.filter(matchesHost).map(function (r) { return r.id; });
    return rules;
  }

  async function applyRuleset() {
    try {
      if (settings.shieldEnabled) {
        await chrome.declarativeNetRequest.updateEnabledRulesets({ enableRulesetIds: ['ad_rules'] });
      } else {
        await chrome.declarativeNetRequest.updateEnabledRulesets({ disableRulesetIds: ['ad_rules'] });
      }
    } catch (e) {}
  }

  async function togglePower() {
    settings.shieldEnabled = !settings.shieldEnabled;
    await chrome.storage.local.set({ shieldEnabled: settings.shieldEnabled });
    await applyRuleset();
    render();
    if (isWeb && tab) {
      await chrome.tabs.reload(tab.id);
      window.close();
    }
  }

  async function togglePause() {
    $('pause').disabled = true;
    var rules = await chrome.declarativeNetRequest.getDynamicRules();
    if (pausedRuleIds.length > 0) {
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: pausedRuleIds });
    } else {
      var maxId = 1000;
      rules.forEach(function (r) { if (r.id >= maxId) { maxId = r.id + 1; } });
      await chrome.declarativeNetRequest.updateDynamicRules({
        addRules: [{
          id: maxId,
          priority: 10,
          action: { type: 'allowAllRequests' },
          condition: { requestDomains: [host], resourceTypes: ['main_frame', 'sub_frame'] }
        }]
      });
    }
    await chrome.tabs.reload(tab.id);
    window.close();
  }

  function bindSetting(key) {
    $(key).addEventListener('change', function () {
      var patch = {};
      patch[key] = $(key).checked;
      settings[key] = $(key).checked;
      chrome.storage.local.set(patch);
    });
  }

  async function init() {
    settings = await chrome.storage.local.get(DEFAULTS);
    await loadRuleCount();

    var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = tabs[0];
    var url = null;
    try { url = new URL(tab.url); } catch (e) {}
    isWeb = !!url && (url.protocol === 'http:' || url.protocol === 'https:');

    if (isWeb) {
      host = url.hostname.replace(/^www\./, '');
      $('host').textContent = host;
      await loadPauseState();
    } else {
      $('host').textContent = 'Not available on this page';
    }

    await applyRuleset();
    render();
    refreshBlocked();
    setInterval(refreshBlocked, 1000);

    $('power').addEventListener('click', togglePower);
    $('pause').addEventListener('click', togglePause);
    bindSetting('ytMode');
    bindSetting('cosmetic');
  }

  init();
})();
