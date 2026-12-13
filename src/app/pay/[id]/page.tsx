'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FloatingWhatsApp from '@/components/FloatingWhatsApp';
import { useCart } from '@/context/CartContext';
import { Order } from '@/lib/types';
import {
  Smartphone,
  Building2,
  DollarSign,
  Copy,
  Check,
  Upload,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Zap,
  ShieldCheck,
  Receipt,
  Package,
  Store,
  ExternalLink,
  XCircle,
  Key,
  HelpCircle,
  FileText,
} from 'lucide-react';
import Link from 'next/link';
import WhatsAppIcon from '@/components/WhatsAppIcon';
import BufferingLoader from '@/components/BufferingLoader';
import { playAdminSound } from '@/lib/adminSound';

export default function DirectPaymentInvoicePage() {
  const params = useParams();
  const rawId = (params?.id as string) || '';
  const { formatPrice, setOrderSuccess } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const hasPlayedPaidSoundRef = useRef(false);

  // Payment form states
  const [paymentMethod, setPaymentMethod] = useState<'easypaisa' | 'jazzcash' | 'bank' | 'binance'>('easypaisa');
  const [transactionId, setTransactionId] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Settings for payment accounts & contact
  const [paymentAccounts, setPaymentAccounts] = useState<any>(null);
  const [whatsappNumber, setWhatsappNumber] = useState('+92 314 0796993');
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    // Clear global orderSuccess modal so this invoice page shows its own inline receipt directly
    setOrderSuccess(null);

    const fetchOrderAndSettings = async () => {
      if (!rawId) return;
      setLoading(true);
      setErrorMsg('');

      try {
        const [orderRes, settingsRes] = await Promise.all([
          fetch(`/api/orders/${encodeURIComponent(rawId)}`),
          fetch('/api/settings'),
        ]);

        const orderData = await orderRes.json();
        const settingsData = await settingsRes.json();

        if (orderData.success && orderData.order) {
          setOrder(orderData.order);
          if (orderData.order.customFields && Array.isArray(orderData.order.customFields)) {
            const initialVals: Record<string, string> = {};
            orderData.order.customFields.forEach((f: any) => {
              initialVals[f.id] = f.value || '';
            });
            setCustomFieldValues(initialVals);
          }
        } else {
          setErrorMsg('Payment invoice not found or link has expired.');
        }

        if (settingsData.success && settingsData.settings) {
          if (settingsData.settings.whatsappNumber) {
            setWhatsappNumber(settingsData.settings.whatsappNumber);
          }
          if (settingsData.settings.paymentAccounts) {
            setPaymentAccounts(settingsData.settings.paymentAccounts);
          }
        }
      } catch {
        setErrorMsg('Failed to load invoice details. Please check your internet connection.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrderAndSettings();
  }, [rawId]);

  const availablePaymentMethods = useMemo(() => {
    const list: Array<{
      id: 'easypaisa' | 'jazzcash' | 'bank' | 'binance';
      name: string;
      sub: string;
      icon: typeof Smartphone | typeof Building2 | typeof DollarSign;
      color: string;
      activeBorder: string;
      activeBg: string;
    }> = [];

    const ep = paymentAccounts?.easypaisa;
    if (ep?.enabled !== false && ep?.number) {
      list.push({
        id: 'easypaisa',
        name: 'EasyPaisa',
        sub: 'Mobile Account',
        icon: Smartphone,
        color: 'text-emerald-500',
        activeBorder: 'border-emerald-500',
        activeBg: 'bg-emerald-50 dark:bg-emerald-950/30',
      });
    }

    const jc = paymentAccounts?.jazzcash;
    if (jc?.enabled !== false && jc?.number) {
      list.push({
        id: 'jazzcash',
        name: 'JazzCash',
        sub: 'Mobile Account',
        icon: Smartphone,
        color: 'text-red-500',
        activeBorder: 'border-red-500',
        activeBg: 'bg-red-50 dark:bg-red-950/30',
      });
    }

    const bank = paymentAccounts?.bank;
    if (bank?.enabled !== false && (bank?.accountNumber || bank?.iban)) {
      list.push({
        id: 'bank',
        name: bank.bankName || 'Bank Transfer',
        sub: 'Raast / IBAN',
        icon: Building2,
        color: 'text-blue-500',
        activeBorder: 'border-blue-500',
        activeBg: 'bg-blue-50 dark:bg-blue-950/30',
      });
    }

    const binance = paymentAccounts?.binance;
    if (binance?.enabled !== false && (binance?.payId || binance?.usdtTrc20)) {
      list.push({
        id: 'binance',
        name: 'Binance Pay',
        sub: 'Crypto / USDT',
        icon: DollarSign,
        color: 'text-amber-500',
        activeBorder: 'border-amber-500',
        activeBg: 'bg-amber-50 dark:bg-amber-950/30',
      });
    }

    if (list.length === 0) {
      list.push({
        id: 'easypaisa',
        name: 'EasyPaisa',
        sub: 'Mobile Account',
        icon: Smartphone,
        color: 'text-emerald-500',
        activeBorder: 'border-emerald-500',
        activeBg: 'bg-emerald-50 dark:bg-emerald-950/30',
      });
    }

    return list;
  }, [paymentAccounts]);

  const copyToClipboard = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid image file (PNG, JPG, JPEG, WEBP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('File size must be under 10MB.');
      return;
    }

    setUploadingReceipt(true);
    setUploadError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to upload receipt screenshot.');
      }

      setPaymentProofUrl(data.url);
      setFormError('');
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const isSplit = Boolean(order?.isSplitPayment);
  const totalAmountPKR = order ? Number(order.totalPKR) || 0 : 0;
  const advanceAmountPKR = order ? (Number(order.advanceAmountPKR) || Math.round(totalAmountPKR / 2)) : 0;
  const balanceAmountPKR = order ? (Number(order.balanceAmountPKR) || Math.max(0, totalAmountPKR - advanceAmountPKR)) : 0;
  const advancePaidPKR = order ? (Number(order.advancePaidPKR) || 0) : 0;
  const balancePaidPKR = order ? (Number(order.balancePaidPKR) || 0) : 0;

  // Split stages: 'stage1_advance' | 'stage2_balance' | 'completed'
  let splitStage: 'stage1_advance' | 'stage2_balance' | 'completed' = 'stage1_advance';
  if (isSplit) {
    if (order?.splitPaymentStatus === 'fully_paid' || (advancePaidPKR > 0 && balancePaidPKR > 0)) {
      splitStage = 'completed';
    } else if (order?.splitPaymentStatus === 'advance_paid' || order?.splitPaymentStatus === 'pending_balance' || advancePaidPKR > 0) {
      splitStage = 'stage2_balance';
    } else {
      splitStage = 'stage1_advance';
    }
  }

  const activeDuePKR = !isSplit
    ? totalAmountPKR
    : splitStage === 'stage1_advance'
    ? advanceAmountPKR
    : balanceAmountPKR;

  useEffect(() => {
    if (order && !loading && (order.paymentStatus === 'paid' || order.status === 'completed' || (order.status === 'pending' && Boolean(order.transactionId && order.transactionId !== 'N/A'))) && !hasPlayedPaidSoundRef.current) {
      hasPlayedPaidSoundRef.current = true;
      playAdminSound('success');
    }
  }, [order, loading]);

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    if (order.status === 'cancelled') {
      setFormError('This order has been cancelled by the store administrator. Payment submission is closed.');
      return;
    }

    setFormError('');

    if (!transactionId.trim()) {
      setFormError('Transaction ID (TID) is required. Please send payment and enter your TID.');
      return;
    }

    // Validate custom fields requested by admin
    if (order.customFields && order.customFields.length > 0) {
      for (const field of order.customFields) {
        if (field.required) {
          const val = (customFieldValues[field.id] || '').trim();
          if (!val) {
            setFormError(`Please provide "${field.label}" before submitting payment.`);
            return;
          }
        }
      }
    }

    setSubmitting(true);
    try {
      const updatedCustomFields = (order.customFields || []).map((f) => ({
        ...f,
        value: (customFieldValues[f.id] || '').trim(),
      }));

      let bodyData: any = {
        customFields: updatedCustomFields,
      };
      if (!isSplit) {
        bodyData = {
          ...bodyData,
          paymentMethod,
          transactionId: transactionId.trim(),
          paymentProofUrl: '',
          paymentStatus: 'paid',
          status: order.status === 'completed' ? 'completed' : 'pending',
        };
      } else if (splitStage === 'stage1_advance') {
        bodyData = {
          ...bodyData,
          advancePaymentMethod: paymentMethod,
          advanceTID: transactionId.trim(),
          advanceProofUrl: '',
          advancePaidPKR: advanceAmountPKR,
          splitPaymentStatus: 'advance_paid',
          paymentStatus: 'unpaid',
          status: 'processing',
          transactionId: `Adv: ${transactionId.trim()}`,
          paymentProofUrl: '',
        };
      } else if (splitStage === 'stage2_balance') {
        bodyData = {
          ...bodyData,
          balancePaymentMethod: paymentMethod,
          balanceTID: transactionId.trim(),
          balanceProofUrl: '',
          balancePaidPKR: balanceAmountPKR,
          splitPaymentStatus: 'fully_paid',
          paymentStatus: 'paid',
          status: 'completed',
          transactionId: `${order.advanceTID || ''} | Bal: ${transactionId.trim()}`,
          paymentProofUrl: '',
        };
      }

      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Failed to submit payment proof.');
      }

      // Update local order so state updates seamlessly
      setOrder(data.order);
      setOrderSuccess(null);
      // Reset input fields in case user transitions to next stage
      setTransactionId('');
      setPaymentProofUrl('');
    } catch (err: unknown) {
      setFormError((err as Error).message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const isCancelled = order?.status === 'cancelled';
  const cleanWhatsApp = (whatsappNumber || '+92 314 0796993').replace(/[^0-9]/g, '');
  const whatsappCancelMsg = order
    ? encodeURIComponent(
        `Assalam o Alaikum, my Order #${order.id} for "${order.items?.map((i) => i.title).join(', ')}" is marked as Cancelled on the payment invoice. I would like to inquire about this.`
      )
    : '';
  const whatsappCancelHref = `https://wa.me/${cleanWhatsApp}?text=${whatsappCancelMsg}`;

  const isAlreadyPaid = !isSplit
    ? Boolean(order?.paymentStatus === 'paid' || (order?.transactionId && order?.transactionId !== 'N/A') || order?.paymentProofUrl)
    : splitStage === 'completed';

  return (
    <main className="min-h-screen flex flex-col bg-transparent text-[#f0f0f0] transition-colors relative z-10">
      <BufferingLoader
        show={loading || submitting}
        message={submitting ? 'Verifying Transaction...' : 'Loading Official Payment Invoice...'}
        subtitle="Retrieving secure invoice details..."
      />

      <Navbar />

      <div className="flex-1 max-w-2xl mx-auto px-4 py-10 sm:py-16 w-full animate-page-entrance">
        {loading ? (
          <div className="text-center py-24 space-y-3">
            <div className="w-16 h-16 rounded-full border-[3.5px] border-white/10 dark:border-white/15 mx-auto relative flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-[3.5px] border-transparent border-t-[#FFE600] border-r-[#FFE600] dark:border-t-[#FFE600] dark:border-r-[#FFF04D] animate-spin" />
            </div>
            <p className="text-xs text-[#888888] font-medium">
              Loading official payment invoice...
            </p>
          </div>
        ) : errorMsg || !order ? (
          <div className="text-center py-16 px-4 bg-[#111111] border border-white/10 rounded-3xl shadow-sm space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-500/20 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-black text-[#f0f0f0]">Invoice Not Found</h2>
            <p className="text-xs text-[#888888] max-w-sm mx-auto">
              {errorMsg || 'This payment link may be invalid or expired. Please contact the store administrator.'}
            </p>
            <div className="pt-2">
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black font-bold text-xs shadow-md shadow-[#FFE600]/25 transition"
              >
                <Store className="w-4 h-4" />
                <span>Return to Store</span>
              </Link>
            </div>
          </div>
        ) : isCancelled ? (
          /* Cancelled Invoice View - Invoice shown, payment disabled with clear Cancelled status */
          <div className="bg-[#111111] border-2 border-red-500/40 dark:border-red-500/30 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-6 animate-in fade-in transition-colors">
            {/* Header Badge & Title */}
            <div className="text-center pb-5 border-b border-white/10">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-400 text-[10px] font-black uppercase tracking-wider mb-2 border border-red-500/30 shadow-sm">
                <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>OFFICIAL INVOICE • CANCELLED</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-red-600 dark:text-red-400 tracking-tight">
                Invoice Cancelled
              </h1>
              <p className="text-xs text-[#111827] dark:text-zinc-300 mt-1.5 font-medium">
                Order <strong className="font-mono text-red-600 dark:text-red-400 font-bold">{order.id}</strong> issued for{' '}
                <strong className="text-[#f0f0f0]">{order.customerName}</strong>
              </p>
            </div>

            {/* Prominent Cancel Notice Box */}
            <div className="p-4 sm:p-5 rounded-2xl bg-red-50 dark:bg-red-950/40 border-2 border-red-500/40 text-left space-y-2 shadow-sm">
              <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-black text-xs uppercase tracking-wide">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                <span>Order Cancelled — Payment Disabled</span>
              </div>
              <p className="text-xs text-red-900 dark:text-red-200 font-semibold leading-relaxed">
                Yeh order store administrator ki taraf se <strong>Cancel</strong> kar diya gaya hai. Is invoice par ab mazeed koi payment submit ya confirm nahi ho sakti.
              </p>
              <p className="text-[11px] text-red-700/80 dark:text-red-300/80 font-normal">
                This invoice has been voided and marked as Cancelled. Payments cannot be confirmed or submitted for this order.
              </p>
            </div>

            {/* Products & Pricing Breakdown (Shown clearly as requested) */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#111111] border border-white/10 space-y-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-[#e5e7eb] dark:border-white/5">
                <span className="text-[10px] text-[#111827] dark:text-zinc-300 uppercase font-black tracking-wider block">
                  Products &amp; Pricing Breakdown
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400 border border-red-500/30">
                  Cancelled
                </span>
              </div>

              <div className="space-y-2.5">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 text-[#FFE600] dark:text-[#FFE600] shrink-0" />
                      <span className="font-bold text-[#f0f0f0]">
                        {item.title} <span className="text-[#4b5563] dark:text-zinc-300 font-bold">x{item.quantity}</span>
                      </span>
                    </div>
                    <span className="font-bold text-[#f0f0f0]">
                      {formatPrice(item.pricePKR * item.quantity, item.priceUSD * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {isSplit && (
                <div className="pt-2.5 border-t border-white/10 text-xs space-y-1.5 text-left">
                  <div className="flex justify-between text-[#888888]">
                    <span>Total Deal Value:</span>
                    <span className="font-mono font-bold text-[#f0f0f0]">Rs {totalAmountPKR.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-zinc-500 dark:text-zinc-400">
                    <span>Step 1 Advance:</span>
                    <span className="font-mono font-bold">Rs {advanceAmountPKR.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-zinc-500 dark:text-zinc-400">
                    <span>Step 2 Balance:</span>
                    <span className="font-mono font-bold">Rs {balanceAmountPKR.toLocaleString()}</span>
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs font-black uppercase text-[#f0f0f0]">
                  Total Amount:
                </span>
                <div className="text-right">
                  <span className="text-xl font-black text-[#FFE600] dark:text-[#FFE600] mr-2">
                    Rs {totalAmountPKR.toLocaleString()}
                  </span>
                  <span className="text-xs font-black text-red-600 dark:text-red-400 uppercase tracking-wide">
                    (Cancelled)
                  </span>
                </div>
              </div>
            </div>

            {/* Order Details Metadata */}
            <div className="p-4 rounded-2xl bg-[#111111] border border-white/10 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#111827] dark:text-zinc-300 font-bold">Order ID:</span>
                <span className="font-mono font-black text-red-600 dark:text-red-400 text-sm">{order.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#111827] dark:text-zinc-300 font-bold">Customer Name:</span>
                <span className="font-bold text-black dark:text-white">{order.customerName}</span>
              </div>
              {order.customerWhatsApp && (
                <div className="flex justify-between">
                  <span className="text-[#111827] dark:text-zinc-300 font-bold">Customer WhatsApp:</span>
                  <span className="font-mono font-bold text-black dark:text-white">
                    {order.customerWhatsApp.length > 7
                      ? order.customerWhatsApp.slice(0, 5) + '••••' + order.customerWhatsApp.slice(-3)
                      : order.customerWhatsApp}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#111827] dark:text-zinc-300 font-bold">Invoice Status:</span>
                <span className="font-black uppercase text-red-600 dark:text-red-400">CANCELLED</span>
              </div>
            </div>

            {/* Disabled / Closed Indicator */}
            <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-[#141420] border border-zinc-200 dark:border-white/10 text-center space-y-1">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#888888] dark:text-zinc-400">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                <span>Payment Confirmation Disabled</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                Payments cannot be submitted or confirmed for this cancelled invoice.
              </p>
            </div>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <a
                href={whatsappCancelHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3.5 px-4 rounded-full bg-[#25D366] hover:bg-[#20ba59] text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#25D366]/25 transition active:scale-95 cursor-pointer"
              >
                <WhatsAppIcon className="w-4 h-4 fill-white" />
                <span>Contact Support on WhatsApp</span>
              </a>
              <Link
                href="/"
                className="py-3.5 px-6 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-xs font-bold text-[#f0f0f0] border border-white/10 transition text-center flex items-center justify-center gap-2 cursor-pointer"
              >
                <Store className="w-4 h-4" />
                <span>Return to Store</span>
              </Link>
            </div>
          </div>
        ) : isAlreadyPaid ? (
          /* Already Paid Receipt Card (Pure Black Minimal Professional Style) */
          <div className="relative overflow-hidden bg-[#0E0E0E] border border-white/[0.08] rounded-2xl p-6 sm:p-9 shadow-2xl text-center space-y-6 animate-in fade-in duration-300">
            {/* Status Icon */}
            <div className="relative flex justify-center">
              <div
                className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                  order.status === 'completed'
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-[#FFE600]/15 text-[#FFE600] border border-[#FFE600]/30'
                }`}
              >
                <CheckCircle2 className="w-7 h-7 stroke-[2.25]" />
              </div>
            </div>

            {order.status === 'completed' ? (
              /* Completed Order View */
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-[0.14em] border border-emerald-500/25">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Payment Verified &amp; Completed</span>
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Thank You For Choosing Our Store
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
                  Your payment has been received successfully. We appreciate your business and trust in our digital tools.
                </p>
              </div>
            ) : (
              /* Pending Order View */
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE600]/10 text-[#FFE600] text-[10px] font-bold uppercase tracking-[0.14em] border border-[#FFE600]/25">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Payment Submitted • Awaiting Verification</span>
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Payment Submitted Successfully!
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
                  Please wait, your order has been placed and is currently being verified. Our team will contact you via WhatsApp / Email shortly.
                </p>
              </div>
            )}

            {/* Clean Flat Summary Grid (No Clutter, Equal Height) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left items-stretch">
              <div className="p-3.5 min-h-[68px] rounded-xl bg-[#141414] border border-white/[0.08] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Order ID</span>
                  <span className="font-sans font-bold tabular-nums text-[#FFE600] text-sm sm:text-base mt-0.5 block">
                    {order.id.startsWith('#') ? order.id : `#${order.id}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playAdminSound('click');
                    copyToClipboard(order.id, 'receipt-order-id');
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                    copiedField === 'receipt-order-id'
                      ? 'bg-[#FFE600] text-black'
                      : 'bg-white/[0.08] hover:bg-[#FFE600] text-white hover:text-black'
                  }`}
                >
                  {copiedField === 'receipt-order-id' ? <><Check className="w-3 h-3 stroke-[3]" /><span>Copied</span></> : <><Copy className="w-3 h-3" /><span>Copy</span></>}
                </button>
              </div>

              <div className="p-3.5 min-h-[68px] rounded-xl bg-[#141414] border border-white/[0.08] flex items-center">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Customer</span>
                  <span className="font-sans font-semibold text-white text-sm sm:text-base mt-0.5 block truncate">
                    {order.customerName}
                  </span>
                </div>
              </div>

              <div className="p-3.5 min-h-[68px] rounded-xl bg-[#141414] border border-white/[0.08] flex items-center">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Payment Method</span>
                  <span className="font-sans font-semibold uppercase text-white text-sm mt-0.5 block">
                    {order.paymentMethod}
                  </span>
                </div>
              </div>

              {order.transactionId && order.transactionId !== 'N/A' && order.transactionId !== 'Direct/Manual' ? (
                <div className="p-3.5 min-h-[68px] rounded-xl bg-[#141414] border border-white/[0.08] flex items-center">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold block">Transaction ID (TID)</span>
                    <span className="font-sans font-semibold tabular-nums text-emerald-300 text-xs sm:text-sm mt-0.5 block break-all">
                      {order.transactionId}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 min-h-[68px] rounded-xl bg-[#141414] border border-white/[0.08] flex items-center">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Verification Status</span>
                    <span className="font-semibold text-emerald-400 text-xs sm:text-sm mt-0.5 block">
                      {order.paymentProofUrl ? 'Receipt Attached & Verified' : 'Verified by Store'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Split Payment Breakdown (if Split Deal) */}
            {isSplit && (
              <div className="p-4 rounded-xl bg-[#141414] border border-white/[0.08] space-y-3 text-left">
                <div className="flex items-center justify-between text-xs border-b border-white/[0.06] pb-2.5">
                  <span className="text-zinc-400 font-semibold uppercase tracking-wider text-[10px]">Total Deal Value</span>
                  <span className="font-sans font-bold tabular-nums text-white text-sm">Rs {totalAmountPKR.toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-stretch">
                  <div className="p-3 min-h-[72px] rounded-lg bg-[#0E0E0E] border border-white/[0.08] flex flex-col justify-center">
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Advance Paid
                    </span>
                    <span className="font-sans font-bold tabular-nums text-white text-sm mt-1 block">
                      Rs {advanceAmountPKR.toLocaleString()}
                    </span>
                    <span className="font-sans tabular-nums text-[10px] text-zinc-400 mt-0.5 block truncate">
                      TID: {order.advanceTID || 'Verified'}
                    </span>
                  </div>
                  <div className="p-3 min-h-[72px] rounded-lg bg-[#0E0E0E] border border-white/[0.08] flex flex-col justify-center">
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Delivery Balance Paid
                    </span>
                    <span className="font-sans font-bold tabular-nums text-white text-sm mt-1 block">
                      Rs {balanceAmountPKR.toLocaleString()}
                    </span>
                    <span className="font-sans tabular-nums text-[10px] text-zinc-400 mt-0.5 block truncate">
                      TID: {order.balanceTID || 'Verified'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Total Amount Paid Strip */}
            <div className="p-4 rounded-xl bg-[#141414] border border-[#FFE600]/30 flex items-center justify-between">
              <span className="font-sans font-semibold text-white text-sm sm:text-base">Total Amount Paid</span>
              <span className="font-display font-extrabold tabular-nums text-[#FFE600] text-xl sm:text-2xl tracking-tight">
                {formatPrice(order.totalPKR, order.totalUSD)}
              </span>
            </div>

            {/* Submitted Custom Information */}
            {order.customFields && order.customFields.some((f) => f.value) && (
              <div className="relative p-4 rounded-2xl bg-white/[0.025] border border-white/[0.08] text-left space-y-2">
                <span className="text-[10px] uppercase tracking-wider font-bold text-zinc-400 block">
                  Your Provided Information
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {order.customFields
                    .filter((f) => f.value)
                    .map((f) => {
                      const val = f.value || '';
                      const isUrl =
                        f.type === 'url' ||
                        val.startsWith('http://') ||
                        val.startsWith('https://') ||
                        val.includes('youtube.com') ||
                        val.includes('youtu.be') ||
                        val.startsWith('www.');
                      const href = val.startsWith('http') ? val : `https://${val}`;
                      return (
                        <div key={f.id} className="p-2.5 rounded-xl bg-black/40 border border-white/[0.06] text-xs">
                          <span className="text-zinc-400 font-medium block text-[10px] uppercase">{f.label}</span>
                          {isUrl ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-[#FFE600] hover:underline inline-flex items-center gap-1 break-all mt-0.5"
                            >
                              <span>{val}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            <span className="font-bold text-white break-all mt-0.5 block">{val}</span>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* Instruction Notes in Receipt Card if any */}
            {order.instructionNotes && order.instructionNotes.length > 0 && (
              <div className="relative p-4 rounded-2xl bg-amber-500/[0.06] border border-amber-500/25 text-left space-y-3">
                <div className="flex items-center gap-2 text-amber-300 font-black text-xs uppercase tracking-wider">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Store Instructions &amp; Copyable Info</span>
                </div>
                <div className="space-y-2.5">
                  {order.instructionNotes.map((noteItem, nIdx) => (
                    <div key={noteItem.id || nIdx} className="space-y-2 text-xs">
                      {noteItem.note && (
                        <p className="font-medium text-zinc-200 leading-relaxed whitespace-pre-line">
                          {noteItem.note}
                        </p>
                      )}
                      {noteItem.copyableBoxes && noteItem.copyableBoxes.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {noteItem.copyableBoxes.map((box, bIdx) => {
                            const fieldId = `receipt-note-${nIdx}-${bIdx}`;
                            const isCopied = copiedField === fieldId;
                            return (
                              <div
                                key={bIdx}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-black/50 border border-amber-500/20"
                              >
                                <span className="font-mono text-xs font-bold text-white truncate select-all pr-2">
                                  {box}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playAdminSound('click');
                                    copyToClipboard(box, fieldId);
                                  }}
                                  className={`shrink-0 px-2.5 py-1 rounded-full transition cursor-pointer flex items-center gap-1 text-[10px] font-bold ${
                                    isCopied
                                      ? 'bg-[#FFE600] text-black'
                                      : 'bg-white/[0.08] hover:bg-[#FFE600] text-white hover:text-black'
                                  }`}
                                  title="Copy to clipboard"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="w-3 h-3 stroke-[3]" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {order.status === 'completed' ? (
              /* Completed: Clean Return to Store CTA */
              <div className="relative pt-1">
                <Link
                  href="/"
                  onClick={() => playAdminSound('click')}
                  className="w-full py-4 px-6 rounded-full bg-[#FFE600] hover:brightness-110 text-black font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-[0_0_28px_-4px_rgba(255,230,0,0.5)] transition active:scale-[0.98] cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  <span>Return to Store</span>
                </Link>
              </div>
            ) : (
              /* Pending: Track Live Order Status & Return to Store */
              <div className="relative pt-1 flex flex-col sm:flex-row gap-2.5">
                <Link
                  href={`/track-order?id=${encodeURIComponent(order.id)}`}
                  onClick={() => playAdminSound('click')}
                  className="flex-1 py-3.5 px-5 rounded-full bg-[#FFE600] hover:brightness-110 text-black font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_-6px_rgba(255,230,0,0.5)] transition active:scale-[0.98]"
                >
                  <span>Track Live Order Status →</span>
                </Link>
                <Link
                  href="/"
                  className="py-3.5 px-6 rounded-full bg-[#1A1A1A] hover:bg-[#242424] text-xs font-bold text-[#f0f0f0] border border-white/10 transition"
                >
                  Return to Store
                </Link>
              </div>
            )}
          </div>
        ) : (
          /* Unpaid Invoice Payment Form */
          <div className="bg-[#111111] border border-white/10 rounded-3xl p-6 sm:p-9 shadow-2xl space-y-6">
            {/* Header Badge & Title */}
            <div className="text-center pb-5 border-b border-white/10">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFE600]/10 dark:bg-[#FFE600]/30 text-[#FFE600] dark:text-[#FFE600] text-[10px] font-black uppercase tracking-wider mb-2 border border-[#FFE600]/20">
                <Receipt className="w-3.5 h-3.5" />
                <span>
                  {isSplit
                    ? splitStage === 'stage1_advance'
                      ? 'Step 1 of 2: Advance Payment Due'
                      : 'Step 2 of 2: Delivery Balance Due'
                    : 'Official Store Payment Invoice'}
                </span>
              </div>
              <h1 className="text-2xl font-black text-[#f0f0f0] tracking-tight">
                {isSplit
                  ? splitStage === 'stage1_advance'
                    ? `Pay Advance: Rs ${advanceAmountPKR.toLocaleString()}`
                    : `Pay Delivery Balance: Rs ${balanceAmountPKR.toLocaleString()}`
                  : 'Complete Your Payment'}
              </h1>
              <p className="text-xs text-[#111827] dark:text-zinc-300 mt-1 font-medium">
                Order <strong className="font-mono text-[#FFE600] dark:text-[#FFE600]">{order.id}</strong> issued for{' '}
                <strong className="text-[#f0f0f0]">{order.customerName}</strong>
              </p>
            </div>

            {/* Split / Milestone Payment Progress Banner */}
            {isSplit && (
              <div className="p-4 rounded-2xl bg-[#111111] border border-white/10 space-y-3 shadow-sm">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-[#e5e7eb] dark:border-white/5">
                  <div className="flex items-center gap-1.5 font-black text-xs text-[#f0f0f0] uppercase tracking-wider">
                    <Receipt className="w-3.5 h-3.5 text-[#FFE600] dark:text-[#FFE600]" />
                    <span>Split / Milestone Payment Tracker</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[#888888] font-medium">Total Deal: </span>
                    <span className="font-mono font-bold text-xs text-[#f0f0f0]">
                      Rs {totalAmountPKR.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* 2 Step Cards */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {/* Stage 1: Advance */}
                  <div
                    className={`p-3 rounded-xl border transition ${
                      splitStage === 'stage1_advance'
                        ? 'border-2 border-blue-600/70 bg-blue-50/70 dark:bg-blue-950/30 text-blue-950 dark:text-blue-100 shadow-sm'
                        : 'border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-950 dark:text-emerald-100 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[11px] text-[#f0f0f0]">Step 1: Advance</span>
                      {splitStage === 'stage1_advance' ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-blue-600 text-white uppercase shadow-sm">
                          Due Now
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-emerald-600 text-white uppercase shadow-sm">
                          Paid ✓
                        </span>
                      )}
                    </div>
                    <div className="text-base sm:text-lg font-black font-mono text-[#f0f0f0] mt-1">
                      Rs {advanceAmountPKR.toLocaleString()}
                    </div>
                    {order.advanceTID && (
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5 truncate">
                        TID: {order.advanceTID}
                      </div>
                    )}
                  </div>

                  {/* Stage 2: Balance on Delivery */}
                  <div
                    className={`p-3 rounded-xl border transition ${
                      splitStage === 'completed'
                        ? 'border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-950 dark:text-emerald-100 shadow-sm'
                        : splitStage === 'stage2_balance'
                        ? 'border-2 border-blue-600/70 bg-blue-50/70 dark:bg-blue-950/30 text-blue-950 dark:text-blue-100 shadow-sm'
                        : 'border border-white/10 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/40 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[11px] text-[#f0f0f0]">Step 2: Balance</span>
                      {splitStage === 'completed' ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-emerald-600 text-white uppercase shadow-sm">
                          Paid ✓
                        </span>
                      ) : splitStage === 'stage2_balance' ? (
                        <span className="px-2 py-0.5 rounded text-[9px] font-black bg-blue-600 text-white uppercase shadow-sm">
                          Pay Now
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-zinc-200 dark:bg-zinc-800 text-[#888888] dark:text-zinc-400 uppercase">
                          On Delivery
                        </span>
                      )}
                    </div>
                    <div className="text-base sm:text-lg font-black font-mono text-[#f0f0f0] mt-1">
                      Rs {balanceAmountPKR.toLocaleString()}
                    </div>
                    {order.balanceTID && (
                      <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono mt-0.5 truncate">
                        TID: {order.balanceTID}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Itemized Order Breakdown */}
            <div className="p-4 rounded-2xl bg-[#111111] border border-white/10 space-y-3">
              <span className="text-[10px] text-[#111827] dark:text-zinc-300 uppercase font-black tracking-wider block">
                Products &amp; Pricing Breakdown
              </span>
              <div className="space-y-2">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 text-[#FFE600] dark:text-[#FFE600] shrink-0" />
                      <span className="font-bold text-[#f0f0f0]">
                        {item.title} <span className="text-[#374151] dark:text-zinc-300 font-bold">x{item.quantity}</span>
                      </span>
                    </div>
                    <span className="font-bold text-[#f0f0f0]">
                      {formatPrice(item.pricePKR * item.quantity, item.priceUSD * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {isSplit && (
                <div className="pt-2.5 border-t border-white/10 text-xs space-y-1.5">
                  <div className="flex justify-between text-[#888888]">
                    <span>Total Deal Amount:</span>
                    <span className="font-mono font-bold text-[#f0f0f0]">Rs {totalAmountPKR.toLocaleString()}</span>
                  </div>
                  {splitStage === 'stage1_advance' ? (
                    <div className="flex justify-between text-blue-600 dark:text-blue-400 font-bold">
                      <span>Step 1 Advance Due:</span>
                      <span className="font-mono font-black text-blue-600 dark:text-blue-400">Rs {advanceAmountPKR.toLocaleString()}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                        <span>✓ Step 1 Advance Paid:</span>
                        <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">Rs {advanceAmountPKR.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-blue-600 dark:text-blue-400 font-bold">
                        <span>Step 2 Balance Due:</span>
                        <span className="font-mono font-black text-blue-600 dark:text-blue-400">Rs {balanceAmountPKR.toLocaleString()}</span>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs font-black uppercase text-[#f0f0f0]">
                  {isSplit
                    ? splitStage === 'stage1_advance'
                      ? 'Advance Amount Due Now:'
                      : 'Final Balance Due Now:'
                    : 'Total Amount Due:'}
                </span>
                <span className="text-xl font-black text-[#FFE600] dark:text-[#FFE600]">
                  Rs {activeDuePKR.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Store Instruction Notes with Copyable Boxes */}
            {order.instructionNotes && order.instructionNotes.length > 0 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/30 space-y-3.5 text-left">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-black text-xs uppercase tracking-wider">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Important Instructions from Store</span>
                </div>
                <div className="space-y-3">
                  {order.instructionNotes.map((noteItem, nIdx) => (
                    <div key={noteItem.id || nIdx} className="space-y-2 text-xs">
                      {noteItem.note && (
                        <p className="font-semibold text-[#f0f0f0] dark:text-zinc-200 leading-relaxed whitespace-pre-line">
                          {noteItem.note}
                        </p>
                      )}
                      {noteItem.copyableBoxes && noteItem.copyableBoxes.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {noteItem.copyableBoxes.map((box, bIdx) => {
                            const fieldId = `invoice-note-${nIdx}-${bIdx}`;
                            const isCopied = copiedField === fieldId;
                            return (
                              <div
                                key={bIdx}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-[#14141e] border border-amber-500/20 shadow-sm"
                              >
                                <span className="font-mono text-xs font-bold text-[#f0f0f0] truncate select-all pr-2">
                                  {box}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(box, fieldId)}
                                  className="shrink-0 p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 transition cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                                  title="Copy to clipboard"
                                >
                                  {isCopied ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                      <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {formError && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-2 animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleConfirmPayment} className="space-y-5 text-left">
              {/* Custom Information Requested by Admin */}
              {order.customFields && order.customFields.length > 0 && (
                <div className="p-4 sm:p-5 rounded-2xl bg-blue-500/5 dark:bg-blue-950/20 border border-blue-500/30 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black uppercase tracking-wider text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>Required Order Information</span>
                    </label>
                    <span className="text-[10px] text-blue-700 dark:text-blue-400 font-bold uppercase tracking-wider">
                      Please Fill
                    </span>
                  </div>

                  <div className="space-y-3">
                    {order.customFields.map((field) => {
                      const val = customFieldValues[field.id] || '';
                      return (
                        <div key={field.id} className="space-y-1.5">
                          <label className="block text-xs font-bold text-[#f0f0f0] dark:text-zinc-200">
                            {field.label}
                            {field.required ? (
                              <span className="text-red-500 font-black ml-1">* (Required)</span>
                            ) : (
                              <span className="text-zinc-500 dark:text-zinc-400 font-medium ml-1 text-[11px]">(Optional)</span>
                            )}
                          </label>

                          {field.type === 'textarea' ? (
                            <textarea
                              rows={3}
                              value={val}
                              onChange={(e) =>
                                setCustomFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                              }
                              placeholder={`Enter ${field.label.toLowerCase()}...`}
                              required={field.required}
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#14141e] border border-white/10 text-xs font-medium text-[#f0f0f0] placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FFE600] dark:focus:ring-[#FFE600]"
                            />
                          ) : (
                            <input
                              type={field.type === 'url' ? 'url' : 'text'}
                              value={val}
                              onChange={(e) =>
                                setCustomFieldValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                              }
                              placeholder={
                                field.type === 'url'
                                  ? 'https://youtube.com/... or paste link here'
                                  : `Enter ${field.label.toLowerCase()}...`
                              }
                              required={field.required}
                              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#14141e] border border-white/10 text-xs font-medium text-[#f0f0f0] placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FFE600] dark:focus:ring-[#FFE600]"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Step 1: Payment Method Tabs */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#f0f0f0]">
                  Step 1: Select Payment Method
                </label>
                <div className={`grid grid-cols-2 sm:grid-cols-${Math.min(availablePaymentMethods.length, 4)} gap-2`}>
                  {availablePaymentMethods.map((m) => {
                    const Icon = m.icon;
                    const isSelected = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? `${m.activeBg} ${m.activeBorder} text-[#f0f0f0] shadow-sm ring-1 ring-current`
                            : 'bg-[#1A1A1A] border-white/10 text-[#111827] hover:text-[#f0f0f0] dark:text-zinc-200 dark:hover:text-white'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mb-2 ${m.color}`} />
                        <span className="text-xs font-black block">{m.name}</span>
                        <span className="text-[10px] text-[#374151] dark:text-zinc-400 font-semibold">{m.sub}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Account Details Box (Uniform Professional 2-Col Grid) */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.03] backdrop-blur-xl border border-white/[0.08] space-y-3">
                  {paymentMethod === 'easypaisa' && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                        <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Account Title</span>
                            <span className="font-sans font-semibold text-white text-sm sm:text-base mt-0.5 block truncate">
                              {paymentAccounts?.easypaisa?.title || 'YT Tools Store'}
                            </span>
                          </div>
                        </div>
                        <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-[#FFE600] font-semibold block">EasyPaisa Number</span>
                            <span className="font-sans font-bold tabular-nums tracking-normal text-white text-sm sm:text-base mt-0.5 block truncate select-all">
                              {paymentAccounts?.easypaisa?.number || '0300 0000000'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(paymentAccounts?.easypaisa?.number || '', 'ep')}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                              copiedField === 'ep'
                                ? 'bg-[#FFE600] text-black'
                                : 'bg-white/[0.08] hover:bg-[#FFE600] text-white hover:text-black'
                            }`}
                          >
                            {copiedField === 'ep' ? <><Check className="w-3 h-3 stroke-[3]" /><span>Copied</span></> : <><Copy className="w-3 h-3" /><span>Copy</span></>}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-400 font-medium pt-0.5">
                        {paymentAccounts?.easypaisa?.instructions || 'Send exact amount via EasyPaisa and enter Transaction ID (TID) below.'}
                      </p>
                    </>
                  )}

                  {paymentMethod === 'jazzcash' && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                        <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Account Title</span>
                            <span className="font-sans font-semibold text-white text-sm sm:text-base mt-0.5 block truncate">
                              {paymentAccounts?.jazzcash?.title || 'YT Tools Store'}
                            </span>
                          </div>
                        </div>
                        <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-[#FFE600] font-semibold block">JazzCash Number</span>
                            <span className="font-sans font-bold tabular-nums tracking-normal text-white text-sm sm:text-base mt-0.5 block truncate select-all">
                              {paymentAccounts?.jazzcash?.number || '0300 0000000'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(paymentAccounts?.jazzcash?.number || '', 'jc')}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                              copiedField === 'jc'
                                ? 'bg-[#FFE600] text-black'
                                : 'bg-white/[0.08] hover:bg-[#FFE600] text-white hover:text-black'
                            }`}
                          >
                            {copiedField === 'jc' ? <><Check className="w-3 h-3 stroke-[3]" /><span>Copied</span></> : <><Copy className="w-3 h-3" /><span>Copy</span></>}
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-400 font-medium pt-0.5">
                        {paymentAccounts?.jazzcash?.instructions || 'Send payment via JazzCash mobile account and enter Transaction ID (TID) below.'}
                      </p>
                    </>
                  )}

                  {paymentMethod === 'bank' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                        <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Bank Name</span>
                            <span className="font-sans font-semibold text-white text-sm sm:text-base mt-0.5 block truncate">
                              {paymentAccounts?.bank?.bankName || 'Meezan Bank'}
                            </span>
                          </div>
                        </div>
                        <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold block">Account Title</span>
                            <span className="font-sans font-semibold text-white text-sm sm:text-base mt-0.5 block truncate">
                              {paymentAccounts?.bank?.accountTitle || 'YT Tools Store'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] uppercase tracking-wider text-[#FFE600] font-semibold block">Account / IBAN</span>
                          <span className="font-sans font-bold tabular-nums tracking-normal text-white text-sm sm:text-base mt-0.5 block truncate select-all">
                            {paymentAccounts?.bank?.iban || paymentAccounts?.bank?.accountNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(paymentAccounts?.bank?.iban || paymentAccounts?.bank?.accountNumber || '', 'iban')}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                            copiedField === 'iban'
                              ? 'bg-[#FFE600] text-black'
                              : 'bg-white/[0.08] hover:bg-[#FFE600] text-white hover:text-black'
                          }`}
                        >
                          {copiedField === 'iban' ? <><Check className="w-3 h-3 stroke-[3]" /><span>Copied</span></> : <><Copy className="w-3 h-3" /><span>Copy</span></>}
                        </button>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'binance' && (
                    <div className="p-3.5 min-h-[70px] rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-wider text-[#FFE600] font-semibold block">Binance Pay ID</span>
                        <span className="font-sans font-bold tabular-nums tracking-normal text-white text-sm sm:text-base mt-0.5 block truncate select-all">
                          {paymentAccounts?.binance?.payId}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(paymentAccounts?.binance?.payId || '', 'payid')}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                          copiedField === 'payid'
                            ? 'bg-[#FFE600] text-black'
                            : 'bg-white/[0.08] hover:bg-[#FFE600] text-white hover:text-black'
                        }`}
                      >
                        {copiedField === 'payid' ? <><Check className="w-3 h-3 stroke-[3]" /><span>Copied</span></> : <><Copy className="w-3 h-3" /><span>Copy</span></>}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 2: Transaction ID (TID) Input */}
              <div>
                <label className="block text-xs font-bold text-[#f0f0f0] mb-1">
                  Step 2: Transaction ID (TID) / Sender Info <span className="text-red-600 dark:text-red-400 font-black">* (Required)</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. EasyPaisa / JazzCash TID: 01928374652 or Sender Mobile Number"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-[#1A1A1A] border-2 border-white/10 focus:border-[#FFE600] dark:focus:border-[#FFE600] text-xs font-bold text-[#f0f0f0] placeholder-[#6b7280] dark:placeholder-zinc-400 focus:outline-none transition shadow-sm"
                />
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">
                  Send exact payment to account above and enter your Transaction ID (TID) from payment SMS or sender number.
                </p>
              </div>

              {/* Submit CTA */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 px-4 rounded-full bg-[#FFE600] hover:bg-[#E0CA00] text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-[#FFE600]/25 transition active:scale-98 disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Confirming Payment &amp; Placing Order...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 fill-current text-amber-300" />
                      <span>
                        {isSplit
                          ? splitStage === 'stage1_advance'
                            ? `Submit Advance Payment (Rs ${advanceAmountPKR.toLocaleString()}) →`
                            : `Submit Final Balance Payment (Rs ${balanceAmountPKR.toLocaleString()}) →`
                          : 'Confirm Payment & Submit Order'}
                      </span>
                    </>
                  )}
                </button>
                <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#111827] dark:text-zinc-300 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Secure SSL transaction with 100% genuine replacement warranty</span>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>

      <Footer />
      <FloatingWhatsApp />
    </main>
  );
}
