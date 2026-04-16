
import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { generateEmail } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TONES = ['Professional', 'Friendly', 'Confident', 'Casual', 'Direct', 'Empathetic'];
const LENGTHS = [
  { value: 'short', label: 'Short', desc: '80-100 words' },
  { value: 'medium', label: 'Medium', desc: '100-130 words' },
  { value: 'long', label: 'Long', desc: '150-180 words' },
];

const InputField = ({ label, name, value, onChange, placeholder, required, multiline }) => (
  <div>
    <label className="block text-sm font-medium text-white mb-2">
      {label} {required && <span className="text-red-400">*</span>}
    </label>
    {multiline ? (
      <textarea
        name={name} value={value} onChange={onChange} placeholder={placeholder} rows={3}
        className="w-full px-4 py-3 bg-surface-lighter border border-border-dark rounded-lg text-white placeholder-text-secondary focus:outline-none focus:border-primary transition-colors resize-none text-sm"
      />
    ) : (
      <input
        type="text" name={name} value={value} onChange={onChange} placeholder={placeholder}
        className="w-full px-4 py-3 bg-surface-lighter border border-border-dark rounded-lg text-white placeholder-text-secondary focus:outline-none focus:border-primary transition-colors text-sm"
      />
    )}
  </div>
);

const GeneratePage = () => {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    targetPersona: '', companyName: '', industry: '', painPoint: '',
    offer: '', valueProp: '', cta: '', tone: 'Professional', emailLength: 'medium'
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.targetPersona || !form.companyName || !form.industry || !form.painPoint || !form.offer) {
      return toast.error('Please fill in all required fields');
    }
    if ((user?.credits ?? 0) < 5) {
      return toast.error('Insufficient credits. Please upgrade your plan.');
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await generateEmail({ ...form, tone: form.tone.toLowerCase() });
      setResult(res.data.data);
      updateUser({ credits: res.data.data.creditsRemaining });
      toast.success('Email generated! 5 credits used.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white font-display">Generate Cold Email</h1>
          <p className="text-text-secondary mt-1">Fill in the details to generate a personalized email • <span className="text-primary">5 credits</span></p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Form */}
          <div className="bg-surface-dark border border-border-dark rounded-2xl p-6">
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <InputField label="Target Persona" name="targetPersona" value={form.targetPersona} onChange={handleChange} placeholder="e.g., VP of Sales, SaaS startup, 50-200 employees" required />
              <InputField label="Company Name" name="companyName" value={form.companyName} onChange={handleChange} placeholder="e.g., TechFlow Inc." required />
              <InputField label="Industry" name="industry" value={form.industry} onChange={handleChange} placeholder="e.g., B2B SaaS, FinTech, E-commerce" required />
              <InputField label="Pain Point" name="painPoint" value={form.painPoint} onChange={handleChange} placeholder="e.g., Low reply rates on cold outreach, poor lead quality" required multiline />
              <InputField label="Your Offer" name="offer" value={form.offer} onChange={handleChange} placeholder="e.g., AI-powered email personalization tool" required />
              <InputField label="Value Proposition" name="valueProp" value={form.valueProp} onChange={handleChange} placeholder="e.g., Increase reply rates by 3x in 30 days" />
              <InputField label="Call to Action" name="cta" value={form.cta} onChange={handleChange} placeholder="e.g., Book a 15-min demo call" />

              {/* Tone */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">Tone</label>
                <div className="flex flex-wrap gap-2">
                  {TONES.map(t => (
                    <button key={t} type="button" onClick={() => setForm(p => ({ ...p, tone: t }))}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${form.tone === t ? 'bg-primary text-background-dark border-primary' : 'border-border-dark text-text-secondary hover:border-white/30 hover:text-white'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Length */}
              <div>
                <label className="block text-sm font-medium text-white mb-2">Email Length</label>
                <div className="grid grid-cols-3 gap-2">
                  {LENGTHS.map(l => (
                    <button key={l.value} type="button" onClick={() => setForm(p => ({ ...p, emailLength: l.value }))}
                      className={`p-3 rounded-lg border text-left transition-all ${form.emailLength === l.value ? 'bg-primary/10 border-primary text-white' : 'border-border-dark text-text-secondary hover:border-white/30'}`}>
                      <div className="text-sm font-medium">{l.label}</div>
                      <div className="text-xs text-text-secondary">{l.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3.5 bg-primary text-background-dark font-bold rounded-lg hover:bg-primary-hover transition-all shadow-[0_0_20px_rgba(232,255,71,0.2)] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-base">
                {loading ? (
                  <><span className="material-symbols-outlined animate-spin text-[18px]">refresh</span> Generating...</>
                ) : (
                  <><span className="material-symbols-outlined text-[18px]">auto_awesome</span> Generate Email (5 credits)</>
                )}
              </button>
            </form>
          </div>

          {/* Result */}
          <div className="flex flex-col gap-4">
            {loading && (
              <div className="bg-surface-dark border border-border-dark rounded-2xl p-8 flex flex-col items-center gap-4 min-h-64 justify-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-3xl animate-pulse">auto_awesome</span>
                </div>
                <p className="text-white font-medium">AI is crafting your email...</p>
                <p className="text-text-secondary text-sm">This usually takes 5-10 seconds</p>
              </div>
            )}

            {result && !loading && (
              <div className="bg-surface-dark border border-primary/30 rounded-2xl p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                    <span className="text-white font-semibold">Generated Email</span>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleCopy(`Subject: ${result.subject}\n\n${result.body}`)}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-lighter border border-border-dark text-white rounded-lg text-sm hover:border-primary/50 transition-colors">
                      <span className="material-symbols-outlined text-[16px]">{copied ? 'check' : 'content_copy'}</span>
                      {copied ? 'Copied!' : 'Copy All'}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-text-secondary text-xs mb-1 uppercase tracking-wider">Subject Line</p>
                  <div className="bg-surface-lighter border border-border-dark rounded-lg p-3">
                    <p className="text-primary font-medium text-sm">{result.subject}</p>
                  </div>
                </div>

                <div>
                  <p className="text-text-secondary text-xs mb-1 uppercase tracking-wider">Email Body</p>
                  <div className="bg-surface-lighter border border-border-dark rounded-lg p-4">
                    <p className="text-white text-sm leading-relaxed whitespace-pre-wrap">{result.body}</p>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button onClick={handleSubmit}
                    className="flex-1 py-2.5 border border-border-dark text-white rounded-lg text-sm font-medium hover:bg-surface-lighter transition-colors flex items-center justify-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">refresh</span> Regenerate
                  </button>
                </div>

                <div className="flex items-center gap-2 p-3 bg-green-900/20 border border-green-500/20 rounded-lg">
                  <span className="material-symbols-outlined text-green-400 text-[18px]">check_circle</span>
                  <span className="text-green-400 text-sm">Email saved to your history</span>
                </div>
              </div>
            )}

            {!result && !loading && (
              <div className="bg-surface-dark border border-dashed border-border-dark rounded-2xl p-8 flex flex-col items-center gap-3 text-center min-h-64 justify-center">
                <span className="material-symbols-outlined text-text-secondary text-4xl">mail_outline</span>
                <p className="text-white font-medium">Your email will appear here</p>
                <p className="text-text-secondary text-sm">Fill in the form and click Generate</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GeneratePage;
