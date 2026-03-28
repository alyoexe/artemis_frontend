import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createUser,
  deleteUserById,
  getUsers,
  patchUserById,
} from '../api/endpoints';
import { getRoleLabel, ROLES } from '../constants/roles';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from '../components/Sidebar';

const EMPTY_FORM = {
  username: '',
  email: '',
  first_name: '',
  last_name: '',
  role: ROLES.FIELD_TECHNICIAN,
  password: '',
};

const ROLE_OPTIONS = [
  ROLES.SYSTEM_ADMINISTRATOR,
  ROLES.DATA_STEWARD,
  ROLES.FIELD_TECHNICIAN,
];

const buildFieldErrors = (data = {}) => ({
  username: Array.isArray(data.username) ? data.username[0] : '',
  email: Array.isArray(data.email) ? data.email[0] : '',
  first_name: Array.isArray(data.first_name) ? data.first_name[0] : '',
  last_name: Array.isArray(data.last_name) ? data.last_name[0] : '',
  role: Array.isArray(data.role) ? data.role[0] : '',
  password: Array.isArray(data.password) ? data.password[0] : '',
});

const pickApiMessage = (data = {}, fallback) => {
  if (typeof data.detail === 'string') return data.detail;

  const firstErrorKey = Object.keys(data)[0];
  const firstErrorValue = data[firstErrorKey];
  if (Array.isArray(firstErrorValue) && firstErrorValue.length > 0) {
    return `${firstErrorKey}: ${firstErrorValue[0]}`;
  }

  return fallback;
};

