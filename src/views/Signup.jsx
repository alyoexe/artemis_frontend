import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { obtainToken, registerUser } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../constants/roles';
import { decodeJwtPayload } from '../utils/jwt';

const formatApiError = (data) => {
  if (typeof data?.detail === 'string') {
    return data.detail;
  }

  if (data && typeof data === 'object') {
    const firstKey = Object.keys(data)[0];
    const firstValue = data[firstKey];
    if (Array.isArray(firstValue) && firstValue.length > 0) {
      return `${firstKey}: ${firstValue[0]}`;
    }
    if (typeof firstValue === 'string') {
      return `${firstKey}: ${firstValue}`;
    }
  }

  return 'Signup failed. Please verify the form and try again.';
};

const extractFieldErrors = (data = {}) => ({
  username: Array.isArray(data.username) ? data.username[0] : '',
  email: Array.isArray(data.email) ? data.email[0] : '',
  first_name: Array.isArray(data.first_name) ? data.first_name[0] : '',
  last_name: Array.isArray(data.last_name) ? data.last_name[0] : '',
  role: Array.isArray(data.role) ? data.role[0] : '',
  password: Array.isArray(data.password) ? data.password[0] : '',
  confirmPassword: Array.isArray(data.confirm_password) ? data.confirm_password[0] : '',
});

