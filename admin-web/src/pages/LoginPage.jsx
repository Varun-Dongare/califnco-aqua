import React, { useState } from 'react';
import { Droplets, Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';

export default function LoginPage({ onLogin, onDemoEnter, isFirebaseConfigured, error }) {
  const [email, setEmail] = useState(import.meta.env.VITE_ADMIN_EMAIL || '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onLogin(email, password);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950 p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl p-8 shadow-2xl">
        <div className="flex items-center space-x-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-sky-500/30">
            <Droplets className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">Califnco Aqua</h1>
            <p className="text-xs font-bold uppercase tracking-widest text-sky-400">Admin Control Panel</p>
          </div>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 leading-relaxed">
            <strong className="block text-amber-300 mb-0.5">Firebase keys not configured yet</strong>
            Add your Spark-plan keys to <code className="font-mono bg-black/30 px-1 rounded">admin-web/.env</code> to enable live Firestore sync, or explore in preview mode below.
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center space-x-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                placeholder="Enter your admin email"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !isFirebaseConfigured}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-500 hover:to-cyan-400 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-sky-600/25 transition"
          >
            <span>{submitting ? 'Signing in...' : 'Sign in to Admin Panel'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-5 pt-5 border-t border-slate-800">
          <button
            type="button"
            onClick={onDemoEnter}
            className="w-full py-2.5 rounded-xl border border-slate-700 hover:border-sky-500/60 text-slate-300 hover:text-white text-xs font-bold transition"
          >
            Launch Local UI Preview (Demo Data)
          </button>
        </div>

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Real-time sync powered by Firebase Auth & Firestore · Deployed on Vercel
        </p>
      </div>
    </div>
  );
}
