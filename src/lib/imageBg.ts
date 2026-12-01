import type { CSSProperties } from 'react';

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;

export function isValidHexColor(value?: string | null): value is string {
  if (!value || typeof value !== 'string') return false;
  return HEX_COLOR_REGEX.test(value.trim());
}

/**
 * Normalizes a 3-digit or 6-digit hex color to uppercase #RRGGBB for <input type="color"> compatibility.
 */
export function toSixDigitHex(hex: string): string {
  const trimmed = hex.trim();
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^#[0-9A-Fa-f]{6}/.test(trimmed)) {
    return trimmed.slice(0, 7).toUpperCase();
  }
  return '#0F172A';
}

export function normalizeImageBg(value?: string | null): string {
  if (!value || typeof value !== 'string') return 'white';
  const trimmed = value.trim();
  if (trimmed === 'white' || trimmed === 'dark' || trimmed === 'blur') {
    return trimmed;
  }
  if (isValidHexColor(trimmed)) {
    return trimmed;
  }
  return 'white';
}

export interface ImageBgContainerConfig {
  className: string;
  style?: CSSProperties;
  isBlur: boolean;
  isCustomColor: boolean;
}

export function getImageBgContainerProps(
  imageBg?: string | null,
  blurClassName = 'bg-black/60'
): ImageBgContainerConfig {
  if (imageBg === 'dark') {
    return { className: 'bg-black', isBlur: false, isCustomColor: false };
  }
  if (imageBg === 'blur') {
    return { className: blurClassName, isBlur: true, isCustomColor: false };
  }
  if (isValidHexColor(imageBg)) {
    return {
      className: '',
      style: { backgroundColor: imageBg.trim() },
      isBlur: false,
      isCustomColor: true,
    };
  }
  return { className: 'bg-white', isBlur: false, isCustomColor: false };
}
