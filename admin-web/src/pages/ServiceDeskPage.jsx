import React, { useState } from 'react';
import { Wrench, Calendar, MapPin, UserCheck } from 'lucide-react';
import { StatusBadge } from '../components/UI';

const TICKET_STATUSES = ['Open', 'Scheduled', 'In Progress', 'Resolved'];

export default function ServiceDeskPage({ bookings, onUpdateBooking }) {
  const [techInputs, setTechInputs] = useState({});

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Ticket</th>
                <th className="px-5 py-3.5">Customer & Address</th>
                <th className="px-5 py-3.5">Service / Product</th>
                <th className="px-5 py-3.5">Preferred Slot</th>
                <th className="px-5 py-3.5">Technician</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="px-5 py-4">
                    <div className="font-mono font-bold text-sky-500">{b.bookingId || b.id}</div>
                    <StatusBadge status={b.status || 'Open'} />
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{b.customerName}</div>
                    <div className="text-xs text-slate-500">{b.phone}</div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 max-w-[220px] truncate">
                      <MapPin className="w-3 h-3 shrink-0" /> {b.address}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-amber-500" /> {b.serviceType}
                    </div>
                    <div className="text-xs text-slate-500">{b.productName}</div>
                    {b.notes && <div className="text-[11px] text-slate-400 italic mt-0.5">"{b.notes}"</div>}
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1 font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-sky-500" /> {b.preferredDate}
                    </div>
                    <div className="text-slate-500">{b.timeSlot}</div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="Assign tech..."
                        value={techInputs[b.id] ?? b.technician ?? ''}
                        onChange={(e) => setTechInputs({ ...techInputs, [b.id]: e.target.value })}
                        className="w-32 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        onClick={() =>
                          onUpdateBooking(b, {
                            technician: techInputs[b.id] ?? b.technician ?? '',
                            status: b.status === 'Open' ? 'Scheduled' : b.status,
                          })
                        }
                        title="Save technician"
                        className="p-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={b.status || 'Open'}
                      onChange={(e) => onUpdateBooking(b, { status: e.target.value })}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      {TICKET_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-500">
                    No service bookings yet. Submit one from the Mobile App Service tab!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
