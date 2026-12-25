import React, { useState } from 'react';
import { CheckCircle2, XCircle, Building2, Phone, Mail, FileText } from 'lucide-react';
import { StatusBadge } from '../components/UI';
import { formatDate } from '../lib/formatters';

export default function DealersPage({ dealers, onSetDealerStatus }) {
  const [filter, setFilter] = useState('all');
  const filtered = dealers.filter((d) => filter === 'all' || d.dealerStatus === filter);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize border transition ${
                filter === s
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {s} ({s === 'all' ? dealers.length : dealers.filter((d) => d.dealerStatus === s).length})
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          Approving a dealer unlocks wholesale pricing live in their mobile app instantly.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((d) => (
          <div
            key={d.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-500/20 flex items-center justify-center text-purple-400">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white">{d.businessName || d.name}</h4>
                    <p className="text-xs text-slate-500">Contact: {d.name} · {d.city || 'India'}</p>
                  </div>
                </div>
                <StatusBadge status={d.dealerStatus || 'pending'} />
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-slate-400" /> {d.email}</div>
                <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-slate-400" /> {d.phone || '—'}</div>
                <div className="flex items-center gap-2"><FileText className="w-3.5 h-3.5 text-slate-400" /> GST: {d.gstNumber || 'Not Provided'}</div>
                <div className="text-slate-400">Joined: {formatDate(d.createdAt)}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              {d.dealerStatus !== 'approved' && (
                <button
                  onClick={() => onSetDealerStatus(d, 'approved')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
                >
                  <CheckCircle2 className="w-4 h-4" /> Approve Dealer
                </button>
              )}
              {d.dealerStatus !== 'rejected' && (
                <button
                  onClick={() => onSetDealerStatus(d, 'rejected')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-bold transition"
                >
                  <XCircle className="w-4 h-4" /> Reject
                </button>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="md:col-span-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
            No dealer accounts in this status queue yet.
          </div>
        )}
      </div>
    </div>
  );
}
