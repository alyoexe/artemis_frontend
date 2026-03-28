import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel, ROLES } from '../constants/roles';

export const Sidebar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const NavItem = ({ to, label, active }) => {
    const baseClass = "w-full flex items-center gap-3 px-4 py-3 font-black text-xs uppercase tracking-[0.2em] transition-all duration-300";
    const activeClass = "bg-orange-500/10 text-orange-400 border-l-2 border-orange-500 shadow-[inset_4px_0_12px_rgba(249,115,22,0.1)]";
    const inactiveClass = "text-zinc-500 hover:text-zinc-100 hover:bg-white/5";

    return (
      <Link
        to={to}
        className={`${baseClass} ${active ? activeClass : inactiveClass}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <aside className="w-64 bg-zinc-950 text-zinc-100 flex flex-col shrink-0 border-r border-zinc-900 shadow-2xl z-20">
      <div className="p-8 border-b border-zinc-900 flex items-center gap-4 relative overflow-hidden group">
        <div className="relative w-12 h-12 bg-zinc-800 flex items-center justify-center font-black rounded-sm border border-zinc-700 group-hover:border-orange-500/50 transition-colors">
          <span className="text-lg opacity-80 group-hover:opacity-100 transition-all">IP</span>
          <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></div>
        </div>
        <div className="overflow-hidden">
          <span className="font-black tracking-tighter text-base uppercase block leading-none mb-1">Industrial_Portal</span>
          {/* <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.2em]">System_Root_v4.5</span> */}
        </div>
      </div>

      <nav className="flex-grow py-8 px-2 space-y-2">
        <div className="px-4 mb-4 text-[11px] font-black text-zinc-600 uppercase tracking-[0.4em]">Management</div>

        <NavItem
          to="/dashboard"
          label="Registration_Explorer"
          active={isActive('/dashboard')}
        />

        {user?.role !== ROLES.FIELD_TECHNICIAN && (
          <NavItem
            to="/upload"
            label="Ingestion_Pipe"
            active={isActive('/upload')}
          />
        )}

        {user?.role === ROLES.SYSTEM_ADMINISTRATOR && (
          <NavItem
            to="/lookups"
            label="Lookup_Manager"
            active={isActive('/lookups')}
          />
        )}

        {user?.role === ROLES.SYSTEM_ADMINISTRATOR && (
          <NavItem
            to="/users"
            label="Users_Control"
            active={isActive('/users')}
          />
        )}
      </nav>

      <div className="p-6 border-t border-zinc-900 bg-zinc-950 shadow-[0_-8px_32px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-4 mb-6 px-2">
          <div className="w-12 h-12 rounded-sm bg-zinc-900 flex items-center justify-center text-sm font-black border border-zinc-800 text-zinc-400 group cursor-default">
            {(user?.username || '?').charAt(0).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-black truncate leading-none mb-1 text-zinc-100 uppercase tracking-tighter">{user?.username || 'Unknown User'}</p>
            <p className="text-[11px] text-zinc-600 truncate uppercase font-bold tracking-[0.1em]">{getRoleLabel(user?.role)}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full text-center py-3.5 text-xs font-black text-zinc-400 hover:text-white hover:bg-orange-500 transition-all border border-zinc-800 hover:border-orange-500 uppercase tracking-[0.3em]"
        >
          SIGNOFF_SESSION
        </button>
      </div>
    </aside>
  );
};
