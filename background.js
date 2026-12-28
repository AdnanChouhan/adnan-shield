importScripts('shared.js', 'panel.js');

// Chrome resets the ruleset to "enabled" when the extension updates,
// so re-apply the saved settings on install, update and browser start.
function restore() {
  chrome.declarativeNetRequest.setExtensionActionOptions({
    displayActionCountAsBadgeText: true
  });
  chrome.action.setBadgeBackgroundColor({ color: '#0a6cf0' });
  chrome.action.setBadgeTextColor({ color: '#ffffff' });
  AdnanShield.syncRules().catch(function (e) {
    console.error('Adnan Shield: could not apply rules', e);
  });
}

chrome.runtime.onInstalled.addListener(restore);
chrome.runtime.onStartup.addListener(restore);

// ---------- Floating panel ----------

// Each panel gets a one-time token, so a website cannot load popup.html
// itself and trick someone into clicking its buttons.
async function openPanel(tabId) {
  var token = crypto.randomUUID();
  await chrome.storage.session.set({ ['panel:' + token]: tabId });
  await chrome.scripting.executeScript({
    target: { tabId: tabId },
    func: toggleAdnanPanel,
    args: [token]
  });
}

chrome.action.onClicked.addListener(async function (tab) {
  try {
    await openPanel(tab.id);
  } catch (e) {
    // Chrome's own pages do not allow injection: use the normal popup there.
    await chrome.action.setPopup({ popup: 'popup.html' });
    try { await chrome.action.openPopup({ windowId: tab.windowId }); }
    finally { await chrome.action.setPopup({ popup: '' }); }
  }
});

// A change made in the panel reloads the page, which removes the panel. Bring it back.
chrome.runtime.onMessage.addListener(function (msg, sender) {
  if (msg.type !== 'reload-with-panel' || !sender.tab) { return; }
  chrome.storage.session.set({ reopen: sender.tab.id }).then(function () {
    chrome.tabs.reload(sender.tab.id);
  });
});

chrome.tabs.onUpdated.addListener(async function (tabId, info) {
  if (info.status !== 'complete') { return; }
  var saved = await chrome.storage.session.get('reopen');
  if (saved.reopen !== tabId) { return; }
  await chrome.storage.session.remove('reopen');
  openPanel(tabId).catch(function () {});
});
