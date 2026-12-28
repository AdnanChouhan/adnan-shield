(function () {
  'use strict';

  var tab = null;
  var host = '';
  var isWeb = false;
  var settings = null;
  var blocked = 0;
  var embedded = window.top !== window; // true inside the floating panel

  function $(id) { return document.getElementById(id); }

  function pausedHere() {
    return isWeb ? AdnanShield.pausedEntriesFor(host, settings.pausedSites) : [];
  }

  function showError(text) {
    $('error').textContent = text || '';
    $('error').hidden = !text;
  }

  function summaryText(on, paused) {
    if (!on) { return 'Nothing is being blocked'; }
    if (!isWeb) { return 'Chrome does not allow blocking on this page'; }
    if (paused) { return 'Paused on this site'; }
    if (blocked === 0) { return 'Nothing blocked on this page yet'; }
    return blocked + (blocked === 1 ? ' ad or tracker blocked' : ' ads and trackers blocked');
  }

  function render() {
    var on = settings.shieldEnabled;
    var paused = pausedHere();

    document.body.classList.toggle('idle', !on || paused.length > 0);
    $('power').setAttribute('aria-checked', String(on));
    $('state').textContent = on ? 'Protection on' : 'Protection off';
    $('summary').textContent = summaryText(on, paused.length > 0);

    var pause = $('pause');
    pause.hidden = !isWeb || !on;
    pause.disabled = false;
    pause.textContent = paused.length ? 'Resume on ' + paused[0] : 'Pause on ' + host;

    $('ytMode').checked = settings.ytMode;
    $('cosmetic').checked = settings.cosmetic;
    $('ytMode').disabled = $('cosmetic').disabled = !on;
  }

  async function refreshBlocked() {
    if (!tab) { return; }
    try {
      var n = parseInt(await chrome.action.getBadgeText({ tabId: tab.id }), 10);
      blocked = isNaN(n) ? 0 : n;
    } catch (e) {
      blocked = 0;
    }
    render();
  }

  // Save a change, apply it to Chrome's rules, then reload the page.
  // If Chrome refuses, put the old value back so the popup never lies.
  async function change(patch) {
    var before = {};
    Object.keys(patch).forEach(function (k) { before[k] = settings[k]; });
    Object.assign(settings, patch);
    showError('');
    render();
    try {
      await chrome.storage.local.set(patch);
      await AdnanShield.syncRules();
    } catch (e) {
      console.error(e);
      Object.assign(settings, before);
      await chrome.storage.local.set(before).catch(function () {});
      render();
      showError('Chrome did not accept the change. Reload the extension and try again.');
      return;
    }
    blocked = 0;
    $('reload').hidden = true;
    render();
    if (isWeb) { reloadPage(); }
  }

  function reloadPage() {
    if (!embedded) { chrome.tabs.reload(tab.id); return; }
    // Let the switch finish moving first; the background reopens the panel afterwards.
    setTimeout(function () { chrome.runtime.sendMessage({ type: 'reload-with-panel' }); }, 450);
  }

  // Only run inside a panel that our own background script opened in this tab.
  async function connectPanel() {
    var key = 'panel:' + location.hash.slice(1);
    var saved = await chrome.storage.session.get(key);
    tab = await chrome.tabs.getCurrent();
    if (!tab || saved[key] !== tab.id) { return false; }
    await chrome.storage.session.remove(key);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { parent.postMessage({ adnanClose: true }, '*'); }
    });
    new ResizeObserver(function () {
      parent.postMessage({ adnanHeight: document.body.offsetHeight }, '*');
    }).observe(document.body);
    return true;
  }

  function togglePause() {
    var paused = pausedHere();
    change({
      pausedSites: paused.length
        ? settings.pausedSites.filter(function (s) { return paused.indexOf(s) === -1; })
        : settings.pausedSites.concat(host)
    });
  }

  function bindSetting(key) {
    $(key).addEventListener('change', function () {
      var patch = {};
      patch[key] = settings[key] = $(key).checked;
      chrome.storage.local.set(patch);
      // Hiding page ads applies live. The YouTube skipper needs a fresh page.
      if (key === 'ytMode' && /(^|\.)youtube\.com$/.test(host)) { $('reload').hidden = false; }
    });
  }

  // Displacement map for the glass switch: neutral in the middle, bending at the rim.
  function buildLens() {
    var w = 84, h = 56, r = h / 2, rim = 16;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    var img = ctx.createImageData(w, h);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var px = x + 0.5, py = y + 0.5;
        var cx = Math.min(Math.max(px, r), w - r);
        var dx = px - cx, dy = py - r;
        var dist = Math.hypot(dx, dy) || 1;
        var t = Math.min(Math.max((dist - (r - rim)) / rim, 0), 1);
        var bend = t * t * 127;
        var i = (y * w + x) * 4;
        img.data[i] = 128 - (dx / dist) * bend;
        img.data[i + 1] = 128 - (dy / dist) * bend;
        img.data[i + 2] = 128;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    $('lensMap').setAttribute('href', c.toDataURL());
  }

  async function showRuleCount() {
    var list = await (await fetch(chrome.runtime.getURL('rules.json'))).json();
    $('rules').textContent = list.length + ' blocking rules';
  }

  async function init() {
    if (embedded) {
      document.documentElement.classList.add('embedded');
      if (!await connectPanel()) { document.body.remove(); return; }
    }
    buildLens();
    $('version').textContent = chrome.runtime.getManifest().version;
    settings = await AdnanShield.loadSettings();

    if (!embedded) { tab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0]; }
    var url = null;
    try { url = new URL(tab.url); } catch (e) {}
    isWeb = !!url && /^https?:$/.test(url.protocol);
    host = isWeb ? url.hostname.replace(/^www\./, '') : '';
    $('host').textContent = isWeb ? host : 'Browser page';

    $('power').addEventListener('click', function () { change({ shieldEnabled: !settings.shieldEnabled }); });
    $('pause').addEventListener('click', togglePause);
    $('reload').addEventListener('click', function () {
      $('reload').hidden = true;
      reloadPage();
    });
    bindSetting('ytMode');
    bindSetting('cosmetic');

    await refreshBlocked();
    setInterval(refreshBlocked, 1000);
    showRuleCount().catch(console.error);
  }

  init().catch(function (e) {
    console.error(e);
    showError('Adnan Shield could not start. Reload it from chrome://extensions.');
  });
})();
