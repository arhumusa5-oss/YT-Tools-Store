'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ShoppingCart,
  Sparkles,
  Check,
  ArrowRight,
  ShieldCheck,
  Zap,
  Star,
  Plus,
  Minus,
  ExternalLink,
  MessageCircle,
  Lock,
  TrendingUp,
  Layers,
  X,
} from 'lucide-react';
import { Product, Review, StoreSettings } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import { MotionReveal } from '@/components/MotionReveal';
import CartDrawer from '@/components/CartDrawer';
import CheckoutModal from '@/components/CheckoutModal';
import OrderSuccessModal from '@/components/OrderSuccessModal';

const PREVIEW_FAQS = [
  {
    q: 'How fast do I get access after paying?',
    a: 'Delivery is instant to 15 minutes during active hours. As soon as you submit your Transaction ID (TID) or receipt, our team verifies it and sends credentials or invite links directly to your WhatsApp.',
  },
  {
    q: 'Are these genuine, full-feature tool subscriptions?',
    a: 'Yes. Every subscription, AI tool, and creator software license in YT Tools Store is 100% genuine with full feature access and zero watermarks.',
  },
  {
    q: 'What happens if a tool stops working during my validity?',
    a: 'Every order includes our 100% replacement warranty for the entire duration of your plan. Message us on WhatsApp with your Order ID and we replace or fix it immediately.',
  },
  {
    q: 'Which payment methods are supported?',
    a: 'We support EasyPaisa, JazzCash, Pakistani Bank Transfer (IBAN/Raast), and Binance / USDT for international creators.',
  },
  {
    q: 'How can I track my order status?',
    a: 'You get an Order ID right after checkout. Use the Track Order page anytime to see real-time verification and activation updates.',
  },
];

