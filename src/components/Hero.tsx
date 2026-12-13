'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Sparkles,
  ShieldCheck,
  Zap,
  Clock,
  MessageSquare,
  ArrowDown,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { Product } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { MotionReveal } from './MotionReveal';

interface HeroProps {
  products?: Product[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSearchSubmit: () => void;
  onSelectProduct?: (product: Product) => void;
  isSearching: boolean;
  onExploreClick: () => void;
  onBrowseToolsClick?: () => void;
  onExploreServicesClick?: () => void;
}

function Hero({
  products = [],
  searchQuery,
  setSearchQuery,
  onSearchSubmit,
  onSelectProduct,
  isSearching,
  onExploreClick,
  onBrowseToolsClick,
  onExploreServicesClick,
}: HeroProps) {
  const { formatPrice, activeProductModal, orderSuccess } = useCart();
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Global type-anywhere-to-search listener
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // 1. Ignore if any modal is active
      if (activeProductModal || orderSuccess) return;

      // 2. Ignore if already typing in an input, textarea, or contentEditable
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      // 3. Ignore hotkeys & modifiers (Ctrl, Alt, Meta/Cmd)
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      // 4. Quick slash '/' shortcut to focus search
      if (e.key === '/') {
        e.preventDefault();
        searchContainerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        inputRef.current?.focus();
        setShowSuggestions(true);
        return;
      }

      // 5. Printable single-character keystroke (a-z, 0-9, etc.)
      if (e.key.length === 1) {
        // Ignore single space if query is empty to preserve normal spacebar page scrolling
        if (e.key === ' ' && !searchQuery.trim()) return;

        e.preventDefault();

        // Bring search bar into viewport smoothly
        searchContainerRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });

        const nextVal = (searchQuery || '') + e.key;
        setSearchQuery(nextVal);
        setShowSuggestions(true);
        setSelectedIndex(-1);

