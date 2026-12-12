import React from 'react';
import { Award, CalendarCheck2, IndianRupee, Sprout, TrendingDown, TrendingUp } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';
import { formatAreaDisplay, formatINR, getPlotLabel } from '../utils/analytics';

function shortCropName(name) {
  const raw = String(name || '').trim();
  if (/^paddy/i.test(raw)) return 'Paddy';
  if (/black gram/i.test(raw)) return 'Black Gram';
  if (/red gram/i.test(raw)) return 'Red Gram';
  if (/maize/i.test(raw)) return 'Maize';
  return raw.replace(/\s*\([^)]*\)\s*/g, '').trim() || raw;
}

function compactSize(sizeShort) {
  return String(sizeShort || '')
    .replace(/\s*Cents/i, 'c')
    .replace(/\s*Acres?/i, ' Ac');
}

export default function KpiStrip({ metrics }) {
  const {
    metricMode,
    cropGroups,
    totalNetProfit,
    avgNetProfitPerAcre,
    avgNetProfitActual,
  } = metrics;
  const singleGroup = cropGroups.length === 1 ? cropGroups[0] : null;
  const isPerAcre = metricMode === 'perAcre';

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {/* 1. Crop Yield (Actual Harvest vs Per-Acre Rate) */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              {singleGroup
                ? `${shortCropName(singleGroup.cropGroup)} Avg ${isPerAcre ? 'Rate / Ac' : 'Harvest'}`
                : isPerAcre
                  ? 'Per-Acre Rate by Crop'
                  : 'Avg Harvest by Crop'}
            </p>
            <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#1B5E20] flex items-center justify-center shrink-0">
              <Sprout className="w-5 h-5" />
            </div>
          </div>

          {singleGroup ? (
            <h2 className="mt-2 text-3xl font-extrabold text-[#1F2937] tracking-tight">
              <AnimatedCounter value={singleGroup.avgYield} decimals={1} />{' '}
              <span className="text-sm font-semibold text-[#4B5563]">
                {singleGroup.unitConfig.unitLabel}
              </span>
            </h2>
          ) : cropGroups.length > 1 ? (
            <div className="mt-3 space-y-2">
              {cropGroups.map((g) => (
                <div
                  key={g.cropGroup}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F2] px-3 py-1.5 border border-[#EFECE3]"
                >
                  <span className="text-xs font-bold text-[#4B5563]" title={g.cropGroup}>
                    {shortCropName(g.cropGroup)}
                  </span>
                  <span className="text-sm font-extrabold text-[#1F2937] whitespace-nowrap">
                    <AnimatedCounter value={g.avgYield} decimals={1} />{' '}
                    <span className="text-xs font-semibold text-[#4B5563]">
                      {g.unitConfig.shortUnit}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <h2 className="mt-2 text-2xl font-extrabold text-[#6B7280]">No Data</h2>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex flex-wrap items-center justify-between gap-2 text-xs">
          {singleGroup ? (
            <>
              {singleGroup.yoyGrowthPct !== null ? (
                <span
                  className={`inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-full ${singleGroup.yoyGrowthPct >= 0
                    ? 'bg-[#E8F5E9] text-[#1B5E20]'
                    : 'bg-red-50 text-red-700'
                    }`}
                >
                  {singleGroup.yoyGrowthPct >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  {singleGroup.yoyGrowthPct >= 0 ? '+' : ''}
                  {singleGroup.yoyGrowthPct.toFixed(1)}% YoY
                </span>
              ) : (
                <span className="text-[#6B7280] font-medium">Single-period view</span>
              )}
              <span className="text-[#6B7280] font-medium">{singleGroup.yoyLabel}</span>
            </>
          ) : cropGroups.length > 1 ? (
            <span className="text-[#4B5563] font-medium">
              {isPerAcre ? 'Scaled to 1.00 Ac per crop' : 'Actual output per crop'}
            </span>
          ) : (
            <span className="text-[#6B7280]">Add harvests to see yield</span>
          )}
        </div>
      </article>

      {/* 2. Top Performing Land (Same-Crop Fair Comparison) */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Top Performing Land
            </p>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>

          {singleGroup && singleGroup.topPlot ? (
            <>
              <h2 className="mt-2 text-2xl font-extrabold text-[#1B5E20] truncate">
                {getPlotLabel(singleGroup.topPlot.plot)}
              </h2>
              <p className="text-xs font-semibold text-[#6B7280] mt-0.5">
                {formatAreaDisplay(singleGroup.topPlot.plot)}
              </p>
            </>
          ) : cropGroups.length > 1 ? (
            <div className="mt-3 space-y-2">
              {cropGroups.map((g) => (
                <div
                  key={g.cropGroup}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F2] px-3 py-1.5 border border-[#EFECE3] text-xs"
                >
                  <span className="font-bold text-[#4B5563] shrink-0" title={g.cropGroup}>
                    {shortCropName(g.cropGroup)}
                  </span>
                  <span
                    className="font-extrabold text-[#1B5E20] text-right whitespace-nowrap"
                    title={
                      g.topPlot
                        ? `Actual avg: ${g.topPlot.avgRaw.toFixed(1)} ${
                            g.unitConfig.rawShort
                          } on ${formatAreaDisplay(g.topPlot.plot)}`
                        : ''
                    }
                  >
                    {g.topPlot
                      ? `${getPlotLabel(g.topPlot.plot)} (${g.topPlot.avgPerAcre.toFixed(1)} ${
                          g.unitConfig.useBags ? 'B/Ac' : 'Q/Ac'
                        })`
                      : '—'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <h2 className="mt-2 text-2xl font-extrabold text-[#6B7280]">No Data</h2>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex items-center justify-between gap-2 text-xs">
          {singleGroup && singleGroup.topPlot ? (
            <>
              <span className="font-bold text-[#1F2937]">
                <AnimatedCounter value={singleGroup.topPlot.avgPerAcre} decimals={1} />{' '}
                {singleGroup.unitConfig.useBags ? 'B/Ac' : 'Qtl/Ac'} avg
              </span>
              {singleGroup.topPlotLead > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold">
                  +{singleGroup.topPlotLead.toFixed(1)}{' '}
                  {singleGroup.unitConfig.useBags ? 'B/Ac' : 'Qtl/Ac'} lead
                </span>
              )}
            </>
          ) : (
            <span className="text-[#4B5563] font-medium">
              Ranked fairly by yield / acre
            </span>
          )}
        </div>
      </article>

      {/* 3. Highest Crop Yield Year */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Highest Yield Year
            </p>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
          </div>

          {singleGroup && singleGroup.highestYieldYear ? (
            <>
              <h2 className="mt-2 text-3xl font-extrabold text-[#D97706] tracking-tight">
                {singleGroup.highestYieldYear.year}
              </h2>
              <p className="text-xs font-semibold text-[#4B5563] mt-0.5 truncate">
                {singleGroup.highestYieldYear.plotName} ({singleGroup.highestYieldYear.plotSizeShort}) •{' '}
                {singleGroup.highestYieldYear.season}
              </p>
            </>
          ) : cropGroups.length > 1 ? (
            <div className="mt-3 space-y-2">
              {cropGroups.map((g) => {
                const hy = g.highestYieldYear;
                const unitShort = g.unitConfig.useBags ? 'B' : 'Qtl';
                return (
                  <div
                    key={g.cropGroup}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F2] px-3 py-1.5 border border-[#EFECE3] text-xs"
                  >
                    <span className="font-bold text-[#4B5563] shrink-0" title={g.cropGroup}>
                      {shortCropName(g.cropGroup)}
                    </span>
                    <span className="font-extrabold text-[#D97706] whitespace-nowrap">
                      {hy
                        ? `${hy.year} • ${hy.displayValue.toFixed(1)} ${unitShort}${isPerAcre ? '/Ac' : ''
                        } (${compactSize(hy.plotSizeShort)})`
                        : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <h2 className="mt-2 text-2xl font-extrabold text-[#6B7280]">No Data</h2>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex items-center justify-between gap-2 text-xs">
          {singleGroup && singleGroup.highestYieldYear ? (
            <>
              <span className="font-bold text-[#1F2937]">
                {isPerAcre ? 'Rate: ' : 'Harvested: '}
                <AnimatedCounter
                  value={singleGroup.highestYieldYear.displayValue}
                  decimals={1}
                />{' '}
                {singleGroup.unitConfig.shortUnit}
              </span>
              <span className="text-[#6B7280] font-medium truncate">
                {singleGroup.highestYieldYear.paddyCondition
                  ? `${singleGroup.highestYieldYear.paddyCondition}`
                  : shortCropName(singleGroup.highestYieldYear.cropVariety)}
              </span>
            </>
          ) : (
            <span className="text-[#4B5563] font-medium">
              {isPerAcre ? 'Peak per-acre rate' : 'Actual peak on your plot'}
            </span>
          )}
        </div>
      </article>

      {/* 4. Estimated Net Margin */}
      <article className="bento-card rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              Estimated Net Margin
            </p>
            <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#1B5E20] flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>

          <h2
            className={`mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight truncate ${totalNetProfit >= 0 ? 'text-[#1B5E20]' : 'text-red-700'
              }`}
          >
            <AnimatedCounter value={totalNetProfit} formatFn={formatINR} />
          </h2>
        </div>

        <div className="mt-4 pt-3 border-t border-[#F1EFE7] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#4B5563] font-medium">
            {isPerAcre ? 'Avg Net / Acre' : 'Avg Net / Harvest'}
          </span>
          <span className="font-bold text-[#1F2937]">
            <AnimatedCounter
              value={isPerAcre ? avgNetProfitPerAcre : avgNetProfitActual}
              formatFn={formatINR}
            />
          </span>
        </div>
      </article>
    </section>
  );
}
