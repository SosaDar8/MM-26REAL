import React, { useEffect, useRef, useState } from 'react';
import { GAME_NAME, GAME_TIPS, GAME_VERSION, INITIAL_TRACKS } from '../constants';
import {
  stadiumClassicArt,
  blackExcellenceMuralArt,
  drumlineCloseupArt,
  brassMajoretteArt,
  campusQuadArt,
  langstonTyphoonArt,
  coverArtDefinitive,
} from '../services/artAssets';

interface LoadingScreenProps {
  onComplete: () => void;
  mode?: 'pregame' | 'transition';
}

const PRELOAD_ASSETS: { label: string; src: string }[] = [
  { label: 'SIZZLBRICK LOGO', src: './sizzlbrick-logo.webp' },
  { label: 'APP ICON', src: './icon-512.png' },
  { label: 'ICON 192', src: './icon-192.png' },
  { label: 'FAVICON', src: './favicon.png' },
  { label: 'COVER ART', src: coverArtDefinitive },
  { label: 'STADIUM CLASSIC ART', src: stadiumClassicArt },
  { label: 'HERITAGE MURAL ART', src: blackExcellenceMuralArt },
  { label: 'DRUMLINE ART', src: drumlineCloseupArt },
  { label: 'BRASS & MAJORETTE ART', src: brassMajoretteArt },
  { label: 'CAMPUS QUAD ART', src: campusQuadArt },
  { label: 'TYPHOON DYNASTY ART', src: langstonTyphoonArt },
];

const PREP_STAGES = [
  'WARMING UP THE TURF...',
  'TUNING THE SNARES...',
  'POLISHING THE BRASS...',
  'PREHEATING THE GRILL...',
  'SYNCING THE DRUMLINE...',
  'LINING UP ON THE 50...',
  'READY TO MARCH!',
];

const preloadImageWithTimeout = (src: string, timeoutMs = 2500): Promise<void> =>
  new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, timeoutMs);
    img.onload = done;
    img.onerror = done;
    img.src = src;
  });

const waitFontsWithTimeout = (timeoutMs = 2500): Promise<void> =>
  new Promise((resolve) => {
    if (typeof document === 'undefined' || !('fonts' in document)) {
      resolve();
      return;
    }
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, timeoutMs);
    document.fonts.ready.then(done).catch(done);
  });

