import { useState } from 'react';
import { generateFollowUp } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function FollowUpPage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ prospectName: '', companyName: '', role: '', offer: '', valueProp: '', tone: 'Professional' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleGenerate = async () => {
    if (!form.offer || !form.valueProp) return toast.error('Fill offer and value proposition');
    if ((user?.credits || 0) < 3) return toast.error('Need 3 credits');
    setLoading(true);
    try {
      const { data } = await generateFollowUp(form);
      setResult(data.data.followUps);
      updateUser({ credits: data.credits });
      toast.success('Follow-up sequence generated!');
    } catch (err) { toast.error(err.response?.data?.message || 'Generation failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <header className="flex h-16 items-center justify-between border-b border-border-dark bg-background-dark px-8 shrink-0">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-white font-syne">Follow-up Generator</h2>
          <span className="rounded-full bg-border-dark px-2 py-0.5 text-xs text-text-muted">3 credits</span>
        </div>
        <span className="text-sm text-text-muted"><span className="text-primary">{user?.credits}</span> credits left</span>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <div className="w-2/5 overflow-y-auto p-8 border-r border-border-dark bg-background-dark">
          <div className="flex flex-col gap-5 max-w-sm">
            <div>
              <h3 className="text-lg font-semibold text-white font-syne">Prospect Info</h3>
              <p className="text-sm text-text-muted mt-1">Generate a 3-email follow-up sequence.</p>
            </div>
            {[['Prospect Name', 'prospectName', 'Sarah Connor'], ['Company', 'companyName', 'Acme Corp'], ['Role', 'role', 'CTO'], ['Your Offer', 'offer', 'AI sales automation'], ['Value Prop', 'valueProp', 'Reduce sales workload by 60%']].map(([label, key, ph]) => (
              <div key={key} className="flex flex-col gap-2">
                <label className="text-sm font-medium text-text-muted">{label}</label>
                <input className="h-11 w-full rounded-lg border border-border-dark bg-input-bg px-4 text-text-main placeholder-text-muted/50 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all text-sm"
                  placeholder={`e.g. ${ph}`} type="text" value={form[key]} onChange={set(key)} />
              </div>
            ))}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-text-muted">Tone</label>
              <div className="flex items-center rounded-lg border border-border-dark bg-input-bg p-1">
                {['Casual', 'Professional', 'Urgent'].map(t => (
                  <button key={t} onClick={() => setForm(p => ({ ...p, tone: t }))}
                    className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-all ${form.tone === t ? 'bg-[#444a21] text-white shadow-sm' : 'text-text-muted hover:text-white'}`}>{t}</button>
                ))}
              </div>
            </div>
            <button onClick={handleGenerate} disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-base font-bold text-slate-900 hover:bg-primary-hover active:scale-[0.98] transition-all disabled:opacity-60">
              {loading ? <><span className="material-symbols-outlined animate-spin text-[20px]">autorenew</span>Generating...</> : <><span className="material-symbols-outlined text-[20px]">autorenew</span>Generate Sequence</>}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-8 bg-surface-dark">
          {!result ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="material-symbols-outlined text-5xl text-border-dark mb-4">autorenew</span>
              <p className="text-text-muted text-sm">Your 3-email follow-up sequence<br />will appear here</p>
            </div>
          ) : (
            <div className="max-w-2xl mx-auto flex flex-col gap-6">
              <h3 className="text-xl font-bold text-white font-syne">Follow-up Sequence</h3>
              {result.map((fu, i) => (
                <div key={i} className="rounded-xl bg-background-dark border border-border-dark overflow-hidden">
                  <div className="flex items-center justify-between px-6 py-4 border-b border-border-dark bg-[#1d1f0e]">
                    <div className="flex items-center gap-3">
                      <span className="text-xs bg-primary/20 text-primary px-2 py-1 rounded-full font-medium">Day {fu.dayNumber}</span>
                      <p className="text-white text-sm font-semibold">{fu.subject}</p>
                    </div>
                    <button onClick={() => { navigator.clipboard.writeText(`Subject: ${fu.subject}\n\n${fu.body}`); toast.success('Copied!'); }}
                      className="text-text-muted hover:text-primary transition-colors">
                      <span className="material-symbols-outlined text-[18px]">content_copy</span>
                    </button>
                  </div>
                  <div className="p-6 font-mono text-sm leading-relaxed text-slate-200 whitespace-pre-wrap">{fu.body}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
