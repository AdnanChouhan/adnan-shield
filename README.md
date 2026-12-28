# Adnan Shield (Manifest V3 Ad & Tracker Blocker)

Lightweight Chrome/Edge Manifest V3 extension built by **Mohammed Adnan** to block common ad networks, hide dynamically injected ad containers, and toggle per-site protection from a toolbar popup.

## Features
- **Declarative Network Blocking (`rules.json`):** Blocks major third-party ad and tracking endpoints via `chrome.declarativeNetRequest` while preserving video playback streams.
- **Dynamic Cosmetic Filtering (`cosmetic.js`):** Hides leftover ad slots and dynamically injected promotional containers using an injected stylesheet.
- **YouTube Ad Skipping (`cosmetic.js`, `yt-inject.js`):** Removes ad data from the player and mutes or skips ads that still appear.
- **Live Blocked Counter (`background.js`):** Displays real-time blocked request counts per tab on the toolbar badge, and restores your saved settings after an update.
- **Per-Site Pause/Resume (`popup.html`, `popup.js`):** One-click domain allowlisting that turns off blocking, ad hiding and the YouTube skipper on that site and its subdomains.

- **Floating Glass Panel (`panel.js`):** Opens the controls inside the webpage as a glass panel. Chrome's own pages use the normal popup.
- **Shared settings (`shared.js`):** One place that stores settings and applies them to Chrome's rules.

## Installation (Developer Mode)
1. Open `chrome://extensions` in Chrome or Edge.
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this project folder.
