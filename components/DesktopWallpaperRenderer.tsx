import React from 'react';
import { BandIdentity, PcWallpaperConfig } from '../types';
import { DEFAULT_PC_WALLPAPER } from '../constants';
import {
    stadiumClassicArt,
    blackExcellenceMuralArt,
    drumlineCloseupArt,
    brassMajoretteArt,
    campusQuadArt,
    langstonTyphoonArt,
} from '../services/artAssets';

export const WALLPAPER_ARTWORKS = [
    { id: 'art_langston_typhoon', label: 'Mighty Maroon Typhoon', image: langstonTyphoonArt },
    { id: 'art_classic', label: 'Stadium Lights', image: stadiumClassicArt },
    { id: 'art_mural', label: 'Black Excellence Mural', image: blackExcellenceMuralArt },
    { id: 'art_drumline', label: 'Battery Close-Up', image: drumlineCloseupArt },
    { id: 'art_brass', label: 'Brass & Majorette', image: brassMajoretteArt },
    { id: 'art_quad', label: 'HBCU Campus Quad', image: campusQuadArt },
];

export const WALLPAPER_PRESETS: Array<{
    id: NonNullable<PcWallpaperConfig['presetId']>;
    label: string;
    bg: string;
    accent: string;
}> = [
    { id: 'hbcu_gold', label: 'Yard Gold & Noir', bg: 'linear-gradient(135deg, #111116 0%, #231908 55%, #09090b 100%)', accent: '#f59e0b' },
    { id: 'default', label: 'Obsidian Terminal', bg: 'linear-gradient(180deg, #111827 0%, #09090b 100%)', accent: '#38bdf8' },
    { id: 'classic', label: '95 Workstation Teal', bg: '#008080', accent: '#c0c0c0' },
    { id: 'matrix', label: 'Cyber Cadence Grid', bg: '#031208', accent: '#22c55e' },
    { id: 'sunset', label: 'Synthwave Stadium', bg: 'linear-gradient(180deg, #3b0764 0%, #9d174d 50%, #ea580c 100%)', accent: '#fb923c' },
];

interface DesktopWallpaperRendererProps {
    config?: PcWallpaperConfig;
    identity: BandIdentity;
    bandName?: string;
    compact?: boolean;
}

const hasPaintedPixels = (grid?: string[]) =>
    Boolean(grid && grid.length > 0 && grid.some(c => c && c !== 'transparent'));

const getInitials = (name: string, fallback: string) => {
    const clean = (name || '').trim();
    if (!clean) return fallback;
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
    return words.slice(0, 3).map(w => w[0]).join('').toUpperCase();
};

