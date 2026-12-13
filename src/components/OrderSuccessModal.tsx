'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import {
  ShoppingCart,
  Copy,
  Check,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  ExternalLink,
  Package,
  Store,
} from 'lucide-react';

export default function OrderSuccessModal() {
  const { orderSuccess, setOrderSuccess, formatPrice } = useCart();
  const [copied, setCopied] = useState(false);

  const order = orderSuccess;

  if (!order) return null;

  const copyOrderId = () => {
    navigator.clipboard.writeText(order.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setOrderSuccess(null);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/40 backdrop-blur-sm dark:bg-black/60 overflow-y-auto animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg my-6 bg-[#111111] border border-white/10 rounded-2xl sm:rounded-3xl p-5 sm:p-7 text-center shadow-2xl transition-all duration-200 overflow-hidden">
        
        {/* Ambient Top Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 bg-[#FFE600]/15 dark:bg-[#FFE600]/15 rounded-full blur-3xl pointer-events-none" />

        {/* ================= REDESIGNED ANIMATED CART HEADER ================= */}
        <div className="relative pt-2 pb-4 flex flex-col items-center justify-center">
          {/* Floating Staggered Badges of Selected Products */}
          <div className="relative w-full max-w-xs h-12 flex items-center justify-center mb-1">
            {order.items.slice(0, 2).map((item, idx) => (
              <div
                key={idx}
                className="absolute px-3 py-1 rounded-full bg-[#FFE600] text-black text-[11px] font-black shadow-lg border border-black/15 flex items-center gap-1.5 animate-bounce"
                style={{
                  animationDuration: `${1.4 + idx * 0.3}s`,
                  top: `${idx * 4}px`,
                  transform: `rotate(${(idx === 0 ? -1 : 1) * 4}deg)`,
                }}
              >
                <Package className="w-3.5 h-3.5 text-black" />
                <span className="truncate max-w-[140px]">{item.title}</span>
                <span className="px-1.5 py-0.2 rounded-full bg-black text-[#FFE600] text-[10px]">
                  x{item.quantity}
                </span>
              </div>
            ))}
          </div>

          {/* Glowing Animated Shopping Cart Icon */}
          <div className="relative w-20 h-20 rounded-2xl bg-[#FFE600] text-black flex items-center justify-center shadow-xl shadow-[#FFE600]/25 border border-white/15">
            <ShoppingCart className="w-10 h-10 fill-current" />
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#FFE600] text-black flex items-center justify-center shadow-lg ring-4 ring-[#111111]">
              <CheckCircle2 className="w-4 h-4 stroke-[3]" />
            </div>
          </div>
        </div>

        {/* Status Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE600]/10 text-[#FFE600] text-[11px] font-black uppercase tracking-wider border border-[#FFE600]/30 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#FFE600]" />
          <span>{order.status === 'completed' ? 'Order Completed & Verified' : 'Order Confirmed & Received'}</span>
        </div>

        {/* User's Exact Requested Text */}
        {order.status === 'completed' ? (
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight">
              Thank You For Choosing Our Store
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 font-medium max-w-md mx-auto">
              Your payment has been received successfully. Your order is completed and active!
            </p>
          </div>
        ) : (
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white leading-tight">
              Thank You For Your Order!
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-zinc-400 font-medium max-w-md mx-auto">
              Please wait while our team verifies your order. Your Order ID is{' '}
              <strong className="text-[#FFE600] font-black font-mono text-base sm:text-lg">
                {order.id}
              </strong>
            </p>
          </div>
        )}

        {/* ================= REDESIGNED DIGITAL RECEIPT CARD ================= */}
        <div className="mt-4 rounded-2xl bg-[#0B0B0B] border border-white/[0.08] overflow-hidden text-left shadow-sm">
          {/* Order ID Reference Row */}
          <div className="p-3.5 bg-[#161616] border-b border-white/[0.08] flex items-center justify-between">
            <div>
              <span className="text-[10px] text-zinc-400 uppercase font-black tracking-wider block">
                Official Order Reference
              </span>
              <span className="text-lg font-mono font-black text-white tracking-wider">
                {order.id}
              </span>
            </div>

            <button
              type="button"
              onClick={copyOrderId}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1F1F1F] hover:bg-[#2A2A2A] text-xs font-bold text-white border border-white/10 transition cursor-pointer active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#FFE600] stroke-[3]" />
                  <span className="text-[#FFE600] font-black text-[11px]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="text-[11px]">Copy ID</span>
                </>
              )}
            </button>
          </div>

          {/* Details Body */}
          <div className="p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400 font-semibold">Customer:</span>
              <span className="font-bold text-white">{order.customerName}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-zinc-400 font-semibold">Contact / WhatsApp:</span>
              <span className="font-mono font-bold text-white">{order.customerWhatsApp}</span>
            </div>

            {order.customerEmail && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 font-semibold">Email Address:</span>
                <span className="font-bold text-white truncate max-w-[200px]">{order.customerEmail}</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-zinc-400 font-semibold">Payment Method:</span>
              <span className="font-bold uppercase text-white">{order.paymentMethod}</span>
            </div>

            {order.transactionId && order.transactionId !== 'N/A' && order.transactionId !== 'Direct/Manual' && (
              <div className="flex items-center justify-between">
                <span className="text-zinc-400 font-semibold">Transaction ID (TID):</span>
                <span className="font-mono font-bold text-[#FFE600] text-xs">
                  {order.transactionId}
                </span>
              </div>
            )}

            {order.paymentProofUrl && (
              <div className="flex items-center justify-between pt-1 border-t border-white/[0.06]">
                <span className="text-zinc-400 font-semibold">Payment Screenshot:</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-[#FFE600] text-[11px] bg-[#FFE600]/10 px-2.5 py-0.5 rounded-full border border-[#FFE600]/25">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#FFE600]" />
                  <span>Attached &amp; Secured (Private)</span>
                </span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
              <span className="font-bold text-zinc-300">Total Amount Paid:</span>
              <span className="font-display font-black text-[#FFE600] text-base">
                {formatPrice(order.totalPKR, order.totalUSD)}
              </span>
            </div>
          </div>
        </div>

        {/* Primary Action Button */}
        <div className="mt-5 space-y-2">
          {order.status === 'completed' ? (
            <button
              type="button"
              onClick={() => setOrderSuccess(null)}
              className="w-full py-4 px-4 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black font-black text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-[#FFE600]/25 transition-all active:scale-95 cursor-pointer tracking-tight"
            >
              <Store className="w-4 h-4" />
              <span>Return to Store</span>
            </button>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2">
              <Link
                href={`/track-order?id=${encodeURIComponent(order.id)}`}
                onClick={() => setOrderSuccess(null)}
                className="flex-1 py-3.5 px-4 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#FFE600]/25 transition active:scale-95"
              >
                <span>Track Live Order Status →</span>
              </Link>
              <button
                type="button"
                onClick={() => setOrderSuccess(null)}
                className="py-3.5 px-6 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-xs font-bold text-[#f0f0f0] border border-white/10 transition cursor-pointer"
              >
                Return to Store
              </button>
            </div>
          )}
        </div>

        {/* Security Assurance */}
        <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-center gap-1.5 text-[11px] text-zinc-400 font-semibold">
          <ShieldCheck className="w-3.5 h-3.5 text-[#FFE600]" />
          <span>Your order is logged and verified with 100% replacement warranty</span>
        </div>
      </div>
    </div>
  );
}