const SEGMENT_COUNT = 20;

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onComplete,
  mode = 'transition',
}) => {
  const [progress, setProgress] = useState(0);
  const [loadedLabel, setLoadedLabel] = useState(PREP_STAGES[0]);
  const [assetSummary, setAssetSummary] = useState('INITIALIZING...');
  const [tipIndex, setTipIndex] = useState(() =>
    Math.floor(Math.random() * Math.max(1, GAME_TIPS.length))
  );
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const finishNow = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setProgress(100);
    setLoadedLabel(PREP_STAGES[PREP_STAGES.length - 1]);
    setExiting(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 220);
  };

  useEffect(() => {
    let cancelled = false;
    const startTime = Date.now();
    const minDuration = mode === 'pregame' ? 2100 : 1200;
    const hardMaxDuration = mode === 'pregame' ? 4200 : 2200;

    let completedUnits = 0;
    const totalUnits = mode === 'pregame' ? PRELOAD_ASSETS.length + 2 : 3;
    let targetRatio = 0;
    let displayProgress = 0;

    const complete = () => {
      if (cancelled || doneRef.current) return;
      doneRef.current = true;
      setProgress(100);
      setLoadedLabel(PREP_STAGES[PREP_STAGES.length - 1]);
      setExiting(true);
      window.setTimeout(() => {
        if (!cancelled) onCompleteRef.current();
      }, 240);
    };

    const markUnitDone = (label: string) => {
      if (cancelled || doneRef.current) return;
      completedUnits++;
      targetRatio = Math.min(1, completedUnits / totalUnits);
      setAssetSummary(label);
    };

    const runTasks = async () => {
      if (mode === 'pregame') {
        const fontPromise = waitFontsWithTimeout(1800).then(() =>
          markUnitDone('FONTS LOCKED IN')
        );

        const imagePromises = PRELOAD_ASSETS.map(({ label, src }) =>
          preloadImageWithTimeout(src, 2200).then(() => {
            markUnitDone(`LOADED ${label}`);
          })
        );

        const chartPromise = new Promise<void>((resolve) => {
          window.setTimeout(() => {
            const trackCount = Array.isArray(INITIAL_TRACKS) ? INITIAL_TRACKS.length : 0;
            markUnitDone(`${trackCount} CHARTS QUEUED`);
            resolve();
          }, 220);
        });

        await Promise.all([fontPromise, ...imagePromises, chartPromise]);
      } else {
        await new Promise<void>((r) => window.setTimeout(r, 220));
        markUnitDone('SETTING FORMATION...');
        await new Promise<void>((r) => window.setTimeout(r, 280));
        markUnitDone('CUES LOCKED IN');
        await new Promise<void>((r) => window.setTimeout(r, 220));
        markUnitDone('SHOWTIME!');
      }
    };

    void runTasks();

    const tipTimer = window.setInterval(() => {
      if (cancelled || doneRef.current) return;
      setTipIndex((prev) => (prev + 1) % Math.max(1, GAME_TIPS.length));
    }, 3200);

    // Lightweight 12 Hz progress ticker (never starves mobile Safari main thread)
    const progressTimer = window.setInterval(() => {
      if (cancelled || doneRef.current) return;
      const elapsed = Date.now() - startTime;
      const timeRatio = Math.min(1, elapsed / minDuration);

      const desired =
        targetRatio >= 1
          ? Math.max(displayProgress, timeRatio * 100)
          : Math.min(92, Math.max(Math.min(targetRatio, timeRatio) * 100, timeRatio * 88));

      displayProgress += (desired - displayProgress) * 0.35;
      if (targetRatio >= 1 && elapsed >= minDuration) {
        displayProgress = 100;
      }

      const rounded = Math.round(Math.min(100, displayProgress));
      setProgress(rounded);

      const stageIdx = Math.min(
        PREP_STAGES.length - 1,
        Math.floor((rounded / 100) * (PREP_STAGES.length - 1))
      );
      setLoadedLabel(rounded >= 100 ? PREP_STAGES[PREP_STAGES.length - 1] : PREP_STAGES[stageIdx]);

      if (rounded >= 100 && targetRatio >= 1 && elapsed >= minDuration) {
        complete();
      }
    }, 80);

    // Hard failsafe so the loading screen can never hang on any device
    const failsafeTimer = window.setTimeout(complete, hardMaxDuration);

    return () => {
      cancelled = true;
      window.clearInterval(progressTimer);
      window.clearInterval(tipTimer);
      window.clearTimeout(failsafeTimer);
    };
  }, [mode]);

  const activeSegments = Math.round((progress / 100) * SEGMENT_COUNT);
  const currentTip = GAME_TIPS[tipIndex] || 'Keep your horn angle crisp and watch the drum major!';

  return (
    <div
      onClick={finishNow}
      role="button"
      tabIndex={0}
      aria-label="Skip loading screen"
      className={`fixed inset-0 z-[1900] flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer bg-[#070506] text-white transition-opacity duration-300 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Stadium night sky & crimson/gold floodlight wash */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 18% 8%, rgba(255, 190, 50, 0.22) 0%, transparent 45%), radial-gradient(ellipse at 82% 8%, rgba(239, 68, 68, 0.22) 0%, transparent 45%), radial-gradient(ellipse at 50% 62%, rgba(180, 40, 10, 0.22) 0%, rgba(7, 5, 6, 0.96) 72%)',
        }}
      />

      {/* Perspective football-field yard lines along the bottom */}
      <div
        className="absolute inset-x-0 bottom-0 h-[34%] pointer-events-none overflow-hidden"
        style={{ perspective: '420px' }}
      >
        <div
          className="w-full h-[180%] origin-bottom"
          style={{
            transform: 'rotateX(62deg)',
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent 0px, transparent 34px, rgba(255, 255, 255, 0.14) 34px, rgba(255, 255, 255, 0.14) 37px), repeating-linear-gradient(90deg, transparent 0px, transparent 78px, rgba(255, 255, 255, 0.06) 78px, rgba(255, 255, 255, 0.06) 80px), linear-gradient(180deg, rgba(16, 42, 22, 0.0) 0%, rgba(22, 68, 34, 0.35) 35%, rgba(12, 38, 18, 0.85) 100%)',
          }}
        />
      </div>

      {/* Subtle scanline texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 4px)',
        }}
      />

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-xl px-6 flex flex-col items-center">
        {/* App Icon Emblem */}
        <div className="relative mb-6">
          <div
            className="absolute -inset-4 rounded-3xl blur-2xl opacity-70 animate-pulse pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(251, 191, 36, 0.55) 0%, rgba(220, 38, 38, 0.45) 55%, transparent 78%)',
            }}
          />
          <img
            src="./icon-192.png"
            alt={GAME_NAME}
            referrerPolicy="no-referrer"
            className="relative w-24 h-24 sm:w-28 sm:h-28 object-contain"
            style={{
              imageRendering: 'pixelated',
              filter: 'drop-shadow(0 8px 20px rgba(0,0,0,0.85))',
            }}
          />
        </div>

        {/* Title Header */}
        <div className="text-center mb-7">
          <p className="font-mono text-xs sm:text-sm tracking-[0.42em] text-amber-400/90 uppercase mb-2">
            {mode === 'pregame' ? 'PRE-GAME WARMUP' : 'HALFTIME TRANSITION'}
          </p>
          <h1
            className="font-pixel text-2xl sm:text-3xl tracking-wide text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-400 to-red-500"
            style={{ filter: 'drop-shadow(0 3px 0 #450a0a)' }}
          >
            {GAME_NAME}
          </h1>
          <p className="font-mono text-xs text-gray-400 tracking-[0.3em] mt-2 uppercase">
            {GAME_VERSION}
          </p>
        </div>

        {/* Segmented LED Scoreboard Progress Bar */}
        <div className="w-full bg-black/80 border-2 border-amber-500/70 p-3 shadow-[0_0_32px_rgba(234,88,12,0.28)]">
          <div className="flex items-center justify-between mb-2.5 gap-3">
            <span className="font-pixel text-[10px] sm:text-xs text-amber-300 tracking-wider truncate">
              {loadedLabel}
            </span>
            <span className="font-pixel text-sm sm:text-base text-white tabular-nums">
              {progress}%
            </span>
          </div>

          <div
            className="grid gap-1"
            style={{ gridTemplateColumns: `repeat(${SEGMENT_COUNT}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: SEGMENT_COUNT }).map((_, i) => {
              const filled = i < activeSegments;
              const isHot = i >= SEGMENT_COUNT - 5;
              const isMid = i >= SEGMENT_COUNT - 10 && i < SEGMENT_COUNT - 5;
              const barColor = !filled
                ? 'bg-zinc-900 border-zinc-800'
                : isHot
                ? 'bg-gradient-to-b from-yellow-200 to-orange-500 border-yellow-100 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                : isMid
                ? 'bg-gradient-to-b from-amber-300 to-red-500 border-amber-200 shadow-[0_0_6px_rgba(249,115,22,0.7)]'
                : 'bg-gradient-to-b from-orange-400 to-red-700 border-orange-300/80 shadow-[0_0_6px_rgba(220,38,38,0.65)]';

              return (
                <div
                  key={i}
                  className={`h-5 sm:h-6 border transition-all duration-100 ${barColor}`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between mt-2.5">
            <span className="font-mono text-[11px] sm:text-xs text-orange-200/75 uppercase tracking-wider truncate">
              {assetSummary}
            </span>
            <div className="flex items-end gap-1 h-4 shrink-0" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className="w-1.5 bg-gradient-to-t from-red-600 via-orange-400 to-yellow-200 animate-pulse"
                  style={{
                    height: `${45 + ((bar * 37) % 55)}%`,
                    animationDuration: `${0.42 + bar * 0.11}s`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Halftime Tip Card */}
        <div className="mt-6 w-full bg-zinc-950/90 border-l-4 border-amber-400 border-y border-r border-zinc-800 px-4 py-3.5 shadow-lg">
          <div className="font-pixel text-[9px] text-amber-400 tracking-[0.25em] uppercase mb-1.5">
            COACH'S TIP
          </div>
          <p className="font-mono text-base sm:text-lg text-gray-200 leading-snug">
            {currentTip}
          </p>
        </div>
      </div>

      {/* Subtle studio watermark footer */}
      <div className="absolute bottom-4 inset-x-0 flex justify-center pointer-events-none z-10">
        <span className="font-mono text-[11px] tracking-[0.35em] text-zinc-500 uppercase">
          SIZZLBRICK STUDIOS
        </span>
      </div>
    </div>
  );
};
