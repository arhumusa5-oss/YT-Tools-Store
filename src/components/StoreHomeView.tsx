'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import AnnouncementBar from '@/components/AnnouncementBar';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import CategoryFilter from '@/components/CategoryFilter';
import ProductCard from '@/components/ProductCard';
import ProductModal from '@/components/ProductModal';
import TrendingSection from '@/components/TrendingSection';
import ReviewsSection from '@/components/ReviewsSection';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import BackToTopButton from '@/components/BackToTopButton';
import Footer from '@/components/Footer';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { Product } from '@/lib/types';
import { PackageX, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { MotionReveal } from './MotionReveal';

const ITEMS_PER_PAGE = 8;
const CACHE_KEY = 'yt_products_cache_v1';

interface StoreHomeViewProps {
  initialProductParam?: string;
  initialVariantParam?: string;
  initialProducts?: Product[];
}

const toSlug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const stripPrivateFields = (p: Product): Product => {
  const { costPKR: _cost, vendorName: _vendor, ...rest } = p;
  void _cost;
  void _vendor;
  if (rest.variants && Array.isArray(rest.variants)) {
    rest.variants = rest.variants.map(({ costPKR: _vCost, ...vRest }) => {
      void _vCost;
      return vRest;
    });
  }
  return rest;
};

export default function StoreHomeView({
  initialProductParam,
  initialVariantParam,
  initialProducts,
}: StoreHomeViewProps) {
  const hasServerProducts = Boolean(initialProducts && initialProducts.length > 0);
  const [products, setProducts] = useState<Product[]>(initialProducts || []);
  const [loading, setLoading] = useState<boolean>(!hasServerProducts);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const { settings, setActiveProductModal } = useCart();

  const productsSectionRef = useRef<HTMLDivElement>(null);
  const hasOpenedDeepLinkRef = useRef<string | null>(null);

  const fetchProducts = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const res = await fetch('/api/products');
      const data = await res.json();
      if (data.success && Array.isArray(data.products)) {
        const sanitized = (data.products as Product[]).map(stripPrivateFields);
        setProducts(sanitized);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(sanitized));
        } catch {
          // ignore storage quota errors
        }
      }
    } catch {
      // fallback silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Hydrate from session cache immediately if no server products were passed, then silently sync
    if (!hasServerProducts) {
      try {
        const cached = sessionStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as Product[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProducts(parsed);
            setLoading(false);
            fetchProducts(true);
            return;
          }
        }
      } catch {
        // ignore cache parse errors
      }
      fetchProducts(false);
    } else {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(initialProducts));
      } catch {
        // ignore
      }
      fetchProducts(true);
    }
  }, [hasServerProducts, initialProducts, fetchProducts]);

  useEffect(() => {
    return () => {
      setActiveProductModal(null);
    };
  }, [setActiveProductModal]);

  // Deep Linking: Let store website appear first, then pop open the normal ProductModal card cleanly
  useEffect(() => {
    if (loading || products.length === 0 || typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const rawParam = initialProductParam || params.get('product') || params.get('tool');
    const rawVariant =
      initialVariantParam ||
      params.get('variant') ||
      params.get('type') ||
      params.get('plan') ||
      '';
    let queryParam = '';
    if (rawParam) {
      try {
        queryParam = decodeURIComponent(rawParam).trim().toLowerCase();
      } catch {
        queryParam = rawParam.trim().toLowerCase();
      }
    }

    if (!queryParam || hasOpenedDeepLinkRef.current === queryParam) return;

    const matched =
      products.find((p) => {
        const s = (p.slug || '').toLowerCase();
        const id = (p.id || '').toLowerCase();
        const titleSlug = toSlug(p.title || '');
        const rawTitle = (p.title || '').toLowerCase();
        return (
          id === queryParam ||
          (s !== '' && s === queryParam) ||
          (titleSlug !== '' && titleSlug === queryParam) ||
          rawTitle === queryParam
        );
      }) ||
      products.find((p) => {
        const titleSlug = toSlug(p.title || '');
        const rawTitle = (p.title || '').toLowerCase();
        return (
          (rawTitle !== '' && rawTitle.includes(queryParam)) ||
          (titleSlug !== '' && queryParam.includes(titleSlug))
        );
      });

    if (!matched) {
      hasOpenedDeepLinkRef.current = queryParam;
      return;
    }

    const targetCategory =
      (matched.category || '').toLowerCase() === 'services' ? 'Services' : 'Tools';
    setActiveCategory(targetCategory);

    // Navigate pagination to the exact page containing the matched product
    const inCategory = products
      .filter((prod) => {
        const isService = (prod.category || '').toLowerCase() === 'services';
        return targetCategory === 'Services' ? isService : !isService;
      })
      .sort((a, b) =>
        (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' })
      );
    const matchedIndex = inCategory.findIndex((p) => p.id === matched.id);
    if (matchedIndex >= 0) {
      setCurrentPage(Math.floor(matchedIndex / ITEMS_PER_PAGE) + 1);
    }

    let didFire = false;
    const timer = setTimeout(() => {
      didFire = true;
      hasOpenedDeepLinkRef.current = queryParam;
      setActiveProductModal(matched, rawVariant || null);
    }, 200);

    return () => {
      if (!didFire) {
        clearTimeout(timer);
      }
    };
  }, [loading, products, initialProductParam, initialVariantParam, setActiveProductModal]);

  // Smooth scroll to catalog on search submit / Explore CTA
  const handleSearchSubmit = useCallback(() => {
    if (productsSectionRef.current) {
      const yOffset = -85;
      const targetY = Math.max(
        0,
        productsSectionRef.current.getBoundingClientRect().top + window.pageYOffset + yOffset
      );
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  }, []);

  // Zero-delay instant category switch (tap active tab again to return to mixed view)
  const handleCategoryChange = useCallback(
    (cat: string) => {
      if (cat === activeCategory) {
        if (cat !== 'All') {
          setActiveCategory('All');
          setCurrentPage(1);
        }
        return;
      }
      setActiveCategory(cat);
      setCurrentPage(1);
    },
    [activeCategory]
  );

  // Reset to page 1 whenever user searches
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  // Memoized Filter and Sort
  const sortedProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const qWords = q ? q.split(/[\s\-_/]+/) : [];

    const filtered = products.filter((prod) => {
      if (activeCategory !== 'All') {
        const catLower = (prod.category || '').toLowerCase();
        const isService = catLower === 'services';
        const isAppeal = catLower === 'appeals';
        const matchesCategory =
          activeCategory === 'Services'
            ? isService
            : activeCategory === 'Appeals'
            ? isAppeal
            : !isService && !isAppeal;
        if (!matchesCategory) return false;
      }

      if (!q) return true;

      const titleLower = (prod.title || '').toLowerCase();
      if (q.length < 3) {
        return titleLower.startsWith(q) || qWords.some((w) => titleLower.includes(w));
      }
      return (
        titleLower.includes(q) ||
        prod.shortDescription?.toLowerCase().includes(q) ||
        (prod.keyFeatures && prod.keyFeatures.some((f) => f.toLowerCase().includes(q)))
      );
    });

    return filtered.sort((a, b) =>
      (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' })
    );
  }, [products, activeCategory, searchQuery]);

  // Pagination (8 items per page)
  const totalPages = Math.max(1, Math.ceil(sortedProducts.length / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedProducts = useMemo(() => {
    return sortedProducts.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [sortedProducts, startIndex]);

  const handlePageChange = useCallback(
    (newPage: number) => {
      if (newPage < 1 || newPage > totalPages) return;
      setCurrentPage(newPage);
      if (productsSectionRef.current) {
        const yOffset = -85;
        const targetY = Math.max(
          0,
          productsSectionRef.current.getBoundingClientRect().top + window.pageYOffset + yOffset
        );
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    },
    [totalPages]
  );

  const handleSelectSuggestion = useCallback(
    (product: Product) => {
      setSearchQuery(product.title);
      if ((product.category || '').toLowerCase() === 'services') {
        setActiveCategory('Services');
      } else {
        setActiveCategory('Tools');
      }
      setCurrentPage(1);
      setActiveProductModal(product);
    },
    [setActiveProductModal]
  );

  const whatsappInquiryUrl = useMemo(() => {
    return `https://wa.me/${(settings?.whatsappNumber || '+92 314 0796993').replace(
      /[^0-9]/g,
      ''
    )}?text=Assalam%20o%20Alaikum!%20I%20am%20looking%20for%20a%20digital%20tool%20on%20YT%20Tools%20Store.`;
  }, [settings?.whatsappNumber]);

  return (
    <main className="min-h-screen flex flex-col bg-transparent text-[#f0f0f0] transition-colors duration-150 relative z-10">
      {/* Top Bar Announcement */}
      <AnnouncementBar />

      {/* Main Navbar */}
      <Navbar onSearchClick={handleSearchSubmit} />

      {/* Hero Section */}
      <Hero
        products={products}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onSelectProduct={handleSelectSuggestion}
        isSearching={false}
        onExploreClick={handleSearchSubmit}
        onBrowseToolsClick={() => {
          setActiveCategory('Tools');
          setCurrentPage(1);
          handleSearchSubmit();
        }}
        onExploreServicesClick={() => {
          setActiveCategory('Services');
          setCurrentPage(1);
          handleSearchSubmit();
        }}
      />

      {/* Featured Trending Products Section */}
      {!searchQuery && (
        <TrendingSection products={products} />
      )}

      {/* Products Catalog Section */}
      <section ref={productsSectionRef} id="products" className="py-16 sm:py-24 bg-transparent">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header & Categories */}
          <MotionReveal bidirectional>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FFE600] mb-2">
                  DIGITAL CATALOG
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#f0f0f0] tracking-[-0.03em]">
                  {activeCategory === 'Services'
                    ? 'Available Services & '
                    : activeCategory === 'Appeals'
                    ? 'Available Appeals & '
                    : activeCategory === 'Tools'
                    ? 'Available Tools & '
                    : 'All Tools, Services & '}
                  <span className="text-[#FFE600]">
                    {activeCategory === 'Services'
                      ? 'Solutions'
                      : activeCategory === 'Appeals'
                      ? 'Recovery'
                      : activeCategory === 'Tools'
                      ? 'Subscriptions'
                      : 'Appeals'}
                  </span>
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#888888] font-normal max-w-xl">
                  {activeCategory === 'Services'
                    ? 'Explore professional digital services, setups, and accounts.'
                    : activeCategory === 'Appeals'
                    ? 'Monetization appeals, channel recovery, and YouTube policy resolution.'
                    : activeCategory === 'Tools'
                    ? 'Browse our listed tools with warranty and direct activation.'
                    : 'Browse all creator tools, services, and monetization appeals in one place.'}
                </p>
              </div>

              {/* Category Filter Pills (Smooth Sliding Indicator) */}
              <CategoryFilter
                activeCategory={activeCategory}
                setActiveCategory={handleCategoryChange}
              />
            </div>
          </MotionReveal>

          {/* Active Search / Filter Status */}
          {(searchQuery || activeCategory !== 'All') && (
            <div className="mb-8 flex items-center justify-between p-4 rounded-2xl bg-[#111111] border border-white/[0.08] shadow-sm text-xs animate-pop-fade-in">
              <span className="text-[#f0f0f0] font-medium">
                Showing{' '}
                {activeCategory === 'Services' ? (
                  <span className="font-extrabold text-white">&ldquo;Services&rdquo;</span>
                ) : activeCategory === 'Appeals' ? (
                  <span className="font-extrabold text-white">&ldquo;Appeals&rdquo;</span>
                ) : activeCategory === 'Tools' ? (
                  <span className="font-extrabold text-white">&ldquo;Tools&rdquo;</span>
                ) : (
                  <span className="font-extrabold text-white">&ldquo;All Mixed&rdquo;</span>
                )}
                {searchQuery && (
                  <>
                    {' '}matching <span className="font-extrabold text-[#FFE600]">&ldquo;{searchQuery}&rdquo;</span>
                  </>
                )}
                <span className="text-[#888888] ml-2 font-normal">
                  ({sortedProducts.length} items found)
                </span>
              </span>

              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  handleCategoryChange('All');
                }}
                className="text-[#FFE600] hover:underline font-bold text-xs transition cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          )}

          {/* Product Grid */}
          {loading ? (
            /* Sleek Instant Skeleton Shimmer Cards */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {Array.from({ length: ITEMS_PER_PAGE }).map((_, i) => (
                <div
                  key={i}
                  className="flex flex-col rounded-2xl bg-[#111111] border border-white/[0.08] overflow-hidden shadow-lg"
                >
                  <div className="w-full aspect-[16/10] bg-[#1a1a1a] animate-shimmer" />
                  <div className="p-4 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="h-2.5 w-14 rounded bg-[#1e1e1e] animate-shimmer" />
                      <div className="h-2.5 w-12 rounded bg-[#1e1e1e] animate-shimmer" />
                    </div>
                    <div className="h-4 w-3/4 rounded bg-[#1e1e1e] animate-shimmer" />
                    <div className="h-3 w-full rounded bg-[#1a1a1a] animate-shimmer" />
                    <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                      <div className="h-6 w-20 rounded bg-[#1e1e1e] animate-shimmer" />
                      <div className="flex items-center gap-1.5">
                        <div className="h-9 w-9 rounded-xl bg-[#1e1e1e] animate-shimmer" />
                        <div className="h-9 w-20 rounded-xl bg-[#1e1e1e] animate-shimmer" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            /* Clean Empty State */
            <div className="py-20 px-4 text-center rounded-3xl bg-[#111111] border border-white/[0.08] max-w-2xl mx-auto shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-[#1a1a1a] border border-white/10 flex items-center justify-center mx-auto mb-4 text-[#FFE600]">
                <PackageX className="w-8 h-8" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#f0f0f0]">Catalog Is Being Updated</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#888888] max-w-md mx-auto leading-relaxed">
                Products will appear here once listed from the Admin Panel. If you require any tool right now, feel free to contact us directly on WhatsApp.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={whatsappInquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-3 rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-md"
                >
                  <WhatsAppIcon className="w-4 h-4 fill-current text-white" />
                  <span>Inquire on WhatsApp</span>
                </a>
                <button
                  onClick={() => fetchProducts(false)}
                  className="w-full sm:w-auto px-5 py-3 rounded-full bg-[#1a1a1a] hover:bg-[#242424] text-[#f0f0f0] text-xs font-semibold border border-white/10 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh Catalog</span>
                </button>
              </div>
            </div>
          ) : sortedProducts.length === 0 ? (
            /* Empty Filter / Search State */
            <div className="py-16 text-center rounded-3xl bg-[#111111] border border-white/[0.08] shadow-sm">
              <PackageX className="w-12 h-12 text-[#888888] mx-auto mb-3" />
              <h3 className="font-display text-base font-bold text-[#f0f0f0]">
                {activeCategory === 'Services'
                  ? 'No services found'
                  : activeCategory === 'Appeals'
                  ? 'No appeals found'
                  : 'No tools match your search'}
              </h3>
              <p className="mt-1 text-xs text-[#888888] max-w-sm mx-auto">
                Try searching for a different keyword or reset filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  handleCategoryChange('All');
                }}
                className="mt-4 px-5 py-2.5 rounded-full bg-[#FFE600] hover:brightness-110 text-black text-xs font-extrabold transition shadow-md cursor-pointer"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <>
              <div
                key={`${activeCategory}-${currentPage}-${searchQuery ? 's' : 'all'}`}
                className={
                  activeCategory === 'Appeals'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch'
                    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 items-stretch'
                }
              >
                {paginatedProducts.map((prod, idx) => {
                  const isAppealCard = (prod.category || '').toLowerCase().includes('appeal');
                  return (
                    <MotionReveal
                      key={prod.id}
                      delayMs={Math.min(idx, 7) * 40}
                      yOffset={16}
                      bidirectional
                      className={`flex flex-col h-full ${
                        activeCategory !== 'Appeals' && isAppealCard ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <ProductCard product={prod} />
                    </MotionReveal>
                  );
                })}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-white/[0.08]">
                  <div className="text-xs text-[#888888] font-medium">
                    Showing <span className="font-bold text-[#f0f0f0]">{startIndex + 1}</span>–
                    <span className="font-bold text-[#f0f0f0]">
                      {Math.min(startIndex + ITEMS_PER_PAGE, sortedProducts.length)}
                    </span>{' '}
                    of <span className="font-bold text-[#f0f0f0]">{sortedProducts.length}</span> items (A–Z)
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Previous Button */}
                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer bg-[#111111] border-white/10 text-[#f0f0f0] hover:border-[#FFE600]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous</span>
                    </button>

                    {/* Page Numbers */}
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                        const isActive = pageNum === currentPage;
                        return (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => handlePageChange(pageNum)}
                            className={`w-9 h-9 rounded-xl text-xs font-bold transition flex items-center justify-center cursor-pointer ${
                              isActive
                                ? 'bg-[#FFE600] text-black font-black shadow-[0_0_20px_-6px_rgba(255,230,0,0.45)]'
                                : 'bg-[#111111] border border-white/10 text-[#888888] hover:text-white hover:border-[#FFE600]'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>

                    {/* Next Button */}
                    <button
                      type="button"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer bg-[#111111] border-white/10 text-[#f0f0f0] hover:border-[#FFE600]"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Customer Reviews */}
      <ReviewsSection />

      {/* Footer */}
      <Footer />

      {/* Interactive Modals & Floating Helpers */}
      <ProductModal />
      <BackToTopButton />
      <FloatingWhatsApp />
    </main>
  );
}
