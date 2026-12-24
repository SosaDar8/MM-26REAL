import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GAME_NAME, GAME_VERSION } from '../constants';

interface SizzlBrickSplashProps {
  onComplete: () => void;
}

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  spark: boolean;
}

// 37-step Doom-style classic pixel fire palette (charcoal -> deep crimson -> flame orange -> blazing yellow -> white-hot)
const FIRE_PALETTE: [number, number, number][] = [
  [7, 3, 2],
  [22, 6, 3],
  [38, 9, 4],
  [58, 12, 5],
  [82, 16, 6],
  [108, 20, 6],
  [134, 24, 6],
  [162, 30, 6],
  [188, 38, 6],
  [208, 48, 8],
  [222, 62, 10],
  [234, 78, 12],
  [242, 96, 14],
  [248, 114, 16],
  [252, 134, 20],
  [255, 154, 24],
  [255, 172, 30],
  [255, 190, 42],
  [255, 208, 56],
  [255, 224, 78],
  [255, 236, 108],
  [255, 244, 146],
  [255, 250, 188],
  [255, 254, 224],
  [255, 255, 248],
];

const MAX_HEAT = FIRE_PALETTE.length - 1;

const playIgnitionSfx = () => {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // Deep sub bass grill slam
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'triangle';
    boom.frequency.setValueAtTime(115, now);
    boom.frequency.exponentialRampToValueAtTime(34, now + 0.45);
    boomGain.gain.setValueAtTime(0.28, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    boom.connect(boomGain).connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.56);

    // Filtered noise burst for literal flame whoosh + sizzle
    const dur = 1.6;
    const sampleCount = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.2);
    filter.frequency.exponentialRampToValueAtTime(650, now + dur);
    filter.Q.value = 0.85;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.2, now + 0.08);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter).connect(noiseGain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1900);
  } catch {
    // Autoplay or audio API blocked — continue silently
  }
};

