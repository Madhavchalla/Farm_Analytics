import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Sparkles } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';

/**
 * 4-Category Total Yield Showcase with advancing GSAP + inline SVG animations:
 * 1) Total Paddy Yield
 * 2) Total Black Gram Yield
 * 3+) Each Location's Total Yield (e.g. Edulamaddali & Bushanagulla)
 */
export default function TotalYieldShowcase({ categoryTotals }) {
  const containerRef = useRef(null);
  const { paddy, secondary, locations } = categoryTotals;

  useEffect(() => {
    if (!containerRef.current) return;
    const ctx = gsap.context(() => {
      // 1. Staggered card reveal
      gsap.fromTo(
        '.showcase-card',
        { y: 26, scale: 0.96, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: 'back.out(1.35)',
        }
      );

      // 2. Advancing horizontal bars
      gsap.fromTo(
        '.advance-bar-fill',
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1.05,
          stagger: 0.12,
          ease: 'power3.out',
          transformOrigin: 'left center',
        }
      );

      // 3. Advancing shimmer sweep across the top highlight strips
      gsap.fromTo(
        '.advance-shimmer',
        { xPercent: -110 },
        {
          xPercent: 220,
          duration: 2.4,
          repeat: -1,
          repeatDelay: 2.2,
          ease: 'power2.inOut',
          stagger: 0.25,
        }
      );

      // 4. Paddy sacks stacking bounce
      gsap.fromTo(
        '.paddy-sack-item',
        { y: -14, opacity: 0, scale: 0.8 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.55,
          stagger: 0.09,
          ease: 'back.out(1.7)',
          transformOrigin: 'center center',
        }
      );

      // 5. Black gram seeds pop-in
      gsap.fromTo(
        '.pulse-seed-dot',
        { scale: 0, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.45,
          stagger: 0.08,
          ease: 'back.out(1.8)',
          transformOrigin: 'center center',
        }
      );

      // 6. Location radar pulse rings
      gsap.to('.location-radar-ring', {
        scale: 1.75,
        opacity: 0,
        duration: 1.8,
        repeat: -1,
        ease: 'power1.out',
        stagger: 0.45,
        transformOrigin: 'center center',
      });
    }, containerRef);

    return () => ctx.revert();
  }, [paddy.totalBags, secondary.totalQtl, locations.length]);

  const totalCategoryCount = 2 + locations.length;

  return (
    <section
      ref={containerRef}
      aria-label="Total Yield Across Crops and Locations"
      className="space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-100 text-[#D97706]">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1F2937]">
              Cumulative Harvest Totals ({totalCategoryCount} Categories)
            </h2>
            <p className="text-xs text-[#4B5563]">
              Total output for Paddy, {secondary.label}, and each registered village location
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Category 1: Total Paddy Yield */}
        <article className="showcase-card relative overflow-hidden rounded-2xl bg-white border border-amber-200 p-5 shadow-sm flex flex-col justify-between">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#D97706] via-[#F59E0B] to-[#FBBF24] overflow-hidden">
            <div className="advance-shimmer w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent" />
          </div>

          <div className="flex items-start justify-between gap-3 pt-1">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-[#B45309] border border-amber-200">
                1 • Paddy Total
              </span>
              <h3 className="mt-2.5 text-3xl font-extrabold text-[#1F2937] tracking-tight">
                <AnimatedCounter value={paddy.totalBags} decimals={1} />{' '}
                <span className="text-sm font-semibold text-[#4B5563]">Bags</span>
              </h3>
              <p className="text-xs font-semibold text-[#6B7280] mt-0.5">
                {paddy.totalQtl.toFixed(1)} Quintals • {paddy.entries}{' '}
                {paddy.entries === 1 ? 'harvest' : 'harvests'}
              </p>
            </div>

            {/* Animated Stacking Grain Sacks SVG */}
            <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0" aria-hidden="true">
              <g className="paddy-sack-item">
                <rect x="6" y="32" width="22" height="16" rx="5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
                <text x="17" y="43" textAnchor="middle" fontSize="7" fontWeight="800" fill="#78350F">75</text>
              </g>
              <g className="paddy-sack-item">
                <rect x="28" y="32" width="22" height="16" rx="5" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
                <text x="39" y="43" textAnchor="middle" fontSize="7" fontWeight="800" fill="#FEF3C7">75</text>
              </g>
              <g className="paddy-sack-item">
                <rect x="17" y="14" width="22" height="16" rx="5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
                <text x="28" y="25" textAnchor="middle" fontSize="7" fontWeight="800" fill="#78350F">75</text>
              </g>
            </svg>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-2.5 w-full rounded-full bg-amber-100 overflow-hidden">
              <div
                className="advance-bar-fill h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#FBBF24]"
                style={{ width: paddy.totalBags > 0 ? '100%' : '0%' }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#4B5563]">
              <span>Raw: {paddy.rawBags.toFixed(1)} Bags</span>
              <span>Dry: {paddy.dryBags.toFixed(1)} Bags</span>
            </div>
          </div>
        </article>

        {/* Category 2: Total Black Gram Yield */}
        <article className="showcase-card relative overflow-hidden rounded-2xl bg-white border border-emerald-200 p-5 shadow-sm flex flex-col justify-between">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#1B5E20] via-[#2E7D32] to-[#65A30D] overflow-hidden">
            <div className="advance-shimmer w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent" />
          </div>

          <div className="flex items-start justify-between gap-3 pt-1">
            <div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-[#1B5E20] border border-emerald-200">
                2 • {secondary.label} Total
              </span>
              <h3 className="mt-2.5 text-3xl font-extrabold text-[#1F2937] tracking-tight">
                <AnimatedCounter value={secondary.totalQtl} decimals={1} />{' '}
                <span className="text-sm font-semibold text-[#4B5563]">Quintals</span>
              </h3>
              <p className="text-xs font-semibold text-[#6B7280] mt-0.5">
                {Math.round(secondary.totalKg).toLocaleString('en-IN')} kg • {secondary.entries}{' '}
                {secondary.entries === 1 ? 'harvest' : 'harvests'}
              </p>
            </div>

            {/* Animated Pulse Pod & Seeds SVG */}
            <svg viewBox="0 0 56 56" className="w-12 h-12 shrink-0" aria-hidden="true">
              <path
                d="M12,40 Q22,12 46,14 Q42,38 12,40 Z"
                fill="#E8F5E9"
                stroke="#1B5E20"
                strokeWidth="2"
              />
              <circle className="pulse-seed-dot" cx="21" cy="33" r="3.4" fill="#1F2937" />
              <circle className="pulse-seed-dot" cx="28" cy="27" r="3.6" fill="#1F2937" />
              <circle className="pulse-seed-dot" cx="35" cy="22" r="3.4" fill="#1F2937" />
              <circle className="pulse-seed-dot" cx="41" cy="18" r="2.8" fill="#1B5E20" />
            </svg>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-2.5 w-full rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="advance-bar-fill h-full rounded-full bg-gradient-to-r from-[#1B5E20] to-[#84CC16]"
                style={{ width: secondary.totalQtl > 0 ? '100%' : '0%' }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#4B5563]">
              <span>Measured in 100kg Quintals</span>
              <span>{secondary.entries} seasons</span>
            </div>
          </div>
        </article>

        {/* Categories 3 & 4+: Location Totals (Edulamaddali, Bushanagulla, etc.) */}
        {locations.length === 0 ? (
          <article className="showcase-card sm:col-span-2 rounded-2xl bg-white border border-dashed border-[#D8D3C4] p-5 flex items-center justify-center text-sm text-[#6B7280]">
            Register your land locations to view per-village cumulative yield totals.
          </article>
        ) : (
          locations.map((loc, idx) => (
            <article
              key={loc.plot.id}
              className="showcase-card relative overflow-hidden rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1.5 overflow-hidden ${
                  idx % 2 === 0
                    ? 'bg-gradient-to-r from-[#1B5E20] to-[#0D9488]'
                    : 'bg-gradient-to-r from-[#B45309] to-[#F59E0B]'
                }`}
              >
                <div className="advance-shimmer w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent" />
              </div>

              <div className="flex items-start justify-between gap-2 pt-1">
                <div className="min-w-0">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F8F7F2] text-[#1F2937] border border-[#E5E2D9]">
                    {idx + 3} • {loc.label}
                  </span>
                  <p className="text-xs font-semibold text-[#1B5E20] mt-1.5">
                    {loc.sizeShort} • {loc.entries} {loc.entries === 1 ? 'season' : 'seasons'}
                  </p>
                </div>

                {/* Animated Radar Location Pin SVG */}
                <svg viewBox="0 0 48 48" className="w-10 h-10 shrink-0" aria-hidden="true">
                  <circle
                    className="location-radar-ring"
                    cx="24"
                    cy="24"
                    r="11"
                    fill="none"
                    stroke={idx % 2 === 0 ? '#2E7D32' : '#D97706'}
                    strokeWidth="2"
                    opacity="0.7"
                  />
                  <path
                    d="M24,10 C18,10 14,14.5 14,20 C14,27.5 24,37 24,37 C24,37 34,27.5 34,20 C34,14.5 30,10 24,10 Z"
                    fill={idx % 2 === 0 ? '#1B5E20' : '#D97706'}
                  />
                  <circle cx="24" cy="20" r="4" fill="#FFFFFF" />
                </svg>
              </div>

              {/* Independent Per-Crop Totals for this Location */}
              <div className="mt-3 space-y-3">
                {/* Location Paddy Share */}
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-bold text-[#4B5563]">Paddy Total</span>
                    <span className="font-extrabold text-[#1F2937]">
                      <AnimatedCounter value={loc.paddyBags} decimals={1} /> Bags{' '}
                      <span className="text-[11px] font-semibold text-[#6B7280]">
                        ({Math.round(loc.paddySharePct)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-amber-100 overflow-hidden">
                    <div
                      className="advance-bar-fill h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#F59E0B]"
                      style={{ width: `${Math.max(loc.paddyBags > 0 ? 6 : 0, loc.paddySharePct)}%` }}
                    />
                  </div>
                </div>

                {/* Location Black Gram / Pulse Share */}
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-bold text-[#4B5563]">{secondary.label} Total</span>
                    <span className="font-extrabold text-[#1B5E20]">
                      <AnimatedCounter value={loc.secondaryQtl} decimals={1} /> Qtl{' '}
                      <span className="text-[11px] font-semibold text-[#6B7280]">
                        ({Math.round(loc.secondarySharePct)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-emerald-100 overflow-hidden">
                    <div
                      className="advance-bar-fill h-full rounded-full bg-gradient-to-r from-[#1B5E20] to-[#65A30D]"
                      style={{
                        width: `${Math.max(loc.secondaryQtl > 0 ? 6 : 0, loc.secondarySharePct)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
