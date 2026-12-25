import React from 'react';
import {
  ShoppingBag,
  Users,
  Wrench,
  IndianRupee,
  PackageCheck,
  TrendingUp,
  ArrowUpRight,
} from 'lucide-react';
import { StatCard, StatusBadge } from '../components/UI';
import { formatINR, formatDate } from '../lib/formatters';

export default function DashboardPage({ orders, dealers, bookings, products, onNavigate }) {
  const totalRevenue = orders
    .filter((o) => String(o.status).toLowerCase() !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const dealerRevenue = orders
    .filter((o) => o.orderRole === 'dealer' && String(o.status).toLowerCase() !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const customerRevenue = totalRevenue - dealerRevenue;
  const pendingDealers = dealers.filter((d) => d.dealerStatus === 'pending').length;
  const openTickets = bookings.filter((b) => String(b.status).toLowerCase() !== 'resolved').length;
  const lowStock = products.filter((p) => Number(p.stock) <= 15).length;

  const categories = ['Purifiers', 'Dispensers', 'Pumps', 'Filters', 'Spares'];
  const catStats = categories.map((cat) => {
    const count = products.filter((p) => p.category === cat).length;
    const rev = orders.reduce((acc, o) => {
      const items = Array.isArray(o.items) ? o.items : [];
      return (
        acc +
        items
          .filter((i) => i.category === cat)
          .reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 1), 0)
      );
    }, 0);
    return { cat, count, rev };
  });
  const maxRev = Math.max(...catStats.map((c) => c.rev), 1);

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Total Revenue"
          value={formatINR(totalRevenue)}
          subtitle={`Customer ${formatINR(customerRevenue)} · Dealer ${formatINR(dealerRevenue)}`}
          icon={IndianRupee}
          accent="emerald"
        />
        <StatCard
          title="Total Orders"
          value={orders.length}
          subtitle={`${orders.filter((o) => o.orderRole === 'dealer').length} wholesale bulk orders`}
          icon={ShoppingBag}
          accent="sky"
        />
        <StatCard
          title="Pending Dealers"
          value={pendingDealers}
          subtitle={`${dealers.filter((d) => d.dealerStatus === 'approved').length} approved active`}
          icon={Users}
          accent="amber"
        />
        <StatCard
          title="Open Service Tickets"
          value={openTickets}
          subtitle={`${bookings.length} total requests · ${lowStock} low stock SKUs`}
          icon={Wrench}
          accent="rose"
        />
      </div>

      {/* Charts + Quick Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-500" />
                Revenue by Category
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Live breakdown from synced orders</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-400">
              {products.length} Active SKUs
            </span>
          </div>

          <div className="space-y-4">
            {catStats.map((c) => {
              const pct = Math.max(4, Math.round((c.rev / maxRev) * 100));
              return (
                <div key={c.cat}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {c.cat} <span className="text-slate-400 font-normal">({c.count} items)</span>
                    </span>
                    <span className="font-bold text-emerald-500">{formatINR(c.rev)}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-500"
                      style={{ width: `${c.rev > 0 ? pct : 3}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-emerald-500" />
              Channel Split
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">Retail vs. Wholesale volume</p>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/20">
                <div className="flex justify-between text-xs font-bold text-sky-400 uppercase">
                  <span>Customer Retail</span>
                  <span>{totalRevenue ? Math.round((customerRevenue / totalRevenue) * 100) : 0}%</span>
                </div>
                <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{formatINR(customerRevenue)}</p>
              </div>
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
                <div className="flex justify-between text-xs font-bold text-purple-400 uppercase">
                  <span>Dealer Wholesale</span>
                  <span>{totalRevenue ? Math.round((dealerRevenue / totalRevenue) * 100) : 0}%</span>
                </div>
                <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{formatINR(dealerRevenue)}</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('dealers')}
            className="mt-6 w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition"
          >
            <span>Review {pendingDealers} Pending Dealers</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Recent Live Orders */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Latest Orders (Live Sync)</h3>
          <button
            onClick={() => onNavigate('orders')}
            className="text-xs font-bold text-sky-500 hover:text-sky-400"
          >
            View All →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-6 py-3">Order ID</th>
                <th className="px-6 py-3">Customer / Dealer</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {orders.slice(0, 6).map((o) => (
                <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="px-6 py-3.5 font-mono font-bold text-sky-500">{o.orderId || o.id}</td>
                  <td className="px-6 py-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white">{o.customerName || 'Guest'}</div>
                    <div className="text-xs text-slate-500">{o.items?.length || 0} item(s)</div>
                  </td>
                  <td className="px-6 py-3.5"><StatusBadge status={o.orderRole || 'customer'} /></td>
                  <td className="px-6 py-3.5 font-bold text-emerald-500">{formatINR(o.totalAmount)}</td>
                  <td className="px-6 py-3.5"><StatusBadge status={o.status} /></td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">{formatDate(o.createdAt)}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    No orders yet. Place an order in the Mobile App to see it appear live here!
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