const PixelCrestGraphic: React.FC<{
    isBand: boolean;
    identity: BandIdentity;
    bandName?: string;
    sizePx: number;
}> = ({ isBand, identity, bandName, sizePx }) => {
    const grid = isBand ? identity.bandLogo : identity.schoolLogo;
    const overlayText = isBand ? identity.bandLogoText : identity.schoolLogoText;
    const schoolPrimary = identity.primaryColor || '#eab308';
    const schoolSecondary = identity.secondaryColor || '#1e293b';

    if (hasPaintedPixels(grid)) {
        const cols = Math.max(1, Math.round(Math.sqrt(grid!.length)));
        return (
            <div
                className="relative select-none shadow-2xl border-2 border-white/25 bg-black/30 rounded-lg overflow-hidden"
                style={{ width: sizePx, height: sizePx }}
            >
                <div
                    className="w-full h-full grid"
                    style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                >
                    {grid!.map((cellColor, idx) => (
                        <div
                            key={idx}
                            style={{ backgroundColor: cellColor === 'transparent' ? 'transparent' : cellColor }}
                        />
                    ))}
                </div>
                {overlayText && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span
                            className="font-black text-white uppercase tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
                            style={{ fontSize: Math.max(10, Math.round(sizePx * 0.24)) }}
                        >
                            {overlayText}
                        </span>
                    </div>
                )}
            </div>
        );
    }

    // Crisp fallback crest rendered directly from the user's School & Band identity colors + initials
    const badgeLetters = overlayText?.trim()
        ? overlayText.trim().slice(0, 4).toUpperCase()
        : getInitials(isBand ? (bandName || identity.bandName || 'BAND') : (identity.schoolName || 'UNIV'), isBand ? 'BND' : 'UNV');

    return (
        <div
            className="relative flex flex-col items-center justify-center rounded-2xl border-4 shadow-2xl select-none overflow-hidden"
            style={{
                width: sizePx,
                height: sizePx,
                background: `linear-gradient(145deg, ${schoolPrimary} 0%, ${schoolSecondary} 100%)`,
                borderColor: 'rgba(255,255,255,0.4)',
            }}
        >
            <div
                className="absolute inset-2 rounded-xl border-2 pointer-events-none"
                style={{ borderColor: 'rgba(255,255,255,0.22)' }}
            />
            <span
                className="relative z-10 font-black tracking-tighter text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.75)] leading-none"
                style={{ fontSize: Math.max(12, Math.round(sizePx * 0.3)) }}
            >
                {badgeLetters}
            </span>
            {sizePx >= 72 && (
                <span
                    className="relative z-10 mt-1 px-2 py-0.5 bg-black/55 text-white font-bold uppercase tracking-widest rounded text-center truncate max-w-[85%]"
                    style={{ fontSize: Math.max(7, Math.round(sizePx * 0.085)) }}
                >
                    {isBand ? (identity.mascot || 'MARCHING') : (identity.schoolType || 'EST. 1881')}
                </span>
            )}
        </div>
    );
};

