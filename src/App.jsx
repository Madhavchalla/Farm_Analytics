import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Calendar, ChevronDown, Database, Filter, History, MapPin, Plus, SlidersHorizontal, Sparkles } from 'lucide-react';
import HeroPaddyField from './components/HeroPaddyField';
import KpiStrip from './components/KpiStrip';
import TotalYieldShowcase from './components/TotalYieldShowcase';
import ChartsSection from './components/ChartsSection';
import LandComparisonGrid from './components/LandComparisonGrid';
import HarvestLedger from './components/HarvestLedger';
import HarvestCelebration from './components/HarvestCelebration';
import LoginScreen from './components/LoginScreen';
import { DeleteConfirmModal, HarvestModal, PlotModal } from './components/Modals';
import { api, clearLocalCache, loadLocalCache, saveLocalCache } from './services/api';
import { computeDashboardMetrics, enrichHarvest, getPlotLabel } from './utils/analytics';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [authStatus, setAuthStatus] = useState('checking'); // 'checking' | 'unauthenticated' | 'authenticated'
  const [currentUser, setCurrentUser] = useState('');
  const [plots, setPlots] = useState([]);
  const [rawHarvests, setRawHarvests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState('');

  // Global Filter Bar & Display Mode ('actual' plot harvest vs 'perAcre' comparison rate)
  const [yearFilter, setYearFilter] = useState('All');
  const [seasonFilter, setSeasonFilter] = useState('All');
  const [plotFilter, setPlotFilter] = useState('All');
  const [cropFilter, setCropFilter] = useState('All');
  const [metricMode, setMetricMode] = useState('actual');

  // Modals & Celebration state
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);
  const [editingHarvest, setEditingHarvest] = useState(null);
  const [plotModalOpen, setPlotModalOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState(null);
  const [celebrationEvent, setCelebrationEvent] = useState(null);
  const [historyOpenSignal, setHistoryOpenSignal] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'harvest'|'plot', item, title, description }
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filterSectionRef = useRef(null);

  const mainRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  const loadData = useCallback(async () => {
    try {
      setSyncError('');
      const data = await api.fetchAll();
      setPlots(data.plots);
      setRawHarvests(data.harvests);
    } catch (err) {
      if (err?.status === 401) {
        clearLocalCache();
        setPlots([]);
        setRawHarvests([]);
        setAuthStatus('unauthenticated');
        return;
      }
      const cached = loadLocalCache();
      if (cached) {
        setPlots(cached.plots);
        setRawHarvests(cached.harvests);
        setSyncError('Offline cache active — backend server not reachable.');
      } else {
        setSyncError(err.message || 'Unable to connect to backend database.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.me();
        if (!active) return;
        if (res?.authenticated) {
          setCurrentUser(res.username || 'farmer');
          setAuthStatus('authenticated');
          await loadData();
        } else {
          clearLocalCache();
          setAuthStatus('unauthenticated');
          setLoading(false);
        }
      } catch {
        if (!active) return;
        clearLocalCache();
        setAuthStatus('unauthenticated');
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  const handleLogin = async (username, password) => {
    const res = await api.login(username, password);
    setCurrentUser(res.username || username);
    setAuthStatus('authenticated');
    setLoading(true);
    hasAnimatedRef.current = false;
    await loadData();
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore network error during logout cleanup
    }
    clearLocalCache();
    setPlots([]);
    setRawHarvests([]);
    setCurrentUser('');
    setAuthStatus('unauthenticated');
  };

  // GSAP ScrollTrigger staggered Bento Grid reveal on initial data load
  useEffect(() => {
    if (loading || hasAnimatedRef.current || !mainRef.current) return;
    hasAnimatedRef.current = true;
    const ctx = gsap.context(() => {
      const cards = mainRef.current.querySelectorAll('.bento-card');
      cards.forEach((card, idx) => {
        gsap.fromTo(
          card,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            delay: Math.min(idx * 0.05, 0.25),
            ease: 'power2.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              once: true,
            },
          }
        );
      });
    }, mainRef);

    return () => ctx.revert();
  }, [loading]);

  const plotsById = useMemo(() => {
    const map = {};
    for (const p of plots) map[p.id] = p;
    return map;
  }, [plots]);

  const enrichedAll = useMemo(
    () => rawHarvests.map((h) => enrichHarvest(h, plotsById)),
    [rawHarvests, plotsById]
  );

  const availableYears = useMemo(
    () => [...new Set(enrichedAll.map((h) => h.year))].sort((a, b) => b - a),
    [enrichedAll]
  );

  const availableCrops = useMemo(
    () => [...new Set(enrichedAll.map((h) => h.cropVariety))].sort(),
    [enrichedAll]
  );

  const filteredHarvests = useMemo(
    () =>
      enrichedAll.filter((h) => {
        if (yearFilter !== 'All' && h.year !== Number(yearFilter)) return false;
        if (seasonFilter !== 'All' && h.season !== seasonFilter) return false;
        if (plotFilter !== 'All' && h.plotId !== Number(plotFilter)) return false;
        if (cropFilter !== 'All' && h.cropVariety !== cropFilter) return false;
        return true;
      }),
    [enrichedAll, yearFilter, seasonFilter, plotFilter, cropFilter]
  );

  const metrics = useMemo(
    () => computeDashboardMetrics(filteredHarvests, enrichedAll, plots, metricMode),
    [filteredHarvests, enrichedAll, plots, metricMode]
  );

  const villageCount = useMemo(
    () => new Set(plots.map((p) => (p.village || p.name).trim().toLowerCase())).size,
    [plots]
  );

  // Handlers: Harvest CRUD
  const handleSaveHarvest = async (payload, existingId) => {
    if (existingId) {
      const updated = await api.updateHarvest(existingId, payload);
      setRawHarvests((prev) => {
        const next = prev.map((r) => (r.id === existingId ? updated : r));
        saveLocalCache(plots, next);
        return next;
      });
    } else {
      const created = await api.createHarvest(payload);
      setRawHarvests((prev) => {
        const next = [created, ...prev];
        saveLocalCache(plots, next);
        return next;
      });
      const enriched = enrichHarvest(created, plotsById);
      setCelebrationEvent({
        id: created.id,
        plotName: enriched.plotName,
        year: enriched.year,
        season: enriched.season,
        normalizedSummary:
          enriched.isPaddy && enriched.yieldPerAcreBags !== null
            ? `${enriched.yieldPerAcreBags.toFixed(1)} Bags/Acre`
            : `${enriched.yieldPerAcreQuintals.toFixed(1)} Quintals/Acre`,
      });
    }
  };

  const handleDeleteHarvest = (row) => {
    setDeleteTarget({
      type: 'harvest',
      item: row,
      title: 'Delete Harvest Record',
      description: `Permanently delete the ${row.year} ${row.season} harvest for ${row.plotName} (${row.cropVariety})?`,
    });
  };

  // Handlers: Plot CRUD
  const handleSavePlot = async (payload, existingId) => {
    if (existingId) {
      const updated = await api.updatePlot(existingId, payload);
      setPlots((prev) => prev.map((p) => (p.id === existingId ? updated : p)));
      await loadData();
    } else {
      const created = await api.createPlot(payload);
      setPlots((prev) => [...prev, created]);
      await loadData();
    }
  };

  const handleDeletePlot = (plot) => {
    const label = getPlotLabel(plot);
    setDeleteTarget({
      type: 'plot',
      item: plot,
      title: 'Delete Land Plot',
      description: `Permanently delete "${label}" and all of its seasonal harvest records? This cannot be undone.`,
    });
  };

  const handleConfirmDelete = async (password) => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'harvest') {
      const row = deleteTarget.item;
      await api.deleteHarvest(row.id, password);
      setRawHarvests((prev) => {
        const next = prev.filter((r) => r.id !== row.id);
        saveLocalCache(plots, next);
        return next;
      });
    } else if (deleteTarget.type === 'plot') {
      const plot = deleteTarget.item;
      await api.deletePlot(plot.id, password);
      if (String(plotFilter) === String(plot.id)) {
        setPlotFilter('All');
      }
      await loadData();
    }
  };

  // Same-crop productivity insight callout (only compares within the same crop)
  const normalizationInsight = useMemo(() => {
    for (const group of metrics.cropGroups) {
      if (group.plotComparisons.length < 2) continue;
      const byRate = [...group.plotComparisons].sort((a, b) => b.avgPerAcre - a.avgPerAcre);
      const top = byRate[0];
      const second = byRate[1];
      const rawUnit = group.unitConfig.useBags ? 'bags' : 'quintals';
      if (top.plot.areaInAcres < second.plot.areaInAcres) {
        const topLabel = getPlotLabel(top.plot);
        const secondLabel = getPlotLabel(second.plot);
        const topAreaText = `${top.plot.rawArea} ${top.plot.rawArea === 1 && top.plot.areaUnit === 'Acres' ? 'Acre' : top.plot.areaUnit}`;
        const secondAreaText = `${second.plot.rawArea} ${second.plot.rawArea === 1 && second.plot.areaUnit === 'Acres' ? 'Acre' : second.plot.areaUnit}`;
        const rateUnit = group.unitConfig.isPaddy ? 'Bags/Acre' : 'Quintals/Acre';
        return `${group.cropGroup} Productivity Insight: ${topLabel} (${topAreaText}) yielded ${top.avgRaw.toFixed(
          1
        )} ${rawUnit} vs ${secondLabel}'s ${second.avgRaw.toFixed(
          1
        )} ${rawUnit} (${secondAreaText}) — a higher per-acre rate of ${top.avgPerAcre.toFixed(
          1
        )} vs ${second.avgPerAcre.toFixed(1)} ${rateUnit}.`;
      }
    }
    return null;
  }, [metrics.cropGroups]);

  if (authStatus === 'checking') {
    return (
      <div className="min-h-screen bg-[#F8F7F2] flex items-center justify-center p-6 text-sm font-semibold text-[#4B5563]">
        Checking session...
      </div>
    );
  }

  if (authStatus !== 'authenticated') {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const activeFilterCount =
    (yearFilter !== 'All' ? 1 : 0) +
    (seasonFilter !== 'All' ? 1 : 0) +
    (plotFilter !== 'All' ? 1 : 0) +
    (cropFilter !== 'All' ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#1F2937]">
      <div ref={mainRef} className="max-w-[1400px] mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:py-7 pb-28 md:pb-8 space-y-5 sm:space-y-6">
        {/* Hero Banner + Season Atmosphere Switcher */}
        <HeroPaddyField
          seasonFilter={seasonFilter}
          onSeasonChange={setSeasonFilter}
          totalAcres={metrics.totalAcres}
          villageCount={villageCount}
          username={currentUser}
          onLogout={handleLogout}
          onOpenAddHarvest={() => {
            setEditingHarvest(null);
            setHarvestModalOpen(true);
          }}
          onOpenAddPlot={() => {
            setEditingPlot(null);
            setPlotModalOpen(true);
          }}
        />

        {/* Sync Warning / Normalization Insight Strip */}
        {syncError && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 px-4 py-3 text-sm text-amber-900 font-medium flex items-center justify-between gap-3">
            <span>{syncError}</span>
            <button
              type="button"
              onClick={loadData}
              className="px-3 py-1.5 rounded-lg bg-amber-200/70 hover:bg-amber-200 font-bold text-xs cursor-pointer"
            >
              Retry Sync
            </button>
          </div>
        )}

        {normalizationInsight && (
          <div className="rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] px-4 py-3.5 text-xs sm:text-sm text-[#1B5E20] font-medium flex items-start gap-2.5">
            <Sparkles className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <span>{normalizationInsight}</span>
          </div>
        )}

        {/* Global Filter Bar */}
        <section
          ref={filterSectionRef}
          aria-label="Global Dashboard Filters"
          className="no-print rounded-2xl bg-white border border-[#E5E2D9] p-3.5 sm:p-4 shadow-sm space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1F2937]">
                <Filter className="w-4 h-4 text-[#1B5E20]" />
                <span>Filter Analytics</span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F8F7F2] border border-[#E5E2D9] text-[#4B5563]">
                  <Database className="w-3 h-3 text-[#2E7D32]" />
                  SQLite Synced
                </span>
              </div>

              {/* Mobile Filter Accordion Trigger */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                className="sm:hidden min-h-[44px] px-3 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-xs font-bold text-[#1F2937] flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#1B5E20]" />
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${mobileFiltersOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>

            {/* Quick History Drawer Trigger + Actual Plot Yield vs Per-Acre Toggle */}
            <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto">
              <button
                type="button"
                onClick={() => setHistoryOpenSignal((n) => n + 1)}
                className="hidden sm:flex min-h-[48px] px-4 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-xs font-bold items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <History className="w-4 h-4" />
                History ({filteredHarvests.length})
              </button>

              <div
                role="group"
                aria-label="Yield Measurement Mode"
                className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto p-1 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4]"
              >
                <button
                  type="button"
                  onClick={() => setMetricMode('actual')}
                  className={`min-h-[42px] px-3 sm:px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${metricMode === 'actual'
                    ? 'bg-[#1B5E20] text-white shadow-xs'
                    : 'text-[#4B5563] hover:text-[#1F2937]'
                    }`}
                >
                  Actual Plot Yield
                </button>
                <button
                  type="button"
                  onClick={() => setMetricMode('perAcre')}
                  className={`min-h-[42px] px-3 sm:px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${metricMode === 'perAcre'
                    ? 'bg-[#D97706] text-white shadow-xs'
                    : 'text-[#4B5563] hover:text-[#1F2937]'
                    }`}
                >
                  Per-Acre Rate (1 Ac)
                </button>
              </div>
            </div>
          </div>

          <div
            className={`${
              mobileFiltersOpen ? 'grid' : 'hidden sm:grid'
            } grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3`}
          >
            {/* Year Filter */}
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by Year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-3 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937] cursor-pointer"
              >
                <option value="All">All Years ({availableYears.length})</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    Year {yr}
                  </option>
                ))}
              </select>
            </div>

            {/* Season Filter */}
            <div>
              <select
                aria-label="Filter by Season"
                value={seasonFilter}
                onChange={(e) => setSeasonFilter(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937] cursor-pointer"
              >
                <option value="All">All Seasons</option>
                <option value="Sarva">Sarva (Kharif)</option>
                <option value="Dalva">Dalva (Rabi)</option>
              </select>
            </div>

            {/* Plot / Village Filter */}
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by Land Plot"
                value={plotFilter}
                onChange={(e) => setPlotFilter(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-3 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937] cursor-pointer"
              >
                <option value="All">All Lands ({plots.length})</option>
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {getPlotLabel(p)} ({Number(p.areaInAcres).toFixed(2)} Ac)
                  </option>
                ))}
              </select>
            </div>

            {/* Crop Filter */}
            <div>
              <select
                aria-label="Filter by Crop"
                value={cropFilter}
                onChange={(e) => setCropFilter(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937] cursor-pointer"
              >
                <option value="All">All Crops ({availableCrops.length})</option>
                {availableCrops.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </div>

            {/* Reset Filters */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setYearFilter('All');
                  setSeasonFilter('All');
                  setPlotFilter('All');
                  setCropFilter('All');
                }}
                className="flex-1 min-h-[48px] px-3 rounded-xl bg-[#F8F7F2] hover:bg-[#EFECE3] border border-[#D8D3C4] text-xs font-bold text-[#1F2937] cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="rounded-2xl bg-white border border-[#E5E2D9] p-12 text-center text-sm font-semibold text-[#4B5563]">
            Loading DhanyaTrack seasonal yield analytics...
          </div>
        ) : (
          <>
            {/* 4-Card KPI Strip */}
            <KpiStrip metrics={metrics} />

            {/* 4-Category Advancing Animation Total Yield Showcase */}
            <TotalYieldShowcase categoryTotals={metrics.categoryTotals} />

            {/* Side-by-Side Interactive Charts */}
            <ChartsSection
              cropGroups={metrics.cropGroups}
              plots={plots}
              metricMode={metricMode}
            />

            {/* Land Master Comparison Cards with SVG Growth Meters */}
            <LandComparisonGrid
              plotCards={metrics.plotCards}
              metricMode={metricMode}
              onAddPlot={() => {
                setEditingPlot(null);
                setPlotModalOpen(true);
              }}
              onEditPlot={(plot) => {
                setEditingPlot(plot);
                setPlotModalOpen(true);
              }}
              onDeletePlot={handleDeletePlot}
            />

            {/* Compact History Vault Trigger + GSAP Slide-Over Drawer */}
            <HarvestLedger
              harvests={filteredHarvests}
              externalOpenSignal={historyOpenSignal}
              onEditHarvest={(row) => {
                setEditingHarvest(row);
                setHarvestModalOpen(true);
              }}
              onDeleteHarvest={handleDeleteHarvest}
            />
          </>
        )}
      </div>

      {/* Modals */}
      <HarvestModal
        isOpen={harvestModalOpen}
        onClose={() => {
          setHarvestModalOpen(false);
          setEditingHarvest(null);
        }}
        onSubmit={handleSaveHarvest}
        onOpenAddPlot={() => {
          setHarvestModalOpen(false);
          setEditingPlot(null);
          setPlotModalOpen(true);
        }}
        plots={plots}
        initialData={editingHarvest}
      />

      <PlotModal
        isOpen={plotModalOpen}
        onClose={() => {
          setPlotModalOpen(false);
          setEditingPlot(null);
        }}
        onSubmit={handleSavePlot}
        initialData={editingPlot}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget?.title}
        description={deleteTarget?.description}
      />

      {/* Harvest Entry Celebration Micro-Interaction */}
      <HarvestCelebration
        event={celebrationEvent}
        onDone={() => setCelebrationEvent(null)}
      />

      {/* Sticky Thumb-Zone Action Dock for Mobile Field Use */}
      <nav
        aria-label="Mobile Quick Actions"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E2D9] px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(0,0,0,0.08)]"
      >
        <div className="grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileFiltersOpen(true);
              filterSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="min-h-[48px] rounded-xl bg-[#F8F7F2] active:bg-[#EFECE3] border border-[#E5E2D9] text-[#1F2937] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#1B5E20]" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpenSignal((n) => n + 1)}
            className="min-h-[48px] rounded-xl bg-[#F8F7F2] active:bg-[#EFECE3] border border-[#E5E2D9] text-[#1F2937] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer"
          >
            <History className="w-4 h-4 text-[#1B5E20]" />
            <span>History ({filteredHarvests.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingPlot(null);
              setPlotModalOpen(true);
            }}
            className="min-h-[48px] rounded-xl bg-[#E8F5E9] active:bg-[#C8E6C9] border border-[#A5D6A7] text-[#1B5E20] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            <span>+ Plot</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingHarvest(null);
              setHarvestModalOpen(true);
            }}
            className="min-h-[48px] rounded-xl bg-[#F59E0B] active:bg-[#D97706] text-slate-950 flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>+ Harvest</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
