'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Product } from '@/lib/types';
import { adminConfirm } from '@/lib/adminConfirm';
import BundleLinkModal from '@/components/admin/BundleLinkModal';
import {
  PlusCircle,
  Search,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  ExternalLink,
  Package,
  RefreshCw,
  Layers,
  Check,
  X,
  Save,
  Zap,
  Flame,
} from 'lucide-react';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [bundleModalOpen, setBundleModalOpen] = useState(false);

  // Quick Inline Price Editing
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editPricePKR, setEditPricePKR] = useState<number>(0);
  const [editOrigPricePKR, setEditOrigPricePKR] = useState<number>(0);
  const [savingPriceId, setSavingPriceId] = useState<string | null>(null);

  const startEditingPrice = (prod: Product) => {
    setEditingPriceId(prod.id);
    setEditPricePKR(prod.pricePKR);
    setEditOrigPricePKR(prod.originalPricePKR || 0);
  };

  const handleSaveProductPrice = async (prodId: string) => {
    try {
      setSavingPriceId(prodId);
      const res = await fetch(`/api/products/${prodId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pricePKR: Number(editPricePKR) || 0,
          originalPricePKR: Number(editOrigPricePKR) || 0,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === prodId
              ? {
                  ...p,
                  pricePKR: Number(editPricePKR) || 0,
                  originalPricePKR: Number(editOrigPricePKR) || 0,
                }
              : p
          )
        );
        setEditingPriceId(null);
      } else {
        alert(data.error || 'Failed to update price');
      }
    } catch (err) {
      alert('Error updating price');
    } finally {
      setSavingPriceId(null);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/products');
      const data = await res.json();
      if (data.success) {
        setProducts(data.products);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSyncFromSeed = async () => {
    const confirmed = await adminConfirm(
      'Do you want to sync/restore the 18 products from your local store to cloud? This will ensure all products are present.',
      { title: 'Sync Products to Cloud', confirmLabel: 'Sync Now', destructive: false }
    );
    if (!confirmed) {
      return;
    }
    try {
      setSyncing(true);
      const res = await fetch('/api/admin/seed', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        alert(`Success: ${data.message}`);
        fetchProducts();
      } else {
        alert(`Error: ${data.error || 'Failed to sync'}`);
      }
    } catch {
      alert('Failed to connect to server.');
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleSoldOut = async (id: string) => {
    setTogglingId(id);
    try {
      const res = await fetch(`/api/products/${id}/toggle-sold`, { method: 'POST' });
      const data = await res.json();
      if (data.success && data.product) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, isSoldOut: data.product.isSoldOut } : p))
        );
      }
    } catch (err) {
      alert('Failed to update product stock status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleToggleTrending = async (prod: Product) => {
    const newStatus = !prod.isTrending;
    setTogglingId(prod.id);
    try {
      const res = await fetch(`/api/products/${prod.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isTrending: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) =>
          prev.map((p) => (p.id === prod.id ? { ...p, isTrending: newStatus } : p))
        );
      } else {
        alert(data.error || 'Failed to update trending status');
      }
    } catch {
      alert('Error updating trending status');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    const confirmed = await adminConfirm(
      `Are you sure you want to delete "${title}"? This cannot be undone.`,
      { title: 'Delete Product', confirmLabel: 'Delete Product', destructive: true }
    );
    if (!confirmed) {
      return;
    }

    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
      } else {
        alert(data.error || 'Failed to delete product.');
      }
    } catch {
      alert('Error connecting to server.');
    }
  };

  const filtered = products.filter((p) => {
    const matchCat = categoryFilter === 'All' || p.category === categoryFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.shortDescription || '').toLowerCase().includes(q) ||
      (p.fullDescription || '').toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))];

  const getDescriptionPreview = (prod: Product) => {
    if (prod.shortDescription) return prod.shortDescription;
    if (prod.fullDescription) {
      const firstLine = prod.fullDescription.split('\n')[0] || '';
      return firstLine.replace(/^[-*•✓]\s*/, '');
    }
    return 'No description';
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE600]/10 border border-[#FFE600]/25 text-[#FFE600] text-[10px] font-black uppercase tracking-[0.18em] mb-2.5">
            <Package className="w-3 h-3" />
            <span>Catalog &amp; Pricing</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Products
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Update prices, edit features, and toggle sold-out status for your tools.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={handleSyncFromSeed}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#161616] hover:bg-[#222222] text-zinc-300 hover:text-white text-xs font-bold border border-white/[0.08] transition disabled:opacity-50 cursor-pointer"
            title="Sync products from store data to cloud database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-[#FFE600]' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync'}</span>
          </button>

          <Link
            href="/admin/products/prices"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#161616] hover:bg-[#222222] text-white border border-white/[0.12] text-xs font-bold transition"
            title="Open Quick Bulk Price & Supplier Cost Editor"
          >
            <Zap className="w-3.5 h-3.5 text-[#FFE600]" />
            <span>Bulk Prices</span>
          </Link>

          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black text-xs font-extrabold shadow-lg shadow-[#FFE600]/20 transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by title, category, keywords..."
            className="w-full pl-10 pr-4 py-2.5 bg-black border border-white/[0.08] focus:border-[#FFE600] rounded-xl text-white text-xs placeholder-zinc-500 focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3.5 py-2.5 bg-black border border-white/[0.08] focus:border-[#FFE600] rounded-xl text-white text-xs focus:outline-none"
        >
          {categories.map((c) => (
            <option key={c} value={c} className="bg-black">
              Category: {c}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="py-20 text-center text-xs text-zinc-500">Loading products...</div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center px-4">
            <Package className="w-12 h-12 text-zinc-600 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-white">No products found</h3>
            <p className="text-xs text-zinc-500 mt-1 mb-4">
              Try clearing your search query or sync your 18 products from local store to cloud.
            </p>
            <button
              onClick={handleSyncFromSeed}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFE600] hover:bg-[#E0CA00] text-black text-xs font-bold transition shadow-lg shadow-[#FFE600]/20"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing...' : 'Restore 18 Local Products to Cloud'}</span>
            </button>
          </div>
        ) : (
          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((prod) => {
              const profitPKR = prod.costPKR ? prod.pricePKR - prod.costPKR : null;
              const marginPct =
                profitPKR !== null && prod.pricePKR > 0
                  ? Math.round((profitPKR / prod.pricePKR) * 100)
                  : null;

              return (
                <div
                  key={prod.id}
                  className="p-5 rounded-3xl bg-[#161616] border border-white/[0.08] hover:border-[#FFE600]/35 transition-all flex flex-col justify-between gap-4"
                >
                  {/* Top Row: Image + Title + Category */}
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={prod.images[0] || 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80'}
                          alt={prod.title}
                          className="w-12 h-12 rounded-2xl object-cover bg-black shrink-0 border border-white/[0.08]"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-display font-extrabold text-white text-base truncate">
                              {prod.title}
                            </span>
                            {prod.badge && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-[#FFE600]/15 text-[#FFE600] border border-[#FFE600]/30">
                                {prod.badge}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <span className="px-2 py-0.5 rounded-full bg-white/[0.05] text-[10px] text-zinc-400 font-semibold">
                              {prod.category}
                            </span>
                            {prod.variants && prod.variants.length > 1 && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-cyan-500/15 text-cyan-300">
                                {prod.variants.length} Tiers
                              </span>
                            )}
                            {prod.isDailyRate && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/15 text-amber-300">
                                Daily Rate
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Circular Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <Link
                          href={`/product/${prod.slug || prod.id}`}
                          target="_blank"
                          className="p-2 rounded-full bg-[#111111] hover:bg-[#FFE600] text-zinc-400 hover:text-black border border-white/[0.08] transition"
                          title="View on Storefront"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href={`/admin/products/edit/${prod.id}`}
                          className="p-2 rounded-full bg-[#111111] hover:bg-[#FFE600] text-zinc-400 hover:text-black border border-white/[0.08] transition"
                          title="Edit Product"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          onClick={() => handleDelete(prod.id, prod.title)}
                          className="p-2 rounded-full bg-[#111111] hover:bg-red-950/60 text-zinc-400 hover:text-red-400 border border-white/[0.08] transition cursor-pointer"
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {getDescriptionPreview(prod)}
                    </p>
                  </div>

                  {/* Middle Row: Price & Inline Edit + Profit Margin Bar */}
                  <div className="p-3.5 rounded-2xl bg-[#111111] border border-white/[0.06] space-y-2">
                    {editingPriceId === prod.id ? (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-zinc-400 block font-semibold mb-1">Sale (PKR)</label>
                            <input
                              type="number"
                              value={editPricePKR}
                              onChange={(e) => setEditPricePKR(Number(e.target.value))}
                              className="w-full bg-[#161616] border border-white/15 rounded-full px-3 py-1.5 text-xs text-white font-bold focus:outline-none focus:border-[#FFE600]"
                              autoFocus
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-zinc-400 block font-semibold mb-1">Cut (PKR)</label>
                            <input
                              type="number"
                              value={editOrigPricePKR}
                              onChange={(e) => setEditOrigPricePKR(Number(e.target.value))}
                              className="w-full bg-[#161616] border border-white/15 rounded-full px-3 py-1.5 text-xs text-zinc-300 focus:outline-none"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveProductPrice(prod.id)}
                            disabled={savingPriceId === prod.id}
                            className="flex-1 py-1.5 px-3 bg-[#FFE600] hover:bg-[#E0CA00] text-black text-xs font-extrabold rounded-full flex items-center justify-center gap-1 transition cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{savingPriceId === prod.id ? 'Saving...' : 'Save'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPriceId(null)}
                            className="py-1.5 px-3 bg-[#1A1A1A] text-zinc-300 text-xs font-bold rounded-full cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-display text-xl font-extrabold text-[#FFE600]">
                              Rs {prod.pricePKR.toLocaleString()}
                            </span>
                            {prod.originalPricePKR > prod.pricePKR && (
                              <span className="text-[11px] text-zinc-500 line-through">
                                Rs {prod.originalPricePKR.toLocaleString()}
                              </span>
                            )}
                          </div>
                          {profitPKR !== null && (
                            <div className="text-[11px] text-emerald-400 font-semibold mt-0.5">
                              Profit: +Rs {profitPKR.toLocaleString()} ({marginPct}% margin)
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditingPrice(prod)}
                          className="px-3 py-1.5 rounded-full bg-[#161616] hover:bg-[#222222] text-zinc-300 hover:text-[#FFE600] border border-white/[0.08] text-[11px] font-bold transition cursor-pointer"
                        >
                          Edit Price
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bottom Row: Stock + Trending Pills */}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleToggleSoldOut(prod.id)}
                      disabled={togglingId === prod.id}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-bold text-xs transition border cursor-pointer ${
                        prod.isSoldOut
                          ? 'bg-red-500/15 text-red-400 border-red-500/30 hover:bg-red-500/25'
                          : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25'
                      }`}
                    >
                      {prod.isSoldOut ? (
                        <><XCircle className="w-3.5 h-3.5" /><span>Sold Out</span></>
                      ) : (
                        <><CheckCircle className="w-3.5 h-3.5" /><span>In Stock</span></>
                      )}
                    </button>

                    <button
                      onClick={() => handleToggleTrending(prod)}
                      disabled={togglingId === prod.id}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-bold text-xs transition border cursor-pointer ${
                        prod.isTrending
                          ? 'bg-[#FFE600] text-black border-[#FFE600]'
                          : 'bg-[#111111] text-zinc-400 border-white/[0.08] hover:text-white'
                      }`}
                    >
                      <Flame className={`w-3.5 h-3.5 ${prod.isTrending ? 'fill-black text-black' : 'text-zinc-500'}`} />
                      <span>{prod.isTrending ? 'Trending' : '+ Trending'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BundleLinkModal
        isOpen={bundleModalOpen}
        onClose={() => setBundleModalOpen(false)}
        products={products}
      />
    </div>
  );
}
