import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createEquipmentCategory,
  createVendor,
  deleteEquipmentCategoryById,
  deleteVendorById,
  getEquipmentCategories,
  getVendors,
  patchEquipmentCategoryById,
  patchVendorById,
} from '../api/endpoints';
import { getRoleLabel } from '../constants/roles';
import { useAuth } from '../context/AuthContext';
import { Sidebar } from '../components/Sidebar';

const firstErrorMessage = (data = {}, fallback) => {
  if (typeof data.detail === 'string') return data.detail;

  const firstKey = Object.keys(data)[0];
  const firstValue = data[firstKey];
  if (Array.isArray(firstValue) && firstValue.length > 0) {
    return `${firstKey}: ${firstValue[0]}`;
  }

  return fallback;
};

export const LookupsManagement = () => {
  const { user, logout } = useAuth();

  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');

  const [vendorName, setVendorName] = useState('');
  const [editingVendorId, setEditingVendorId] = useState(null);
  const [vendorDraft, setVendorDraft] = useState('');

  const [categoryName, setCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryDraft, setCategoryDraft] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadLookups = async () => {
    setLoading(true);
    setError('');
    try {
      const [vendorsRes, categoriesRes] = await Promise.all([getVendors(), getEquipmentCategories()]);
      setVendors(vendorsRes.data || []);
      setCategories(categoriesRes.data || []);
    } catch (loadError) {
      const data = loadError?.response?.data || {};
      setError(firstErrorMessage(data, 'Failed to load lookup values.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLookups();
  }, []);

  const filteredVendors = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vendors;
    return vendors.filter((v) => v.name?.toLowerCase().includes(q));
  }, [vendors, query]);

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.name?.toLowerCase().includes(q));
  }, [categories, query]);

  const handleCreateVendor = async (event) => {
    event.preventDefault();
    if (!vendorName.trim()) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await createVendor({ name: vendorName.trim() });
      setVendorName('');
      setSuccess('Vendor added successfully.');
      await loadLookups();
    } catch (submitError) {
      const data = submitError?.response?.data || {};
      setError(firstErrorMessage(data, 'Failed to create vendor.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCategory = async (event) => {
    event.preventDefault();
    if (!categoryName.trim()) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await createEquipmentCategory({ name: categoryName.trim() });
      setCategoryName('');
      setSuccess('Category added successfully.');
      await loadLookups();
    } catch (submitError) {
      const data = submitError?.response?.data || {};
      setError(firstErrorMessage(data, 'Failed to create category.'));
    } finally {
      setSubmitting(false);
    }
  };

  const beginVendorEdit = (vendor) => {
    setEditingVendorId(vendor.id);
    setVendorDraft(vendor.name || '');
    setError('');
    setSuccess('');
  };

  const beginCategoryEdit = (category) => {
    setEditingCategoryId(category.id);
    setCategoryDraft(category.name || '');
    setError('');
    setSuccess('');
  };

  const saveVendor = async (id) => {
    if (!vendorDraft.trim()) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await patchVendorById(id, { name: vendorDraft.trim() });
      setEditingVendorId(null);
      setVendorDraft('');
      setSuccess('Vendor updated successfully.');
      await loadLookups();
    } catch (saveError) {
      const data = saveError?.response?.data || {};
      setError(firstErrorMessage(data, 'Failed to update vendor.'));
    } finally {
      setSubmitting(false);
    }
  };

  const saveCategory = async (id) => {
    if (!categoryDraft.trim()) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await patchEquipmentCategoryById(id, { name: categoryDraft.trim() });
      setEditingCategoryId(null);
      setCategoryDraft('');
      setSuccess('Category updated successfully.');
      await loadLookups();
    } catch (saveError) {
      const data = saveError?.response?.data || {};
      setError(firstErrorMessage(data, 'Failed to update category.'));
    } finally {
      setSubmitting(false);
    }
  };

  const removeVendor = async (id) => {
    if (!window.confirm('Delete this vendor?')) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await deleteVendorById(id);
      setSuccess('Vendor deleted successfully.');
      await loadLookups();
    } catch (deleteError) {
      const data = deleteError?.response?.data || {};
      setError(firstErrorMessage(data, 'Failed to delete vendor.'));
    } finally {
      setSubmitting(false);
    }
  };

  const removeCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;

    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await deleteEquipmentCategoryById(id);
      setSuccess('Category deleted successfully.');
      await loadLookups();
    } catch (deleteError) {
      const data = deleteError?.response?.data || {};
      setError(firstErrorMessage(data, 'Failed to delete category.'));
    } finally {
      setSubmitting(false);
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
            <h2 className="font-black text-zinc-100 tracking-[0.2em] uppercase text-sm">Lookup_System_Manage</h2>
          </div>
          {/* <div className="text-xs font-black text-orange-500 uppercase tracking-[0.3em] border border-orange-500/20 px-4 py-2 bg-orange-500/5">
            Data Steward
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

          <div className="bg-zinc-900/40 border border-zinc-900 p-8 shadow-2xl relative overflow-hidden group rounded-sm flex items-center justify-between gap-8">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
            <div className="flex items-center gap-6">
              <div className="w-1 h-6 bg-orange-500"></div>
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-100 italic">Registry_Global_Control</h3>
            </div>
            <div className="relative w-full max-w-sm">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="text-zinc-700 text-xs">//</span>
              </div>
              <input
                type="text"
                placeholder="QUERY IDENTIFIER..."
                className="w-full bg-zinc-950/50 border border-zinc-900 pl-10 pr-6 py-3.5 text-xs font-medium text-zinc-300 focus:border-orange-500/30 focus:bg-zinc-950 outline-none transition-all placeholder:text-zinc-800 rounded-sm uppercase tracking-widest"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            <section className="bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col rounded-sm">
              <div className="p-6 border-b border-zinc-950 bg-zinc-950/20">
                <h3 className="text-xs font-black uppercase tracking-[0.4em] text-zinc-500">VENDOR_REGISTRY_NODE</h3>
              </div>

              <form onSubmit={handleCreateVendor} className="p-6 border-b border-zinc-950 flex gap-3 bg-zinc-950/40">
                <input
                  required
                  className="w-full bg-zinc-950 border border-zinc-900 px-4 py-3 text-xs font-medium text-zinc-100 focus:border-orange-500/30 outline-none transition-all placeholder:text-zinc-800 rounded-sm"
                  placeholder="IDENTIFY NEW VENDOR..."
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                />
                <button
                  disabled={submitting}
                  className="px-6 py-3 bg-zinc-800 text-zinc-300 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-orange-600 hover:text-white transition-all disabled:opacity-20 shadow-xl rounded-sm"
                >
                  APPEND
                </button>
              </form>

              <div className="max-h-[500px] overflow-y-auto px-6 py-4 space-y-2">
                {loading ? (
                  <div className="p-8 text-[10px] font-black text-zinc-700 uppercase tracking-widest animate-pulse text-center">SYNCING_VENDORS...</div>
                ) : filteredVendors.length === 0 ? (
                  <div className="p-8 text-[10px] font-black text-zinc-800 uppercase tracking-widest italic text-center text-rose-500/20">NO_REGISTRY_MATCH</div>
                ) : (
                  filteredVendors.map((vendor) => (
                    <div key={vendor.id} className="p-4 bg-zinc-950/30 border border-zinc-900 hover:bg-zinc-800/40 hover:border-zinc-800 rounded-sm flex items-center justify-between gap-4 transition-all group">
                      {editingVendorId === vendor.id ? (
                        <div className="flex-grow flex gap-3">
                          <input
                            className="flex-grow bg-zinc-950 border border-orange-500/30 px-4 py-2 text-xs font-bold text-zinc-100 outline-none rounded-sm"
                            value={vendorDraft}
                            onChange={(e) => setVendorDraft(e.target.value)}
                            autoFocus
                          />
                          <button
                            onClick={() => saveVendor(vendor.id)}
                            className="px-3 py-2 bg-orange-600 text-[9px] font-black text-white uppercase tracking-widest rounded-sm"
                          >
                            COMMIT
                          </button>
                          <button
                            onClick={() => {
                              setEditingVendorId(null);
                              setVendorDraft('');
                            }}
                            className="px-3 py-2 bg-zinc-800 text-[9px] font-black text-zinc-500 hover:text-white uppercase tracking-widest rounded-sm"
                          >
                            ABORT
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-4">
                            <div className="w-1.5 h-1.5 bg-zinc-800 group-hover:bg-orange-500 transition-colors"></div>
                            <span className="font-bold text-zinc-300 group-hover:text-white uppercase text-xs tracking-tight transition-colors">{vendor.name}</span>
                          </div>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                            <button onClick={() => beginVendorEdit(vendor)} className="p-2 text-zinc-600 hover:text-orange-500 transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button onClick={() => removeVendor(vendor.id)} className="p-2 text-zinc-800 hover:text-rose-500 transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden flex flex-col rounded-sm">
              <div className="p-6 border-b border-zinc-950 bg-zinc-950/20">
                <h3 className="text-xs font-black uppercase tracking-[0.4em] text-zinc-500">CATEGORY_REGISTRY_NODE</h3>
              </div>

              <form onSubmit={handleCreateCategory} className="p-6 border-b border-zinc-950 flex gap-3 bg-zinc-950/40">
                <input
                  required
                  className="w-full bg-zinc-950 border border-zinc-900 px-4 py-3 text-xs font-medium text-zinc-100 focus:border-orange-500/30 outline-none transition-all placeholder:text-zinc-800 rounded-sm"
                  placeholder="IDENTIFY NEW CATEGORY..."
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                />
                <button
                  disabled={submitting}
                  className="px-6 py-3 bg-zinc-800 text-zinc-300 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-orange-600 hover:text-white transition-all disabled:opacity-20 shadow-xl rounded-sm"
                >
                  APPEND
                </button>
              </form>

              <div className="max-h-[500px] overflow-y-auto px-6 py-4 space-y-2">
                {loading ? (
                  <div className="p-8 text-[10px] font-black text-zinc-700 uppercase tracking-widest animate-pulse text-center">SYNCING_CATEGORIES...</div>
                ) : filteredCategories.length === 0 ? (
                  <div className="p-8 text-[10px] font-black text-zinc-800 uppercase tracking-widest italic text-center text-rose-500/20">NO_REGISTRY_MATCH</div>
                ) : (
                  filteredCategories.map((category) => (
                    <div key={category.id} className="p-4 bg-zinc-950/30 border border-zinc-900 hover:bg-zinc-800/40 hover:border-zinc-800 rounded-sm flex items-center justify-between gap-4 transition-all group">
                      {editingCategoryId === category.id ? (
                        <div className="flex-grow flex gap-3">
                          <input
                            className="flex-grow bg-zinc-950 border border-orange-500/30 px-4 py-2 text-xs font-bold text-zinc-100 outline-none rounded-sm"
                            value={categoryDraft}
                            onChange={(e) => setCategoryDraft(e.target.value)}
                            autoFocus
                          />
                          <button
                            onClick={() => saveCategory(category.id)}
                            className="px-3 py-2 bg-orange-600 text-[9px] font-black text-white uppercase tracking-widest rounded-sm"
                          >
                            COMMIT
                          </button>
                          <button
                            onClick={() => {
                              setEditingCategoryId(null);
                              setCategoryDraft('');
                            }}
                            className="px-3 py-2 bg-zinc-800 text-[9px] font-black text-zinc-500 hover:text-white uppercase tracking-widest rounded-sm"
                          >
                            ABORT
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-4">
                            <div className="w-1.5 h-1.5 bg-zinc-800 group-hover:bg-orange-500 transition-colors"></div>
                            <span className="font-bold text-zinc-300 group-hover:text-white uppercase text-xs tracking-tight transition-colors">{category.name}</span>
                          </div>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
                            <button onClick={() => beginCategoryEdit(category)} className="p-2 text-zinc-600 hover:text-orange-500 transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button onClick={() => removeCategory(category.id)} className="p-2 text-zinc-800 hover:text-rose-500 transition-colors">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};
