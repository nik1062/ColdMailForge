import { useState, useEffect, useCallback } from 'react';
import { getHistory, deleteHistory } from '../services/api';
import toast from 'react-hot-toast';

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await getHistory({ search, page, limit: 10 });
      setHistory(data.data);
      setPagination(data.pagination);
    } catch { toast.error('Failed to load history'); }
    finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this email?')) return;
    try {
      await deleteHistory(id);
      toast.success('Deleted');
      if (selected?._id === id) setSelected(null);
      fetchHistory();
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <header className="flex h-16 items-center justify-between border-b border-border-dark bg-background-dark px-8 shrink-0">
        <h2 className="text-lg font-bold text-white font-syne">Generation History</h2>
        <div className="relative">
          <input className="h-9 w-64 rounded-lg border border-border-dark bg-input-bg pl-9 pr-4 text-text-main placeholder-text-muted/50 focus:border-primary focus:outline-none text-sm"
            placeholder="Search emails..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-text-muted text-[18px]">search</span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* List */}
        <div className="w-2/5 border-r border-border-dark bg-background-dark overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <span className="material-symbols-outlined animate-spin text-primary text-3xl">autorenew</span>
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center px-8">
              <span className="material-symbols-outlined text-4xl text-border-dark mb-3">history</span>
              <p className="text-text-muted text-sm">No emails found. Start generating!</p>
            </div>
          ) : (
            <div className="divide-y divide-border-dark">
              {history.map(item => (
                <button key={item._id} onClick={() => setSelected(item)}
                  className={`w-full text-left p-4 hover:bg-border-dark/50 transition-colors ${selected?._id === item._id ? 'bg-border-dark' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-white text-sm font-medium truncate">{item.subject}</p>
                      <p className="text-text-muted text-xs mt-1 truncate">{item.inputs?.companyName || item.inputs?.prospectName || 'Unknown'}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${item.type === 'follow_up' ? 'bg-blue-500/20 text-blue-400' : 'bg-primary/20 text-primary'}`}>
                          {item.type === 'follow_up' ? 'Follow-up' : 'Cold Email'}
                        </span>
                        <span className="text-[10px] text-text-muted">{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(item._id); }} className="text-text-muted hover:text-red-400 transition-colors shrink-0">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </button>
              ))}
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-border-dark">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="text-text-muted hover:text-white disabled:opacity-40 text-sm">← Prev</button>
              <span className="text-xs text-text-muted">{page} / {pagination.pages}</span>
              <button disabled={page >= pagination.pages} onClick={() => setPage(p => p + 1)} className="text-text-muted hover:text-white disabled:opacity-40 text-sm">Next →</button>
            </div>
          )}
        </div>

        {/* Detail */}
        <div className="flex-1 overflow-y-auto p-8 bg-surface-dark">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="material-symbols-outlined text-5xl text-border-dark mb-4">email</span>
              <p className="text-text-muted">Select an email to preview</p>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-white font-syne">{selected.subject}</h3>
                  <p className="text-text-muted text-sm">{selected.inputs?.companyName} · {selected.inputs?.prospectName}</p>
                </div>
                <button onClick={() => { navigator.clipboard.writeText(`Subject: ${selected.subject}\n\n${selected.body}`); toast.success('Copied!'); }}
                  className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/20 transition-colors border border-primary/20">
                  <span className="material-symbols-outlined text-[14px]">content_copy</span>Copy
                </button>
              </div>
              <div className="rounded-xl bg-background-dark border border-border-dark p-6">
                <div className="font-mono text-sm leading-relaxed text-slate-200 whitespace-pre-wrap">{selected.body}</div>
              </div>
              {selected.followUps?.length > 0 && (
                <div className="flex flex-col gap-4">
                  <h4 className="text-white font-semibold font-syne">Follow-up Sequence</h4>
                  {selected.followUps.map((fu, i) => (
                    <div key={i} className="rounded-xl bg-background-dark border border-border-dark p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">Day {fu.dayNumber}</span>
                        <p className="text-white text-sm font-medium">{fu.subject}</p>
                      </div>
                      <p className="text-slate-300 text-sm font-mono whitespace-pre-wrap">{fu.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
