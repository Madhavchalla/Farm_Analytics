import React from 'react';
import { Droplets, Edit3, MapPin, Plus, Sprout, Trash2 } from 'lucide-react';
import PaddyGrowthMeter from './PaddyGrowthMeter';
import { formatAreaDisplay, formatINR, getPlotLabel } from '../utils/analytics';

export default function LandComparisonGrid({
  plotStats,
  displayMode,
  onAddPlot,
  onEditPlot,
  onDeletePlot,
}) {
  const { useBags, unitLabel, shortUnit, benchmark } = displayMode;
  const step = useBags ? 5 : 2;
  const maxBenchmark = Math.max(
    benchmark,
    ...plotStats.map((s) => Math.ceil((s.avgNormalizedPerAcre || 0) / step) * step)
  );

  const rawUnitShort = useBags ? 'Bags' : 'Qtl';

  return (
    <section aria-label="Registered Land Plots Comparison" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937]">
            Land Master &amp; Plot Productivity Comparison
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563]">
            Normalized productivity puts every plot on an equal 1.00 Acre scale (1 Acre = 100 Cents)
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
        {plotStats.length === 0 ? (
          <div className="md:col-span-2 rounded-2xl bg-white border border-dashed border-[#D8D3C4] p-8 text-center space-y-3">
            <MapPin className="w-8 h-8 text-[#1B5E20] mx-auto" />
            <h3 className="font-display text-lg font-bold text-[#1F2937]">
              No Land Plots Registered Yet
            </h3>
            <p className="text-sm text-[#4B5563] max-w-md mx-auto">
              Add your agricultural plots (in Acres or Cents) to start tracking and normalizing your seasonal yields.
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
          plotStats.map((stat, idx) => {
            const {
              plot,
              entries,
              avgNormalizedPerAcre,
              avgRaw,
              avgProfitPerAcre,
              bestVariety,
              peakPerAcre,
            } = stat;
            const isLeader = idx === 0 && entries > 0 && plotStats.length > 1;
            const secondaryText = useBags
              ? `${(avgNormalizedPerAcre * 0.75).toFixed(1)} Qtl/Ac`
              : `${Math.round(avgNormalizedPerAcre * 100)} kg/Ac`;

            return (
              <article
                key={plot.id}
                className={`bento-card print-break-avoid rounded-2xl bg-white border p-5 shadow-sm transition-shadow hover:shadow-md ${
                  isLeader ? 'border-[#D97706] ring-1 ring-amber-200' : 'border-[#E5E2D9]'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-[#1F2937] flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#1B5E20]" />
                        {getPlotLabel(plot)}
                      </h3>
                      {isLeader && (
                        <span className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                          Top Yield / Acre
                        </span>
                      )}
                    </div>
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

                {/* Custom SVG Stalk Growth Meter */}
                <PaddyGrowthMeter
                  valuePerAcre={avgNormalizedPerAcre}
                  maxBenchmark={maxBenchmark}
                  unitLabel={unitLabel.replace('/', ' / ')}
                  shortUnit={shortUnit}
                  secondaryText={secondaryText}
                  label={`Normalized Output (${entries} ${entries === 1 ? 'season' : 'seasons'})`}
                />

                {/* Key Stats Row */}
                <div className="grid grid-cols-3 gap-2.5 mt-4 text-center">
                  <div className="rounded-xl bg-[#F8F7F2] px-2.5 py-2.5 border border-[#EFECE3]">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Avg Raw Harvest</p>
                    <p className="text-sm font-extrabold text-[#1F2937] mt-0.5">
                      {avgRaw.toFixed(1)} {rawUnitShort}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8F7F2] px-2.5 py-2.5 border border-[#EFECE3]">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Peak / Acre</p>
                    <p className="text-sm font-extrabold text-[#D97706] mt-0.5">
                      {peakPerAcre.toFixed(1)} {rawUnitShort}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8F7F2] px-2.5 py-2.5 border border-[#EFECE3]">
                    <p className="text-[11px] font-semibold text-[#6B7280]">Avg Net / Acre</p>
                    <p className="text-sm font-extrabold text-[#1B5E20] mt-0.5">
                      {formatINR(avgProfitPerAcre)}
                    </p>
                  </div>
                </div>

                {/* Soil, Water & Best Crop Notes */}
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
                    <strong className="text-[#1F2937]">Top Performing Variety:</strong>{' '}
                    <span className="text-[#1B5E20] font-semibold">{bestVariety}</span>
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
