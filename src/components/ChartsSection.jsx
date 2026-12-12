import React, { useEffect, useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { BarChart3, TrendingUp } from 'lucide-react';
import {
  formatINR,
  formatShortArea,
  getDisplayValue,
  getNormalizedValue,
  getPlotLabel,
  getRawValue,
} from '../utils/analytics';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const PLOT_PALETTE = [
  { bg: 'rgba(27, 94, 32, 0.88)', border: '#1B5E20' },
  { bg: 'rgba(217, 119, 6, 0.88)', border: '#B45309' },
  { bg: 'rgba(13, 148, 136, 0.85)', border: '#0F766E' },
  { bg: 'rgba(101, 163, 13, 0.85)', border: '#4D7C0F' },
];

export default function ChartsSection({ cropGroups, plots, metricMode = 'actual' }) {
  const [selectedCropKey, setSelectedCropKey] = useState(cropGroups[0]?.cropGroup || '');

  useEffect(() => {
    if (!cropGroups.length) {
      setSelectedCropKey('');
      return;
    }
    if (!cropGroups.some((g) => g.cropGroup === selectedCropKey)) {
      setSelectedCropKey(cropGroups[0].cropGroup);
    }
  }, [cropGroups, selectedCropKey]);

  const activeGroup = useMemo(
    () => cropGroups.find((g) => g.cropGroup === selectedCropKey) || cropGroups[0] || null,
    [cropGroups, selectedCropKey]
  );

  const activeRecords = activeGroup?.records || [];
  const isPerAcre = metricMode === 'perAcre';
  const unitConfig = activeGroup?.unitConfig || {
    useBags: true,
    unitLabel: isPerAcre ? 'Bags/Acre' : 'Bags (75kg)',
    shortUnit: isPerAcre ? 'B/Ac' : 'Bags',
    rawShort: 'Bags',
    chartAxisLabel: isPerAcre
      ? 'Normalized Yield (75kg Bags / Acre)'
      : 'Actual Harvest Yield (75kg Bags)',
    benchmark: 40,
  };
  const { useBags, shortUnit, rawShort, chartAxisLabel, benchmark } = unitConfig;

  const groupedBar = useMemo(() => {
    const periodKeys = [];
    const seen = new Set();

    const sorted = [...activeRecords].sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      if (a.season === b.season) return 0;
      return a.season === 'Sarva' ? -1 : 1;
    });

    for (const h of sorted) {
      const key = `${h.year} ${h.season}`;
      if (!seen.has(key)) {
        seen.add(key);
        periodKeys.push(key);
      }
    }

    const activePlots = plots.filter((p) =>
      activeRecords.some((h) => h.plotId === p.id)
    );

    const datasets = activePlots.map((plot, idx) => {
      const palette = PLOT_PALETTE[idx % PLOT_PALETTE.length];
      const recordsByKey = {};
      const data = periodKeys.map((key) => {
        const [yrStr, season] = key.split(' ');
        const matches = sorted.filter(
          (h) => h.plotId === plot.id && h.year === Number(yrStr) && h.season === season
        );
        if (!matches.length) {
          recordsByKey[key] = null;
          return 0;
        }
        const avgDisplay =
          matches.reduce((s, m) => s + getDisplayValue(m, useBags, metricMode), 0) /
          matches.length;
        const totalRaw = matches.reduce((s, m) => s + getRawValue(m, useBags), 0);
        const avgPerAcre =
          matches.reduce((s, m) => s + getNormalizedValue(m, useBags), 0) / matches.length;
        const avgProfit =
          matches.reduce((s, m) => s + m.netProfitPerAcre, 0) / matches.length;
        recordsByKey[key] = {
          avgDisplay,
          totalRaw,
          avgPerAcre,
          plotSizeShort: formatShortArea(plot.rawArea, plot.areaUnit, plot.areaInAcres),
          avgProfit,
          variety: matches[0].cropVariety,
          paddyCondition: matches[0].paddyCondition,
        };
        return Number(avgDisplay.toFixed(2));
      });

      return {
        label: `${getPlotLabel(plot)} (${formatShortArea(plot.rawArea, plot.areaUnit, plot.areaInAcres)})`,
        data,
        backgroundColor: palette.bg,
        borderColor: palette.border,
        borderWidth: 1.5,
        borderRadius: 7,
        borderSkipped: false,
        _metaByKey: recordsByKey,
      };
    });

    return { labels: periodKeys, datasets };
  }, [activeRecords, plots, useBags, metricMode]);

  const barOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 850,
        easing: 'easeOutQuart',
      },
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            pointStyle: 'circle',
            color: '#1F2937',
            font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' },
          },
        },
        tooltip: {
          backgroundColor: '#1F2937',
          titleFont: { family: 'Plus Jakarta Sans', size: 13, weight: '700' },
          bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label(ctx) {
              const key = ctx.label;
              const info = ctx.dataset._metaByKey?.[key];
              if (!info) return `${ctx.dataset.label}: No entry`;
              const condText = info.paddyCondition ? ` [${info.paddyCondition}]` : '';
              return `${ctx.dataset.label}: ${info.totalRaw.toFixed(1)} ${rawShort} on ${info.plotSizeShort} (= ${info.avgPerAcre.toFixed(1)}/Ac)${condText} • Net: ${formatINR(info.avgProfit)}/Ac`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#4B5563',
            font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' },
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax: benchmark,
          title: {
            display: true,
            text: chartAxisLabel,
            color: '#4B5563',
            font: { family: 'Plus Jakarta Sans', size: 11, weight: '700' },
          },
          grid: { color: '#EFECE3' },
          ticks: {
            color: '#4B5563',
            font: { family: 'Plus Jakarta Sans', size: 11 },
          },
        },
      },
    }),
    [rawShort, chartAxisLabel, benchmark]
  );

  const trendData = useMemo(() => {
    const years = [...new Set(activeRecords.map((h) => h.year))].sort((a, b) => a - b);

    const calcSeasonAvg = (yr, season) => {
      const rows = activeRecords.filter((h) => h.year === yr && h.season === season);
      if (!rows.length) return null;
      return Number(
        (
          rows.reduce((s, r) => s + getDisplayValue(r, useBags, metricMode), 0) /
          rows.length
        ).toFixed(2)
      );
    };

    const hasSarva = activeRecords.some((r) => r.season === 'Sarva');
    const hasDalva = activeRecords.some((r) => r.season === 'Dalva');
    const datasets = [];

    if (hasSarva) {
      datasets.push({
        label: `${activeGroup?.cropGroup || 'Crop'} — Sarva`,
        data: years.map((y) => calcSeasonAvg(y, 'Sarva')),
        borderColor: '#1B5E20',
        backgroundColor: 'rgba(46, 125, 50, 0.14)',
        pointBackgroundColor: '#1B5E20',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
        borderWidth: 3,
        tension: 0.34,
        fill: true,
        spanGaps: true,
      });
    }

    if (hasDalva) {
      datasets.push({
        label: `${activeGroup?.cropGroup || 'Crop'} — Dalva`,
        data: years.map((y) => calcSeasonAvg(y, 'Dalva')),
        borderColor: '#D97706',
        backgroundColor: 'rgba(245, 158, 11, 0.15)',
        pointBackgroundColor: '#D97706',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 7,
        borderWidth: 3,
        tension: 0.34,
        fill: true,
        spanGaps: true,
      });
    }

    return { labels: years.map(String), datasets };
  }, [activeRecords, activeGroup, useBags, metricMode]);

  const lineOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: {
        duration: 900,
        easing: 'easeOutQuart',
      },
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            pointStyle: 'circle',
            color: '#1F2937',
            font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' },
          },
        },
        tooltip: {
          backgroundColor: '#1F2937',
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label(ctx) {
              if (ctx.parsed.y === null) return `${ctx.dataset.label}: No entry`;
              return `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)} ${shortUnit}`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#4B5563',
            font: { family: 'Plus Jakarta Sans', size: 12, weight: '700' },
          },
        },
        y: {
          beginAtZero: true,
          suggestedMax: benchmark,
          title: {
            display: true,
            text: `Avg ${shortUnit}`,
            color: '#4B5563',
            font: { family: 'Plus Jakarta Sans', size: 11, weight: '700' },
          },
          grid: { color: '#EFECE3' },
          ticks: {
            color: '#4B5563',
            font: { family: 'Plus Jakarta Sans', size: 11 },
          },
        },
      },
    }),
    [shortUnit, benchmark]
  );

  return (
    <section aria-label="Yield Analytics Charts" className="space-y-4">
      {cropGroups.length > 1 && (
        <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 rounded-2xl bg-white border border-[#E5E2D9] px-4 py-3 shadow-xs">
          <span className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
            Independent Crop Charts:
          </span>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Crop Chart Selector">
            {cropGroups.map((g) => (
              <button
                key={g.cropGroup}
                type="button"
                role="tab"
                aria-selected={activeGroup?.cropGroup === g.cropGroup}
                onClick={() => setSelectedCropKey(g.cropGroup)}
                className={`flex-1 sm:flex-initial min-h-[44px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${activeGroup?.cropGroup === g.cropGroup
                  ? 'bg-[#1B5E20] text-white shadow-sm'
                  : 'bg-[#F8F7F2] text-[#4B5563] border border-[#D8D3C4] hover:bg-[#EFECE3]'
                  }`}
              >
                {g.cropGroup} ({g.unitConfig.shortUnit})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="bento-card lg:col-span-7 rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2 text-[#1B5E20]">
                <BarChart3 className="w-5 h-5" />
                <h3 className="font-display text-lg font-bold text-[#1F2937]">
                  {activeGroup ? `${activeGroup.cropGroup}: ` : ''}
                  {isPerAcre ? 'Per-Acre Rate by Plot' : 'Actual Plot Yield by Season'}
                </h3>
              </div>
              <p className="text-xs text-[#4B5563] mt-0.5">
                {isPerAcre
                  ? `Normalized to 1.00 Acre scale within ${activeGroup?.cropGroup || 'crop'}`
                  : `Exact harvest recorded on your land within ${activeGroup?.cropGroup || 'crop'}`}
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F8F7F2] border border-[#E5E2D9] text-[#4B5563]">
              {unitConfig.unitLabel}
            </span>
          </div>

          <div className="overflow-x-auto ledger-scroll">
            <div
              className="h-64 sm:h-80"
              style={{
                minWidth: groupedBar.labels.length > 5 ? `${groupedBar.labels.length * 74}px` : '100%',
              }}
            >
              {groupedBar.labels.length > 0 ? (
                <Bar data={groupedBar} options={barOptions} />
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-[#6B7280]">
                  No harvest logs match the active filters.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bento-card lg:col-span-5 rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2 text-[#D97706]">
                <TrendingUp className="w-5 h-5" />
                <h3 className="font-display text-lg font-bold text-[#1F2937]">
                  {activeGroup ? `${activeGroup.cropGroup} ` : ''}Multi-Year Trend
                </h3>
              </div>
              <p className="text-xs text-[#4B5563] mt-0.5">
                Track yield trajectory across years without cross-crop bias
              </p>
            </div>
          </div>

          <div className="h-64 sm:h-80">
            {trendData.labels.length > 0 ? (
              <Line data={trendData} options={lineOptions} />
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-[#6B7280]">
                No trend data for the current selection.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
