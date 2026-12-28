(function () {
  'use strict';

  if (window.__adnanShieldLoaded) { return; }
  window.__adnanShieldLoaded = true;

  var STYLE_ID = 'adnan-shield-css';
  var AD_MAX_SECONDS = 900;
  var host = location.hostname;
  var isYouTube = /(^|\.)youtube\.com$/.test(host);
  var DEFAULTS = AdnanShield.DEFAULTS;
  var YT_OFF_KEY = 'adnan-shield-yt-off';

  // Everything starts ON so ads never flash; saved settings can turn parts off.
  var state = { cosmetic: true, yt: true };

  var genericSelectors = [
    'ins.adsbygoogle',
    '.adsbygoogle',
    "[id^='google_ads_iframe']",
    "[id^='div-gpt-ad']",
    "iframe[src*='doubleclick.net']",
    "iframe[src*='googlesyndication.com']",
    '.ad-banner',
    '.sponsored-ad'
  ];

  var youtubeSelectors = [
    // Desktop
    'ytd-ad-slot-renderer',
    'ytd-in-feed-ad-layout-renderer',
    'ytd-banner-promo-renderer',
    'ytd-display-ad-renderer',
    'ytd-promoted-sparkles-web-renderer',
    'ytd-promoted-sparkles-text-search-renderer',
    'ytd-promoted-video-renderer',
    'ytd-compact-promoted-video-renderer',
    'ytd-player-legacy-desktop-watch-ads-renderer',
    'ytd-companion-slot-renderer',
    'ytd-action-companion-ad-renderer',
    'ytd-statement-banner-renderer',
    'ytd-merch-shelf-renderer',
    '.ytd-merch-shelf-renderer',
    "ytd-engagement-panel-section-list-renderer[target-id='engagement-panel-ads']",
    '#masthead-ad',
    '#player-ads',
    '#related #player-ads',
    '.ytp-ad-overlay-container',
    '.ytp-ad-overlay-slot',
    '.ytp-ad-image-overlay',
    '.ytp-ad-text-overlay',
    '.ytp-ce-element-show.ytp-ad-overlay',
    // Anti-adblock popup
    'ytd-enforcement-message-view-model',
    'tp-yt-paper-dialog:has(ytd-enforcement-message-view-model)',
    // Mobile (m.youtube.com)
    'ytm-promoted-sparkles-web-renderer',
    'ytm-promoted-sparkles-text-search-renderer',
    'ytm-promoted-video-renderer',
    'ytm-companion-ad-renderer',
    'ytm-ad-slot-renderer',
    'ad-slot-renderer',
    'ytm-statement-banner-renderer',
    'ytm-banner-promo-renderer'
  ];

  // ---------- 1. Instant CSS hiding (follows settings) ----------
  function buildCss() {
    var list = [];
    if (state.cosmetic) { list = list.concat(genericSelectors); }
    if (state.yt && isYouTube) { list = list.concat(youtubeSelectors); }
    return list.length ? list.join(',\n') + ' { display: none !important; }' : '';
  }

  var css = '';

  function syncStyle() {
    css = buildCss();
    var el = document.getElementById(STYLE_ID);
    if (!css) {
      if (el) { el.remove(); }
      return;
    }
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
      (document.documentElement || document.head).appendChild(el);
    }
    if (el.textContent !== css) { el.textContent = css; }
  }

  syncStyle();

  // Re-inject if a site script removes our stylesheet
  new MutationObserver(function () {
    if (css && !document.getElementById(STYLE_ID)) { syncStyle(); }
  }).observe(document.documentElement, { childList: true });

  // ---------- 2. Settings ----------
  // Tells yt-inject.js (which cannot read extension storage) whether to run.
  // localStorage lets it know straight away on the next page load.
  function publishYouTubeState(on) {
    document.documentElement.setAttribute('data-adnan-yt', on ? 'on' : 'off');
    try {
      if (on) { localStorage.removeItem(YT_OFF_KEY); }
      else { localStorage.setItem(YT_OFF_KEY, '1'); }
    } catch (e) {}
  }

  function applySettings(s) {
    s = s || DEFAULTS;
    var paused = AdnanShield.pausedEntriesFor(host, s.pausedSites).length > 0;
    var on = s.shieldEnabled !== false && !paused;
    state.cosmetic = on && s.cosmetic !== false;
    state.yt = on && s.ytMode !== false;
    if (isYouTube) { publishYouTubeState(state.yt); }
    syncStyle();
  }

  function loadSettings() {
    try { chrome.storage.local.get(DEFAULTS, applySettings); } catch (e) {}
  }

  loadSettings();
  try {
    chrome.storage.onChanged.addListener(function () { loadSettings(); });
  } catch (e) {}

  // ---------- 3. YouTube player watcher ----------
  if (!isYouTube) { return; }

  var SKIP_SELECTORS = [
    '.ytp-ad-skip-button',
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button-modern',
    '.ytp-ad-skip-button-container button',
    'button.ytp-ad-skip-button-modern'
  ];

  var inAd = false;
  var prevMuted = false;
  var prevRate = 1;

  function clickSkipButtons() {
    for (var i = 0; i < SKIP_SELECTORS.length; i++) {
      var nodes = document.querySelectorAll(SKIP_SELECTORS[i]);
      for (var j = 0; j < nodes.length; j++) {
        try { nodes[j].click(); } catch (e) {}
      }
    }
  }

  function removeAntiAdblockPopup(video) {
    var msg = document.querySelector('ytd-enforcement-message-view-model');
    if (!msg) { return; }
    var dialog = msg.closest('tp-yt-paper-dialog') || msg;
    dialog.remove();
    var backdrops = document.querySelectorAll('tp-yt-iron-overlay-backdrop');
    for (var i = 0; i < backdrops.length; i++) { backdrops[i].remove(); }
    if (document.body) { document.body.style.removeProperty('overflow'); }
    document.documentElement.style.removeProperty('overflow');
    if (video && video.paused) { try { video.play(); } catch (e) {} }
  }

  function restoreVideo(video) {
    inAd = false;
    if (video) {
      video.muted = prevMuted;
      video.playbackRate = prevRate || 1;
    }
  }

  function tick() {
    var player = document.querySelector('.html5-video-player');
    var video = player ? player.querySelector('video') : null;

    if (!state.yt) {
      if (inAd) { restoreVideo(video); }
      return;
    }

    removeAntiAdblockPopup(video);

    if (!player) { return; }

    if (player.classList.contains('ad-showing')) {
      clickSkipButtons();
      if (!video) { return; }

      if (!inAd) {
        inAd = true;
        prevMuted = video.muted;
        prevRate = video.playbackRate;
        if (prevRate >= 16) { prevRate = 1; }
      }

      video.muted = true;

      var d = video.duration;
      if (isFinite(d) && d > 0 && d <= AD_MAX_SECONDS) {
        video.playbackRate = 16;
        if (video.currentTime < d - 0.1) {
          video.currentTime = d - 0.05;
        }
      }
    } else if (inAd) {
      restoreVideo(video);
    }
  }

  setInterval(tick, 250);
})();
