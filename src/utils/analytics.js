export const KG_PER_BAG = 75;
export const QUINTAL_PER_BAG = 0.75;

export function isPaddyCrop(cropVariety) {
  return /paddy/i.test(String(cropVariety || ''));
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

export function enrichHarvest(harvest, plotsById) {
  const plot = plotsById[harvest.plotId];
  const areaInAcres = Number(harvest.areaInAcres ?? plot?.areaInAcres ?? 1);
  const isPaddy = isPaddyCrop(harvest.cropVariety);

  // Only convert to 75kg Paddy Bags when the crop is Paddy; pulses/other crops stay in Quintals/kg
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
    plotName: harvest.plotName || getPlotLabel(plot),
    plotVillage: harvest.plotVillage || plot?.village || '',
    rawArea: harvest.rawArea ?? plot?.rawArea ?? areaInAcres,
    areaUnit: harvest.areaUnit ?? plot?.areaUnit ?? 'Acres',
    areaInAcres,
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

export function resolveDisplayMode(records) {
  if (!records || records.length === 0) {
    return {
      mode: 'paddy',
      useBags: true,
      unitLabel: 'Bags/Acre',
      shortUnit: 'B/Ac',
      chartAxisLabel: 'Normalized Yield (75kg Bags / Acre)',
      benchmark: 40,
      isMixed: false,
    };
  }

  const allPaddy = records.every((r) => r.isPaddy);
  const allNonPaddy = records.every((r) => !r.isPaddy);

  if (allPaddy) {
    return {
      mode: 'paddy',
      useBags: true,
      unitLabel: 'Bags/Acre',
      shortUnit: 'B/Ac',
      chartAxisLabel: 'Normalized Yield (75kg Bags / Acre)',
      benchmark: 40,
      isMixed: false,
    };
  }

  if (allNonPaddy) {
    const peakQtl = Math.max(8, ...records.map((r) => r.yieldPerAcreQuintals || 0));
    const benchmark = peakQtl > 10 ? Math.ceil(peakQtl / 5) * 5 : 10;
    return {
      mode: 'pulses',
      useBags: false,
      unitLabel: 'Quintals/Acre',
      shortUnit: 'Qtl/Ac',
      chartAxisLabel: 'Normalized Yield (Quintals / Acre)',
      benchmark,
      isMixed: false,
    };
  }

  // Mixed Paddy + Pulses: use universal Quintals (100 kg) per Acre so weights are comparable
  return {
    mode: 'mixed',
    useBags: false,
    unitLabel: 'Quintals/Acre',
    shortUnit: 'Qtl/Ac',
    chartAxisLabel: 'Normalized Yield (Quintals / Acre — All Crops)',
    benchmark: 30,
    isMixed: true,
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

export function computeDashboardMetrics(filteredHarvests, allHarvests, plots) {
  const totalAcres = plots.reduce((sum, p) => sum + Number(p.areaInAcres || 0), 0);
  const displayMode = resolveDisplayMode(filteredHarvests);
  const { useBags } = displayMode;

  const avgOf = (rows) => {
    if (!rows.length) return 0;
    return rows.reduce((sum, r) => sum + getNormalizedValue(r, useBags), 0) / rows.length;
  };

  const count = filteredHarvests.length;
  const avgYieldPerAcre = avgOf(filteredHarvests);

  const totalRevenue = filteredHarvests.reduce((sum, h) => sum + h.grossRevenue, 0);
  const totalInputCost = filteredHarvests.reduce((sum, h) => sum + Number(h.inputCost || 0), 0);
  const totalNetProfit = totalRevenue - totalInputCost;
  const avgNetProfitPerAcre =
    count > 0
      ? filteredHarvests.reduce((sum, h) => sum + h.netProfitPerAcre, 0) / count
      : 0;

  // YoY growth
  const yearsInFiltered = [...new Set(filteredHarvests.map((h) => h.year))].sort((a, b) => a - b);
  let yoyGrowthPct = null;
  let yoyLabel = 'vs prior year';

  if (yearsInFiltered.length >= 2) {
    const latestYear = yearsInFiltered[yearsInFiltered.length - 1];
    const prevYear = yearsInFiltered[yearsInFiltered.length - 2];
    const latestAvg = avgOf(filteredHarvests.filter((h) => h.year === latestYear));
    const prevAvg = avgOf(filteredHarvests.filter((h) => h.year === prevYear));
    if (prevAvg > 0) {
      yoyGrowthPct = ((latestAvg - prevAvg) / prevAvg) * 100;
      yoyLabel = `${latestYear} vs ${prevYear}`;
    }
  } else if (yearsInFiltered.length === 1) {
    const targetYear = yearsInFiltered[0];
    const prevYear = targetYear - 1;
    // Compare same crop mix where possible
    const sameCropPrev = allHarvests.filter(
      (h) =>
        h.year === prevYear &&
        (displayMode.mode !== 'pulses' ? true : !h.isPaddy) &&
        (displayMode.mode !== 'paddy' ? true : h.isPaddy)
    );
    if (sameCropPrev.length > 0) {
      const prevAvg = avgOf(sameCropPrev);
      if (prevAvg > 0) {
        yoyGrowthPct = ((avgYieldPerAcre - prevAvg) / prevAvg) * 100;
        yoyLabel = `${targetYear} vs ${prevYear}`;
      }
    }
  }

  // Top performing land by normalized yield/acre
  const plotStats = plots.map((plot) => {
    const rows = filteredHarvests.filter((h) => h.plotId === plot.id);
    const avgNorm = avgOf(rows);
    const avgRaw = rows.length
      ? rows.reduce((s, r) => s + getRawValue(r, useBags), 0) / rows.length
      : 0;
    const avgProfitPerAcre = rows.length
      ? rows.reduce((s, r) => s + r.netProfitPerAcre, 0) / rows.length
      : 0;
    const bestRow = rows.reduce(
      (best, cur) =>
        !best || getNormalizedValue(cur, useBags) > getNormalizedValue(best, useBags)
          ? cur
          : best,
      null
    );
    return {
      plot,
      entries: rows.length,
      avgNormalizedPerAcre: avgNorm,
      avgRaw,
      avgProfitPerAcre,
      bestVariety: bestRow?.cropVariety || '—',
      peakPerAcre: bestRow ? getNormalizedValue(bestRow, useBags) : 0,
    };
  });

  const rankedPlots = [...plotStats]
    .filter((s) => s.entries > 0)
    .sort((a, b) => b.avgNormalizedPerAcre - a.avgNormalizedPerAcre);

  const topPlot = rankedPlots[0] || null;
  const runnerUpPlot = rankedPlots[1] || null;
  const topPlotLead =
    topPlot && runnerUpPlot
      ? topPlot.avgNormalizedPerAcre - runnerUpPlot.avgNormalizedPerAcre
      : 0;

  // Season Champion (Sarva vs Dalva)
  const sarvaRows = filteredHarvests.filter((h) => h.season === 'Sarva');
  const dalvaRows = filteredHarvests.filter((h) => h.season === 'Dalva');
  const sarvaAvg = avgOf(sarvaRows);
  const dalvaAvg = avgOf(dalvaRows);
  let seasonChampion = 'Balanced';
  let seasonLeadPct = 0;
  if (sarvaAvg > 0 && dalvaAvg > 0) {
    if (dalvaAvg >= sarvaAvg) {
      seasonChampion = 'Dalva';
      seasonLeadPct = ((dalvaAvg - sarvaAvg) / sarvaAvg) * 100;
    } else {
      seasonChampion = 'Sarva';
      seasonLeadPct = ((sarvaAvg - dalvaAvg) / dalvaAvg) * 100;
    }
  } else if (sarvaAvg > 0) {
    seasonChampion = 'Sarva';
  } else if (dalvaAvg > 0) {
    seasonChampion = 'Dalva';
  }

  return {
    totalAcres,
    displayMode,
    avgYieldPerAcre,
    yoyGrowthPct,
    yoyLabel,
    totalRevenue,
    totalInputCost,
    totalNetProfit,
    avgNetProfitPerAcre,
    topPlot,
    runnerUpPlot,
    topPlotLead,
    sarvaAvg,
    dalvaAvg,
    seasonChampion,
    seasonLeadPct,
    plotStats,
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
