import { Activity, ShieldAlert, Cpu } from 'lucide-react';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full glass-panel border-b border-white/5 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400">
          <Cpu className="w-6 h-6 animate-pulse" />
        </div>
        <div>
          <span className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            CITYPULSE <span className="text-xs bg-indigo-500 text-white px-2 py-0.5 rounded-full font-semibold">AI</span>
          </span>
          <p className="text-[10px] text-gray-400 tracking-wider uppercase font-semibold">Decision Intelligence Platform</p>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="hidden md:flex items-center gap-3 text-xs bg-slate-900/50 border border-white/5 rounded-xl px-3 py-1.5 text-gray-400">
          <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>Spring Boot API: Connected</span>
        </div>
        <div className="hidden md:flex items-center gap-3 text-xs bg-slate-900/50 border border-white/5 rounded-xl px-3 py-1.5 text-gray-400">
          <ShieldAlert className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
          <span>FastAPI ML: Connected</span>
        </div>
      </div>
    </header>
  );
}
