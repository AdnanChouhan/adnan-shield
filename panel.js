// Injected into the page by background.js when the toolbar icon is clicked.
// It is sent as a function, so it must not use anything defined outside itself.
function toggleAdnanPanel(token) {
  if (window.__adnanPanelClose) { window.__adnanPanelClose(); return; }

  var dark = matchMedia('(prefers-color-scheme: dark)').matches;
  var solid = matchMedia('(prefers-reduced-transparency: reduce)').matches;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function style(el, props) {
    Object.keys(props).forEach(function (k) { el.style.setProperty(k, props[k], 'important'); });
  }

  // The closed shadow root keeps the page's scripts and styles out.
  var host = document.createElement('div');
  style(host, {
    all: 'initial', position: 'fixed', inset: '12px 12px auto auto', margin: '0', padding: '0',
    border: '0', background: 'transparent', overflow: 'visible', 'z-index': '2147483647'
  });
  host.setAttribute('popover', 'manual');

  var glass = document.createElement('div');
  var tint = dark ? 'rgba(12, 24, 48, ' + (solid ? 1 : 0.58) + ')' : 'rgba(232, 243, 255, ' + (solid ? 1 : 0.62) + ')';
  var rim = dark ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.95)';
  style(glass, {
    width: '344px', 'border-radius': '32px', overflow: 'hidden', background: tint,
    'backdrop-filter': solid ? 'none' : 'blur(26px) saturate(1.8)',
    'box-shadow': 'inset 0 1px 1px ' + rim + ', inset 0 0 0 1px rgba(255,255,255,.16), 0 18px 50px rgba(0,10,40,.42)',
    'transform-origin': 'top right'
  });

  var frame = document.createElement('iframe');
  frame.title = 'Adnan Shield';
  frame.src = chrome.runtime.getURL('popup.html') + '#' + token;
  style(frame, {
    display: 'block', width: '344px', height: '382px', 'max-height': 'calc(100vh - 24px)',
    border: '0', background: 'transparent', 'color-scheme': 'light dark'
  });

  glass.appendChild(frame);
  host.attachShadow({ mode: 'closed' }).appendChild(glass);

  function onMessage(e) {
    if (e.source !== frame.contentWindow || !e.data) { return; }
    if (e.data.adnanClose) { close(); }
    if (e.data.adnanHeight > 0) { style(frame, { height: Math.ceil(e.data.adnanHeight) + 'px' }); }
  }
  function onKey(e) { if (e.key === 'Escape') { close(); } }
  function onPointer(e) { if (e.target !== host) { close(); } }
  function close() {
    window.removeEventListener('message', onMessage);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('pointerdown', onPointer, true);
    window.__adnanPanelClose = null;
    host.remove();
  }

  window.addEventListener('message', onMessage);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('pointerdown', onPointer, true);
  window.__adnanPanelClose = close;

  document.documentElement.appendChild(host);
  try { host.showPopover(); } catch (e) {}
  if (!still) {
    glass.animate(
      [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }],
      { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1)' }
    );
  }
}