export const DesktopWallpaperRenderer: React.FC<DesktopWallpaperRendererProps> = ({
    config,
    identity,
    bandName,
    compact = false,
}) => {
    const cfg: PcWallpaperConfig = { ...DEFAULT_PC_WALLPAPER, ...(config || {}) };
    const primary = cfg.primaryColor || identity.primaryColor || '#b45309';
    const secondary = cfg.secondaryColor || identity.secondaryColor || '#0f172a';
    const dimOpacity = Math.min(0.85, Math.max(0, (cfg.dimOverlay ?? 25) / 100));

    const getBackdropStyle = (): React.CSSProperties => {
        if (cfg.mode === 'CUSTOM_COLOR') {
            if (cfg.gradientDirection === 'radial') {
                return { background: `radial-gradient(circle at center, ${primary} 0%, ${secondary} 100%)` };
            }
            const dir = cfg.gradientDirection || 'to bottom right';
            return { background: `linear-gradient(${dir}, ${primary} 0%, ${secondary} 100%)` };
        }
        if (cfg.mode === 'BAND_LOGO' || cfg.mode === 'SCHOOL_LOGO') {
            return {
                background: `radial-gradient(circle at 58% 45%, ${primary}66 0%, ${secondary}cc 45%, #09090b 100%)`,
                backgroundColor: '#09090b',
            };
        }
        if (cfg.mode === 'PRESET') {
            const preset = WALLPAPER_PRESETS.find(p => p.id === (cfg.presetId || 'hbcu_gold')) || WALLPAPER_PRESETS[0];
            if (preset.id === 'matrix') {
                return {
                    backgroundColor: '#031208',
                    backgroundImage:
                        'linear-gradient(rgba(34,197,94,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.16) 1px, transparent 1px)',
                    backgroundSize: compact ? '10px 10px' : '22px 22px',
                };
            }
            return { background: preset.bg };
        }
        return { backgroundColor: '#09090b' };
    };

    const artwork = cfg.mode === 'ARTWORK'
        ? (WALLPAPER_ARTWORKS.find(a => a.id === cfg.artworkId) || WALLPAPER_ARTWORKS[0])
        : null;

    const scaleFactor = cfg.logoScale === 'SM' ? 0.72 : cfg.logoScale === 'LG' ? 1.32 : 1;
    const baseLogoPx = compact ? 40 : 156;
    const crestSize = Math.round(baseLogoPx * scaleFactor);
    const isLogoMode = cfg.mode === 'BAND_LOGO' || cfg.mode === 'SCHOOL_LOGO';
    const isBand = cfg.mode === 'BAND_LOGO';

    const displayTitle = isBand
        ? (bandName || identity.bandName || `${identity.schoolName} Band`)
        : (identity.schoolName || 'University');
    const displaySub = isBand
        ? `${identity.schoolName || 'Campus'} · ${identity.mascot || 'Marching Unit'}`
        : `${identity.mascot || 'Pride'} · ${identity.location || 'Department of Bands'}`;

    return (
        <div className="absolute inset-0 overflow-hidden pointer-events-none select-none" style={getBackdropStyle()}>
            {/* Preset Subtle Accent Glow for HBCU Gold */}
            {cfg.mode === 'PRESET' && (cfg.presetId || 'hbcu_gold') === 'hbcu_gold' && (
                <div
                    className="absolute inset-0 opacity-20"
                    style={{
                        backgroundImage: 'repeating-linear-gradient(45deg, rgba(245,158,11,0.18) 0 2px, transparent 2px 26px)',
                    }}
                />
            )}

            {/* Pixel Heritage Artwork */}
            {cfg.mode === 'ARTWORK' && artwork && (
                <img
                    src={artwork.image}
                    alt={artwork.label}
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ imageRendering: 'pixelated' }}
                />
            )}

            {/* Custom Uploaded Image */}
            {cfg.mode === 'CUSTOM_IMAGE' && cfg.customImageDataUrl && (
                <img
                    src={cfg.customImageDataUrl}
                    alt="Custom PC Background"
                    className={`absolute inset-0 w-full h-full ${cfg.imageFit === 'contain' ? 'object-contain bg-black' : 'object-cover'}`}
                />
            )}

            {/* Band or School Logo Mode */}
            {isLogoMode && (
                cfg.tiledLogo ? (
                    <div
                        className="absolute inset-0 grid grid-cols-4 grid-rows-3 place-items-center opacity-25 -rotate-6 scale-110"
                    >
                        {Array.from({ length: 12 }).map((_, i) => (
                            <PixelCrestGraphic
                                key={i}
                                isBand={isBand}
                                identity={identity}
                                bandName={bandName}
                                sizePx={compact ? 22 : Math.round(74 * scaleFactor)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                        <div className="relative flex items-center justify-center">
                            <div
                                className="absolute rounded-full blur-2xl opacity-45"
                                style={{
                                    width: Math.round(crestSize * 1.35),
                                    height: Math.round(crestSize * 1.35),
                                    backgroundColor: identity.primaryColor || '#f59e0b',
                                }}
                            />
                            <PixelCrestGraphic
                                isBand={isBand}
                                identity={identity}
                                bandName={bandName}
                                sizePx={crestSize}
                            />
                        </div>
                        {cfg.showIdentityBanner !== false && !compact && (
                            <div className="text-center px-5 py-2 rounded-lg bg-black/55 border border-white/15 backdrop-blur-sm max-w-md">
                                <div className="text-base font-black tracking-wide uppercase text-white drop-shadow">
                                    {displayTitle}
                                </div>
                                <div className="text-[11px] font-bold tracking-widest uppercase text-amber-300/90">
                                    {displaySub}
                                </div>
                            </div>
                        )}
                    </div>
                )
            )}

            {/* Identity Watermark Banner for non-logo modes when enabled */}
            {!isLogoMode && cfg.showIdentityBanner && !compact && (
                <div className="absolute bottom-4 right-5 px-4 py-2 rounded-lg bg-black/55 border border-white/15 text-right backdrop-blur-sm">
                    <div className="text-xs font-black uppercase tracking-wider text-white">
                        {bandName || identity.bandName || identity.schoolName}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300/85">
                        {identity.schoolName} &middot; {identity.mascot}
                    </div>
                </div>
            )}

            {/* Adjustable Dim Scrim for crisp icon legibility */}
            {dimOpacity > 0 && (
                <div
                    className="absolute inset-0 bg-black transition-opacity duration-150"
                    style={{ opacity: dimOpacity }}
                />
            )}
        </div>
    );
};
