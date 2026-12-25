import React from 'react';
import { X } from 'lucide-react';

export function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();
  const map = {
    confirmed: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    packed: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    shipped: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    delivered: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    cancelled: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    approved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    pending: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    rejected: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    open: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    scheduled: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
    'in progress': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    resolved: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    paid: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    'pending payment': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    'payment failed': 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    failed: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    'invalid signature': 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    'insufficient stock': 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    'needs refund': 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    dealer: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    customer: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  };
  const cls = map[normalized] || 'bg-slate-500/15 text-slate-400 border-slate-500/30';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border ${cls}`}>
      {status || 'Unknown'}
    </span>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'sky' }) {
  const accents = {
    sky: 'from-sky-500/20 to-cyan-500/10 text-sky-400 border-sky-500/20',
    emerald: 'from-emerald-500/20 to-teal-500/10 text-emerald-400 border-emerald-500/20',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-400 border-amber-500/20',
    rose: 'from-rose-500/20 to-pink-500/10 text-rose-400 border-rose-500/20',
    indigo: 'from-indigo-500/20 to-violet-500/10 text-indigo-400 border-indigo-500/20',
  };
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 shadow-sm hover:border-sky-500/40 transition-colors">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-slate-900 dark:text-white">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl bg-gradient-to-br border ${accents[accent] || accents.sky}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className={`w-full ${maxWidth} rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
