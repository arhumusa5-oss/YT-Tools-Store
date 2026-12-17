import React from 'react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { Wrench, Clock, ShieldCheck } from 'lucide-react';

export default function MaintenancePage() {
  const whatsappUrl =
    'https://wa.me/923140796993?text=' +
    encodeURIComponent(
      'Assalam o Alaikum! Website maintenance par hai, mujhe tool/service order karni hai.'
    );

  return (
    <main className="min-h-screen bg-[#050505] text-[#f0f0f0] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] rounded-full blur-[150px] opacity-20"
        style={{ background: 'radial-gradient(circle, #FFE600 0%, #22D3EE 60%, transparent 100%)' }}
      />

      <div
        className="relative z-10 max-w-xl w-full rounded-[30px] bg-[#0B0B0D]/95 border border-white/[0.1] p-8 sm:p-11 text-center space-y-6 shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
        style={{ boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.07), 0 32px 90px rgba(0,0,0,0.9)' }}
      >
        {/* Brand Wordmark */}
        <div className="font-display text-xl sm:text-2xl font-black tracking-tight uppercase">
          <span className="text-[#FFE600]">YT TOOLS</span>{' '}
          <span className="text-white">STORE</span>
        </div>

        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFE600]/10 border border-[#FFE600]/30 text-[#FFE600] text-[11px] font-display font-black uppercase tracking-[0.18em]">
          <Wrench className="w-3.5 h-3.5" />
          <span>Under Maintenance</span>
        </div>

        {/* Headline */}
        <div className="space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
            We&apos;re Upgrading Our Store
          </h1>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-md mx-auto">
            Our website is temporarily down for scheduled maintenance &amp; database upgrades. We&apos;ll be back online shortly!
          </p>
        </div>

        {/* WhatsApp Order Notice */}
        <div className="p-4 rounded-2xl bg-[#131317] border border-white/[0.08] space-y-1.5">
          <div className="text-xs font-bold text-[#22D3EE] uppercase tracking-wider">
            Orders Are Still Open on WhatsApp
          </div>
          <div className="text-sm font-bold text-white font-mono">
            +92 314 0796993
          </div>
          <p className="text-[11px] text-zinc-400">
            Message us directly on WhatsApp for instant tool activation, renewals, or support.
          </p>
        </div>

        {/* Primary WhatsApp CTA */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-4 px-6 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-black font-display font-black text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_0_28px_rgba(37,211,102,0.3)] transition hover:scale-[1.01] active:scale-[0.99]"
        >
          <WhatsAppIcon className="w-5 h-5 fill-current text-black" />
          <span>Order on WhatsApp (+92 314 0796993)</span>
        </a>

        {/* Footer Trust Row */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-5 text-[11px] text-zinc-500 font-semibold">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#FFE600]" />
            Fast 15-Min Delivery
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22D3EE]" />
            100% Verified Tools
          </span>
        </div>
      </div>
    </main>
  );
}
