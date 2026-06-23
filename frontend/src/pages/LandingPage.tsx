import { useNavigate } from 'react-router-dom';
import { 
  Shield, User, Truck, Flame, ArrowRight, 
  Database, Cpu, Lightbulb, Compass, HelpCircle
} from 'lucide-react';

export default function LandingPage() {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/login');
  };

  const cards = [
    {
      role: 'Citizen',
      desc: 'Find the safest and fastest route.',
      icon: User,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      action: 'Search Routes'
    },
    {
      role: 'Traffic Police',
      desc: 'Monitor incidents and manage traffic.',
      icon: Shield,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      action: 'Control Room'
    },
    {
      role: 'Emergency',
      desc: 'Reach patients faster.',
      icon: Flame,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      action: 'Rescue Console'
    },
    {
      role: 'Flipkart Logistics',
      desc: 'Optimize deliveries using AI.',
      icon: Truck,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      action: 'Logistics Hub'
    }
  ];

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-[#0F172A] font-sans flex flex-col overflow-y-auto selection:bg-blue-500/10">
      
      {/* Top Navigation */}
      <header className="w-full bg-white border-b border-[#E2E8F0] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center text-white shadow-sm">
              <Cpu className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight uppercase">CityPulse AI</span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#0F172A]/70">
            <a href="#features" className="hover:text-[#2563EB] transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-[#2563EB] transition-colors">How It Works</a>
            <a href="#tech" className="hover:text-[#2563EB] transition-colors">Technology</a>
          </nav>

          <button 
            onClick={handleGetStarted}
            className="premium-btn premium-btn-primary py-2 px-5 text-sm"
          >
            Login
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="text-[44px] sm:text-[52px] font-extrabold tracking-tight text-[#0F172A] leading-[1.1] max-w-[70ch]">
            See Your City's Traffic in Real Time
          </h1>
          
          <p className="text-slate-500 text-lg leading-relaxed max-w-[70ch]">
            CityPulse AI helps you travel smarter, avoid accidents, reach emergencies faster, and deliver packages on time — all powered by live Bengaluru traffic data.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <button
              onClick={handleGetStarted}
              className="premium-btn premium-btn-primary shadow-lg shadow-blue-500/10"
            >
              Get Started
            </button>
            <button
              onClick={handleGetStarted}
              className="premium-btn premium-btn-secondary"
            >
              Watch Demo
            </button>
          </div>
        </div>

        {/* City Illustration */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-[20px] p-6 shadow-sm relative overflow-hidden aspect-[4/3] flex items-center justify-center">
            <svg className="w-11/12 h-11/12 text-slate-100" viewBox="0 0 400 300" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="10" y="10" width="380" height="280" rx="16" fill="#F8FAFC" />
              <line x1="50" y1="10" x2="50" y2="290" stroke="#E2E8F0" strokeWidth="6" />
              <line x1="150" y1="10" x2="150" y2="290" stroke="#E2E8F0" strokeWidth="6" />
              <line x1="250" y1="10" x2="250" y2="290" stroke="#E2E8F0" strokeWidth="6" />
              <line x1="350" y1="10" x2="350" y2="290" stroke="#E2E8F0" strokeWidth="6" />
              <line x1="10" y1="80" x2="390" y2="80" stroke="#E2E8F0" strokeWidth="6" />
              <line x1="10" y1="180" x2="390" y2="180" stroke="#E2E8F0" strokeWidth="6" />
              <path d="M 50 180 L 150 180 L 150 80 L 350 80" stroke="#2563EB" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="50" cy="180" r="10" fill="#2563EB" />
              <circle cx="50" cy="180" r="4" fill="#ffffff" />
              <circle cx="350" cy="80" r="10" fill="#22C55E" />
              <circle cx="350" cy="80" r="4" fill="#ffffff" />
              <circle cx="150" cy="180" r="8" fill="#F59E0B" />
              <circle cx="150" cy="120" r="6" fill="#7C3AED" />
            </svg>
            <div className="absolute bottom-6 left-8 bg-white border border-[#E2E8F0] rounded-[14px] p-3 shadow-sm flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              <span className="text-[11px] text-[#0F172A]/60 font-bold uppercase tracking-wider">Predictive Agent Active</span>
            </div>
          </div>
        </div>
      </section>

      {/* Stakeholder Selection Cards Section */}
      <section id="features" className="w-full bg-white border-y border-[#E2E8F0] py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl font-extrabold tracking-tight">Who are you?</h2>
            <p className="text-[#0F172A]/70 text-sm">Choose your role and see a dashboard built just for you.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {cards.map((c, i) => {
              const Icon = c.icon;
              return (
                <div key={i} className="premium-card flex flex-col items-center text-center p-8 space-y-6">
                  <div className={`w-14 h-14 rounded-[20px] flex items-center justify-center ${c.bgColor} ${c.color}`}>
                    <Icon className="w-7 h-7" />
                  </div>
                  <div className="space-y-2 flex-grow">
                    <h3 className="text-lg font-bold">{c.role}</h3>
                    <p className="text-[#0F172A]/70 text-xs leading-relaxed max-w-[70ch]">{c.desc}</p>
                  </div>
                  <button
                    onClick={handleGetStarted}
                    className="premium-btn premium-btn-secondary w-full py-2.5 text-xs tracking-wider uppercase font-semibold flex items-center justify-center gap-1.5"
                  >
                    {c.action}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works Section */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-20 space-y-16">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <h2 className="text-3xl font-extrabold tracking-tight">How It Works</h2>
          <p className="text-[#0F172A]/70 text-sm font-medium">Three simple steps — from live city data to smart recommendations you can act on.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 items-center max-w-5xl mx-auto">
          {/* Step 1 */}
          <div className="flex flex-col items-center text-center p-6 bg-white border border-[#E2E8F0] rounded-[20px] shadow-sm relative">
            <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm mb-4">1</div>
            <Database className="w-8 h-8 text-blue-500 mb-3" />
            <h4 className="font-bold text-slate-900 text-sm mb-1">Live City Data</h4>
            <p className="text-[#0F172A]/70 text-[11px] leading-relaxed">Real incidents, road closures, and traffic conditions from across Bengaluru — updated live.</p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center text-center p-6 bg-white border border-[#E2E8F0] rounded-[20px] shadow-sm relative">
            <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm mb-4">2</div>
            <Cpu className="w-8 h-8 text-emerald-500 mb-3" />
            <h4 className="font-bold text-slate-900 text-sm mb-1">AI Understands</h4>
            <p className="text-[#0F172A]/70 text-[11px] leading-relaxed">The AI identifies accidents, blockages, and delays — and figures out the best response.</p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center text-center p-6 bg-white border border-[#E2E8F0] rounded-[20px] shadow-sm relative">
            <div className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-sm mb-4">3</div>
            <Lightbulb className="w-8 h-8 text-purple-500 mb-3" />
            <h4 className="font-bold text-slate-900 text-sm mb-1">You Get Advice</h4>
            <p className="text-[#0F172A]/70 text-[11px] leading-relaxed">You see simple advice in plain English — no jargon, no data overload.</p>
          </div>

          {/* Step 4 */}
          <div className="flex flex-col items-center text-center p-6 bg-white border border-[#E2E8F0] rounded-[20px] shadow-sm relative">
            <div className="w-10 h-10 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-sm mb-4">4</div>
            <Compass className="w-8 h-8 text-orange-500 mb-3" />
            <h4 className="font-bold text-slate-900 text-sm mb-1">Take Action</h4>
            <p className="text-[#0F172A]/70 text-[11px] leading-relaxed">Dispatch a team, reroute a delivery, or navigate the safest path — in one tap.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="tech" className="w-full bg-[#0F172A] text-slate-400 py-12 px-6 mt-auto text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] flex items-center justify-center text-white font-bold">CP</div>
            <span className="font-bold text-slate-200 tracking-wider">CityPulse AI Gateway</span>
          </div>

          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2A10 10 0 002 12c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.07 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0012 2z"/>
              </svg>
              Github Code
            </span>
            <span>•</span>
            <span className="flex items-center gap-1"><HelpCircle className="w-4 h-4" /> Hackathon Hub</span>
          </div>

          <div>© 2026 CityPulse AI Platform. Built for human-centered smart urban transit.</div>
        </div>
      </footer>
    </div>
  );
}
