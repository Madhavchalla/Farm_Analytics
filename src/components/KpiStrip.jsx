import React from 'react';
import { Award, CloudRain, IndianRupee, Sprout, Sun, TrendingDown, TrendingUp } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';
import { formatAreaDisplay, formatINR, getPlotLabel } from '../utils/analytics';

export default function KpiStrip({ metrics }) {
  const {
    displayMode,
    avgYieldPerAcre,
    yoyGrowthPct,
    yoyLabel,
    topPlot,
    topPlotLead,
    sarvaAvg,
    dalvaAvg,
    seasonChampion,
    seasonLeadPct,
    totalNetProfit,
    avgNetProfitPerAcre,
  } = metrics;

  const isPositiveYoY = yoyGrowthPct !== null && yoyGrowthPct >= 0;

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Total Normalized Yield */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Total Normalized Yield
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-[#1F2937] tracking-tight">
              <AnimatedCounter value={avgYieldPerAcre} decimals={1} />{' '}
              <span className="text-sm font-semibold text-[#4B5563]">{displayMode.unitLabel}</span>
            </h2>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#E8F5E9] text-[#1B5E20] flex items-center justify-center shrink-0">
            <Sprout className="w-6 h-6" />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex items-center justify-between gap-2 text-xs">
          {yoyGrowthPct !== null ? (
            <span
              className={`inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-full ${
                isPositiveYoY
                  ? 'bg-[#E8F5E9] text-[#1B5E20]'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {isPositiveYoY ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              {isPositiveYoY ? '+' : ''}
              {yoyGrowthPct.toFixed(1)}% YoY
            </span>
          ) : (
            <span className="text-[#6B7280] font-medium">Single-period view</span>
          )}
          <span className="text-[#6B7280] font-medium">{yoyLabel}</span>
        </div>
      </article>

      {/* 2. Top Performing Land */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Top Performing Land
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#1B5E20] truncate">
              {topPlot ? getPlotLabel(topPlot.plot) : 'No Data'}
            </h2>
            {topPlot && (
              <p className="text-xs font-semibold text-[#6B7280] mt-0.5">
                {formatAreaDisplay(topPlot.plot)}
              </p>
            )}
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#1F2937]">
            {topPlot ? (
              <>
                <AnimatedCounter value={topPlot.avgNormalizedPerAcre} decimals={1} /> {displayMode.shortUnit} avg
              </>
            ) : (
              '—'
            )}
          </span>
          {topPlotLead > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
              +{topPlotLead.toFixed(1)} {displayMode.shortUnit} lead
            </span>
          )}
        </div>
      </article>

      {/* 3. Season Champion */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Season Champion
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-[#1F2937] flex items-center gap-2">
              {seasonChampion}
              {seasonChampion === 'Dalva' && <Sun className="w-5 h-5 text-[#D97706]" />}
              {seasonChampion === 'Sarva' && <CloudRain className="w-5 h-5 text-[#2E7D32]" />}
            </h2>
            <p className="text-xs font-medium text-[#6B7280] mt-0.5">
              {seasonLeadPct > 0
                ? `${seasonLeadPct.toFixed(1)}% higher yield/acre`
                : 'Sarva vs. Dalva efficiency'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
            {seasonChampion === 'Sarva' ? <CloudRain className="w-6 h-6 text-[#1B5E20]" /> : <Sun className="w-6 h-6" />}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#1B5E20] font-bold">
            Sarva: <AnimatedCounter value={sarvaAvg} decimals={1} /> {displayMode.shortUnit}
          </span>
          <span className="text-[#D97706] font-bold">
            Dalva: <AnimatedCounter value={dalvaAvg} decimals={1} /> {displayMode.shortUnit}
          </span>
        </div>
      </article>

      {/* 4. Estimated Net Margin */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Estimated Net Margin
            </p>
            <h2
              className={`mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight truncate ${
                totalNetProfit >= 0 ? 'text-[#1B5E20]' : 'text-red-700'
              }`}
            >
              <AnimatedCounter value={totalNetProfit} formatFn={formatINR} />
            </h2>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#E8F5E9] text-[#1B5E20] flex items-center justify-center shrink-0">
            <IndianRupee className="w-6 h-6" />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#4B5563] font-medium">Avg Net / Acre</span>
          <span className="font-bold text-[#1F2937]">
            <AnimatedCounter value={avgNetProfitPerAcre} formatFn={formatINR} />
          </span>
        </div>
      </article>
    </section>
  );
}
