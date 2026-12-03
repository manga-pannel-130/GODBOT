# PaperIO Pilot - Human Level

PaperIO Pilot is an ultra-lightweight, high-win-rate Chrome extension engineered for Paper.io 2 (`https://paperio.site`). It implements real human-level strategic play:

- **Border Highway Method:** Anchors expansion along the map perimeter wall to cut exposure angles in half.
- **Tight U-Shaped Loops (Lawn-Mower):** Replaces reckless circular runs with controlled, parallel bites. Never pulls a sharp 180° turn into its own trail.
- **Defensive Base Advantage:** Exploits in-base invulnerability. When an opponent approaches, holds ground inside owned territory and baits overextending rivals into traps.
- **Two Tactical Modes:**
  - 🛡️ **Safe Player:** 100% win-rate focus with tight lawn-mower U-turns and border anchoring.
  - ⚔️ **Predator:** Ambulant trail interception targeting overextending opponents.

## Build and Load

1. Run `npm run build` or download the pre-packaged ZIP.
2. In Chrome / Opera / Brave / Edge, open `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `extension` folder.
5. Open `https://paperio.site`, start a match, and press **B** to toggle autopilot.
