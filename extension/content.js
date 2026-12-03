(() => {
  'use strict';

  if (window.__paperioPilotHumanLoaded) return;
  window.__paperioPilotHumanLoaded = true;

  console.log('%c[PaperIO Pilot]%c Human-Level Strategy Engine Initializing...', 'color:#22d3ee;font-weight:900;', 'color:#fff;');

  const DEFAULTS = { enabled: false, mode: 'safe' };
  let settings = { ...DEFAULTS };

  // Tactical States
  // 'IN_BASE' -> 'LEG_OUTBOUND' -> 'LEG_ARC_TURN' -> 'LEG_RETURN_DOCK'
  let state = 'IN_BASE';
  let stateSince = 0;
  let statusMessage = 'Waiting for match canvas...';

  // Headings (radians)
  let currentSteerAngle = 0;
  let targetAngle = 0;
  let outboundAngle = 0;
  let sideSign = 1;

  let visionData = null;
  let rememberedHue = -1;
  let hud = null;

  // Timers
  const MAX_OUTBOUND_MS = 1200; // 1.2s max bite (approx 35-45px)
  const ARC_TURN_MS = 380;      // 0.38s smooth side-step (never 180° into own trail!)

  function ensureHud() {
    if (hud?.isConnected) return;
    hud = document.createElement('div');
    hud.id = 'paperio-pilot-hud';
    hud.style.cssText = [
      'position: fixed',
      'z-index: 2147483647',
      'right: 14px',
      'top: 14px',
      'padding: 8px 12px',
      'border: 1px solid #22d3ee',
      'border-radius: 10px',
      'background: rgba(11, 23, 37, 0.92)',
      'color: #e2e8f0',
      'font: 700 12px/1.4 system-ui, sans-serif',
      'white-space: pre-line',
      'box-shadow: 0 6px 24px rgba(0,0,0,0.4)',
      'pointer-events: none',
      'user-select: none',
    ].join(';');
    document.documentElement.append(hud);
    paintHud();
  }

  function paintHud() {
    ensureHud();
    const modeLabel = settings.mode === 'predator' ? '⚔️ Predator' : '🛡️ Safe Player';
    hud.textContent = `${settings.enabled ? `Pilot [${modeLabel}]` : 'Pilot Paused'} · Press B\n${statusMessage}`;
    hud.style.borderColor = settings.enabled ? '#22d3ee' : '#475569';
  }

  function getCanvas() {
    const canvas = document.querySelector('#view, canvas');
    return canvas instanceof HTMLCanvasElement && canvas.width > 0 && canvas.height > 0 ? canvas : null;
  }

  // Smooth 60 FPS Mouse Pointer Dispatch
  function dispatchPointer(angle) {
    const canvas = getCanvas();
    if (!canvas) return;

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const radius = 240;

    const targetX = cx + Math.cos(angle) * radius;
    const targetY = cy + Math.sin(angle) * radius;

    const mouseEv = new MouseEvent('mousemove', {
      clientX: targetX,
      clientY: targetY,
      pageX: targetX,
      pageY: targetY,
      screenX: targetX,
      screenY: targetY,
      bubbles: true,
      cancelable: true,
      view: window,
    });

    window.dispatchEvent(mouseEv);
    document.dispatchEvent(mouseEv);
    canvas.dispatchEvent(mouseEv);
  }

  // Visual Scan (every 120ms)
  function scanVision() {
    const canvas = getCanvas();
    if (!canvas) {
      statusMessage = 'Waiting for game canvas...';
      paintHud();
      return;
    }

    try {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      visionData = window.PaperIOHumanVision.scanLocalVision(ctx, canvas.width, canvas.height, rememberedHue);
      if (visionData.reliable && visionData.inTerritory) {
        rememberedHue = visionData.homeHue;
      }
    } catch (err) {
      visionData = null;
    }
  }

  // Human-Level Decision Cycle (Every Frame)
  function updateHumanPilot(now) {
    if (!settings.enabled || !visionData || !visionData.reliable) return;

    const inBase = visionData.inTerritory;
    const threats = visionData.threats;
    const nearestWall = visionData.nearestWall;

    // 1. DEFENSIVE THREAT RESPONSE (Human Rule: Base Invulnerability Trap)
    if (threats.length > 0) {
      const closestThreat = threats[0];

      if (inBase) {
        // Human moves deeper inside own territory, refusing to step out
        const retreatAngle = closestThreat.angle + Math.PI;
        targetAngle = retreatAngle;
        state = 'IN_BASE';
        statusMessage = 'Opponent nearby · Holding ground in safe base';
        return;
      } else {
        // Outside! Abort immediately with a tight curve toward nearest base
        const homeRay = visionData.rays.reduce((best, r) => (r.homeDepth > best.homeDepth ? r : best), visionData.rays[0]);
        targetAngle = homeRay.angle;
        state = 'LEG_RETURN_DOCK';
        statusMessage = 'Threat alert outside! Curving back to dock';
        return;
      }
    }

    // 2. WALL REPULSION
    if (nearestWall && nearestWall.distance < 45) {
      targetAngle = nearestWall.angle + Math.PI; // Slide alongside wall
      return;
    }

    // 3. PREDATOR MODE: Ambush nearby exposed trail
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

    // 4. LAWN-MOWER U-TURN STATE MACHINE (Safe Player)
    if (inBase) {
      if (state !== 'IN_BASE') {
        // Closed loop! Captured territory!
        state = 'IN_BASE';
        stateSince = now;
      }

      // Rest inside base for 0.15s to assess and clear
      if (now - stateSince < 150) {
        statusMessage = 'Loop secured · assessing boundary';
        return;
      }

      // Find next boundary edge
      const nextEdge = window.PaperIOHumanVision.pickExpansionHeading(visionData, outboundAngle);
      if (nextEdge) {
        outboundAngle = nextEdge.angle;
        targetAngle = outboundAngle;
        state = 'LEG_OUTBOUND';
        stateSince = now;
        // Alternate side arc direction (+90° vs -90°) to mow lawn back and forth
        sideSign = -sideSign;
        statusMessage = 'Initiating tight lawn-mower bite';
      }
      return;
    }

    // Outside territory: Execute smooth U-turn legs
    const elapsed = now - stateSince;

    if (state === 'LEG_OUTBOUND') {
      if (elapsed >= MAX_OUTBOUND_MS) {
        // Start smooth lateral curve
        state = 'LEG_ARC_TURN';
        stateSince = now;
        targetAngle = outboundAngle + sideSign * (Math.PI / 2);
        statusMessage = 'Sweeping smooth lateral arc (never 180° into trail)';
      } else {
        targetAngle = outboundAngle;
        statusMessage = `Outbound run (${Math.round(elapsed)}ms)`;
      }
    } else if (state === 'LEG_ARC_TURN') {
      if (elapsed >= ARC_TURN_MS) {
        // Complete U-turn: head back to home base on parallel path
        state = 'LEG_RETURN_DOCK';
        targetAngle = outboundAngle + Math.PI; // Direct parallel return
        statusMessage = 'Returning to base on parallel track';
      } else {
        targetAngle = outboundAngle + sideSign * (Math.PI / 2);
      }
    } else if (state === 'LEG_RETURN_DOCK') {
      // Aim at nearest owned territory
      targetAngle = outboundAngle + Math.PI;
      statusMessage = 'Docking into home territory to close loop';
    }
  }

  // Main 60 FPS Engine Loop
  let lastScan = 0;
  function engineLoop(now) {
    // Scan vision every 120ms
    if (now - lastScan >= 120) {
      lastScan = now;
      scanVision();
      paintHud();
    }

    // Update Pilot Decision
    updateHumanPilot(now);

    // Smooth Angular Steering (clamp angular turn speed like human hand)
    if (settings.enabled) {
      const angleDelta = Math.atan2(Math.sin(targetAngle - currentSteerAngle), Math.cos(targetAngle - currentSteerAngle));
      const maxTurnRate = 0.14; // smooth human turn arc
      currentSteerAngle += Math.max(-maxTurnRate, Math.min(maxTurnRate, angleDelta));

      dispatchPointer(currentSteerAngle);
    }

    requestAnimationFrame(engineLoop);
  }

  // Hotkey [B] to toggle autopilot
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

  // Listen for popup messages
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'PILOT_SET_ENABLED') {
      settings.enabled = msg.enabled;
      statusMessage = msg.enabled ? 'Autopilot started' : 'Paused';
      paintHud();
    }
    if (msg.type === 'PILOT_SET_MODE') {
      settings.mode = msg.mode;
      statusMessage = `Mode switched to ${msg.mode}`;
      paintHud();
    }
  });

  // Load settings
  chrome.storage.local.get(DEFAULTS, (stored) => {
    settings = { ...DEFAULTS, ...stored };
    paintHud();
  });

  // Start Loop
  requestAnimationFrame(engineLoop);
})();
