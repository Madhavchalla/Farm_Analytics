import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Eye, EyeOff, Lock, Sprout, User } from 'lucide-react';
import SideFieldDecor from './SideFieldDecor';

export default function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const cardRef = useRef(null);

  useEffect(() => {
    if (!cardRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        cardRef.current,
        { y: 24, opacity: 0, scale: 0.97 },
        { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out' }
      );
    }, cardRef);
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
    <div className="relative min-h-screen bg-[#F8F7F2] bg-[radial-gradient(ellipse_at_top_left,_rgba(46,125,50,0.08),_transparent_45%),radial-gradient(ellipse_at_top_right,_rgba(245,158,11,0.09),_transparent_45%)] flex items-center justify-center p-4">
      <SideFieldDecor seasonFilter="All" />

      <div
        ref={cardRef}
        className="relative z-10 w-full max-w-md rounded-3xl bg-white border border-[#E5E2D9] shadow-xl overflow-hidden"
      >
        <div className="px-6 py-6 bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] text-white space-y-2">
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
    </div>
  );
}
