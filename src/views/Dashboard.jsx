import { useEffect, useMemo, useState } from 'react';
import {
  cleanupOrphanDocuments,
  deleteDocumentById,
  getDocuments,
  getEquipmentCategories,
  getVendors,
  patchDocumentStatus,
} from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { getRoleLabel, ROLES } from '../constants/roles';
import { Sidebar } from '../components/Sidebar';

const STATUS_OPTIONS = ['UPLOADED', 'PROCESSING', 'READY', 'FAILED'];

const StatusBadge = ({ status }) => {
  const colors = {
    UPLOADED: 'bg-zinc-900 text-zinc-500 border-zinc-800',
    PROCESSING: 'bg-orange-500/10 text-orange-500 border-orange-500/20 animate-pulse',
    READY: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    FAILED: 'bg-rose-500/10 text-rose-500 border-rose-500/20'
  };
  return (
    <span className={`px-2.5 py-1 rounded-[2px] text-[9px] uppercase font-black border tracking-widest ${colors[status]}`}>
      {status}
    </span>
  );
};

export const Dashboard = () => {
  const [docs, setDocs] = useState([]);
  const [lookupCategories, setLookupCategories] = useState([]);
  const { user, logout } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [sessionCategory, setSessionCategory] = useState(null);
  const [statusDrafts, setStatusDrafts] = useState({});
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [statusError, setStatusError] = useState('');
  const [statusSuccess, setStatusSuccess] = useState('');
  const [deleteInProgressId, setDeleteInProgressId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleteSuccess, setDeleteSuccess] = useState('');
  const [cleanupInProgress, setCleanupInProgress] = useState(false);
  const [cleanupError, setCleanupError] = useState('');
  const [cleanupSuccess, setCleanupSuccess] = useState('');

  const isFieldTechnician = user?.role === ROLES.FIELD_TECHNICIAN;
  const canManageStatuses = user?.role === ROLES.SYSTEM_ADMINISTRATOR;
  const canDeleteDocuments =
    user?.role === ROLES.SYSTEM_ADMINISTRATOR || user?.role === ROLES.DATA_STEWARD;

  const handleCleanupOrphans = async () => {
    const confirmed = window.confirm(
      'Cleanup orphan files in storage? This will permanently delete files that are not referenced by any document record.'
    );
    if (!confirmed) return;

    setCleanupError('');
    setCleanupSuccess('');
    setCleanupInProgress(true);
    try {
      const res = await cleanupOrphanDocuments({});
      const count = res?.data?.deleted_count;
      setCleanupSuccess(
        typeof count === 'number'
          ? `Cleanup complete. Deleted ${count} orphan file(s).`
          : 'Cleanup complete.'
      );
    } catch (cleanupRequestError) {
      const detail = cleanupRequestError?.response?.data?.detail || 'Failed to cleanup orphan files.';
      setCleanupError(detail);
    } finally {
      setCleanupInProgress(false);
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return '-';
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return '-';
    return dt.toLocaleDateString();
  };

  const getCategoryIcon = (categoryName) => {
    const normalized = (categoryName || '').toLowerCase();
    if (normalized.includes('safety')) return '🛡️';
    if (normalized.includes('engineer')) return '⚡';
    if (normalized.includes('maint')) return '🔧';
    return '📄';
  };

  const technicianCategories = useMemo(() => {
    if (lookupCategories.length > 0) {
      return lookupCategories.map((category) => ({
        id: category.id,
        name: category.name,
      }));
    }

    // Fallback to categories inferred from loaded documents.
    const byId = new Map();
    docs.forEach((doc) => {
      if (!byId.has(doc.category)) {
        byId.set(doc.category, doc.categoryName);
      }
    });

    return Array.from(byId.entries()).map(([id, name]) => ({ id, name }));
  }, [docs, lookupCategories]);

  useEffect(() => {
    Promise.all([getDocuments(), getVendors(), getEquipmentCategories()])
      .then(([docsRes, vendorsRes, categoriesRes]) => {
        const vendorsById = Object.fromEntries(vendorsRes.data.map(v => [v.id, v.name]));
        const categoriesById = Object.fromEntries(categoriesRes.data.map(c => [c.id, c.name]));

        const hydratedDocs = docsRes.data.map((doc) => ({
          ...doc,
          vendorName: vendorsById[doc.vendor] || `Vendor #${doc.vendor}`,
          categoryName: categoriesById[doc.category] || `Category #${doc.category}`,
        }));

        setDocs(hydratedDocs);
        setLookupCategories(categoriesRes.data || []);
        setStatusDrafts(Object.fromEntries(hydratedDocs.map((doc) => [doc.id, doc.status])));
      })
      .catch((error) => {
        console.error('Failed to load dashboard data:', error);
        setDocs([]);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleStatusChange = (docId, nextStatus) => {
    setStatusDrafts((prev) => ({ ...prev, [docId]: nextStatus }));
  };

  const handleStatusUpdate = async (docId) => {
    const current = docs.find((doc) => doc.id === docId)?.status;
    const next = statusDrafts[docId] || current;
    if (!next || next === current) return;

    setStatusError('');
    setStatusSuccess('');
    setStatusUpdatingId(docId);
    try {
      await patchDocumentStatus(docId, { status: next });
      setDocs((prev) => prev.map((doc) => (doc.id === docId ? { ...doc, status: next } : doc)));
      setStatusSuccess(`Status updated for document #${docId}.`);
    } catch (updateError) {
      const detail = updateError?.response?.data?.detail || 'Failed to update document status.';
      setStatusError(detail);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const handleDeleteDocument = async (docId) => {
    const target = docs.find((doc) => doc.id === docId);
    if (!target) return;

    const confirmed = window.confirm(
      `Delete document \"${target.title}\"? This permanently removes it from the database and storage.`
    );
    if (!confirmed) return;

    setDeleteError('');
    setDeleteSuccess('');
    setDeleteInProgressId(docId);

    try {
      await deleteDocumentById(docId);
      setDocs((prev) => prev.filter((doc) => doc.id !== docId));
      setStatusDrafts((prev) => {
        const next = { ...prev };
        delete next[docId];
        return next;
      });
      setDeleteSuccess(`Deleted document #${docId}.`);
    } catch (deleteRequestError) {
      const detail = deleteRequestError?.response?.data?.detail || 'Failed to delete document.';
      setDeleteError(detail);
    } finally {
      setDeleteInProgressId(null);
    }
  };

  const filteredDocs = docs.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.vendorName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === 'ALL' || doc.categoryName.toUpperCase() === activeCategory;

    // Only filter by session role if it's set and we're in the technician view
    const matchesSessionRole = !sessionCategory || doc.category === sessionCategory.id;

    return matchesSearch && matchesCategory && matchesSessionRole;
  });

  const categories = ['ALL', ...new Set(docs.map(d => d.categoryName.toUpperCase()))];

  return (
    <div className="flex h-screen bg-zinc-950 font-sans text-zinc-100 overflow-hidden relative">
      {/* Subtle Noise Texture Overlay */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.02] pointer-events-none mix-blend-overlay z-10"></div>

      {isFieldTechnician && !sessionCategory && (
        <div className="fixed inset-0 z-[100] bg-zinc-950 flex flex-col items-center justify-center p-8 overflow-y-auto">
          <div className="max-w-4xl w-full relative z-20">
            <div className="mb-16 border-l-4 border-orange-500 pl-8">
              <h1 className="text-4xl font-black text-zinc-100 mb-2 tracking-tighter uppercase">Operational_Access_</h1>
              <p className="text-zinc-500 text-sm font-bold uppercase tracking-[0.4em]">Initialize Registry Protocol // Select Discipline</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {technicianCategories.map(category => (
                <button
                  key={category.id}
                  onClick={() => {
                    console.log(`Node Context Initialized: ${category.name}`);
                    setSessionCategory(category);
                  }}
                  className="bg-zinc-900 p-10 text-left hover:bg-zinc-800 transition-all border border-zinc-800 hover:border-orange-500/50 group active:scale-[0.98] shadow-2xl relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-100 transition-opacity">
                    <div className="w-1.5 h-1.5 bg-orange-500"></div>
                  </div>
                  <span className="text-4xl mb-6 block group-hover:scale-110 transition-transform">{getCategoryIcon(category.name)}</span>
                  <h3 className="text-xl font-black text-zinc-100 mb-3 uppercase tracking-tight">{category.name}</h3>
                  <p className="text-zinc-500 text-xs uppercase font-bold tracking-widest leading-relaxed mb-8">Access dedicated documentation stream for technical resolution.</p>
                  <span className="text-xs font-black text-orange-500 uppercase tracking-[0.3em] border-b-2 border-orange-500 pb-1">Initialize Stream_</span>
                </button>
              ))}
            </div>

            <button onClick={logout} className="mt-16 text-zinc-700 text-xs font-black uppercase tracking-[0.5em] hover:text-orange-500 transition-colors flex items-center gap-3 mx-auto">
              <div className="w-6 h-[1px] bg-zinc-800 group-hover:bg-orange-500"></div>
              Abort Secure Session
              <div className="w-6 h-[1px] bg-zinc-800 group-hover:bg-orange-500"></div>
            </button>
          </div>
        </div>
      )}

      {/* Main App Layout */}
      <Sidebar />

      <main className="flex-grow flex flex-col min-w-0 bg-zinc-950 relative z-10">
        <header className="h-20 bg-zinc-900/50 backdrop-blur-md border-b border-zinc-900 px-10 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-2.5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></div>
              <h2 className="font-black text-zinc-100 tracking-[0.2em] uppercase text-sm">Registry_Interface</h2>
            </div>
            {sessionCategory && (
              <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 px-3 py-1.5">
                <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Context:</span>
                <span className="text-[11px] text-orange-500 font-black uppercase tracking-widest">{sessionCategory.name}</span>
              </div>
            )}
          </div>

          {canDeleteDocuments && (
            <button
              onClick={handleCleanupOrphans}
              disabled={cleanupInProgress}
              className="text-xs font-black text-zinc-500 hover:text-orange-500 border border-zinc-800 hover:border-orange-500/50 px-5 py-3 uppercase tracking-[0.2em] transition-all disabled:opacity-30"
            >
              {cleanupInProgress ? 'Running_Maintenance...' : 'Cleanup_Orphans'}
            </button>
          )}
        </header>

        <div className="flex-grow p-10 overflow-y-auto space-y-8">
          {/* Alerts section styled for industrial theme */}
          <div className="space-y-2">
            {canDeleteDocuments && cleanupError && (
              <div className="bg-rose-500/5 border-l-2 border-rose-500 p-4 text-rose-200 text-xs font-black uppercase tracking-[0.2em] animate-in slide-in-from-left duration-300">
                [ALERT] :: {cleanupError}
              </div>
            )}
            {canDeleteDocuments && cleanupSuccess && (
              <div className="bg-emerald-500/5 border-l-2 border-emerald-500 p-4 text-emerald-200 text-xs font-black uppercase tracking-[0.2em] animate-in slide-in-from-left duration-300">
                [SYSTEM] :: {cleanupSuccess}
              </div>
            )}
            {canManageStatuses && statusError && (
              <div className="bg-rose-500/5 border-l-2 border-rose-500 p-4 text-rose-200 text-xs font-black uppercase tracking-[0.2em]">
                [ALERT] :: {statusError}
              </div>
            )}
            {canManageStatuses && statusSuccess && (
              <div className="bg-emerald-500/5 border-l-2 border-emerald-500 p-4 text-emerald-200 text-xs font-black uppercase tracking-[0.2em]">
                [SYSTEM] :: {statusSuccess}
              </div>
            )}
            {canDeleteDocuments && deleteError && (
              <div className="bg-rose-500/5 border-l-2 border-rose-500 p-4 text-rose-200 text-xs font-black uppercase tracking-[0.2em]">
                [ALERT] :: {deleteError}
              </div>
            )}
            {canDeleteDocuments && deleteSuccess && (
              <div className="bg-emerald-500/5 border-l-2 border-emerald-500 p-4 text-emerald-200 text-xs font-black uppercase tracking-[0.2em]">
                [SYSTEM] :: {deleteSuccess}
              </div>
            )}
          </div>

          {user.role !== ROLES.FIELD_TECHNICIAN && (
            <div className="flex justify-between items-end gap-8 bg-zinc-900/40 p-8 border border-zinc-900 shadow-2xl relative">
              <div className="absolute top-0 right-0 w-16 h-16 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
              <div className="flex-grow max-w-xl group">
                <label className="block text-xs font-black text-zinc-600 uppercase mb-3 ml-1 tracking-[0.4em] group-focus-within:text-zinc-100 transition-colors">Registry_Query_Filter</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="ENTER ASSET IDENTIFIER..."
                    className="w-full px-6 py-4 bg-zinc-950 border border-zinc-800 text-sm font-bold text-zinc-100 focus:border-orange-500/50 outline-none transition-all placeholder:text-zinc-800 tracking-wider uppercase"
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                {categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-5 py-2.5 text-xs font-black border transition-all uppercase tracking-[0.3em] ${activeCategory === cat ? 'bg-orange-500 border-orange-500 text-white shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'bg-zinc-950 border-zinc-800 text-zinc-600 hover:border-zinc-700 hover:text-zinc-400'}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Industrial Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-separate border-spacing-y-2">
              <thead className="text-zinc-600 font-bold text-[10px] uppercase tracking-[0.15em]">
                <tr>
                  <th className="px-8 py-4 font-bold">ASSET_TITLE</th>
                  <th className="px-8 py-4 font-bold">MANUFACTURER</th>
                  <th className="px-8 py-4 font-bold">CLASS</th>
                  <th className="px-8 py-4 text-center font-bold">OPERATIONAL_DATE</th>
                  <th className="px-8 py-4 text-center font-bold">STATUS</th>
                  {canManageStatuses && <th className="px-8 py-4 text-center font-bold">LIFECYCLE</th>}
                  <th className="px-8 py-4 text-right font-bold">CONTROL</th>
                </tr>
              </thead>
              <tbody className="">
                {isLoading ? (
                  <tr>
                    <td colSpan={canManageStatuses ? 7 : 6} className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-12 h-1 bg-zinc-800 overflow-hidden relative">
                          <div className="absolute inset-0 bg-orange-500 animate-loading-bar"></div>
                        </div>
                        <span className="text-[10px] font-bold text-zinc-700 uppercase tracking-[0.4em]">CONNECTING_TO_CORE...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredDocs.length === 0 ? (
                  <tr>
                    <td colSpan={canManageStatuses ? 7 : 6} className="px-8 py-20 text-center text-zinc-800 text-[10px] font-bold uppercase tracking-[0.2em] italic">
                      NO_ASSET_RECORDS_IDENTIFIED
                    </td>
                  </tr>
                ) : filteredDocs.map(doc => (
                  <tr key={doc.id} className="group transition-all duration-300">
                    <td className="px-8 py-5 bg-zinc-950/30 border-y border-l border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all rounded-l-md">
                      <div className="flex items-center gap-4">
                        <div className="w-9 h-9 bg-zinc-900 border border-zinc-800 rounded-sm flex items-center justify-center text-[11px] text-zinc-600 group-hover:text-orange-500 group-hover:border-orange-500/30 transition-all">
                          {getCategoryIcon(doc.categoryName)}
                        </div>
                        <div className="text-sm font-bold text-zinc-100 group-hover:text-white transition-colors uppercase tracking-tight">{doc.title}</div>
                      </div>
                    </td>
                    <td className="px-8 py-5 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all text-xs text-zinc-400 font-medium">
                      {doc.vendorName}
                    </td>
                    <td className="px-8 py-5 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all">
                      <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 bg-zinc-900/50 border border-zinc-800 text-zinc-500 group-hover:text-zinc-300 transition-all rounded-[1px]">
                        {doc.categoryName}
                      </span>
                    </td>
                    <td className="px-8 py-5 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all text-xs text-zinc-600 tabular-nums text-center">
                      {formatDate(doc.created_at)}
                    </td>
                    <td className="px-8 py-5 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all text-center">
                      <StatusBadge status={doc.status} />
                    </td>
                    {canManageStatuses && (
                      <td className="px-8 py-5 bg-zinc-950/30 border-y border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all">
                        <div className="flex items-center justify-center gap-2">
                          <select
                            className="bg-zinc-950 border border-zinc-800 text-[10px] font-black text-zinc-500 px-2.5 py-1.5 uppercase tracking-widest outline-none focus:border-orange-500/30 transition-all rounded-[2px]"
                            value={statusDrafts[doc.id] || doc.status}
                            onChange={(event) => handleStatusChange(doc.id, event.target.value)}
                            disabled={statusUpdatingId === doc.id}
                          >
                            {STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>{status}</option>
                            ))}
                          </select>
                          <button
                            onClick={() => handleStatusUpdate(doc.id)}
                            disabled={statusUpdatingId === doc.id || (statusDrafts[doc.id] || doc.status) === doc.status}
                            className={`text-[10px] font-black transition-all ${statusUpdatingId === doc.id ? 'text-zinc-800' : 'text-orange-500 hover:text-orange-400'}`}
                          >
                            {statusUpdatingId === doc.id ? '...' : '[SET]'}
                          </button>
                        </div>
                      </td>
                    )}
                    <td className="px-8 py-5 bg-zinc-950/30 border-y border-r border-zinc-900 group-hover:bg-zinc-800/40 group-hover:border-zinc-800 transition-all text-right rounded-r-md">
                      <div className="flex justify-end gap-3 opacity-40 group-hover:opacity-100 transition-all duration-300">
                        <button
                          onClick={() => { if (doc.file) window.open(doc.file, '_blank', 'noopener,noreferrer'); }}
                          className="p-2 text-zinc-500 hover:text-orange-500 transition-colors"
                          title="View Document"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                          </svg>
                        </button>
                        {canDeleteDocuments && (user?.role === ROLES.SYSTEM_ADMINISTRATOR || doc.uploaded_by?.username === user?.username) && (
                          <button
                            onClick={() => handleDeleteDocument(doc.id)}
                            disabled={deleteInProgressId === doc.id}
                            className="p-2 text-zinc-700 hover:text-rose-500 transition-colors disabled:opacity-20"
                            title="Delete Record"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};
