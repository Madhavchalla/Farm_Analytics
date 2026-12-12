import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calculator, Eye, EyeOff, Lock, X } from 'lucide-react';
import {
  formatINR,
  getPlotLabel,
  isPaddyCrop as checkIsPaddy,
  normalizeYieldToBags,
  normalizeYieldToQuintals,
  toAcres,
} from '../utils/analytics';

const COMMON_CROPS = [
  'Paddy - BPT 5204',
  'Paddy - MTU 1010',
  'Paddy - MTU 1121',
  'Paddy - MTU 7029 (Swarna)',
  'Paddy - RNR 15048',
  'Black Gram (LBG 752)',
  'Red Gram',
  'Maize (Hybrid)',
];

export function HarvestModal({
  isOpen,
  onClose,
  onSubmit,
  onOpenAddPlot,
  plots,
  initialData = null,
}) {
  const defaultPlotId = plots[0]?.id ?? '';
  const [form, setForm] = useState({
    plotId: defaultPlotId,
    year: 2026,
    season: 'Sarva',
    cropVariety: 'Paddy - BPT 5204',
    customCrop: '',
    paddyCondition: 'Raw Paddy',
    yieldAmount: '',
    yieldUnit: 'Bags (75kg)',
    inputCost: '',
    sellingPrice: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      const isKnown = COMMON_CROPS.includes(initialData.cropVariety);
      setForm({
        plotId: initialData.plotId,
        year: initialData.year,
        season: initialData.season,
        cropVariety: isKnown ? initialData.cropVariety : 'Other',
        customCrop: isKnown ? '' : initialData.cropVariety,
        paddyCondition:
          initialData.paddyCondition === 'Wet Paddy'
            ? 'Dry Paddy'
            : initialData.paddyCondition || 'Raw Paddy',
        yieldAmount: String(initialData.yieldAmount),
        yieldUnit: initialData.yieldUnit,
        inputCost: String(initialData.inputCost),
        sellingPrice: String(initialData.sellingPrice),
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        plotId: plots[0]?.id ?? '',
        year: new Date().getFullYear(),
        season: 'Sarva',
        cropVariety: 'Paddy - BPT 5204',
        customCrop: '',
        paddyCondition: 'Raw Paddy',
        yieldAmount: '',
        yieldUnit: 'Bags (75kg)',
        inputCost: '',
        sellingPrice: '',
        notes: '',
      });
    }
  }, [isOpen, initialData, plots]);

  const selectedPlot = useMemo(
    () => plots.find((p) => Number(p.id) === Number(form.plotId)),
    [plots, form.plotId]
  );

  const selectedCropName =
    form.cropVariety === 'Other' ? form.customCrop.trim() : form.cropVariety;
  const isPaddyCrop = checkIsPaddy(selectedCropName);

  const livePreview = useMemo(() => {
    const amt = Number(form.yieldAmount);
    const cost = Number(form.inputCost) || 0;
    const price = Number(form.sellingPrice) || 0;
    const area = Number(selectedPlot?.areaInAcres) || 1;
    if (!amt || amt <= 0) return null;
    const qtl = normalizeYieldToQuintals(amt, form.yieldUnit);
    const perAcreQtl = qtl / area;
    const perAcreKg = perAcreQtl * 100;
    const bags = isPaddyCrop ? normalizeYieldToBags(amt, form.yieldUnit) : null;
    const perAcreBags = bags !== null ? bags / area : null;
    const revenue = amt * price;
    const profit = revenue - cost;
    return {
      isPaddyCrop,
      perAcreBags,
      perAcreQtl,
      perAcreKg,
      profit,
      profitPerAcre: profit / area,
      area,
    };
  }, [form.yieldAmount, form.yieldUnit, form.inputCost, form.sellingPrice, selectedPlot, isPaddyCrop]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const crop = selectedCropName;
    if (!crop) {
      setError('Please enter a crop or paddy variety.');
      return;
    }
    if (!form.plotId) {
      setError('Please select a registered land plot.');
      return;
    }
    if (!Number(form.yieldAmount) || Number(form.yieldAmount) <= 0) {
      setError('Please enter a valid positive yield amount.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          plotId: Number(form.plotId),
          year: Number(form.year),
          season: form.season,
          cropVariety: crop,
          paddyCondition: isPaddyCrop ? form.paddyCondition : '',
          yieldAmount: Number(form.yieldAmount),
          yieldUnit: form.yieldUnit,
          inputCost: Number(form.inputCost) || 0,
          sellingPrice: Number(form.sellingPrice) || 0,
          notes: form.notes.trim(),
        },
        initialData?.id
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save harvest log.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? 'Edit Harvest Entry' : 'Add Harvest Entry'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-t-3xl sm:rounded-3xl bg-white border border-[#E5E2D9] shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] flex flex-col">
        <div className="px-6 py-4 bg-[#1B5E20] text-white flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">
              {initialData ? 'Update Seasonal Harvest Log' : 'Log Seasonal Harvest'}
            </h2>
            <p className="text-xs text-emerald-100">
              Automatically normalized to per-Acre productivity
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] min-w-[48px] rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {plots.length === 0 ? (
            <div className="rounded-2xl bg-[#F8F7F2] border border-[#E5E2D9] p-6 text-center space-y-3">
              <p className="text-sm font-bold text-[#1F2937]">
                No land plots registered yet.
              </p>
              <p className="text-xs text-[#4B5563]">
                Register your land plot (in Acres or Cents) first so yields can be normalized per acre.
              </p>
              <button
                type="button"
                onClick={() => onOpenAddPlot?.()}
                className="min-h-[48px] px-5 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] text-white text-sm font-bold cursor-pointer"
              >
                + Register Land Plot First
              </button>
            </div>
          ) : (
            <>
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Land Plot
              </label>
              <select
                value={form.plotId}
                onChange={(e) => setForm({ ...form, plotId: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
              >
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {getPlotLabel(p)} ({Number(p.areaInAcres).toFixed(2)} Acres)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Harvest Year
              </label>
              <input
                type="number"
                min="2000"
                max="2100"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
                required
              />
            </div>
          </div>

          {/* Season Radio Buttons */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
              Agricultural Season
            </label>
            <div className="grid grid-cols-2 gap-3">
              {['Sarva', 'Dalva'].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setForm({ ...form, season: s })}
                  className={`min-h-[48px] px-4 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                    form.season === s
                      ? s === 'Sarva'
                        ? 'bg-[#1B5E20] text-white border-[#1B5E20] shadow-sm'
                        : 'bg-[#D97706] text-white border-[#D97706] shadow-sm'
                      : 'bg-[#F8F7F2] text-[#4B5563] border-[#D8D3C4] hover:bg-[#EFECE3]'
                  }`}
                >
                  {s === 'Sarva' ? 'Sarva (Kharif / Monsoon)' : 'Dalva (Rabi / Summer)'}
                </button>
              ))}
            </div>
          </div>

          {/* Crop / Variety */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
              Crop / Variety
            </label>
            <select
              value={form.cropVariety}
              onChange={(e) => {
                const nextCrop = e.target.value;
                const nextIsPaddy = checkIsPaddy(nextCrop);
                setForm({
                  ...form,
                  cropVariety: nextCrop,
                  yieldUnit: nextCrop === 'Other' ? form.yieldUnit : nextIsPaddy ? 'Bags (75kg)' : 'Quintals',
                });
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
            >
              {COMMON_CROPS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="Other">Other Variety...</option>
            </select>
            {form.cropVariety === 'Other' && (
              <input
                type="text"
                placeholder="Enter crop or paddy variety name"
                value={form.customCrop}
                onChange={(e) => setForm({ ...form, customCrop: e.target.value })}
                className="mt-2 w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm text-[#1F2937]"
                required
              />
            )}
          </div>

          {/* Paddy Condition: Raw Paddy or Dry Paddy (only relevant for Paddy crops) */}
          {isPaddyCrop && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Paddy Moisture / Condition
              </label>
              <div className="grid grid-cols-2 gap-3">
                {['Raw Paddy', 'Dry Paddy'].map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setForm({ ...form, paddyCondition: cond })}
                    className={`min-h-[48px] px-4 rounded-xl border text-sm font-bold transition-all cursor-pointer ${
                      form.paddyCondition === cond
                        ? cond === 'Raw Paddy'
                          ? 'bg-[#D97706] text-white border-[#D97706] shadow-sm'
                          : 'bg-[#1B5E20] text-white border-[#1B5E20] shadow-sm'
                        : 'bg-[#F8F7F2] text-[#4B5563] border-[#D8D3C4] hover:bg-[#EFECE3]'
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Yield & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Total Harvest Yield
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                placeholder="e.g. 26.5"
                value={form.yieldAmount}
                onChange={(e) => setForm({ ...form, yieldAmount: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Yield Unit
              </label>
              <select
                value={form.yieldUnit}
                onChange={(e) => setForm({ ...form, yieldUnit: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
              >
                {isPaddyCrop && <option value="Bags (75kg)">Bags (75kg)</option>}
                <option value="Quintals">Quintals (100kg)</option>
                {!isPaddyCrop && <option value="Bags (75kg)">Bags (75kg)</option>}
              </select>
            </div>
          </div>

          {/* Cost & Selling Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Input Cost (₹) (Optional)
              </label>
              <input
                type="number"
                min="0"
                step="100"
                placeholder="e.g. 22500"
                value={form.inputCost}
                onChange={(e) => setForm({ ...form, inputCost: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Selling Price / {form.yieldUnit === 'Quintals' ? 'Quintal' : 'Bag'} (₹) (Optional)
              </label>
              <input
                type="number"
                min="0"
                step="10"
                placeholder="e.g. 1920"
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
              Field Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="Weather, fertilizer, or mill moisture remarks"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm text-[#1F2937]"
            />
          </div>

          {/* Real-time Normalization Preview */}
          {livePreview && (
            <div className="rounded-2xl bg-[#E8F5E9] border border-[#A5D6A7] p-3.5 flex items-start gap-3">
              <Calculator className="w-5 h-5 text-[#1B5E20] shrink-0 mt-0.5" />
              <div className="text-xs space-y-1 text-[#1B5E20]">
                <p className="font-bold text-sm">
                  {livePreview.isPaddyCrop && livePreview.perAcreBags !== null
                    ? `Normalized Yield: ${livePreview.perAcreBags.toFixed(1)} Bags / Acre (${livePreview.perAcreQtl.toFixed(1)} Qtl/Ac)`
                    : `Normalized Yield: ${livePreview.perAcreQtl.toFixed(1)} Quintals / Acre (${Math.round(livePreview.perAcreKg)} kg/Ac)`}
                </p>
                <p>
                  Plot Size: {livePreview.area.toFixed(2)} Acres • Est. Net Profit:{' '}
                  <strong>{formatINR(livePreview.profit)}</strong> ({formatINR(livePreview.profitPerAcre)}/Ac)
                </p>
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl border border-[#D8D3C4] text-sm font-semibold text-[#4B5563] hover:bg-[#F8F7F2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] px-6 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {saving ? 'Saving...' : initialData ? 'Update Harvest' : 'Save Harvest Log'}
            </button>
          </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export function PlotModal({ isOpen, onClose, onSubmit, initialData = null }) {
  const [form, setForm] = useState({
    name: '',
    village: '',
    rawArea: '',
    areaUnit: 'Cents',
    soilType: '',
    irrigationSource: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialData) {
      setForm({
        name: initialData.name || '',
        village: initialData.village || '',
        rawArea: String(initialData.rawArea),
        areaUnit: initialData.areaUnit,
        soilType: initialData.soilType || '',
        irrigationSource: initialData.irrigationSource || '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        name: '',
        village: '',
        rawArea: '',
        areaUnit: 'Cents',
        soilType: '',
        irrigationSource: '',
        notes: '',
      });
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const computedAcres = toAcres(form.rawArea, form.areaUnit);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!Number(form.rawArea) || Number(form.rawArea) <= 0) {
      setError('Area must be greater than 0.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          name: form.name.trim(),
          village: form.village.trim(),
          rawArea: Number(form.rawArea),
          areaUnit: form.areaUnit,
          soilType: form.soilType.trim(),
          irrigationSource: form.irrigationSource.trim(),
          notes: form.notes.trim(),
        },
        initialData?.id
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save plot.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialData ? 'Edit Land Plot' : 'Register Land Plot'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white border border-[#E5E2D9] shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] overflow-y-auto">
        <div className="px-6 py-4 bg-[#1B5E20] text-white flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">
              {initialData ? `Edit Plot: ${getPlotLabel(initialData)}` : 'Register Agricultural Land'}
            </h2>
            <p className="text-xs text-emerald-100">
              Supports Acres or Cents (1 Acre = 100 Cents)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] min-w-[48px] rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Plot Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Chintalapudi North"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Village Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Chintalapudi"
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Land Area
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g. 80 or 1.5"
                value={form.rawArea}
                onChange={(e) => setForm({ ...form, rawArea: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Unit
              </label>
              <select
                value={form.areaUnit}
                onChange={(e) => setForm({ ...form, areaUnit: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937]"
              >
                <option value="Cents">Cents (100 Cents = 1 Acre)</option>
                <option value="Acres">Acres</option>
              </select>
            </div>
          </div>

          {Number(form.rawArea) > 0 && (
            <div className="rounded-xl bg-[#F8F7F2] border border-[#E5E2D9] px-3.5 py-2.5 text-xs font-semibold text-[#1B5E20]">
              Normalized Land Size: <span className="font-extrabold">{computedAcres.toFixed(2)} Acres</span>{' '}
              ({Math.round(computedAcres * 100)} Cents)
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Soil Type (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Alluvial Clay Loam"
                value={form.soilType}
                onChange={(e) => setForm({ ...form, soilType: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm text-[#1F2937]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
                Irrigation Source (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Canal / Borewell"
                value={form.irrigationSource}
                onChange={(e) => setForm({ ...form, irrigationSource: e.target.value })}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm text-[#1F2937]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5">
              Plot Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="Elevation, drainage, or historical soil notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm text-[#1F2937]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl border border-[#D8D3C4] text-sm font-semibold text-[#4B5563] hover:bg-[#F8F7F2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] px-6 rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {saving ? 'Saving...' : initialData ? 'Save Changes' : 'Register Land'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Deletion',
  description = '',
}) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPassword('');
    setShowPassword(false);
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Please enter your password to confirm deletion.');
      return;
    }

    setDeleting(true);
    try {
      await onConfirm(password);
      onClose();
    } catch (err) {
      setError(err.message || 'Incorrect password. Deletion cancelled.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-[#E5E2D9] shadow-2xl overflow-hidden max-h-[92dvh] overflow-y-auto">
        <div className="px-6 py-4 bg-red-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h2 className="font-display text-lg font-bold">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close delete confirmation"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/15 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {description && (
            <p className="text-sm text-[#1F2937] bg-red-50/70 border border-red-200 rounded-xl p-3 font-medium">
              {description}
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-800 text-sm font-semibold"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="delete-confirm-password"
              className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5"
            >
              Enter Password to Delete
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="delete-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoFocus
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[48px] pl-10 pr-12 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-red-600"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="min-h-[44px] min-w-[44px] absolute right-1 top-1/2 -translate-y-1/2 rounded-lg text-[#6B7280] hover:text-[#1F2937] flex items-center justify-center cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-xl border border-[#D8D3C4] text-sm font-semibold text-[#4B5563] hover:bg-[#F8F7F2] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={deleting}
              className="min-h-[48px] px-5 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm cursor-pointer"
            >
              {deleting ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
