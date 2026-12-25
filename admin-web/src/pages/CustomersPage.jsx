import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  User,
  Mail,
  Phone,
  MapPin,
  Gift,
  ShoppingBag,
  Eye,
  IndianRupee,
} from 'lucide-react';
import { Modal, StatCard, StatusBadge } from '../components/UI';
import { formatINR, formatDate, exportRowsToCsv } from '../lib/formatters';

export default function CustomersPage({ customers, orders }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  // Build order history map per customer UID / email fallback
  const customerRows = useMemo(() => {
    return customers.map((c) => {
      const cEmail = String(c.email || '').toLowerCase();
      const matchedOrders = orders.filter(
        (o) =>
          (o.userId && o.userId === c.id) ||
          (cEmail && String(o.email || '').toLowerCase() === cEmail)
      );
      const totalSpent = matchedOrders
        .filter((o) => String(o.status).toLowerCase() !== 'cancelled')
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      return {
        ...c,
        orders: matchedOrders,
        orderCount: matchedOrders.length,
        totalSpent,
      };
    });
  }, [customers, orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customerRows;
    return customerRows.filter(
      (c) =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.city || '').toLowerCase().includes(q) ||
        String(c.referralCode || '').toLowerCase().includes(q) ||
        String(c.id || '').toLowerCase().includes(q)
    );
  }, [customerRows, query]);

  const activeBuyers = customerRows.filter((c) => c.orderCount > 0).length;
  const totalRevenue = customerRows.reduce((s, c) => s + c.totalSpent, 0);
  const avgOrderValue = (() => {
    const allCount = customerRows.reduce((s, c) => s + c.orderCount, 0);
    return allCount > 0 ? Math.round(totalRevenue / allCount) : 0;
  })();

  const handleExport = () => {
    exportRowsToCsv(
      'califnco-customers.csv',
      ['UID', 'Name', 'Email', 'Phone', 'City', 'Referral Code', 'Credits (INR)', 'Orders', 'Total Spent (INR)', 'Joined'],
      filtered.map((c) => [
        c.id,
        c.name || '',
        c.email || '',
        c.phone || '',
        c.city || '',
        c.referralCode || '',
        c.referralCredits ?? 0,
        c.orderCount,
        c.totalSpent,
        formatDate(c.createdAt),
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Customers" value={customers.length} subtitle="Registered retail accounts" icon={User} accent="sky" />
        <StatCard title="Active Buyers" value={activeBuyers} subtitle="Placed at least 1 order" icon={ShoppingBag} accent="emerald" />
        <StatCard title="Customer Revenue" value={formatINR(totalRevenue)} subtitle="Non-cancelled orders" icon={IndianRupee} accent="indigo" />
        <StatCard title="Avg Order Value" value={formatINR(avgOrderValue)} subtitle="Across customer orders" icon={Gift} accent="amber" />
      </div>

      {/* Search + Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, phone, city, referral..."
            className="w-80 max-w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
        >
          <Download className="w-4 h-4" />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Customers Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">City</th>
                <th className="px-5 py-3.5">Referral</th>
                <th className="px-5 py-3.5">Orders</th>
                <th className="px-5 py-3.5">Total Spend</th>
                <th className="px-5 py-3.5 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/20 text-sky-400 font-black text-sm flex items-center justify-center shrink-0">
                        {(c.name || 'C').slice(0, 1).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{c.name || 'Unnamed Customer'}</div>
                        <div className="text-[11px] font-mono text-slate-400 truncate max-w-[160px]">{c.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <div className="text-slate-700 dark:text-slate-200">{c.email || '—'}</div>
                    <div className="text-slate-500">{c.phone || '—'}</div>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">{c.city || '—'}</td>
                  <td className="px-5 py-4 text-xs">
                    <span className="font-mono font-bold text-sky-400">{c.referralCode || '—'}</span>
                    <div className="text-[11px] text-emerald-500 font-semibold">{formatINR(c.referralCredits ?? 0)} credits</div>
                  </td>
                  <td className="px-5 py-4 font-bold text-slate-900 dark:text-white">{c.orderCount}</td>
                  <td className="px-5 py-4 font-bold text-emerald-500">{formatINR(c.totalSpent)}</td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => setSelected(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white text-xs font-bold transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-500">
                    No matching customers found yet. Customers registered in the mobile app will appear live here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Profile & Order History Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Customer Details'}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-2 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Profile Info</p>
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100"><Mail className="w-3.5 h-3.5 text-sky-400" /> {selected.email || '—'}</div>
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100"><Phone className="w-3.5 h-3.5 text-emerald-400" /> {selected.phone || '—'}</div>
                <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100"><MapPin className="w-3.5 h-3.5 text-amber-400" /> {selected.city || '—'}</div>
                <div className="text-[11px] font-mono text-slate-400 pt-1">UID: {selected.id}</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-2 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account Summary</p>
                <div className="flex justify-between"><span className="text-slate-400">Role</span><StatusBadge status={selected.role || 'customer'} /></div>
                <div className="flex justify-between"><span className="text-slate-400">Referral Code</span><span className="font-mono font-bold text-sky-400">{selected.referralCode || '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Referral Credits</span><span className="font-bold text-emerald-500">{formatINR(selected.referralCredits ?? 0)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Joined</span><span className="text-slate-600 dark:text-slate-300">{formatDate(selected.createdAt)}</span></div>
                <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700"><span className="font-bold text-slate-400">Total Spend</span><span className="font-black text-emerald-500">{formatINR(selected.totalSpent)}</span></div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Order History ({selected.orders.length})
              </h4>
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {selected.orders.map((o) => (
                  <div key={o.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-sky-500 text-xs">{o.orderId || o.id}</span>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.paymentStatus || 'Pending'} />
                        <StatusBadge status={o.status || 'Pending Payment'} />
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                      {(o.items || []).map((i) => `${i.quantity}× ${i.name}`).join(', ') || 'No item summary'}
                    </p>
                    <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                      <span>{formatDate(o.createdAt)} · {o.razorpayPaymentId || 'Unpaid'}</span>
                      <span className="font-bold text-emerald-500 text-xs">{formatINR(o.totalAmount)}</span>
                    </div>
                  </div>
                ))}
                {selected.orders.length === 0 && (
                  <p className="text-center py-6 text-xs text-slate-500 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                    This customer has not placed any orders yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