        // Focus input and move cursor to end
        setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus();
            const len = nextVal.length;
            inputRef.current.setSelectionRange(len, len);
          }
        }, 10);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [activeProductModal, orderSuccess, searchQuery, setSearchQuery]);

  // Filter and prioritize suggestions matching query dynamically (Title-focused)
  const matchingSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || !products || products.length === 0) return [];

    const scored = products
      .map((prod) => {
        const titleLower = prod.title.toLowerCase().trim();
        const words = titleLower.split(/[\s\-_/]+/);
        let score = 0;

        if (titleLower.startsWith(q)) {
          score = 100 - (titleLower.length - q.length);
        } else if (words.some((w) => w.startsWith(q))) {
          score = 80;
        } else if (q.length >= 3 && titleLower.includes(q)) {
          score = 50;
        }

        return { product: prod, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.product);

    return scored.slice(0, 6);
  }, [products, searchQuery]);

  const handleSelectSuggestion = (product: Product) => {
    setShowSuggestions(false);
    inputRef.current?.blur();
    if (onSelectProduct) {
      onSelectProduct(product);
    } else {
      setSearchQuery(product.title);
      onSearchSubmit();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || matchingSuggestions.length === 0) {
      if (e.key === 'Enter') {
        setShowSuggestions(false);
        onSearchSubmit();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < matchingSuggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : matchingSuggestions.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < matchingSuggestions.length) {
        handleSelectSuggestion(matchingSuggestions[selectedIndex]);
      } else {
        setShowSuggestions(false);
        onSearchSubmit();
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // Highlight matching letters in title
  const highlightMatch = (text: string, query: string) => {
    if (!query) return text;
    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return text;
    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);
    return (
      <>
        {before}
        <span className="text-[#FFE600] font-black underline decoration-[#FFE600]/40">
          {match}
        </span>
        {after}
      </>
    );
  };

  return (
    <section className="relative overflow-hidden pt-10 pb-16 md:pt-16 md:pb-24 border-b border-white/[0.08] bg-transparent transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
        {/* Creator Core Pill Badge with Pulsing Dot */}
        <MotionReveal delayMs={30}>
          <div className="mb-6 flex justify-center">
            <span className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.03] border border-white/10 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#f0f0f0]/90">
              <span className="w-2 h-2 rounded-full bg-[#FFE600] animate-pulse" />
              <span>EXCLUSIVE DIGITAL CREATOR TOOLS</span>
            </span>
          </div>
        </MotionReveal>

        {/* Main Headline in Bricolage Grotesque */}
        <MotionReveal delayMs={90}>
          <h1 className="font-display text-[2.5rem] sm:text-6xl lg:text-[4.5rem] font-extrabold tracking-[-0.035em] text-[#f0f0f0] max-w-4xl mx-auto leading-[1.04] px-1">
            Power Up Your Content With{' '}
            <span className="text-[#FFE600]">Premium Digital Tools</span>
          </h1>
        </MotionReveal>

        {/* Subtitle */}
        <MotionReveal delayMs={140}>
          <p className="mt-5 text-base sm:text-lg text-[#888888] max-w-2xl mx-auto leading-relaxed font-normal px-2">
            Get authentic access to video editing software, AI creators, and subscriptions with replacement warranty and instant WhatsApp delivery.
          </p>
        </MotionReveal>

        {/* Dual Pill CTAs matching Preview */}
        <MotionReveal delayMs={190}>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onBrowseToolsClick || onExploreClick}
              className="w-full sm:w-auto h-[3.25rem] px-8 rounded-full bg-[#FFE600] text-black font-display font-bold text-sm sm:text-base hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-[0_0_30px_-6px_rgba(255,230,0,0.45)] cursor-pointer"
            >
              <span>Browse Tools</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExploreServicesClick || onExploreClick}
              className="w-full sm:w-auto h-[3.25rem] px-7 rounded-full border border-white/15 bg-white/[0.02] hover:border-[#FFE600]/50 hover:text-[#FFE600] text-[#f0f0f0] font-display font-bold text-sm sm:text-base transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Explore Services</span>
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </MotionReveal>

        {/* Hero Instant Tool Finder Showcase Card (Preview Layout + Real Autocomplete) */}
        <MotionReveal delayMs={240}>
          <div ref={searchContainerRef} className="mt-12 max-w-5xl mx-auto rounded-2xl bg-[#111111] border border-white/10 p-5 sm:p-8 shadow-2xl shadow-black/60 text-left relative z-30">
            <div
              aria-hidden="true"
              className="absolute -top-24 right-0 w-72 h-72 rounded-full blur-[110px] pointer-events-none overflow-hidden"
              style={{ background: 'radial-gradient(circle, rgba(255,230,0,0.12), transparent 70%)' }}
            />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFE600]/15 text-[#FFE600] text-[10px] font-bold uppercase tracking-[0.16em]">
                  <Zap className="w-3 h-3" /> Instant Tool Finder
                </span>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#f0f0f0] mt-2 tracking-[-0.02em]">
                  Search {products.length > 0 ? `${products.length}+` : ''} creator subscriptions &amp; packs
                </h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setShowSuggestions(false);
                  onSearchSubmit();
                }}
                className="relative w-full md:w-96"
              >
                <div className="relative flex items-center">
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 text-[#FFE600] animate-spin absolute left-4" />
                  ) : (
                    <Search className="w-4 h-4 text-[#888888] absolute left-4 pointer-events-none" />
                  )}
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setShowSuggestions(true);
                      setSelectedIndex(-1);
                    }}
                    onFocus={() => {
                      if (searchQuery.trim().length > 0) {
                        setShowSuggestions(true);
                      }
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Search tools or services..."
                    className="w-full pl-11 pr-20 py-3 rounded-xl bg-[#1A1A1A] border border-white/10 focus:border-[#FFE600] text-sm text-[#f0f0f0] placeholder-[#888888] focus:outline-none transition"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setShowSuggestions(false);
                      }}
                      className="absolute right-3 text-[#888888] hover:text-white text-xs font-bold cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Popular Real Product Chips */}
            {products.length > 0 && (
              <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#888888] mr-1">
                  Popular:
                </span>
                {products.slice(0, 6).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(p)}
                    className="px-3 py-1.5 rounded-full bg-[#1A1A1A] hover:bg-[#FFE600] hover:text-black border border-white/10 text-xs font-semibold text-[#f0f0f0] transition cursor-pointer"
                  >
                    {p.title}
                  </button>
                ))}
              </div>
            )}

            {/* Live Auto-Complete Suggestions Dropdown */}
            {showSuggestions && searchQuery.trim().length > 0 && (
              <div className="mt-3 z-40 bg-[#141414] border border-white/10 rounded-2xl shadow-2xl shadow-black/80 overflow-hidden animate-pop-fade-in text-left">
                {matchingSuggestions.length > 0 ? (
                  <div className="p-2 space-y-1 max-h-[360px] overflow-y-auto">
                    <div className="px-3 py-1.5 text-[11px] font-bold text-[#888888] uppercase tracking-wider flex items-center justify-between border-b border-white/10 pb-2">
                      <span>Products Found ({matchingSuggestions.length})</span>
                      <span className="text-[10px] text-[#666666] font-normal">Use ↑ ↓ & Enter</span>
                    </div>

                    {matchingSuggestions.map((product, idx) => (
                      <div
                        key={product.id}
                        onClick={() => handleSelectSuggestion(product)}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all duration-150 ${
                          selectedIndex === idx
                            ? 'bg-[#FFE600]/15 border border-[#FFE600]/40 text-white'
                            : 'hover:bg-[#1a1a1a] border border-transparent text-[#f0f0f0]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={
                              product.images[0] ||
                              'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80'
                            }
                            alt={product.title}
                            className="w-10 h-10 rounded-xl object-cover border border-white/10 bg-[#1a1a1a] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-display text-xs sm:text-sm font-bold text-white truncate">
                                {highlightMatch(product.title, searchQuery.trim())}
                              </span>
                              <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#1e1e1e] text-[#888888] uppercase tracking-wider shrink-0">
                                {product.category}
                              </span>
                              {product.badge && !product.isSoldOut && (
                                <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-[#FFE600]/15 text-[#FFE600] uppercase tracking-wider shrink-0">
                                  {product.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#888888] truncate max-w-xs sm:max-w-md">
                              {product.shortDescription || product.category}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pl-3">
                          <span className="font-display text-xs sm:text-sm font-black text-[#FFE600] tabular-nums">
                            {formatPrice(product.pricePKR, product.priceUSD)}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#888888]" />
                        </div>
                      </div>
                    ))}

                    <div className="pt-2 mt-1 border-t border-white/10 px-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setShowSuggestions(false);
                          onSearchSubmit();
                        }}
                        className="text-xs font-bold text-[#FFE600] hover:underline flex items-center gap-1.5 py-1.5 transition cursor-pointer"
                      >
                        <span>View all results for &ldquo;{searchQuery}&rdquo;</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                      <span className="text-[10px] text-[#666666]">Esc to close</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-center">
                    <p className="text-xs text-[#888888]">
                      No products matching &ldquo;<span className="text-white font-bold">{searchQuery}</span>&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSuggestions(false);
                        onSearchSubmit();
                      }}
                      className="mt-2 text-xs font-bold text-[#FFE600] hover:underline cursor-pointer"
                    >
                      Search full store anyway
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </MotionReveal>

        {/* 3-Column Divided Metric Bar matching Preview */}
        <MotionReveal delayMs={290}>
          <div className="mt-10 max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10 rounded-2xl border border-white/[0.08] bg-[#111111]/60 py-5 px-4">
            <div className="py-2 sm:py-0">
              <div className="font-display text-2xl sm:text-3xl font-black text-[#FFE600] tabular-nums">
                {products.length > 0 ? `${products.length}+ Tools` : 'Verified Tools'}
              </div>
              <div className="text-xs text-[#888888] mt-1">Authentic creator subscriptions</div>
            </div>
            <div className="py-2 sm:py-0">
              <div className="font-display text-2xl sm:text-3xl font-black text-[#f0f0f0] tabular-nums">
                Fast Delivery
              </div>
              <div className="text-xs text-[#888888] mt-1">WhatsApp &amp; email activation</div>
            </div>
            <div className="py-2 sm:py-0">
              <div className="font-display text-2xl sm:text-3xl font-black text-[#22D3EE] tabular-nums">
                Local Payments
              </div>
              <div className="text-xs text-[#888888] mt-1">EasyPaisa, JazzCash &amp; Direct Support</div>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}

export default React.memo(Hero);
