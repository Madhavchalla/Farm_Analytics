import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Custom SVG Paddy Stalk Growth Meter replacing standard linear progress bars.
 * Grows upward smoothly and fills golden grain droplets proportional to Yield/Acre efficiency.
 */
export default function PaddyGrowthMeter({
  valuePerAcre,
  maxBenchmark = 40,
  unitLabel = 'Bags / Acre',
  shortUnit = 'B/Ac',
  secondaryText = '',
  label = 'Yield Efficiency',
}) {
  const val = Number(valuePerAcre) || 0;
  const ratio = Math.max(0, Math.min(1, val / maxBenchmark));
  const pct = Math.round(ratio * 100);
  const svgRef = useRef(null);
  const stemRef = useRef(null);
  const grainsRef = useRef([]);
  const barFillRef = useRef(null);

  const totalGrains = 10;
  const filledGrains = Math.round(ratio * totalGrains);
  const midTarget = Math.round((maxBenchmark / 2) * 10) / 10;

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (stemRef.current) {
        gsap.fromTo(
          stemRef.current,
          { scaleY: 0 },
          {
            scaleY: Math.max(0.25, ratio),
            duration: 0.9,
            ease: 'power3.out',
            transformOrigin: 'bottom center',
          }
        );
      }

      if (barFillRef.current) {
        gsap.fromTo(
          barFillRef.current,
          { scaleX: 0 },
          {
            scaleX: ratio,
            duration: 0.9,
            ease: 'power3.out',
            transformOrigin: 'left center',
          }
        );
      }

      const activeGrains = grainsRef.current.slice(0, filledGrains).filter(Boolean);
      if (activeGrains.length) {
        gsap.fromTo(
          activeGrains,
          { scale: 0, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.45,
            stagger: 0.055,
            ease: 'back.out(1.7)',
            transformOrigin: 'center center',
          }
        );
      }
    }, svgRef);

    return () => ctx.revert();
  }, [ratio, filledGrains]);

  return (
    <div ref={svgRef} className="rounded-2xl bg-[#F8F7F2] border border-[#E5E2D9] p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
          {label}
        </span>
        <span className="text-xs font-bold text-[#1B5E20] bg-[#E8F5E9] px-2.5 py-0.5 rounded-full border border-[#C8E6C9]">
          {pct}% of {maxBenchmark} {shortUnit} target
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Vertical Growing Stalk SVG */}
        <svg
          viewBox="0 0 64 76"
          className="w-12 h-14 shrink-0"
          role="img"
          aria-label={`Crop growth meter at ${pct}% efficiency`}
        >
          {/* Soil Mound */}
          <ellipse cx="32" cy="70" rx="22" ry="5" fill="#D6CBB5" />
          {/* Target Guide Stalk (ghost) */}
          <path
            d="M32,68 Q31,38 35,12"
            stroke="#D9D4C5"
            strokeWidth="2.5"
            strokeDasharray="3 3"
            fill="none"
          />
          {/* Animated Growing Stalk */}
          <g ref={stemRef}>
            <path
              d="M32,68 Q30,42 35,13"
              stroke="#2E7D32"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
            />
            {/* Leaves */}
            <path d="M31,52 Q16,42 12,48 Q20,52 31,55 Z" fill="#2E7D32" />
            <path d="M32,42 Q48,32 52,38 Q44,42 32,45 Z" fill="#1B5E20" />
            {/* Drooping Panicle Grains */}
            {Array.from({ length: totalGrains }, (_, idx) => {
              const t = idx / (totalGrains - 1);
              const gx = 34 + t * 14;
              const gy = 14 + Math.pow(t, 1.4) * 18 + (idx % 2 === 0 ? -2 : 2);
              const isFilled = idx < filledGrains;
              return (
                <ellipse
                  key={idx}
                  ref={(el) => (grainsRef.current[idx] = el)}
                  cx={gx}
                  cy={gy}
                  rx="3.4"
                  ry="2.1"
                  transform={`rotate(${25 + idx * 4} ${gx} ${gy})`}
                  fill={isFilled ? '#F59E0B' : '#E5E2D9'}
                  stroke={isFilled ? '#B45309' : '#CBD5E1'}
                  strokeWidth="0.7"
                />
              );
            })}
          </g>
        </svg>

        {/* Horizontal Progress Track */}
        <div className="flex-1 space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-extrabold text-[#1F2937]">
              {val.toFixed(1)}{' '}
              <span className="text-xs font-semibold text-[#4B5563]">{unitLabel}</span>
            </span>
            {secondaryText && (
              <span className="text-xs font-medium text-[#6B7280]">({secondaryText})</span>
            )}
          </div>

          <div className="relative h-3.5 w-full rounded-full bg-[#E5E2D9] overflow-hidden">
            <div
              ref={barFillRef}
              className="h-full rounded-full bg-gradient-to-r from-[#2E7D32] via-[#84CC16] to-[#F59E0B]"
              style={{ width: '100%' }}
            />
          </div>

          <div className="flex justify-between text-[11px] font-medium text-[#6B7280]">
            <span>0</span>
            <span>{midTarget} {shortUnit}</span>
            <span>{maxBenchmark} {shortUnit}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
