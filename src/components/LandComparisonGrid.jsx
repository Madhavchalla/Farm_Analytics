import React from 'react';
import { Droplets, Edit3, MapPin, Plus, Sprout, Trash2 } from 'lucide-react';
import PaddyGrowthMeter from './PaddyGrowthMeter';
import { formatAreaDisplay, formatINR, getPlotLabel } from '../utils/analytics';

export default function LandComparisonGrid({
  plotCards,
  metricMode = 'actual',
  onAddPlot,
  onEditPlot,
  onDeletePlot,
}) {
  const isPerAcre = metricMode === 'perAcre';

  return (
    <section aria-label="Registered Land Plots Comparison" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937]">
            Land Master &amp; Plot Productivity Comparison
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563]">
            {isPerAcre
              ? 'Normalized per-Acre rate for comparing plots of different sizes (1 Acre = 100 Cents)'
              : 'Showing actual harvested yield on each plot’s exact registered land area'}
          </p>
        </div>

        <button
          type="button"
          onClick={onAddPlot}
          className="no-print min-h-[48px] px-4 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Register New Land
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {plotCards.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl bg-white border border-dashed border-[#D8D3C4] p-8 text-center space-y-3">
            <MapPin className="w-8 h-8 text-[#1B5E20] mx-auto" />
            <h3 className="font-display text-lg font-bold text-[#1F2937]">
              No Land Plots Registered Yet
            </h3>
            <p className="text-sm text-[#4B5563] max-w-md mx-auto">
              Add your agricultural plots (in Acres or Cents) to start tracking your seasonal yields.
            </p>
            <button
              type="button"
              onClick={onAddPlot}
              className="no-print min-h-[48px] px-5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Register Your First Land
            </button>
          </div>
        ) : (
          plotCards.map((card) => {
            const { plot, cropMeters } = card;

            return (
              <article
                key={plot.id}
                className="bento-card print-break-avoid rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#1F2937] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#1B5E20]" />
                      {getPlotLabel(plot)}
                    </h3>
                    <p className="text-xs font-semibold text-[#1B5E20] mt-1">
                      {formatAreaDisplay(plot)}
                      {plot.village ? ` • Village: ${plot.village}` : ''}
                    </p>
                  </div>

                  <div className="no-print flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditPlot(plot)}
                      title={`Edit ${getPlotLabel(plot)}`}
                      className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E5E2D9] hover:bg-[#F8F7F2] text-[#4B5563] hover:text-[#1F2937] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlot(plot)}
                      title={`Delete ${getPlotLabel(plot)}`}
                      className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E5E2D9] hover:bg-red-50 text-[#6B7280] hover:text-red-700 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Independent Growth Meter per Crop on this Plot */}
                {cropMeters.length === 0 ? (
                  <div className="rounded-2xl bg-[#F8F7F2] border border-[#E5E2D9] p-4 text-xs text-[#6B7280] text-center">
                    No harvest records for this plot under current filters.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cropMeters.map((m) => {
                      const { useBags, unitLabel, shortUnit, rawShort, benchmark } = m.unitConfig;
                      const step = useBags ? 5 : 2;
                      const maxTarget = Math.max(
                        benchmark,
                        Math.ceil((m.avgDisplayValue || 0) / step) * step
                      );
                      const secondaryText = isPerAcre
                        ? `Actual avg: ${m.avgRaw.toFixed(1)} ${rawShort}`
                        : `Rate: ${m.avgPerAcre.toFixed(1)} ${useBags ? 'B/Ac' : 'Qtl/Ac'}`;

                      return (
                        <div key={m.cropGroup} className="space-y-2.5">
                          <PaddyGrowthMeter
                            valuePerAcre={m.avgDisplayValue}
                            maxBenchmark={maxTarget}
                            unitLabel={unitLabel}
                            shortUnit={shortUnit}
                            secondaryText={secondaryText}
                            label={`${m.cropGroup} (${m.entries} ${m.entries === 1 ? 'season' : 'seasons'})`}
                          />

                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-xl bg-[#F8F7F2] px-2 py-2 border border-[#EFECE3]">
                              <p className="text-[11px] font-semibold text-[#6B7280]">Avg Harvest</p>
                              <p className="text-xs sm:text-sm font-extrabold text-[#1F2937] mt-0.5">
                                {m.avgRaw.toFixed(1)} {rawShort}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#F8F7F2] px-2 py-2 border border-[#EFECE3]">
                              <p className="text-[11px] font-semibold text-[#6B7280]">
                                {isPerAcre ? 'Peak Rate' : 'Peak Harvest'}
                              </p>
                              <p className="text-xs sm:text-sm font-extrabold text-[#D97706] mt-0.5">
                                {m.peakValue.toFixed(1)} {shortUnit}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#F8F7F2] px-2 py-2 border border-[#EFECE3]">
                              <p className="text-[11px] font-semibold text-[#6B7280]">Top Variety</p>
                              <p className="text-xs font-bold text-[#1B5E20] mt-0.5 truncate" title={m.bestVariety}>
                                {m.bestVariety}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Soil, Water & Avg Net Profit */}
                <div className="mt-4 pt-3.5 border-t border-[#F1EFE7] space-y-1.5 text-xs text-[#4B5563]">
                  {(plot.soilType || plot.irrigationSource) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      {plot.soilType && (
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Sprout className="w-3.5 h-3.5 text-[#2E7D32]" />
                          <strong className="text-[#1F2937]">Soil:</strong> {plot.soilType}
                        </span>
                      )}
                      {plot.irrigationSource && (
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Droplets className="w-3.5 h-3.5 text-sky-700" />
                          <strong className="text-[#1F2937]">Water:</strong> {plot.irrigationSource}
                        </span>
                      )}
                    </div>
                  )}
                  <p>
                    <strong className="text-[#1F2937]">
                      {isPerAcre ? 'Avg Net Margin / Acre:' : 'Avg Net Margin / Harvest:'}
                    </strong>{' '}
                    <span className="text-[#1B5E20] font-bold">
                      {formatINR(isPerAcre ? card.avgProfitPerAcre : card.avgProfitActual)}
                    </span>
                  </p>
                  {plot.notes && <p className="text-[#6B7280] italic">{plot.notes}</p>}
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
