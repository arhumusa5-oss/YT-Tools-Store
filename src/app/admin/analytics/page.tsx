'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Activity,
  Users,
  Eye,
  ShoppingBag,
  TrendingUp,
  Smartphone,
  Monitor,
  Tablet,
  Globe,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Clock,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Layers,
  Percent,
  CreditCard,
  Package,
  ShoppingCart,
  CheckCircle2,
  Receipt,
  Compass,
} from 'lucide-react';
import { AnalyticsSummary, PeriodStats } from '@/lib/analytics';
import { AnimatedNumber } from '@/components/admin/AnimatedNumber';
import { playAdminSound } from '@/lib/adminSound';
import { SplineAreaChart, DonutRingChart } from '@/components/admin/AdminCharts';

type PeriodKey = 'today' | 'yesterday' | 'last7Days' | 'thisMonth' | 'lifetime';

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>('today');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const lastStatsJsonRef = useRef<string>('');

  const fetchStats = async (isBackground = false) => {
    if (isBackground && typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }

    try {
      if (!isBackground) setLoading(true);

      const res = await fetch('/api/analytics/stats', {
        headers: { 'Cache-Control': 'no-cache' },
      });
      const json = await res.json();
      if (json.success && json.stats) {
        const statsJson = JSON.stringify(json.stats);
        if (!isBackground || statsJson !== lastStatsJsonRef.current) {
          lastStatsJsonRef.current = statsJson;
          setData(json.stats);
          setLastUpdated(new Date());
        }
      }
    } catch (err) {
      console.error('Failed to load analytics:', err);
    } finally {
      if (!isBackground) setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();

    // Auto-refresh every 10 seconds for live visitors
    const interval = setInterval(() => {
      fetchStats(true);
    }, 10000);

    const onFocus = () => fetchStats(true);
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const currentPeriodStats: PeriodStats = useMemo(() => {
    if (!data) {
      return { visitors: 0, pageviews: 0, orders: 0, conversionRate: 0, revenuePKR: 0 };
    }
    return data[selectedPeriod] || data.today;
  }, [data, selectedPeriod]);

  // Visitor change comparison (Today vs Yesterday)
  const visitorDiffPercent = useMemo(() => {
    if (!data || !data.yesterday.visitors) return null;
    const diff = data.today.visitors - data.yesterday.visitors;
    const pct = Math.round((diff / data.yesterday.visitors) * 100);
    return pct;
  }, [data]);

  // Max daily visitors for bar height normalization
  const maxDailyVisitors = useMemo(() => {
    if (!data || !data.dailyTrends.length) return 10;
    return Math.max(...data.dailyTrends.map((d) => d.visitors), 10);
  }, [data]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE600]/10 border border-[#FFE600]/25 text-[#FFE600] text-[10px] font-black uppercase tracking-[0.18em] mb-2.5">
            <Activity className="w-3 h-3" />
            <span>Real-Time Analytics</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Live Analytics
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Live visitors, daily traffic, and conversion tracking (Store Admin excluded).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-zinc-500 font-mono hidden sm:inline">
            Updated {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
          <button
            type="button"
            onClick={() => fetchStats(true)}
            disabled={refreshing}
            className="px-4 py-2.5 rounded-full bg-[#161616] hover:bg-[#222222] border border-white/[0.08] text-xs font-bold text-zinc-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#FFE600]' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* ================= 1. 4-CARD CREATOR CORE LIVE KPI ROW ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#16140A] to-[#111111] border border-[#FFE600]/25">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-300 uppercase tracking-[0.14em]">Live Online</span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Live
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-[#FFE600] tracking-tight">
            <AnimatedNumber value={data?.liveVisitorsCount ?? 0} />
          </div>
          <p className="text-[11px] text-zinc-400 mt-1">Active in last 3 minutes</p>
        </div>

        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Today Visitors</span>
            <Users className="w-4 h-4 text-zinc-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white tracking-tight">
            <AnimatedNumber value={data?.today.visitors ?? 0} />
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Unique human sessions</p>
        </div>

        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Today Views</span>
            <Eye className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-cyan-400 tracking-tight">
            <AnimatedNumber value={data?.today.pageviews ?? 0} />
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Total page hits today</p>
        </div>

        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Today Orders</span>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#FFE600]/15 text-[#FFE600] font-bold">
              <AnimatedNumber value={data?.today.conversionRate ?? 0} suffix="% conv" formatLocale={false} />
            </span>
          </div>
          <div className="mt-3 font-display text-3xl font-extrabold text-white tracking-tight">
            <AnimatedNumber value={data?.today.orders ?? 0} />
          </div>
          <p className="text-[11px] text-zinc-500 mt-1">Orders placed today</p>
        </div>
      </div>

      {/* ================= LIVE ACTIVE CUSTOMER RADAR ================= */}
      {data && data.liveSessions.length > 0 && (
        <div className="rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-bold text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#FFE600]" />
              <span>Live Customer Radar ({data.liveSessions.length} Online)</span>
            </span>
            <span className="text-[11px] text-zinc-500">Real-time activity</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.liveSessions.map((s, idx) => {
              const act = s.currentActivity || 'browsing';
              let Icon = Compass;
              let activityLabel = 'Browsing Catalog';
              let pillClass = 'bg-white/[0.06] text-zinc-300';

              if (act === 'checkout') {
                Icon = CreditCard;
                activityLabel = 'Checkout';
                pillClass = 'bg-[#FFE600]/15 text-[#FFE600]';
              } else if (act === 'product_modal') {
                Icon = Package;
                activityLabel = 'Viewing Product';
                pillClass = 'bg-cyan-500/15 text-cyan-300';
              } else if (act === 'cart_drawer') {
                Icon = ShoppingCart;
                activityLabel = 'In Cart';
                pillClass = 'bg-blue-500/15 text-blue-300';
              } else if (act === 'invoice_pay') {
                Icon = Receipt;
                activityLabel = 'Paying Invoice';
                pillClass = 'bg-amber-500/15 text-amber-300';
              } else if (act === 'order_success') {
                Icon = CheckCircle2;
                activityLabel = 'Order Placed';
                pillClass = 'bg-emerald-500/15 text-emerald-300';
              }

              return (
                <div
                  key={s.sessionId || idx}
                  className="p-3.5 rounded-xl bg-[#161616] border border-white/[0.06] text-xs flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${pillClass}`}>
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{activityLabel}</span>
                    </span>

                    <div className="text-zinc-400 text-[10px] inline-flex items-center gap-1">
                      {s.deviceType === 'mobile' ? (
                        <><Smartphone className="w-3 h-3" /> Mobile</>
                      ) : s.deviceType === 'tablet' ? (
                        <><Tablet className="w-3 h-3" /> Tablet</>
                      ) : (
                        <><Monitor className="w-3 h-3" /> Desktop</>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="font-bold text-white text-xs truncate">
                      {s.activityDetails || (s.lastPath === '/' ? 'Store Catalog' : s.lastPath)}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-1">
                      <span className="font-mono truncate max-w-[140px]">{s.lastPath}</span>
                      <span className="text-emerald-400 font-mono font-bold">
                        {s.secondsAgo < 60 ? `${s.secondsAgo}s ago` : `${Math.floor(s.secondsAgo / 60)}m ago`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 2. PERIOD STATS TABS & CARDS ================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'today', label: 'Today' },
                { key: 'yesterday', label: 'Yesterday' },
                { key: 'last7Days', label: 'Last 7 Days' },
                { key: 'thisMonth', label: 'This Month' },
                { key: 'lifetime', label: 'Lifetime' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  playAdminSound('click');
                  setSelectedPeriod(tab.key);
                }}
                className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  selectedPeriod === tab.key
                    ? 'bg-[#FFE600] text-black shadow-md shadow-[#FFE600]/20'
                    : 'bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] text-zinc-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-zinc-400">
            Showing:{' '}
            <strong className="text-white capitalize">{selectedPeriod.replace(/([A-Z])/g, ' $1')}</strong>
          </span>
        </div>

        {/* 5 Main Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Unique Visitors */}
          <div className="p-4 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-2 hover:border-white/20 transition">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.14em]">Unique Visitors</span>
              <div className="w-7 h-7 rounded-full bg-white/[0.06] text-[#FFE600] flex items-center justify-center">
                <Users className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="font-display text-2xl font-extrabold text-white">
              <AnimatedNumber value={currentPeriodStats.visitors} />
            </div>
            {selectedPeriod === 'today' && visitorDiffPercent !== null && (
              <div className="flex items-center gap-1 text-[11px] font-semibold">
                {visitorDiffPercent >= 0 ? (
                  <>
                    <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">+{visitorDiffPercent}% vs yesterday</span>
                  </>
                ) : (
                  <>
                    <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
                    <span className="text-red-400">{visitorDiffPercent}% vs yesterday</span>
                  </>
                )}
              </div>
            )}
            {selectedPeriod !== 'today' && (
              <p className="text-[10px] text-zinc-500">Distinct visitor devices</p>
            )}
          </div>

          {/* Page Views */}
          <div className="p-4 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-2 hover:border-white/20 transition">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.14em]">Page Views</span>
              <div className="w-7 h-7 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <Eye className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="font-display text-2xl font-extrabold text-white">
              <AnimatedNumber value={currentPeriodStats.pageviews} />
            </div>
            <p className="text-[10px] text-zinc-500">
              Avg {currentPeriodStats.visitors > 0 ? (currentPeriodStats.pageviews / currentPeriodStats.visitors).toFixed(1) : 0} pages / visitor
            </p>
          </div>

          {/* Orders Placed */}
          <div className="p-4 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-2 hover:border-white/20 transition">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.14em]">Orders Placed</span>
              <div className="w-7 h-7 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <ShoppingBag className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="font-display text-2xl font-extrabold text-emerald-400">
              <AnimatedNumber value={currentPeriodStats.orders} />
            </div>
            <p className="text-[10px] text-zinc-500">Confirmed store orders</p>
          </div>

          {/* Conversion Rate */}
          <div className="p-4 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-2 hover:border-[#FFE600]/30 transition">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.14em]">Conversion</span>
              <div className="w-7 h-7 rounded-full bg-[#FFE600]/10 text-[#FFE600] flex items-center justify-center">
                <Percent className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="font-display text-2xl font-extrabold text-[#FFE600]">
              <AnimatedNumber value={currentPeriodStats.conversionRate} suffix="%" formatLocale={false} />
            </div>
            <p className="text-[10px] text-zinc-500">Orders ÷ Unique Visitors</p>
          </div>

          {/* Revenue Generated */}
          <div className="p-4 rounded-3xl bg-gradient-to-br from-[#16140A] to-[#111111] border border-[#FFE600]/25 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-[0.14em]">Period Revenue</span>
              <div className="w-7 h-7 rounded-full bg-[#FFE600]/15 text-[#FFE600] flex items-center justify-center">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-[#FFE600] truncate">
              <AnimatedNumber value={currentPeriodStats.revenuePKR} prefix="Rs " />
            </div>
            <p className="text-[10px] text-zinc-400">Total deal value in period</p>
          </div>
        </div>
      </div>

      {/* ================= 3. 30-DAY DAILY TRAFFIC & ORDER TRENDS VISUALIZER ================= */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#FFE600]" />
              <span>Daily Visitors &amp; Orders (Last 30 Days)</span>
            </h2>
            <p className="text-xs text-zinc-400">
              Hover any day pill to inspect visitors, page views, orders, and conversion.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFE600]" />
              <span className="text-zinc-300 font-semibold">Visitors</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <span className="text-zinc-300 font-semibold">Orders</span>
            </div>
          </div>
        </div>

        {/* Smooth Interactive SVG Area Curve Graph */}
        {data && data.dailyTrends.length > 0 && (
          <div className="pt-2">
            <SplineAreaChart
              data={data.dailyTrends.map((d) => ({
                label: d.displayDate.split(' ')[1] || d.displayDate,
                subLabel: `${d.displayDate} (${d.date}) • ${d.conversionRate}% conv`,
                primary: d.visitors,
                secondary: d.orders,
              }))}
              primaryLabel="Visitors"
              secondaryLabel="Orders"
              height={230}
            />
          </div>
        )}

        {/* Detailed 30-Day Table View */}
        <div className="pt-2">
          <div className="max-h-64 overflow-y-auto custom-scrollbar border border-white/[0.08] rounded-2xl bg-white/[0.02]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-[#111111]/95 backdrop-blur-md border-b border-white/[0.08] text-[10px] uppercase font-bold text-zinc-400 tracking-wider">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Visitors</th>
                  <th className="py-3 px-4">Views</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Conv %</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] font-mono">
                {data &&
                  data.dailyTrends
                    .slice()
                    .reverse()
                    .map((row, idx) => (
                      <tr key={idx} className="hover:bg-white/[0.03] transition">
                        <td className="py-2.5 px-4 font-sans font-bold text-white">
                          {row.displayDate} <span className="text-zinc-500 font-normal">({row.date})</span>
                        </td>
                        <td className="py-2.5 px-4 text-[#FFE600] font-bold">{row.visitors}</td>
                        <td className="py-2.5 px-4 text-zinc-300">{row.pageviews}</td>
                        <td className="py-2.5 px-4 text-cyan-400 font-bold">{row.orders}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              row.conversionRate > 0
                                ? 'bg-[#FFE600]/15 text-[#FFE600]'
                                : 'text-zinc-500'
                            }`}
                          >
                            {row.conversionRate}%
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-display font-bold text-white">
                          Rs {row.revenuePKR.toLocaleString()}
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ================= 4. BREAKDOWN GRID: TOP PAGES (2-COL CARDS) + DEVICES DONUT ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Top Visited Pages & Products (2-Column Bento Cards) */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#FFE600]" />
              <span>Top Visited Pages &amp; Tools</span>
            </h3>
            <span className="text-[10px] text-zinc-400 uppercase font-mono">Last 30 Days</span>
          </div>

          {data && data.topPages.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto custom-scrollbar pr-1">
              {data.topPages.map((page, idx) => {
                const maxViews = data.topPages[0]?.views || 1;
                const percent = Math.round((page.views / maxViews) * 100);
                const friendlyName =
                  page.path === '/'
                    ? 'Storefront Home'
                    : page.path === '/cart'
                    ? 'Shopping Cart'
                    : page.path === '/checkout'
                    ? 'Checkout Page'
                    : page.path === '/track-order'
                    ? 'Track Order'
                    : page.path;

                return (
                  <Link
                    key={idx}
                    href={page.path}
                    target="_blank"
                    className="p-4 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.07] hover:border-[#FFE600]/35 transition flex flex-col justify-between gap-3 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono text-zinc-500 block truncate">
                          #{idx + 1} &middot; {page.path}
                        </span>
                        <div className="font-display font-bold text-sm text-white group-hover:text-[#FFE600] transition truncate mt-0.5">
                          {friendlyName}
                        </div>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-[#FFE600] shrink-0" />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between">
                        <span className="font-display text-xl font-extrabold text-[#FFE600]">
                          <AnimatedNumber value={page.views} />{' '}
                          <span className="text-[11px] font-sans font-semibold text-zinc-400">views</span>
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400">
                          {page.visitors} visitors
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="h-full bg-gradient-to-r from-[#FFE600] to-cyan-400 rounded-full transition-all duration-500"
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-xs text-zinc-500 italic">
              No page visits recorded yet.
            </div>
          )}
        </div>

        {/* Device & Platform Breakdown (Animated Donut Ring Chart) */}
        <div className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-cyan-400" />
              <span>Devices Split</span>
            </h3>
            <span className="text-[10px] text-zinc-400 uppercase font-mono">Last 30 Days</span>
          </div>

          {data && data.deviceBreakdown.length > 0 ? (
            <DonutRingChart
              centerValue={data.deviceBreakdown.reduce((s, d) => s + d.visitors, 0)}
              centerLabel="Visitors"
              slices={data.deviceBreakdown.map((dev) => ({
                label: `${dev.device.charAt(0).toUpperCase() + dev.device.slice(1)} (${dev.percentage}%)`,
                value: dev.visitors,
                color:
                  dev.device === 'mobile'
                    ? '#10B981'
                    : dev.device === 'tablet'
                    ? '#22D3EE'
                    : '#FFE600',
              }))}
            />
          ) : (
            <div className="py-8 text-center text-xs text-zinc-500 italic">
              Awaiting device detection data...
            </div>
          )}
        </div>
      </div>

      {/* ================= 5. RECENT VISITOR STREAM FEED (2-COL LIVE CARDS) ================= */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
          <div>
            <h3 className="font-display text-base font-extrabold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FFE600]" />
              <span>Recent Customer Browsing Feed</span>
            </h3>
            <p className="text-[11px] text-zinc-400">
              Live stream of customer page visits.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[10px] text-zinc-300 font-mono uppercase">
            Latest 20
          </span>
        </div>

        {data && data.recentPageviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-80 overflow-y-auto custom-scrollbar pr-1">
            {data.recentPageviews.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/[0.06] flex items-center justify-between gap-3 text-xs transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-white/[0.05] border border-white/[0.08] flex items-center justify-center shrink-0 text-[#FFE600]">
                    {item.deviceType === 'mobile' ? (
                      <Smartphone className="w-3.5 h-3.5" />
                    ) : (
                      <Monitor className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="font-display font-bold text-white truncate block">{item.path}</span>
                    <span className="text-[10px] text-zinc-400 truncate block">
                      via {item.referrer || 'Direct'}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="px-2 py-0.5 rounded-full bg-[#FFE600]/10 text-[#FFE600] text-[10px] font-mono font-bold inline-block">
                    {item.timeAgo}
                  </span>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">
                    {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-zinc-500 italic">
            No recent page hits recorded yet.
          </div>
        )}
      </div>
    </div>
  );
}
