import fs from 'node:fs';
import path from 'node:path';

// Read files directly from the extension folder
export const MANIFEST_JSON = `{
  "manifest_version": 3,
  "name": "PaperIO Pilot - Human Level",
  "version": "2.0.0",
  "description": "Human-level steering helper for Paper.io 2 featuring border-highway anchoring, smooth U-turns, and safe trail ambushes.",
  "permissions": ["storage"],
  "host_permissions": [
    "https://paperio.site/*",
    "https://www.paperio.site/*",
    "*://paper-io.com/*",
    "*://*.paper-io.com/*",
    "*://paper-io2.com/*",
    "*://*.paper-io2.com/*"
  ],
  "action": {
    "default_title": "PaperIO Pilot",
    "default_popup": "popup.html"
  },
  "content_scripts": [
    {
      "matches": [
        "https://paperio.site/*",
        "https://www.paperio.site/*",
        "*://paper-io.com/*",
        "*://*.paper-io.com/*",
        "*://paper-io2.com/*",
        "*://*.paper-io2.com/*"
      ],
      "js": ["vision.js", "content.js"],
      "run_at": "document_idle"
    }
  ],
  "icons": {
    "16": "icons/icon16.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  }
}`;

export const POPUP_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>PaperIO Pilot</title>
    <link rel="stylesheet" href="popup.css" />
  </head>
  <body>
    <main>
      <header>
        <span class="mark">P</span>
        <div>
          <h1>PaperIO Pilot</h1>
          <p>Human-Level Strategic Steering</p>
        </div>
      </header>

      <section class="status-card">
        <div>
          <span class="eyebrow">AUTOPILOT</span>
          <strong id="status">Paused</strong>
        </div>
        <button id="toggle" class="toggle" type="button" aria-pressed="false">Start</button>
      </section>

      <div class="mode-section">
        <label class="eyebrow">TACTICAL MODE</label>
        <div class="mode-grid">
          <button id="modeSafe" class="mode-btn active" type="button">
            🛡️ Safe Player
            <small>Border Sweeper & U-Turns</small>
          </button>
          <button id="modePredator" class="mode-btn" type="button">
            ⚔️ Predator
            <small>Trail Ambush</small>
          </button>
        </div>
      </div>

      <section class="info-card">
        <div class="info-header">Human Rules Active</div>
        <ul class="rule-list">
          <li><strong>Border Anchor:</strong> Slides along outer wall highway.</li>
          <li><strong>Smooth U-Turns:</strong> Never 180° into self; arcs on parallel path.</li>
          <li><strong>Home Safety:</strong> Holds ground inside base when enemies approach.</li>
        </ul>
      </section>

      <div id="notice" class="notice" role="status">Open paperio.site to use the helper.</div>

      <footer>
        <span>Shortcut: <kbd>B</kbd> toggles autopilot</span>
        <button id="open" type="button">Open game ↗</button>
      </footer>
    </main>
    <script src="popup.js"></script>
  </body>
