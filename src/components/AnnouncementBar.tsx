'use client';

import React, { useState } from 'react';
import { useCart } from '@/context/CartContext';
import { X } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';

function AnnouncementBar() {
  const { settings } = useCart();
  const [closed, setClosed] = useState(false);

  if (closed || !settings?.announcementEnabled || !settings?.announcementText) {
    return null;
  }

  const phone = (settings.whatsappNumber || '+92 314 0796993').replace(/[^0-9]/g, '');

  return (
    <div
      className="relative text-black text-[11px] sm:text-xs py-2 px-3 sm:px-4 pr-10 border-b border-black/15 z-50"
      style={{ background: 'linear-gradient(90deg, #FFE600, #E0CA00)' }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
        <span className="flex h-1.5 w-1.5 rounded-full bg-black animate-ping hidden sm:inline-block shrink-0" />
        <span className="font-display font-bold tracking-tight text-black leading-tight">
          {settings.announcementText}
        </span>
        <a
          href={`https://wa.me/${phone}?text=Hi%20YT%20Tools%20Store%2C%20I%20have%20an%20inquiry.`}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden md:inline-flex ml-2 px-3 py-0.5 rounded-full bg-black/90 hover:bg-black text-[#FFE600] font-bold items-center gap-1.5 transition-all text-[11px] hover:scale-105 shadow-sm shrink-0"
        >
          <WhatsAppIcon className="w-3 h-3 fill-current text-[#25d366]" />
          <span>Chat on WhatsApp</span>
        </a>
      </div>
      <button
        type="button"
        onClick={() => setClosed(true)}
        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 text-black/75 hover:text-black p-1 rounded-full hover:bg-black/10 transition cursor-pointer"
        aria-label="Close Announcement"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default React.memo(AnnouncementBar);