export const UsersManagement = () => {
  const { user, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [mode, setMode] = useState('create');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState(buildFieldErrors({}));
  const [showForm, setShowForm] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getUsers();
      setUsers(response.data || []);
    } catch (loadError) {
      const data = loadError?.response?.data || {};
      setError(pickApiMessage(data, 'Failed to load users list.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;

    return users.filter((entry) => {
      return (
        entry.username?.toLowerCase().includes(q) ||
        entry.email?.toLowerCase().includes(q) ||
        `${entry.first_name || ''} ${entry.last_name || ''}`.toLowerCase().includes(q) ||
        getRoleLabel(entry.role).toLowerCase().includes(q)
      );
    });
  }, [users, query]);

  const resetFormState = () => {
    setForm(EMPTY_FORM);
    setMode('create');
    setEditingId(null);
    setFieldErrors(buildFieldErrors({}));
  };

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const beginEdit = (entry) => {
    setMode('edit');
    setEditingId(entry.id);
    setError('');
    setSuccess('');
    setFieldErrors(buildFieldErrors({}));
    setShowForm(true);
    setForm({
      username: entry.username || '',
      email: entry.email || '',
      first_name: entry.first_name || '',
      last_name: entry.last_name || '',
      role: entry.role || ROLES.FIELD_TECHNICIAN,
      password: '',
    });
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    setFieldErrors(buildFieldErrors({}));

    if (mode === 'create' && !form.password.trim()) {
      setSubmitting(false);
      setFieldErrors((prev) => ({ ...prev, password: 'Password is required.' }));
      setError('Password is required to create a user.');
      return;
    }

    const payload = {
      username: form.username,
      email: form.email,
      first_name: form.first_name,
      last_name: form.last_name,
      role: form.role,
    };

    if (mode === 'create' || form.password.trim()) {
      payload.password = form.password;
    }

    try {
      if (mode === 'edit' && editingId) {
        await patchUserById(editingId, payload);
        setSuccess('User updated successfully.');
      } else {
        await createUser(payload);
        setSuccess('User created successfully.');
      }

      resetFormState();
      setShowForm(false);
      await loadUsers();
    } catch (submitError) {
      const data = submitError?.response?.data || {};
      setFieldErrors(buildFieldErrors(data));
      setError(
        pickApiMessage(
          data,
          mode === 'edit' ? 'Failed to update user.' : 'Failed to create user.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const removeUser = async (id) => {
    const confirmed = window.confirm('Delete this user? This action cannot be undone.');
    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      await deleteUserById(id);
      setSuccess('User deleted successfully.');
      await loadUsers();
    } catch (removeError) {
      const data = removeError?.response?.data || {};
      setError(pickApiMessage(data, 'Failed to delete user.'));
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950 font-sans text-zinc-100 overflow-hidden relative">
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.02] pointer-events-none mix-blend-overlay z-10"></div>
      <Sidebar />

      <main className="flex-grow flex flex-col min-w-0 bg-zinc-950 relative z-20">
        <header className="h-20 bg-zinc-900/50 backdrop-blur-md border-b border-zinc-900 px-10 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-2.5 h-2.5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></div>
            <h2 className="font-black text-zinc-100 tracking-[0.2em] uppercase text-sm">Users_Control_Protocol</h2>
          </div>
          {/* <div className="text-xs font-black text-orange-500 uppercase tracking-[0.3em] border border-orange-500/20 px-4 py-2 bg-orange-500/5">
            System Administrator
          </div> */}
        </header>

        <div className="flex-grow p-10 overflow-y-auto space-y-10">
          {error && (
            <div className="bg-rose-500/5 border-l-4 border-rose-500 p-4 text-rose-200 text-xs font-black uppercase tracking-[0.2em] animate-pulse">
              Error: {error}
            </div>
          )}
          {success && (
            <div className="bg-emerald-500/5 border-l-4 border-emerald-500 p-4 text-emerald-200 text-xs font-black uppercase tracking-[0.2em]">
              Success: {success}
            </div>
          )}

          <section className="bg-zinc-900 border border-zinc-800 shadow-2xl rounded-sm">
            <div className="p-8 pb-4 flex items-center justify-between gap-8">
              <div className="flex items-center gap-6">
                <div className="w-1 h-6 bg-orange-500"></div>
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-100">Users Registry</h3>
                <button
                  onClick={() => {
                    if (showForm && mode === 'create') {
                      setShowForm(false);
                    } else {
                      setMode('create');
                      setForm(EMPTY_FORM);
                      setShowForm(true);
                    }
                  }}
                  className={`px-5 py-2.5 text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 shadow-lg ${showForm && mode === 'create' ? 'bg-orange-600 text-white hover:bg-orange-500' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'}`}
                >
                  {showForm && mode === 'create' ? 'CLOSE FORM' : 'CREATE USER'}
                </button>
              </div>
              <div className="relative w-full max-w-sm">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-zinc-700 text-xs">//</span>
                </div>
                <input
                  type="text"
                  placeholder="QUERY_REGISTRY..."
                  className="w-full bg-zinc-950/50 border border-zinc-900 pl-10 pr-6 py-3.5 text-xs font-medium text-zinc-300 focus:border-orange-500/30 focus:bg-zinc-950 outline-none transition-all placeholder:text-zinc-800 rounded-sm"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-separate border-spacing-y-2 px-8">
                <thead className="text-zinc-600 font-bold text-[10px] uppercase tracking-[0.15em]">
                  <tr>
                    <th className="px-6 py-4 font-bold">OPERATOR</th>
                    <th className="px-6 py-4 font-bold">NODE_ID</th>
                    <th className="px-6 py-4 font-bold">COMM_CHANNEL</th>
                    <th className="px-6 py-4 font-bold">ACCESS_LVL</th>
                    <th className="px-6 py-4 text-right font-bold">CONTROL</th>
                  </tr>
                </thead>
                <tbody className="">
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-20 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <div className="w-12 h-1 bg-zinc-800 overflow-hidden relative">
                            <div className="absolute inset-0 bg-orange-500 animate-loading-bar"></div>
                          </div>
                          <span className="text-[10px] font-bold text-zinc-700 uppercase tracking-[0.4em]">SYNCING_REGISTRY...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-20 text-center text-zinc-800 text-[10px] font-bold uppercase tracking-[0.2em] italic">
                        NO_RECORDS_IDENTIFIED
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((entry) => (
                      <tr key={entry.id} className="group transition-all duration-300">
                        <td className="px-6 py-4 bg-zinc-950/30 border-y border-l border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all rounded-l-md">
                          <div className="flex items-center gap-4">
                            <div className="w-9 h-9 bg-zinc-900 border border-zinc-800 rounded-full flex items-center justify-center text-[11px] font-black text-orange-500 group-hover:border-orange-500/30 group-hover:bg-zinc-950 transition-all uppercase">
                              {entry.username?.substring(0, 2) || '??'}
                            </div>
                            <div>
                              <div className="text-sm font-bold text-zinc-100 group-hover:text-white transition-colors uppercase">{entry.username}</div>
                              <div className="text-[10px] text-zinc-600 font-medium group-hover:text-zinc-500 transition-colors">ID#{entry.id?.toString().slice(-4)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all font-medium text-xs text-zinc-400 capitalize">
                          {`${entry.first_name || ''} ${entry.last_name || ''}`.trim() || '-'}
                        </td>
                        <td className="px-6 py-4 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all text-xs text-zinc-500 lowercase">
                          {entry.email || '-'}
                        </td>
                        <td className="px-6 py-4 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all">
                          <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 bg-zinc-900/50 border border-zinc-800 text-zinc-500 group-hover:text-zinc-300 group-hover:border-zinc-700 transition-all rounded-[2px]">
                            {getRoleLabel(entry.role)}
                          </span>
                        </td>
                        <td className="px-6 py-4 bg-zinc-950/30 border-y border-r border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all text-right rounded-r-md">
                          <div className="flex justify-end gap-3 translate-x-1 opacity-40 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                            <button
                              onClick={() => beginEdit(entry)}
                              className="p-2 text-zinc-500 hover:text-orange-500 transition-colors"
                              title="Modify Profile"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => removeUser(entry.id)}
                              className="p-2 text-zinc-700 hover:text-rose-500 transition-colors"
                              title="Delete Operator"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {showForm && (
              <div className="p-10 border-t border-zinc-950 bg-zinc-950/20 relative overflow-hidden group/form animate-in slide-in-from-top duration-500">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
                <div className="flex justify-between items-center mb-10 pb-6 border-b border-zinc-800">
                  <h3 className="text-xs font-black uppercase tracking-[0.4em] text-zinc-500 group-hover/form:text-zinc-100 transition-colors">
                    {mode === 'edit' ? 'MODIFY_OPERATOR_NODE' : 'CREATE USER'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      resetFormState();
                      setShowForm(false);
                    }}
                    className="text-xs font-black uppercase tracking-[0.3em] text-orange-500 hover:text-orange-400 flex items-center gap-2"
                  >
                    <span className="text-lg">×</span> {mode === 'edit' ? 'CANCEL_MODIFICATION' : 'CLOSE_INITIALIZATION'}
                  </button>
                </div>

                <form onSubmit={submitForm} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="group">
                    <label className="block text-xs font-black text-zinc-600 uppercase mb-2 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">Operator_Handle</label>
                    <input
                      required
                      type="text"
                      placeholder="Enter username"
                      className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                      value={form.username}
                      onChange={(e) => setField('username', e.target.value)}
                    />
                    {fieldErrors.username && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.username}</p>}
                  </div>

                  <div className="group">
                    <label className="block text-xs font-black text-zinc-600 uppercase mb-2 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">COMMS_ADDRESS</label>
                    <input
                      required
                      type="email"
                      placeholder="Enter email address"
                      className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                      value={form.email}
                      onChange={(e) => setField('email', e.target.value)}
                    />
                    {fieldErrors.email && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.email}</p>}
                  </div>

                  <div className="group">
                    <label className="block text-xs font-black text-zinc-600 uppercase mb-2 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">GIVEN_NAME</label>
                    <input
                      required
                      type="text"
                      placeholder="Enter first name"
                      className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                      value={form.first_name}
                      onChange={(e) => setField('first_name', e.target.value)}
                    />
                    {fieldErrors.first_name && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.first_name}</p>}
                  </div>

                  <div className="group">
                    <label className="block text-xs font-black text-zinc-600 uppercase mb-2 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">SURNAME_REGISTRY</label>
                    <input
                      required
                      type="text"
                      placeholder="Enter last name"
                      className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                      value={form.last_name}
                      onChange={(e) => setField('last_name', e.target.value)}
                    />
                    {fieldErrors.last_name && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.last_name}</p>}
                  </div>

                  <div className="group">
                    <label className="block text-xs font-black text-zinc-600 uppercase mb-2 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">Access_Level</label>
                    <select
                      className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                      value={form.role}
                      onChange={(e) => setField('role', e.target.value)}
                    >
                      {ROLE_OPTIONS.map((role) => (
                        <option key={role} value={role}>
                          {getRoleLabel(role)}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.role && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.role}</p>}
                  </div>

                  <div className="group">
                    <label className="block text-xs font-black text-zinc-600 uppercase mb-2 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">PassKey_ID</label>
                    <input
                      type="password"
                      required={mode === 'create'}
                      placeholder={mode === 'edit' ? 'New password (optional)' : 'Enter password'}
                      className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                      value={form.password}
                      onChange={(e) => setField('password', e.target.value)}
                    />
                    {fieldErrors.password && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.password}</p>}
                  </div>

                  <div className="md:col-span-2 flex justify-end pt-6">
                    <button
                      disabled={submitting}
                      className="bg-zinc-100 text-zinc-900 px-12 py-5 font-black text-xs uppercase tracking-[0.3em] hover:bg-orange-500 hover:text-white active:scale-[0.98] disabled:opacity-20 transition-all shadow-2xl"
                    >
                      {submitting ? 'Saving User...' : mode === 'edit' ? 'Update User' : 'Create User'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>

        </div>
      </main>
    </div>
  );
};
