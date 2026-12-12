import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

const LEFT_STALKS = [
  { x: 18, h: 170, lean: 14, scale: 1.0 },
  { x: 42, h: 220, lean: 20, scale: 1.05 },
  { x: 68, h: 150, lean: 12, scale: 0.92 },
  { x: 92, h: 195, lean: 18, scale: 0.96 },
];

const RIGHT_STALKS = [
  { x: 102, h: 180, lean: -14, scale: 1.0 },
  { x: 78, h: 230, lean: -20, scale: 1.06 },
  { x: 52, h: 155, lean: -12, scale: 0.92 },
  { x: 28, h: 190, lean: -16, scale: 0.95 },
];

export default function SideFieldDecor({ seasonFilter = 'All' }) {
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!wrapRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to('.side-stalk-left', {
        rotation: (i) => 4.5 + (i % 2) * 2,
        duration: (i) => 2.6 + (i % 3) * 0.45,
        repeat: -1,
        yoyo: true,
        stagger: 0.18,
        ease: 'sine.inOut',
        transformOrigin: 'bottom center',
      });

      gsap.to('.side-stalk-right', {
        rotation: (i) => -(4.5 + (i % 2) * 2),
        duration: (i) => 2.7 + (i % 3) * 0.45,
        repeat: -1,
        yoyo: true,
        stagger: 0.2,
        ease: 'sine.inOut',
        transformOrigin: 'bottom center',
      });

      gsap.to('.side-mote', {
        y: -26,
        x: (i) => (i % 2 === 0 ? 10 : -10),
        opacity: 0.25,
        duration: (i) => 3.2 + (i % 4) * 0.5,
        repeat: -1,
        yoyo: true,
        stagger: 0.22,
        ease: 'sine.inOut',
      });

      gsap.to('.side-contour', {
        y: 6,
        duration: 4.5,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        stagger: 0.4,
      });
    }, wrapRef);

    return () => ctx.revert();
  }, []);

  const isSarva = seasonFilter === 'Sarva';
  const isDalva = seasonFilter === 'Dalva';
  const accentStroke = isSarva ? '#1B5E20' : isDalva ? '#D97706' : '#2E7D32';
  const grainColor = isSarva ? '#84CC16' : '#F59E0B';

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0 hidden xl:block"
    >
      <div className="absolute inset-y-0 left-0 w-36 2xl:w-52 bg-gradient-to-r from-[#1B5E20]/[0.06] via-[#2E7D32]/[0.02] to-transparent">
        <svg viewBox="0 0 130 800" preserveAspectRatio="xMinYMax slice" className="w-full h-full">
          <path
            className="side-contour"
            d="M-10,140 Q65,240 20,420 T45,720"
            fill="none"
            stroke={accentStroke}
            strokeWidth="1.5"
            opacity="0.14"
          />
          <path
            className="side-contour"
            d="M-10,240 Q85,360 35,540 T65,810"
            fill="none"
            stroke="#D97706"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            opacity="0.16"
          />
          {[110, 210, 320, 440, 560].map((cy, idx) => (
            <circle
              key={cy}
              className="side-mote"
              cx={24 + (idx % 3) * 26}
              cy={cy}
              r={2.5 + (idx % 2) * 1.4}
              fill={idx % 2 === 0 ? '#F59E0B' : '#2E7D32'}
              opacity="0.45"
            />
          ))}
          <g transform="translate(0, 800)">
            {LEFT_STALKS.map((s) => (
              <g
                key={s.x}
                className="side-stalk-left"
                transform={`translate(${s.x}, 0) scale(${s.scale})`}
                opacity="0.48"
              >
                <path
                  d={`M0,0 Q${s.lean * 0.45},-${s.h * 0.55} ${s.lean},-${s.h}`}
                  stroke="#2E7D32"
                  strokeWidth="2.8"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M${s.lean * 0.35},-${s.h * 0.42} Q${s.lean * 0.35 - 24},-${s.h * 0.65} ${s.lean * 0.35 - 32},-${s.h * 0.52}`}
                  stroke="#65A30D"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M${s.lean * 0.58},-${s.h * 0.6} Q${s.lean * 0.58 + 22},-${s.h * 0.78} ${s.lean * 0.58 + 30},-${s.h * 0.66}`}
                  stroke="#1B5E20"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M${s.lean},-${s.h} Q${s.lean + 12},-${s.h + 12} ${s.lean + 22},-${s.h - 10}`}
                  stroke={grainColor}
                  strokeWidth="3.5"
                  fill="none"
                  strokeLinecap="round"
                />
                <ellipse cx={s.lean + 9} cy={-(s.h + 3)} rx="4.2" ry="2.4" fill="#FBBF24" />
                <ellipse cx={s.lean + 16} cy={-(s.h - 2)} rx="3.8" ry="2.2" fill="#F59E0B" />
                <ellipse cx={s.lean + 21} cy={-(s.h - 8)} rx="3.4" ry="2.0" fill="#D97706" />
              </g>
            ))}
          </g>
        </svg>
      </div>

      <div className="absolute inset-y-0 right-0 w-36 2xl:w-52 bg-gradient-to-l from-[#D97706]/[0.07] via-[#F59E0B]/[0.02] to-transparent">
        <svg viewBox="0 0 130 800" preserveAspectRatio="xMaxYMax slice" className="w-full h-full">
          <path
            className="side-contour"
            d="M140,120 Q55,260 105,450 T75,760"
            fill="none"
            stroke="#D97706"
            strokeWidth="1.5"
            opacity="0.16"
          />
          <path
            className="side-contour"
            d="M140,260 Q45,390 95,570 T60,810"
            fill="none"
            stroke={accentStroke}
            strokeWidth="1.5"
            strokeDasharray="6 6"
            opacity="0.15"
          />
          {[95, 195, 310, 460, 585].map((cy, idx) => (
            <circle
              key={cy}
              className="side-mote"
              cx={98 - (idx % 3) * 24}
              cy={cy}
              r={2.5 + (idx % 2) * 1.4}
              fill={idx % 2 === 0 ? '#D97706' : '#65A30D'}
              opacity="0.45"
            />
          ))}
          <g transform="translate(0, 800)">
            {RIGHT_STALKS.map((s) => (
              <g
                key={s.x}
                className="side-stalk-right"
                transform={`translate(${s.x}, 0) scale(${s.scale})`}
                opacity="0.48"
              >
                <path
                  d={`M0,0 Q${s.lean * 0.45},-${s.h * 0.55} ${s.lean},-${s.h}`}
                  stroke="#2E7D32"
                  strokeWidth="2.8"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M${s.lean * 0.35},-${s.h * 0.42} Q${s.lean * 0.35 + 24},-${s.h * 0.65} ${s.lean * 0.35 + 32},-${s.h * 0.52}`}
                  stroke="#65A30D"
                  strokeWidth="2.4"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M${s.lean * 0.58},-${s.h * 0.6} Q${s.lean * 0.58 - 22},-${s.h * 0.78} ${s.lean * 0.58 - 30},-${s.h * 0.66}`}
                  stroke="#1B5E20"
                  strokeWidth="2.2"
                  fill="none"
                  strokeLinecap="round"
                />
                <path
                  d={`M${s.lean},-${s.h} Q${s.lean - 12},-${s.h + 12} ${s.lean - 22},-${s.h - 10}`}
                  stroke={grainColor}
                  strokeWidth="3.5"
                  fill="none"
                  strokeLinecap="round"
                />
                <ellipse cx={s.lean - 9} cy={-(s.h + 3)} rx="4.2" ry="2.4" fill="#FBBF24" />
                <ellipse cx={s.lean - 16} cy={-(s.h - 2)} rx="3.8" ry="2.2" fill="#F59E0B" />
                <ellipse cx={s.lean - 21} cy={-(s.h - 8)} rx="3.4" ry="2.0" fill="#D97706" />
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}

