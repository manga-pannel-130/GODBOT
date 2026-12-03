import React from 'react';
import { PilotStudio } from './components/PilotStudio';
import { Zap, ShieldCheck } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Top Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/25 border border-cyan-400/40">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black text-white tracking-wider">PAPERIO PILOT</h1>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  v2.0 HUMAN-LEVEL
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Border Highway &bull; Smooth U-Turns &bull; Lawn-Mower Sweeping</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://paperio.site"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-cyan-400 hover:text-cyan-300 font-bold px-3 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 hover:bg-cyan-500/20 transition-all flex items-center gap-1.5"
            >
              <span>Target: paperio.site</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Studio View */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PilotStudio />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-5 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>PaperIO Pilot &bull; Smooth Continuous Mouse Steering &bull; Manifest V3 Certified</span>
          </div>
          <div className="text-slate-500 font-mono text-[11px]">
            In-game Autopilot Hotkey on paperio.site: <kbd className="px-1.5 py-0.5 bg-slate-900 rounded text-cyan-400 font-bold">B</kbd>
          </div>
        </div>
      </footer>
    </div>
  );
}
