'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Pipette, Wand2 } from 'lucide-react';
import { getImageBgContainerProps, isValidHexColor, toSixDigitHex } from '@/lib/imageBg';

interface ChromaKeyControlProps {
  imageUrl?: string;
  imageScale: number;
  imageFit: 'cover' | 'contain';
  imageBg: string;
  onChangeImageBg: (nextBg: string) => void;
}

type EyeDropperWindow = Window & {
  EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
};

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

interface ColorBucket {
  count: number;
  sumR: number;
  sumG: number;
  sumB: number;
}

function addSample(buckets: Map<string, ColorBucket>, r: number, g: number, b: number, step: number) {
  const qr = Math.floor(r / step) * step;
  const qg = Math.floor(g / step) * step;
  const qb = Math.floor(b / step) * step;
  const key = `${qr},${qg},${qb}`;
  const existing = buckets.get(key);
  if (existing) {
    existing.count += 1;
    existing.sumR += r;
    existing.sumG += g;
    existing.sumB += b;
  } else {
    buckets.set(key, { count: 1, sumR: r, sumG: g, sumB: b });
  }
}

function analyzeCanvasColors(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { edgeColor: string | null; palette: string[] } {
  const { data } = ctx.getImageData(0, 0, w, h);
  const edgeBuckets = new Map<string, ColorBucket>();
  const allBuckets = new Map<string, ColorBucket>();

  const inset = w >= 12 && h >= 12 ? 2 : 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];
      if (a < 200) continue;

      const isBorder =
        x === inset || x === w - 1 - inset || y === inset || y === h - 1 - inset;
      if (isBorder) {
        addSample(edgeBuckets, r, g, b, 12);
      }

      if (x % 2 === 0 && y % 2 === 0) {
        addSample(allBuckets, r, g, b, 24);
      }
    }
  }

  let edgeRgb: [number, number, number] | null = null;
  let edgeColor: string | null = null;

  if (edgeBuckets.size > 0) {
    const topEdge = Array.from(edgeBuckets.values()).sort((a, b) => b.count - a.count)[0];
    edgeRgb = [
      topEdge.sumR / topEdge.count,
      topEdge.sumG / topEdge.count,
      topEdge.sumB / topEdge.count,
    ];
    edgeColor = rgbToHex(edgeRgb[0], edgeRgb[1], edgeRgb[2]);
  }

  const sortedAll = Array.from(allBuckets.values()).sort((a, b) => b.count - a.count);
  const paletteRgb: Array<[number, number, number]> = [];
  const palette: string[] = [];

  if (edgeRgb && edgeColor) {
    paletteRgb.push(edgeRgb);
    palette.push(edgeColor);
  }

  for (const bucket of sortedAll) {
    if (palette.length >= 6) break;
    const avg: [number, number, number] = [
      bucket.sumR / bucket.count,
      bucket.sumG / bucket.count,
      bucket.sumB / bucket.count,
    ];
    const isDuplicate = paletteRgb.some((existing) => colorDistance(existing, avg) < 36);
    if (!isDuplicate) {
      paletteRgb.push(avg);
      palette.push(rgbToHex(avg[0], avg[1], avg[2]));
    }
  }

  if (!edgeColor && palette.length > 0) {
    edgeColor = palette[0];
  }

  return { edgeColor, palette };
}

