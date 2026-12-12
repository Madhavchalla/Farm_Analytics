import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowUpDown,
  ChevronRight,
  CloudRain,
  Download,
  Edit3,
  History,
  LayoutGrid,
  Printer,
  Search,
  Sun,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { exportHarvestsToCSV, formatINR } from '../utils/analytics';

export default function HarvestLedger({
  harvests,
  onEditHarvest,
  onDeleteHarvest,
  externalOpenSignal = 0,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState('timeline'); // 'timeline' | 'table'
  const [drawerCropChip, setDrawerCropChip] = useState('All');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState('year');
  const [sortDir, setSortDir] = useState('desc');

  const triggerCardRef = useRef(null);
  const backdropRef = useRef(null);
  const drawerRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (externalOpenSignal > 0) {
      setIsOpen(true);
    }
  }, [externalOpenSignal]);

  // Subtle advancing shimmer on the compact trigger card
  useEffect(() => {
    if (!triggerCardRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.history-shimmer',
        { xPercent: -100 },
        {
          xPercent: 220,
          duration: 2.8,
          repeat: -1,
          repeatDelay: 2.5,
          ease: 'power2.inOut',
        }
      );
    }, triggerCardRef);
    return () => ctx.revert();
  }, []);

  // GSAP Slide-Over Drawer entrance & Escape key handler
  useEffect(() => {
    if (!isOpen) return;

    const handleKey = (e) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKey);

    const ctx = gsap.context(() => {
      if (backdropRef.current) {
        gsap.fromTo(
          backdropRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.25, ease: 'power2.out' }
        );
      }
      if (drawerRef.current) {
        gsap.fromTo(
          drawerRef.current,
          { xPercent: 100 },
          { xPercent: 0, duration: 0.42, ease: 'power3.out' }
        );
      }
    });

    return () => {
      window.removeEventListener('keydown', handleKey);
      ctx.revert();
    };
  }, [isOpen]);

  const handleClose = () => {
    if (!drawerRef.current || !backdropRef.current) {
      setIsOpen(false);
      return;
    }
    gsap.to(backdropRef.current, { opacity: 0, duration: 0.2, ease: 'power2.in' });
    gsap.to(drawerRef.current, {
      xPercent: 100,
      duration: 0.28,
      ease: 'power3.in',
      onComplete: () => setIsOpen(false),
    });
  };

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const cropChips = useMemo(() => {
    const groups = [...new Set(harvests.map((h) => h.cropGroup || h.cropVariety))];
    groups.sort((a, b) => (a === 'Paddy' ? -1 : b === 'Paddy' ? 1 : a.localeCompare(b)));
    return ['All', ...groups];
  }, [harvests]);

  useEffect(() => {
    if (!cropChips.includes(drawerCropChip)) {
      setDrawerCropChip('All');
    }
  }, [cropChips, drawerCropChip]);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = harvests.filter((h) => {
      if (drawerCropChip !== 'All' && (h.cropGroup || h.cropVariety) !== drawerCropChip) {
        return false;
      }
      if (!q) return true;
      return (
        h.plotName.toLowerCase().includes(q) ||
        h.cropVariety.toLowerCase().includes(q) ||
        (h.paddyCondition || '').toLowerCase().includes(q) ||
        h.season.toLowerCase().includes(q) ||
        String(h.year).includes(q) ||
        (h.notes || '').toLowerCase().includes(q)
      );
    });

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
  }, [harvests, drawerCropChip, search, sortKey, sortDir]);

  // Group rows by year for clean Timeline view inside the drawer
  const groupedByYear = useMemo(() => {
    const map = new Map();
    for (const row of visibleRows) {
      if (!map.has(row.year)) map.set(row.year, []);
      map.get(row.year).push(row);
    }
    return Array.from(map.entries());
  }, [visibleRows]);

  // Stagger-animate items inside the drawer when opened or filtered
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.history-anim-item',
        { y: 14, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.35,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform',
        }
      );
    }, listRef);
    return () => ctx.revert();
  }, [isOpen, viewMode, drawerCropChip, visibleRows.length]);

  const paddyCount = harvests.filter((h) => h.isPaddy).length;
  const nonPaddyCount = harvests.length - paddyCount;
  const latestYear = harvests.length ? Math.max(...harvests.map((h) => h.year)) : null;

  return (
    <>
      {/* Compact, Clean Trigger Card on Main Dashboard */}
      <section
        ref={triggerCardRef}
        aria-label="Seasonal Harvest History Trigger"
        className="no-print bento-card relative overflow-hidden rounded-2xl bg-white border border-[#E5E2D9] p-5 shadow-sm"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1B5E20] via-[#F59E0B] to-[#1B5E20] overflow-hidden">
          <div className="history-shimmer w-1/3 h-full bg-gradient-to-r from-transparent via-white/80 to-transparent" />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-1">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] text-[#1B5E20] border border-[#C8E6C9] flex items-center justify-center shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#1F2937]">
                  Seasonal Harvest History Vault
                </h2>
                <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                  {harvests.length} {harvests.length === 1 ? 'Record' : 'Records'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
                {harvests.length === 0
                  ? 'No harvest logs saved yet. Click "Add Harvest Entry" above to begin.'
                  : `${paddyCount} Paddy • ${nonPaddyCount} Black Gram / Other${
                      latestYear ? ` • Latest: ${latestYear}` : ''
                    } — kept tucked away so your analytics stay clean`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportHarvestsToCSV(harvests)}
              disabled={harvests.length === 0}
              className="min-h-[48px] px-4 rounded-xl bg-[#F8F7F2] hover:bg-[#EFECE3] disabled:opacity-50 border border-[#D8D3C4] text-[#1F2937] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              CSV Report
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[48px] px-4 rounded-xl bg-[#F8F7F2] hover:bg-[#EFECE3] border border-[#D8D3C4] text-[#1F2937] text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="min-h-[48px] px-5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-bold shadow-sm flex items-center gap-2 transition-all cursor-pointer"
            >
              <History className="w-4 h-4" />
              View Harvest History
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Slide-Over Animated History Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Seasonal Harvest History Drawer"
          className="no-print fixed inset-0 z-50 flex justify-end"
        >
          {/* Backdrop */}
          <div
            ref={backdropRef}
            onClick={handleClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />

          {/* Sliding Panel */}
          <aside
            ref={drawerRef}
            className="relative z-10 w-full max-w-4xl h-full bg-[#F8F7F2] shadow-2xl border-l border-[#E5E2D9] flex flex-col"
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-[#1B5E20] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <History className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold truncate">
                    Seasonal Harvest History ({visibleRows.length})
                  </h2>
                  <p className="text-xs text-emerald-100 truncate">
                    Timeline &amp; Ledger • Edit, delete, or export your saved records
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Harvest History"
                className="min-h-[48px] min-w-[48px] rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Controls: Search, Crop Chips, Timeline/Table Switcher */}
            <div className="p-4 bg-white border-b border-[#E5E2D9] space-y-3 shrink-0">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search plot, crop, year, raw/dry..."
                    className="w-full min-h-[46px] pl-10 pr-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                  />
                </div>

                {/* View Switcher: Clean Timeline Cards vs Sortable Table */}
                <div className="inline-flex p-1 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setViewMode('timeline')}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'timeline'
                        ? 'bg-[#1B5E20] text-white shadow-xs'
                        : 'text-[#4B5563] hover:text-[#1F2937]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Timeline Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      viewMode === 'table'
                        ? 'bg-[#1B5E20] text-white shadow-xs'
                        : 'text-[#4B5563] hover:text-[#1F2937]'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    Table
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => exportHarvestsToCSV(visibleRows)}
                  className="min-h-[46px] px-4 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
              </div>

              {/* Crop Filter Chips */}
              {cropChips.length > 2 && (
                <div className="flex flex-wrap gap-1.5">
                  {cropChips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setDrawerCropChip(chip)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        drawerCropChip === chip
                          ? 'bg-[#1B5E20] text-white'
                          : 'bg-[#F8F7F2] text-[#4B5563] border border-[#E5E2D9] hover:bg-[#EFECE3]'
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Drawer Body */}
            <div ref={listRef} className="flex-1 overflow-y-auto ledger-scroll p-4 sm:p-5">
              {visibleRows.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E5E2D9] p-10 text-center text-sm text-[#6B7280]">
                  No harvest entries match your search or filter.
                </div>
              ) : viewMode === 'timeline' ? (
                <div className="space-y-6">
                  {groupedByYear.map(([yr, rows]) => (
                    <div key={yr} className="space-y-3">
                      <div className="flex items-center gap-2.5">
                        <span className="px-3 py-1 rounded-full bg-[#1B5E20] text-white text-xs font-extrabold tracking-wide">
                          {yr}
                        </span>
                        <span className="text-xs font-semibold text-[#6B7280]">
                          {rows.length} {rows.length === 1 ? 'harvest' : 'harvests'}
                        </span>
                        <div className="flex-1 h-px bg-[#E5E2D9]" />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {rows.map((row) => {
                          const isSarva = row.season === 'Sarva';
                          return (
                            <article
                              key={row.id}
                              className="history-anim-item rounded-2xl bg-white border border-[#E5E2D9] p-4 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between gap-3"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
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
                                    <span className="text-sm font-extrabold text-[#1F2937]">
                                      {row.plotName}
                                    </span>
                                    <span className="text-xs text-[#6B7280]">
                                      ({row.plotSizeShort})
                                    </span>
                                  </div>

                                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-[#1B5E20]">
                                      {row.cropVariety}
                                    </span>
                                    {row.paddyCondition && (
                                      <span
                                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                          row.paddyCondition === 'Dry Paddy'
                                            ? 'bg-emerald-50 text-[#1B5E20] border-emerald-200'
                                            : 'bg-amber-50 text-amber-900 border-amber-200'
                                        }`}
                                      >
                                        {row.paddyCondition}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onEditHarvest(row)}
                                    title="Edit harvest entry"
                                    className="min-h-[42px] min-w-[42px] rounded-xl border border-[#E5E2D9] hover:bg-[#F8F7F2] text-[#4B5563] hover:text-[#1F2937] flex items-center justify-center cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteHarvest(row)}
                                    title="Delete harvest entry"
                                    className="min-h-[42px] min-w-[42px] rounded-xl border border-[#E5E2D9] hover:bg-red-50 text-[#6B7280] hover:text-red-700 flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8F7F2] p-2.5 border border-[#EFECE3] text-xs">
                                <div>
                                  <p className="text-[10px] font-semibold uppercase text-[#6B7280]">
                                    Harvested
                                  </p>
                                  <p className="font-extrabold text-[#1F2937] mt-0.5">
                                    {Number(row.yieldAmount).toFixed(1)}{' '}
                                    {row.isPaddy ? 'Bags' : 'Qtl'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-semibold uppercase text-[#6B7280]">
                                    Per Acre
                                  </p>
                                  <p className="font-extrabold text-[#1B5E20] mt-0.5">
                                    {row.isPaddy && row.yieldPerAcreBags !== null
                                      ? `${row.yieldPerAcreBags.toFixed(1)} B/Ac`
                                      : `${row.yieldPerAcreQuintals.toFixed(1)} Qtl/Ac`}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[10px] font-semibold uppercase text-[#6B7280]">
                                    Net Margin
                                  </p>
                                  <p className="font-extrabold text-[#D97706] mt-0.5">
                                    {formatINR(row.netProfit)}
                                  </p>
                                </div>
                              </div>

                              {row.notes && (
                                <p className="text-xs text-[#6B7280] italic">{row.notes}</p>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Compact Sortable Table Mode inside Drawer */
                <div className="rounded-2xl bg-white border border-[#E5E2D9] overflow-hidden shadow-xs">
                  <div className="overflow-x-auto ledger-scroll">
                    <table className="w-full text-left border-collapse min-w-[780px]">
                      <thead>
                        <tr className="bg-[#F8F7F2] border-b border-[#E5E2D9] text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                          <th className="py-3 px-3.5">
                            <button
                              type="button"
                              onClick={() => toggleSort('year')}
                              className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer"
                            >
                              Year / Season
                              <ArrowUpDown className="w-3.5 h-3.5" />
                            </button>
                          </th>
                          <th className="py-3 px-3.5">
                            <button
                              type="button"
                              onClick={() => toggleSort('plotName')}
                              className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer"
                            >
                              Plot
                              <ArrowUpDown className="w-3.5 h-3.5" />
                            </button>
                          </th>
                          <th className="py-3 px-3.5">Crop</th>
                          <th className="py-3 px-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => toggleSort('yieldBags')}
                              className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer ml-auto"
                            >
                              Harvested
                              <ArrowUpDown className="w-3.5 h-3.5" />
                            </button>
                          </th>
                          <th className="py-3 px-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => toggleSort('yieldPerAcreBags')}
                              className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer ml-auto"
                            >
                              Rate / Acre
                              <ArrowUpDown className="w-3.5 h-3.5" />
                            </button>
                          </th>
                          <th className="py-3 px-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => toggleSort('netProfit')}
                              className="inline-flex items-center gap-1 hover:text-[#1F2937] cursor-pointer ml-auto"
                            >
                              Net Profit
                              <ArrowUpDown className="w-3.5 h-3.5" />
                            </button>
                          </th>
                          <th className="py-3 px-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1EFE7] text-sm">
                        {visibleRows.map((row) => (
                          <tr key={row.id} className="history-anim-item hover:bg-[#FAF9F5]">
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              <span className="font-bold text-[#1F2937]">{row.year}</span>{' '}
                              <span className="text-xs font-semibold text-[#4B5563]">
                                • {row.season}
                              </span>
                            </td>
                            <td className="py-3 px-3.5 whitespace-nowrap">
                              <div className="font-bold text-[#1F2937]">{row.plotName}</div>
                              <div className="text-xs text-[#6B7280]">{row.plotSizeShort}</div>
                            </td>
                            <td className="py-3 px-3.5">
                              <div className="font-semibold text-[#1F2937]">{row.cropVariety}</div>
                              {row.paddyCondition && (
                                <span className="text-[11px] font-bold text-[#B45309]">
                                  {row.paddyCondition}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3.5 text-right whitespace-nowrap font-bold">
                              {Number(row.yieldAmount).toFixed(1)} {row.yieldUnit}
                            </td>
                            <td className="py-3 px-3.5 text-right whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-md bg-[#E8F5E9] text-[#1B5E20] font-bold text-xs">
                                {row.isPaddy && row.yieldPerAcreBags !== null
                                  ? `${row.yieldPerAcreBags.toFixed(1)} B/Ac`
                                  : `${row.yieldPerAcreQuintals.toFixed(1)} Qtl/Ac`}
                              </span>
                            </td>
                            <td className="py-3 px-3.5 text-right whitespace-nowrap font-bold text-[#1B5E20]">
                              {formatINR(row.netProfit)}
                            </td>
                            <td className="py-3 px-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onEditHarvest(row)}
                                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E5E2D9] hover:bg-[#F8F7F2] inline-flex items-center justify-center cursor-pointer"
                                  title="Edit"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteHarvest(row)}
                                  className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E5E2D9] hover:bg-red-50 text-red-700 inline-flex items-center justify-center cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