export const SizzlBrickSplash: React.FC<SizzlBrickSplashProps> = ({ onComplete }) => {
  const fireCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const emberCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);
  const phaseRef = useRef<'ignite' | 'slam' | 'hold' | 'title' | 'out'>('ignite');
  const burstRef = useRef(false);

  const [phase, setPhase] = useState<'ignite' | 'slam' | 'hold' | 'title' | 'out'>('ignite');
  const [flashOpacity, setFlashOpacity] = useState(0);
  const [shake, setShake] = useState(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onComplete();
  }, [onComplete]);

  // Sequence choreography
  useEffect(() => {
    phaseRef.current = 'ignite';
    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        phaseRef.current = 'slam';
        setPhase('slam');
        setFlashOpacity(0.9);
        setShake(true);
        burstRef.current = true;
        playIgnitionSfx();
      }, 480)
    );

    timers.push(
      window.setTimeout(() => {
        setFlashOpacity(0);
      }, 680)
    );

    timers.push(
      window.setTimeout(() => {
        setShake(false);
      }, 900)
    );

    timers.push(
      window.setTimeout(() => {
        phaseRef.current = 'hold';
        setPhase('hold');
      }, 1150)
    );

    timers.push(
      window.setTimeout(() => {
        phaseRef.current = 'title';
        setPhase('title');
        burstRef.current = true;
      }, 3350)
    );

    timers.push(
      window.setTimeout(() => {
        phaseRef.current = 'out';
        setPhase('out');
      }, 4650)
    );

    timers.push(
      window.setTimeout(() => {
        finish();
      }, 5300)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [finish]);

  // Keyboard skip
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  // Real-time 60fps cellular pixel fire + glowing spark/ember canvas
  useEffect(() => {
    const fireCanvas = fireCanvasRef.current;
    const emberCanvas = emberCanvasRef.current;
    if (!fireCanvas || !emberCanvas) return;

    const fireCtx = fireCanvas.getContext('2d');
    const emberCtx = emberCanvas.getContext('2d');
    if (!fireCtx || !emberCtx) return;

    const cellScale = 6;
    let gridW = 1;
    let gridH = 1;
    let heat = new Uint8Array(1);
    let imageData = fireCtx.createImageData(1, 1);

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      gridW = Math.max(80, Math.ceil(w / cellScale));
      gridH = Math.max(54, Math.ceil(h / cellScale));

      fireCanvas.width = gridW;
      fireCanvas.height = gridH;
      heat = new Uint8Array(gridW * gridH);
      imageData = fireCtx.createImageData(gridW, gridH);

      emberCanvas.width = w;
      emberCanvas.height = h;
    };

    resize();
    window.addEventListener('resize', resize);

    const embers: Ember[] = [];
    const spawnEmber = (originX: number, originY: number, burst = false) => {
      const angle = burst ? -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4 : -Math.PI / 2 + (Math.random() - 0.5) * 0.65;
      const speed = burst ? 2.5 + Math.random() * 10 : 1.0 + Math.random() * 3.6;
      const palettePick = ['#fff9d6', '#ffe066', '#ff9f1c', '#ff5400', '#e61c00'];
      embers.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (burst ? 1.5 : 0.8),
        size: burst ? 3 + Math.random() * 5 : 2 + Math.random() * 4,
        life: 0,
        maxLife: burst ? 38 + Math.random() * 50 : 55 + Math.random() * 85,
        color: palettePick[Math.floor(Math.random() * palettePick.length)],
        spark: burst && Math.random() > 0.4,
      });
    };

    let rafId = 0;
    let tick = 0;

    const frame = () => {
      tick++;
      const currentPhase = phaseRef.current;

      // Control fire intensity per splash phase
      let intensity = 0.72;
      let decayChance = 2;
      if (currentPhase === 'ignite') {
        intensity = 0.55;
        decayChance = 3;
      } else if (currentPhase === 'slam') {
        intensity = 1.0;
        decayChance = 1;
      } else if (currentPhase === 'hold') {
        intensity = 0.86;
        decayChance = 2;
      } else if (currentPhase === 'title') {
        intensity = 0.92;
        decayChance = 1;
      } else if (currentPhase === 'out') {
        intensity = 1.0;
        decayChance = 1;
      }

      // Seed bottom fuel row (stronger under center grill area)
      const bottomOffset = (gridH - 1) * gridW;
      for (let x = 0; x < gridW; x++) {
        const distCenter = Math.abs(x / gridW - 0.5) * 2;
        const centerBoost = Math.max(0.35, 1 - distCenter * 0.65);
        const flicker = Math.random();
        if (currentPhase === 'ignite' && distCenter > Math.min(1, tick / 22)) {
          heat[bottomOffset + x] = 0;
        } else if (flicker < intensity * centerBoost + 0.15) {
          const val = Math.round(MAX_HEAT * (0.72 + Math.random() * 0.28) * Math.min(1, centerBoost + 0.28));
          heat[bottomOffset + x] = Math.min(MAX_HEAT, val);
        } else {
          heat[bottomOffset + x] = Math.max(0, Math.round(MAX_HEAT * 0.45));
        }
      }

      // Propagate cellular fire upward with slight wind jitter
      for (let y = 0; y < gridH - 1; y++) {
        const row = y * gridW;
        const below = (y + 1) * gridW;
        for (let x = 0; x < gridW; x++) {
          const src = heat[below + x];
          if (src === 0) {
            heat[row + x] = 0;
          } else {
            const rand = Math.floor(Math.random() * 3); // 0, 1, 2
            const dstX = Math.max(0, Math.min(gridW - 1, x - rand + 1));
            const heightFactor = y < gridH * 0.3 ? 1 : 0;
            const cool = Math.random() < 0.52 ? rand % (decayChance + 1) : 0;
            heat[row + dstX] = Math.max(0, src - cool - (heightFactor && Math.random() < 0.4 ? 1 : 0));
          }
        }
      }

      // Paint fire imageData (transparent background when cool so warm gradient shows)
      const data = imageData.data;
      for (let i = 0; i < heat.length; i++) {
        const hVal = heat[i];
        const px = i * 4;
        if (hVal <= 1) {
          data[px] = 0;
          data[px + 1] = 0;
          data[px + 2] = 0;
          data[px + 3] = 0;
        } else {
          const [r, g, b] = FIRE_PALETTE[hVal];
          data[px] = r;
          data[px + 1] = g;
          data[px + 2] = b;
          data[px + 3] = Math.min(255, Math.round((hVal / MAX_HEAT) * 320));
        }
      }
      fireCtx.putImageData(imageData, 0, 0);

      // Foreground ember / spark burst physics
      const ew = emberCanvas.width;
      const eh = emberCanvas.height;
      emberCtx.clearRect(0, 0, ew, eh);

      if (burstRef.current) {
        burstRef.current = false;
        const cx = ew / 2;
        const cy = eh * 0.5;
        for (let i = 0; i < 110; i++) {
          spawnEmber(cx + (Math.random() - 0.5) * ew * 0.35, cy + (Math.random() - 0.5) * eh * 0.16, true);
        }
      }

      // Ambient rising embers from bottom flames
      const ambientRate = currentPhase === 'ignite' ? 2 : 5;
      for (let i = 0; i < ambientRate; i++) {
        if (Math.random() < 0.8) {
          spawnEmber(ew * (0.1 + Math.random() * 0.8), eh * (0.88 + Math.random() * 0.12), false);
        }
      }

      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life++;
        if (e.life >= e.maxLife || e.y < -20) {
          embers.splice(i, 1);
          continue;
        }

        e.x += e.vx + Math.sin(tick * 0.08 + i) * 0.45;
        e.y += e.vy;
        e.vy += e.spark ? 0.12 : -0.02;
        e.vx *= e.spark ? 0.98 : 0.992;

        const alpha = 1 - e.life / e.maxLife;
        emberCtx.save();
        emberCtx.globalAlpha = Math.max(0, alpha);
        emberCtx.fillStyle = e.color;
        emberCtx.shadowColor = e.color;
        emberCtx.shadowBlur = e.spark ? 12 : 6;
        const s = Math.max(1, Math.round(e.size * (0.5 + alpha * 0.5)));
        emberCtx.fillRect(Math.round(e.x), Math.round(e.y), s, s);
        emberCtx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const showLogo = phase === 'slam' || phase === 'hold';
  const showTitle = phase === 'title';

  return (
    <div
      onClick={finish}
      role="button"
      tabIndex={0}
      aria-label="Skip SizzlBrick Studios intro"
      className={`fixed inset-0 z-[200] overflow-hidden cursor-pointer select-none bg-[#070302] transition-opacity duration-700 ${
        phase === 'out' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Ambient furnace backdrop glow */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-500"
        style={{
          background:
            'radial-gradient(circle at 50% 82%, rgba(255, 85, 0, 0.55) 0%, rgba(165, 22, 0, 0.35) 38%, rgba(22, 4, 2, 0.95) 75%, #070302 100%)',
          opacity: phase === 'ignite' ? 0.55 : 1,
        }}
      />

      {/* Roaring cellular pixel fire canvas */}
      <canvas
        ref={fireCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none opacity-95"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Vignette to frame the flames dramatically */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 52%, rgba(0,0,0,0) 32%, rgba(0,0,0,0.55) 82%, rgba(0,0,0,0.88) 100%)',
        }}
      />

      {/* Center Stage (shakes on logo slam) */}
      <div
        className={`relative z-10 w-full h-full flex flex-col items-center justify-center px-6 transition-transform ${
          shake ? 'animate-[crank-shake_0.09s_infinite]' : ''
        }`}
      >
        {/* SizzlBrick Studios Logo Reveal */}
        <div
          className={`flex flex-col items-center transition-all duration-300 ease-out ${
            showLogo
              ? 'opacity-100 scale-100 translate-y-0'
              : showTitle
              ? 'opacity-0 scale-110 -translate-y-8 pointer-events-none absolute'
              : 'opacity-0 scale-150 translate-y-4 pointer-events-none'
          }`}
        >
          <div className="relative">
            {/* Pulsing fiery backlight behind grill bowl */}
            <div
              className="absolute -inset-6 rounded-full blur-3xl opacity-80 animate-pulse pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(255, 196, 0, 0.55) 0%, rgba(255, 68, 0, 0.45) 45%, rgba(180, 0, 0, 0) 75%)',
              }}
            />
            <img
              src="./sizzlbrick-logo.webp"
              alt="SizzlBrick Studios"
              referrerPolicy="no-referrer"
              className="relative w-[min(78vw,640px)] h-auto object-contain select-none"
              style={{
                imageRendering: 'pixelated',
                filter:
                  'drop-shadow(0 0 18px rgba(255, 130, 0, 0.9)) drop-shadow(0 0 42px rgba(220, 38, 0, 0.75)) drop-shadow(0 10px 24px rgba(0, 0, 0, 0.95))',
              }}
            />
          </div>

          <div
            className={`mt-5 font-pixel text-sm sm:text-base md:text-lg tracking-[0.45em] uppercase text-yellow-300 transition-all duration-500 ${
              phase === 'hold' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
            }`}
            style={{
              textShadow: '0 0 14px rgba(255, 140, 0, 0.95), 2px 2px 0 #7f1d1d',
            }}
          >
            PRESENTS
          </div>
        </div>

        {/* Game Title Flash */}
        <div
          className={`flex flex-col items-center text-center transition-all duration-300 ${
            showTitle
              ? 'opacity-100 scale-100'
              : 'opacity-0 scale-90 pointer-events-none absolute'
          }`}
        >
          <p
            className="font-pixel text-[10px] sm:text-xs tracking-[0.4em] text-amber-300 uppercase mb-4"
            style={{ textShadow: '0 0 10px rgba(255,100,0,0.9), 2px 2px 0 #450a0a' }}
          >
            SizzlBrick Studios
          </p>
          <h1
            className="font-pixel text-3xl sm:text-5xl md:text-7xl leading-tight text-transparent bg-clip-text bg-gradient-to-b from-yellow-100 via-amber-400 to-red-600"
            style={{
              filter:
                'drop-shadow(0 4px 0 #450a0a) drop-shadow(0 0 28px rgba(255, 100, 0, 0.85))',
            }}
          >
            {GAME_NAME}
          </h1>
          <p className="mt-5 font-mono text-lg sm:text-xl tracking-[0.35em] text-orange-200/90 uppercase">
            {GAME_VERSION}
          </p>
        </div>
      </div>

      {/* Foreground sparks and ember burst canvas */}
      <canvas
        ref={emberCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-20"
      />

      {/* White-gold ignition flash */}
      <div
        className="absolute inset-0 pointer-events-none z-30 transition-opacity duration-200"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #fffbe6 0%, #ffb703 45%, #e85d04 100%)',
          opacity: flashOpacity,
        }}
      />

      {/* Subtle skip cue */}
      <div className="absolute bottom-5 right-6 z-40 font-mono text-xs sm:text-sm tracking-[0.25em] uppercase text-orange-200/60 pointer-events-none">
        TAP OR PRESS ANY KEY TO SKIP
      </div>
    </div>
  );
};
