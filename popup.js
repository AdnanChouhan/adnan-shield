function domainToRuleId(domain) {
  let hash = 10000;
  for (let i = 0; i < domain.length; i++) {
    hash = ((hash * 31) + domain.charCodeAt(i)) % 800000;
  }
  return hash + 10000;
}

async function init() {
  const domainEl = document.getElementById("domain");
  const statusEl = document.getElementById("status");
  const btn = document.getElementById("toggleBtn");

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !tab.url.startsWith("http")) {
    domainEl.textContent = "System or internal page";
    btn.disabled = true;
    btn.textContent = "Unavailable here";
    return;
  }

  const domain = new URL(tab.url).hostname;
  const ruleId = domainToRuleId(domain);
  domainEl.textContent = domain;

  async function refreshUI() {
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    const isPaused = rules.some((r) => r.id === ruleId);
    statusEl.textContent = isPaused ? "Paused" : "Active";
    btn.textContent = isPaused ? "Resume on this site" : "Pause on this site";
    btn.classList.toggle("paused", isPaused);
    return isPaused;
  }

  await refreshUI();

  btn.addEventListener("click", async () => {
    const isPaused = await refreshUI();
    if (isPaused) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [ruleId]
      });
    } else {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [ruleId],
        addRules: [
          {
            id: ruleId,
            priority: 10,
            action: { type: "allowAllRequests" },
            condition: {
              requestDomains: [domain],
              resourceTypes: ["main_frame", "sub_frame"]
            }
          }
        ]
      });
    }
    await refreshUI();
    chrome.tabs.reload(tab.id);
  });
}

init();
