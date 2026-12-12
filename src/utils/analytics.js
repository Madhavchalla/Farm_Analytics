export const KG_PER_BAG = 75;
export const QUINTAL_PER_BAG = 0.75;

export function isPaddyCrop(cropVariety) {
  return /paddy/i.test(String(cropVariety || ''));
}

export function getCropGroupKey(cropVariety) {
  const raw = String(cropVariety || '').trim();
  if (isPaddyCrop(raw)) return 'Paddy';
  return raw || 'Other Crop';
}

export function getCropUnitConfig(cropGroupKey, records = [], metricMode = 'actual') {
  const isPaddy = isPaddyCrop(cropGroupKey);
  const isPerAcre = metricMode === 'perAcre';

  if (isPaddy) {
    return {
      cropGroup: cropGroupKey,
      isPaddy: true,
      useBags: true,
      isPerAcre,
      unitLabel: isPerAcre ? 'Bags/Acre' : 'Bags (75kg)',
      shortUnit: isPerAcre ? 'B/Ac' : 'Bags',
      rawShort: 'Bags',
      chartAxisLabel: isPerAcre
        ? 'Normalized Yield (75kg Bags / Acre)'
        : 'Actual Harvest Yield (75kg Bags)',
      benchmark: 40,
    };
  }

  const vals = records.map((r) =>
    isPerAcre ? r.yieldPerAcreQuintals || 0 : r.yieldQuintals || 0
  );
  const peakQtl = vals.length ? Math.max(8, ...vals) : 10;
  const benchmark = peakQtl > 10 ? Math.ceil(peakQtl / 5) * 5 : 10;

  return {
    cropGroup: cropGroupKey,
    isPaddy: false,
    useBags: false,
    isPerAcre,
    unitLabel: isPerAcre ? 'Quintals/Acre' : 'Quintals',
    shortUnit: isPerAcre ? 'Qtl/Ac' : 'Qtl',
    rawShort: 'Qtl',
    chartAxisLabel: isPerAcre
      ? 'Normalized Yield (Quintals / Acre)'
      : 'Actual Harvest Yield (Quintals)',
    benchmark,
  };
}

export function toAcres(rawArea, areaUnit) {
  const n = Number(rawArea) || 0;
  return areaUnit === 'Cents' ? n / 100 : n;
}

export function normalizeYieldToBags(yieldAmount, yieldUnit) {
  const amt = Number(yieldAmount) || 0;
  return yieldUnit === 'Quintals' ? amt / QUINTAL_PER_BAG : amt;
}

export function normalizeYieldToQuintals(yieldAmount, yieldUnit) {
  const amt = Number(yieldAmount) || 0;
  return yieldUnit === 'Quintals' ? amt : amt * QUINTAL_PER_BAG;
}

export function getPlotLabel(plot) {
  if (!plot) return 'Unknown Plot';
  const name = String(plot.name ?? '').trim();
  if (name) return name;
  const village = String(plot.village ?? '').trim();
  if (village) return village;
  return plot.id ? `Plot #${plot.id}` : 'Unnamed Plot';
}

export function formatShortArea(rawArea, areaUnit, areaInAcres) {
  if (areaUnit === 'Cents') {
    return `${Number(rawArea)} Cents`;
  }
  const ac = Number(areaInAcres ?? rawArea);
  return `${ac} ${ac === 1 ? 'Acre' : 'Acres'}`;
}

