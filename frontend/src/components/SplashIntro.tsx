import React, { useEffect, useState } from 'react';

interface SplashIntroProps {
  onComplete: () => void;
}

export const SplashIntro: React.FC<SplashIntroProps> = ({ onComplete }) => {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    // Respect reduced motion accessibility preference
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onComplete();
      return;
    }

    const exitTimer = setTimeout(() => setExiting(true), 1350);
    const doneTimer = setTimeout(() => onComplete(), 1750);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#F0FDF8] via-white to-[#E6F7F1] px-6 ${
        exiting ? 'animate-splash-exit pointer-events-none' : ''
      }`}
      aria-label="DispensaryCare loading"
    >
      {/* Subtle decorative glow */}
      <div className="absolute w-72 h-72 rounded-full bg-[#159B72]/12 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-white shadow-brand border border-[#159B72]/15 p-3 flex items-center justify-center animate-scale-in">
          <img
            src="/assets/logo.png"
            alt="DispensaryCare"
            className="w-full h-full object-contain object-center"
          />
        </div>

        <h1
          className="mt-5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#172B35] animate-fade-in-up"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif", animationDelay: '0.15s' }}
        >
          Dispensary<span className="text-[#159B72]">Care</span>
        </h1>

        <p
          className="mt-2 text-sm sm:text-base font-semibold text-[#087653] tracking-wide animate-fade-in-up"
          style={{ animationDelay: '0.3s' }}
        >
          Your Health, Our Care
        </p>
      </div>
    </div>
  );
};
