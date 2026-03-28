import { useState, useEffect } from 'react';
import { createDocument, getEquipmentCategories, getTechnicians, getVendors } from '../api/endpoints';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../constants/roles';
import { Sidebar } from '../components/Sidebar';

const extractUploadFieldErrors = (data = {}) => ({
  file: Array.isArray(data.file) ? data.file[0] : '',
  title: Array.isArray(data.title) ? data.title[0] : '',
  vendor: Array.isArray(data.vendor) ? data.vendor[0] : '',
  category: Array.isArray(data.category) ? data.category[0] : '',
  metadata: Array.isArray(data.metadata) ? data.metadata[0] : '',
});

export const UploadForm = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [vendors, setVendors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [selectedTechnicianIds, setSelectedTechnicianIds] = useState([]);
  const [metadata, setMetadata] = useState([{ key: '', value: '' }]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({
    file: '',
    title: '',
    vendor: '',
    category: '',
    metadata: '',
  });

  useEffect(() => {
    Promise.allSettled([getVendors(), getEquipmentCategories(), getTechnicians()]).then(
      ([v, c, t]) => {
        if (v.status === 'fulfilled') setVendors(v.value.data);
        else {
          console.error('Failed to load vendors:', v.reason);
          setVendors([]);
        }

        if (c.status === 'fulfilled') setCategories(c.value.data);
        else {
          console.error('Failed to load equipment categories:', c.reason);
          setCategories([]);
        }

        if (t.status === 'fulfilled') setTechnicians(t.value.data);
        else {
          console.error('Failed to load technicians:', t.reason);
          setTechnicians([]);
        }
      }
    );
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({
      file: '',
      title: '',
      vendor: '',
      category: '',
      metadata: '',
    });
    setIsSubmitting(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', e.target.title.value);
    formData.append('vendor', e.target.vendor.value);
    formData.append('category', e.target.category.value);

    const metaObj = metadata.reduce((acc, { key, value }) => {
      if (key) acc[key] = value;
      return acc;
    }, {});
    formData.append('metadata', JSON.stringify(metaObj));

    selectedTechnicianIds.forEach((id) => {
      formData.append('visible_to_ids', String(id));
    });

    try {
      await createDocument(formData);
      navigate('/dashboard');
    } catch (error) {
      console.error('Upload error detail:', error);
      const data = error?.response?.data || {};
      setFieldErrors(extractUploadFieldErrors(data));
      const message = data?.detail || 'Submission failed. Please verify all fields.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950 font-sans text-zinc-100 overflow-hidden relative">
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.02] pointer-events-none mix-blend-overlay z-10"></div>
      <Sidebar />

      <main className="flex-grow flex flex-col min-w-0 bg-zinc-950 relative z-20">
        <header className="h-20 bg-zinc-900/50 backdrop-blur-md border-b border-zinc-900 px-10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-2.5 h-2.5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.6)]"></div>
            <h2 className="font-black text-zinc-100 tracking-[0.2em] uppercase text-sm">Ingestion_Pipe_Protocol</h2>
          </div>
          {/* <div className="text-xs font-black text-orange-500 uppercase tracking-[0.3em] border border-orange-500/20 px-4 py-2 bg-orange-500/5">
            Admin / Technician
          </div> */}
        </header>

        <div className="flex-grow p-10 overflow-y-auto">
          <div className="max-w-4xl space-y-12 bg-zinc-900 p-12 border border-zinc-800 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
            <div className="border-b border-zinc-950 pb-8 mb-12 flex items-end justify-between">
              <div>
                <h3 className="text-3xl font-black text-zinc-100 mb-2 uppercase tracking-tight italic">UPLOAD_REGISTRY_NODE</h3>
                <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-[0.4em]">INITIATING_INGESTION_SEQUENCE // ATTACH_BINARY_AND_METADATA</p>
              </div>
              <div className="text-[10px] font-black text-zinc-800 uppercase tracking-widest bg-zinc-950 px-4 py-2 border border-zinc-900 rounded-sm">
                PIPE_STATUS: <span className="text-emerald-500 animate-pulse">STABLE</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-16">
              <div className="space-y-16">
                {error && (
                  <div className="bg-rose-500/5 border-l-4 border-rose-500 p-4 text-rose-200 text-xs font-black uppercase tracking-[0.2em] animate-pulse">
                    Error: {error}
                  </div>
                )}

                {/* Section 01: Core Metadata */}
                <section className="space-y-8">
                  <div className="text-xs font-black text-zinc-600 uppercase tracking-[0.4em] flex items-center gap-4">
                    <span className="w-2.5 h-2.5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.4)]"></span>
                    ASSET_METADATA_NODE
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                    <div className="col-span-2 group">
                      <label className="block text-xs font-black text-zinc-600 uppercase mb-3 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">Asset_Title</label>
                      <input
                        name="title"
                        required
                        className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                        placeholder="IDENTIFIER_PROMPT..."
                        onChange={() => setFieldErrors((prev) => ({ ...prev, title: '' }))}
                      />
                      {fieldErrors.title && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest">{fieldErrors.title}</p>}
                    </div>
                    <div className="group">
                      <label className="block text-xs font-black text-zinc-600 uppercase mb-3 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">Vendor</label>
                      <select
                        name="vendor"
                        required
                        className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                        onChange={() => setFieldErrors((prev) => ({ ...prev, vendor: '' }))}
                      >
                        <option value="">-- Select Vendor --</option>
                        {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                      </select>
                      {fieldErrors.vendor && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest">{fieldErrors.vendor}</p>}
                    </div>
                    <div className="group">
                      <label className="block text-xs font-black text-zinc-600 uppercase mb-3 ml-1 tracking-[0.2em] group-focus-within:text-zinc-100 transition-colors">Category</label>
                      <select
                        name="category"
                        required
                        className="input-standard !bg-zinc-950 !border-zinc-800 focus:!border-orange-500/50"
                        onChange={() => setFieldErrors((prev) => ({ ...prev, category: '' }))}
                      >
                        <option value="">-- Select Category --</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      {fieldErrors.category && <p className="text-xs text-orange-500 font-black mt-2 ml-1 tracking-widest">{fieldErrors.category}</p>}
                    </div>
                  </div>
                </section>

                {/* Section 02: Binary Data */}
                <section className="space-y-8">
                  <div className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.4em] flex items-center gap-4">
                    <span className="w-1.5 h-6 bg-orange-500"></span>
                    BINARY_ATTACHMENT_STREAM
                  </div>
                  <div className="group relative border border-zinc-900 bg-zinc-950/30 p-12 text-center hover:border-orange-500/30 hover:bg-zinc-950 transition-all cursor-pointer rounded-sm overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <input type="file" required accept=".pdf" className="absolute inset-0 opacity-0 cursor-pointer z-20" onChange={e => {
                      if (e.target.files?.[0]) {
                        console.log(`Buffer Attached: ${e.target.files[0].name}`);
                        setFile(e.target.files[0]);
                        setFieldErrors((prev) => ({ ...prev, file: '' }));
                      }
                    }} />
                    <div className="space-y-5 relative z-10 pointer-events-none">
                      <div className="w-14 h-14 bg-zinc-900 mx-auto flex items-center justify-center border border-zinc-800 text-zinc-500 group-hover:text-orange-500 group-hover:border-orange-500/30 group-hover:bg-zinc-950 transition-all rounded-sm shadow-2xl">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                      </div>
                      <div className="space-y-1">
                        <p className="text-zinc-100 font-bold text-sm uppercase tracking-widest">{file ? file.name : 'Select_Payload_Buffer'}</p>
                        <p className="text-zinc-700 text-[10px] uppercase font-bold tracking-[0.4em]">{file ? `PAYLOAD_SIZE: ${(file.size / 1024).toFixed(1)} KB` : 'LIMIT: 25.0_MEGABYTES // PDF_ONLY'}</p>
                      </div>
                    </div>
                  </div>
                  {fieldErrors.file && <p className="text-[10px] text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.file}</p>}
                </section>

                {/* Section 03: Dynamic Metadata Object */}
                <section className="space-y-8">
                  <div className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.4em] flex items-center gap-4">
                    <span className="w-1.5 h-6 bg-orange-500"></span>
                    ASSET_SPECIFIC_METADATA_TABLE
                  </div>
                  <div className="bg-zinc-950/30 border border-zinc-900 p-8 space-y-3 rounded-sm">
                    {metadata.map((m, i) => (
                      <div key={i} className="flex gap-3 group animate-in slide-in-from-left duration-300">
                        <div className="w-1.5 h-auto bg-zinc-900 group-hover:bg-orange-500/30 transition-colors rounded-full"></div>
                        <input
                          placeholder="IDENTIFIER"
                          className="w-1/3 bg-zinc-950/50 border border-zinc-900 px-5 py-3.5 text-xs font-bold text-zinc-100 uppercase tracking-widest focus:border-orange-500/30 outline-none transition-all placeholder:text-zinc-800 rounded-sm"
                          value={m.key}
                          onChange={e => {
                            const n = [...metadata]; n[i].key = e.target.value.toUpperCase(); setMetadata(n);
                            setFieldErrors((prev) => ({ ...prev, metadata: '' }));
                          }}
                        />
                        <input
                          placeholder="PARAMETER_VALUE"
                          className="flex-grow bg-zinc-950/50 border border-zinc-900 px-5 py-3.5 text-xs font-bold text-zinc-400 focus:text-zinc-100 uppercase tracking-widest focus:border-orange-500/30 outline-none transition-all placeholder:text-zinc-800 rounded-sm"
                          value={m.value}
                          onChange={e => {
                            const n = [...metadata]; n[i].value = e.target.value; setMetadata(n);
                            setFieldErrors((prev) => ({ ...prev, metadata: '' }));
                          }}
                        />
                        {metadata.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setMetadata(metadata.filter((_, idx) => idx !== i))}
                            className="p-4 text-zinc-800 hover:text-rose-500 transition-colors"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))}
                    <button type="button" onClick={() => setMetadata([...metadata, { key: '', value: '' }])} className="text-orange-500 text-[10px] font-black uppercase tracking-[0.3em] hover:text-orange-400 py-4 flex items-center justify-center gap-3 transition-all border border-dashed border-zinc-900 hover:border-orange-500/30 w-full mt-4 bg-zinc-900/10 rounded-sm">
                      <span className="text-lg leading-none">+</span> APPEND_METADATA_ROW
                    </button>
                    {fieldErrors.metadata && <p className="text-[10px] text-orange-500 font-black mt-2 ml-1 tracking-widest uppercase italic">{fieldErrors.metadata}</p>}
                  </div>
                </section>

                {/* Section 04: Technician Visibility */}
                <section className="space-y-8">
                  <div className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.4em] flex items-center gap-4">
                    <span className="w-1.5 h-6 bg-orange-500"></span>
                    OPERATOR_ACCESS_ALLOWLIST
                  </div>

                  <div className="bg-zinc-950/30 border border-zinc-900 p-8 rounded-sm">
                    {technicians.length === 0 ? (
                      <p className="text-[10px] text-zinc-800 font-bold uppercase tracking-widest italic text-center py-8">
                        NO_IDENTIFIED_OPERATORS_PENDING
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {technicians.map((t) => {
                          const checked = selectedTechnicianIds.includes(t.id);
                          return (
                            <label key={t.id} className={`flex items-center justify-between p-4 border transition-all cursor-pointer group rounded-sm ${checked ? 'bg-orange-600/10 border-orange-500/40 shadow-lg shadow-orange-500/5' : 'bg-zinc-950/50 border-zinc-900 hover:border-zinc-800 hover:bg-zinc-900/50'}`}>
                              <div className="flex items-center gap-4">
                                <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-[10px] font-black transition-all ${checked ? 'bg-orange-500 border-orange-500 text-white' : 'bg-zinc-950 border-zinc-800 text-zinc-600 group-hover:border-zinc-700'}`}>
                                  {t.username?.substring(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div className={`text-xs font-bold uppercase tracking-tight transition-colors ${checked ? 'text-zinc-100' : 'text-zinc-500 group-hover:text-zinc-400'}`}>{t.username}</div>
                                  <div className="text-[9px] text-zinc-700 font-medium uppercase tracking-widest">Technician_Node</div>
                                </div>
                              </div>
                              <div className={`w-5 h-5 border transition-all flex items-center justify-center rounded-sm ${checked ? 'bg-orange-500 border-orange-500' : 'bg-zinc-950 border-zinc-800 group-hover:border-zinc-700'}`}>
                                {checked && (
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                  </svg>
                                )}
                              </div>
                              <input
                                type="checkbox"
                                className="hidden"
                                checked={checked}
                                onChange={(e) => {
                                  const nextChecked = e.target.checked;
                                  setSelectedTechnicianIds((prev) => {
                                    if (nextChecked) return Array.from(new Set([...prev, t.id]));
                                    return prev.filter((id) => id !== t.id);
                                  });
                                }}
                              />
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                <div className="pt-12 flex justify-end gap-10 border-t border-zinc-950">
                  <Link to="/dashboard" className="py-4 text-xs font-black uppercase tracking-[0.5em] text-zinc-700 hover:text-zinc-100 transition-all underline underline-offset-8 decoration-zinc-900">ABORT_SYNC</Link>
                  <button
                    disabled={isSubmitting}
                    className="bg-zinc-100 text-zinc-900 px-12 py-5 font-black text-sm uppercase tracking-[0.3em] hover:bg-orange-500 hover:text-white active:scale-[0.98] disabled:opacity-20 transition-all shadow-2xl"
                  >
                    {isSubmitting ? 'PROCESSING_SYNC...' : 'UPLOAD'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};
