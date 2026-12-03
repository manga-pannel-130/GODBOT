import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import {
  MANIFEST_JSON,
  POPUP_HTML,
  POPUP_CSS,
  POPUP_JS,
  VISION_JS,
  CONTENT_JS,
} from '../engine/chromeExtensionFiles';
import {
  Download,
  Copy,
  Check,
  Shield,
  Zap,
  ExternalLink,
  Code2,
  Terminal,
  RotateCcw,
  Sword,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export const PilotStudio: React.FC = () => {
  const [activeCodeTab, setActiveCodeTab] = useState<'manifest.json' | 'content.js' | 'vision.js' | 'popup.html' | 'popup.css' | 'popup.js'>('content.js');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [simMode, setSimMode] = useState<'safe' | 'predator'>('safe');

  // Canvas simulator ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Download complete extension ZIP
  const handleDownloadZip = async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();
      zip.file('manifest.json', MANIFEST_JSON);
      zip.file('popup.html', POPUP_HTML);
      zip.file('popup.css', POPUP_CSS);
      zip.file('popup.js', POPUP_JS);
      zip.file('vision.js', VISION_JS);
      zip.file('content.js', CONTENT_JS);

      // Add icons
      const iconsFolder = zip.folder('icons');
      if (iconsFolder) {
        // Fetch generated icon files
        try {
          const res16 = await fetch('/extension/icons/icon16.png');
          const blob16 = await res16.blob();
          iconsFolder.file('icon16.png', blob16);

          const res48 = await fetch('/extension/icons/icon48.png');
          const blob48 = await res48.blob();
          iconsFolder.file('icon48.png', blob48);

          const res128 = await fetch('/extension/icons/icon128.png');
          const blob128 = await res128.blob();
          iconsFolder.file('icon128.png', blob128);
        } catch {
          // Fallback if fetch fails in static preview
        }
      }

      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'PaperIO-Pilot-Human-Level.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error bundling zip:', err);
    } finally {
      setIsZipping(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const getCodeContent = () => {
    switch (activeCodeTab) {
      case 'manifest.json':
        return MANIFEST_JSON;
      case 'content.js':
        return CONTENT_JS;
      case 'vision.js':
        return VISION_JS;
      case 'popup.html':
        return POPUP_HTML;
      case 'popup.css':
        return POPUP_CSS;
      case 'popup.js':
        return POPUP_JS;
    }
  };

  // Live Canvas Simulation of the Human U-Turn & Border Highway Strategy
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let t = 0;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const arenaRadius = 240;

    // Simulation state
    let playerX = cx - 120;
    let playerY = cy - 80;
    let playerAngle = 0;
    let trail: { x: number; y: number }[] = [];
    let phase = 0; // 0=out, 1=arc, 2=return, 3=docked
    let phaseTimer = 0;
    let sweepProgress = 0;

    const render = () => {
      t++;
      ctx.fillStyle = '#08111f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Arena boundary circle
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, arenaRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Home base (anchored along border)
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.beginPath();
      ctx.arc(cx - 130, cy - 70, 75, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0891b2';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Border highway strip along wall
      ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, arenaRadius, Math.PI * 0.9, Math.PI * 1.45);
      ctx.arc(cx, cy, arenaRadius - 35, Math.PI * 1.45, Math.PI * 0.9, true);
      ctx.closePath();
      ctx.fill();

      // Human-Level U-Turn Cycle Simulation
      phaseTimer++;
      const speed = 2.4;

      if (phase === 0) {
        // Leg 1: Outbound run (perpendicular to base edge)
        playerX += Math.cos(playerAngle) * speed;
        playerY += Math.sin(playerAngle) * speed;
        trail.push({ x: playerX, y: playerY });
        if (phaseTimer > 18) {
          phase = 1;
          phaseTimer = 0;
        }
      } else if (phase === 1) {
        // Leg 2: Smooth lateral arc (turning +90° gently, avoiding self-trail)
        playerAngle += 0.12;
        playerX += Math.cos(playerAngle) * speed;
        playerY += Math.sin(playerAngle) * speed;
        trail.push({ x: playerX, y: playerY });
        if (phaseTimer > 14) {
          phase = 2;
          phaseTimer = 0;
        }
      } else if (phase === 2) {
        // Leg 3: Return on parallel lane directly back into base
        playerAngle += 0.08;
        playerX += Math.cos(playerAngle) * speed;
        playerY += Math.sin(playerAngle) * speed;
        trail.push({ x: playerX, y: playerY });

        // Touch base
        if (Math.hypot(playerX - (cx - 130), playerY - (cy - 70)) < 70) {
          phase = 3;
          phaseTimer = 0;
          trail = [];
        }
      } else {
        // Leg 4: Docked inside base (0.2s pause before next lawn-mower bite)
        playerAngle += 0.04;
        playerX += Math.cos(playerAngle) * (speed * 0.5);
        playerY += Math.sin(playerAngle) * (speed * 0.5);
        if (phaseTimer > 15) {
          phase = 0;
          phaseTimer = 0;
          sweepProgress += 0.15;
          playerAngle = Math.PI * 0.25 + Math.sin(sweepProgress) * 0.3;
        }
      }

      // Draw Trail
      if (trail.length > 1) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(trail[0].x, trail[0].y);
        for (let i = 1; i < trail.length; i++) {
          ctx.lineTo(trail[i].x, trail[i].y);
        }
        ctx.stroke();
      }

      // Draw Avatar
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(playerX, playerY, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Heading indicator
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(playerX, playerY);
      ctx.lineTo(playerX + Math.cos(playerAngle) * 16, playerY + Math.sin(playerAngle) * 16);
      ctx.stroke();

      // Draw wandering opponent with trail in Predator mode
      const oppX = cx + 80 + Math.sin(t * 0.03) * 40;
      const oppY = cy + 40 + Math.cos(t * 0.03) * 40;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(oppX, oppY, 8, 0, Math.PI * 2);
      ctx.fill();

      // Text status overlay
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(
        phase === 0
          ? 'Phase 1: Short Outbound Bite (35px)'
          : phase === 1
          ? 'Phase 2: Smooth Lateral Arc (Separating from trail)'
          : phase === 2
          ? 'Phase 3: Parallel Track Return to Dock'
          : 'Phase 4: Docked in Home Color (Loop Secured)',
        20,
        30
      );

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [simMode]);

  const STOP_CMD = `for (let i = 1; i < 99999; i++) window.clearInterval(i); document.getElementById('paperio-pilot-hud')?.remove(); console.log('Pilot stopped!');`;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Kill Console Command Reminder */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <Terminal className="w-4 h-4 text-cyan-400" />
          <span>If you have an old script running in the console, refresh the tab (<kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-cyan-300">F5</kbd>) or paste:</span>
        </div>
        <button
          onClick={() => handleCopy(STOP_CMD, 'stop')}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-400 font-mono text-[11px] rounded-lg border border-slate-700 flex items-center gap-1.5"
        >
          {copiedKey === 'stop' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedKey === 'stop' ? 'Copied Kill One-Liner' : 'Copy Kill Script'}</span>
        </button>
      </div>

      {/* Main Download & Action Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-cyan-500/30 rounded-2xl p-6 lg:p-8 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-cyan-400" /> PaperIO Pilot v2.0
            </span>
            <span className="text-xs text-emerald-400 font-semibold font-mono">Normal Human-Level Strategy</span>
          </div>
          <h2 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
            Border Highway & Smooth U-Turn Steering Helper
          </h2>
          <p className="text-slate-300 text-sm mt-1.5 leading-relaxed">
            Replaces reckless open-field loops with real human tactics: anchors on the outer map perimeter, executes tight parallel U-turn sweeps, and uses in-base invulnerability to win matches steadily.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <button
            onClick={handleDownloadZip}
            disabled={isZipping}
            className="px-6 py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2.5 shadow-xl shadow-cyan-500/30 transition-all cursor-pointer"
          >
            <Download className="w-5 h-5 text-slate-950" />
            <span>{isZipping ? 'Packaging...' : 'Download Extension (.ZIP)'}</span>
          </button>

          <a
            href="https://paperio.site"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs border border-slate-700 flex items-center justify-center gap-1.5 transition-all"
          >
            <span>Open paperio.site</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </a>
        </div>
      </div>

      {/* The 4 Core Human Meta Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1.5 shadow">
          <span className="font-bold text-cyan-400 flex items-center gap-1.5 text-sm">
            <Shield className="w-4 h-4" /> 1. Border Highway Anchor
          </span>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            Hugs the outer arena boundary wall. Turning the outer rim into your color cuts attack angles exactly in half and protects one entire flank.
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1.5 shadow">
          <span className="font-bold text-emerald-400 flex items-center gap-1.5 text-sm">
            <RotateCcw className="w-4 h-4" /> 2. Smooth U-Turn Bites
          </span>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            Never turns 180° back on itself. Moves out 35px, curves +90° laterally, then returns on a parallel lane to avoid self-trail collisions.
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1.5 shadow">
          <span className="font-bold text-amber-400 flex items-center gap-1.5 text-sm">
            <CheckCircle2 className="w-4 h-4" /> 3. Lawn-Mower Sweeps
          </span>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            From the border highway, sweeps back and forth in concentric parallel rows (like mowing a lawn), keeping the exposed trail short.
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-1.5 shadow">
          <span className="font-bold text-rose-400 flex items-center gap-1.5 text-sm">
            <Sword className="w-4 h-4" /> 4. Safe Base Bait Trap
          </span>
          <p className="text-slate-400 leading-relaxed text-[11px]">
            You are 100% invincible inside your base. When rivals approach, holds ground inside color. If they invade, strikes their trail for zero risk!
          </p>
        </div>
      </div>

      {/* Live Visual Simulation: Watch Human Strategy in Action */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              Live Simulation: Border Highway & Lawn-Mower Sweeping
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Simulating the exact U-turn trajectory and border anchoring executed by PaperIO Pilot.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSimMode('safe')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                simMode === 'safe' ? 'bg-cyan-600 text-white shadow' : 'bg-slate-800 text-slate-400'
              }`}
            >
              🛡️ Safe Mode
            </button>
            <button
              onClick={() => setSimMode('predator')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                simMode === 'predator' ? 'bg-rose-600 text-white shadow' : 'bg-slate-800 text-slate-400'
              }`}
            >
              ⚔️ Predator Mode
            </button>
          </div>
        </div>

        <div className="relative aspect-video max-w-2xl mx-auto rounded-xl overflow-hidden border border-slate-800 bg-slate-950 flex items-center justify-center">
          <canvas ref={canvasRef} width={640} height={360} className="w-full h-full block" />
        </div>
      </div>

      {/* Extension Code Inspector */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 mb-4 gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">Extension Source Code</h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 font-mono text-xs">
            {(['content.js', 'vision.js', 'manifest.json', 'popup.html', 'popup.css', 'popup.js'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveCodeTab(tab)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeCodeTab === tab ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-slate-400 font-mono">{activeCodeTab}</span>
          <button
            onClick={() => handleCopy(getCodeContent(), activeCodeTab)}
            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 text-xs font-semibold flex items-center gap-1.5 border border-slate-700"
          >
            {copiedKey === activeCodeTab ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedKey === activeCodeTab ? 'Copied!' : `Copy ${activeCodeTab}`}</span>
          </button>
        </div>

        <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-xs text-slate-300 max-h-96 overflow-y-auto shadow-inner">
          <pre>{getCodeContent()}</pre>
        </div>
      </div>
    </div>
  );
};
