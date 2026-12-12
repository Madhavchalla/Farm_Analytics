import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { CheckCircle2 } from 'lucide-react';

export default function HarvestCelebration({ event, onDone }) {
  const containerRef = useRef(null);
  const sackRef = useRef(null);
  const basketRef = useRef(null);
  const grainsRef = useRef(null);

  useEffect(() => {
    if (!event) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setTimeout(() => onDone?.(), 1600);
        },
      });

      tl.fromTo(
        containerRef.current,
        { y: 28, opacity: 0, scale: 0.92 },
        { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' }
      )
        .fromTo(
          sackRef.current,
          { y: -56, scale: 0.75, rotation: -12, opacity: 0 },
          { y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.65, ease: 'back.out(1.7)' }
        )
        .to(
          basketRef.current,
          { scaleY: 0.88, scaleX: 1.07, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 1 },
          '-=0.18'
        )
        .fromTo(
          grainsRef.current.querySelectorAll('.spark-grain'),
          { scale: 0, opacity: 1, y: 0, x: 0 },
          {
            scale: 1,
            opacity: 0,
            y: (i) => -18 - (i % 3) * 10,
            x: (i) => (i - 2) * 14,
            duration: 0.6,
            ease: 'power2.out',
            stagger: 0.04,
          },
          '-=0.2'
        );
    }, containerRef);

    return () => ctx.revert();
  }, [event, onDone]);

  if (!event) return null;

  return (
    <div className="fixed bottom-24 md:bottom-5 right-3 sm:right-5 left-3 sm:left-auto z-50 no-print pointer-events-none flex justify-end">
      <div
        ref={containerRef}
        className="pointer-events-auto flex items-center gap-4 rounded-2xl bg-white border-2 border-[#F59E0B] shadow-2xl px-4 sm:px-5 py-3.5 sm:py-4 w-full sm:w-auto sm:max-w-sm"
      >
        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 80 80" className="w-16 h-16 overflow-visible">
            {/* Spark Grains */}
            <g ref={grainsRef}>
              {[0, 1, 2, 3, 4].map((i) => (
                <ellipse
                  key={i}
                  className="spark-grain"
                  cx="40"
                  cy="34"
                  rx="3.2"
                  ry="2"
                  fill="#F59E0B"
                />
              ))}
            </g>

            {/* Dropping Golden Paddy Sack */}
            <g ref={sackRef}>
              <path
                d="M27,24 Q40,18 53,24 L56,42 Q40,48 24,42 Z"
                fill="#F59E0B"
                stroke="#B45309"
                strokeWidth="2"
              />
              <path d="M34,18 L46,18 L43,23 L37,23 Z" fill="#D97706" stroke="#92400E" strokeWidth="1.5" />
              <text x="40" y="36" textAnchor="middle" fontSize="9" fontWeight="800" fill="#78350F">
                75kg
              </text>
            </g>

            {/* Woven Harvest Basket */}
            <g ref={basketRef} style={{ transformOrigin: '40px 64px' }}>
              <path
                d="M16,44 L64,44 L56,68 Q40,73 24,68 Z"
                fill="#92400E"
                stroke="#78350F"
                strokeWidth="2"
              />
              <line x1="20" y1="52" x2="60" y2="52" stroke="#D97706" strokeWidth="1.5" />
              <line x1="23" y1="60" x2="57" y2="60" stroke="#D97706" strokeWidth="1.5" />
            </g>
          </svg>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[#1B5E20] font-bold text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Harvest Logged!</span>
          </div>
          <p className="text-xs font-semibold text-[#1F2937] mt-0.5 truncate">
            {event.plotName} • {event.year} {event.season}
          </p>
          <p className="text-xs text-[#D97706] font-bold mt-0.5">
            Normalized: {event.normalizedSummary}
          </p>
        </div>
      </div>
    </div>
  );
}