</html>`;

export const POPUP_CSS = `:root {
  color-scheme: dark;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  background: #08111f;
  color: #e7eef9;
}
* { box-sizing: border-box; }
body { width: 320px; margin: 0; }
main { padding: 16px; }
header { display: flex; align-items: center; gap: 11px; margin-bottom: 16px; }
.mark {
  width: 36px; height: 36px; display: grid; place-items: center;
  border-radius: 11px; background: linear-gradient(140deg, #22d3ee, #2563eb);
  font-weight: 900; color: #07111e; font-size: 19px;
}
h1 { font-size: 15px; font-weight: 800; margin: 0 0 2px; }
header p { font-size: 11px; color: #91a4bb; margin: 0; }
.status-card {
  display: flex; align-items: center; justify-content: space-between;
  border: 1px solid #24354c; background: #101d30; border-radius: 12px;
  padding: 12px 14px; margin-bottom: 14px;
}
.eyebrow { font-size: 10px; font-weight: 800; color: #8ba1bc; text-transform: uppercase; }
.toggle {
  border: 0; border-radius: 9px; padding: 8px 16px; background: #22d3ee;
  color: #04121c; font-weight: 800; font-size: 12px; cursor: pointer;
}
.toggle[aria-pressed="true"] { background: #fb7185; color: #22050c; }
.mode-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; }
.mode-btn {
  background: #101d30; border: 1px solid #24354c; color: #91a4bb;
  border-radius: 9px; padding: 8px 6px; font-size: 11px; font-weight: 700; cursor: pointer;
}
.mode-btn.active {
  background: rgba(34, 211, 238, 0.12); border-color: #22d3ee; color: #38bdf8;
}
.info-card { background: #0d1829; border: 1px solid #1f2f45; border-radius: 10px; padding: 10px 12px; margin-bottom: 14px; }
.rule-list { margin: 0; padding-left: 14px; font-size: 11px; color: #a6b6ca; line-height: 1.5; }
.notice { font-size: 11px; padding: 8px 10px; border-radius: 8px; background: #0e1a2b; color: #90a6c0; margin-bottom: 12px; }
footer { display: flex; align-items: center; justify-content: space-between; font-size: 10px; color: #879ab2; border-top: 1px solid #1a283c; padding-top: 10px; }
kbd { background: #1c2b40; border: 1px solid #334861; border-radius: 4px; padding: 2px 5px; color: #d7e4f5; font-weight: 700; }
footer button { border: 0; background: none; color: #67e8f9; font-weight: 600; cursor: pointer; }`;

export const POPUP_JS = `const toggle = document.querySelector('#toggle');
const status = document.querySelector('#status');
const modeSafe = document.querySelector('#modeSafe');
const modePredator = document.querySelector('#modePredator');
const notice = document.querySelector('#notice');
const openButton = document.querySelector('#open');

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isSupported(tab) {
  return /paperio\\.site|paper-io\\.com|paper-io2\\.com/i.test(tab?.url || '');
}

function render(enabled) {
  status.textContent = enabled ? 'Running' : 'Paused';
  toggle.textContent = enabled ? 'Pause' : 'Start';
  toggle.setAttribute('aria-pressed', String(enabled));
}

function renderMode(mode) {
  if (mode === 'predator') {
    modePredator.classList.add('active');
    modeSafe.classList.remove('active');
  } else {
    modeSafe.classList.add('active');
    modePredator.classList.remove('active');
  }
}

async function init() {
  const settings = await chrome.storage.local.get({ enabled: false, mode: 'safe' });
  render(settings.enabled);
  renderMode(settings.mode);

  const tab = await activeTab();
  if (!isSupported(tab)) {
    notice.textContent = 'Open paperio.site, then reload the page after installing.';
    toggle.disabled = true;
  } else {
    notice.textContent = 'Ready on this tab. Keep the game focused while running.';
  }
}

toggle.addEventListener('click', async () => {
  const tab = await activeTab();
  if (!isSupported(tab)) return;
  const enabled = toggle.getAttribute('aria-pressed') !== 'true';
  await chrome.storage.local.set({ enabled });
  render(enabled);
  notice.textContent = enabled ? 'Running. Press B or Pause to stop.' : 'Paused.';
  sendMessageToContent({ type: 'PILOT_SET_ENABLED', enabled });
});

modeSafe.addEventListener('click', async () => {
  renderMode('safe');
  await chrome.storage.local.set({ mode: 'safe' });
  sendMessageToContent({ type: 'PILOT_SET_MODE', mode: 'safe' });
});

modePredator.addEventListener('click', async () => {
  renderMode('predator');
  await chrome.storage.local.set({ mode: 'predator' });
  sendMessageToContent({ type: 'PILOT_SET_MODE', mode: 'predator' });
});

function sendMessageToContent(msg) {
  activeTab().then((tab) => {
    if (tab?.id) chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
  });
}

openButton.addEventListener('click', () => chrome.tabs.create({ url: 'https://paperio.site/' }));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    if (changes.enabled) render(changes.enabled.newValue);
    if (changes.mode) renderMode(changes.mode.newValue);
  }
});

init().catch(() => {
  notice.textContent = 'Could not read settings. Try reloading the extension.';
});`;

export const VISION_JS = `(() => {
  'use strict';
  const HUE_BINS = 12;

  function colorHue(r, g, b) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const saturation = max === 0 ? 0 : delta / max;
    if (saturation < 0.28 || max < 65) {
      if (max < 30) return -2;
      return -1;
    }
    let h;
    if (max === r) h = ((g - b) / delta + 6) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    return Math.floor((h * HUE_BINS) / 6) % HUE_BINS;
  }

  function scanLocalVision(ctx, width, height, rememberedHue = -1) {
    const cx = Math.floor(width / 2);
    const cy = Math.floor(height / 2);
    const boxRadius = 180;
    const x0 = Math.max(0, cx - boxRadius);
    const y0 = Math.max(0, cy - boxRadius);
    const w = Math.min(width - x0, boxRadius * 2);
    const h = Math.min(height - y0, boxRadius * 2);

    if (w < 40 || h < 40) return { reliable: false, inTerritory: false, homeHue: -1, rays: [], threats: [], trails: [] };

    const img = ctx.getImageData(x0, y0, w, h);
    const data = img.data;

    const getHueAt = (x, y) => {
      const lx = Math.round(x - x0);
      const ly = Math.round(y - y0);
      if (lx < 0 || lx >= w || ly < 0 || ly >= h) return -2;
      const idx = (ly * w + lx) * 4;
      return colorHue(data[idx], data[idx + 1], data[idx + 2]);
    };

    let homeHue = rememberedHue;
    if (homeHue < 0) {
      const hueCounts = new Map();
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
        for (const r of [22, 32, 42]) {
          const hue = getHueAt(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          if (hue >= 0) hueCounts.set(hue, (hueCounts.get(hue) || 0) + 1);
        }
      }
      let maxCount = 0;
      for (const [hue, count] of hueCounts) {
        if (count > maxCount) { maxCount = count; homeHue = hue; }
      }
    }

    if (homeHue < 0) return { reliable: false, inTerritory: false, homeHue: -1, rays: [], threats: [], trails: [] };

    let centerHomeVotes = 0;
    let centerTotal = 0;
    for (let dy = -6; dy <= 6; dy += 3) {
      for (let dx = -6; dx <= 6; dx += 3) {
        centerTotal++;
        if (getHueAt(cx + dx, cy + dy) === homeHue) centerHomeVotes++;
      }
    }
    const inTerritory = centerHomeVotes / centerTotal >= 0.32;

    const numRays = 16;
    const rays = [];
    const threats = [];
    const trails = [];
    let nearestWall = null;
    let minWallDist = Infinity;

    for (let i = 0; i < numRays; i++) {
      const angle = (i * 2 * Math.PI) / numRays;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      let homeDepth = 0;
      let hitWallDist = -1;
      let leftHome = false;

      for (let dist = 14; dist <= 170; dist += 6) {
        const sx = cx + cosA * dist;
        const sy = cy + sinA * dist;
        const hue = getHueAt(sx, sy);

        if (hue === -2) {
          hitWallDist = dist;
          if (dist < minWallDist) { minWallDist = dist; nearestWall = { angle, distance: dist }; }
          break;
        }

        if (hue === homeHue && !leftHome) homeDepth = dist;
        else if (hue !== homeHue && homeDepth > 0) leftHome = true;

        if (hue >= 0 && hue !== homeHue) {
          if (dist < 85) threats.push({ angle, distance: dist, hue });
          else if (dist < 130) trails.push({ angle, distance: dist, hue });
        }
      }

      rays.push({ angle, homeDepth, wallDist: hitWallDist });
    }

    return { reliable: true, inTerritory, homeHue, rays, threats, trails, nearestWall };
  }

  function pickExpansionHeading(vision, previousHeading = 0) {
    if (!vision.reliable || !vision.inTerritory || !vision.rays.length) return null;
    const candidates = vision.rays.filter((r) => r.homeDepth >= 16 && r.homeDepth <= 90);
    if (!candidates.length) return null;

    candidates.sort((a, b) => {
      const wallBonusA = a.wallDist > 0 && a.wallDist < 120 ? 15 : 0;
      const wallBonusB = b.wallDist > 0 && b.wallDist < 120 ? 15 : 0;
      const turnA = Math.abs(Math.atan2(Math.sin(a.angle - previousHeading), Math.cos(a.angle - previousHeading)));
      const turnB = Math.abs(Math.atan2(Math.sin(b.angle - previousHeading), Math.cos(b.angle - previousHeading)));
      return (b.homeDepth + wallBonusB - turnB * 8) - (a.homeDepth + wallBonusA - turnA * 8);
    });

    return candidates[0];
  }

  window.PaperIOHumanVision = { scanLocalVision, pickExpansionHeading };
})();`;

export const CONTENT_JS = `(() => {
  'use strict';
  if (window.__paperioPilotHumanLoaded) return;
  window.__paperioPilotHumanLoaded = true;

  const DEFAULTS = { enabled: false, mode: 'safe' };
  let settings = { ...DEFAULTS };

  let state = 'IN_BASE';
  let stateSince = 0;
  let statusMessage = 'Waiting for match canvas...';

  let currentSteerAngle = 0;
  let targetAngle = 0;
  let outboundAngle = 0;
  let sideSign = 1;

  let visionData = null;
  let rememberedHue = -1;
  let hud = null;

  const MAX_OUTBOUND_MS = 1200;
  const ARC_TURN_MS = 380;

  function ensureHud() {
    if (hud?.isConnected) return;
    hud = document.createElement('div');
    hud.id = 'paperio-pilot-hud';
    hud.style.cssText = [
      'position: fixed', 'z-index: 2147483647', 'right: 14px', 'top: 14px',
      'padding: 8px 12px', 'border: 1px solid #22d3ee', 'border-radius: 10px',
      'background: rgba(11, 23, 37, 0.92)', 'color: #e2e8f0',
      'font: 700 12px/1.4 system-ui, sans-serif', 'white-space: pre-line',
      'box-shadow: 0 6px 24px rgba(0,0,0,0.4)', 'pointer-events: none', 'user-select: none'
    ].join(';');
    document.documentElement.append(hud);
    paintHud();
  }

  function paintHud() {
    ensureHud();
    const modeLabel = settings.mode === 'predator' ? '⚔️ Predator' : '🛡️ Safe Player';
    hud.textContent = \`\${settings.enabled ? \`Pilot [\${modeLabel}]\` : 'Pilot Paused'} · Press B\\n\${statusMessage}\`;
    hud.style.borderColor = settings.enabled ? '#22d3ee' : '#475569';
  }

  function getCanvas() {
    const canvas = document.querySelector('#view, canvas');
    return canvas instanceof HTMLCanvasElement && canvas.width > 0 && canvas.height > 0 ? canvas : null;
  }

  function dispatchPointer(angle) {
    const canvas = getCanvas();
    if (!canvas) return;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const radius = 240;
    const targetX = cx + Math.cos(angle) * radius;
    const targetY = cy + Math.sin(angle) * radius;

    const mouseEv = new MouseEvent('mousemove', {
      clientX: targetX, clientY: targetY, pageX: targetX, pageY: targetY,
      screenX: targetX, screenY: targetY, bubbles: true, cancelable: true, view: window
    });
    window.dispatchEvent(mouseEv);
    document.dispatchEvent(mouseEv);
    canvas.dispatchEvent(mouseEv);
  }

  function scanVision() {
    const canvas = getCanvas();
    if (!canvas) { statusMessage = 'Waiting for game canvas...'; paintHud(); return; }
    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      visionData = window.PaperIOHumanVision.scanLocalVision(ctx, canvas.width, canvas.height, rememberedHue);
      if (visionData.reliable && visionData.inTerritory) rememberedHue = visionData.homeHue;
    } catch (err) { visionData = null; }
  }

  function updateHumanPilot(now) {
    if (!settings.enabled || !visionData || !visionData.reliable) return;
    const inBase = visionData.inTerritory;
    const threats = visionData.threats;
    const nearestWall = visionData.nearestWall;

    if (threats.length > 0) {
      const closestThreat = threats[0];
      if (inBase) {
        targetAngle = closestThreat.angle + Math.PI;
        state = 'IN_BASE';
        statusMessage = 'Opponent nearby · Holding ground in safe base';
        return;
      } else {
        const homeRay = visionData.rays.reduce((best, r) => (r.homeDepth > best.homeDepth ? r : best), visionData.rays[0]);
        targetAngle = homeRay.angle;
        state = 'LEG_RETURN_DOCK';
        statusMessage = 'Threat alert outside! Curving back to dock';
        return;
      }
    }

    if (nearestWall && nearestWall.distance < 45) {
      targetAngle = nearestWall.angle + Math.PI;
      return;
    }

    if (settings.mode === 'predator' && inBase && visionData.trails.length > 0) {
      const trail = visionData.trails[0];
      if (trail.distance < 65) {
        targetAngle = trail.angle;
        state = 'LEG_OUTBOUND';
        stateSince = now;
        outboundAngle = trail.angle;
        statusMessage = 'Swift surgical ambush on exposed trail!';
        return;
      }
    }

    if (inBase) {
      if (state !== 'IN_BASE') { state = 'IN_BASE'; stateSince = now; }
      if (now - stateSince < 150) { statusMessage = 'Loop secured · assessing boundary'; return; }
      const nextEdge = window.PaperIOHumanVision.pickExpansionHeading(visionData, outboundAngle);
      if (nextEdge) {
        outboundAngle = nextEdge.angle;
        targetAngle = outboundAngle;
        state = 'LEG_OUTBOUND';
        stateSince = now;
        sideSign = -sideSign;
        statusMessage = 'Initiating tight lawn-mower bite';
      }
      return;
    }

    const elapsed = now - stateSince;
    if (state === 'LEG_OUTBOUND') {
      if (elapsed >= MAX_OUTBOUND_MS) {
        state = 'LEG_ARC_TURN';
        stateSince = now;
        targetAngle = outboundAngle + sideSign * (Math.PI / 2);
        statusMessage = 'Sweeping smooth lateral arc (never 180° into trail)';
      } else {
        targetAngle = outboundAngle;
        statusMessage = \`Outbound run (\${Math.round(elapsed)}ms)\`;
      }
    } else if (state === 'LEG_ARC_TURN') {
      if (elapsed >= ARC_TURN_MS) {
        state = 'LEG_RETURN_DOCK';
        targetAngle = outboundAngle + Math.PI;
        statusMessage = 'Returning to base on parallel track';
      } else {
        targetAngle = outboundAngle + sideSign * (Math.PI / 2);
      }
    } else if (state === 'LEG_RETURN_DOCK') {
      targetAngle = outboundAngle + Math.PI;
      statusMessage = 'Docking into home territory to close loop';
    }
  }

  let lastScan = 0;
  function engineLoop(now) {
    if (now - lastScan >= 120) { lastScan = now; scanVision(); paintHud(); }
    updateHumanPilot(now);

    if (settings.enabled) {
      const angleDelta = Math.atan2(Math.sin(targetAngle - currentSteerAngle), Math.cos(targetAngle - currentSteerAngle));
      const maxTurnRate = 0.14;
      currentSteerAngle += Math.max(-maxTurnRate, Math.min(maxTurnRate, angleDelta));
      dispatchPointer(currentSteerAngle);
    }
    requestAnimationFrame(engineLoop);
  }

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key.toLowerCase() === 'b') {
      settings.enabled = !settings.enabled;
      void chrome.storage.local.set({ enabled: settings.enabled });
      statusMessage = settings.enabled ? 'Autopilot started' : 'Paused';
      paintHud();
    }
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'PILOT_SET_ENABLED') {
      settings.enabled = msg.enabled;
      statusMessage = msg.enabled ? 'Autopilot started' : 'Paused';
      paintHud();
    }
    if (msg.type === 'PILOT_SET_MODE') {
      settings.mode = msg.mode;
      statusMessage = \`Mode switched to \${msg.mode}\`;
      paintHud();
    }
  });

  chrome.storage.local.get(DEFAULTS, (stored) => {
    settings = { ...DEFAULTS, ...stored };
    paintHud();
  });

  requestAnimationFrame(engineLoop);
})();`;
