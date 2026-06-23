import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login } from '../utils/auth';
import { Cpu, ArrowLeft, KeyRound, UserSquare2 } from 'lucide-react';

type RoleType = 'police' | 'citizen' | 'flipkart' | 'emergency';

export default function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<RoleType>('citizen');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(false);
    setLoading(true);

    setTimeout(() => {
      // Demo credentials check (admin / admin)
      if (username.trim() === 'admin' && password === 'admin') {
        login(username, role);
        setLoading(false);
        // Redirect to route
        if (role === 'police') navigate('/traffic-police');
        else if (role === 'citizen') navigate('/citizen');
        else if (role === 'flipkart') navigate('/flipkart');
        else if (role === 'emergency') navigate('/emergency');
      } else {
        setLoading(false);
        setError(true);
        setTimeout(() => setError(false), 400);
      }
    }, 300);
  };

  const handleQuickFill = () => {
    setUsername('admin');
    setPassword('admin');
    setError(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-[#0F172A] flex flex-col items-center justify-center font-sans p-6">
      
      <div className="w-full max-w-[420px] space-y-6">
        
        {/* Logo and title */}
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#2563EB] flex items-center justify-center text-white shadow-sm mb-4">
            <Cpu className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">CityPulse AI</h1>
          <p className="text-slate-500 text-sm mt-1">Smart City Control Center Sign In</p>
        </div>

        {/* Login Form Container */}
        <div className={`premium-card bg-white p-8 space-y-6 ${error ? 'animate-shake border-red-500/50' : ''}`}>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Role Dropdown */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Access Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as RoleType)}
                className="premium-input cursor-pointer h-12 py-3"
              >
                <option value="citizen">Citizen Portal</option>
                <option value="police">Traffic Police Command</option>
                <option value="emergency">Emergency Services</option>
                <option value="flipkart">Delivery Partner (Flipkart)</option>
              </select>
            </div>

            {/* Username */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Username</label>
              <div className="relative">
                <UserSquare2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="premium-input pl-11 h-12 py-3"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Password</label>
              <div className="relative">
                <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="premium-input pl-11 h-12 py-3"
                />
              </div>
            </div>

            {/* Remember session checkbox */}
            <div className="flex items-center gap-2 py-1">
              <input
                type="checkbox"
                id="remember"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded text-[#2563EB] border-slate-300 focus:ring-[#2563EB] cursor-pointer"
              />
              <label htmlFor="remember" className="text-xs font-semibold text-slate-500 cursor-pointer select-none">
                Remember session
              </label>
            </div>

            {/* Error Message */}
            {error && (
              <div className="text-red-600 text-xs font-bold bg-red-50 border border-red-200 rounded-xl p-3 text-center">
                Invalid credentials. Hint: use 'admin' / 'admin'.
              </div>
            )}

            {/* Actions */}
            <div className="space-y-4 pt-3">
              <button
                type="submit"
                disabled={loading}
                className="premium-btn premium-btn-primary w-full h-12 shadow-md shadow-blue-500/10 font-bold text-sm"
              >
                {loading ? 'Authenticating...' : 'Login'}
              </button>

              <button
                type="button"
                onClick={handleQuickFill}
                className="premium-btn premium-btn-secondary w-full h-12 text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                Auto Fill Demo Credentials
              </button>
            </div>

          </form>
        </div>

        {/* Back Link */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center justify-center gap-2 text-xs font-semibold text-[#0F172A]/60 hover:text-slate-700 transition-colors mx-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Gateway Home
        </button>

      </div>
    </div>
  );
}
