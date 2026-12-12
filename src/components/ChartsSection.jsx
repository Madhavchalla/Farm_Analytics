import React, { useMemo } from 'react';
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

export default function ChartsSection({ filteredHarvests, plots, displayMode }) {
  const { useBags, shortUnit, chartAxisLabel, benchmark } = displayMode;
  const rawShort = useBags ? 'Bags' : 'Qtl';

  // Chart 1: Grouped Bar Chart — Normalized Yield/Acre per Plot grouped by Year & Season
  const groupedBar = useMemo(() => {
    const periodKeys = [];
    const seen = new Set();

    const sorted = [...filteredHarvests].sort((a, b) => {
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
      filteredHarvests.some((h) => h.plotId === p.id)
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
        const avgNorm =
          matches.reduce((s, m) => s + getNormalizedValue(m, useBags), 0) / matches.length;
        const totalRaw = matches.reduce((s, m) => s + getRawValue(m, useBags), 0);
        const avgProfit =
          matches.reduce((s, m) => s + m.netProfitPerAcre, 0) / matches.length;
        recordsByKey[key] = {
          avgNorm,
          totalRaw,
          areaInAcres: plot.areaInAcres,
          avgProfit,
          variety: matches[0].cropVariety,
        };
        return Number(avgNorm.toFixed(2));
      });

      return {
        label: `${getPlotLabel(plot)} (${Number(plot.areaInAcres).toFixed(2)} Ac)`,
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
  }, [filteredHarvests, plots, useBags]);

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
              return `${ctx.dataset.label}: ${info.avgNorm.toFixed(1)} ${shortUnit} (${info.variety} • Raw: ${info.totalRaw.toFixed(
                1
              )} ${rawShort} • Net: ${formatINR(info.avgProfit)}/Ac)`;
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
    [shortUnit, rawShort, chartAxisLabel, benchmark]
  );

  // Chart 2: Multi-Year Trend Line Chart — Sarva vs Dalva trajectory
  const trendData = useMemo(() => {
    const years = [...new Set(filteredHarvests.map((h) => h.year))].sort((a, b) => a - b);

    const calcSeasonAvg = (yr, season) => {
      const rows = filteredHarvests.filter((h) => h.year === yr && h.season === season);
      if (!rows.length) return null;
      return Number(
        (rows.reduce((s, r) => s + getNormalizedValue(r, useBags), 0) / rows.length).toFixed(2)
      );
    };

    return {
      labels: years.map(String),
      datasets: [
        {
          label: 'Sarva (Kharif / Monsoon)',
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
        },
        {
          label: 'Dalva (Rabi / Winter-Summer)',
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
        },
      ],
    };
  }, [filteredHarvests, useBags]);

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
    <section aria-label="Yield Analytics Charts" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Chart 1: Normalized Plot Productivity Grouped Bar */}
      <div className="bento-card lg:col-span-7 rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2 text-[#1B5E20]">
              <BarChart3 className="w-5 h-5" />
              <h3 className="font-display text-lg font-bold text-[#1F2937]">
                Normalized Yield per Acre by Plot
              </h3>
            </div>
            <p className="text-xs text-[#4B5563] mt-0.5">
              Fair comparison: smaller plots (e.g., 80 Cents) normalized to a 1.00 Acre baseline
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F8F7F2] border border-[#E5E2D9] text-[#4B5563]">
            {displayMode.unitLabel}
          </span>
        </div>

        <div className="h-72 sm:h-80">
          {groupedBar.labels.length > 0 ? (
            <Bar data={groupedBar} options={barOptions} />
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-[#6B7280]">
              No harvest logs match the active filters.
            </div>
          )}
        </div>
      </div>

      {/* Chart 2: Sarva vs Dalva Multi-Year Trajectory */}
      <div className="bento-card lg:col-span-5 rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2 text-[#D97706]">
              <TrendingUp className="w-5 h-5" />
              <h3 className="font-display text-lg font-bold text-[#1F2937]">
                Sarva vs. Dalva Multi-Year Trend
              </h3>
            </div>
            <p className="text-xs text-[#4B5563] mt-0.5">
              Track seasonal soil &amp; weather momentum across years
            </p>
          </div>
        </div>

        <div className="h-72 sm:h-80">
          {trendData.labels.length > 0 ? (
            <Line data={trendData} options={lineOptions} />
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-[#6B7280]">
              No seasonal trend data for the current selection.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
