(function () {
  'use strict';
  if (window.__adnanShieldMain) { return; }
  window.__adnanShieldMain = true;

  var AD_KEYS = ['adPlacements', 'adSlots', 'playerAds', 'adBreakHeartbeatParams'];

  // cosmetic.js publishes whether the YouTube skipper is off (by its own switch,
  // the main switch, or a paused site). The attribute arrives a moment after the
  // page starts, so until then use the value it saved on the previous load.
  function isOff() {
    try {
      var live = document.documentElement.getAttribute('data-adnan-yt');
      if (live) { return live === 'off'; }
      return localStorage.getItem('adnan-shield-yt-off') === '1';
    } catch (e) {
      return false;
    }
  }

  function clean(o) {
    if (!o || typeof o !== 'object') { return o; }
    for (var i = 0; i < AD_KEYS.length; i++) {
      if (AD_KEYS[i] in o) {
        try { delete o[AD_KEYS[i]]; } catch (e) {}
      }
    }
    return o;
  }

  function cleanAny(r) {
    if (isOff()) { return r; }
    try {
      if (r && typeof r === 'object') {
        clean(r);
        if (r.playerResponse) { clean(r.playerResponse); }
        if (r.response && r.response.playerResponse) { clean(r.response.playerResponse); }
      }
    } catch (e) {}
    return r;
  }

  // 1. Initial page load: ytInitialPlayerResponse
  var initial;
  try {
    Object.defineProperty(window, 'ytInitialPlayerResponse', {
      configurable: true,
      get: function () { return initial; },
      set: function (v) { initial = cleanAny(v); }
    });
  } catch (e) {}

  // 2. Any JSON parsed by the page
  var origParse = JSON.parse;
  JSON.parse = function () {
    return cleanAny(origParse.apply(this, arguments));
  };

  // 3. fetch().json() responses (video-to-video navigation)
  var origJson = Response.prototype.json;
  Response.prototype.json = function () {
    return origJson.apply(this, arguments).then(cleanAny);
  };
})();
