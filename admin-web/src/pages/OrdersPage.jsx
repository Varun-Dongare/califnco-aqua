import React, { useState } from 'react';
import { Search, Download, MapPin, CreditCard, Eye } from 'lucide-react';
import { StatusBadge, Modal } from '../components/UI';
import { formatINR, formatDate, exportRowsToCsv, productImageUrl } from '../lib/formatters';

const ORDER_STATUSES = ['Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

export default function OrdersPage({ orders, onUpdateOrderStatus }) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const filtered = orders.filter((o) => {
    const matchesRole = roleFilter === 'all' || (o.orderRole || 'customer') === roleFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      String(o.orderId || o.id).toLowerCase().includes(q) ||
      String(o.customerName || '').toLowerCase().includes(q) ||
      String(o.razorpayPaymentId || '').toLowerCase().includes(q) ||
      String(o.email || '').toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  const handleExport = () => {
    exportRowsToCsv(
      'califnco-orders.csv',
      ['Order ID', 'Role', 'Customer', 'Email', 'Phone', 'Total (INR)', 'Status', 'Payment ID', 'Address', 'Date'],
      filtered.map((o) => [
        o.orderId || o.id,
        o.orderRole || 'customer',
        o.customerName,
        o.email,
        o.phone,
        o.totalAmount,
        o.status,
        o.razorpayPaymentId || '',
        o.address || '',
        formatDate(o.createdAt),
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order ID, name, payment ID..."
              className="w-72 pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
            />
          </div>
          {['all', 'customer', 'dealer'].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition border ${
                roleFilter === r
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {r === 'all' ? 'All Roles' : `${r}s`}
            </button>
          ))}
        </div>

        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow transition"
        >
          <Download className="w-4 h-4" />
          Export CSV ({filtered.length})
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Order ID</th>
                <th className="px-5 py-3.5">Buyer</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Items</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Payment</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="px-5 py-4">
                    <div className="font-mono font-bold text-sky-500">{o.orderId || o.id}</div>
                    <div className="text-[11px] text-slate-500">{formatDate(o.createdAt)}</div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900 dark:text-white">{o.customerName}</div>
                    <div className="text-xs text-slate-500">{o.phone || o.email}</div>
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={o.orderRole || 'customer'} />
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
                    {o.items?.length || 0} SKU(s)
                    <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                      {o.items?.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </div>
                  </td>
                  <td className="px-5 py-4 font-bold text-emerald-500">{formatINR(o.totalAmount)}</td>
                  <td className="px-5 py-4">
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {o.razorpayPaymentId || 'COD/Pending'}
                    </div>
                    <StatusBadge status={o.paymentStatus || 'Paid'} />
                  </td>
                  <td className="px-5 py-4">
                    <select
                      value={o.status || 'Confirmed'}
                      onChange={(e) => onUpdateOrderStatus(o, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => setSelected(o)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white text-xs font-bold transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-500 text-sm">
                    No matching orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Order ${selected?.orderId || selected?.id || ''}`}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <p className="text-[11px] font-bold uppercase text-slate-400">Customer / Dealer</p>
                <p className="font-bold text-slate-900 dark:text-white mt-1">{selected.customerName}</p>
                <p className="text-xs text-slate-500">{selected.email}</p>
                <p className="text-xs text-slate-500">{selected.phone}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <p className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5" /> Payment (Razorpay)
                </p>
                <p className="font-mono font-bold text-sky-500 mt-1 text-xs">{selected.razorpayPaymentId || '—'}</p>
                <p className="text-xs text-slate-500 mt-1">Total: <strong className="text-emerald-500">{formatINR(selected.totalAmount)}</strong></p>
                {selected.discount > 0 && (
                  <p className="text-xs text-emerald-500">Referral/Promo Discount: -{formatINR(selected.discount)}</p>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <p className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> Delivery Address (OpenStreetMap)
              </p>
              <p className="mt-1 text-slate-800 dark:text-slate-200">{selected.address || '—'}</p>
              {selected.coordinates && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${selected.coordinates.lat}&mlon=${selected.coordinates.lng}#map=16/${selected.coordinates.lat}/${selected.coordinates.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block mt-1.5 text-xs font-bold text-sky-500 hover:underline"
                >
                  Open Pin on OpenStreetMap ({Number(selected.coordinates.lat).toFixed(4)}, {Number(selected.coordinates.lng).toFixed(4)}) →
                </a>
              )}
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase text-slate-400 mb-2">Items Ordered</p>
              <div className="space-y-2">
                {(selected.items || []).map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                      <img
                        src={productImageUrl(item.image)}
                        alt={item.name}
                        className="w-11 h-11 rounded-lg object-cover bg-white border border-slate-200"
                      />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white text-xs">{item.name}</p>
                        <p className="text-[11px] text-slate-500">{item.quantity} × {formatINR(item.price)}</p>
                      </div>
                    </div>
                    <p className="font-bold text-emerald-500 text-xs">{formatINR(item.quantity * item.price)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
