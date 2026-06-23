import { NavLink } from 'react-router-dom';
import { Shield, User, Truck, Flame, LayoutDashboard } from 'lucide-react';

export default function Sidebar() {
  const navItems = [
    { to: '/traffic-police', label: 'Traffic Police', icon: Shield, color: 'text-indigo-400' },
    { to: '/citizen', label: 'Citizen Portal', icon: User, color: 'text-emerald-400' },
    { to: '/flipkart', label: 'Flipkart Logistics', icon: Truck, color: 'text-blue-400' },
    { to: '/emergency', label: 'Emergency Console', icon: Flame, color: 'text-rose-400' }
  ];

  return (
    <aside className="w-full md:w-64 glass-panel border-r border-white/5 p-4 flex flex-col gap-6 md:min-h-[calc(100vh-73px)]">
      <div className="px-3">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Workspaces</h2>
      </div>

      <nav className="flex flex-col gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 text-sm font-medium ${
                  isActive
                    ? 'bg-white/10 text-white shadow-sm border border-white/10'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
                }`
              }
            >
              <Icon className={`w-5 h-5 ${item.color}`} />
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto p-4 bg-slate-900/40 border border-white/5 rounded-2xl flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <LayoutDashboard className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-semibold text-white">Version 1.0.0</span>
        </div>
        <p className="text-[10px] text-gray-500">Project initialized with structural routing and layouts.</p>
      </div>
    </aside>
  );
}
