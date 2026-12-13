'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { Menu, X, Play, Sun, Moon, ShoppingCart, User as UserIcon, LogOut } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';

interface NavbarProps {
  onSearchClick?: () => void;
}

function Navbar({ onSearchClick }: NavbarProps) {
  const { settings, theme, toggleTheme, cartCount, setIsCartOpen, cartNotification } = useCart();
  const { user, openAuthModal, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isCartBumping, setIsCartBumping] = useState(false);
  const [addedPop, setAddedPop] = useState<{ id: string; qty: number } | null>(null);

  useEffect(() => {
    if (!cartNotification) return;
    setIsCartBumping(true);
    setAddedPop({ id: cartNotification.id, qty: cartNotification.quantity || 1 });
    const bumpTimer = setTimeout(() => setIsCartBumping(false), 480);
    const popTimer = setTimeout(() => setAddedPop(null), 850);
    return () => {
      clearTimeout(bumpTimer);
      clearTimeout(popTimer);
    };
  }, [cartNotification]);

  const whatsappHref = `https://wa.me/${(settings?.whatsappNumber || '+92 314 0796993').replace(/[^0-9]/g, '')}?text=Hi%20YT%20Tools%20Store%2C%20I%20want%20to%20order%20digital%20tools.`;

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-[#080808]/85 border-b border-white/[0.08] shadow-[0_4px_24px_rgba(0,0,0,0.6)] transition-colors duration-200">
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 py-3 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left Section: Creator Core Wordmark */}
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <span className="font-display font-extrabold text-lg sm:text-xl tracking-[-0.04em] uppercase">
            <span className="text-[#FFE600]">YT TOOLS</span>{' '}
            <span className="text-[#f0f0f0]">STORE</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-6 xl:gap-8 text-xs font-bold text-[#888888]">
          <Link
            href="/"
            className="relative py-1 hover:text-[#f0f0f0] transition-colors group/nav whitespace-nowrap"
          >
            Home
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFE600] rounded-full transition-all duration-200 group-hover/nav:w-full" />
          </Link>
          <Link
            href="/#products"
            className="relative py-1 hover:text-[#f0f0f0] transition-colors group/nav whitespace-nowrap"
          >
            Tools &amp; Subscriptions
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFE600] rounded-full transition-all duration-200 group-hover/nav:w-full" />
          </Link>
          <Link
            href="/track-order"
            className="relative py-1 hover:text-[#f0f0f0] transition-colors group/nav whitespace-nowrap"
          >
            Track Order
            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFE600] rounded-full transition-all duration-200 group-hover/nav:w-full" />
          </Link>
          {Boolean(settings?.showReviewsSection) && (
            <Link
              href="/#reviews"
              className="relative py-1 hover:text-[#f0f0f0] transition-colors group/nav whitespace-nowrap"
            >
              Reviews
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-[#FFE600] rounded-full transition-all duration-200 group-hover/nav:w-full" />
            </Link>
          )}
        </nav>

        {/* Actions Right */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* WhatsApp Quick Chat */}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#25d366] hover:bg-[#22bf5b] text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all active:scale-95 hover:shadow-lg hover:shadow-emerald-500/30 cursor-pointer whitespace-nowrap"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-white"></span>
            </span>
            <WhatsAppIcon className="w-3.5 h-3.5 fill-current text-white shrink-0" />
            <span>Order on WhatsApp</span>
          </a>

          {/* User Account / Sign In Button */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-1.5 sm:gap-2 py-1.5 px-2 sm:px-3 rounded-full bg-[#111111] hover:bg-[#1a1a1a] border border-white/10 text-xs font-bold text-[#f0f0f0] transition active:scale-95 cursor-pointer shadow-sm"
              >
                <div className="w-6 h-6 rounded-full bg-[#FFE600] text-black flex items-center justify-center text-[10px] font-black uppercase shadow-sm">
                  {user.name.charAt(0)}
                </div>
                <span className="hidden md:inline max-w-[85px] truncate">{user.name.split(' ')[0]}</span>
              </button>

              {/* User Dropdown */}
              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#111111] border border-white/15 shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-2.5 py-2 border-b border-white/10 mb-2">
                    <p className="text-xs font-black text-[#f0f0f0] truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-[#888888] truncate mt-0.5">
                      {user.email}
                    </p>
                    <p className="text-[10px] text-emerald-400 font-bold truncate mt-0.5 font-mono">
                      WhatsApp: {user.whatsappNumber}
                    </p>
                  </div>

                  <div className="py-1 border-b border-white/10 mb-1 space-y-1">
                    <Link
                      href="/cart"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#f0f0f0] hover:bg-white/[0.05] transition text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <ShoppingCart className="w-3.5 h-3.5 text-[#FFE600]" />
                        <span>Shopping Cart</span>
                      </span>
                      {cartCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FFE600] text-black text-[10px] font-black leading-none">
                          {cartCount}
                        </span>
                      )}
                    </Link>
                    <Link
                      href="/track-order"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#f0f0f0] hover:bg-white/[0.05] transition"
                    >
                      Track My Orders
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setUserDropdownOpen(false);
                      signOut();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-red-400 hover:bg-red-950/30 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/signin"
              className="hidden sm:inline-flex items-center gap-1.5 py-2 px-3 sm:px-4 rounded-full bg-[#111111] hover:bg-[#FFE600] text-[#f0f0f0] hover:text-black border border-white/10 hover:border-[#FFE600] text-xs font-bold transition-all active:scale-95 shadow-sm cursor-pointer whitespace-nowrap"
              title="Sign In to Your Account"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </Link>
          )}

          {/* Theme Switcher Pill (Dark Black+Yellow <-> Light White+Ocean Blue) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            title={theme === 'dark' ? 'Switch to Light Theme (White + Blue)' : 'Switch to Dark Theme (Black + Yellow)'}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-full bg-[#111111] hover:bg-[#1a1a1a] text-[#f0f0f0] hover:text-[#FFE600] border border-white/10 hover:border-[#FFE600]/50 transition-all active:scale-95 shadow-sm cursor-pointer shrink-0 text-xs font-bold"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-[#FFE600]" />
                <span className="hidden lg:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#FFE600]" />
                <span className="hidden lg:inline">Dark</span>
              </>
            )}
          </button>

          {/* Cart Icon Button */}
          <Link
            href="/cart"
            className={`relative p-2 sm:p-2.5 rounded-full bg-[#111111] hover:bg-[#1a1a1a] text-[#f0f0f0] hover:text-[#FFE600] border border-white/10 hover:border-[#FFE600]/50 transition-all active:scale-95 shadow-sm cursor-pointer flex items-center justify-center group shrink-0 ${
              isCartBumping ? 'animate-cart-bump border-[#FFE600]/60 ring-2 ring-[#FFE600]/25' : ''
            }`}
            aria-label="Open Shopping Cart"
            title="Shopping Cart"
          >
            {addedPop && (
              <span
                key={addedPop.id}
                className="animate-float-up pointer-events-none absolute -top-2 right-0 px-1.5 py-0.5 rounded-full bg-[#FFE600] text-black text-[10px] font-black shadow-md whitespace-nowrap"
              >
                +{addedPop.qty}
              </span>
            )}
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:scale-110" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] sm:min-w-[20px] h-[18px] sm:h-5 px-1 rounded-full bg-[#FFE600] text-black text-[9px] sm:text-[10px] font-black flex items-center justify-center shadow-md transition-transform">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>

          {/* Header Primary CTA */}
          <Link
            href="/#products"
            className="hidden lg:inline-flex items-center justify-center px-5 py-2 rounded-full bg-[#FFE600] hover:brightness-110 text-black font-display font-extrabold text-xs tracking-wider uppercase shadow-[0_0_24px_-6px_rgba(255,230,0,0.45)] transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer whitespace-nowrap"
          >
            EXPLORE TOOLS
          </Link>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2.5 rounded-xl bg-[#111111] text-[#f0f0f0] border border-white/10 active:scale-95 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#0D0D0D]/95 backdrop-blur-2xl border-b border-white/10 px-4 py-4 space-y-3 shadow-lg">
          <Link
            href="/cart"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full flex items-center justify-between text-sm font-bold text-[#f0f0f0] hover:text-[#FFE600] py-1.5 cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#FFE600]" />
              <span>Shopping Cart</span>
            </div>
            {cartCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#FFE600] text-black text-[10px] font-black">
                {cartCount} {cartCount === 1 ? 'item' : 'items'}
              </span>
            )}
          </Link>

          {/* Mobile User Account Link */}
          {user ? (
            <div className="py-2 px-3 rounded-2xl bg-[#111111] border border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-full bg-[#FFE600] text-black flex items-center justify-center text-xs font-black shrink-0">
                  {user.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-[#f0f0f0] truncate">{user.name}</p>
                  <p className="text-[10px] text-[#888888] truncate">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  signOut();
                }}
                className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/40 text-xs font-bold shrink-0"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/signin"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full flex items-center gap-2 py-2.5 px-3 rounded-xl bg-[#FFE600] text-black text-xs font-extrabold justify-center shadow-sm"
            >
              <UserIcon className="w-4 h-4" />
              <span>Sign In</span>
            </Link>
          )}

          <Link
            href="/#products"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-bold text-[#f0f0f0] hover:text-[#FFE600] py-1.5"
          >
            Tools &amp; Subscriptions
          </Link>

          <Link
            href="/track-order"
            onClick={() => setMobileMenuOpen(false)}
            className="block text-sm font-bold text-[#f0f0f0] hover:text-[#FFE600] py-1.5"
          >
            Track Order
          </Link>

          {Boolean(settings?.showReviewsSection) && (
            <Link
              href="/#reviews"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-[#f0f0f0] hover:text-[#FFE600] py-1.5"
            >
              Customer Reviews
            </Link>
          )}

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full py-2.5 px-3 rounded-full bg-[#25D366] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm"
          >
            <WhatsAppIcon className="w-4 h-4 fill-current text-white" />
            <span>Order on WhatsApp</span>
          </a>
        </div>
      )}
    </header>
  );
}

export default React.memo(Navbar);
