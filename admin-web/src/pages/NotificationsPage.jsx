import React, { useState } from 'react';
import { Bell, Send } from 'lucide-react';
import { formatDate } from '../lib/formatters';

export default function NotificationsPage({ notifications, onBroadcast }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    try {
      await onBroadcast({ title: title.trim(), body: body.trim() });
      setTitle('');
      setBody('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-1">
          <Send className="w-4 h-4 text-sky-500" /> Broadcast Push Alert
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          Writes directly to Firestore <code className="font-mono">notifications</code> for live in-app & FCM alerts across all mobile users.
        </p>

        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-400">Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Monsoon RO Filter Service — 20% Off!"
              className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-400">Message Body</label>
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Book your annual maintenance before Sunday and get a free TDS check."
              className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm disabled:opacity-50"
          >
            {sending ? 'Sending...' : 'Send Broadcast Alert'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-amber-500" /> Alert Log ({notifications.length})
        </h3>
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {notifications.map((n) => (
            <div key={n.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
              <div className="flex justify-between items-start gap-2">
                <p className="font-bold text-sm text-slate-900 dark:text-white">{n.title}</p>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-sky-500/15 text-sky-400">
                  {n.userId === 'all' ? 'Broadcast' : 'Targeted'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{n.body}</p>
              <p className="text-[10px] text-slate-400 mt-2">{formatDate(n.createdAt)}</p>
            </div>
          ))}
          {notifications.length === 0 && (
            <p className="text-center py-10 text-sm text-slate-500">No notifications sent yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
