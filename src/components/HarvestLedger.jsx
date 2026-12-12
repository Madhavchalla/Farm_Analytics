import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  CloudRain,
  Download,
  Edit3,
  Printer,
  Search,
  Sun,
  Trash2,
} from 'lucide-react';
import { exportHarvestsToCSV, formatINR } from '../utils/analytics';

export default function HarvestLedger({
  harvests,
  onEditHarvest,
  onDeleteHarvest,
}) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('year');
  const [sortDir, setSortDir] = useState('desc');

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? harvests.filter(
          (h) =>
            h.plotName.toLowerCase().includes(q) ||
            h.cropVariety.toLowerCase().includes(q) ||
            (h.paddyCondition || '').toLowerCase().includes(q) ||
            h.season.toLowerCase().includes(q) ||
            String(h.year).includes(q) ||
            (h.notes || '').toLowerCase().includes(q)
        )
      : harvests;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'year') {
        cmp = a.year - b.year || (a.season === b.season ? 0 : a.season === 'Sarva' ? -1 : 1);
      } else if (sortKey === 'plotName') {
        cmp = a.plotName.localeCompare(b.plotName);
      } else if (sortKey === 'yieldPerAcreBags') {
        cmp = a.yieldPerAcreQuintals - b.yieldPerAcreQuintals;
      } else if (sortKey === 'netProfit') {
        cmp = a.netProfit - b.netProfit;
      } else if (sortKey === 'yieldBags') {
        cmp = a.yieldQuintals - b.yieldQuintals;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [harvests, search, sortKey, sortDir]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <section
      aria-label="Harvest History Ledger"
      className="bento-card rounded-2xl bg-white border border-[#E5E2D9] shadow-sm overflow-hidden"
    >
      {/* Header & Report Export Controls */}
      <div className="p-5 border-b border-[#E5E2D9] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937]">
            Seasonal Harvest History Ledger
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
            Showing {visibleRows.length} {visibleRows.length === 1 ? 'record' : 'records'} •
            Persisted in SQLite database across every Sarva &amp; Dalva season
          </p>
        </div>

        <div className="no-print flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plot, variety, year..."
              className="w-full min-h-[48px] pl-10 pr-3.5 rounded-xl bg-[#F8F7F2] border border-[#E5E2D9] text-sm text-[#1F2937] placeholder:text-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
            />
          </div>

          <button
            type="button"
            onClick={() => exportHarvestsToCSV(visibleRows)}
            className="min-h-[48px] px-4 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Generate Farmer Report (CSV)
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[48px] px-4 rounded-xl bg-[#F8F7F2] hover:bg-[#EFECE3] border border-[#D8D3C4] text-[#1F2937] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto ledger-scroll">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-[#F8F7F2] border-b border-[#E5E2D9] text-xs font-bold uppercase tracking-wider text-[#4B5563]">
              <th className="py-3.5 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort('year')}
                  className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer"
                >
                  Year / Season
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3.5 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort('plotName')}
                  className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer"
                >
                  Plot &amp; Size
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3.5 px-4">Crop / Variety</th>
              <th className="py-3.5 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('yieldBags')}
                  className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer ml-auto"
                >
                  Raw Yield
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3.5 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('yieldPerAcreBags')}
                  className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer ml-auto"
                >
                  Yield / Acre
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="py-3.5 px-4 text-right">Cost / Price</th>
              <th className="py-3.5 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('netProfit')}
                  className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer ml-auto"
                >
                  Net Profit
                  <ArrowUpDown className="w-3.5 h-3.5" />
                </button>
              </th>
              <th className="no-print py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F1EFE7] text-sm">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-[#6B7280]">
                  No harvest entries match your current filter or search query.
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => {
                const isSarva = row.season === 'Sarva';
                return (
                  <tr key={row.id} className="hover:bg-[#FAF9F5] transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-[#1F2937]">{row.year}</div>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                          isSarva
                            ? 'bg-emerald-50 text-[#1B5E20] border border-emerald-200'
                            : 'bg-amber-50 text-[#B45309] border border-amber-200'
                        }`}
                      >
                        {isSarva ? (
                          <CloudRain className="w-3 h-3" />
                        ) : (
                          <Sun className="w-3 h-3" />
                        )}
                        {row.season}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-[#1F2937]">{row.plotName}</div>
                      <div className="text-xs text-[#6B7280]">
                        {row.areaUnit === 'Cents'
                          ? `${row.rawArea} Cents (${row.areaInAcres.toFixed(2)} Ac)`
                          : `${row.areaInAcres.toFixed(2)} Acres`}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#1F2937]">{row.cropVariety}</span>
                        {row.paddyCondition && (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              row.paddyCondition === 'Dry Paddy'
                                ? 'bg-emerald-50 text-[#1B5E20] border-emerald-200'
                                : 'bg-amber-50 text-amber-900 border-amber-200'
                            }`}
                          >
                            {row.paddyCondition}
                          </span>
                        )}
                      </div>
                      {row.notes && (
                        <div className="text-xs text-[#6B7280] max-w-xs truncate mt-0.5" title={row.notes}>
                          {row.notes}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="font-bold text-[#1F2937]">
                        {Number(row.yieldAmount).toFixed(1)} {row.yieldUnit}
                      </div>
                      {row.isPaddy && row.yieldUnit === 'Quintals' && row.yieldBags !== null && (
                        <div className="text-xs text-[#6B7280]">
                          = {row.yieldBags.toFixed(1)} Bags (75kg)
                        </div>
                      )}
                      {!row.isPaddy && (
                        <div className="text-xs text-[#6B7280]">
                          = {Math.round(row.yieldKg)} kg
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {row.isPaddy && row.yieldPerAcreBags !== null ? (
                        <>
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#E8F5E9] text-[#1B5E20] font-extrabold text-sm">
                            {row.yieldPerAcreBags.toFixed(1)} B/Ac
                          </span>
                          <div className="text-[11px] text-[#6B7280] mt-0.5">
                            {row.yieldPerAcreQuintals.toFixed(1)} Qtl/Ac
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#E8F5E9] text-[#1B5E20] font-extrabold text-sm">
                            {row.yieldPerAcreQuintals.toFixed(1)} Qtl/Ac
                          </span>
                          <div className="text-[11px] text-[#6B7280] mt-0.5">
                            {Math.round(row.yieldPerAcreKg)} kg/Ac
                          </div>
                        </>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="text-xs text-[#4B5563]">
                        Cost: <span className="font-semibold text-[#1F2937]">{formatINR(row.inputCost)}</span>
                      </div>
                      <div className="text-xs text-[#4B5563]">
                        Rate: <span className="font-semibold text-[#1F2937]">{formatINR(row.sellingPrice)}</span>/unit
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div
                        className={`font-extrabold ${
                          row.netProfit >= 0 ? 'text-[#1B5E20]' : 'text-red-700'
                        }`}
                      >
                        {formatINR(row.netProfit)}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">
                        {formatINR(row.netProfitPerAcre)} / Acre
                      </div>
                    </td>

                    <td className="no-print py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditHarvest(row)}
                          title="Edit harvest entry"
                          className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E5E2D9] hover:bg-[#F8F7F2] text-[#4B5563] hover:text-[#1F2937] inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteHarvest(row)}
                          title="Delete harvest entry"
                          className="min-h-[48px] min-w-[48px] rounded-xl border border-[#E5E2D9] hover:bg-red-50 text-[#6B7280] hover:text-red-700 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
