const AD_SELECTORS = [
  "ins.adsbygoogle",
  "[id^='google_ads_iframe']",
  ".ad-banner",
  ".sponsored-ad",
  "ytd-ad-slot-renderer",
  "ytd-banner-promo-renderer",
  "ytm-promoted-sparkles-web-renderer",
  ".ytd-merch-shelf-renderer"
];

function hideAds(root = document) {
  if (!root || !root.querySelectorAll) return;
  const nodes = root.querySelectorAll(AD_SELECTORS.join(","));
  nodes.forEach((el) => {
    el.style.setProperty("display", "none", "important");
  });
}

hideAds();

document.addEventListener("DOMContentLoaded", () => hideAds());

const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    for (const node of mutation.addedNodes) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        hideAds(node);
      }
    }
  }
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true
});
