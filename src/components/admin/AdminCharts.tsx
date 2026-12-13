'use client';

import React, { useMemo, useState } from 'react';

export interface ChartPoint {
  label: string;
  subLabel?: string;
  primary: number;
  secondary?: number;
}

interface SplineAreaChartProps {
  data: ChartPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryPrefix?: string;
  secondaryPrefix?: string;
  height?: number;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function SplineAreaChart({
  data,
  primaryLabel,
  secondaryLabel,
  primaryPrefix = '',
  secondaryPrefix = '',
  height = 230,
}: SplineAreaChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const padX = 24;
  const padTop = 20;
  const padBottom = 32;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const { primaryPts, secondaryPts, maxVal } = useMemo(() => {
    const safeData = data.length > 0 ? data : [{ label: 'No data', primary: 0, secondary: 0 }];
    const maxV = Math.max(
      1,
      ...safeData.map((d) => Math.max(d.primary || 0, d.secondary || 0))
    );
    const step = safeData.length > 1 ? innerW / (safeData.length - 1) : 0;

    const pPts = safeData.map((d, i) => ({
      x: safeData.length > 1 ? padX + i * step : padX + innerW / 2,
      y: padTop + innerH - ((d.primary || 0) / maxV) * innerH,
    }));

    const sPts = safeData.map((d, i) => ({
      x: safeData.length > 1 ? padX + i * step : padX + innerW / 2,
      y: padTop + innerH - (((d.secondary || 0) / maxV) * innerH),
    }));

    return { primaryPts: pPts, secondaryPts: sPts, maxVal: maxV };
  }, [data, innerW, innerH]);

  const primaryLine = buildSmoothPath(primaryPts);
  const primaryArea =
    primaryPts.length > 0
      ? `${primaryLine} L ${primaryPts[primaryPts.length - 1].x} ${padTop + innerH} L ${primaryPts[0].x} ${padTop + innerH} Z`
      : '';

  const secondaryLine = secondaryLabel ? buildSmoothPath(secondaryPts) : '';
  const activePoint = hoverIdx !== null && data[hoverIdx] ? data[hoverIdx] : null;
  const activeCoord = hoverIdx !== null && primaryPts[hoverIdx] ? primaryPts[hoverIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="ccYellowArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE600" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FFE600" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = padTop + innerH * (1 - ratio);
          return (
            <g key={idx}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="4 4"
              />
              {ratio > 0 && (
                <text
                  x={padX}
                  y={y - 4}
                  fill="rgba(255,255,255,0.3)"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {primaryPrefix}
                  {Math.round(maxVal * ratio).toLocaleString()}
                </text>
              )}
            </g>
          );
        })}

        {/* Primary Area + Curve */}
        {primaryArea && <path d={primaryArea} fill="url(#ccYellowArea)" />}
        {primaryLine && (
          <path
            d={primaryLine}
            fill="none"
            stroke="#FFE600"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}

        {/* Secondary Curve */}
        {secondaryLine && (
          <path
            d={secondaryLine}
            fill="none"
            stroke="#22D3EE"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="5 3"
          />
        )}

        {/* Interactive Hover Crosshair & Points */}
        {activeCoord && (
          <g>
            <line
              x1={activeCoord.x}
              y1={padTop}
              x2={activeCoord.x}
              y2={padTop + innerH}
              stroke="rgba(255,230,0,0.35)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <circle
              cx={activeCoord.x}
              cy={activeCoord.y}
              r="6"
              fill="#FFE600"
              stroke="#080808"
              strokeWidth="2.5"
            />
            {secondaryLabel && hoverIdx !== null && secondaryPts[hoverIdx] && (
              <circle
                cx={secondaryPts[hoverIdx].x}
                cy={secondaryPts[hoverIdx].y}
                r="5"
                fill="#22D3EE"
                stroke="#080808"
                strokeWidth="2"
              />
            )}
          </g>
        )}

        {/* X-Axis Labels (sampled cleanly) */}
        {data.map((d, i) => {
          const step = data.length > 10 ? Math.ceil(data.length / 8) : 1;
          if (i % step !== 0 && i !== data.length - 1) return null;
          const pt = primaryPts[i];
          if (!pt) return null;
          return (
            <text
              key={i}
              x={pt.x}
              y={height - 8}
              textAnchor="middle"
              fill="rgba(255,255,255,0.45)"
              fontSize="10"
              fontFamily="monospace"
            >
              {d.label}
            </text>
          );
        })}

        {/* Invisible hover hit zones */}
        {primaryPts.map((pt, i) => {
          const colW = data.length > 1 ? innerW / data.length : innerW;
          return (
            <rect
              key={i}
              x={pt.x - colW / 2}
              y={padTop}
              width={Math.max(colW, 12)}
              height={innerH}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {/* Floating Tooltip */}
      {activePoint && activeCoord && (
        <div
          className="absolute top-2 z-20 px-3 py-2 rounded-2xl bg-[#161616]/95 border border-white/15 shadow-2xl text-xs pointer-events-none backdrop-blur-md"
          style={{
            left: `${Math.min(Math.max((activeCoord.x / width) * 100, 12), 78)}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="font-bold text-white text-[11px] mb-1">
            {activePoint.subLabel || activePoint.label}
          </div>
          <div className="flex items-center gap-2 text-[#FFE600] font-mono font-bold">
            <span className="w-2 h-2 rounded-full bg-[#FFE600]" />
            <span>
              {primaryLabel}: {primaryPrefix}
              {activePoint.primary.toLocaleString()}
            </span>
          </div>
          {secondaryLabel && activePoint.secondary !== undefined && (
            <div className="flex items-center gap-2 text-cyan-400 font-mono font-bold mt-0.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span>
                {secondaryLabel}: {secondaryPrefix}
                {activePoint.secondary.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function DonutRingChart({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: DonutSlice[];
  centerValue: string | number;
  centerLabel: string;
}) {
  const total = Math.max(
    1,
    slices.reduce((sum, s) => sum + s.value, 0)
  );
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="14"
          />
          {slices.map((slice, idx) => {
            if (slice.value <= 0) return null;
            const dash = (slice.value / total) * circumference;
            const currentOffset = offset;
            offset += dash;
            return (
              <circle
                key={idx}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={-currentOffset}
                strokeLinecap="round"
                className="transition-all duration-700"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-2xl font-extrabold text-white">{centerValue}</span>
          <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">{centerLabel}</span>
        </div>
      </div>

      <div className="w-full grid grid-cols-2 gap-2">
        {slices.map((s, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between px-3 py-1.5 rounded-full bg-[#161616] border border-white/[0.06] text-[11px]"
          >
            <span className="flex items-center gap-1.5 text-zinc-300 font-semibold truncate">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="font-mono font-bold text-white ml-1">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