export function enrichHarvest(harvest, plotsById) {
  const plot = plotsById[harvest.plotId];
  const areaInAcres = Number(harvest.areaInAcres ?? plot?.areaInAcres ?? 1);
  const rawArea = Number(harvest.rawArea ?? plot?.rawArea ?? areaInAcres);
  const areaUnit = harvest.areaUnit ?? plot?.areaUnit ?? 'Acres';
  const isPaddy = isPaddyCrop(harvest.cropVariety);
  const cropGroup = getCropGroupKey(harvest.cropVariety);

  const yieldQuintals = normalizeYieldToQuintals(harvest.yieldAmount, harvest.yieldUnit);
  const yieldKg = yieldQuintals * 100;
  const yieldBags = isPaddy
    ? normalizeYieldToBags(harvest.yieldAmount, harvest.yieldUnit)
    : null;

  const yieldPerAcreQuintals = areaInAcres > 0 ? yieldQuintals / areaInAcres : 0;
  const yieldPerAcreKg = areaInAcres > 0 ? yieldKg / areaInAcres : 0;
  const yieldPerAcreBags =
    isPaddy && areaInAcres > 0 && yieldBags !== null ? yieldBags / areaInAcres : null;

  const grossRevenue = Number(harvest.yieldAmount) * Number(harvest.sellingPrice);
  const inputCost = Number(harvest.inputCost);
  const netProfit = grossRevenue - inputCost;
  const netProfitPerAcre = areaInAcres > 0 ? netProfit / areaInAcres : 0;
  const roiPct = inputCost > 0 ? (netProfit / inputCost) * 100 : 0;

  return {
    ...harvest,
    isPaddy,
    cropGroup,
    plotName: harvest.plotName || getPlotLabel(plot),
    plotVillage: harvest.plotVillage || plot?.village || '',
    rawArea,
    areaUnit,
    areaInAcres,
    plotSizeShort: formatShortArea(rawArea, areaUnit, areaInAcres),
    yieldBags,
    yieldQuintals,
    yieldKg,
    yieldPerAcreBags,
    yieldPerAcreQuintals,
    yieldPerAcreKg,
    grossRevenue,
    netProfit,
    netProfitPerAcre,
    roiPct,
  };
}

export function getNormalizedValue(row, useBags) {
  if (!row) return 0;
  return useBags && row.yieldPerAcreBags !== null
    ? row.yieldPerAcreBags
    : row.yieldPerAcreQuintals;
}

export function getRawValue(row, useBags) {
  if (!row) return 0;
  return useBags && row.yieldBags !== null ? row.yieldBags : row.yieldQuintals;
}

export function getDisplayValue(row, useBags, metricMode = 'actual') {
  return metricMode === 'perAcre'
    ? getNormalizedValue(row, useBags)
    : getRawValue(row, useBags);
}

/**
 * Computes completely independent metrics for a single crop group (e.g. Paddy OR Black Gram).
 */
