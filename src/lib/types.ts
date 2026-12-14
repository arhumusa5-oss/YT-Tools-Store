export interface ProductVariant {
  id: string; // unique slug/id for URL, e.g. "shared", "private", "1b-tokens", etc.
  name: string; // e.g. "Shared", "Private", "1B Tokens"
  pricePKR: number;
  originalPricePKR?: number;
  priceUSD?: number;
  originalPriceUSD?: number;
  costPKR?: number;
  keyFeatures?: string[];
  shortDescription?: string;
  isDailyRate?: boolean;
  isSoldOut?: boolean;
  badge?: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  keyFeatures: string[];
  pricePKR: number;
  originalPricePKR: number;
  priceUSD: number;
  originalPriceUSD: number;
  costPKR?: number; // Default supplier / cost price
  vendorName?: string; // Preferred vendor / supplier name
  isDailyRate?: boolean; // When true, shows 'Daily Live Rate' badge & 'Check Today's Rate on WhatsApp' button
  isSoldOut: boolean;
  allowQuantity?: boolean;
  badge: 'HOT' | 'BEST SELLER' | 'SALE' | 'INSTANT' | 'TRENDING' | 'POPULAR' | '';
  buttonText?: string;
  deliveryType: string;
  deliveryNotes: string;
  images: string[];
  rating: number;
  reviewsCount: number;
  createdAt: string;
  updatedAt: string;
  variants?: ProductVariant[]; // Multiple account types/tiers switcher
  imageScale?: number; // e.g. 100 (default), 85, 75, 70
  imageFit?: 'cover' | 'contain'; // 'cover' (default) or 'contain'
  imageBg?: 'white' | 'dark' | 'blur' | (string & {}); // 'white' (default), 'dark', 'blur', or hex color (e.g. '#0F172A')
  isTrending?: boolean; // Featured in Homepage Trending Section
}

export interface OrderItem {
  productId: string;
  title: string;
  pricePKR: number;
  priceUSD: number;
  quantity: number;
  image: string;
  variantId?: string;
  variantName?: string;
}

export interface InvoiceCustomField {
  id: string;
  label: string;
  type?: 'text' | 'url' | 'textarea';
  required: boolean;
  value?: string;
}

export interface InvoiceInstructionNote {
  id: string;
  note: string;
  copyableBoxes?: string[];
}

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  customerWhatsApp: string;
  channelOrDeliveryNote: string;
  items: OrderItem[];
  totalPKR: number;
  totalUSD: number;
  currency: 'PKR' | 'USD';
  paymentMethod: 'easypaisa' | 'jazzcash' | 'bank' | 'binance' | 'whatsapp';
  transactionId: string;
  paymentProofUrl?: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  adminNotes?: string;
  isDirectInvoice?: boolean;
  paymentStatus?: 'unpaid' | 'paid';
  createdAt: string;

  // Custom Invoice Fields requested from customer & Admin copyable instructions
  customFields?: InvoiceCustomField[];
  instructionNotes?: InvoiceInstructionNote[];

  // Order Financial Accounting Fields
  costPKR?: number; // Cost of goods / supplier cost
  profitPKR?: number; // Net profit (totalPKR - costPKR)
  vendorName?: string; // Supplier / Vendor name
  vendorPaymentStatus?: 'paid' | 'unpaid'; // Whether admin paid the vendor
  vendorNotes?: string;

  // Subscription Expiry & Renewal Tracking Fields
  subscriptionDurationDays?: number; // e.g. 30, 90, 365
  subscriptionExpiryDate?: string; // YYYY-MM-DD
  renewalStatus?: 'active' | 'expiring_soon' | 'expired' | 'renewed';
  renewalNotes?: string;
  lastRenewalEmailSentAt?: string; // ISO date string when renewal reminder email was sent
  lastRenewalEmailType?: 'renewal' | 'checkin' | 'yt_journey' | 'restock' | string;

  // Dynamic Split / Partial Payment (Advance + Delivery Balance)
  isSplitPayment?: boolean;
  advanceAmountPKR?: number;
  balanceAmountPKR?: number;
  advancePaidPKR?: number;
  balancePaidPKR?: number;
  advanceTID?: string;
  advanceProofUrl?: string;
  advancePaymentMethod?: string;
  balanceTID?: string;
  balanceProofUrl?: string;
  balancePaymentMethod?: string;
  splitPaymentStatus?: 'pending_advance' | 'advance_paid' | 'pending_balance' | 'fully_paid';
}

export interface Review {
  id: string;
  customerName: string;
  productTitle: string;
  rating: number; // 1 to 5
  comment: string;
  imageUrl?: string;
  isVerifiedPurchase: boolean;
  date: string;
  createdAt: string;
  status?: 'pending' | 'approved' | 'rejected';
}

export interface AdminNote {
  id: string;
  title: string;
  content: string;
  orderRef?: string;
  tag: 'payment_pending' | 'urgent' | 'followup' | 'supplier' | 'general';
  pinned?: boolean;
  done?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  announcementText: string;
  announcementEnabled: boolean;
  whatsappNumber: string;
  supportEmail: string;
  adminPin: string;
  currencyRateUSDToPKR: number;
  nextOrderNumber?: number;
  showReviewsSection?: boolean;
  adminNotes?: AdminNote[];
  paymentAccounts: {
    easypaisa: {
      enabled?: boolean;
      title: string;
      number: string;
      instructions: string;
    };
    jazzcash: {
      enabled?: boolean;
      title: string;
      number: string;
      instructions: string;
    };
    bank: {
      enabled?: boolean;
      bankName: string;
      accountTitle: string;
      accountNumber: string;
      iban: string;
      raastId: string;
      instructions?: string;
    };
    binance: {
      enabled?: boolean;
      payId: string;
      usdtTrc20: string;
      instructions?: string;
    };
  };
  emailAlerts?: {
    enabled?: boolean;
    recipientEmail?: string;
    notifyOnOrder?: boolean;
    notifyOnAddToCart?: boolean;
    service?: 'gmail' | 'resend' | string;
    gmailUser?: string;
    gmailAppPassword?: string;
    resendApiKey?: string;
  };
  googleSheetsSync?: {
    enabled?: boolean;
    webhookUrl?: string;
    lastSyncedAt?: string;
  };
  whatsappBot?: {
    enabled?: boolean;
    gatewayUrl?: string;
    notifyOnNewOrder?: boolean;
    notifyOnCompleted?: boolean;
  };
  trendingSection?: {
    enabled?: boolean;
    title?: string;
    subtitle?: string;
    badgeText?: string;
    productIds?: string[];
  };
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
  description?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  whatsappNumber: string;
  passwordHash: string;
  cart?: OrderItem[];
  resetToken?: string;
  resetTokenExpiry?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  whatsappNumber: string;
  cart?: OrderItem[];
  token?: string;
}
