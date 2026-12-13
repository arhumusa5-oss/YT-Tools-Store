'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Product, Order } from '@/lib/types';
import {
  DollarSign,
  ShoppingBag,
  Package,
  Clock,
  ArrowRight,
  TrendingUp,
  PlusCircle,
  Calendar,
  CalendarDays,
  Filter,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Wallet,
  Activity,
} from 'lucide-react';
import { AnimatedNumber } from '@/components/admin/AnimatedNumber';
import { SplineAreaChart, DonutRingChart, ChartPoint } from '@/components/admin/AdminCharts';
import { playAdminSound } from '@/lib/adminSound';

type FilterPeriod = 'lifetime' | 'this_month' | 'last_month' | 'custom_month';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyticsStats, setAnalyticsStats] = useState<{
    liveVisitorsCount: number;
    todayVisitors: number;
    todayPageviews: number;
    todayOrders: number;
    conversionRate: number;
  } | null>(null);

  // Time-period filter state
  const [filterPeriod, setFilterPeriod] = useState<FilterPeriod>('lifetime');
  
  // Default custom year-month string: current month (YYYY-MM)
  const now = new Date();
  const defaultYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [customYearMonth, setCustomYearMonth] = useState<string>(defaultYearMonth);

  const isFirstFilterRef = useRef(true);
  useEffect(() => {
    if (isFirstFilterRef.current) {
      isFirstFilterRef.current = false;
      return;
    }
    playAdminSound('tab');
  }, [filterPeriod, customYearMonth]);

  const lastProductsJsonRef = useRef<string>('');
  const lastOrdersJsonRef = useRef<string>('');
  const lastAnalyticsJsonRef = useRef<string>('');

  const fetchData = async (silent = false) => {
    if (silent && typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }

    try {
      if (!silent) setLoading(true);
      const [prodRes, orderRes, anaRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/orders'),
        fetch('/api/analytics/stats', { headers: { 'Cache-Control': 'no-cache' } }).catch(() => null),
      ]);

      const prodData = await prodRes.json();
      const orderData = await orderRes.json();

      if (prodData.success && Array.isArray(prodData.products)) {
        const prodJson = JSON.stringify(prodData.products);
        if (!silent || prodJson !== lastProductsJsonRef.current) {
          lastProductsJsonRef.current = prodJson;
          setProducts(prodData.products);
        }
      }
      if (orderData.success && Array.isArray(orderData.orders)) {
        const ordJson = JSON.stringify(orderData.orders);
        if (!silent || ordJson !== lastOrdersJsonRef.current) {
          lastOrdersJsonRef.current = ordJson;
          setOrders(orderData.orders);
        }
      }

      if (anaRes && anaRes.ok) {
        const anaData = await anaRes.json();
        if (anaData.success && anaData.stats) {
          const nextStats = {
            liveVisitorsCount: anaData.stats.liveVisitorsCount ?? 0,
            todayVisitors: anaData.stats.today?.visitors ?? 0,
            todayPageviews: anaData.stats.today?.pageviews ?? 0,
            todayOrders: anaData.stats.today?.orders ?? 0,
            conversionRate: anaData.stats.today?.conversionRate ?? 0,
          };
          const anaJson = JSON.stringify(nextStats);
          if (!silent || anaJson !== lastAnalyticsJsonRef.current) {
            lastAnalyticsJsonRef.current = anaJson;
            setAnalyticsStats(nextStats);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Auto-refresh in background every 15 seconds
    const interval = setInterval(() => {
      fetchData(true);
    }, 15000);

    const onFocus = () => fetchData(true);
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Compute list of unique months available from orders + future 12 months + past 24 months
  const availableMonths = useMemo(() => {
    const map = new Map<string, string>();
    const current = new Date();

    // Add future 12 months (e.g. Dec 2026, Jan 2027..), current month, and past 24 months
    for (let i = 12; i >= -24; i--) {
      const d = new Date(current.getFullYear(), current.getMonth() + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
      map.set(key, label);
    }

    // Add any older order dates if they exist
    orders.forEach((o) => {
      if (o.createdAt) {
        const d = new Date(o.createdAt);
        if (!isNaN(d.getTime())) {
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const label = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
          map.set(key, label);
        }
      }
    });

    return Array.from(map.entries())
      .map(([key, label]) => ({ key, label }))
      .sort((a, b) => b.key.localeCompare(a.key));
  }, [orders]);

  // Current Month Labels
  const currentMonthDate = new Date();
  const currentMonthLabel = `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;

  // Last Month Labels
  const lastMonthDate = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1);
  const lastMonthLabel = `${MONTH_NAMES[lastMonthDate.getMonth()]} ${lastMonthDate.getFullYear()}`;

  // Filter orders according to active filter
  const filteredOrders = useMemo(() => {
    if (filterPeriod === 'lifetime') return orders;

    const nowDate = new Date();
    const curYear = nowDate.getFullYear();
    const curMonth = nowDate.getMonth();

    if (filterPeriod === 'this_month') {
      return orders.filter((o) => {
        if (!o.createdAt) return false;
        const d = new Date(o.createdAt);
        return d.getFullYear() === curYear && d.getMonth() === curMonth;
      });
    }

    if (filterPeriod === 'last_month') {
      const lastYear = lastMonthDate.getFullYear();
      const lastMonth = lastMonthDate.getMonth();
      return orders.filter((o) => {
        if (!o.createdAt) return false;
        const d = new Date(o.createdAt);
        return d.getFullYear() === lastYear && d.getMonth() === lastMonth;
      });
    }

    if (filterPeriod === 'custom_month' && customYearMonth) {
      const [yStr, mStr] = customYearMonth.split('-');
      const targetYear = parseInt(yStr, 10);
      const targetMonth = parseInt(mStr, 10) - 1; // 0-indexed
      return orders.filter((o) => {
        if (!o.createdAt) return false;
        const d = new Date(o.createdAt);
        return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
      });
    }

    return orders;
  }, [orders, filterPeriod, customYearMonth, lastMonthDate]);

  // Qualifying orders: non-cancelled orders for calculations
  const qualifyingOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status !== 'cancelled');
  }, [filteredOrders]);

  // Calculated Stats based on Active Filter
  const totalRevenuePKR = useMemo(() => {
    return qualifyingOrders
      .filter((o) => o.status === 'completed' || o.status === 'processing' || o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + (Number(o.totalPKR) || 0), 0);
  }, [qualifyingOrders]);

  const totalCostPKR = useMemo(() => {
    return qualifyingOrders
      .filter((o) => o.status === 'completed' || o.status === 'processing' || o.paymentStatus === 'paid')
      .reduce((sum, o) => {
        const cost = Number(o.costPKR) || 0;
        return sum + Math.max(0, cost);
      }, 0);
  }, [qualifyingOrders]);

  const netProfitPKR = useMemo(() => {
    return totalRevenuePKR - totalCostPKR;
  }, [totalRevenuePKR, totalCostPKR]);

  const profitMarginPercent = useMemo(() => {
    if (totalRevenuePKR <= 0) return 0;
    return Math.round((netProfitPKR / totalRevenuePKR) * 100);
  }, [netProfitPKR, totalRevenuePKR]);

  const vendorStats = useMemo(() => {
    let unpaidTotal = 0;
    let paidTotal = 0;
    let unpaidCount = 0;
    let paidCount = 0;

    qualifyingOrders.forEach((o) => {
      const cost = Math.max(0, Number(o.costPKR) || 0);
      const status = o.vendorPaymentStatus || 'unpaid';
      if (status === 'unpaid') {
        unpaidTotal += cost;
        if (cost > 0 || o.vendorName) unpaidCount++;
      } else {
        paidTotal += cost;
        if (cost > 0 || o.vendorName) paidCount++;
      }
    });

    return { unpaidTotal, paidTotal, unpaidCount, paidCount };
  }, [qualifyingOrders]);

  const pendingOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status === 'pending');
  }, [filteredOrders]);

  const completedOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status === 'completed');
  }, [filteredOrders]);

  const processingOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status === 'processing');
  }, [filteredOrders]);

  const cancelledOrders = useMemo(() => {
    return filteredOrders.filter((o) => o.status === 'cancelled');
  }, [filteredOrders]);

  const revenueChartPoints = useMemo<ChartPoint[]>(() => {
    const byDay = new Map<string, { label: string; subLabel: string; rev: number; profit: number }>();
    const sorted = [...filteredOrders]
      .filter((o) => o.status !== 'cancelled' && o.createdAt)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    sorted.forEach((o) => {
      const d = new Date(o.createdAt);
      if (isNaN(d.getTime())) return;
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const existing = byDay.get(key) || { label, subLabel: key, rev: 0, profit: 0 };
      const cost = o.costPKR || 0;
      existing.rev += o.totalPKR || 0;
      existing.profit += (o.totalPKR || 0) - cost;
      byDay.set(key, existing);
    });

    const arr = Array.from(byDay.values()).slice(-14);
    return arr.map((item) => ({
      label: item.label,
      subLabel: item.subLabel,
      primary: item.rev,
      secondary: Math.max(0, item.profit),
    }));
  }, [filteredOrders]);

  // Catalog Stats (Global)
  const soldOutProducts = products.filter((p) => p.isSoldOut);
  const inStockProducts = products.filter((p) => !p.isSoldOut);

  // Active Filter Description Text
  const activePeriodName = useMemo(() => {
    if (filterPeriod === 'lifetime') return 'All Time (Lifetime)';
    if (filterPeriod === 'this_month') return currentMonthLabel;
    if (filterPeriod === 'last_month') return lastMonthLabel;
    if (filterPeriod === 'custom_month') {
      const found = availableMonths.find((m) => m.key === customYearMonth);
      return found ? found.label : customYearMonth;
    }
    return 'Selected Period';
  }, [filterPeriod, currentMonthLabel, lastMonthLabel, customYearMonth, availableMonths]);

  return (
    <div className="space-y-6">
      {/* Top Welcome & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE600]/10 border border-[#FFE600]/25 text-[#FFE600] text-[10px] font-black uppercase tracking-[0.18em] mb-2.5">
            <Sparkles className="w-3 h-3" />
            <span>Creator Core Control Center</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Store Dashboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400">
            Real-time analytics of sales, profit, live visitors, and catalog stock.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchData()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#161616] hover:bg-[#222222] text-zinc-300 hover:text-white border border-white/[0.08] text-xs font-bold transition cursor-pointer"
            title="Refresh dashboard stats"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#FFE600]' : ''}`} />
            <span>Refresh</span>
          </button>

          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black text-xs font-extrabold shadow-lg shadow-[#FFE600]/20 transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* ================= PERIOD FILTER PILLS & ACTIVE SUMMARY ================= */}
      <div className="p-4 rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterPeriod('lifetime')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              filterPeriod === 'lifetime'
                ? 'bg-[#FFE600] text-black shadow-md shadow-[#FFE600]/20'
                : 'bg-[#181818] hover:bg-[#222222] text-zinc-300 border border-white/[0.08]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Lifetime</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterPeriod('this_month')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              filterPeriod === 'this_month'
                ? 'bg-[#FFE600] text-black shadow-md shadow-[#FFE600]/20'
                : 'bg-[#181818] hover:bg-[#222222] text-zinc-300 border border-white/[0.08]'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>This Month</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterPeriod('last_month')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              filterPeriod === 'last_month'
                ? 'bg-[#FFE600] text-black shadow-md shadow-[#FFE600]/20'
                : 'bg-[#181818] hover:bg-[#222222] text-zinc-300 border border-white/[0.08]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Last Month</span>
          </button>

          <div className="relative">
            <select
              value={filterPeriod === 'custom_month' ? customYearMonth : ''}
              onChange={(e) => {
                if (e.target.value) {
                  setCustomYearMonth(e.target.value);
                  setFilterPeriod('custom_month');
                }
              }}
              className={`px-4 py-2 pr-8 rounded-full text-xs font-bold transition cursor-pointer appearance-none ${
                filterPeriod === 'custom_month'
                  ? 'bg-[#FFE600] text-black border border-[#FFE600] shadow-md shadow-[#FFE600]/20'
                  : 'bg-[#181818] hover:bg-[#222222] text-zinc-300 border border-white/[0.08]'
              }`}
            >
              <option value="" disabled className="bg-[#111111] text-zinc-400">
                Specific Month...
              </option>
              {availableMonths.map((m) => (
                <option key={m.key} value={m.key} className="bg-[#111111] text-white">
                  {m.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-current opacity-70 text-[10px]">
              ▼
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-zinc-400">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.06] text-white font-sans font-semibold">
            <Calendar className="w-3 h-3 text-[#FFE600]" />
            <span>{activePeriodName}</span>
          </span>
          <span>{filteredOrders.length} orders</span>
          <span>&bull;</span>
          <span className="text-[#FFE600] font-bold">Rs {totalRevenuePKR.toLocaleString()}</span>
          <span>&bull;</span>
          <span className="text-zinc-300">Cost Rs {totalCostPKR.toLocaleString()}</span>
        </div>
      </div>

      {/* ================= 4-CARD CREATOR CORE KPI ROW ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Revenue */}
        <div className="p-5 rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-[#FFE600]/30 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Total Revenue</span>
            <div className="p-2 rounded-xl bg-[#FFE600]/10 text-[#FFE600]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#FFE600] tracking-tight">
              <AnimatedNumber value={totalRevenuePKR} prefix="Rs " />
            </div>
            <p className="text-[11px] text-zinc-500 mt-1 truncate">
              {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'} &bull; {activePeriodName}
            </p>
          </div>
        </div>

        {/* 2. Net Profit */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-[#16140A] to-[#111111] border border-[#FFE600]/25 hover:border-[#FFE600]/50 transition shadow-lg shadow-[#FFE600]/5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-[0.14em]">Net Profit</span>
            {totalRevenuePKR > 0 ? (
              <span
                className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                  profitMarginPercent >= 0
                    ? 'bg-[#FFE600]/15 text-[#FFE600]'
                    : 'bg-red-500/20 text-red-300'
                }`}
              >
                <AnimatedNumber value={profitMarginPercent} suffix="% margin" formatLocale={false} />
              </span>
            ) : (
              <div className="p-2 rounded-xl bg-[#FFE600]/10 text-[#FFE600]">
                <Sparkles className="w-4 h-4" />
              </div>
            )}
          </div>
          <div className="mt-3">
            <div className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${netProfitPKR >= 0 ? 'text-[#F5C518]' : 'text-red-400'}`}>
              <AnimatedNumber value={netProfitPKR} prefix="Rs " />
            </div>
            <p className="text-[11px] text-zinc-400 mt-1 truncate">
              After Rs {totalCostPKR.toLocaleString()} supplier cost
            </p>
          </div>
        </div>

        {/* 3. Pending Orders */}
        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-cyan-400/30 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Pending Orders</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-2xl sm:text-3xl font-extrabold text-cyan-400 tracking-tight">
                <AnimatedNumber value={pendingOrders.length} />
              </span>
              {pendingOrders.length > 0 && (
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 font-bold">
                  Action Required
                </span>
              )}
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className="text-zinc-500">Awaiting verification</span>
              <Link href="/admin/orders" className="text-cyan-400 hover:underline font-semibold">
                Review &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* 4. Live Visitors */}
        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-white/20 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Live Visitors</span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Live
            </span>
          </div>
          <div className="mt-3">
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              <AnimatedNumber value={analyticsStats?.liveVisitorsCount ?? 0} />
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px]">
              <span className="text-zinc-500 truncate">
                {analyticsStats?.todayVisitors ?? 0} today &bull; {analyticsStats?.conversionRate ?? 0}% conv
              </span>
              <Link href="/admin/analytics" className="text-[#FFE600] hover:underline font-semibold shrink-0 ml-2">
                Trends &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ================= BENTO CHARTS ROW: REVENUE CURVE + STATUS DONUT ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-extrabold text-white">
                Revenue &amp; Net Profit Curve
              </h3>
              <p className="text-xs text-zinc-400">
                Interactive daily sales vs net profit trend ({activePeriodName})
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-[#FFE600]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFE600]" /> Revenue
              </span>
              <span className="flex items-center gap-1.5 text-cyan-400">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Profit
              </span>
            </div>
          </div>

          <SplineAreaChart
            data={revenueChartPoints}
            primaryLabel="Revenue"
            secondaryLabel="Net Profit"
            primaryPrefix="Rs "
            secondaryPrefix="Rs "
            height={220}
          />
        </div>

        <div className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-display text-lg font-extrabold text-white">Order Breakdown</h3>
            <p className="text-xs text-zinc-400">Live status distribution</p>
          </div>

          <DonutRingChart
            centerValue={filteredOrders.length}
            centerLabel="Orders"
            slices={[
              { label: 'Completed', value: completedOrders.length, color: '#10B981' },
              { label: 'Processing', value: processingOrders.length, color: '#22D3EE' },
              { label: 'Pending', value: pendingOrders.length, color: '#FFE600' },
              { label: 'Cancelled', value: cancelledOrders.length, color: '#EF4444' },
            ]}
          />
        </div>
      </div>

      {/* ================= SECONDARY OPERATIONS STRIP ================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/finances"
          className="p-4 rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-[#FFE600]/30 transition flex items-center justify-between group"
        >
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Vendor Payables</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="font-display text-xl font-extrabold text-white">
                Rs {vendorStats.unpaidTotal.toLocaleString()}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-bold">
                Unpaid
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              Paid: Rs {vendorStats.paidTotal.toLocaleString()}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] text-[#FFE600] group-hover:translate-x-0.5 transition-transform">
            <Wallet className="w-4 h-4" />
          </div>
        </Link>

        <Link
          href="/admin/products"
          className="p-4 rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-[#FFE600]/30 transition flex items-center justify-between group"
        >
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Catalog Stock</span>
            <div className="font-display text-xl font-extrabold text-white mt-1">
              {products.length} Products
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">
              {inStockProducts.length} in stock &bull; {soldOutProducts.length} sold out
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] text-[#FFE600] group-hover:translate-x-0.5 transition-transform">
            <Package className="w-4 h-4" />
          </div>
        </Link>

        <div className="p-4 rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Quick Links</span>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <Link
              href="/admin/orders"
              className="px-3 py-1.5 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-xs font-bold text-white border border-white/[0.08] transition"
            >
              Orders
            </Link>
            <Link
              href="/admin/finances"
              className="px-3 py-1.5 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-xs font-bold text-white border border-white/[0.08] transition"
            >
              Finances
            </Link>
            <Link
              href="/admin/analytics"
              className="px-3 py-1.5 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-xs font-bold text-white border border-white/[0.08] transition"
            >
              Analytics
            </Link>
            <Link
              href="/admin/settings"
              className="px-3 py-1.5 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-xs font-bold text-white border border-white/[0.08] transition"
            >
              Settings
            </Link>
          </div>
        </div>
      </div>

      {/* ================= RECENT CUSTOMER ORDERS TABLE ================= */}
      <div className="rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-extrabold text-white flex items-center gap-2.5">
              <span>Recent Orders</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 text-[11px] font-sans font-bold">
                {activePeriodName}
              </span>
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Showing latest {Math.min(filteredOrders.length, 10)} of {filteredOrders.length} transactions.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {filterPeriod !== 'lifetime' && (
              <button
                type="button"
                onClick={() => setFilterPeriod('lifetime')}
                className="text-xs text-zinc-400 hover:text-white underline cursor-pointer"
              >
                Reset to Lifetime
              </button>
            )}

            <Link
              href="/admin/finances"
              className="px-3.5 py-1.5 rounded-full bg-[#1A1A1A] hover:bg-[#242424] border border-white/[0.08] text-xs font-bold text-zinc-200 flex items-center gap-1 transition"
            >
              <span>Edit Costs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <Link
              href="/admin/orders"
              className="px-3.5 py-1.5 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-xs font-extrabold text-black flex items-center gap-1 transition"
            >
              <span>All Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-zinc-500 text-xs">Loading orders...</div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-14 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#181818] border border-white/[0.08] text-zinc-500 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <p className="text-xs text-zinc-400">
              No orders found for <strong className="text-white">{activePeriodName}</strong>.
            </p>
            <button
              type="button"
              onClick={() => setFilterPeriod('lifetime')}
              className="px-4 py-2 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-white text-xs font-bold border border-white/[0.08] transition cursor-pointer"
            >
              Switch to Lifetime (All Time)
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredOrders.slice(0, 8).map((o) => {
              const d = o.createdAt ? new Date(o.createdAt) : null;
              const formattedDate =
                d && !isNaN(d.getTime())
                  ? d.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })
                  : 'N/A';

              const hasCost = o.costPKR !== undefined && o.costPKR > 0;
              const profit = hasCost ? (o.profitPKR ?? (o.totalPKR - (o.costPKR || 0))) : null;

              return (
                <Link
                  key={o.id}
                  href="/admin/orders"
                  className="p-4 rounded-2xl bg-[#161616] border border-white/[0.06] hover:border-[#FFE600]/35 transition flex flex-col justify-between gap-3 group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-extrabold text-sm text-[#FFE600]">{o.id}</span>
                        <span className="text-[11px] text-zinc-500">{formattedDate}</span>
                      </div>
                      <div className="font-bold text-white text-sm mt-0.5 truncate group-hover:text-[#FFE600] transition">
                        {o.customerName}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {o.items.map((i) => `${i.title} (x${i.quantity})`).join(', ')}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        o.status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : o.status === 'processing'
                          ? 'bg-cyan-500/15 text-cyan-400'
                          : o.status === 'cancelled'
                          ? 'bg-red-500/15 text-red-400'
                          : 'bg-[#FFE600]/15 text-[#FFE600]'
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>

                  <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                    <span className="font-mono text-zinc-400 uppercase text-[11px]">{o.paymentMethod}</span>
                    <div className="flex items-center gap-3">
                      {profit !== null && (
                        <span className={`font-mono font-bold text-[11px] ${profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          +Rs {profit.toLocaleString()} profit
                        </span>
                      )}
                      <span className="font-display font-extrabold text-white text-sm">
                        Rs {o.totalPKR.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
