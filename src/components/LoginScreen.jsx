import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Eye, EyeOff, Lock, Sprout, User } from 'lucide-react';

const LEFT_STAGES = [
  {
    id: 1,
    step: 'Step 01',
    title: 'Seed Sowing',
    subtitle: 'Golden paddy seeds placed in moist soil',
    image: '/images/lifecycle/stage1-seed.jpg',
    accent: '#92400E',
    pillBg: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  {
    id: 2,
    step: 'Step 02',
    title: 'Sprouting Nursery',
    subtitle: 'Vibrant green seedlings take root',
    image: '/images/lifecycle/stage2-sprout.jpg',
    accent: '#2E7D32',
    pillBg: 'bg-emerald-100 text-[#1B5E20] border-emerald-200',
  },
  {
    id: 3,
    step: 'Step 03',
    title: 'Monsoon Tillering',
    subtitle: 'Lush young stalks in delta water',
    image: '/images/lifecycle/stage3-tillering.jpg',
    accent: '#1B5E20',
    pillBg: 'bg-emerald-100 text-[#1B5E20] border-emerald-200',
  },
];

const RIGHT_STAGES = [
  {
    id: 4,
    step: 'Step 04',
    title: 'Panicle Flowering',
    subtitle: 'Grain formation under warm sunshine',
    image: '/images/lifecycle/stage4-flowering.jpg',
    accent: '#4D7C0F',
    pillBg: 'bg-lime-100 text-lime-900 border-lime-200',
  },
  {
    id: 5,
    step: 'Step 05',
    title: 'Golden Ripening',
    subtitle: 'Heavy amber panicles ready to cut',
    image: '/images/lifecycle/stage5-ripening.jpg',
    accent: '#D97706',
    pillBg: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  {
    id: 6,
    step: 'Step 06',
    title: 'Harvest & Storage',
    subtitle: '75kg bags weighed & tracked in analytics',
    image: '/images/lifecycle/stage6-harvest.jpg',
    accent: '#B45309',
    pillBg: 'bg-orange-100 text-orange-900 border-orange-200',
  },
];

function StageCard({ stage, side, isDesktop = false }) {
  const outerRef = useRef(null);
  const surfaceRef = useRef(null);
  const glowRef = useRef(null);

  const handleMouseMove = (e) => {
    const surface = surfaceRef.current;
    const glow = glowRef.current;
    if (!surface) return;

    const rect = surface.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const normX = (x / rect.width - 0.5) * 2;
    const normY = (y / rect.height - 0.5) * 2;

    gsap.to(surface, {
      rotateX: -normY * 6.5,
      rotateY: normX * 7.5,
      x: normX * 5,
      y: -6 + normY * 3,
      scale: 1.03,
      duration: 0.25,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    if (glow) {
      glow.style.background = `radial-gradient(240px circle at ${x}px ${y}px, ${stage.accent}26, rgba(245, 158, 11, 0.16) 45%, transparent 75%)`;
      gsap.to(glow, { opacity: 1, duration: 0.2, overwrite: 'auto' });
    }
  };

  const handleMouseEnter = () => {
    if (outerRef.current) {
      gsap.set(outerRef.current, { zIndex: 30 });
    }
    if (surfaceRef.current) {
      gsap.to(surfaceRef.current, {
        y: -6,
        scale: 1.03,
        borderColor: stage.accent,
        boxShadow: '0 22px 42px -12px rgba(27, 94, 32, 0.28), 0 8px 18px -6px rgba(217, 119, 6, 0.22)',
        duration: 0.25,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  };

  const handleMouseLeave = () => {
    if (outerRef.current) {
      gsap.set(outerRef.current, { zIndex: 1 });
    }
    if (surfaceRef.current) {
      gsap.to(surfaceRef.current, {
        rotateX: 0,
        rotateY: 0,
        x: 0,
        y: 0,
        scale: 1,
        borderColor: '#E5E2D9',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.08)',
        duration: 0.45,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
    if (glowRef.current) {
      gsap.to(glowRef.current, { opacity: 0, duration: 0.3, overwrite: 'auto' });
    }
  };

  return (
    <div
      ref={outerRef}
      className={`lifecycle-stage-${side} ${
        isDesktop ? 'desktop-stage-card' : 'mobile-stage-card'
      } relative rounded-2xl shrink-0 w-[230px] sm:w-[250px] lg:w-full lg:h-full snap-center min-h-0`}
      style={{ perspective: '1000px' }}
      data-stage={stage.id}
    >
      <article
        ref={surfaceRef}
        onMouseEnter={handleMouseEnter}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ transformStyle: 'preserve-3d', willChange: 'transform' }}
        className="group relative h-full w-full overflow-hidden rounded-2xl bg-white border border-[#E5E2D9] shadow-sm flex flex-col lg:flex-row items-stretch cursor-pointer select-none"
      >
        {/* Cursor-tracking Spotlight Overlay */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0"
        />

        {/* Realistic Photograph (absolute inset-0 prevents portrait image from stretching grid rows) */}
        <div className="relative h-28 sm:h-32 lg:h-full lg:w-[44%] shrink-0 overflow-hidden bg-[#EFECE3]">
          <div className="absolute inset-0 transition-transform duration-300 ease-out group-hover:scale-108">
            <img
              src={stage.image}
              alt={`${stage.step}: ${stage.title}`}
              className="stage-photo absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
          <span
            className={`absolute top-2.5 left-2.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border shadow-xs transition-transform duration-200 group-hover:scale-105 ${stage.pillBg}`}
          >
            {stage.step}
          </span>
        </div>

        {/* Stage Details + Advancing Progress Bar */}
        <div className="relative z-20 flex-1 p-3 sm:p-3.5 lg:p-4 flex flex-col justify-between min-w-0 min-h-0">
          <div>
            <h2 className="font-display text-sm sm:text-base lg:text-lg font-bold text-[#1F2937] group-hover:text-[#1B5E20] transition-colors leading-snug truncate">
              {stage.title}
            </h2>
            <p className="text-xs text-[#4B5563] mt-0.5 lg:mt-1 leading-relaxed line-clamp-2">
              {stage.subtitle}
            </p>
          </div>

          <div className="mt-2.5 lg:mt-3 space-y-1">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">
              <span>Life Cycle Stage</span>
              <span style={{ color: stage.accent }}>{stage.id} / 6</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#EFECE3] overflow-hidden">
              <div
                className="stage-advance-bar h-full rounded-full"
                style={{
                  width: '100%',
                  background:
                    stage.id <= 3
                      ? 'linear-gradient(90deg, #1B5E20, #65A30D)'
                      : 'linear-gradient(90deg, #D97706, #FBBF24)',
                }}
              />
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

export default function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pageRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!pageRef.current) return;
    const ctx = gsap.context(() => {
      // 1. Center login card entrance
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { y: 24, opacity: 0, scale: 0.96 },
          { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' }
        );
      }

      // 2. Left 3 stages slide in from left
      gsap.fromTo(
        '.lifecycle-stage-left',
        { x: -36, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power3.out',
        }
      );

      // 3. Right 3 stages slide in from right
      gsap.fromTo(
        '.lifecycle-stage-right',
        { x: 36, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power3.out',
        }
      );

      // 4. Subtle Ken Burns breathing zoom on all 6 stage photographs
      gsap.to('.stage-photo', {
        scale: 1.09,
        duration: 5.5,
        repeat: -1,
        yoyo: true,
        stagger: 0.55,
        ease: 'sine.inOut',
      });

      // 5. Continuous sequential Crop Life-Cycle highlight & advancing bar (Steps 1 -> 6)
      const desktopCards = [...pageRef.current.querySelectorAll('.desktop-stage-card')];
      const mobileCards = [...pageRef.current.querySelectorAll('.mobile-stage-card')];
      const animateSequence = (cards) => {
        if (!cards.length) return;
        const tl = gsap.timeline({ repeat: -1 });
        cards.forEach((card) => {
          const bar = card.querySelector('.stage-advance-bar');
          tl.fromTo(
            bar,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 1.25, ease: 'power2.out' }
          )
            .to(
              card,
              {
                y: -3,
                boxShadow: '0 0 0 2px rgba(217, 119, 6, 0.7), 0 14px 30px rgba(27, 94, 32, 0.16)',
                duration: 0.45,
                ease: 'power2.out',
              },
              '<'
            )
            .to(card, {
              y: 0,
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
              duration: 0.45,
              ease: 'power2.inOut',
            });
        });
      };
      animateSequence(desktopCards);
      animateSequence(mobileCards);
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true);
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      ref={pageRef}
      className="min-h-[100dvh] bg-[#F8F7F2] p-3.5 sm:p-5 flex items-center justify-center overflow-x-hidden"
    >
      <div className="w-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch lg:min-h-[540px] lg:h-[calc(100dvh-2.5rem)]">
        {/* Mobile/Tablet Swipeable Strip of All 6 Crop Lifecycle Stages */}
        <section
          aria-label="Crop Lifecycle Stages"
          className="order-2 lg:hidden space-y-2 pb-2"
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
              Crop Life Cycle (Swipe 1 → 6)
            </span>
            <span className="text-[11px] font-semibold text-[#1B5E20]">Seed to Harvest</span>
          </div>
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-2 no-scrollbar">
            {[...LEFT_STAGES, ...RIGHT_STAGES].map((stage) => (
              <StageCard
                key={stage.id}
                stage={stage}
                side={stage.id <= 3 ? 'left' : 'right'}
              />
            ))}
          </div>
        </section>

        {/* Desktop Left Side: Stages 1, 2, 3 bounded cleanly to viewport height */}
        <section
          aria-label="Crop Lifecycle Stages 1 to 3"
          className="hidden lg:grid order-1 lg:col-span-4 lg:grid-cols-1 lg:grid-rows-[repeat(3,minmax(0,1fr))] gap-3.5 h-full min-h-0"
        >
          {LEFT_STAGES.map((stage) => (
            <StageCard key={stage.id} stage={stage} side="left" isDesktop />
          ))}
        </section>

        {/* Center Column: Farmer Owner Login Form */}
        <main className="order-1 lg:order-2 lg:col-span-4 flex items-center justify-center py-1">
          <div
            ref={cardRef}
            className="w-full max-w-md rounded-3xl bg-white border border-[#E5E2D9] shadow-2xl overflow-hidden"
          >
            <div className="px-5 sm:px-6 py-5 bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] text-white space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide bg-amber-400/20 text-amber-200 border border-amber-300/35">
                <Sprout className="w-3.5 h-3.5" />
                Harvest Analytics
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                Farmer Owner Login
              </h1>
              <p className="text-xs sm:text-sm text-emerald-100">
                Sign in to view, add, or manage your private land plots and seasonal yields.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-username"
                  className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-username"
                    type="text"
                    autoComplete="username"
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full min-h-[48px] pl-10 pr-3.5 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase tracking-wide text-[#4B5563] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[48px] pl-10 pr-12 rounded-xl bg-[#F8F7F2] border border-[#D8D3C4] text-sm font-semibold text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]"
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

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] rounded-xl bg-[#1B5E20] hover:bg-[#2E7D32] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                {loading ? 'Signing in...' : 'Unlock Farm Dashboard'}
              </button>

              <p className="text-[11px] text-center text-[#6B7280]">
                Protected by HttpOnly signed session cookies. Only authenticated owners can read or modify records.
              </p>
            </form>
          </div>
        </main>

        {/* Desktop Right Side: Stages 4, 5, 6 bounded cleanly to viewport height */}
        <section
          aria-label="Crop Lifecycle Stages 4 to 6"
          className="hidden lg:grid order-3 lg:col-span-4 lg:grid-cols-1 lg:grid-rows-[repeat(3,minmax(0,1fr))] gap-3.5 h-full min-h-0"
        >
          {RIGHT_STAGES.map((stage) => (
            <StageCard key={stage.id} stage={stage} side="right" isDesktop />
          ))}
        </section>
      </div>
    </div>
  );
}