export function computeSingleCropMetrics(
  cropGroup,
  cropRecords,
  allCropRecords,
  plots,
  metricMode = 'actual'
) {
  const unitConfig = getCropUnitConfig(cropGroup, cropRecords, metricMode);
  const { useBags } = unitConfig;

  const avgOf = (rows) => {
    if (!rows.length) return 0;
    return (
      rows.reduce((sum, r) => sum + getDisplayValue(r, useBags, metricMode), 0) /
      rows.length
    );
  };

  const avgYield = avgOf(cropRecords);

  const years = [...new Set(cropRecords.map((h) => h.year))].sort((a, b) => a - b);
  let yoyGrowthPct = null;
  let yoyLabel = 'Single-year data';

  if (years.length >= 2) {
    const latestYear = years[years.length - 1];
    const prevYear = years[years.length - 2];
    const latestAvg = avgOf(cropRecords.filter((h) => h.year === latestYear));
    const prevAvg = avgOf(cropRecords.filter((h) => h.year === prevYear));
    if (prevAvg > 0) {
      yoyGrowthPct = ((latestAvg - prevAvg) / prevAvg) * 100;
      yoyLabel = `${latestYear} vs ${prevYear}`;
    }
  } else if (years.length === 1) {
    const targetYear = years[0];
    const prevYear = targetYear - 1;
    const prevRecords = allCropRecords.filter((h) => h.year === prevYear);
    if (prevRecords.length > 0) {
      const prevAvg = avgOf(prevRecords);
      if (prevAvg > 0) {
        yoyGrowthPct = ((avgYield - prevAvg) / prevAvg) * 100;
        yoyLabel = `${targetYear} vs ${prevYear}`;
      }
    }
  }

  // Same-crop plot comparison: ALWAYS rank Top Performing Land fairly by per-acre rate (yield ÷ acres)
  const plotComparisons = plots
    .map((plot) => {
      const rows = cropRecords.filter((h) => h.plotId === plot.id);
      if (!rows.length) return null;
      const avgVal = avgOf(rows);
      const avgRaw = rows.reduce((s, r) => s + getRawValue(r, useBags), 0) / rows.length;
      const avgPerAcre =
        rows.reduce((s, r) => s + getNormalizedValue(r, useBags), 0) / rows.length;
      const avgProfitPerAcre =
        rows.reduce((s, r) => s + r.netProfitPerAcre, 0) / rows.length;
      const bestRow = rows.reduce(
        (best, cur) =>
          !best ||
            getDisplayValue(cur, useBags, metricMode) >
            getDisplayValue(best, useBags, metricMode)
            ? cur
            : best,
        null
      );
      return {
        plot,
        entries: rows.length,
        avgValue: avgVal,
        avgRaw,
        avgPerAcre,
        avgProfitPerAcre,
        bestVariety: bestRow?.cropVariety || '—',
        peakValue: bestRow ? getDisplayValue(bestRow, useBags, metricMode) : 0,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.avgPerAcre - a.avgPerAcre);

  const topPlot = plotComparisons[0] || null;
  const runnerUpPlot = plotComparisons[1] || null;
  const topPlotLead =
    topPlot && runnerUpPlot ? topPlot.avgPerAcre - runnerUpPlot.avgPerAcre : 0;

  const highestRecord = cropRecords.reduce(
    (best, cur) =>
      !best ||
        getDisplayValue(cur, useBags, metricMode) >
        getDisplayValue(best, useBags, metricMode)
        ? cur
        : best,
    null
  );

  return {
    cropGroup,
    unitConfig,
    records: cropRecords,
    avgYield,
    yoyGrowthPct,
    yoyLabel,
    plotComparisons,
    topPlot,
    runnerUpPlot,
    topPlotLead,
    highestYieldYear: highestRecord
      ? {
        year: highestRecord.year,
        season: highestRecord.season,
        plotName: highestRecord.plotName,
        plotSizeShort: highestRecord.plotSizeShort,
        cropVariety: highestRecord.cropVariety,
        paddyCondition: highestRecord.paddyCondition || '',
        displayValue: getDisplayValue(highestRecord, useBags, metricMode),
        actualValue: getRawValue(highestRecord, useBags),
        perAcreValue: getNormalizedValue(highestRecord, useBags),
      }
      : null,
  };
}

/**
 * Computes the 4-category cumulative yield totals:
 * 1) Total Paddy Yield
 * 2) Total Black Gram (or secondary pulse/crop) Yield
 * 3) Location totals per plot (independent per crop, zero cross-crop mixing)
 */
export function computeCategoryTotals(filteredHarvests, plots) {
  const paddyRows = filteredHarvests.filter((h) => h.isPaddy);
  const paddyTotalBags = paddyRows.reduce((s, r) => s + (r.yieldBags || 0), 0);
  const paddyTotalQtl = paddyRows.reduce((s, r) => s + r.yieldQuintals, 0);
  const paddyRawBags = paddyRows
    .filter((r) => r.paddyCondition === 'Raw Paddy')
    .reduce((s, r) => s + (r.yieldBags || 0), 0);
  const paddyDryBags = paddyRows
    .filter((r) => r.paddyCondition === 'Dry Paddy')
    .reduce((s, r) => s + (r.yieldBags || 0), 0);

  const nonPaddyRows = filteredHarvests.filter((h) => !h.isPaddy);
  const blackGramRows = nonPaddyRows.filter((h) => /black gram/i.test(h.cropVariety));
  const secondaryRows = blackGramRows.length ? blackGramRows : nonPaddyRows;
  const secondaryLabel = blackGramRows.length
    ? 'Black Gram'
    : secondaryRows[0]?.cropGroup || 'Black Gram';
  const secondaryTotalQtl = secondaryRows.reduce((s, r) => s + r.yieldQuintals, 0);
  const secondaryTotalKg = secondaryTotalQtl * 100;

  const locationTotals = plots.map((plot) => {
    const rows = filteredHarvests.filter((h) => h.plotId === plot.id);
    const locPaddyBags = rows
      .filter((r) => r.isPaddy)
      .reduce((s, r) => s + (r.yieldBags || 0), 0);
    const locPaddyQtl = rows
      .filter((r) => r.isPaddy)
      .reduce((s, r) => s + r.yieldQuintals, 0);
    const locPulseQtl = rows
      .filter((r) => !r.isPaddy)
      .reduce((s, r) => s + r.yieldQuintals, 0);
    const locPulseKg = locPulseQtl * 100;

    return {
      plot,
      label: getPlotLabel(plot),
      sizeShort: formatShortArea(plot.rawArea, plot.areaUnit, plot.areaInAcres),
      entries: rows.length,
      paddyBags: locPaddyBags,
      paddyQtl: locPaddyQtl,
      paddySharePct: paddyTotalBags > 0 ? (locPaddyBags / paddyTotalBags) * 100 : 0,
      secondaryQtl: locPulseQtl,
      secondaryKg: locPulseKg,
      secondarySharePct:
        secondaryTotalQtl > 0 ? (locPulseQtl / secondaryTotalQtl) * 100 : 0,
    };
  });

  return {
    paddy: {
      entries: paddyRows.length,
      totalBags: paddyTotalBags,
      totalQtl: paddyTotalQtl,
      rawBags: paddyRawBags,
      dryBags: paddyDryBags,
    },
    secondary: {
      label: secondaryLabel,
      entries: secondaryRows.length,
      totalQtl: secondaryTotalQtl,
      totalKg: secondaryTotalKg,
    },
    locations: locationTotals,
  };
}

export function computeDashboardMetrics(
  filteredHarvests,
  allHarvests,
  plots,
  metricMode = 'actual'
) {
  const totalAcres = plots.reduce((sum, p) => sum + Number(p.areaInAcres || 0), 0);

  const count = filteredHarvests.length;
  const totalRevenue = filteredHarvests.reduce((sum, h) => sum + h.grossRevenue, 0);
  const totalInputCost = filteredHarvests.reduce((sum, h) => sum + Number(h.inputCost || 0), 0);
  const totalNetProfit = totalRevenue - totalInputCost;
  const avgNetProfitPerAcre =
    count > 0
      ? filteredHarvests.reduce((sum, h) => sum + h.netProfitPerAcre, 0) / count
      : 0;
  const avgNetProfitActual = count > 0 ? totalNetProfit / count : 0;

  const groupKeys = [...new Set(filteredHarvests.map((h) => h.cropGroup))];
  groupKeys.sort((a, b) => {
    if (a === 'Paddy') return -1;
    if (b === 'Paddy') return 1;
    return a.localeCompare(b);
  });

  const cropGroups = groupKeys.map((key) =>
    computeSingleCropMetrics(
      key,
      filteredHarvests.filter((h) => h.cropGroup === key),
      allHarvests.filter((h) => h.cropGroup === key),
      plots,
      metricMode
    )
  );

  const plotCards = plots.map((plot) => {
    const plotRows = filteredHarvests.filter((h) => h.plotId === plot.id);
    const plotGroupKeys = [...new Set(plotRows.map((r) => r.cropGroup))].sort((a, b) => {
      if (a === 'Paddy') return -1;
      if (b === 'Paddy') return 1;
      return a.localeCompare(b);
    });

    const cropMeters = plotGroupKeys.map((gKey) => {
      const rows = plotRows.filter((r) => r.cropGroup === gKey);
      const unitConfig = getCropUnitConfig(gKey, rows, metricMode);
      const { useBags } = unitConfig;
      const avgVal =
        rows.reduce((s, r) => s + getDisplayValue(r, useBags, metricMode), 0) /
        rows.length;
      const avgRaw =
        rows.reduce((s, r) => s + getRawValue(r, useBags), 0) / rows.length;
      const avgPerAcre =
        rows.reduce((s, r) => s + getNormalizedValue(r, useBags), 0) / rows.length;
      const bestRow = rows.reduce(
        (best, cur) =>
          !best ||
            getDisplayValue(cur, useBags, metricMode) >
            getDisplayValue(best, useBags, metricMode)
            ? cur
            : best,
        null
      );
      const avgProfitPerAcre =
        rows.reduce((s, r) => s + r.netProfitPerAcre, 0) / rows.length;

      return {
        cropGroup: gKey,
        unitConfig,
        entries: rows.length,
        avgDisplayValue: avgVal,
        avgRaw,
        avgPerAcre,
        peakValue: bestRow ? getDisplayValue(bestRow, useBags, metricMode) : 0,
        bestVariety: bestRow?.cropVariety || '—',
        avgProfitPerAcre,
      };
    });

    const totalPlotProfitPerAcre = plotRows.length
      ? plotRows.reduce((s, r) => s + r.netProfitPerAcre, 0) / plotRows.length
      : 0;
    const totalPlotProfitActual = plotRows.length
      ? plotRows.reduce((s, r) => s + r.netProfit, 0) / plotRows.length
      : 0;

    return {
      plot,
      entries: plotRows.length,
      cropMeters,
      avgProfitPerAcre: totalPlotProfitPerAcre,
      avgProfitActual: totalPlotProfitActual,
    };
  });

  const categoryTotals = computeCategoryTotals(filteredHarvests, plots);

  return {
    metricMode,
    totalAcres,
    totalRevenue,
    totalInputCost,
    totalNetProfit,
    avgNetProfitPerAcre,
    avgNetProfitActual,
    cropGroups,
    plotCards,
    categoryTotals,
  };
}

export function formatINR(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatAreaDisplay(plot) {
  if (!plot) return '';
  if (plot.areaUnit === 'Cents') {
    return `${Number(plot.rawArea)} Cents (${Number(plot.areaInAcres).toFixed(2)} Acres)`;
  }
  return `${Number(plot.rawArea)} ${Number(plot.rawArea) === 1 ? 'Acre' : 'Acres'}`;
}

export function exportHarvestsToCSV(enrichedHarvests, filename = 'dhanyatrack-harvest-report.csv') {
  const headers = [
    'Year',
    'Season',
    'Plot Name',
    'Village',
    'Plot Size (Acres)',
    'Crop / Variety',
    'Paddy Condition',
    'Raw Yield',
    'Unit',
    'Normalized Yield (Bags/Acre - Paddy)',
    'Normalized Yield (Quintals/Acre)',
    'Normalized Yield (kg/Acre)',
    'Input Cost (INR)',
    'Selling Price (INR)',
    'Gross Revenue (INR)',
    'Net Profit (INR)',
    'Net Profit per Acre (INR)',
    'Notes',
  ];

  const escapeCSV = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = enrichedHarvests.map((h) => [
    h.year,
    h.season,
    h.plotName,
    h.plotVillage,
    h.areaInAcres.toFixed(2),
    h.cropVariety,
    h.paddyCondition || '—',
    h.yieldAmount,
    h.yieldUnit,
    h.yieldPerAcreBags !== null ? h.yieldPerAcreBags.toFixed(2) : '—',
    h.yieldPerAcreQuintals.toFixed(2),
    Math.round(h.yieldPerAcreKg),
    Math.round(h.inputCost),
    Math.round(h.sellingPrice),
    Math.round(h.grossRevenue),
    Math.round(h.netProfit),
    Math.round(h.netProfitPerAcre),
    h.notes || '',
  ]);

  const csvContent =
    '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