export default function ChromaKeyControl({
  imageUrl,
  imageScale,
  imageFit,
  imageBg,
  onChangeImageBg,
}: ChromaKeyControlProps) {
  const isCustomActive = isValidHexColor(imageBg);
  const [lastCustomColor, setLastCustomColor] = useState<string>(() =>
    isValidHexColor(imageBg) ? toSixDigitHex(imageBg) : '#0F172A'
  );
  const [hexInput, setHexInput] = useState<string>(() =>
    isValidHexColor(imageBg) ? toSixDigitHex(imageBg) : '#0F172A'
  );
  const [hasUserPickedCustom, setHasUserPickedCustom] = useState<boolean>(() =>
    isValidHexColor(imageBg)
  );

  const [detectedEdgeColor, setDetectedEdgeColor] = useState<string | null>(null);
  const [detectedPalette, setDetectedPalette] = useState<string[]>([]);
  const [canvasReady, setCanvasReady] = useState(false);
  const [isPickingOnPreview, setIsPickingOnPreview] = useState(false);
  const [chromaStatus, setChromaStatus] = useState<string>('');
  const [supportsNativeEyeDropper, setSupportsNativeEyeDropper] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'EyeDropper' in window) {
      setSupportsNativeEyeDropper(true);
    }
  }, []);

  // Sync hex input when external imageBg changes
  useEffect(() => {
    if (isValidHexColor(imageBg)) {
      const normalized = toSixDigitHex(imageBg);
      setLastCustomColor(normalized);
      setHexInput(normalized);
    }
  }, [imageBg]);

  // Analyze primary image on offscreen canvas for Auto-Match & Detected Palette
  useEffect(() => {
    setCanvasReady(false);
    setDetectedEdgeColor(null);
    setDetectedPalette([]);
    setIsPickingOnPreview(false);
    setChromaStatus('');

    if (!imageUrl || typeof document === 'undefined') return;

    let cancelled = false;
    const img = new Image();
    if (!imageUrl.startsWith('data:') && !imageUrl.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      if (cancelled) return;
      try {
        const maxDim = 96;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || maxDim) * scale));
        const h = Math.max(1, Math.round((img.naturalHeight || maxDim) * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, w, h);
        const { edgeColor, palette } = analyzeCanvasColors(ctx, w, h);

        canvasRef.current = canvas;
        setCanvasReady(true);
        setDetectedEdgeColor(edgeColor);
        setDetectedPalette(palette);
      } catch {
        // External image lacks CORS headers — native EyeDropper & manual picker still work
        canvasRef.current = null;
        setCanvasReady(false);
      }
    };

    img.onerror = () => {
      if (!cancelled) {
        canvasRef.current = null;
        setCanvasReady(false);
      }
    };

    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  const applyCustomColor = (hex: string, message?: string) => {
    const clean = toSixDigitHex(hex);
    setHasUserPickedCustom(true);
    setLastCustomColor(clean);
    setHexInput(clean);
    onChangeImageBg(clean);
    if (message) setChromaStatus(message);
  };

  const handleSelectChromaMode = () => {
    if (!hasUserPickedCustom && detectedEdgeColor) {
      applyCustomColor(detectedEdgeColor, `Auto-matched logo edge color ${detectedEdgeColor}`);
    } else {
      onChangeImageBg(lastCustomColor);
    }
  };

  const handleNativeEyeDropper = async () => {
    const eyeDropperCtor = (window as EyeDropperWindow).EyeDropper;
    if (!eyeDropperCtor) {
      if (canvasReady) {
        setIsPickingOnPreview(true);
        setChromaStatus('Click anywhere on the preview image below to pick a color.');
      } else {
        setChromaStatus('Use the color picker or hex box to match your logo color.');
      }
      return;
    }

    try {
      setChromaStatus('Click any part of your logo to match its color (Esc to cancel)...');
      const eyeDropper = new eyeDropperCtor();
      const result = await eyeDropper.open();
      if (result?.sRGBHex) {
        applyCustomColor(result.sRGBHex, `Picked ${result.sRGBHex.toUpperCase()} via Eyedropper!`);
      }
    } catch {
      // User pressed Esc or cancelled
      setChromaStatus('');
    }
  };

  const handleAutoMatch = () => {
    if (detectedEdgeColor) {
      applyCustomColor(detectedEdgeColor, `Matched outer logo color: ${detectedEdgeColor}`);
    } else {
      setChromaStatus(
        supportsNativeEyeDropper
          ? 'External URL blocks auto-scan — click Eyedropper and click on your logo!'
          : 'External URL blocks auto-scan — use the Color Picker or Hex code.'
      );
    }
  };

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPickingOnPreview || !canvasReady) return;
    const imgEl = previewImgRef.current;
    const canvas = canvasRef.current;
    if (!imgEl || !canvas) return;

    const rect = imgEl.getBoundingClientRect();
    const natW = imgEl.naturalWidth;
    const natH = imgEl.naturalHeight;
    if (!natW || !natH || !rect.width || !rect.height) return;

    const computed = window.getComputedStyle(imgEl);
    const scaleFactor = imageScale < 100 ? imageScale / 100 : 1;
    const padLeft = parseFloat(computed.paddingLeft || '0') * scaleFactor;
    const padRight = parseFloat(computed.paddingRight || '0') * scaleFactor;
    const padTop = parseFloat(computed.paddingTop || '0') * scaleFactor;
    const padBottom = parseFloat(computed.paddingBottom || '0') * scaleFactor;

    const contentW = rect.width - padLeft - padRight;
    const contentH = rect.height - padTop - padBottom;
    const contentLeft = rect.left + padLeft;
    const contentTop = rect.top + padTop;

    const ratio =
      imageFit === 'contain'
        ? Math.min(contentW / natW, contentH / natH)
        : Math.max(contentW / natW, contentH / natH);

    const renderedW = natW * ratio;
    const renderedH = natH * ratio;
    const imgLeft = contentLeft + (contentW - renderedW) / 2;
    const imgTop = contentTop + (contentH - renderedH) / 2;

    const relX = (e.clientX - imgLeft) / renderedW;
    const relY = (e.clientY - imgTop) / renderedH;
    if (relX < 0 || relX > 1 || relY < 0 || relY > 1) return;

    const px = Math.min(canvas.width - 1, Math.max(0, Math.floor(relX * canvas.width)));
    const py = Math.min(canvas.height - 1, Math.max(0, Math.floor(relY * canvas.height)));
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const pixel = ctx.getImageData(px, py, 1, 1).data;
    if (pixel[3] < 20) {
      setChromaStatus('That pixel is transparent — try clicking directly on the colored part.');
      return;
    }

    const pickedHex = rgbToHex(pixel[0], pixel[1], pixel[2]);
    setIsPickingOnPreview(false);
    applyCustomColor(pickedHex, `Sampled ${pickedHex} directly from logo!`);
  };

  const bgConfig = getImageBgContainerProps(imageBg, 'bg-black/80');
  const activeModeLabel =
    imageBg === 'white'
      ? 'White Background'
      : imageBg === 'dark'
      ? 'Dark Background'
      : imageBg === 'blur'
      ? 'Ambient Soft Blur'
      : `Chroma Key (${toSixDigitHex(imageBg)})`;

  return (
    <>
      {/* Background Color Selector for Zoom Out */}
      <div className="pt-2">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-bold text-zinc-300">
            Image Side Background (Jab Zoom Out Ho)
          </label>
          <span className="text-[10px] text-zinc-400 flex items-center gap-1.5">
            {isCustomActive && (
              <span
                className="inline-block w-2.5 h-2.5 rounded-full border border-white/30"
                style={{ backgroundColor: toSixDigitHex(imageBg) }}
              />
            )}
            {activeModeLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'White (Clean White)', value: 'white', desc: 'CapCut, Netflix, ChatGPT' },
            { label: 'Dark (Black)', value: 'dark', desc: 'Grok, Black Logos' },
            { label: 'Ambient Blur', value: 'blur', desc: 'VidIQ, Nexlev Gradients' },
          ].map((opt) => {
            const isSelected = (imageBg || 'white') === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setIsPickingOnPreview(false);
                  onChangeImageBg(opt.value);
                }}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition border flex flex-col items-center justify-center gap-0.5 text-center cursor-pointer ${
                  isSelected
                    ? 'bg-[#FF5500] text-white border-[#FF5500] shadow-md shadow-orange-500/20'
                    : 'bg-black border-[#222228] text-zinc-400 hover:text-white hover:border-[#33333F]'
                }`}
              >
                <span>{opt.label}</span>
                <span className={`text-[9px] ${isSelected ? 'text-white/80' : 'text-zinc-500'}`}>
                  {opt.desc}
                </span>
              </button>
            );
          })}

          {/* 4th Option: Chroma Key / Custom Color Match */}
          <button
            type="button"
            onClick={handleSelectChromaMode}
            className={`py-2 px-2.5 rounded-xl text-xs font-semibold transition border flex flex-col items-center justify-center gap-0.5 text-center cursor-pointer ${
              isCustomActive
                ? 'bg-[#FF5500] text-white border-[#FF5500] shadow-md shadow-orange-500/20'
                : 'bg-black border-[#222228] text-zinc-400 hover:text-white hover:border-[#33333F]'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <span
                className="w-3 h-3 rounded-full border border-white/40 shrink-0"
                style={{
                  backgroundColor: isCustomActive
                    ? toSixDigitHex(imageBg)
                    : detectedEdgeColor || lastCustomColor,
                }}
              />
              <span>Chroma Key</span>
            </span>
            <span className={`text-[9px] ${isCustomActive ? 'text-white/80' : 'text-zinc-500'}`}>
              Match Logo Color
            </span>
          </button>
        </div>

        {/* Chroma Key Tools Panel */}
        {isCustomActive && (
          <div className="mt-2.5 p-3 rounded-xl bg-black/70 border border-[#2B2B38] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {/* Color Picker Swatch */}
                <label
                  className="relative flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#14141C] border border-[#2A2A36] hover:border-[#FF5500]/60 cursor-pointer transition"
                  title="Open Color Picker"
                >
                  <input
                    type="color"
                    value={toSixDigitHex(imageBg)}
                    onChange={(e) => applyCustomColor(e.target.value, '')}
                    className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                  />
                  <span className="text-[11px] font-bold text-zinc-200">Color</span>
                </label>

                {/* Hex Input */}
                <input
                  type="text"
                  value={hexInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHexInput(val);
                    if (isValidHexColor(val)) {
                      setHasUserPickedCustom(true);
                      setLastCustomColor(toSixDigitHex(val));
                      onChangeImageBg(toSixDigitHex(val));
                    }
                  }}
                  placeholder="#0F172A"
                  maxLength={9}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-[#14141C] border border-[#2A2A36] text-xs font-mono text-white uppercase focus:outline-none focus:border-[#FF5500]"
                />
              </div>

              {/* Action Buttons: Eyedropper, Click Preview, Auto-Match */}
              <div className="flex flex-wrap items-center gap-1.5">
                {supportsNativeEyeDropper && (
                  <button
                    type="button"
                    onClick={handleNativeEyeDropper}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FF5500]/15 hover:bg-[#FF5500]/25 text-[#FF7733] border border-[#FF5500]/40 text-[11px] font-bold transition cursor-pointer"
                    title="Pick any color from your logo or screen"
                  >
                    <Pipette className="w-3.5 h-3.5" />
                    <span>Eyedropper Pick</span>
                  </button>
                )}

                {canvasReady && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isPickingOnPreview;
                      setIsPickingOnPreview(next);
                      setChromaStatus(
                        next ? 'Click anywhere on the preview logo below to pick its color!' : ''
                      );
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer border ${
                      isPickingOnPreview
                        ? 'bg-emerald-500 text-black border-emerald-400'
                        : 'bg-[#14141C] hover:bg-[#1E1E2A] text-zinc-200 border-[#2A2A36]'
                    }`}
                    title="Click directly on the preview image to sample color"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>{isPickingOnPreview ? 'Click Preview...' : 'Pick on Preview'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAutoMatch}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#14141C] hover:bg-[#1E1E2A] text-zinc-200 border border-[#2A2A36] text-[11px] font-bold transition cursor-pointer"
                  title="Automatically match the outer edge color of the logo"
                >
                  <Wand2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Auto-Match BG</span>
                </button>
              </div>
            </div>

            {/* Detected Logo Palette Swatches */}
            {detectedPalette.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#1D1D26]">
                <span className="text-[10px] font-semibold text-zinc-400">
                  Logo Colors:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {detectedPalette.map((swatchHex) => {
                    const active = toSixDigitHex(imageBg) === swatchHex;
                    return (
                      <button
                        key={swatchHex}
                        type="button"
                        onClick={() =>
                          applyCustomColor(swatchHex, `Applied logo color ${swatchHex}`)
                        }
                        title={`Use ${swatchHex}`}
                        className={`w-6 h-6 rounded-full transition cursor-pointer border-2 ${
                          active
                            ? 'border-[#FF5500] scale-110 ring-2 ring-[#FF5500]/40'
                            : 'border-white/25 hover:scale-110 hover:border-white'
                        }`}
                        style={{ backgroundColor: swatchHex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {chromaStatus && (
              <p className="text-[11px] text-emerald-400 font-medium">{chromaStatus}</p>
            )}
          </div>
        )}
      </div>

      {/* Live Preview Card */}
      {imageUrl && (
        <div className="p-3.5 rounded-xl bg-black/60 border border-[#222228] flex flex-col sm:flex-row sm:items-center gap-4">
          <div
            onClick={handlePreviewClick}
            className={`relative w-44 aspect-[16/10] rounded-xl overflow-hidden ${bgConfig.className} border ${
              isPickingOnPreview
                ? 'border-emerald-400 ring-2 ring-emerald-500/40 cursor-crosshair'
                : 'border-[#282834]'
            } flex items-center justify-center shrink-0`}
            style={bgConfig.style}
            title={isPickingOnPreview ? 'Click anywhere on logo to pick color' : undefined}
          >
            {bgConfig.isBlur && (
              <img
                src={imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-60 scale-125 pointer-events-none"
              />
            )}
            <img
              ref={previewImgRef}
              src={imageUrl}
              alt="Live Preview"
              style={
                imageScale < 100
                  ? {
                      transform: `scale(${imageScale / 100})`,
                      transformOrigin: 'center center',
                    }
                  : undefined
              }
              className={`w-full h-full ${
                imageFit === 'contain' ? 'object-contain p-2' : 'object-cover'
              } transition-transform duration-200 relative z-10`}
            />
            {/* Standard bottom & top gradient shadow matching store cards */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none z-20" />
            {isPickingOnPreview && (
              <div className="absolute top-1.5 left-1.5 z-30 px-1.5 py-0.5 rounded bg-emerald-500 text-black text-[9px] font-black uppercase tracking-wide pointer-events-none">
                Click Logo
              </div>
            )}
          </div>

          <div className="text-xs text-zinc-300 space-y-1">
            <span className="font-bold block text-[11px] uppercase tracking-wider text-[#FF5500]">
              Live Card Thumbnail Preview
            </span>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              This preview shows exactly how this image will appear on the store card.
              {imageScale < 100 || imageFit === 'contain'
                ? ` Image is zoomed out to ${imageScale}% with ${
                    imageBg === 'white'
                      ? 'pure white'
                      : imageBg === 'dark'
                      ? 'black'
                      : imageBg === 'blur'
                      ? 'ambient blur'
                      : `custom chroma key (${toSixDigitHex(imageBg)})`
                  } side background.`
                : ' Image is in default edge-to-edge fill mode. Select Zoom Out (85% or 75%) above to reveal side background.'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
