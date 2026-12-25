import React, { useState } from 'react';
import { Plus, Search, Pencil, Trash2, Database } from 'lucide-react';
import { Modal } from '../components/UI';
import { formatINR, productImageUrl } from '../lib/formatters';

const CATEGORIES = ['All', 'Purifiers', 'Dispensers', 'Pumps', 'Filters', 'Spares'];
const IMAGE_OPTIONS = [
  'purifier_ro_wall.jpg',
  'purifier_undersink.jpg',
  'dispenser_floor.jpg',
  'dispenser_tabletop.jpg',
  'pump_booster.jpg',
  'pump_commercial.jpg',
  'filter_sediment_carbon.jpg',
  'filter_ro_membrane.jpg',
  'filter_alkaline_mineral.jpg',
  'filter_uv_chamber.jpg',
  'spare_valve_faucet.jpg',
  'spare_tank_smps_tds.jpg',
];

const emptyForm = {
  sku: '',
  name: '',
  category: 'Purifiers',
  price: '',
  wholesalePrice: '',
  mrp: '',
  moq: '3',
  stock: '25',
  image: 'purifier_ro_wall.jpg',
  description: '',
};

export default function CatalogPage({ products, onSaveProduct, onDeleteProduct, onSeedCatalog, seeding }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const filtered = products.filter((p) => {
    const okCat = cat === 'All' || p.category === cat;
    const q = query.trim().toLowerCase();
    const okQ = !q || p.name.toLowerCase().includes(q) || String(p.sku).toLowerCase().includes(q);
    return okCat && okQ;
  });

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, sku: `CFN-NEW-${Math.floor(100 + Math.random() * 900)}` });
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      sku: p.sku || '',
      name: p.name || '',
      category: p.category || 'Purifiers',
      price: String(p.price ?? ''),
      wholesalePrice: String(p.wholesalePrice ?? ''),
      mrp: String(p.mrp ?? ''),
      moq: String(p.moq ?? 1),
      stock: String(p.stock ?? 0),
      image: (p.image || 'purifier_ro_wall.jpg').replace(/\.png$/i, '.jpg'),
      description: p.description || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...(editing || {}),
      id: editing?.id || `p_${Date.now()}`,
      sku: form.sku,
      name: form.name,
      category: form.category,
      brand: 'Califnco',
      price: Number(form.price),
      wholesalePrice: Number(form.wholesalePrice),
      mrp: Number(form.mrp || form.price),
      moq: Number(form.moq || 1),
      stock: Number(form.stock || 0),
      image: form.image,
      description: form.description,
      rating: editing?.rating ?? 4.7,
      reviews: editing?.reviews ?? 12,
      specs: editing?.specs ?? { Warranty: '1 Year' },
    };
    await onSaveProduct(payload);
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 52+ products..."
              className="w-60 pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                cat === c
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onSeedCatalog}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs font-bold disabled:opacity-50"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Syncing...' : 'Seed 52 SKUs to Firestore'}
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden flex flex-col justify-between group"
          >
            <div>
              <div className="relative bg-white p-3 h-44 flex items-center justify-center">
                <img
                  src={productImageUrl(p.image)}
                  alt={p.name}
                  className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-2.5 left-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/80 text-white">
                  {p.category}
                </span>
                <span
                  className={`absolute top-2.5 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    p.stock <= 15 ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-white'
                  }`}
                >
                  {p.stock} in stock
                </span>
              </div>
              <div className="p-4">
                <p className="text-[10px] font-mono text-slate-400">{p.sku}</p>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2 mt-0.5">{p.name}</h4>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Retail</span>
                    <span className="font-black text-emerald-500 text-sm">{formatINR(p.price)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-purple-400 block">Dealer (MOQ {p.moq})</span>
                    <span className="font-bold text-purple-400 text-sm">{formatINR(p.wholesalePrice)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <button
                onClick={() => openEdit(p)}
                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-500 hover:text-white text-xs font-bold transition"
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                onClick={() => onDeleteProduct(p.id)}
                className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-500 hover:text-white text-xs font-bold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'Add New Product'}>
        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">SKU</label>
              <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-400">Product Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">Retail ₹</label>
              <input required type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">Dealer ₹</label>
              <input required type="number" value={form.wholesalePrice} onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">MRP ₹</label>
              <input type="number" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">Stock</label>
              <input required type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">Dealer MOQ</label>
              <input required type="number" value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400">Image</label>
              <select value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
                {IMAGE_OPTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold uppercase text-slate-400">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold">
            {editing ? 'Save Product Changes' : 'Create Product'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
