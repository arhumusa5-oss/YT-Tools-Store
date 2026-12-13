'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Wallet,
  Activity,
  MessageSquareQuote,
  Settings,
  RefreshCw,
  ExternalLink,
  Search,
  Lock,
  TrendingUp,
  Clock,
  Sparkles,
  Check,
  Trash2,
  PlusCircle,
  Save,
  LogOut,
} from 'lucide-react';
import { Order, Product, Review, StoreSettings } from '@/lib/types';

type AdminTab = 'dashboard' | 'orders' | 'products' | 'finances' | 'analytics' | 'reviews' | 'settings';
type PeriodFilter = 'lifetime' | 'this_month' | 'last_month';

export default function CreatorCorePreviewAdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [pin, setPin] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [period, setPeriod] = useState<PeriodFilter>('lifetime');
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [analytics, setAnalytics] = useState<{
    liveVisitorsCount: number;
    todayVisitors: number;
    todayPageviews: number;
    todayOrders: number;
    conversionRate: number;
  } | null>(null);

  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [productSearch, setProductSearch] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  // Finance inline edit drafts
  const [costDrafts, setCostDrafts] = useState<Record<string, { cost: string; vendor: string; paid: boolean }>>({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('yt_admin_token') : null;
    setToken(stored);
    setAuthChecked(true);
  }, []);

  const authHeaders = (t: string | null): HeadersInit =>
    t ? { 'x-admin-token': t, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };

  const loadAllAdminData = async (activeToken: string) => {
    setLoading(true);
    try {
      const headers = { 'x-admin-token': activeToken };
      const [ordRes, prodRes, revRes, setRes, anaRes] = await Promise.all([
        fetch('/api/orders', { headers }),
        fetch('/api/products', { headers }),
        fetch('/api/reviews', { headers }),
        fetch('/api/settings', { headers }),
        fetch('/api/analytics/stats', { headers }),
      ]);

      if (ordRes.status === 401) {
        localStorage.removeItem('yt_admin_token');
        setToken(null);
        return;
      }

      if (ordRes.ok) {
        const ordData = await ordRes.json();
        const list: Order[] = Array.isArray(ordData) ? ordData : ordData.orders || [];
        setOrders(list);
        const drafts: Record<string, { cost: string; vendor: string; paid: boolean }> = {};
        list.forEach((o) => {
          drafts[o.id] = {
            cost: o.costPKR !== undefined ? String(o.costPKR) : '',
            vendor: o.vendorName || '',
            paid: o.vendorPaymentStatus === 'paid',
          };
        });
        setCostDrafts(drafts);
      }

      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProducts(Array.isArray(prodData) ? prodData : prodData.products || []);
      }

      if (revRes.ok) {
        const revData = await revRes.json();
        setReviews(Array.isArray(revData) ? revData : revData.reviews || []);
      }

      if (setRes.ok) {
        setSettings(await setRes.json());
      }

      if (anaRes.ok) {
        setAnalytics(await anaRes.json());
      }
    } catch (err) {
      console.error('Preview admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadAllAdminData(token);
    }
  }, [token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setLoginError(data.error || 'Invalid PIN or password');
      } else {
        localStorage.setItem('yt_admin_token', data.token);
        setToken(data.token);
      }
    } catch {
      setLoginError('Network error while signing in');
    } finally {
      setLoggingIn(false);
    }
  };

  const filteredPeriodOrders = useMemo(() => {
    if (period === 'lifetime') return orders;
    const now = new Date();
    const targetMonth = period === 'this_month' ? now.getMonth() : (now.getMonth() + 11) % 12;
    const targetYear =
      period === 'last_month' && now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();

    return orders.filter((o) => {
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
    });
  }, [orders, period]);

  const stats = useMemo(() => {
    const valid = filteredPeriodOrders.filter((o) => o.status !== 'cancelled');
    const revenue = valid.reduce((sum, o) => sum + (o.totalPKR || 0), 0);
    const cost = valid.reduce((sum, o) => sum + (o.costPKR || 0), 0);
    const profit = revenue - cost;
    const margin = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
    const pending = filteredPeriodOrders.filter((o) => o.status === 'pending').length;
    const unpaidVendor = valid
      .filter((o) => (o.costPKR || 0) > 0 && o.vendorPaymentStatus !== 'paid')
      .reduce((sum, o) => sum + (o.costPKR || 0), 0);
    return { revenue, cost, profit, margin, pending, unpaidVendor };
  }, [filteredPeriodOrders]);

  const searchedOrders = useMemo(() => {
    return orders.filter((o) => {
      const statusOk = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      const q = orderSearch.trim().toLowerCase();
      const searchOk =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerWhatsApp.toLowerCase().includes(q) ||
        (o.transactionId || '').toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [orders, orderStatusFilter, orderSearch]);

  const searchedProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter(
      (p) => !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    if (!token) return;
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    }
  };

  const saveFinanceRow = async (orderId: string) => {
    if (!token) return;
    const draft = costDrafts[orderId];
    if (!draft) return;
    setSavingOrderId(orderId);
    try {
      const costNum = Number(draft.cost) || 0;
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({
          costPKR: costNum,
          vendorName: draft.vendor,
          vendorPaymentStatus: draft.paid ? 'paid' : 'unpaid',
        }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  costPKR: costNum,
                  vendorName: draft.vendor,
                  vendorPaymentStatus: draft.paid ? 'paid' : 'unpaid',
                }
              : o
          )
        );
      }
    } finally {
      setSavingOrderId(null);
    }
  };

  const toggleProductSoldOut = async (productId: string) => {
    if (!token) return;
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}/toggle-sold`, {
      method: 'PATCH',
      headers: authHeaders(token),
    });
    if (res.ok) {
      const updated = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, isSoldOut: updated.isSoldOut ?? !p.isSoldOut } : p))
      );
    }
  };

  const updateReviewStatus = async (id: string, status: 'approved' | 'rejected') => {
    if (!token) return;
    const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  };

  const deleteReview = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/reviews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !settings) return;
    setSavingSettings(true);
    setSettingsSavedMsg('');
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSettingsSavedMsg('Settings saved!');
        setTimeout(() => setSettingsSavedMsg(''), 2500);
      }
    } finally {
      setSavingSettings(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#080808] text-[#f0f0f0] flex items-center justify-center text-sm">
        Checking admin session...
      </div>
    );
  }

  if (!token) {
    return (
      <div
        className="min-h-screen bg-[#080808] text-[#f0f0f0] flex items-center justify-center p-4"
        style={{ fontFamily: 'var(--font-inter), Inter, sans-serif' }}
      >
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl bg-[#111111] border border-white/10 p-7 space-y-5 shadow-2xl"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-[10px] font-black uppercase tracking-widest">
              <Lock className="w-3 h-3" />
              <span>Creator Core Admin Preview</span>
            </div>
            <h1
              className="text-2xl font-extrabold text-[#f0f0f0] pt-2"
              style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
            >
              Sign in to view real store data
            </h1>
            <p className="text-xs text-[#888888]">
              Uses your real YT Tools Store admin credentials.
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-semibold">
              {loginError}
            </div>
          )}

          <div className="space-y-3">
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter Admin PIN / Password"
              required
              className="w-full px-4 py-3 rounded-xl bg-[#080808] border border-white/10 focus:border-[#39ff14] text-sm text-[#f0f0f0] outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-3 rounded-full bg-[#39ff14] hover:brightness-110 text-black font-extrabold text-sm transition cursor-pointer disabled:opacity-50"
          >
            {loggingIn ? 'Signing in...' : 'Unlock Admin Preview'}
          </button>

          <div className="text-center">
            <Link href="/preview" className="text-xs text-[#888888] hover:text-[#39ff14]">
              &larr; Back to Store Preview
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: `Orders (${orders.length})`, icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'products', label: `Products (${products.length})`, icon: <Package className="w-4 h-4" /> },
    { id: 'finances', label: 'Finances & Profit', icon: <Wallet className="w-4 h-4" /> },
    { id: 'analytics', label: 'Live Analytics', icon: <Activity className="w-4 h-4" /> },
    { id: 'reviews', label: `Reviews (${reviews.length})`, icon: <MessageSquareQuote className="w-4 h-4" /> },
    { id: 'settings', label: 'Store Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div
      className="min-h-screen bg-[#080808] text-[#f0f0f0] flex flex-col lg:flex-row"
      style={{ fontFamily: 'var(--font-inter), Inter, sans-serif' }}
    >
      {/* ================= CREATOR CORE SIDEBAR (#0d0d0d) ================= */}
      <aside className="w-full lg:w-64 bg-[#0d0d0d] border-b lg:border-b-0 lg:border-r border-white/[0.08] p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center justify-between lg:block mb-6">
            <div>
              <div
                className="text-xl font-extrabold tracking-tight"
                style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
              >
                <span className="text-[#39ff14]">YT</span>{' '}
                <span className="text-[#f0f0f0]">ADMIN</span>
              </div>
              <p className="text-[10px] text-[#888888] uppercase tracking-[0.18em] mt-0.5">
                Creator Core Preview
              </p>
            </div>
            <Link
              href="/preview"
              className="lg:hidden px-3 py-1.5 rounded-full border border-white/15 text-xs font-semibold text-[#39ff14]"
            >
              Store &rarr;
            </Link>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-2.5 rounded-full text-xs font-bold flex items-center gap-2.5 whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#39ff14] text-black shadow-[0_0_20px_rgba(57,255,20,0.2)]'
                      : 'text-[#f0f0f0]/75 hover:bg-white/[0.04] hover:text-[#f0f0f0]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-2 pt-6 border-t border-white/[0.08]">
          <Link
            href="/preview"
            className="px-3.5 py-2 rounded-full border border-white/15 hover:border-[#39ff14]/50 text-xs font-semibold text-[#f0f0f0] flex items-center justify-between transition"
          >
            <span>View Store Preview</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#39ff14]" />
          </Link>
          <Link
            href="/admin"
            className="px-3.5 py-2 rounded-full border border-white/10 hover:bg-white/[0.04] text-xs font-semibold text-[#888888] hover:text-[#f0f0f0] flex items-center justify-between transition"
          >
            <span>Main /admin</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('yt_admin_token');
              setToken(null);
            }}
            className="px-3.5 py-2 rounded-full text-xs font-semibold text-red-400 hover:bg-red-500/10 flex items-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ================= MAIN WORKSPACE ================= */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#39ff14]/10 border border-[#39ff14]/25 text-[#39ff14] text-[10px] font-black uppercase tracking-[0.18em]">
              <Sparkles className="w-3 h-3" />
              <span>Creator Core Control Center</span>
            </span>
            <h1
              className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#f0f0f0] capitalize"
              style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
            >
              {activeTab === 'dashboard' ? 'Store Dashboard' : activeTab}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => token && loadAllAdminData(token)}
              className="px-4 py-2 rounded-full bg-[#111111] border border-white/10 hover:border-[#39ff14]/40 text-xs font-bold text-[#f0f0f0] flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#39ff14]' : ''}`} />
              <span>Refresh Data</span>
            </button>
            <Link
              href="/admin/products/new"
              className="px-4 py-2 rounded-full bg-[#39ff14] hover:brightness-110 text-black text-xs font-extrabold flex items-center gap-1.5 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </Link>
          </div>
        </div>

        {/* ================= TAB 1: DASHBOARD ================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Period Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'lifetime', label: 'Lifetime' },
                  { id: 'this_month', label: 'This Month' },
                  { id: 'last_month', label: 'Last Month' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                    period === p.id
                      ? 'bg-[#39ff14] text-black'
                      : 'bg-[#111111] border border-white/10 text-[#f0f0f0]/80 hover:border-[#39ff14]/40'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08]">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#888888]">
                  <span>Total Revenue</span>
                  <TrendingUp className="w-4 h-4 text-[#39ff14]" />
                </div>
                <div
                  className="mt-3 text-3xl font-extrabold text-[#39ff14]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  Rs {stats.revenue.toLocaleString()}
                </div>
                <p className="mt-1 text-xs text-[#888888]">{filteredPeriodOrders.length} orders</p>
              </div>

              <div className="p-5 rounded-2xl bg-[#111111] border border-[#f5c518]/40 shadow-[0_0_40px_-20px_rgba(245,197,24,0.35)]">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#f5c518]">
                  <span>Net Profit</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#f5c518]/15 text-[10px]">
                    {stats.margin}% margin
                  </span>
                </div>
                <div
                  className="mt-3 text-3xl font-extrabold text-[#f5c518]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  Rs {stats.profit.toLocaleString()}
                </div>
                <p className="mt-1 text-xs text-[#888888]">Cost: Rs {stats.cost.toLocaleString()}</p>
              </div>

              <div className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08]">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#888888]">
                  <span>Pending Orders</span>
                  <Clock className="w-4 h-4 text-[#22d3ee]" />
                </div>
                <div
                  className="mt-3 text-3xl font-extrabold text-[#22d3ee]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  {stats.pending}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="mt-1 text-xs text-[#22d3ee] hover:underline cursor-pointer"
                >
                  Review orders &rarr;
                </button>
              </div>

              <div className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08]">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#888888]">
                  <span>Live Visitors</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#39ff14]/15 text-[#39ff14] text-[10px]">
                    Live
                  </span>
                </div>
                <div
                  className="mt-3 text-3xl font-extrabold text-[#f0f0f0]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  {analytics?.liveVisitorsCount ?? 0}
                </div>
                <p className="mt-1 text-xs text-[#888888]">
                  {analytics?.todayVisitors ?? 0} today &bull; {analytics?.conversionRate ?? 0}% conv
                </p>
              </div>
            </div>

            {/* Recent Orders Table */}
            <div className="rounded-2xl bg-[#111111] border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2
                  className="text-lg font-extrabold text-[#f0f0f0]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  Recent Orders
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-bold text-[#39ff14] hover:underline cursor-pointer"
                >
                  View all {orders.length} &rarr;
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#080808] text-[#888888] uppercase text-[10px]">
                    <tr>
                      <th className="py-3 px-4 rounded-l-xl">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4">Sale</th>
                      <th className="py-3 px-4">Payment</th>
                      <th className="py-3 px-4 rounded-r-xl">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredPeriodOrders.slice(0, 10).map((o) => (
                      <tr key={o.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono font-bold text-[#39ff14]">{o.id}</td>
                        <td className="py-3 px-4 font-semibold text-[#f0f0f0]">
                          {o.customerName}
                          <div className="text-[10px] text-[#888888] font-mono">{o.customerWhatsApp}</div>
                        </td>
                        <td className="py-3 px-4 text-[#888888] max-w-[200px] truncate">
                          {o.items.map((i) => `${i.title} (x${i.quantity})`).join(', ')}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#f0f0f0]">
                          Rs {o.totalPKR.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 uppercase text-[#888888]">{o.paymentMethod}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              o.status === 'completed'
                                ? 'bg-[#39ff14]/15 text-[#39ff14]'
                                : o.status === 'processing'
                                ? 'bg-[#22d3ee]/15 text-[#22d3ee]'
                                : o.status === 'cancelled'
                                ? 'bg-red-500/15 text-red-400'
                                : 'bg-[#f5c518]/15 text-[#f5c518]'
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: ORDERS ================= */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#888888] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search Order ID, customer, WhatsApp, TID..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#111111] border border-white/10 text-xs text-[#f0f0f0] outline-none focus:border-[#39ff14]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {['all', 'pending', 'processing', 'completed', 'cancelled'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setOrderStatusFilter(s)}
                    className={`px-3.5 py-2 rounded-full text-xs font-bold capitalize cursor-pointer ${
                      orderStatusFilter === s
                        ? 'bg-[#39ff14] text-black'
                        : 'bg-[#111111] border border-white/10 text-[#f0f0f0]/80'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#111111] border border-white/[0.08] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080808] text-[#888888] uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Customer &amp; WhatsApp</th>
                    <th className="py-3 px-4">Items</th>
                    <th className="py-3 px-4">TID / Payment</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {searchedOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-mono font-bold text-[#39ff14]">{o.id}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#f0f0f0]">{o.customerName}</div>
                        <div className="text-[11px] text-[#888888] font-mono">{o.customerWhatsApp}</div>
                      </td>
                      <td className="py-3 px-4 text-[#888888] max-w-[200px] truncate">
                        {o.items.map((i) => `${i.title} (x${i.quantity})`).join(', ')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="uppercase font-semibold text-[#f0f0f0]">{o.paymentMethod}</div>
                        <div className="text-[11px] font-mono text-[#f5c518]">{o.transactionId || '-'}</div>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#f0f0f0]">
                        Rs {o.totalPKR.toLocaleString()}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={o.status}
                          onChange={(e) => updateOrderStatus(o.id, e.target.value as Order['status'])}
                          className="px-3 py-1.5 rounded-full bg-[#080808] border border-white/15 text-xs font-bold text-[#f0f0f0] outline-none cursor-pointer"
                        >
                          <option value="pending">pending</option>
                          <option value="processing">processing</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB 3: PRODUCTS ================= */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#888888] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products or category..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#111111] border border-white/10 text-xs text-[#f0f0f0] outline-none focus:border-[#39ff14]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {searchedProducts.map((p) => (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08] flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase font-bold text-[#888888]">{p.category}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          p.isSoldOut ? 'bg-red-500/15 text-red-400' : 'bg-[#39ff14]/15 text-[#39ff14]'
                        }`}
                      >
                        {p.isSoldOut ? 'Sold Out' : 'In Stock'}
                      </span>
                    </div>
                    <h3
                      className="mt-2 text-lg font-extrabold text-[#f0f0f0]"
                      style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                    >
                      {p.title}
                    </h3>
                    <div className="mt-2 text-sm font-bold text-[#39ff14]">
                      Rs {p.pricePKR.toLocaleString()} / ${p.priceUSD}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleProductSoldOut(p.id)}
                      className="flex-1 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.1] text-xs font-bold text-[#f0f0f0] transition cursor-pointer"
                    >
                      {p.isSoldOut ? 'Mark In Stock' : 'Mark Sold Out'}
                    </button>
                    <Link
                      href={`/admin/products/edit/${p.id}`}
                      className="px-4 py-2 rounded-full border border-white/15 hover:border-[#39ff14]/50 text-xs font-bold text-[#f0f0f0]"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= TAB 4: FINANCES ================= */}
        {activeTab === 'finances' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08]">
                <div className="text-[11px] uppercase font-bold text-[#888888]">Gross Sales</div>
                <div className="mt-2 text-2xl font-extrabold text-[#f0f0f0]">
                  Rs {stats.revenue.toLocaleString()}
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08]">
                <div className="text-[11px] uppercase font-bold text-[#888888]">Supplier Cost</div>
                <div className="mt-2 text-2xl font-extrabold text-[#f5c518]">
                  Rs {stats.cost.toLocaleString()}
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-[#111111] border border-[#39ff14]/30">
                <div className="text-[11px] uppercase font-bold text-[#39ff14]">Net Profit</div>
                <div className="mt-2 text-2xl font-extrabold text-[#39ff14]">
                  Rs {stats.profit.toLocaleString()} ({stats.margin}%)
                </div>
              </div>
              <div className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08]">
                <div className="text-[11px] uppercase font-bold text-[#888888]">Unpaid Vendors</div>
                <div className="mt-2 text-2xl font-extrabold text-[#22d3ee]">
                  Rs {stats.unpaidVendor.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111111] border border-white/[0.08] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080808] text-[#888888] uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Sale (PKR)</th>
                    <th className="py-3 px-4">Supplier Cost</th>
                    <th className="py-3 px-4">Vendor Name</th>
                    <th className="py-3 px-4">Vendor Paid</th>
                    <th className="py-3 px-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {orders.slice(0, 30).map((o) => {
                    const draft = costDrafts[o.id] || { cost: '', vendor: '', paid: false };
                    return (
                      <tr key={o.id}>
                        <td className="py-3 px-4 font-mono font-bold text-[#39ff14]">
                          {o.id}
                          <div className="text-[10px] text-[#888888] font-sans">{o.customerName}</div>
                        </td>
                        <td className="py-3 px-4 font-bold">Rs {o.totalPKR.toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            value={draft.cost}
                            onChange={(e) =>
                              setCostDrafts((prev) => ({
                                ...prev,
                                [o.id]: { ...draft, cost: e.target.value },
                              }))
                            }
                            className="w-24 px-2.5 py-1.5 rounded-lg bg-[#080808] border border-white/10 text-xs text-[#f0f0f0]"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            value={draft.vendor}
                            onChange={(e) =>
                              setCostDrafts((prev) => ({
                                ...prev,
                                [o.id]: { ...draft, vendor: e.target.value },
                              }))
                            }
                            placeholder="Vendor"
                            className="w-32 px-2.5 py-1.5 rounded-lg bg-[#080808] border border-white/10 text-xs text-[#f0f0f0]"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={draft.paid}
                            onChange={(e) =>
                              setCostDrafts((prev) => ({
                                ...prev,
                                [o.id]: { ...draft, paid: e.target.checked },
                              }))
                            }
                            className="accent-[#39ff14] w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            disabled={savingOrderId === o.id}
                            onClick={() => saveFinanceRow(o.id)}
                            className="px-3 py-1.5 rounded-full bg-[#39ff14] text-black font-bold text-[11px] cursor-pointer disabled:opacity-50"
                          >
                            {savingOrderId === o.id ? 'Saving...' : 'Save'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB 5: ANALYTICS ================= */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-6 rounded-2xl bg-[#111111] border border-[#39ff14]/30">
              <div className="text-xs text-[#888888] uppercase font-bold">Live Visitors Right Now</div>
              <div className="mt-3 text-4xl font-extrabold text-[#39ff14]">
                {analytics?.liveVisitorsCount ?? 0}
              </div>
            </div>
            <div className="p-6 rounded-2xl bg-[#111111] border border-white/[0.08]">
              <div className="text-xs text-[#888888] uppercase font-bold">Today&apos;s Unique Visitors</div>
              <div className="mt-3 text-4xl font-extrabold text-[#f0f0f0]">
                {analytics?.todayVisitors ?? 0}
              </div>
            </div>
            <div className="p-6 rounded-2xl bg-[#111111] border border-white/[0.08]">
              <div className="text-xs text-[#888888] uppercase font-bold">Today&apos;s Pageviews</div>
              <div className="mt-3 text-4xl font-extrabold text-[#22d3ee]">
                {analytics?.todayPageviews ?? 0}
              </div>
            </div>
            <div className="p-6 rounded-2xl bg-[#111111] border border-white/[0.08]">
              <div className="text-xs text-[#888888] uppercase font-bold">Conversion Rate</div>
              <div className="mt-3 text-4xl font-extrabold text-[#f5c518]">
                {analytics?.conversionRate ?? 0}%
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 6: REVIEWS ================= */}
        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="p-5 rounded-2xl bg-[#111111] border border-white/[0.08] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#f0f0f0]">{r.customerName}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[10px] font-bold uppercase text-[#39ff14]">
                      {r.status || 'approved'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#888888] leading-relaxed">{r.comment}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateReviewStatus(r.id, 'approved')}
                    className="px-3 py-1.5 rounded-full bg-[#39ff14]/15 text-[#39ff14] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReview(r.id)}
                    className="px-3 py-1.5 rounded-full bg-red-500/15 text-red-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ================= TAB 7: SETTINGS ================= */}
        {activeTab === 'settings' && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="rounded-2xl bg-[#111111] border border-white/[0.08] p-6 space-y-5 max-w-3xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#888888] mb-1.5">
                  WhatsApp Number
                </label>
                <input
                  type="text"
                  value={settings.whatsappNumber || ''}
                  onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#080808] border border-white/10 text-sm text-[#f0f0f0]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#888888] mb-1.5">
                  EasyPaisa Number
                </label>
                <input
                  type="text"
                  value={settings.paymentAccounts?.easypaisa?.number || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      paymentAccounts: {
                        ...settings.paymentAccounts,
                        easypaisa: { ...settings.paymentAccounts.easypaisa, number: e.target.value },
                      },
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-[#080808] border border-white/10 text-sm text-[#f0f0f0]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#888888] mb-1.5">
                  JazzCash Number
                </label>
                <input
                  type="text"
                  value={settings.paymentAccounts?.jazzcash?.number || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      paymentAccounts: {
                        ...settings.paymentAccounts,
                        jazzcash: { ...settings.paymentAccounts.jazzcash, number: e.target.value },
                      },
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-[#080808] border border-white/10 text-sm text-[#f0f0f0]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-[#888888] mb-1.5">
                  Binance Pay ID
                </label>
                <input
                  type="text"
                  value={settings.paymentAccounts?.binance?.payId || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      paymentAccounts: {
                        ...settings.paymentAccounts,
                        binance: { ...settings.paymentAccounts.binance, payId: e.target.value },
                      },
                    })
                  }
                  className="w-full px-4 py-2.5 rounded-xl bg-[#080808] border border-white/10 text-sm text-[#f0f0f0]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-[#888888] mb-1.5">
                Announcement Banner Text
              </label>
              <input
                type="text"
                value={settings.announcementText || ''}
                onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#080808] border border-white/10 text-sm text-[#f0f0f0]"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 rounded-full bg-[#39ff14] hover:brightness-110 text-black font-extrabold text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingSettings ? 'Saving...' : 'Save Settings'}</span>
              </button>
              {settingsSavedMsg && (
                <span className="text-xs font-bold text-[#39ff14]">{settingsSavedMsg}</span>
              )}
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
