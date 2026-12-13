'use client';

import React from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { Play, ShieldCheck } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';

function Footer() {
  const { settings } = useCart();
  const whatsapp = settings?.whatsappNumber || '+92 314 0796993';

  return (
    <footer className="relative bg-[#080808] border-t border-white/[0.08] text-[#888888] text-xs transition-colors duration-200 overflow-hidden">
      {/* Top subtle Pure Yellow accent divider */}
      <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#FFE600]/40 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-[1.6fr_1fr_1fr_1fr] gap-8 lg:gap-12">
          {/* Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#FFE600] flex items-center justify-center shadow-[0_0_20px_-4px_rgba(255,230,0,0.4)]">
                <Play className="w-4 h-4 text-black fill-black ml-0.5" />
              </div>
              <span className="font-display font-extrabold text-lg tracking-[-0.04em] uppercase">
                <span className="text-[#FFE600]">YT TOOLS</span>{' '}
                <span className="text-[#f0f0f0]">STORE</span>
              </span>
            </div>
            <p className="text-[#888888] text-xs leading-relaxed font-normal max-w-sm">
              {settings?.tagline ||
                'Empowering digital creators, YouTubers, and agencies with verified subscriptions, editing packs, and SEO software at affordable prices.'}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="px-3 py-1 rounded-full bg-[#111111] border border-white/10 text-[11px] text-[#FFE600] font-bold flex items-center gap-1.5 shadow-sm">
                <ShieldCheck className="w-3.5 h-3.5" /> 100% Genuine &amp; Verified
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold text-[#888888] uppercase tracking-[0.16em]">Quick Links</h4>
            <ul className="space-y-2.5 font-semibold text-[#f0f0f0]/80">
              <li>
                <Link href="/#products" className="hover:text-[#FFE600] transition">
                  Browse All Products
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-[#FFE600] transition">
                  Track Order Status
                </Link>
              </li>
              <li>
                <a
                  href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}?text=Assalam%20o%20Alaikum!%20I%20want%20to%20inquire%20about%20tools.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FFE600] transition"
                >
                  Contact Support
                </a>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold text-[#888888] uppercase tracking-[0.16em]">Categories</h4>
            <ul className="space-y-2.5 font-semibold text-[#f0f0f0]/80">
              <li>
                <Link href="/#products" className="hover:text-[#FFE600] transition">
                  Tools &amp; Subscriptions
                </Link>
              </li>
              <li>
                <Link href="/#products" className="hover:text-[#FFE600] transition">
                  Services &amp; Solutions
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold text-[#888888] uppercase tracking-[0.16em]">Support &amp; Contact</h4>
            <div className="space-y-2.5">
              <a
                href={`https://wa.me/${whatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[#f0f0f0] hover:text-[#FFE600] font-bold transition"
              >
                <WhatsAppIcon className="w-4 h-4 fill-emerald-400" />
                <span>{whatsapp}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 pb-8 sm:pb-0 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#888888]">
          <p>&copy; {new Date().getFullYear()} YT Tools Store. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default React.memo(Footer);
