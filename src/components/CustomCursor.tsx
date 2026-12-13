'use client';

import React, { useEffect, useRef, useState } from 'react';

type CursorVariant = 'default' | 'pointer' | 'text';

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const [variant, setVariant] = useState<CursorVariant>('default');
  const [clicking, setClicking] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const variantRef = useRef<CursorVariant>('default');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    setEnabled(true);
    document.documentElement.classList.add('cc-mac-cursor-active');

    let targetX = -200;
    let targetY = -200;
    let currentX = -200;
    let currentY = -200;
    let haloX = -200;
    let haloY = -200;
    let visible = false;
    let rafId = 0;

    const show = () => {
      if (!visible) {
        visible = true;
        if (cursorRef.current) cursorRef.current.style.opacity = '1';
        if (haloRef.current) haloRef.current.style.opacity = '1';
      }
    };

    const hide = () => {
      visible = false;
      if (cursorRef.current) cursorRef.current.style.opacity = '0';
      if (haloRef.current) haloRef.current.style.opacity = '0';
    };

    const onMouseMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;

      if (!visible) {
        currentX = targetX;
        currentY = targetY;
        haloX = targetX;
        haloY = targetY;
        show();
      }

      const target = e.target as HTMLElement | null;
      let nextVariant: CursorVariant = 'default';

      if (target) {
        const isTextInput = Boolean(
          target.closest(
            'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]), textarea, [contenteditable="true"]'
          )
        );
        const isInteractive = Boolean(
          target.closest(
            'a, button, select, label[for], [role="button"], .cursor-pointer, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"]'
          )
        );
        if (isTextInput) {
          nextVariant = 'text';
        } else if (isInteractive) {
          nextVariant = 'pointer';
        }
      }

      if (nextVariant !== variantRef.current) {
        variantRef.current = nextVariant;
        setVariant(nextVariant);
      }
    };

    const onMouseDown = () => setClicking(true);
    const onMouseUp = () => setClicking(false);

    const tick = () => {
      // Smooth macOS-like glide interpolation
      currentX += (targetX - currentX) * 0.48;
      currentY += (targetY - currentY) * 0.48;
      haloX += (targetX - haloX) * 0.16;
      haloY += (targetY - haloY) * 0.16;

      if (cursorRef.current) {
        const offsetX =
          variantRef.current === 'pointer' ? -7 : variantRef.current === 'text' ? -8 : -3;
        const offsetY =
          variantRef.current === 'pointer' ? -2 : variantRef.current === 'text' ? -10 : -2;
        cursorRef.current.style.transform = `translate3d(${currentX + offsetX}px, ${currentY + offsetY}px, 0)`;
      }

      if (haloRef.current) {
        haloRef.current.style.transform = `translate3d(${haloX - 18}px, ${haloY - 18}px, 0)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });
    window.addEventListener('mouseup', onMouseUp, { passive: true });
    document.addEventListener('mouseleave', hide);
    window.addEventListener('blur', hide);

    rafId = requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove('cc-mac-cursor-active');
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', hide);
      window.removeEventListener('blur', hide);
      cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      {/* Subtle smooth Pure Yellow trailing halo */}
      <div
        ref={haloRef}
        aria-hidden="true"
        className={`fixed top-0 left-0 w-9 h-9 rounded-full pointer-events-none z-[99997] opacity-0 transition-[width,height,background-color,border-color,opacity] duration-200 ${
          variant === 'pointer'
            ? 'bg-[#FFE600]/15 border border-[#FFE600]/55 scale-125'
            : 'bg-white/[0.04] border border-white/10 scale-90'
        }`}
        style={{ willChange: 'transform' }}
      />

      {/* Crisp macOS Pointer SVG */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="fixed top-0 left-0 pointer-events-none z-[99999] opacity-0"
        style={{ willChange: 'transform', transition: 'opacity 140ms ease' }}
      >
        <div
          className="transition-transform duration-100 ease-out"
          style={{
            transform: clicking
              ? 'scale(0.86)'
              : variant === 'pointer'
              ? 'scale(1.06)'
              : 'scale(1)',
            transformOrigin: 'top left',
            filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.55))',
          }}
        >
          {variant === 'default' && (
            <svg width="24" height="26" viewBox="0 0 24 26" fill="none">
              <path
                d="M3.5 2.2L3.5 20.6L8.2 16.1L11.5 23.2L14.2 21.9L10.9 14.8L17.4 14.8L3.5 2.2Z"
                fill="#0A0A0A"
                stroke="#FFFFFF"
                strokeWidth="1.65"
                strokeLinejoin="round"
              />
            </svg>
          )}

          {variant === 'pointer' && (
            <svg width="25" height="27" viewBox="0 0 25 27" fill="none">
              <path
                d="M9.2 2.5C9.2 1.67 9.87 1 10.7 1C11.53 1 12.2 1.67 12.2 2.5V10.6C12.55 10.35 13 10.2 13.5 10.2C14.3 10.2 14.98 10.68 15.27 11.37C15.6 11.14 16.01 11 16.45 11C17.32 11 18.05 11.56 18.31 12.34C18.63 12.12 19.02 12 19.45 12C20.58 12 21.5 12.92 21.5 14.05V18.2C21.5 21.96 18.46 25 14.7 25H12.3C9.92 25 7.72 23.72 6.53 21.65L3.65 16.65C3.2 15.87 3.47 14.87 4.25 14.42C4.95 14.02 5.83 14.19 6.32 14.81L9.2 18.1V2.5Z"
                fill="#FFFFFF"
                stroke="#0A0A0A"
                strokeWidth="1.65"
                strokeLinejoin="round"
              />
            </svg>
          )}

          {variant === 'text' && (
            <svg width="16" height="22" viewBox="0 0 16 22" fill="none">
              <path
                d="M4 2.5H12M4 19.5H12M8 2.5V19.5"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M4.5 2.5H11.5M4.5 19.5H11.5M8 2.5V19.5"
                stroke="#0A0A0A"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>
      </div>
    </>
  );
}