export const Signup = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    role: ROLES.FIELD_TECHNICIAN,
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    role: '',
    password: '',
    confirmPassword: '',
  });
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setFieldErrors({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      role: '',
      password: '',
      confirmPassword: '',
    });

    if (form.password !== form.confirmPassword) {
      setError('Password and confirm password must match.');
      setFieldErrors((prev) => ({ ...prev, confirmPassword: 'Passwords do not match.' }));
      return;
    }

    setLoading(true);

    const payload = {
      username: form.username,
      email: form.email,
      first_name: form.first_name,
      last_name: form.last_name,
      role: form.role,
      password: form.password,
      confirm_password: form.confirmPassword,
    };

    try {
      await registerUser(payload);

      const tokenRes = await obtainToken({
        username: form.username,
        password: form.password,
      });

      const { access, refresh } = tokenRes.data;
      const claims = decodeJwtPayload(access) || {};
      const user = {
        id: claims.user_id,
        username: claims.username || form.username,
        role: claims.role || ROLES.FIELD_TECHNICIAN,
      };

      login(user, access, refresh);
      setSuccess('Account created and signed in successfully.');
      setTimeout(() => navigate('/dashboard'), 500);
    } catch (submitError) {
      const data = submitError?.response?.data || {};
      setFieldErrors(extractFieldErrors(data));
      setError(formatApiError(data));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 p-4 relative overflow-hidden">
      {/* Heavy Industrial Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] bg-zinc-800/10 blur-[150px] rounded-full animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-orange-500/5 blur-[120px] rounded-full animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="w-full max-w-[550px] mb-4 text-center relative z-10 animate-in fade-in slide-in-from-top-4 duration-700">
        <div className="relative inline-flex mb-4">
          <div className="absolute inset-0 bg-orange-500 blur-2xl opacity-5"></div>
          <div className="relative inline-flex items-center justify-center w-12 h-12 bg-zinc-800 text-zinc-100 font-black text-xl shadow-xl rounded-sm border border-zinc-700">
            IP
            <div className="absolute -bottom-1 -left-1 w-2 h-2 bg-orange-500"></div>
          </div>
        </div>
        <h1 className="text-3xl font-black text-zinc-100 tracking-tighter uppercase mb-2">SIGNUP</h1>
      </div>

      <div className="w-full max-w-[550px] relative z-10">
        <div className="bg-zinc-900 border border-zinc-800 shadow-[0_48px_96px_-24px_rgba(0,0,0,0.9)] overflow-hidden">

          <div className="p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="bg-orange-500/5 border-l-4 border-orange-500 p-4 text-orange-200 text-xs font-bold uppercase tracking-widest flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-orange-500 animate-pulse"></div>
                  {error}
                </div>
              )}

              {success && (
                <div className="bg-emerald-500/5 border-l-4 border-emerald-500 p-4 text-emerald-200 text-xs font-bold uppercase tracking-widest flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-emerald-500 animate-pulse"></div>
                  {success}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 group">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase ml-1 tracking-widest group-focus-within:text-zinc-100 transition-colors">Username</label>
                  <input
                    required
                    type="text"
                    placeholder="Enter username"
                    className="input-standard !py-2.5 !text-sm !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    value={form.username}
                    onChange={(e) => setField('username', e.target.value)}
                  />
                  {fieldErrors.username && <p className="text-[11px] text-orange-500 font-bold ml-1">{fieldErrors.username}</p>}
                </div>

                <div className="space-y-1.5 group">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase ml-1 tracking-widest group-focus-within:text-zinc-100 transition-colors">Email</label>
                  <input
                    required
                    type="email"
                    placeholder="Enter email"
                    className="input-standard !py-2.5 !text-sm !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                  />
                  {fieldErrors.email && <p className="text-[11px] text-orange-500 font-bold ml-1">{fieldErrors.email}</p>}
                </div>

                <div className="space-y-1.5 group">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase ml-1 tracking-widest group-focus-within:text-zinc-100 transition-colors">Firstname</label>
                  <input
                    required
                    type="text"
                    placeholder="Enter first name"
                    className="input-standard !py-2.5 !text-sm !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    value={form.first_name}
                    onChange={(e) => setField('first_name', e.target.value)}
                  />
                  {fieldErrors.first_name && <p className="text-[11px] text-orange-500 font-bold ml-1">{fieldErrors.first_name}</p>}
                </div>

                <div className="space-y-1.5 group">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase ml-1 tracking-widest group-focus-within:text-zinc-100 transition-colors">Lastname</label>
                  <input
                    required
                    type="text"
                    placeholder="Enter last name"
                    className="input-standard !py-2.5 !text-sm !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    value={form.last_name}
                    onChange={(e) => setField('last_name', e.target.value)}
                  />
                  {fieldErrors.last_name && <p className="text-[11px] text-orange-500 font-bold ml-1">{fieldErrors.last_name}</p>}
                </div>

                <div className="md:col-span-2 space-y-3 p-4 bg-black/40 border border-zinc-800">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Account Type</label>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setField('role', ROLES.FIELD_TECHNICIAN)}
                      className={`flex-grow py-2 px-4 rounded-sm text-xs font-black uppercase tracking-widest border transition-all duration-300 ${form.role === ROLES.FIELD_TECHNICIAN ? 'bg-zinc-100 border-zinc-100 text-zinc-950' : 'bg-transparent border-zinc-800 text-zinc-600 hover:border-zinc-700'}`}
                    >
                      Field Technician
                    </button>
                    <button
                      type="button"
                      onClick={() => setField('role', ROLES.DATA_STEWARD)}
                      className={`flex-grow py-2 px-4 rounded-sm text-xs font-black uppercase tracking-widest border transition-all duration-300 ${form.role === ROLES.DATA_STEWARD ? 'bg-zinc-100 border-zinc-100 text-zinc-950' : 'bg-transparent border-zinc-800 text-zinc-600 hover:border-zinc-700'}`}
                    >
                      Data Steward
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 group">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase ml-1 tracking-widest group-focus-within:text-orange-500 transition-colors">Password</label>
                  <input
                    required
                    type="password"
                    placeholder="••••••••"
                    className="input-standard !py-2.5 !text-sm !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    value={form.password}
                    onChange={(e) => setField('password', e.target.value)}
                  />
                  {fieldErrors.password && <p className="text-[11px] text-orange-500 font-bold ml-1">{fieldErrors.password}</p>}
                </div>

                <div className="space-y-1.5 group">
                  <label className="block text-[10px] font-black text-zinc-500 uppercase ml-1 tracking-widest group-focus-within:text-orange-500 transition-colors">Confirm Password</label>
                  <input
                    required
                    type="password"
                    placeholder="••••••••"
                    className="input-standard !py-2.5 !text-sm !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                    value={form.confirmPassword}
                    onChange={(e) => setField('confirmPassword', e.target.value)}
                  />
                  {fieldErrors.confirmPassword && <p className="text-[11px] text-orange-500 font-bold ml-1">{fieldErrors.confirmPassword}</p>}
                </div>
              </div>

              <div className="pt-2">
                <button
                  disabled={loading}
                  className="w-full bg-zinc-100 text-zinc-900 py-5 font-black text-sm uppercase tracking-[0.3em] hover:bg-orange-500 hover:text-white active:scale-[0.98] transition-all duration-300 shadow-xl disabled:bg-zinc-800 disabled:text-zinc-600"
                >
                  {loading ? 'PROCESSING_REQUEST...' : 'SIGNUP'}
                </button>
              </div>
            </form>
          </div>

          <div className="px-10 py-6 bg-black/40 border-t border-zinc-800 flex flex-col items-center">
            <Link to="/login" className="text-xs font-black uppercase tracking-[0.2em] text-zinc-500 hover:text-zinc-100 transition-colors underline decoration-zinc-800 underline-offset-8 decoration-2 hover:decoration-orange-500/50">LOGIN</Link>
          </div>
        </div>
      </div>
    </div>
  );
};
