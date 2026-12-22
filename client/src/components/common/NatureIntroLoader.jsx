import React, { useEffect, useState } from 'react';

/**
 * Animated full-screen brand entrance loader for RPG Foundation — Nature:re Urban.
 * Plays on initial website load / page reload per device while app state hydrates underneath.
 * Matches both Light (#F6F7F3 / #174D3A) and Dark (#0B120F / #63DCA0) themes.
 */
export default function NatureIntroLoader({ onFinish }) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFadingOut(true), 2250);
    const doneTimer = setTimeout(() => onFinish(), 2750);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    setFadingOut(true);
    setTimeout(onFinish, 250);
  };

  return (
    <div
      role="status"
      aria-label="Loading RPG Foundation Nature:re Urban Platform"
      className={`fixed inset-0 z-[100] bg-canvas text-ink flex flex-col items-center justify-center overflow-hidden px-4 transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle radial atmosphere matched to theme */}
      <div
        className="absolute inset-0 pointer-events-none opacity-60 dark:opacity-40"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(41, 150, 91, 0.14), transparent 62%)',
        }}
      />

      {/* Converging Flora & Fauna Stage */}
      <div className="relative w-full max-w-3xl flex flex-col items-center">
        <div className="relative w-full h-56 sm:h-64 flex items-end justify-between overflow-hidden">
          {/* LEFT FLORA & FAUNA (Trees, Ferns, Deer/Butterfly entering from Left) */}
          <svg
            viewBox="0 0 260 220"
            className="nru-enter-left w-40 sm:w-56 h-auto shrink-0 select-none"
            aria-hidden="true"
          >
            {/* Background Native Tree */}
            <path d="M46 205 L46 112" stroke="#174D3A" strokeWidth="7" strokeLinecap="round" className="dark:stroke-emerald-700" />
            <path d="M46 142 L26 120" stroke="#174D3A" strokeWidth="4" strokeLinecap="round" className="dark:stroke-emerald-700" />
            <path d="M46 132 L68 114" stroke="#174D3A" strokeWidth="4" strokeLinecap="round" className="dark:stroke-emerald-700" />
            <circle cx="46" cy="84" r="34" fill="#174D3A" opacity="0.92" className="dark:fill-emerald-800" />
            <circle cx="22" cy="100" r="24" fill="#29965B" opacity="0.88" />
            <circle cx="72" cy="98" r="25" fill="#29965B" opacity="0.85" />

            {/* Mid Sapling & Ferns */}
            <path d="M108 205 L108 148" stroke="#174D3A" strokeWidth="4" strokeLinecap="round" className="dark:stroke-emerald-600" />
            <ellipse cx="96" cy="152" rx="14" ry="7" transform="rotate(-28 96 152)" fill="#29965B" />
            <ellipse cx="120" cy="146" rx="14" ry="7" transform="rotate(24 120 146)" fill="#34C778" />
            <ellipse cx="108" cy="134" rx="11" ry="16" fill="#174D3A" className="dark:fill-emerald-700" />

            {/* Flowering Shrubs */}
            <path d="M144 205 C142 182 132 168 122 162" stroke="#29965B" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M148 205 C154 182 166 172 178 168" stroke="#29965B" strokeWidth="3" fill="none" strokeLinecap="round" />
            <circle cx="122" cy="160" r="5" fill="#F59E0B" />
            <circle cx="178" cy="166" r="4.5" fill="#F59E0B" />

            {/* Fauna: Graceful Spotted Butterfly & Perched Bird */}
            <g className="nru-flutter" style={{ transformOrigin: '162px 92px' }}>
              <ellipse cx="155" cy="88" rx="10" ry="7" transform="rotate(-25 155 88)" fill="#F59E0B" opacity="0.95" />
              <ellipse cx="169" cy="88" rx="10" ry="7" transform="rotate(25 169 88)" fill="#FBBF24" opacity="0.95" />
              <ellipse cx="157" cy="97" rx="7" ry="5" transform="rotate(20 157 97)" fill="#D97706" />
              <ellipse cx="167" cy="97" rx="7" ry="5" transform="rotate(-20 167 97)" fill="#D97706" />
              <line x1="162" y1="84" x2="162" y2="101" stroke="#202B27" strokeWidth="2" strokeLinecap="round" className="dark:stroke-emerald-100" />
            </g>

            {/* Fauna: Small Wildlife Silhouette (Fox/Fawn resting near roots) */}
            <g transform="translate(166, 178)">
              <ellipse cx="16" cy="16" rx="14" ry="8" fill="#174D3A" className="dark:fill-emerald-600" />
              <circle cx="29" cy="10" r="5.5" fill="#174D3A" className="dark:fill-emerald-600" />
              <polygon points="26,5 28,-1 31,5" fill="#174D3A" className="dark:fill-emerald-600" />
              <polygon points="30,5 33,0 34,6" fill="#29965B" />
              <line x1="8" y1="22" x2="8" y2="27" stroke="#174D3A" strokeWidth="2.5" strokeLinecap="round" className="dark:stroke-emerald-600" />
              <line x1="22" y1="22" x2="22" y2="27" stroke="#174D3A" strokeWidth="2.5" strokeLinecap="round" className="dark:stroke-emerald-600" />
            </g>
          </svg>

          {/* CENTER BRAND PLATFORM CONVERGENCE */}
          <div className="nru-bloom-center absolute inset-x-0 bottom-7 flex flex-col items-center text-center px-4 z-10 pointer-events-none">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-surface border border-line shadow-lg flex items-center justify-center p-2.5 mb-3">
              <img src="/icon.svg" alt="Nature:re Urban" className="w-full h-full rounded-xl" />
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-forest-light text-forest border border-forest/20 text-[11px] font-bold tracking-wide uppercase">
              RPG Foundation Initiative
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mt-2">
              Nature:re <span className="text-forest">Urban</span>
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted mt-1 max-w-md">
              Connecting Flora, Fauna &amp; Urban Green Corridors
            </p>
          </div>

          {/* RIGHT FLORA & FAUNA (Canopy, Riparian Reeds, Soaring Birds entering from Right) */}
          <svg
            viewBox="0 0 260 220"
            className="nru-enter-right w-40 sm:w-56 h-auto shrink-0 select-none"
            aria-hidden="true"
          >
            {/* Tall Canopy Tree */}
            <path d="M214 205 L214 106" stroke="#174D3A" strokeWidth="7" strokeLinecap="round" className="dark:stroke-emerald-700" />
            <path d="M214 138 L234 116" stroke="#174D3A" strokeWidth="4" strokeLinecap="round" className="dark:stroke-emerald-700" />
            <path d="M214 128 L192 108" stroke="#174D3A" strokeWidth="4" strokeLinecap="round" className="dark:stroke-emerald-700" />
            <circle cx="214" cy="78" r="35" fill="#174D3A" opacity="0.92" className="dark:fill-emerald-800" />
            <circle cx="236" cy="96" r="24" fill="#29965B" opacity="0.88" />
            <circle cx="186" cy="94" r="26" fill="#29965B" opacity="0.85" />

            {/* Riparian Reeds & Native Grasses */}
            <path d="M150 205 Q142 162 128 136" stroke="#29965B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M156 205 Q156 156 164 130" stroke="#174D3A" strokeWidth="3.5" fill="none" strokeLinecap="round" className="dark:stroke-emerald-600" />
            <path d="M164 205 Q174 166 186 144" stroke="#34C778" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="127" cy="134" rx="4" ry="9" transform="rotate(-20 127 134)" fill="#174D3A" className="dark:fill-emerald-500" />
            <ellipse cx="164" cy="128" rx="4" ry="9" transform="rotate(8 164 128)" fill="#174D3A" className="dark:fill-emerald-500" />

            {/* Fauna: Pair of Soaring Birds */}
            <g className="nru-flutter" style={{ transformOrigin: '105px 68px', animationDelay: '0.35s' }}>
              <path
                d="M84 68 Q94 56 104 66 Q114 56 124 68"
                stroke="#174D3A"
                strokeWidth="3.2"
                fill="none"
                strokeLinecap="round"
                className="dark:stroke-emerald-300"
              />
              <path
                d="M118 46 Q125 38 132 45 Q139 38 146 46"
                stroke="#29965B"
                strokeWidth="2.8"
                fill="none"
                strokeLinecap="round"
              />
            </g>

            {/* Fauna: Turtle / Ground Biodiversity Accent */}
            <g transform="translate(64, 184)">
              <path d="M4 18 C4 8 28 8 28 18 Z" fill="#29965B" />
              <circle cx="32" cy="15" r="4" fill="#174D3A" className="dark:fill-emerald-600" />
              <line x1="8" y1="18" x2="8" y2="21" stroke="#174D3A" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="23" y1="18" x2="23" y2="21" stroke="#174D3A" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Connecting Green Corridor Ground Arc */}
        <svg
          viewBox="0 0 600 28"
          className="nru-rise-corridor w-full h-7 -mt-2"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 24 Q150 4 300 14 T600 24 L600 28 L0 28 Z"
            fill="#174D3A"
            opacity="0.22"
            className="dark:fill-emerald-500"
          />
          <path
            d="M0 26 Q180 10 300 18 T600 26"
            stroke="#29965B"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </svg>

        {/* Smooth Progress Bar + Skip Control */}
        <div className="mt-5 w-56 sm:w-64 flex flex-col items-center gap-2.5">
          <div className="w-full h-1.5 rounded-full bg-surface border border-line overflow-hidden">
            <div className="nru-progress-fill h-full rounded-full bg-gradient-to-r from-forest to-leaf" />
          </div>
          <div className="flex items-center justify-between w-full text-[11px] text-ink-muted">
            <span>Preparing Mumbai &amp; Pune sites...</span>
            <button
              type="button"
              onClick={handleSkip}
              className="font-semibold text-forest hover:underline"
            >
              Skip
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
