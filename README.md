# Adnan Shield (Manifest V3 Ad & Tracker Blocker)

Lightweight Chrome/Edge Manifest V3 extension built by **Mohammed Adnan** to block common ad networks, hide dynamically injected ad containers, and toggle per-site protection from a toolbar popup.

## Features
- **Declarative Network Blocking (`rules.json`):** Blocks major third-party ad and tracking endpoints via `chrome.declarativeNetRequest` while preserving video playback streams.
- **Dynamic Cosmetic Filtering (`cosmetic.js`):** Hides leftover ad slots and dynamically injected promotional containers using `MutationObserver`.
- **Live Blocked Counter (`background.js`):** Displays real-time blocked request counts per tab on the toolbar badge.
- **Per-Site Pause/Resume (`popup.html`, `popup.js`):** One-click domain allowlisting using dynamic `allowAllRequests` rules.

## Installation (Developer Mode)
1. Open `chrome://extensions` in Chrome or Edge.
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this project folder.
