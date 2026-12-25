import React, { useState, useMemo } from 'react';
import {
    GameState,
    ThemeButtonShape,
    ThemeButtonStyle,
    ThemeFontVibe,
    UITheme
} from '../types';
import {
    DEFAULT_CUSTOM_THEME,
    UI_THEME_CATALOG,
    blendHex,
    generateSchoolAutoTheme,
    getButtonRadiusPx,
    getContrastText,
    getFontStack,
    hexToRgba
} from '../services/uiThemeEngine';
import { soundManager } from '../services/soundManager';

interface ThemeStudioModalProps {
    isOpen: boolean;
    initialTab?: 'BOUTIQUE' | 'CUSTOM';
    gameState: GameState;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
    onClose: () => void;
    onPreviewTheme?: (theme: UITheme | null) => void;
}

const CUSTOM_STARTERS: { label: string; apply: (schoolPrimary?: string, schoolSecondary?: string) => UITheme }[] = [
    {
        label: 'Black & Rounded Pill',
        apply: () => ({
            ...DEFAULT_CUSTOM_THEME,
            name: 'Midnight Obsidian Pill',
            buttonShape: 'PILL',
            buttonStyle: 'SOLID',
            fontVibe: 'SLEEK',
            panelRadiusPx: 20,
            borderWidthPx: 1,
            hardShadow: false,
            isLight: false,
            colors: {
                bgCanvas: '#040406',
                bgPanel: '#0e0e13',
                bgSubtle: '#17171f',
                border: '#32323d',
                accent: '#ffffff',
                accentText: '#09090b',
                secondary: '#d4d4d8',
                textPrimary: '#fafafa',
                textMuted: '#a1a1aa',
                glowColor: '#ffffff'
            }
        })
    },
    {
        label: 'Match My School',
        apply: (p = '#ef4444', s = '#fbbf24') => ({
            ...DEFAULT_CUSTOM_THEME,
            name: 'School Custom Remix',
            buttonShape: 'SOFT',
            buttonStyle: 'GRADIENT',
            fontVibe: 'VARSITY',
            panelRadiusPx: 14,
            borderWidthPx: 2,
            hardShadow: false,
            isLight: false,
            colors: {
                bgCanvas: blendHex('#08090f', p, 0.14),
                bgPanel: blendHex('#11131f', p, 0.2),
                bgSubtle: blendHex('#090b12', s, 0.12),
                border: blendHex(p, s, 0.4),
                accent: p,
                accentText: getContrastText(p),
                secondary: s,
                textPrimary: '#f8fafc',
                textMuted: '#cbd5e1',
                glowColor: p
            }
        })
    },
    {
        label: 'Gold Velvet VIP',
        apply: () => ({
            ...DEFAULT_CUSTOM_THEME,
            name: '24K Velvet Gold',
            buttonShape: 'PILL',
            buttonStyle: 'GRADIENT',
            fontVibe: 'EDITORIAL',
            panelRadiusPx: 18,
            borderWidthPx: 2,
            hardShadow: false,
            isLight: false,
            colors: {
                bgCanvas: '#0f0a04',
                bgPanel: '#1a1207',
                bgSubtle: '#120b03',
                border: '#f59e0b',
                accent: '#fbbf24',
                accentText: '#09090b',
                secondary: '#fde68a',
                textPrimary: '#fffbeb',
                textMuted: '#d6b384',
                glowColor: '#fbbf24'
            }
        })
    },
    {
        label: 'Crisp Paper Light',
        apply: () => ({
            ...DEFAULT_CUSTOM_THEME,
            name: 'Cream & Ink Press',
            buttonShape: 'VARSITY',
            buttonStyle: 'SOLID',
            fontVibe: 'EDITORIAL',
            panelRadiusPx: 8,
            borderWidthPx: 2,
            hardShadow: true,
            isLight: true,
            colors: {
                bgCanvas: '#f4efe6',
                bgPanel: '#fbf8f1',
                bgSubtle: '#eae2d3',
                border: '#1c1917',
                accent: '#991b1b',
                accentText: '#fafafa',
                secondary: '#b45309',
                textPrimary: '#1c1917',
                textMuted: '#57534e',
                glowColor: '#991b1b'
            }
        })
    }
];

