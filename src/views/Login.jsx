import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { obtainToken } from '../api/endpoints';
import { ROLES } from '../constants/roles';
import { decodeJwtPayload } from '../utils/jwt';

const extractLoginFieldErrors = (data = {}) => ({
  username: Array.isArray(data.username) ? data.username[0] : '',
  password: Array.isArray(data.password) ? data.password[0] : '',
});

export const Login = () => {
  const [creds, setCreds] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setFieldErrors({ username: '', password: '' });

    try {
      const res = await obtainToken(creds);
      const { access, refresh } = res.data;
      const payload = decodeJwtPayload(access) || {};

      const user = {
        id: payload.user_id,
        username: payload.username || creds.username,
        role: payload.role || payload.user_role || ROLES.FIELD_TECHNICIAN,
      };

      login(user, access, refresh);
      navigate('/dashboard');
    } catch (err) {
      const data = err?.response?.data || {};
      setFieldErrors(extractLoginFieldErrors(data));
      const message =
        data?.detail ||
        (Array.isArray(data?.non_field_errors) ? data.non_field_errors[0] : null) ||
        'Invalid credentials. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 p-6 relative overflow-hidden">
      {/* Heavy Industrial Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-zinc-800/10 blur-[150px] rounded-full animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-zinc-800/10 blur-[120px] rounded-full animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Subtle Noise Texture */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none mix-blend-overlay"></div>

      <div className="w-full max-w-[400px] mb-12 text-center relative z-10 animate-in fade-in duration-700">
        <div className="relative inline-flex mb-8">
          <div className="absolute inset-0 bg-orange-500 blur-3xl opacity-5"></div>
          <div className="relative inline-flex items-center justify-center w-20 h-20 bg-zinc-800 text-zinc-100 font-black text-3xl shadow-2xl rounded-sm border border-zinc-700 hover:border-orange-500/50 transition-all duration-500 cursor-default group">
            <span className="opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all">IP</span>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.8)]"></div>
          </div>
        </div>
        {/* <h1 className="text-3xl font-black text-zinc-100 tracking-tighter uppercase mb-2">Login</h1> */}
        <div className="flex items-center justify-center gap-3">
          <div className="h-[2px] w-8 bg-zinc-800"></div>
          <p className="text-xs text-zinc-500 font-bold uppercase tracking-[0.4em]">Industrial Operations Portal</p>
          <div className="h-[2px] w-8 bg-zinc-800"></div>
        </div>
      </div>

      <div className="w-full max-w-[420px] relative z-10">
        <div className="bg-zinc-900 border border-zinc-800 shadow-[0_48px_96px_-24px_rgba(0,0,0,0.9)] overflow-hidden">

          <div className="p-10 md:p-12">
            <form onSubmit={handleSubmit} className="space-y-8">
              {error && (
                <div className="bg-orange-500/5 border-l-4 border-orange-500 p-4 text-orange-200 text-xs font-bold uppercase tracking-widest flex items-center gap-3 animate-in slide-in-from-left-2 duration-300">
                  <div className="w-1.5 h-1.5 bg-orange-500 animate-pulse"></div>
                  {error}
                </div>
              )}

              <div className="space-y-6">
                <div className="group">
                  <label className="block text-xs font-black text-zinc-500 uppercase mb-2.5 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">Username</label>
                  <input
                    type="text"
                    required
                    className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    placeholder="Enter username"
                    value={creds.username}
                    onChange={e => {
                      setCreds({ ...creds, username: e.target.value });
                      setFieldErrors((prev) => ({ ...prev, username: '' }));
                    }}
                  />
                  {fieldErrors.username && <p className="text-sm text-orange-500 font-bold mt-2 ml-1">{fieldErrors.username}</p>}
                </div>

                <div className="group">
                  <label className="block text-xs font-black text-zinc-500 uppercase mb-2.5 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">Password</label>
                  <input
                    type="password"
                    required
                    className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    placeholder="••••••••••••"
                    value={creds.password}
                    onChange={e => {
                      setCreds({ ...creds, password: e.target.value });
                      setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }}
                  />
                  {fieldErrors.password && <p className="text-sm text-orange-500 font-bold mt-2 ml-1">{fieldErrors.password}</p>}
                </div>
              </div>

              <button
                disabled={loading}
                className="w-full bg-zinc-100 text-zinc-950 py-5 font-black text-sm uppercase tracking-[0.3em] hover:bg-orange-500 hover:text-white active:scale-[0.98] transition-all duration-300 shadow-xl disabled:bg-zinc-800 disabled:text-zinc-600"
              >
                {loading ? 'Loging in...' : 'LOGIN'}
              </button>
            </form>
          </div>

          <div className="px-10 py-6 bg-black/40 border-t border-zinc-800 flex flex-col items-center">
            <Link to="/signup" className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500 hover:text-zinc-100 transition-colors underline decoration-zinc-800 underline-offset-8 decoration-2 hover:decoration-orange-500/50">SIGNUP</Link>
          </div>
        </div>
      </div>

      <div className="mt-16 flex flex-col items-center gap-4 relative z-10 opacity-30 hover:opacity-100 transition-all duration-700">
        <p className="text-zinc-600 text-xs font-black uppercase tracking-[0.6em]">
          Secure Terminal // Operational Protocol
        </p>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map(i => <div key={i} className="w-1.5 h-1.5 bg-zinc-800"></div>)}
        </div>
        <p className="text-zinc-700 text-[10px] font-bold uppercase tracking-[0.3em]">
          &copy; 2026 Industrial Tech Unified Command
        </p>
      </div>
    </div>
  );
};
