import React from 'react';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import { Wrench, Clock, ShieldCheck, ArrowUpRight } from 'lucide-react';

export default function MaintenancePage() {
  const whatsappUrl =
    'https://wa.me/923140796993?text=' +
    encodeURIComponent(
      'Assalam o Alaikum! Website maintenance par hai, mujhe tool/service order karni hai.'
    );

  return (
    <main className="min-h-screen bg-[#050505] text-[#f0f0f0] flex items-center justify-center px-4 sm:px-8 py-12 relative overflow-hidden">
      {/* Subtle Top Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[640px] h-[360px] rounded-full blur-[160px] opacity-15"
        style={{ background: 'radial-gradient(circle, #FFE600 0%, #22D3EE 65%, transparent 100%)' }}
      />

      <div className="relative z-10 max-w-4xl w-full">
        {/* Top Brand + Live Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 px-2">
          <div className="font-display text-xl sm:text-2xl font-black tracking-tight uppercase">
            <span className="text-[#FFE600]">YT TOOLS</span>{' '}
            <span className="text-white">STORE</span>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#111115] border border-white/10 text-[11px] font-display font-bold uppercase tracking-[0.18em] text-[#22D3EE]">
            <span className="w-2 h-2 rounded-full bg-[#FFE600] animate-pulse" />
            <span>Scheduled Upgrade</span>
          </div>
        </div>

        {/* Sculpted Architectural Card */}
        <div
          className="rounded-[34px] rounded-tr-[14px] rounded-bl-[14px] bg-[#0B0B0E]/95 border border-white/[0.09] p-7 sm:p-10 lg:p-12 shadow-[0_36px_100px_rgba(0,0,0,0.92)]"
          style={{
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.07), 0 36px 100px rgba(0,0,0,0.92)',
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* LEFT: Editorial Typography */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFE600]/10 border border-[#FFE600]/25 text-[#FFE600] text-[11px] font-bold uppercase tracking-widest">
                <Wrench className="w-3.5 h-3.5" />
                <span>Under Maintenance</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-black tracking-tight leading-[1.06] text-white">
                We&apos;re Upgrading
                <span className="block text-[#FFE600]">Our Store.</span>
              </h1>

              <p className="font-sans text-sm sm:text-base text-zinc-400 leading-relaxed max-w-md">
                Our website is temporarily offline for scheduled maintenance and database upgrades. We&apos;ll be back online shortly!
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-2 text-xs font-semibold text-zinc-300">
                <span className="inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#FFE600]" />
                  <span>Fast 15-Min Delivery</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#22D3EE]" />
                  <span>100% Verified Tools</span>
                </span>
              </div>
            </div>

            {/* RIGHT: Clean WhatsApp Order Card */}
            <div className="lg:col-span-5 rounded-[24px] bg-[#121217] border border-white/[0.08] p-6 sm:p-7 space-y-5">
              <div className="space-y-1.5">
                <div className="text-[11px] font-display font-black uppercase tracking-[0.18em] text-[#22D3EE]">
                  Orders Open on WhatsApp
                </div>
                <div className="font-sans text-2xl sm:text-[26px] font-extrabold tracking-tight text-white tabular-nums">
                  +92 314 0796993
                </div>
                <p className="font-sans text-xs text-zinc-400 leading-relaxed">
                  Message us directly for instant tool activation, renewals, or support while the site upgrades.
                </p>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-5 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-black font-display font-black text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(37,211,102,0.28)] hover:scale-[1.01] active:scale-[0.99] transition"
              >
                <WhatsAppIcon className="w-4 h-4 fill-current text-black shrink-0" />
                <span>Order on WhatsApp</span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </a>

              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-[11px] font-medium text-zinc-500">
                <span>Tools &amp; Subscriptions</span>
                <span className="text-[#FFE600] font-semibold">Instant Reply</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
