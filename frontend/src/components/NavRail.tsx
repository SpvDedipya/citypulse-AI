import { NavLink, useNavigate } from 'react-router-dom';
import { Shield, User, Truck, Flame, Cpu, Activity, LogOut } from 'lucide-react';
import { logout, getCurrentUser } from '../utils/auth';

const navItems = [
  { to: '/traffic-police', label: 'Police',    icon: Shield, color: '#2563EB', role: 'police' },
  { to: '/citizen',        label: 'Citizen',   icon: User,   color: '#2563EB', role: 'citizen' },
  { to: '/flipkart',       label: 'Logistics', icon: Truck,  color: '#7C3AED', role: 'flipkart' },
  { to: '/emergency',      label: 'Emergency', icon: Flame,  color: '#EF4444', role: 'emergency' },
];

export default function NavRail() {
  const navigate = useNavigate();
  const user = getCurrentUser();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav
      className="flex flex-col items-center py-6 px-2 border-r border-[#E2E8F0] shadow-sm bg-white"
      style={{ 
        width: '68px', 
        zIndex: 20, 
        backgroundColor: 'var(--bg-surface)', 
        borderColor: 'var(--border-color)' 
      }}
    >
      {/* Logo */}
      <div className="mb-6 pb-6 border-b border-[#E2E8F0] w-full flex flex-col items-center gap-1.5" style={{ borderColor: 'var(--border-color)' }}>
        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#2563EB]">
          <Cpu className="w-5 h-5" />
        </div>
        <span className="text-[8px] font-black tracking-widest text-slate-400 uppercase">CP·AI</span>
      </div>

      {/* Role links */}
      <div className="flex flex-col gap-3.5 w-full items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              className={({ isActive }) =>
                `w-11 h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
                  isActive ? 'bg-slate-50 border border-[#E2E8F0]' : 'hover:bg-slate-50/50'
                }`
              }
              style={({ isActive }) => isActive ? { borderColor: 'var(--border-color)' } : {}}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className="w-4.5 h-4.5 transition-all"
                    style={{ color: isActive ? item.color : '#94a3b8' }}
                  />
                  <span
                    className="text-[8px] font-bold uppercase tracking-wider transition-all"
                    style={{ color: isActive ? '#0F172A' : '#94a3b8' }}
                  >
                    {item.label.slice(0, 3)}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Bottom: live status & logout */}
      <div className="mt-auto flex flex-col items-center gap-4 w-full pt-6 border-t border-[#E2E8F0]" style={{ borderColor: 'var(--border-color)' }}>
        {user && (
          <div className="flex flex-col items-center gap-2.5 w-full">
            <span className="text-[7px] font-extrabold uppercase tracking-wider text-[#2563EB] px-1 py-0.5 rounded bg-blue-50 border border-blue-100 text-center w-full truncate" title={user.username}>
              {user.role}
            </span>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-red-50 border border-transparent hover:border-red-100 text-slate-400 hover:text-red-500 transition-all cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
        
        <div className="flex flex-col items-center gap-1">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500">
            <Activity className="w-4 h-4" style={{ animation: 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite' }} />
          </div>
          <span className="text-[6px] font-bold text-emerald-600 uppercase tracking-widest">LIVE</span>
        </div>
      </div>
    </nav>
  );
}
