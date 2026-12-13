'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import NextLink from 'next/link';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  ShoppingBag,
  Settings,
  LogOut,
  ExternalLink,
  Play,
  Menu,
  X,
  MessageSquareQuote,
  Users,
  Layers,
  Wallet,
  CalendarClock,
  Activity,
  Zap,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  PanelLeftClose,
  PanelLeftOpen,
  StickyNote,
  Sun,
  Moon,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import {
  isAdminSoundEnabled,
  playAdminSound,
  setAdminSoundEnabled,
} from '@/lib/adminSound';
import { ADMIN_CONFIRM_EVENT, AdminConfirmDetail } from '@/lib/adminConfirm';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useCart();
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [adminAlert, setAdminAlert] = useState<{ message: string; isError: boolean } | null>(null);
  const [adminConfirmState, setAdminConfirmState] = useState<AdminConfirmDetail | null>(null);

  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem('yt_admin_sidebar_collapsed') === '1');
    } catch {}
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('yt_admin_sidebar_collapsed', next ? '1' : '0');
      } catch {}
      playAdminSound('click');
      return next;
    });
  };

  useEffect(() => {
    setSoundEnabled(isAdminSoundEnabled());
  }, []);

  // Intercept native window.alert & listen for built-in adminConfirm events
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const originalAlert = window.alert;
    window.alert = (msg?: unknown) => {
      const text = String(msg ?? '');
      const isError = /fail|error|invalid|missing|cannot|unable/i.test(text);
      playAdminSound(isError ? 'delete' : 'success');
      setAdminAlert({ message: text, isError });
    };
    const handleConfirmEvent = (e: Event) => {
      const detail = (e as CustomEvent<AdminConfirmDetail>).detail;
      if (detail) {
        playAdminSound('click');
        setAdminConfirmState(detail);
      }
    };
    window.addEventListener(ADMIN_CONFIRM_EVENT, handleConfirmEvent);
    return () => {
      window.alert = originalAlert;
      window.removeEventListener(ADMIN_CONFIRM_EVENT, handleConfirmEvent);
    };
  }, []);

  useEffect(() => {
    // If on login page, skip check
    if (pathname === '/admin/login') {
      setChecking(false);
      setAuthorized(true);
      return;
    }

    const token = localStorage.getItem('yt_admin_token');
    if (!token) {
      router.push('/admin/login');
    } else {
      setAuthorized(true);
      try {
        document.cookie = `yt_admin_session=${encodeURIComponent(token)}; path=/; max-age=2592000; SameSite=Lax`;
      } catch (e) {}
    }
    setChecking(false);
  }, [pathname, router]);

  // Client-side fetch interceptor: Automatically attach admin token to all admin dashboard API calls
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const originalFetch = window.fetch;
      window.fetch = async function (input, init) {
        const token = localStorage.getItem('yt_admin_token');
        if (token && typeof input === 'string' && input.startsWith('/api/')) {
          init = init || {};
          const headers = new Headers(init.headers || {});
          if (!headers.has('x-admin-token')) {
            headers.set('x-admin-token', token);
          }
          init.headers = headers;
        }
        return originalFetch(input, init);
      };
    }
  }, []);

  const handleLogout = async () => {
    localStorage.removeItem('yt_admin_token');
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    router.push('/admin/login');
  };

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  if (checking || !authorized) {
    return (
      <div className="min-h-screen bg-[#080808] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#FFE600] border-t-transparent animate-spin" />
      </div>
    );
  }

  const navItems = [
    { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Live Traffic & Analytics', href: '/admin/analytics', icon: Activity },
    { label: 'Orders', href: '/admin/orders', icon: ShoppingBag },
    { label: 'Notes', href: '/admin/notes', icon: StickyNote },
    { label: 'Products', href: '/admin/products', icon: Package },
    { label: 'Add Product', href: '/admin/products/new', icon: PlusCircle },
    { label: 'Renewals & Expiry', href: '/admin/renewals', icon: CalendarClock },
    { label: 'Finances & Profit', href: '/admin/finances', icon: Wallet },
    { label: 'Customers', href: '/admin/users', icon: Users },
    { label: 'Reviews', href: '/admin/reviews', icon: MessageSquareQuote },
    { label: 'Store Settings', href: '/admin/settings', icon: Settings },
  ];

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setAdminSoundEnabled(next);
    if (next) playAdminSound('success');
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#f0f0f0] flex relative z-10 overflow-x-hidden">
      {/* Subtle Ambient Yellow Glow */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[900px] h-[360px] pointer-events-none z-0"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(255, 230, 0, 0.08), transparent 70%)',
        }}
      />

      {/* Sidebar for Desktop */}
      <aside
        className={`hidden ${
          sidebarCollapsed ? 'lg:hidden' : 'lg:flex'
        } flex-col w-64 bg-white/[0.025] backdrop-blur-2xl border-r border-white/[0.08] shadow-[inset_-1px_0_0_rgba(255,255,255,0.04)] shrink-0 p-5 justify-between relative z-20 transition-all duration-200`}
      >
        <div className="space-y-6">
          {/* Logo & Collapse Toggle */}
          <div className="flex items-center justify-between gap-2">
            <NextLink
              href="/admin"
              onClick={() => playAdminSound('tab')}
              className="flex items-center gap-2.5 group min-w-0"
            >
              <div className="w-9 h-9 rounded-2xl bg-[#FFE600] flex items-center justify-center shadow-[0_0_24px_-4px_rgba(255,230,0,0.5)] group-hover:scale-105 transition-transform shrink-0">
                <Play className="w-4 h-4 text-black fill-black ml-0.5" />
              </div>
              <div className="min-w-0">
                <span className="font-display font-extrabold text-base tracking-[-0.04em] uppercase block truncate">
                  <span className="text-[#FFE600]">YT</span>{' '}
                  <span className="text-[#f0f0f0]">ADMIN</span>
                </span>
                <span className="block text-[10px] text-[#FFE600] font-bold uppercase tracking-wider">Store Control</span>
              </div>
            </NextLink>

            <button
              type="button"
              onClick={toggleSidebar}
              className="w-8 h-8 rounded-full bg-white/[0.04] hover:bg-[#FFE600] border border-white/[0.08] text-zinc-400 hover:text-black flex items-center justify-center transition cursor-pointer shrink-0"
              title="Close Side Panel"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <NextLink
                  key={item.href}
                  href={item.href}
                  onClick={() => playAdminSound('tab')}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-full text-xs transition-all duration-200 ${
                    isActive
                      ? 'bg-[#FFE600] text-black font-extrabold shadow-[0_0_24px_-6px_rgba(255,230,0,0.6)] scale-[1.01]'
                      : 'text-[#888888] font-semibold hover:text-[#f0f0f0] hover:bg-white/[0.05]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NextLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="space-y-2 pt-6 border-t border-white/[0.08]">
          <NextLink
            href="/"
            target="_blank"
            onClick={() => playAdminSound('click')}
            className="flex items-center justify-between px-4 py-2.5 rounded-full text-xs font-semibold text-[#f0f0f0] bg-[#141414] border border-white/10 hover:border-[#FFE600]/50 transition"
          >
            <span>Live Storefront</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#FFE600]" />
          </NextLink>

          <button
            onClick={() => {
              playAdminSound('delete');
              handleLogout();
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-xs font-bold text-red-400 hover:bg-red-950/25 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Desktop Floating Top Command Strip */}
        <div className="hidden lg:flex items-center justify-between px-8 py-3.5 border-b border-white/[0.06] bg-[#080808]/75 backdrop-blur-xl sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFE600] hover:brightness-110 text-black text-[11px] font-extrabold shadow-[0_0_20px_-6px_rgba(255,230,0,0.6)] transition cursor-pointer"
                title="Open Side Panel"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
                <span>Menu</span>
              </button>
            )}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] text-[11px] font-semibold text-zinc-400">
              <Sparkles className="w-3 h-3 text-[#FFE600]" />
              <span>Control Center</span>
              <span className="text-zinc-600">/</span>
              <span className="text-white font-bold capitalize">
                {pathname === '/admin' ? 'Dashboard' : pathname.replace('/admin/', '').replace(/\//g, ' › ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playAdminSound('click');
                toggleTheme();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border bg-[#111111] border-white/[0.08] hover:border-[#FFE600]/40 text-[#FFE600] text-[11px] font-bold transition cursor-pointer"
              title={theme === 'dark' ? 'Switch to Light Theme (White + Blue)' : 'Switch to Dark Theme (Black + Yellow)'}
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-[11px] font-bold transition cursor-pointer ${
                soundEnabled
                  ? 'bg-[#FFE600]/10 border-[#FFE600]/30 text-[#FFE600]'
                  : 'bg-[#111111] border-white/[0.08] text-zinc-500'
              }`}
              title="Toggle Admin UI Sound FX"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? 'Sound ON' : 'Muted'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Header Bar */}
        <header className="lg:hidden bg-[#0D0D0D]/90 backdrop-blur-xl border-b border-white/[0.08] px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <NextLink href="/admin" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-xl bg-[#FFE600] flex items-center justify-center">
              <Play className="w-3.5 h-3.5 text-black fill-black ml-0.5" />
            </div>
            <span className="font-display font-extrabold text-sm tracking-[-0.04em] uppercase">
              <span className="text-[#FFE600]">YT</span> <span className="text-white">ADMIN</span>
            </span>
          </NextLink>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playAdminSound('click');
                toggleTheme();
              }}
              className="p-1.5 rounded-full bg-[#111111] border border-white/10 text-[#FFE600] cursor-pointer"
              title="Switch Theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="p-1.5 rounded-full bg-[#111111] border border-white/10 text-[#FFE600] cursor-pointer"
              title="Toggle Sound FX"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-500" />}
            </button>
            <NextLink
              href="/"
              target="_blank"
              className="px-3 py-1.5 rounded-full bg-[#111111] border border-white/10 text-[#f0f0f0] text-xs font-bold flex items-center gap-1"
            >
              <span>Store</span>
              <ExternalLink className="w-3 h-3 text-[#FFE600]" />
            </NextLink>
            <button
              onClick={() => {
                playAdminSound('click');
                setMobileSidebarOpen(!mobileSidebarOpen);
              }}
              className="p-1.5 rounded-full bg-[#111111] border border-white/10 text-[#f0f0f0] cursor-pointer"
            >
              {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileSidebarOpen && (
          <div className="lg:hidden bg-[#0D0D0D] border-b border-white/[0.08] p-4 space-y-2 animate-in fade-in duration-200">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <NextLink
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    playAdminSound('tab');
                    setMobileSidebarOpen(false);
                  }}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-full text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#FFE600] text-black'
                      : 'text-[#888888] hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NextLink>
              );
            })}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2 rounded-full text-xs font-bold text-red-400 hover:bg-red-950/20"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Inner Content with Smooth Route Fade-In Animation */}
        <main
          key={pathname}
          className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-w-7xl w-full mx-auto animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          {children}
        </main>
      </div>

      {/* Built-in Creator Core Glass Store Alert Popup */}
      {adminAlert && (
        <div
          onClick={() => setAdminAlert(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0E0E0E]/90 backdrop-blur-2xl border border-white/[0.12] rounded-3xl p-6 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] space-y-5 animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  adminAlert.isError
                    ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                    : 'bg-[#FFE600]/15 text-[#FFE600] border border-[#FFE600]/30'
                }`}
              >
                {adminAlert.isError ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#FFE600]">
                  YT Tools Store
                </span>
                <h3 className="font-display text-lg font-extrabold text-white mt-0.5">
                  {adminAlert.isError ? 'Action Notice' : 'Done Successfully'}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-1.5 leading-relaxed break-words">
                  {adminAlert.message}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                autoFocus
                onClick={() => {
                  playAdminSound('click');
                  setAdminAlert(null);
                }}
                className="px-6 py-2.5 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black text-xs font-extrabold shadow-lg shadow-[#FFE600]/20 transition active:scale-95 cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Built-in Creator Core Glass Store Confirm Popup */}
      {adminConfirmState && (
        <div
          onClick={() => {
            adminConfirmState.resolve(false);
            setAdminConfirmState(null);
          }}
          className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0E0E0E]/92 backdrop-blur-2xl border border-white/[0.12] rounded-3xl p-6 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.08)] space-y-5 animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  adminConfirmState.destructive !== false
                    ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                    : 'bg-[#FFE600]/15 text-[#FFE600] border border-[#FFE600]/30'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>

              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#FFE600]">
                  YT Tools Store
                </span>
                <h3 className="font-display text-lg font-extrabold text-white mt-0.5">
                  {adminConfirmState.title || 'Confirm Action'}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-300 mt-1.5 leading-relaxed break-words">
                  {adminConfirmState.message}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  playAdminSound('click');
                  adminConfirmState.resolve(false);
                  setAdminConfirmState(null);
                }}
                className="px-5 py-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-200 text-xs font-bold transition active:scale-95 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  playAdminSound(adminConfirmState.destructive !== false ? 'delete' : 'success');
                  adminConfirmState.resolve(true);
                  setAdminConfirmState(null);
                }}
                className={`px-6 py-2.5 rounded-full text-xs font-extrabold transition active:scale-95 cursor-pointer ${
                  adminConfirmState.destructive !== false
                    ? 'bg-red-500 hover:bg-red-400 text-white shadow-lg shadow-red-500/25'
                    : 'bg-[#FFE600] hover:bg-[#E0CA00] text-black shadow-lg shadow-[#FFE600]/25'
                }`}
              >
                {adminConfirmState.confirmLabel || (adminConfirmState.destructive !== false ? 'Yes, Delete' : 'Confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
