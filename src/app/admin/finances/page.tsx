'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Order } from '@/lib/types';
import { AnimatedNumber } from '@/components/admin/AnimatedNumber';
import { SplineAreaChart } from '@/components/admin/AdminCharts';
import { playAdminSound } from '@/lib/adminSound';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  CalendarDays,
  Clock,
  Sparkles,
  Search,
  Check,
  Save,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
  User,
  Phone,
  Package,
  Layers,
  ArrowRight,
  Loader2,
  X,
  LayoutList,
  LayoutGrid,
  FileSpreadsheet,
} from 'lucide-react';

type FilterPeriod = 'lifetime' | 'this_month' | 'last_month' | 'custom_month';
type VendorFilter = 'all' | 'unpaid' | 'paid';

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

export default function AdminFinancesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vendorFilter, setVendorFilter] = useState<VendorFilter>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Time Period State
  const [filterPeriod, setFilterPeriod] = useState<FilterPeriod>('lifetime');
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

  // Local form state map for editable fields per order: [orderId]: { costPKR, vendorName, vendorPaymentStatus, vendorNotes }
  const [editStateMap, setEditStateMap] = useState<
    Record<
      string,
      {
        costPKR: number | string;
        vendorName: string;
        vendorPaymentStatus: 'paid' | 'unpaid';
        vendorNotes: string;
      }
    >
  >({});

  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedSuccessId, setSavedSuccessId] = useState<string | null>(null);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [syncSheetMsg, setSyncSheetMsg] = useState('');

  // Refs to protect unsaved user edits during silent background polling
  const dirtyOrderIdsRef = useRef<Set<string>>(new Set());
  const savingIdRef = useRef<string | null>(null);
  const editStateRef = useRef(editStateMap);
  editStateRef.current = editStateMap;
  const lastOrdersJsonRef = useRef<string>('');
  const mutationVersionRef = useRef<number>(0);

  const fetchOrders = async (silent = false) => {
    if (silent) {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (savingIdRef.current !== null) return;
    }

    const startVersion = mutationVersionRef.current;

    try {
      if (!silent) setLoading(true);
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        // Discard stale background poll if a save happened while it was in flight
        if (silent && mutationVersionRef.current !== startVersion) return;

        const ordersJson = JSON.stringify(data.orders);
        if (silent && ordersJson === lastOrdersJsonRef.current) {
          return;
        }
        lastOrdersJsonRef.current = ordersJson;

        setOrders(data.orders);

        // Merge fresh server data without overwriting rows the user is currently editing
        setEditStateMap((prev) => {
          const next: typeof prev = {};
          data.orders.forEach((o: Order) => {
            if (
              (dirtyOrderIdsRef.current.has(o.id) || savingIdRef.current === o.id) &&
              prev[o.id]
            ) {
              next[o.id] = prev[o.id];
            } else {
              next[o.id] = {
                costPKR: o.costPKR !== undefined ? o.costPKR : '',
                vendorName: o.vendorName || '',
                vendorPaymentStatus: o.vendorPaymentStatus || 'unpaid',
                vendorNotes: o.vendorNotes || '',
              };
            }
          });
          return next;
        });
      }
    } catch (err) {
      console.error('Failed to load orders for finances:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();

    // Auto-refresh in background every 15s
    const interval = setInterval(() => {
      fetchOrders(true);
    }, 15000);

    const onFocus = () => fetchOrders(true);
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Compute available months list (future 12 months + past 24 months + order dates)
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

  const currentMonthDate = new Date();
  const currentMonthLabel = `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;
  const lastMonthDate = new Date(currentMonthDate.getFullYear(), currentMonthDate.getMonth() - 1, 1);
  const lastMonthLabel = `${MONTH_NAMES[lastMonthDate.getMonth()]} ${lastMonthDate.getFullYear()}`;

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

  // Handle local state edit
  const handleFieldChange = (
    orderId: string,
    field: 'costPKR' | 'vendorName' | 'vendorPaymentStatus' | 'vendorNotes',
    val: any
  ) => {
    dirtyOrderIdsRef.current.add(orderId);
    setEditStateMap((prev) => ({
      ...prev,
      [orderId]: {
        ...prev[orderId],
        [field]: val,
      },
    }));
  };

  // Save single order accounting info to database
  const handleSaveOrderFinance = async (order: Order) => {
    const currentForm = editStateMap[order.id];
    if (!currentForm) return;

    const savedSnapshot = { ...currentForm };
    mutationVersionRef.current += 1;
    savingIdRef.current = order.id;
    setSavingId(order.id);
    try {
      const rawCost = currentForm.costPKR === '' ? 0 : Number(currentForm.costPKR);
      const costPKR = isNaN(rawCost) ? 0 : Math.max(0, rawCost);
      const profitPKR = order.totalPKR - costPKR;

      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          costPKR,
          profitPKR,
          vendorName: currentForm.vendorName.trim(),
          vendorPaymentStatus: currentForm.vendorPaymentStatus,
          vendorNotes: currentForm.vendorNotes.trim(),
        }),
      });

      const data = await res.json();
      if (data.success && data.order) {
        mutationVersionRef.current += 1;

        // Clear dirty flag only if the user hasn't typed further edits while saving
        const latestForm = editStateRef.current[order.id];
        const unchangedSinceSave =
          latestForm &&
          latestForm.costPKR === savedSnapshot.costPKR &&
          latestForm.vendorName === savedSnapshot.vendorName &&
          latestForm.vendorPaymentStatus === savedSnapshot.vendorPaymentStatus &&
          latestForm.vendorNotes === savedSnapshot.vendorNotes;

        if (unchangedSinceSave) {
          dirtyOrderIdsRef.current.delete(order.id);
          setEditStateMap((prev) => ({
            ...prev,
            [order.id]: {
              costPKR: data.order.costPKR !== undefined ? data.order.costPKR : '',
              vendorName: data.order.vendorName || '',
              vendorPaymentStatus: data.order.vendorPaymentStatus || 'unpaid',
              vendorNotes: data.order.vendorNotes || '',
            },
          }));
        }

        // Update local order in list
        setOrders((prev) => {
          const next = prev.map((o) => (o.id === order.id ? { ...o, ...data.order } : o));
          lastOrdersJsonRef.current = JSON.stringify(next);
          return next;
        });
        setSavedSuccessId(order.id);
        setTimeout(() => setSavedSuccessId(null), 2500);
      } else {
        alert(data.error || 'Failed to save financial details.');
      }
    } catch {
      alert('Error updating order finances.');
    } finally {
      savingIdRef.current = null;
      setSavingId(null);
    }
  };

  const handleSyncToSheet = async () => {
    setSyncingSheet(true);
    setSyncSheetMsg('');
    try {
      const res = await fetch('/api/admin/sheets-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync_all' }),
      });
      const data = await res.json();
      if (data.success) {
        setSyncSheetMsg(`✓ ${data.syncedCount || orders.length} Synced!`);
        setTimeout(() => setSyncSheetMsg(''), 4000);
      } else {
        alert(data.error || 'Failed to sync to Google Sheet. Please check Settings -> Google Sheets Sync.');
      }
    } catch {
      alert('Error syncing to Google Sheet.');
    } finally {
      setSyncingSheet(false);
    }
  };

  // 1. Period-filtered orders (Calculations depend on this, NOT on vendor sub-tab or table search)
  const periodOrders = useMemo(() => {
    const nowDate = new Date();
    const curYear = nowDate.getFullYear();
    const curMonth = nowDate.getMonth();

    const lastYear = lastMonthDate.getFullYear();
    const lastMonth = lastMonthDate.getMonth();

    let targetCustomYear = 0;
    let targetCustomMonth = 0;
    if (filterPeriod === 'custom_month' && customYearMonth) {
      const [yStr, mStr] = customYearMonth.split('-');
      targetCustomYear = parseInt(yStr, 10);
      targetCustomMonth = parseInt(mStr, 10) - 1;
    }

    return orders.filter((o) => {
      if (filterPeriod === 'lifetime') return true;
      if (!o.createdAt) return false;
      const d = new Date(o.createdAt);
      if (isNaN(d.getTime())) return false;

      if (filterPeriod === 'this_month') {
        return d.getFullYear() === curYear && d.getMonth() === curMonth;
      }
      if (filterPeriod === 'last_month') {
        return d.getFullYear() === lastYear && d.getMonth() === lastMonth;
      }
      if (filterPeriod === 'custom_month') {
        return d.getFullYear() === targetCustomYear && d.getMonth() === targetCustomMonth;
      }
      return true;
    });
  }, [orders, filterPeriod, customYearMonth, lastMonthDate]);

  // Orders that count in Revenue & Costs: valid non-cancelled orders
  const qualifyingOrders = useMemo(() => {
    return periodOrders.filter((o) => o.status !== 'cancelled');
  }, [periodOrders]);

  // Aggregate Metrics for the active period (100% accurate, safe against NaN and string types)
  const totalSalesPKR = useMemo(() => {
    return qualifyingOrders
      .filter((o) => o.status === 'completed' || o.status === 'processing' || o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + (Number(o.totalPKR) || 0), 0);
  }, [qualifyingOrders]);

  const totalCostPKR = useMemo(() => {
    return qualifyingOrders
      .filter((o) => o.status === 'completed' || o.status === 'processing' || o.paymentStatus === 'paid')
      .reduce((sum, o) => {
        const liveCost = editStateMap[o.id]?.costPKR;
        const cost =
          liveCost !== '' && liveCost !== undefined ? Number(liveCost) : (Number(o.costPKR) || 0);
        return sum + (isNaN(cost) ? 0 : Math.max(0, cost));
      }, 0);
  }, [qualifyingOrders, editStateMap]);

  const netProfitPKR = useMemo(() => {
    return totalSalesPKR - totalCostPKR;
  }, [totalSalesPKR, totalCostPKR]);

  const profitMarginPercent = useMemo(() => {
    if (totalSalesPKR <= 0) return 0;
    return Math.round((netProfitPKR / totalSalesPKR) * 100);
  }, [netProfitPKR, totalSalesPKR]);

  // Vendor Payables Calculations (for the active period)
  const vendorPayables = useMemo(() => {
    let unpaidTotal = 0;
    let paidTotal = 0;
    let unpaidCount = 0;
    let paidCount = 0;

    qualifyingOrders.forEach((o) => {
      const liveCost = editStateMap[o.id]?.costPKR;
      const cost =
        liveCost !== '' && liveCost !== undefined ? Number(liveCost) : (Number(o.costPKR) || 0);
      const validCost = isNaN(cost) ? 0 : Math.max(0, cost);

      const liveStatus =
        editStateMap[o.id]?.vendorPaymentStatus || o.vendorPaymentStatus || 'unpaid';
      if (liveStatus === 'unpaid') {
        unpaidTotal += validCost;
        if (validCost > 0 || editStateMap[o.id]?.vendorName || o.vendorName) unpaidCount++;
      } else {
        paidTotal += validCost;
        if (validCost > 0 || editStateMap[o.id]?.vendorName || o.vendorName) paidCount++;
      }
    });

    return { unpaidTotal, paidTotal, unpaidCount, paidCount };
  }, [qualifyingOrders, editStateMap]);

  // 2. Filtered Orders for the Table (supports search across all fields + vendor status filter)
  const filteredOrders = useMemo(() => {
    const s = search.toLowerCase().trim();
    const cleanSearch = s.replace(/^#/, '');

    // If searching, search across all orders; otherwise respect selected period
    const baseList = s ? orders : periodOrders;

    return baseList.filter((o) => {
      // 1. Search Filter (never crashes on undefined/null fields)
      if (s) {
        const idStr = String(o.id || '').toLowerCase();
        const cleanIdStr = idStr.replace(/^#/, '');
        const nameStr = String(o.customerName || '').toLowerCase();
        const phoneStr = String(o.customerWhatsApp || '').toLowerCase();
        const vendorStr = String(editStateMap[o.id]?.vendorName || o.vendorName || '').toLowerCase();
        const tidStr = String(o.transactionId || '').toLowerCase();
        const notesStr = String(o.adminNotes || o.channelOrDeliveryNote || '').toLowerCase();
        const itemsStr = Array.isArray(o.items)
          ? o.items.map((i) => String(i?.title || '')).join(' ').toLowerCase()
          : '';

        const matchSearch =
          idStr.includes(s) ||
          cleanIdStr.includes(cleanSearch) ||
          nameStr.includes(s) ||
          phoneStr.includes(s) ||
          vendorStr.includes(s) ||
          tidStr.includes(s) ||
          notesStr.includes(s) ||
          itemsStr.includes(s);

        if (!matchSearch) return false;
      }

      // 2. Vendor Status Filter (filter by SAVED status so row doesn't vanish before clicking Save)
      const savedVStatus = o.vendorPaymentStatus || 'unpaid';
      if (vendorFilter === 'unpaid' && savedVStatus !== 'unpaid') return false;
      if (vendorFilter === 'paid' && savedVStatus !== 'paid') return false;

      return true;
    });
  }, [orders, periodOrders, search, vendorFilter, editStateMap]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFE600]/10 border border-[#FFE600]/25 text-[#FFE600] text-[10px] font-black uppercase tracking-[0.18em] mb-2.5">
            <Wallet className="w-3 h-3" />
            <span>Financial Accounting</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Finances &amp; Profit
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-400 max-w-2xl">
            Supplier costs, real net profit, and vendor settlements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => fetchOrders()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#161616] hover:bg-[#222222] text-zinc-300 hover:text-white text-xs font-bold border border-white/[0.08] transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#FFE600]' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleSyncToSheet}
            disabled={syncingSheet}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black text-xs font-extrabold shadow-lg shadow-[#FFE600]/20 transition cursor-pointer active:scale-95 disabled:opacity-50"
            title="Sync all orders and profit formulas to Google Sheet"
          >
            <FileSpreadsheet className={`w-3.5 h-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
            <span>{syncingSheet ? 'Syncing...' : syncSheetMsg || 'Sync to Sheet'}</span>
          </button>
        </div>
      </div>

      {/* ================= TIME RANGE FILTER BAR ================= */}
      <div className="p-4 rounded-2xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-white">
          <Calendar className="w-4 h-4 text-[#FFE600]" />
          <span>Period Filter</span>
        </div>

        {/* Time Tabs */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Lifetime */}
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

          {/* This Month */}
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

          {/* Last Month */}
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

          {/* Specific Month Select Dropdown */}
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
                📅 Specific Month...
              </option>
              {availableMonths.map((m) => (
                <option key={m.key} value={m.key} className="bg-[#111111] text-white">
                  {m.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-current opacity-70 text-[10px]">
              ▼
            </div>
          </div>
        </div>
      </div>

      {/* ================= 4 FINANCIAL KPI METRIC CARDS ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales (Revenue) */}
        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] relative overflow-hidden transition hover:border-white/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Total Sales</span>
            <div className="p-2 rounded-full bg-white/[0.06] text-[#FFE600]">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              <AnimatedNumber value={totalSalesPKR} prefix="Rs " />
            </span>
            <p className="text-[11px] text-zinc-500 mt-1 truncate">
              {filterPeriod === 'lifetime'
                ? 'All-time selling volume'
                : `Total sales in ${activePeriodName}`}
            </p>
          </div>
        </div>

        {/* Total Cost of Goods */}
        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] relative overflow-hidden transition hover:border-white/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Product Costs</span>
            <div className="p-2 rounded-full bg-cyan-500/10 text-cyan-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-display text-2xl sm:text-3xl font-extrabold text-cyan-400">
              <AnimatedNumber value={totalCostPKR} prefix="Rs " />
            </span>
            <p className="text-[11px] text-zinc-500 mt-1 truncate">
              {filterPeriod === 'lifetime'
                ? 'All-time supplier purchases'
                : `Total expenses in ${activePeriodName}`}
            </p>
          </div>
        </div>

        {/* Net Profit */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-[#16140A] to-[#111111] border border-[#FFE600]/30 relative overflow-hidden transition hover:border-[#FFE600]/50 shadow-lg shadow-[#FFE600]/5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#FFE600] uppercase tracking-[0.14em]">Net Profit</span>
            <div className="p-2 rounded-full bg-[#FFE600]/15 text-[#FFE600]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className={`font-display text-2xl sm:text-3xl font-extrabold ${netProfitPKR >= 0 ? 'text-[#FFE600]' : 'text-red-400'}`}>
              <AnimatedNumber value={netProfitPKR} prefix="Rs " />
            </span>
            {totalSalesPKR > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFE600]/15 text-[#FFE600] text-[10px] font-black">
                <AnimatedNumber value={profitMarginPercent} suffix="% Margin" formatLocale={false} />
              </span>
            )}
          </div>
          <p className="text-[11px] text-zinc-400 mt-1 truncate">
            (Sales minus supplier costs)
          </p>
        </div>

        {/* Vendor Payables */}
        <div className="p-5 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] relative overflow-hidden transition hover:border-white/20">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-[0.14em]">Vendor Status</span>
            <div className="p-2 rounded-full bg-white/[0.06] text-zinc-300">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-zinc-400">Unpaid to Vendors:</span>
              <span className={`font-mono font-bold text-sm ${vendorPayables.unpaidTotal > 0 ? 'text-red-400' : 'text-zinc-400'}`}>
                Rs {vendorPayables.unpaidTotal.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-500">Paid to Vendors:</span>
              <span className="font-mono text-emerald-400 font-semibold">
                Rs {vendorPayables.paidTotal.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= SALES VS NET PROFIT CURVE GRAPH ================= */}
      {filteredOrders.length > 0 && (
        <div className="p-5 sm:p-6 rounded-3xl bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-extrabold text-white">
                Sales vs Net Profit Trend
              </h3>
              <p className="text-xs text-zinc-400">
                Order-by-order revenue and profit curve ({activePeriodName})
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-[#FFE600]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFE600]" /> Sale Value
              </span>
              <span className="flex items-center gap-1.5 text-cyan-400">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Net Profit
              </span>
            </div>
          </div>
          <SplineAreaChart
            data={[...filteredOrders]
              .filter((o) => o.status !== 'cancelled')
              .slice(0, 20)
              .reverse()
              .map((o) => ({
                label: o.id,
                subLabel: `${o.id} • ${o.customerName}`,
                primary: o.totalPKR || 0,
                secondary: Math.max(0, (o.totalPKR || 0) - (o.costPKR || 0)),
              }))}
            primaryLabel="Sale"
            secondaryLabel="Net Profit"
            primaryPrefix="Rs "
            secondaryPrefix="Rs "
            height={210}
          />
        </div>
      )}

      {/* ================= SEARCH & VENDOR STATUS FILTER ================= */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID (#2506), Customer, Vendor Name, or Tool..."
            className="w-full pl-10 pr-9 py-2.5 bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] focus:border-[#FFE600] rounded-full text-white text-xs placeholder-zinc-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-0.5 rounded cursor-pointer transition"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          <div className="flex gap-1.5 shrink-0">
            {(['all', 'unpaid', 'paid'] as VendorFilter[]).map((vf) => (
              <button
                key={vf}
                onClick={() => setVendorFilter(vf)}
                className={`px-3 py-2 rounded-xl text-xs font-bold capitalize transition cursor-pointer shrink-0 ${
                  vendorFilter === vf
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-[#111111] text-zinc-400 hover:text-white border border-white/[0.08]'
                }`}
              >
                {vf === 'all' ? 'All Orders' : vf === 'unpaid' ? '⚠️ Unpaid to Vendor' : '✓ Paid to Vendor'}
              </button>
            ))}
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 bg-[#0A0A0E] border border-[#22222E] p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#1E1E2A] text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Table View (Sleek SaaS)"
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-[#1E1E2A] text-white shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cards</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Filter Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2 rounded-xl bg-[#080808] border border-white/[0.08] text-xs">
        <span className="text-zinc-400 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>Viewing:</span>
          <strong className="text-white">{search ? `Search results across all records` : activePeriodName}</strong>
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-[11px] text-amber-400 hover:underline ml-1 cursor-pointer flex items-center gap-1"
            >
              (Clear search &quot;{search}&quot;)
            </button>
          ) : filterPeriod !== 'lifetime' && (
            <button
              type="button"
              onClick={() => setFilterPeriod('lifetime')}
              className="text-[11px] text-emerald-400 hover:underline ml-1 cursor-pointer"
            >
              (Reset)
            </button>
          )}
        </span>
        <span className="text-zinc-400 font-mono text-[11px]">
          {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'} &bull; Net Profit: <strong className="text-emerald-400">Rs {netProfitPKR.toLocaleString()}</strong>
        </span>
      </div>

      {/* ================= ORDER ACCOUNTING CARDS / TABLE ================= */}
      {loading ? (
        <div className="py-24 text-center text-xs text-zinc-500">Loading order finances...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-20 text-center bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] rounded-2xl p-6 space-y-3">
          <div className="w-12 h-12 rounded-xl bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto mb-2">
            <Wallet className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white">No orders found for this filter</h3>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            {filterPeriod !== 'lifetime'
              ? `No transactions recorded in ${activePeriodName}.`
              : 'Try adjusting your search query or vendor status filter.'}
          </p>
          {filterPeriod !== 'lifetime' && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setFilterPeriod('lifetime')}
                className="px-4 py-2 rounded-xl bg-[#161616] hover:bg-[#222222] text-white text-xs font-bold border border-white/[0.12] transition cursor-pointer"
              >
                Show All-Time
              </button>
            </div>
          )}
        </div>
      ) : viewMode === 'table' ? (
        /* ================= PREMIUM GLASS ACCOUNTING LEDGER ================= */
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl overflow-hidden shadow-[0_20px_60px_-20px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  <th className="py-3.5 px-5">Order &amp; Date</th>
                  <th className="py-3.5 px-4">Tools</th>
                  <th className="py-3.5 px-4">Sale</th>
                  <th className="py-3.5 px-4">Supplier Cost</th>
                  <th className="py-3.5 px-4">Net Profit</th>
                  <th className="py-3.5 px-4">Vendor</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredOrders.map((order) => {
                  const form = editStateMap[order.id] || {
                    costPKR: '',
                    vendorName: '',
                    vendorPaymentStatus: 'unpaid',
                    vendorNotes: '',
                  };

                  const isSaving = savingId === order.id;
                  const isSaved = savedSuccessId === order.id;

                  const rawCost = form.costPKR === '' ? 0 : Number(form.costPKR);
                  const liveCost = isNaN(rawCost) ? 0 : Math.max(0, rawCost);
                  const liveProfit = order.totalPKR - liveCost;
                  const liveMargin = order.totalPKR > 0 ? Math.round((liveProfit / order.totalPKR) * 100) : 0;

                  const orderDate = order.createdAt ? new Date(order.createdAt) : null;
                  const formattedDate = orderDate && !isNaN(orderDate.getTime())
                    ? orderDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                    : 'Recent';

                  return (
                    <tr key={order.id} className="hover:bg-white/[0.035] transition-colors">
                      {/* Order ID & Customer */}
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-display font-bold text-white text-sm">
                          {order.id}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          {formattedDate} &middot; <span className="text-zinc-200 font-medium">{order.customerName}</span>
                        </div>
                      </td>

                      {/* Tool / Item */}
                      <td className="py-3.5 px-4 max-w-[200px]">
                        <div className="font-medium text-zinc-200 truncate text-xs">
                          {order.items.map((i) => `${i.title} ×${i.quantity}`).join(', ')}
                        </div>
                      </td>

                      {/* Sale Value */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-display font-bold text-white text-sm">
                          Rs {order.totalPKR.toLocaleString()}
                        </span>
                      </td>

                      {/* Supplier Cost Input */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="relative w-28">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-zinc-500 font-bold">
                            Rs
                          </span>
                          <input
                            type="number"
                            min="0"
                            placeholder="0"
                            value={form.costPKR}
                            onChange={(e) => handleFieldChange(order.id, 'costPKR', e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] focus:border-[#FFE600] text-xs font-mono font-bold text-[#FFE600] focus:outline-none"
                          />
                        </div>
                      </td>

                      {/* Net Profit & Margin */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`font-display font-bold text-sm ${liveProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            {liveProfit >= 0 ? `+Rs ${liveProfit.toLocaleString()}` : `-Rs ${Math.abs(liveProfit).toLocaleString()}`}
                          </span>
                          {order.totalPKR > 0 && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${liveProfit >= 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-red-500/15 text-red-300'}`}>
                              {liveMargin}%
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Vendor Name & Status Toggle */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Vendor Name"
                            value={form.vendorName}
                            onChange={(e) => handleFieldChange(order.id, 'vendorName', e.target.value)}
                            className="w-28 px-3 py-1.5 rounded-full bg-[#161616] border border-white/[0.08] focus:border-[#FFE600] text-xs text-white placeholder-zinc-600 focus:outline-none"
                          />
                          <select
                            value={form.vendorPaymentStatus}
                            onChange={(e) =>
                              handleFieldChange(
                                order.id,
                                'vendorPaymentStatus',
                                e.target.value as 'paid' | 'unpaid'
                              )
                            }
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold border focus:outline-none cursor-pointer ${
                              form.vendorPaymentStatus === 'paid'
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                                : 'bg-red-500/15 border-red-500/40 text-red-400'
                            }`}
                          >
                            <option value="unpaid" className="bg-[#111111] text-red-400">Unpaid</option>
                            <option value="paid" className="bg-[#111111] text-emerald-400">Paid</option>
                          </select>
                        </div>
                      </td>

                      {/* Save Action */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSaveOrderFinance(order)}
                          disabled={isSaving}
                          className={`px-4 py-1.5 rounded-full text-xs font-extrabold flex items-center gap-1 ml-auto transition cursor-pointer ${
                            isSaved
                              ? 'bg-emerald-500 text-black'
                              : 'bg-[#FFE600] hover:bg-[#E0CA00] text-black'
                          }`}
                        >
                          {isSaving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isSaved ? (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Saved!</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const form = editStateMap[order.id] || {
              costPKR: '',
              vendorName: '',
              vendorPaymentStatus: 'unpaid',
              vendorNotes: '',
            };

            const isSaving = savingId === order.id;
            const isSaved = savedSuccessId === order.id;

            // Live calculations
            const rawCost = form.costPKR === '' ? 0 : Number(form.costPKR);
            const liveCost = isNaN(rawCost) ? 0 : rawCost;
            const liveProfit = order.totalPKR - liveCost;
            const liveMargin = order.totalPKR > 0 ? Math.round((liveProfit / order.totalPKR) * 100) : 0;

            const orderDate = order.createdAt ? new Date(order.createdAt) : null;
            const formattedDate = orderDate && !isNaN(orderDate.getTime())
              ? orderDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : 'Recent';

            return (
              <div
                key={order.id}
                className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] hover:border-zinc-700 rounded-3xl p-5 sm:p-6 transition space-y-4 shadow-xl"
              >
                {/* Header Row: Order ID, Date, Customer & WhatsApp */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#1E1E26]">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-base font-black text-white">{order.id}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-zinc-300 text-[10px] font-bold">
                      {formattedDate}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        order.status === 'completed'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : order.status === 'processing'
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Customer Info with WhatsApp shortcut */}
                  <div className="flex items-center gap-3 text-xs">
                    <div className="flex items-center gap-1.5 text-zinc-300">
                      <User className="w-3.5 h-3.5 text-zinc-500" />
                      <span className="font-bold text-white">{order.customerName}</span>
                    </div>

                    {order.customerWhatsApp && (
                      <a
                        href={`https://wa.me/${order.customerWhatsApp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-emerald-400 hover:underline"
                        title="Chat with Customer"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{order.customerWhatsApp}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Items & Selling Price */}
                <div className="p-3 rounded-2xl bg-[#14141e] border border-[#222230] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#FFE600] shrink-0" />
                    <span className="font-semibold text-white">
                      {order.items.map((i) => `${i.title} (x${i.quantity})`).join(', ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span className="text-[11px] text-zinc-400 uppercase font-bold">Customer Sale Value:</span>
                    <span className="text-base font-black text-white">
                      Rs {order.totalPKR.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Editable Finance & Vendor Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  {/* 1. Supplier / Product Cost Input */}
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">
                      Purchase Cost (PKR) <span className="text-amber-400">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 font-bold">
                        Rs
                      </span>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={form.costPKR}
                        onChange={(e) => handleFieldChange(order.id, 'costPKR', e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs font-mono font-bold text-amber-400 focus:outline-none focus:border-amber-400 transition"
                      />
                    </div>
                  </div>

                  {/* 2. Auto-Calculated Net Profit */}
                  <div>
                    <span className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">
                      Auto Net Profit
                    </span>
                    <div className="px-3.5 py-2 rounded-xl bg-black border border-white/[0.12] flex items-center justify-between">
                      <span className={`text-xs font-mono font-black ${liveProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {liveProfit >= 0 ? `+Rs ${liveProfit.toLocaleString()}` : `-Rs ${Math.abs(liveProfit).toLocaleString()}`}
                      </span>
                      {order.totalPKR > 0 && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${liveProfit >= 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'}`}>
                          {liveMargin}%
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 3. Vendor Name Input */}
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">
                      Supplier / Vendor Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ali Supplier, Wholesale"
                      value={form.vendorName}
                      onChange={(e) => handleFieldChange(order.id, 'vendorName', e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black border border-white/[0.12] text-xs font-medium text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-500 transition"
                    />
                  </div>

                  {/* 4. Vendor Payment Status & Save Button */}
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1">
                        Vendor Paid?
                      </label>
                      <select
                        value={form.vendorPaymentStatus}
                        onChange={(e) =>
                          handleFieldChange(
                            order.id,
                            'vendorPaymentStatus',
                            e.target.value as 'paid' | 'unpaid'
                          )
                        }
                        className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          form.vendorPaymentStatus === 'paid'
                            ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40'
                            : 'bg-red-950/40 text-red-300 border-red-500/40'
                        }`}
                      >
                        <option value="unpaid" className="bg-[#111111] text-red-400">
                          ⚠️ Unpaid to Vendor
                        </option>
                        <option value="paid" className="bg-[#111111] text-emerald-400">
                          ✓ Paid to Vendor
                        </option>
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveOrderFinance(order)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-md shadow-emerald-500/20"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : isSaved ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Saved!</span>
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