export const ThemeStudioModal: React.FC<ThemeStudioModalProps> = ({
    isOpen,
    initialTab = 'BOUTIQUE',
    gameState,
    setGameState,
    onClose,
    onPreviewTheme
}) => {
    const [tab, setTab] = useState<'BOUTIQUE' | 'CUSTOM'>(initialTab);
    const [studioToast, setStudioToast] = useState<string | null>(null);
    const [previewId, setPreviewId] = useState<string | null>(null);

    const [draftCustom, setDraftCustom] = useState<UITheme>(() => ({
        ...(gameState.customUiTheme || DEFAULT_CUSTOM_THEME)
    }));

    const isCareer = gameState.mode === 'CAREER';
    const currentFunds = isCareer ? (gameState.career?.wallet || 0) : gameState.funds;
    const unlockedIds = useMemo(() => {
        const base = new Set<string>(['theme_classic_arcade', 'theme_school_auto', ...(gameState.unlockedUiThemeIds || [])]);
        return Array.from(base);
    }, [gameState.unlockedUiThemeIds]);

    const activeThemeId = gameState.activeUiThemeId || 'theme_classic_arcade';
    const schoolAutoTheme = useMemo(
        () => generateSchoolAutoTheme(gameState.identity, gameState.bandName),
        [gameState.identity, gameState.bandName]
    );

    if (!isOpen) return null;

    const triggerToast = (msg: string) => {
        setStudioToast(msg);
        setTimeout(() => setStudioToast(null), 3200);
    };

    const handleEquipTheme = (theme: UITheme) => {
        soundManager.playSuccess();
        setPreviewId(null);
        onPreviewTheme?.(null);
        setGameState(prev => ({
            ...prev,
            activeUiThemeId: theme.id,
            unlockedUiThemeIds: Array.from(new Set(['theme_classic_arcade', 'theme_school_auto', ...(prev.unlockedUiThemeIds || []), theme.id]))
        }));
        triggerToast(`Equipped "${theme.name}" across the entire game!`);
    };

    const handleBuyTheme = (theme: UITheme) => {
        if (unlockedIds.includes(theme.id) || theme.price <= 0) {
            handleEquipTheme(theme);
            return;
        }
        if (currentFunds < theme.price) {
            soundManager.playError();
            triggerToast(`Need $${theme.price - currentFunds} more to unlock "${theme.name}"!`);
            return;
        }
        soundManager.playSuccess();
        setPreviewId(null);
        onPreviewTheme?.(null);
        setGameState(prev => {
            const newTx = {
                id: `tx_theme_${Date.now()}`,
                date: `Year ${prev.year || 1}`,
                type: 'EXPENSE' as const,
                category: 'SHOP' as const,
                amount: theme.price,
                description: `Purchased UI Theme: ${theme.name}`
            };
            if (prev.mode === 'CAREER' && prev.career) {
                return {
                    ...prev,
                    activeUiThemeId: theme.id,
                    unlockedUiThemeIds: Array.from(new Set(['theme_classic_arcade', 'theme_school_auto', ...(prev.unlockedUiThemeIds || []), theme.id])),
                    career: {
                        ...prev.career,
                        wallet: Math.max(0, (prev.career.wallet || 0) - theme.price),
                        transactions: [newTx, ...(prev.career.transactions || [])]
                    }
                };
            }
            return {
                ...prev,
                funds: Math.max(0, prev.funds - theme.price),
                activeUiThemeId: theme.id,
                unlockedUiThemeIds: Array.from(new Set(['theme_classic_arcade', 'theme_school_auto', ...(prev.unlockedUiThemeIds || []), theme.id])),
                transactions: [newTx, ...(prev.transactions || [])]
            };
        });
        triggerToast(`Unlocked & equipped "${theme.name}"!`);
    };

    const handleTogglePreview = (theme: UITheme) => {
        soundManager.playClick();
        if (previewId === theme.id) {
            setPreviewId(null);
            onPreviewTheme?.(null);
        } else {
            setPreviewId(theme.id);
            onPreviewTheme?.(theme);
        }
    };

    const handleSaveCustomTheme = () => {
        const cleanTheme: UITheme = {
            ...draftCustom,
            id: 'theme_custom_user',
            category: 'CUSTOM',
            price: 0,
            isCustom: true,
            name: draftCustom.name.trim() || 'My Signature Theme',
            colors: {
                ...draftCustom.colors,
                accentText: getContrastText(draftCustom.colors.accent)
            }
        };
        soundManager.playSuccess();
        setPreviewId(null);
        onPreviewTheme?.(null);
        setGameState(prev => ({
            ...prev,
            customUiTheme: cleanTheme,
            activeUiThemeId: 'theme_custom_user',
            unlockedUiThemeIds: Array.from(new Set(['theme_classic_arcade', 'theme_school_auto', 'theme_custom_user', ...(prev.unlockedUiThemeIds || [])]))
        }));
        triggerToast(`Saved & activated "${cleanTheme.name}"!`);
    };

    const handleClose = () => {
        setPreviewId(null);
        onPreviewTheme?.(null);
        onClose();
    };

    const renderMiniCardPreview = (theme: UITheme) => {
        const btnRadius = getButtonRadiusPx(theme.buttonShape);
        const font = getFontStack(theme.fontVibe);
        return (
            <div
                className="p-3 mb-2.5 border transition-all"
                style={{
                    backgroundColor: theme.colors.bgCanvas,
                    borderColor: theme.colors.border,
                    borderRadius: `${Math.min(14, theme.panelRadiusPx)}px`,
                    fontFamily: font
                }}
            >
                <div
                    className="p-2.5 border flex items-center justify-between gap-2"
                    style={{
                        backgroundColor: theme.colors.bgPanel,
                        borderColor: hexToRgba(theme.colors.border, 0.65),
                        borderRadius: `${Math.min(10, theme.panelRadiusPx)}px`,
                        color: theme.colors.textPrimary
                    }}
                >
                    <div className="min-w-0">
                        <div className="text-[10px] font-black uppercase truncate" style={{ color: theme.colors.secondary }}>
                            {gameState.identity?.schoolName || 'HALFTIME HUD'}
                        </div>
                        <div className="text-[9px] truncate" style={{ color: theme.colors.textMuted }}>
                            {theme.buttonShape} · {theme.buttonStyle}
                        </div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                        <span
                            data-no-theme="true"
                            className="px-2.5 py-1 text-[9px] font-black uppercase border"
                            style={{
                                backgroundColor: theme.buttonStyle === 'OUTLINE' ? 'transparent' : theme.colors.accent,
                                backgroundImage: theme.buttonStyle === 'GRADIENT' ? `linear-gradient(135deg, ${theme.colors.accent}, ${theme.colors.secondary})` : undefined,
                                color: theme.buttonStyle === 'OUTLINE' ? theme.colors.accent : theme.colors.accentText,
                                borderColor: theme.colors.border,
                                borderRadius: btnRadius,
                                boxShadow: theme.hardShadow ? '2px 2px 0 #000' : `0 2px 8px ${hexToRgba(theme.colors.glowColor, 0.35)}`
                            }}
                        >
                            PLAY
                        </span>
                    </div>
                </div>
            </div>
        );
    };

    const updateDraftColor = (key: keyof UITheme['colors'], val: string) => {
        setDraftCustom(prev => ({
            ...prev,
            colors: {
                ...prev.colors,
                [key]: val,
                ...(key === 'accent' ? { accentText: getContrastText(val), glowColor: val } : {})
            }
        }));
    };

    return (
        <div
            className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 animate-fade-in"
            onClick={handleClose}
        >
            <div
                className="bg-slate-950 border-4 border-amber-400 rounded-2xl max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.9)]"
                onClick={e => e.stopPropagation()}
            >
                {/* Modal Header */}
                <div className="p-4 sm:p-5 bg-slate-900 border-b border-slate-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
                    <div>
                        <div className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                            Whole-Game UI Transformation Studio
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black text-white uppercase">
                            UI Themes Boutique &amp; Customizer
                        </h2>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                        <div className="bg-emerald-950/80 border border-emerald-500/60 px-3 py-1.5 rounded-lg text-xs font-black text-emerald-300 tabular-nums">
                            {isCareer ? 'WALLET' : 'FUNDS'}: ${currentFunds.toLocaleString()}
                        </div>
                        <button
                            data-no-theme="true"
                            type="button"
                            onClick={handleClose}
                            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-red-600 text-white font-black border border-slate-600 cursor-pointer flex items-center justify-center"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* Toast & Live Preview Indicator */}
                {(studioToast || previewId) && (
                    <div className="px-5 py-2 bg-amber-400 text-black text-xs font-black flex justify-between items-center shrink-0">
                        <span>{studioToast || `LIVE PREVIEW ACTIVE — Inspecting behind studio! Click Equip/Buy to keep it.`}</span>
                        {previewId && (
                            <button
                                data-no-theme="true"
                                type="button"
                                onClick={() => { setPreviewId(null); onPreviewTheme?.(null); }}
                                className="bg-black text-amber-300 px-2.5 py-0.5 rounded text-[10px] cursor-pointer"
                            >
                                RESET PREVIEW
                            </button>
                        )}
                    </div>
                )}

                {/* Navigation Tabs */}
                <div className="flex bg-slate-900/90 border-b border-slate-800 px-5 pt-2 gap-2 shrink-0">
                    <button
                        data-no-theme="true"
                        type="button"
                        onClick={() => setTab('BOUTIQUE')}
                        className={`px-4 py-2 text-xs font-black uppercase rounded-t-lg border-t border-x cursor-pointer transition-colors ${
                            tab === 'BOUTIQUE'
                                ? 'bg-slate-950 text-amber-300 border-amber-400'
                                : 'bg-slate-800/60 text-gray-400 border-transparent hover:text-white'
                        }`}
                    >
                        Theme Boutique (Buy &amp; School Auto)
                    </button>
                    <button
                        data-no-theme="true"
                        type="button"
                        onClick={() => setTab('CUSTOM')}
                        className={`px-4 py-2 text-xs font-black uppercase rounded-t-lg border-t border-x cursor-pointer transition-colors ${
                            tab === 'CUSTOM'
                                ? 'bg-slate-950 text-cyan-300 border-cyan-400'
                                : 'bg-slate-800/60 text-gray-400 border-transparent hover:text-white'
                        }`}
                    >
                        Create Custom Theme Studio
                    </button>
                </div>

                {/* Body Content */}
                <div className="flex-grow overflow-y-auto p-5 space-y-5">
                    {tab === 'BOUTIQUE' ? (
                        <>
                            {/* Auto-Generated School Signature Theme Hero */}
                            <div className="rounded-xl border-2 border-amber-400/80 bg-slate-900/90 p-4 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 shadow-xl">
                                <div className="flex-1">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                                        Auto-Generated For Your School · Free
                                    </div>
                                    <h3 className="text-lg font-black text-white mt-0.5">{schoolAutoTheme.name}</h3>
                                    <p className="text-xs text-gray-300 mt-0.5">{schoolAutoTheme.tagline}</p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <span className="text-[10px] text-gray-400 font-bold">SCHOOL PALETTE:</span>
                                        <span className="w-5 h-5 rounded-full border border-white/60 inline-block" style={{ backgroundColor: gameState.identity?.primaryColor || '#ef4444' }} title="Primary School Color" />
                                        <span className="w-5 h-5 rounded-full border border-white/60 inline-block" style={{ backgroundColor: gameState.identity?.secondaryColor || '#fbbf24' }} title="Secondary School Color" />
                                    </div>
                                </div>
                                <div className="w-full md:w-72 shrink-0">
                                    {renderMiniCardPreview(schoolAutoTheme)}
                                    <div className="flex gap-2">
                                        <button
                                            data-no-theme="true"
                                            type="button"
                                            onClick={() => handleTogglePreview(schoolAutoTheme)}
                                            className="flex-1 py-1.5 px-3 rounded text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 cursor-pointer"
                                        >
                                            {previewId === schoolAutoTheme.id ? 'Stop Preview' : 'Live Preview'}
                                        </button>
                                        <button
                                            data-no-theme="true"
                                            type="button"
                                            onClick={() => handleEquipTheme(schoolAutoTheme)}
                                            className={`flex-1 py-1.5 px-3 rounded text-[11px] font-black uppercase cursor-pointer ${
                                                activeThemeId === schoolAutoTheme.id
                                                    ? 'bg-emerald-500 text-black'
                                                    : 'bg-amber-400 hover:bg-amber-300 text-black'
                                            }`}
                                        >
                                            {activeThemeId === schoolAutoTheme.id ? 'Active Theme' : 'Equip Free'}
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Custom Saved Theme Shortcut if created */}
                            {gameState.customUiTheme && (
                                <div className="rounded-xl border border-cyan-500/60 bg-slate-900/75 p-3.5 flex flex-col sm:flex-row justify-between items-center gap-3">
                                    <div>
                                        <div className="text-[10px] font-black text-cyan-300 uppercase">Your Saved Custom Studio Creation</div>
                                        <div className="text-sm font-black text-white">{gameState.customUiTheme.name}</div>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            data-no-theme="true"
                                            type="button"
                                            onClick={() => setTab('CUSTOM')}
                                            className="px-3 py-1.5 rounded text-xs font-bold bg-slate-800 hover:bg-slate-700 text-cyan-200 border border-cyan-500/40 cursor-pointer"
                                        >
                                            Edit Design
                                        </button>
                                        <button
                                            data-no-theme="true"
                                            type="button"
                                            onClick={() => handleEquipTheme(gameState.customUiTheme!)}
                                            className="px-4 py-1.5 rounded text-xs font-black bg-cyan-400 hover:bg-cyan-300 text-black cursor-pointer"
                                        >
                                            {activeThemeId === 'theme_custom_user' ? 'Active' : 'Equip Custom'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Boutique Theme Grid */}
                            <div>
                                <h3 className="text-sm font-black text-gray-300 uppercase tracking-wider mb-3">
                                    Designer UI Themes Collection ({UI_THEME_CATALOG.length})
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {UI_THEME_CATALOG.map(theme => {
                                        const isOwned = unlockedIds.includes(theme.id) || theme.price === 0;
                                        const isActive = activeThemeId === theme.id;
                                        const canAfford = currentFunds >= theme.price;

                                        return (
                                            <div
                                                key={theme.id}
                                                className={`rounded-xl border-2 p-4 flex flex-col justify-between transition-all ${
                                                    isActive
                                                        ? 'border-emerald-400 bg-slate-900 shadow-[0_0_25px_rgba(16,185,129,0.2)]'
                                                        : 'border-slate-700 bg-slate-900/80 hover:border-amber-400/70'
                                                }`}
                                            >
                                                <div>
                                                    <div className="flex justify-between items-start gap-2 mb-1">
                                                        <h4 className="text-base font-black text-white leading-tight">{theme.name}</h4>
                                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded shrink-0 ${
                                                            isActive
                                                                ? 'bg-emerald-400 text-black'
                                                                : isOwned
                                                                    ? 'bg-slate-700 text-emerald-300'
                                                                    : 'bg-amber-400 text-black tabular-nums'
                                                        }`}>
                                                            {isActive ? 'ACTIVE' : isOwned ? 'OWNED' : `$${theme.price}`}
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-gray-400 mb-3 min-h-[32px]">{theme.tagline}</p>

                                                    {renderMiniCardPreview(theme)}

                                                    {/* Swatches */}
                                                    <div className="flex items-center gap-1.5 mb-3 text-[10px] text-gray-400">
                                                        <span className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: theme.colors.bgCanvas }} title="Background" />
                                                        <span className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: theme.colors.bgPanel }} title="Panel" />
                                                        <span className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: theme.colors.accent }} title="Accent" />
                                                        <span className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: theme.colors.secondary }} title="Highlight" />
                                                        <span className="ml-auto font-bold uppercase text-gray-300">{theme.fontVibe}</span>
                                                    </div>
                                                </div>

                                                <div className="flex gap-2">
                                                    <button
                                                        data-no-theme="true"
                                                        type="button"
                                                        onClick={() => handleTogglePreview(theme)}
                                                        className="px-3 py-2 rounded text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-gray-200 border border-slate-600 cursor-pointer"
                                                    >
                                                        {previewId === theme.id ? 'Reset' : 'Preview'}
                                                    </button>
                                                    <button
                                                        data-no-theme="true"
                                                        type="button"
                                                        onClick={() => (isOwned ? handleEquipTheme(theme) : handleBuyTheme(theme))}
                                                        disabled={!isOwned && !canAfford}
                                                        className={`flex-1 py-2 rounded text-xs font-black uppercase cursor-pointer transition-colors ${
                                                            isActive
                                                                ? 'bg-emerald-500 text-black'
                                                                : isOwned
                                                                    ? 'bg-cyan-400 hover:bg-cyan-300 text-black'
                                                                    : canAfford
                                                                        ? 'bg-amber-400 hover:bg-amber-300 text-black'
                                                                        : 'bg-slate-800 text-gray-500 cursor-not-allowed'
                                                        }`}
                                                    >
                                                        {isActive ? 'Equipped' : isOwned ? 'Equip Theme' : canAfford ? `Buy $${theme.price}` : `Need $${theme.price}`}
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    ) : (
                        /* CUSTOM THEME STUDIO TAB */
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                            {/* Left Column: Controls */}
                            <div className="lg:col-span-7 space-y-4">
                                {/* Quick Starters */}
                                <div className="bg-slate-900 border border-slate-700 rounded-xl p-4">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-cyan-300 mb-2">
                                        1-Click Custom Starters
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {CUSTOM_STARTERS.map(s => (
                                            <button
                                                data-no-theme="true"
                                                key={s.label}
                                                type="button"
                                                onClick={() => {
                                                    soundManager.playClick();
                                                    const built = s.apply(gameState.identity?.primaryColor, gameState.identity?.secondaryColor);
                                                    setDraftCustom(built);
                                                    onPreviewTheme?.(built);
                                                }}
                                                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white border border-slate-600 cursor-pointer"
                                            >
                                                {s.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Name & Colors */}
                                <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase text-gray-400 mb-1">Custom Theme Name</label>
                                        <input
                                            type="text"
                                            value={draftCustom.name}
                                            onChange={e => setDraftCustom(prev => ({ ...prev, name: e.target.value }))}
                                            className="w-full bg-slate-950 border border-slate-600 rounded px-3 py-2 text-sm font-bold text-white focus:border-cyan-400 outline-none"
                                            placeholder="e.g. Obsidian Black Pill"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                        {([
                                            { key: 'bgCanvas', label: 'Background Canvas' },
                                            { key: 'bgPanel', label: 'Panel Surface' },
                                            { key: 'bgSubtle', label: 'Inner Boxes' },
                                            { key: 'border', label: 'Border Trim' },
                                            { key: 'accent', label: 'Button Accent' },
                                            { key: 'secondary', label: 'Headline Glow' },
                                            { key: 'textPrimary', label: 'Main Text' },
                                            { key: 'textMuted', label: 'Subtle Text' }
                                        ] as const).map(field => (
                                            <label key={field.key} className="bg-slate-950 border border-slate-700 rounded p-2 flex items-center justify-between gap-2 cursor-pointer">
                                                <div className="min-w-0">
                                                    <div className="text-[10px] font-bold text-gray-300 truncate">{field.label}</div>
                                                    <div className="text-[9px] text-gray-500 uppercase font-mono">{draftCustom.colors[field.key]}</div>
                                                </div>
                                                <input
                                                    type="color"
                                                    value={draftCustom.colors[field.key]}
                                                    onChange={e => updateDraftColor(field.key, e.target.value)}
                                                    className="w-7 h-7 rounded border border-white/30 bg-transparent cursor-pointer shrink-0"
                                                />
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                {/* Shapes, Finishes, Typography & Geometry */}
                                <div className="bg-slate-900 border border-slate-700 rounded-xl p-4 space-y-4">
                                    <div>
                                        <div className="text-[10px] font-black uppercase text-gray-400 mb-1.5">Button Shape</div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {([
                                                { id: 'PIXEL', label: 'Pixel (0px)' },
                                                { id: 'VARSITY', label: 'Varsity (6px)' },
                                                { id: 'SOFT', label: 'Soft (14px)' },
                                                { id: 'PILL', label: 'Full Pill' }
                                            ] as { id: ThemeButtonShape; label: string }[]).map(opt => (
                                                <button
                                                    data-no-theme="true"
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => setDraftCustom(prev => ({ ...prev, buttonShape: opt.id }))}
                                                    className={`py-2 px-2 rounded text-xs font-bold border cursor-pointer ${
                                                        draftCustom.buttonShape === opt.id
                                                            ? 'bg-cyan-400 text-black border-white'
                                                            : 'bg-slate-950 text-gray-300 border-slate-700 hover:border-cyan-400'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-[10px] font-black uppercase text-gray-400 mb-1.5">Button Finish</div>
                                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                            {([
                                                { id: 'ARCADE_3D', label: '3D Pixel' },
                                                { id: 'SOLID', label: 'Matte' },
                                                { id: 'GRADIENT', label: 'Gradient' },
                                                { id: 'GLASS', label: 'Glow Glass' },
                                                { id: 'OUTLINE', label: 'Outline' }
                                            ] as { id: ThemeButtonStyle; label: string }[]).map(opt => (
                                                <button
                                                    data-no-theme="true"
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => setDraftCustom(prev => ({ ...prev, buttonStyle: opt.id }))}
                                                    className={`py-2 px-2 rounded text-[11px] font-bold border cursor-pointer ${
                                                        draftCustom.buttonStyle === opt.id
                                                            ? 'bg-amber-400 text-black border-white'
                                                            : 'bg-slate-950 text-gray-300 border-slate-700 hover:border-amber-400'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-[10px] font-black uppercase text-gray-400 mb-1.5">Typography Vibe</div>
                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {([
                                                { id: 'ARCADE', label: 'Arcade Mono' },
                                                { id: 'VARSITY', label: 'Varsity Bold' },
                                                { id: 'SLEEK', label: 'Sleek Sans' },
                                                { id: 'EDITORIAL', label: 'Serif Press' }
                                            ] as { id: ThemeFontVibe; label: string }[]).map(opt => (
                                                <button
                                                    data-no-theme="true"
                                                    key={opt.id}
                                                    type="button"
                                                    onClick={() => setDraftCustom(prev => ({ ...prev, fontVibe: opt.id }))}
                                                    className={`py-2 px-2 rounded text-xs font-bold border cursor-pointer ${
                                                        draftCustom.fontVibe === opt.id
                                                            ? 'bg-purple-400 text-black border-white'
                                                            : 'bg-slate-950 text-gray-300 border-slate-700 hover:border-purple-400'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                                        <div>
                                            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                                                Panel Radius: {draftCustom.panelRadiusPx}px
                                            </label>
                                            <input
                                                type="range"
                                                min={0}
                                                max={24}
                                                step={2}
                                                value={draftCustom.panelRadiusPx}
                                                onChange={e => setDraftCustom(prev => ({ ...prev, panelRadiusPx: Number(e.target.value) }))}
                                                className="w-full accent-cyan-400 cursor-pointer"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">
                                                Border Width: {draftCustom.borderWidthPx}px
                                            </label>
                                            <input
                                                type="range"
                                                min={1}
                                                max={4}
                                                step={1}
                                                value={draftCustom.borderWidthPx}
                                                onChange={e => setDraftCustom(prev => ({ ...prev, borderWidthPx: Number(e.target.value) }))}
                                                className="w-full accent-cyan-400 cursor-pointer"
                                            />
                                        </div>
                                        <div className="flex flex-col justify-end gap-1.5">
                                            <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={draftCustom.hardShadow}
                                                    onChange={e => setDraftCustom(prev => ({ ...prev, hardShadow: e.target.checked }))}
                                                    className="accent-cyan-400"
                                                />
                                                <span>Hard 3D Shadow</span>
                                            </label>
                                            <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(draftCustom.isLight)}
                                                    onChange={e => setDraftCustom(prev => ({ ...prev, isLight: e.target.checked }))}
                                                    className="accent-amber-400"
                                                />
                                                <span>Light Surface Mode</span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: Live Interactive Sandbox Preview */}
                            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                                <div
                                    className="p-5 border transition-all flex-grow flex flex-col justify-between shadow-2xl"
                                    style={{
                                        backgroundColor: draftCustom.colors.bgCanvas,
                                        borderColor: draftCustom.colors.border,
                                        borderWidth: `${draftCustom.borderWidthPx}px`,
                                        borderRadius: `${draftCustom.panelRadiusPx}px`,
                                        fontFamily: getFontStack(draftCustom.fontVibe),
                                        color: draftCustom.colors.textPrimary
                                    }}
                                >
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center pb-2 border-b" style={{ borderColor: hexToRgba(draftCustom.colors.border, 0.4) }}>
                                            <div>
                                                <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: draftCustom.colors.textMuted }}>
                                                    Live UI Preview
                                                </div>
                                                <div className="text-xl font-black uppercase" style={{ color: draftCustom.colors.secondary }}>
                                                    {draftCustom.name || 'Custom Theme'}
                                                </div>
                                            </div>
                                            <span
                                                className="px-2.5 py-1 text-[10px] font-black border"
                                                style={{
                                                    backgroundColor: draftCustom.colors.bgSubtle,
                                                    borderColor: draftCustom.colors.border,
                                                    borderRadius: getButtonRadiusPx(draftCustom.buttonShape),
                                                    color: draftCustom.colors.accent
                                                }}
                                            >
                                                ${currentFunds}
                                            </span>
                                        </div>

                                        <div
                                            className="p-4 border"
                                            style={{
                                                backgroundColor: draftCustom.colors.bgPanel,
                                                borderColor: draftCustom.colors.border,
                                                borderWidth: `${draftCustom.borderWidthPx}px`,
                                                borderRadius: `${draftCustom.panelRadiusPx}px`,
                                                boxShadow: draftCustom.hardShadow ? '4px 4px 0 #000' : `0 10px 25px ${hexToRgba(draftCustom.colors.glowColor, 0.25)}`
                                            }}
                                        >
                                            <div className="text-sm font-black mb-1" style={{ color: draftCustom.colors.textPrimary }}>
                                                {gameState.bandName || 'Halftime Show Schedule'}
                                            </div>
                                            <p className="text-xs leading-relaxed" style={{ color: draftCustom.colors.textMuted }}>
                                                Buttons, dashboard cards, shop layouts, and HUD controls across every screen adopt this exact look.
                                            </p>
                                            <div
                                                className="mt-3 p-2.5 border text-xs flex justify-between"
                                                style={{
                                                    backgroundColor: draftCustom.colors.bgSubtle,
                                                    borderColor: hexToRgba(draftCustom.colors.border, 0.5),
                                                    borderRadius: `${Math.max(0, draftCustom.panelRadiusPx - 4)}px`
                                                }}
                                            >
                                                <span>Championship Classic</span>
                                                <span className="font-bold" style={{ color: draftCustom.colors.secondary }}>FRIDAY 7 PM</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2.5 pt-4">
                                        <button
                                            data-no-theme="true"
                                            type="button"
                                            onClick={() => onPreviewTheme?.(draftCustom)}
                                            className="flex-1 py-2.5 px-4 font-black text-xs uppercase border cursor-pointer transition-transform active:scale-95"
                                            style={{
                                                backgroundColor: draftCustom.buttonStyle === 'OUTLINE' ? 'transparent' : draftCustom.colors.accent,
                                                backgroundImage: draftCustom.buttonStyle === 'GRADIENT' ? `linear-gradient(135deg, ${draftCustom.colors.accent}, ${draftCustom.colors.secondary})` : undefined,
                                                color: draftCustom.buttonStyle === 'OUTLINE' ? draftCustom.colors.accent : draftCustom.colors.accentText,
                                                borderColor: draftCustom.colors.border,
                                                borderWidth: `${draftCustom.borderWidthPx}px`,
                                                borderRadius: getButtonRadiusPx(draftCustom.buttonShape),
                                                boxShadow: draftCustom.hardShadow ? '4px 4px 0 #000' : `0 6px 18px ${hexToRgba(draftCustom.colors.glowColor, 0.35)}`
                                            }}
                                        >
                                            Preview Live
                                        </button>
                                        <button
                                            data-no-theme="true"
                                            type="button"
                                            onClick={handleSaveCustomTheme}
                                            className="flex-1 py-2.5 px-4 font-black text-xs uppercase border cursor-pointer transition-transform active:scale-95"
                                            style={{
                                                backgroundColor: draftCustom.colors.bgPanel,
                                                color: draftCustom.colors.textPrimary,
                                                borderColor: draftCustom.colors.border,
                                                borderWidth: `${draftCustom.borderWidthPx}px`,
                                                borderRadius: getButtonRadiusPx(draftCustom.buttonShape),
                                                boxShadow: draftCustom.hardShadow ? '4px 4px 0 #000' : undefined
                                            }}
                                        >
                                            Save &amp; Equip
                                        </button>
                                    </div>
                                </div>

                                <button
                                    data-no-theme="true"
                                    type="button"
                                    onClick={handleSaveCustomTheme}
                                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-amber-400 hover:brightness-110 text-black font-black text-sm uppercase shadow-xl cursor-pointer"
                                >
                                    Save &amp; Apply My Custom Theme (Free)
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
