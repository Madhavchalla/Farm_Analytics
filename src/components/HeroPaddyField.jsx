import React, { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { CloudRain, Layers, LogOut, MapPin, Plus, Sprout, Sun } from 'lucide-react';

const STALK_CONFIGS = Array.from({ length: 28 }, (_, i) => {
  const x = 28 + i * 42 + ((i % 3) - 1) * 7;
  const height = 56 + (i % 5) * 9;
  const lean = (i % 2 === 0 ? 1 : -1) * (4 + (i % 4) * 2.5);
  const scale = 0.85 + (i % 4) * 0.08;
  return { id: i, x, height, lean, scale };
});

const RAIN_DROPS = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  x: (i * 41 + 15) % 1180,
  y: (i * 29) % 160,
  len: 14 + (i % 3) * 6,
}));

const SUN_MOTES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  cx: (i * 67 + 40) % 1160,
  cy: 30 + ((i * 37) % 120),
  r: 1.8 + (i % 3) * 1.1,
}));

export default function HeroPaddyField({
  seasonFilter,
  onSeasonChange,
  totalAcres,
  villageCount,
  username,
  onLogout,
  onOpenAddHarvest,
  onOpenAddPlot,
}) {
  const svgRef = useRef(null);
  const stalksRef = useRef([]);
  const rainRef = useRef(null);
  const sunMotesRef = useRef(null);
  const sunRaysRef = useRef(null);
  const ripplesRef = useRef([]);
  const skyStop1Ref = useRef(null);
  const skyStop2Ref = useRef(null);
  const skyStop3Ref = useRef(null);

  const atmosphere = useMemo(() => {
    if (seasonFilter === 'Sarva') {
      return {
        label: 'Sarva (Kharif Monsoon)',
        stop1: '#144225',
        stop2: '#23643B',
        stop3: '#A8D5BA',
        hillBack: '#1B4D2E',
        hillFront: '#256038',
        waterColor: '#5BA4A4',
        badgeBg: 'bg-emerald-950/60 text-emerald-50 border-emerald-300/30',
      };
    }
    if (seasonFilter === 'Dalva') {
      return {
        label: 'Dalva (Rabi Golden Harvest)',
        stop1: '#92400E',
        stop2: '#D97706',
        stop3: '#FDE68A',
        hillBack: '#3F6212',
        hillFront: '#4D7C0F',
        waterColor: '#38BDF8',
        badgeBg: 'bg-amber-950/55 text-amber-50 border-amber-200/40',
      };
    }
    return {
      label: 'All Seasons (Sarva & Dalva)',
      stop1: '#1B5E20',
      stop2: '#2E7D32',
      stop3: '#F6E3A6',
      hillBack: '#1F5128',
      hillFront: '#2E6B36',
      waterColor: '#48A9A6',
      badgeBg: 'bg-emerald-950/55 text-emerald-50 border-white/25',
    };
  }, [seasonFilter]);

  // Organic paddy stalk sway + water ripples
  useEffect(() => {
    const ctx = gsap.context(() => {
      const stalkNodes = stalksRef.current.filter(Boolean);
      gsap.to(stalkNodes, {
        rotation: (i) => (i % 2 === 0 ? 7 : 5.5),
        duration: (i) => 2.1 + (i % 4) * 0.35,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: {
          each: 0.08,
          from: 'start',
        },
        transformOrigin: 'bottom center',
      });

      const rippleNodes = ripplesRef.current.filter(Boolean);
      gsap.to(rippleNodes, {
        scaleX: 1.18,
        opacity: 0.2,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        stagger: 0.4,
        ease: 'sine.inOut',
        transformOrigin: 'center center',
      });
    }, svgRef);

    return () => ctx.revert();
  }, []);

  // Season atmosphere transitions (sky gradient + rain vs sunbeams)
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (skyStop1Ref.current && skyStop2Ref.current && skyStop3Ref.current) {
        gsap.to(skyStop1Ref.current, { attr: { 'stop-color': atmosphere.stop1 }, duration: 0.8, ease: 'power2.out' });
        gsap.to(skyStop2Ref.current, { attr: { 'stop-color': atmosphere.stop2 }, duration: 0.8, ease: 'power2.out' });
        gsap.to(skyStop3Ref.current, { attr: { 'stop-color': atmosphere.stop3 }, duration: 0.8, ease: 'power2.out' });
      }

      if (rainRef.current) {
        const isSarva = seasonFilter === 'Sarva';
        gsap.to(rainRef.current, { opacity: isSarva ? 0.72 : 0, duration: 0.6 });
        if (isSarva) {
          gsap.fromTo(
            rainRef.current.querySelectorAll('.rain-streak'),
            { y: -30, x: 8 },
            {
              y: 190,
              x: -18,
              duration: 0.95,
              repeat: -1,
              ease: 'none',
              stagger: { each: 0.04, from: 'random' },
            }
          );
        }
      }

      if (sunMotesRef.current && sunRaysRef.current) {
        const isDalva = seasonFilter === 'Dalva' || seasonFilter === 'All';
        gsap.to(sunRaysRef.current, {
          opacity: seasonFilter === 'Dalva' ? 0.55 : seasonFilter === 'All' ? 0.28 : 0.06,
          duration: 0.8,
        });
        gsap.to(sunMotesRef.current, {
          opacity: isDalva ? 0.85 : 0,
          duration: 0.7,
        });
        if (isDalva) {
          gsap.to(sunMotesRef.current.querySelectorAll('.sun-mote'), {
            y: -14,
            x: 8,
            opacity: 0.3,
            duration: 2.8,
            repeat: -1,
            yoyo: true,
            stagger: 0.15,
            ease: 'sine.inOut',
          });
        }
      }
    }, svgRef);

    return () => ctx.revert();
  }, [seasonFilter, atmosphere]);

  // Subtle interactive breeze deflection on pointer move
  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const stalkNodes = stalksRef.current.filter(Boolean);
    gsap.to(stalkNodes, {
      skewX: relX * 8,
      duration: 0.6,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handlePointerLeave = () => {
    const stalkNodes = stalksRef.current.filter(Boolean);
    gsap.to(stalkNodes, {
      skewX: 0,
      duration: 1.0,
      ease: 'sine.out',
      overwrite: 'auto',
    });
  };

  return (
    <header
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className="relative overflow-hidden rounded-3xl border border-[#D8D3C4] shadow-md bg-[#1B5E20] text-white"
    >
      {/* Animated Multi-Layer SVG Paddy Scene */}
      <svg
        ref={svgRef}
        viewBox="0 0 1200 260"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none select-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="dhanyaSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop ref={skyStop1Ref} offset="0%" stopColor={atmosphere.stop1} />
            <stop ref={skyStop2Ref} offset="52%" stopColor={atmosphere.stop2} />
            <stop ref={skyStop3Ref} offset="100%" stopColor={atmosphere.stop3} />
          </linearGradient>
          <linearGradient id="paddyGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FBBF24" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id="terraceGrad1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#2E7D32" />
            <stop offset="100%" stopColor="#1B5E20" />
          </linearGradient>
          <radialGradient id="sunGlow" cx="85%" cy="22%" r="36%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky */}
        <rect width="1200" height="260" fill="url(#dhanyaSkyGrad)" />

        {/* Sun Glow & Rays (Dalva / All) */}
        <g ref={sunRaysRef} opacity="0.35">
          <rect width="1200" height="260" fill="url(#sunGlow)" />
          <circle cx="1025" cy="54" r="28" fill="#FEF08A" opacity="0.85" />
          <polygon points="1025,54 780,260 880,260" fill="#FEF3C7" opacity="0.14" />
          <polygon points="1025,54 920,260 1015,260" fill="#FEF3C7" opacity="0.16" />
          <polygon points="1025,54 1060,260 1160,260" fill="#FEF3C7" opacity="0.12" />
        </g>

        {/* Distant Rural Hills */}
        <path
          d="M0,165 Q160,110 340,145 T720,138 T1060,148 L1200,132 L1200,260 L0,260 Z"
          fill={atmosphere.hillBack}
          opacity="0.58"
        />
        <path
          d="M0,185 Q220,142 480,174 T940,164 L1200,178 L1200,260 L0,260 Z"
          fill={atmosphere.hillFront}
          opacity="0.72"
        />

        {/* Palm Tree Silhouettes on distant bund */}
        <g fill="#143D1B" opacity="0.55">
          <path d="M915,165 Q917,138 921,118 L924,118 Q921,138 919,165 Z" />
          <path d="M922,118 Q905,112 898,122 Q910,118 922,118 Z" />
          <path d="M922,118 Q936,108 946,118 Q934,116 922,118 Z" />
          <path d="M922,118 Q914,104 924,100 Q926,110 922,118 Z" />

          <path d="M952,168 Q955,144 958,128 L961,128 Q959,144 956,168 Z" />
          <path d="M959,128 Q946,123 941,131 Q950,129 959,128 Z" />
          <path d="M959,128 Q971,122 979,130 Q969,128 959,128 Z" />
        </g>

        {/* Irrigation Canal / Water Terrace */}
        <path
          d="M0,204 Q320,192 640,204 T1200,198 L1200,224 L0,224 Z"
          fill={atmosphere.waterColor}
          opacity="0.55"
        />
        {/* Animated Water Ripples */}
        <g stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" fill="none">
          {[140, 390, 680, 960].map((rx, idx) => (
            <path
              key={rx}
              ref={(el) => (ripplesRef.current[idx] = el)}
              d={`M${rx},210 Q${rx + 28},206 ${rx + 56},210`}
              opacity="0.55"
            />
          ))}
        </g>

        {/* Foreground Paddy Bund */}
        <path
          d="M0,218 Q360,210 720,219 T1200,214 L1200,260 L0,260 Z"
          fill="url(#terraceGrad1)"
        />

        {/* Swaying Golden Paddy Stalks */}
        <g>
          {STALK_CONFIGS.map((s, idx) => (
            <g
              key={s.id}
              ref={(el) => (stalksRef.current[idx] = el)}
              transform={`translate(${s.x}, 256) scale(${s.scale})`}
            >
              {/* Stem */}
              <path
                d={`M0,0 Q${s.lean * 0.4},-${s.height * 0.55} ${s.lean},-${s.height}`}
                stroke="#A3E635"
                strokeWidth="2.4"
                fill="none"
                strokeLinecap="round"
              />
              {/* Left leaf blade */}
              <path
                d={`M${s.lean * 0.3},-${s.height * 0.4} Q${s.lean * 0.3 - 16},-${s.height * 0.62} ${s.lean * 0.3 - 22},-${s.height * 0.52}`}
                stroke="#65A30D"
                strokeWidth="2.2"
                fill="none"
                strokeLinecap="round"
              />
              {/* Right leaf blade */}
              <path
                d={`M${s.lean * 0.55},-${s.height * 0.58} Q${s.lean * 0.55 + 15},-${s.height * 0.76} ${s.lean * 0.55 + 21},-${s.height * 0.65}`}
                stroke="#84CC16"
                strokeWidth="2.0"
                fill="none"
                strokeLinecap="round"
              />
              {/* Golden Drooping Panicle (Grain Head) */}
              <path
                d={`M${s.lean},-${s.height} Q${s.lean + 9},-${s.height + 8} ${s.lean + 16},-${s.height - 6}`}
                stroke="url(#paddyGoldGrad)"
                strokeWidth="3.2"
                fill="none"
                strokeLinecap="round"
              />
              <ellipse cx={s.lean + 7} cy={-(s.height + 2)} rx="3.2" ry="1.8" fill="#FCD34D" />
              <ellipse cx={s.lean + 12} cy={-(s.height - 1)} rx="3.0" ry="1.7" fill="#F59E0B" />
              <ellipse cx={s.lean + 15} cy={-(s.height - 5)} rx="2.7" ry="1.6" fill="#D97706" />
            </g>
          ))}
        </g>

        {/* Monsoon Rain Streaks (Sarva) */}
        <g ref={rainRef} opacity="0">
          {RAIN_DROPS.map((d) => (
            <line
              key={d.id}
              className="rain-streak"
              x1={d.x}
              y1={d.y}
              x2={d.x - 6}
              y2={d.y + d.len}
              stroke="#E0F2FE"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.7"
            />
          ))}
        </g>

        {/* Sunlit Golden Pollen Motes (Dalva / All) */}
        <g ref={sunMotesRef} opacity="0.65">
          {SUN_MOTES.map((m) => (
            <circle
              key={m.id}
              className="sun-mote"
              cx={m.cx}
              cy={m.cy}
              r={m.r}
              fill="#FEF08A"
              opacity="0.75"
            />
          ))}
        </g>

        {/* Readability scrim on the left/bottom */}
        <rect
          width="1200"
          height="260"
          fill="url(#dhanyaSkyGrad)"
          opacity="0.18"
        />
      </svg>

      {/* Foreground Content Overlay */}
      <div className="relative z-10 p-5 sm:p-7 md:p-8 bg-gradient-to-r from-[#0F2E16]/80 via-[#0F2E16]/55 to-[#0F2E16]/35 backdrop-blur-[1px]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          {/* Brand & Acreage Summary */}
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase bg-amber-400/20 text-amber-200 border border-amber-300/35">
                <Sprout className="w-3.5 h-3.5" />
                DhanyaTrack Agritech Analytics
              </span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${atmosphere.badgeBg}`}>
                <MapPin className="w-3.5 h-3.5" />
                {totalAcres.toFixed(2)} Acres across {villageCount} {villageCount === 1 ? 'Village' : 'Villages'}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white drop-shadow-sm">
              Multi-Land &amp; Seasonal Crop Yield Analytics
            </h1>
            <p className="text-sm sm:text-base text-emerald-50/90 max-w-xl leading-relaxed">
              Normalize yields per acre across unequal plots and compare{' '}
              <strong className="text-amber-200 font-semibold">Sarva (Kharif)</strong> vs.{' '}
              <strong className="text-amber-200 font-semibold">Dalva (Rabi)</strong> harvest efficiency.
            </p>
          </div>

          {/* Right Side: Season Atmosphere Switcher & Primary Actions */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3">
            {/* Season Atmosphere Toggle */}
            <div
              role="group"
              aria-label="Season Atmosphere Switcher"
              className="grid grid-cols-3 sm:inline-flex p-1 rounded-2xl bg-black/35 border border-white/20 backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => onSeasonChange('All')}
                className={`min-h-[48px] px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  seasonFilter === 'All'
                    ? 'bg-white text-[#1B5E20] shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <Layers className="w-4 h-4 shrink-0" />
                All
              </button>
              <button
                type="button"
                onClick={() => onSeasonChange('Sarva')}
                className={`min-h-[48px] px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  seasonFilter === 'Sarva'
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <CloudRain className="w-4 h-4 shrink-0" />
                Sarva
              </button>
              <button
                type="button"
                onClick={() => onSeasonChange('Dalva')}
                className={`min-h-[48px] px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  seasonFilter === 'Dalva'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-white/90 hover:bg-white/10'
                }`}
              >
                <Sun className="w-4 h-4 shrink-0" />
                Dalva
              </button>
            </div>

            {/* Primary Field-Ready CTA Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenAddPlot}
                className="flex-1 sm:flex-initial min-h-[48px] px-3.5 sm:px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                + Add Plot
              </button>
              <button
                type="button"
                onClick={onOpenAddHarvest}
                className="flex-[2] sm:flex-initial min-h-[48px] px-4 sm:px-5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-amber-950/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                Add Harvest
              </button>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title={username ? `Signed in as ${username} — Click to logout` : 'Logout'}
                  className="min-h-[48px] px-3.5 rounded-xl bg-black/30 hover:bg-black/45 border border-white/25 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