export default function CreatorCorePreviewStorePage() {
  const {
    cart,
    addToCart,
    setIsCartOpen,
    currency,
    setCurrency,
    formatPrice,
  } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadStoreData() {
      try {
        const [prodRes, setRes, revRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/settings'),
          fetch('/api/reviews'),
        ]);
        if (!active) return;
        if (prodRes.ok) {
          const prodData = await prodRes.json();
          setProducts(Array.isArray(prodData) ? prodData : prodData.products || []);
        }
        if (setRes.ok) {
          const setData = await setRes.json();
          setSettings(setData);
        }
        if (revRes.ok) {
          const revData = await revRes.json();
          const list = Array.isArray(revData) ? revData : revData.reviews || [];
          setReviews(list.filter((r: Review) => r.status !== 'rejected'));
        }
      } catch (err) {
        console.error('Failed to load preview store data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStoreData();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const cats = new Set<string>(['All']);
    products.forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        (p.shortDescription || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const trendingProducts = useMemo(() => {
    const flagged = products.filter((p) => p.isTrending);
    return (flagged.length > 0 ? flagged : products).slice(0, 3);
  }, [products]);

  const handleQuickAdd = (product: Product) => {
    if (product.isSoldOut) return;
    addToCart(product);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1200);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const whatsappClean = (settings?.whatsappNumber || '923000000000').replace(/[^0-9]/g, '');

  return (
    <div
      className="min-h-screen bg-[#080808] text-[#f0f0f0] selection:bg-[#39ff14] selection:text-black"
      style={{ fontFamily: 'var(--font-inter), Inter, sans-serif' }}
    >
      {/* Subtle Background Grid + Neon Green Radial Glow */}
      <div
        className="fixed inset-0 pointer-events-none z-0 opacity-60"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[900px] h-[520px] pointer-events-none z-0"
        style={{
          background: 'radial-gradient(ellipse at top, rgba(57, 255, 20, 0.11), transparent 70%)',
        }}
      />

      {/* ================= 1. TOP PROMO BANNER (40px) ================= */}
      <div
        className="fixed top-0 left-0 right-0 h-[40px] z-50 flex items-center justify-center px-3 text-black text-xs sm:text-sm font-bold"
        style={{
          background: 'linear-gradient(90deg, #39ff14 0%, #2dd40e 100%)',
          fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif',
        }}
      >
        <div className="flex items-center gap-2.5 truncate">
          <span className="px-2 py-0.5 rounded-full bg-black text-[#39ff14] text-[10px] font-black uppercase tracking-wider shrink-0">
            PREVIEW
          </span>
          <span className="truncate">
            {settings?.announcementText || 'Instant Creator Tools Access • 100% Replacement Warranty • Pay Once'}
          </span>
          <a
            href="#tools-catalog"
            className="underline font-extrabold hover:opacity-80 shrink-0 hidden sm:inline"
          >
            Claim &rarr;
          </a>
        </div>
      </div>

      {/* ================= 2. CREATOR CORE NAVBAR (fixed top-[40px] h-16) ================= */}
      <header className="fixed top-[40px] left-0 right-0 h-16 z-40 bg-[#080808]/80 backdrop-blur-xl border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Two-Tone Logo */}
          <Link href="/preview" className="flex items-center gap-2 shrink-0">
            <span
              className="text-lg sm:text-xl font-extrabold tracking-tight"
              style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
            >
              <span className="text-[#39ff14]">YT TOOLS</span>{' '}
              <span className="text-[#f0f0f0]">STORE</span>
            </span>
          </Link>

          {/* Center Nav Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#f0f0f0]/80"
            style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
          >
            <a href="#tools-catalog" className="hover:text-[#39ff14] transition-colors">
              Tools
            </a>
            <a href="#trending-tools" className="hover:text-[#39ff14] transition-colors">
              Trending
            </a>
            <a href="#creator-results" className="hover:text-[#39ff14] transition-colors">
              Reviews
            </a>
            <a href="#faq" className="hover:text-[#39ff14] transition-colors">
              FAQ
            </a>
            <Link href="/track-order" className="hover:text-[#39ff14] transition-colors">
              Track Order
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            {/* Currency Switch */}
            <button
              type="button"
              onClick={() => setCurrency(currency === 'PKR' ? 'USD' : 'PKR')}
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-bold text-[#f0f0f0] transition cursor-pointer"
            >
              {currency}
            </button>

            {/* Cart Button */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative px-3.5 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-[#39ff14]/50 text-xs font-semibold text-[#f0f0f0] flex items-center gap-1.5 transition cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-[#39ff14]" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#39ff14] text-black text-[10px] font-black">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Admin Panel Pill */}
            <Link
              href="/preview/admin"
              className="px-4 py-1.5 rounded-full border border-white/15 hover:border-[#39ff14]/60 hover:text-[#39ff14] text-sm font-semibold text-[#f0f0f0] transition"
              style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
            >
              Admin Panel
            </Link>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main className="relative z-10 pt-[104px]">
        {/* ================= 3. HERO + INTEGRATED STATS BAR ================= */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-16 text-center">
          <MotionReveal>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-xs font-bold uppercase tracking-wider mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Built for YouTubers &amp; Digital Creators</span>
            </div>

            <h1
              className="text-[2.6rem] sm:text-6xl lg:text-[4.5rem] font-extrabold leading-[1.04] tracking-[-0.035em] text-[#f0f0f0] max-w-4xl mx-auto"
              style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
            >
              Scale your channel with{' '}
              <span className="text-[#39ff14]">pro creator tools.</span>
            </h1>

            <p className="mt-5 text-base md:text-lg text-[#888888] max-w-2xl mx-auto leading-relaxed">
              Every AI voiceover, video editor, SEO suite, and automation license you need — delivered fast to your WhatsApp at creator-friendly PKR &amp; USD rates.
            </p>

            {/* Two 52px Rounded-Full Hero CTAs */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#tools-catalog"
                className="h-[52px] px-8 rounded-full bg-[#39ff14] hover:brightness-110 text-black font-bold text-base flex items-center gap-2 shadow-[0_0_30px_rgba(57,255,20,0.28)] transition"
              >
                <span>Explore Tools</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <Link
                href="/preview/admin"
                className="h-[52px] px-8 rounded-full border border-white/15 hover:bg-white/[0.04] text-[#f0f0f0] font-semibold text-base flex items-center gap-2 transition"
              >
                <Lock className="w-4 h-4 text-[#39ff14]" />
                <span>Open Admin Preview</span>
              </Link>
            </div>
          </MotionReveal>

          {/* Integrated 3-Column Stats Strip */}
          <MotionReveal delayMs={120}>
            <div className="mt-14 max-w-4xl mx-auto rounded-2xl bg-[#111111] border border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
              <div className="p-6">
                <div
                  className="text-3xl font-extrabold text-[#39ff14]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  {loading ? '...' : `${products.length}+`}
                </div>
                <div className="mt-1 text-xs text-[#888888] font-medium">
                  Active Creator Tools
                </div>
              </div>
              <div className="p-6">
                <div
                  className="text-3xl font-extrabold text-[#f0f0f0]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  5–15 Min
                </div>
                <div className="mt-1 text-xs text-[#888888] font-medium">
                  Fast WhatsApp Delivery
                </div>
              </div>
              <div className="p-6">
                <div
                  className="text-3xl font-extrabold text-[#f5c518]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  100%
                </div>
                <div className="mt-1 text-xs text-[#888888] font-medium">
                  Full Replacement Warranty
                </div>
              </div>
            </div>
          </MotionReveal>
        </section>

        {/* ================= 4. TRENDING PICKS (GOLD / FEATURED GLOW) ================= */}
        {trendingProducts.length > 0 && (
          <section id="trending-tools" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
            <MotionReveal>
              <div className="text-center mb-10">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5c518]/10 border border-[#f5c518]/30 text-[#f5c518] text-[11px] font-bold uppercase tracking-widest mb-3">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Most Popular</span>
                </span>
                <h2
                  className="text-3xl md:text-5xl font-extrabold tracking-[-0.03em] text-[#f0f0f0]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  Creators&apos; top <span className="text-[#39ff14]">picks</span>
                </h2>
              </div>
            </MotionReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {trendingProducts.map((product, idx) => {
                const isFeatured = idx === 1;
                return (
                  <MotionReveal key={product.id} delayMs={idx * 80}>
                    <div
                      className={`h-full rounded-3xl bg-[#111111] p-6 flex flex-col justify-between transition-all duration-200 ${
                        isFeatured
                          ? 'border-2 border-[#f5c518]/50 shadow-[0_0_60px_-20px_rgba(245,197,24,0.4)]'
                          : 'border border-white/[0.08] hover:border-[#39ff14]/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              isFeatured
                                ? 'bg-[#f5c518]/15 text-[#f5c518] border border-[#f5c518]/30'
                                : 'bg-[#39ff14]/10 text-[#39ff14] border border-[#39ff14]/25'
                            }`}
                          >
                            {product.category || 'Creator Tool'}
                          </span>
                          {product.isSoldOut && (
                            <span className="px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 text-[10px] font-bold uppercase">
                              Sold Out
                            </span>
                          )}
                        </div>

                        {product.images && product.images[0] && (
                          <div className="w-full h-40 rounded-2xl bg-[#080808] border border-white/[0.06] overflow-hidden mb-4 flex items-center justify-center">
                            <img
                              src={product.images[0]}
                              alt={product.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}

                        <h3
                          className="text-xl font-extrabold text-[#f0f0f0] tracking-[-0.02em]"
                          style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                        >
                          {product.title}
                        </h3>
                        <p className="mt-2 text-xs text-[#888888] line-clamp-2 leading-relaxed">
                          {product.shortDescription}
                        </p>

                        <div className="mt-4 flex items-baseline gap-2">
                          <span
                            className={`text-2xl font-extrabold ${
                              isFeatured ? 'text-[#f5c518]' : 'text-[#39ff14]'
                            }`}
                            style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                          >
                            {formatPrice(product.pricePKR, product.priceUSD)}
                          </span>
                          {product.originalPricePKR && product.originalPricePKR > product.pricePKR && (
                            <span className="text-xs text-[#888888] line-through">
                              {formatPrice(product.originalPricePKR, product.originalPriceUSD || 0)}
                            </span>
                          )}
                        </div>

                        {product.keyFeatures && product.keyFeatures.length > 0 && (
                          <ul className="mt-4 space-y-2">
                            {product.keyFeatures.slice(0, 3).map((feat, i) => (
                              <li key={i} className="flex items-start gap-2 text-xs text-[#f0f0f0]/85">
                                <Check
                                  className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                                    isFeatured ? 'text-[#f5c518]' : 'text-[#39ff14]'
                                  }`}
                                />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="mt-6 space-y-2.5">
                        <button
                          type="button"
                          disabled={product.isSoldOut}
                          onClick={() => handleQuickAdd(product)}
                          className={`w-full py-3 rounded-2xl font-extrabold text-sm transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isFeatured
                              ? 'bg-[#f5c518] hover:brightness-110 text-black shadow-xl'
                              : 'bg-[#39ff14] hover:brightness-110 text-black shadow-xl'
                          }`}
                        >
                          {product.isSoldOut
                            ? 'Sold Out'
                            : addedId === product.id
                            ? 'Added to Cart ✓'
                            : 'Add to Cart'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedProduct(product)}
                          className="w-full py-2.5 rounded-2xl bg-[#39ff14]/10 border border-[#39ff14]/40 hover:bg-[#39ff14] text-[#39ff14] hover:text-black text-xs font-black transition cursor-pointer"
                        >
                          See full tool details &rarr;
                        </button>
                      </div>
                    </div>
                  </MotionReveal>
                );
              })}
            </div>
          </section>
        )}

        {/* ================= 5. FULL REAL STORE CATALOG ================= */}
        <section id="tools-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <MotionReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#39ff14]/10 border border-[#39ff14]/30 text-[#39ff14] text-[11px] font-bold uppercase tracking-widest mb-3">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Full Store Catalog</span>
                </span>
                <h2
                  className="text-3xl md:text-5xl font-extrabold tracking-[-0.03em] text-[#f0f0f0]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  Choose your <span className="text-[#39ff14]">tools</span>
                </h2>
              </div>

              {/* Search Input */}
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#888888] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search CapCut, ElevenLabs, VidIQ..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#111111] border border-white/10 focus:border-[#39ff14]/60 text-sm text-[#f0f0f0] placeholder:text-[#888888] outline-none transition"
                />
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 mb-8">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#39ff14] text-black shadow-[0_0_20px_rgba(57,255,20,0.25)]'
                      : 'bg-[#111111] text-[#f0f0f0]/80 border border-white/10 hover:border-[#39ff14]/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </MotionReveal>

          {loading ? (
            <div className="py-16 text-center text-sm text-[#888888]">Loading real store catalog...</div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center rounded-2xl bg-[#111111] border border-white/[0.08]">
              <p className="text-sm text-[#888888]">No tools matched your search.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="rounded-3xl bg-[#111111] border border-white/[0.08] hover:border-[#39ff14]/45 p-5 flex flex-col justify-between transition-all duration-200"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] text-[#888888] text-[10px] font-bold uppercase tracking-wider">
                        {product.category || 'Tool'}
                      </span>
                      {product.isSoldOut ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 text-[10px] font-bold uppercase">
                          Sold Out
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#39ff14]/10 text-[#39ff14] text-[10px] font-bold uppercase">
                          In Stock
                        </span>
                      )}
                    </div>

                    {product.images && product.images[0] && (
                      <div className="w-full h-36 rounded-2xl bg-[#080808] border border-white/[0.06] overflow-hidden mb-4">
                        <img
                          src={product.images[0]}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <h3
                      className="text-lg font-extrabold text-[#f0f0f0] tracking-[-0.02em]"
                      style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                    >
                      {product.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#888888] line-clamp-2 leading-relaxed">
                      {product.shortDescription}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
                    <div>
                      <div
                        className="text-xl font-extrabold text-[#39ff14]"
                        style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                      >
                        {formatPrice(product.pricePKR, product.priceUSD)}
                      </div>
                      {product.originalPricePKR && product.originalPricePKR > product.pricePKR && (
                        <div className="text-[11px] text-[#888888] line-through">
                          {formatPrice(product.originalPricePKR, product.originalPriceUSD || 0)}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="px-3 py-2 rounded-full border border-white/15 hover:border-[#39ff14]/50 text-xs font-semibold text-[#f0f0f0] transition cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        disabled={product.isSoldOut}
                        onClick={() => handleQuickAdd(product)}
                        className="px-4 py-2 rounded-full bg-[#39ff14] hover:brightness-110 text-black text-xs font-extrabold transition cursor-pointer disabled:opacity-40"
                      >
                        {addedId === product.id ? 'Added ✓' : 'Add'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ================= 6. REAL CUSTOMER REVIEWS ================= */}
        <section id="creator-results" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <MotionReveal>
            <div className="text-center mb-10">
              <h2
                className="text-3xl md:text-5xl font-extrabold tracking-[-0.03em] text-[#f0f0f0]"
                style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
              >
                Results from our <span className="text-[#39ff14]">creators</span>
              </h2>
              <p className="mt-2 text-sm text-[#888888]">
                Verified feedback from real YT Tools Store buyers.
              </p>
            </div>
          </MotionReveal>

          {reviews.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#111111] border border-white/[0.08] text-center text-sm text-[#888888]">
              Customer reviews will appear here once approved in Admin Panel.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {reviews.slice(0, 6).map((rev, idx) => (
                <MotionReveal key={rev.id} delayMs={idx * 60}>
                  <div className="h-full rounded-2xl bg-[#111111] border border-white/[0.08] p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1 text-[#39ff14] mb-3">
                        {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      <p className="text-sm text-[#f0f0f0]/90 leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
                      <span className="font-bold text-[#f0f0f0]">{rev.customerName}</span>
                      <span className="text-[#39ff14] font-semibold truncate max-w-[140px]">
                        {rev.productTitle || 'Verified Buyer'}
                      </span>
                    </div>
                  </div>
                </MotionReveal>
              ))}
            </div>
          )}
        </section>

        {/* ================= 7. FAQ ACCORDION ================= */}
        <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
          <MotionReveal>
            <h2
              className="text-3xl md:text-5xl font-extrabold tracking-[-0.03em] text-center text-[#f0f0f0] mb-8"
              style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
            >
              Questions, <span className="text-[#39ff14]">answered</span>
            </h2>

            <div className="rounded-2xl bg-[#111111] border border-white/[0.08] divide-y divide-white/10">
              {PREVIEW_FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={idx} className="p-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span
                        className="text-sm sm:text-base font-bold text-[#f0f0f0]"
                        style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                      >
                        {item.q}
                      </span>
                      <span className="text-[#39ff14] shrink-0">
                        {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-xs sm:text-sm text-[#888888] leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </MotionReveal>
        </section>

        {/* ================= 8. FOOTER ================= */}
        <footer className="border-t border-white/[0.08] bg-[#080808] mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <div
                className="text-xl font-extrabold"
                style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
              >
                <span className="text-[#39ff14]">YT TOOLS</span>{' '}
                <span className="text-[#f0f0f0]">STORE</span>
              </div>
              <p className="text-xs text-[#888888] max-w-sm leading-relaxed">
                Premium creator tools, AI subscriptions, and YouTube growth software delivered fast with 100% replacement warranty.
              </p>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#888888]">
                Explore
              </h2>
              <ul className="space-y-2 text-sm text-[#f0f0f0]/80">
                <li><a href="#tools-catalog" className="hover:text-[#39ff14]">All Tools</a></li>
                <li><a href="#trending-tools" className="hover:text-[#39ff14]">Trending Picks</a></li>
                <li><Link href="/track-order" className="hover:text-[#39ff14]">Track Order</Link></li>
                <li><Link href="/preview/admin" className="hover:text-[#39ff14]">Admin Preview</Link></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h2 className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#888888]">
                Support
              </h2>
              <ul className="space-y-2 text-sm text-[#f0f0f0]/80">
                <li>
                  <a
                    href={`https://wa.me/${whatsappClean}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#39ff14] inline-flex items-center gap-1.5"
                  >
                    <span>WhatsApp Support</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
                <li><Link href="/" className="hover:text-[#39ff14]">Main Live Store</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/[0.06] py-5 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#888888]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[#39ff14] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> 100% Replacement Warranty
              </span>
              <span>&bull;</span>
              <span>EasyPaisa / JazzCash</span>
              <span>&bull;</span>
              <span>Bank Transfer</span>
              <span>&bull;</span>
              <span>Binance / USDT</span>
            </div>
            <span>YT Tools Store &bull; Creator Core Preview</span>
          </div>
        </footer>
      </main>

      {/* Floating WhatsApp Chat FAB */}
      <a
        href={`https://wa.me/${whatsappClean}`}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-40 px-4 py-3 rounded-full text-black font-extrabold text-xs flex items-center gap-2 shadow-[0_0_30px_rgba(57,255,20,0.35)] hover:scale-105 transition"
        style={{ background: 'linear-gradient(135deg, #39ff14 0%, #2dd40e 100%)' }}
      >
        <MessageCircle className="w-4 h-4 fill-current" />
        <span>WhatsApp Support</span>
      </a>

      {/* Product Details Modal */}
      {selectedProduct && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedProduct(null);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-3xl bg-[#111111] border border-white/10 p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#39ff14]/10 text-[#39ff14] text-[10px] font-bold uppercase">
                  {selectedProduct.category}
                </span>
                <h3
                  className="mt-2 text-2xl font-extrabold text-[#f0f0f0]"
                  style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
                >
                  {selectedProduct.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-[#f0f0f0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-[#888888] leading-relaxed">
              {selectedProduct.fullDescription || selectedProduct.shortDescription}
            </p>

            {selectedProduct.keyFeatures && selectedProduct.keyFeatures.length > 0 && (
              <ul className="space-y-2 pt-2">
                {selectedProduct.keyFeatures.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-[#f0f0f0]">
                    <Check className="w-4 h-4 text-[#39ff14] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-4 border-t border-white/10 flex items-center justify-between">
              <div
                className="text-2xl font-extrabold text-[#39ff14]"
                style={{ fontFamily: 'var(--font-bricolage), "Bricolage Grotesque", sans-serif' }}
              >
                {formatPrice(selectedProduct.pricePKR, selectedProduct.priceUSD)}
              </div>
              <button
                type="button"
                disabled={selectedProduct.isSoldOut}
                onClick={() => {
                  handleQuickAdd(selectedProduct);
                  setSelectedProduct(null);
                  setIsCartOpen(true);
                }}
                className="px-6 py-3 rounded-full bg-[#39ff14] hover:brightness-110 text-black text-sm font-extrabold transition cursor-pointer disabled:opacity-40"
              >
                {selectedProduct.isSoldOut ? 'Sold Out' : 'Add to Cart & Checkout'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real Cart Drawer, Checkout Modal & Order Success Modal */}
      <CartDrawer />
      <CheckoutModal />
      <OrderSuccessModal />
    </div>
  );
}
