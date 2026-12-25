import type {
    BandIdentity,
    GameState,
    ThemeButtonShape,
    ThemeFontVibe,
    UITheme
} from '../types';

export const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
    const clean = (hex || '#000000').replace('#', '').trim();
    const full = clean.length === 3
        ? clean.split('').map(c => c + c).join('')
        : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return { r: 17, g: 24, b: 39 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
};

export const hexToRgba = (hex: string, alpha: number): string => {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const blendHex = (hexA: string, hexB: string, ratio = 0.5): string => {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const mix = (x: number, y: number) => Math.round(x + (y - x) * ratio);
    const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(mix(a.r, b.r))}${toHex(mix(a.g, b.g))}${toHex(mix(a.b, b.b))}`;
};

export const getRelativeLuminance = (hex: string): number => {
    const { r, g, b } = hexToRgb(hex);
    const toLinear = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
};

export const getContrastText = (bgHex: string): '#09090b' | '#fafafa' => {
    return getRelativeLuminance(bgHex) > 0.36 ? '#09090b' : '#fafafa';
};

export const getButtonRadiusPx = (shape: ThemeButtonShape): string => {
    switch (shape) {
        case 'PILL': return '9999px';
        case 'SOFT': return '14px';
        case 'VARSITY': return '6px';
        case 'PIXEL':
        default: return '0px';
    }
};

export const getFontStack = (vibe: ThemeFontVibe): string => {
    switch (vibe) {
        case 'SLEEK':
            return "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif";
        case 'VARSITY':
            return "'Oswald', 'Plus Jakarta Sans', sans-serif";
        case 'EDITORIAL':
            return "'Playfair Display', Georgia, serif";
        case 'ARCADE':
        default:
            return "'VT323', ui-monospace, SFMono-Regular, monospace";
    }
};

export const CLASSIC_ARCADE_THEME: UITheme = {
    id: 'theme_classic_arcade',
    name: '16-Bit Halftime Arcade',
    tagline: 'Original sharp pixel frames, arcade drop-shadows & scoreboard brass gold.',
    category: 'FREE',
    price: 0,
    colors: {
        bgCanvas: '#0a0a0c',
        bgPanel: '#111827',
        bgSubtle: '#030712',
        border: '#facc15',
        accent: '#06b6d4',
        accentText: '#09090b',
        secondary: '#fbbf24',
        textPrimary: '#f8fafc',
        textMuted: '#94a3b8',
        glowColor: '#eab308'
    },
    buttonShape: 'PIXEL',
    buttonStyle: 'ARCADE_3D',
    fontVibe: 'ARCADE',
    panelRadiusPx: 0,
    borderWidthPx: 2,
    hardShadow: true
};

export const UI_THEME_CATALOG: UITheme[] = [
    CLASSIC_ARCADE_THEME,
    {
        id: 'theme_obsidian_pill',
        name: 'Obsidian Pill (Black & Rounded)',
        tagline: 'Pitch-black matte surfaces, ultra-sleek rounded pill buttons & platinum chrome.',
        category: 'BOUTIQUE',
        price: 350,
        colors: {
            bgCanvas: '#050507',
            bgPanel: '#0e0e12',
            bgSubtle: '#17171d',
            border: '#2e2e38',
            accent: '#f4f4f5',
            accentText: '#09090b',
            secondary: '#a1a1aa',
            textPrimary: '#fafafa',
            textMuted: '#9ca3af',
            glowColor: '#ffffff'
        },
        buttonShape: 'PILL',
        buttonStyle: 'SOLID',
        fontVibe: 'SLEEK',
        panelRadiusPx: 20,
        borderWidthPx: 1,
        hardShadow: false
    },
    {
        id: 'theme_velvet_dynasty',
        name: '24K Velvet Dynasty',
        tagline: 'Deep espresso velvet cards crowned in liquid gold gradients & champagne shine.',
        category: 'BOUTIQUE',
        price: 600,
        colors: {
            bgCanvas: '#0f0a05',
            bgPanel: '#1c1208',
            bgSubtle: '#120b04',
            border: '#d97706',
            accent: '#fbbf24',
            accentText: '#09090b',
            secondary: '#fde68a',
            textPrimary: '#fffbeb',
            textMuted: '#d6b384',
            glowColor: '#f59e0b'
        },
        buttonShape: 'SOFT',
        buttonStyle: 'GRADIENT',
        fontVibe: 'EDITORIAL',
        panelRadiusPx: 16,
        borderWidthPx: 2,
        hardShadow: false
    },
    {
        id: 'theme_floodlight_arena',
        name: 'Halftime Floodlight Broadcast',
        tagline: 'Midnight stadium navy & electric turf emerald tuned like a Friday night telecast.',
        category: 'BOUTIQUE',
        price: 450,
        colors: {
            bgCanvas: '#060c1f',
            bgPanel: '#0d1836',
            bgSubtle: '#081026',
            border: '#38bdf8',
            accent: '#10b981',
            accentText: '#09090b',
            secondary: '#38bdf8',
            textPrimary: '#f0f9ff',
            textMuted: '#93c5fd',
            glowColor: '#38bdf8'
        },
        buttonShape: 'VARSITY',
        buttonStyle: 'GRADIENT',
        fontVibe: 'VARSITY',
        panelRadiusPx: 8,
        borderWidthPx: 2,
        hardShadow: false
    },
    {
        id: 'theme_crimson_battery',
        name: 'Kevlar & Crimson Battery',
        tagline: 'Gunmetal snare shells, blazing rimshot crimson trim & bold athletic edges.',
        category: 'BOUTIQUE',
        price: 500,
        colors: {
            bgCanvas: '#0d090a',
            bgPanel: '#181113',
            bgSubtle: '#0f0a0b',
            border: '#ef4444',
            accent: '#ef4444',
            accentText: '#fafafa',
            secondary: '#fca5a5',
            textPrimary: '#fef2f2',
            textMuted: '#fda4af',
            glowColor: '#dc2626'
        },
        buttonShape: 'VARSITY',
        buttonStyle: 'ARCADE_3D',
        fontVibe: 'VARSITY',
        panelRadiusPx: 6,
        borderWidthPx: 2,
        hardShadow: true
    },
    {
        id: 'theme_imperial_royal',
        name: 'Imperial Purple Coronation',
        tagline: 'Homecoming royal violet velvet, satin lilac pills & coronation gold borders.',
        category: 'BOUTIQUE',
        price: 650,
        colors: {
            bgCanvas: '#0d0719',
            bgPanel: '#190e31',
            bgSubtle: '#120924',
            border: '#a855f7',
            accent: '#facc15',
            accentText: '#09090b',
            secondary: '#d8b4fe',
            textPrimary: '#faf5ff',
            textMuted: '#c4b5fd',
            glowColor: '#a855f7'
        },
        buttonShape: 'PILL',
        buttonStyle: 'GLASS',
        fontVibe: 'SLEEK',
        panelRadiusPx: 22,
        borderWidthPx: 2,
        hardShadow: false
    },
    {
        id: 'theme_vinyl_rose',
        name: 'Midnight Vinyl & Rose',
        tagline: 'Warm mahogany lounge cards, dusty rose pill controls & late-night brass warmth.',
        category: 'BOUTIQUE',
        price: 550,
        colors: {
            bgCanvas: '#120b0d',
            bgPanel: '#1f1317',
            bgSubtle: '#160d10',
            border: '#fb7185',
            accent: '#fb7185',
            accentText: '#09090b',
            secondary: '#fde68a',
            textPrimary: '#fff1f2',
            textMuted: '#fda4af',
            glowColor: '#f43f5e'
        },
        buttonShape: 'PILL',
        buttonStyle: 'SOLID',
        fontVibe: 'SLEEK',
        panelRadiusPx: 18,
        borderWidthPx: 1,
        hardShadow: false
    },
    {
        id: 'theme_subzero_bass',
        name: 'Bassline Sub-Zero',
        tagline: 'Carbon-black synth rack with glowing mint waveforms & crisp outlined controls.',
        category: 'BOUTIQUE',
        price: 400,
        colors: {
            bgCanvas: '#050b09',
            bgPanel: '#0a1612',
            bgSubtle: '#06100d',
            border: '#34d399',
            accent: '#34d399',
            accentText: '#09090b',
            secondary: '#6ee7b7',
            textPrimary: '#ecfdf5',
            textMuted: '#6ee7b7',
            glowColor: '#10b981'
        },
        buttonShape: 'SOFT',
        buttonStyle: 'OUTLINE',
        fontVibe: 'SLEEK',
        panelRadiusPx: 14,
        borderWidthPx: 2,
        hardShadow: false
    },
    {
        id: 'theme_heritage_press',
        name: 'Heritage Broadsheet (Light)',
        tagline: 'Warm archival ivory paper, crisp ink-black typography & vintage press stamps.',
        category: 'BOUTIQUE',
        price: 750,
        isLight: true,
        colors: {
            bgCanvas: '#f4efe6',
            bgPanel: '#faf6ee',
            bgSubtle: '#eae2d3',
            border: '#292524',
            accent: '#991b1b',
            accentText: '#fafafa',
            secondary: '#92400e',
            textPrimary: '#1c1917',
            textMuted: '#57534e',
            glowColor: '#991b1b'
        },
        buttonShape: 'VARSITY',
        buttonStyle: 'SOLID',
        fontVibe: 'EDITORIAL',
        panelRadiusPx: 6,
        borderWidthPx: 2,
        hardShadow: true
    }
];

export const generateSchoolAutoTheme = (identity?: Partial<BandIdentity>, bandName?: string): UITheme => {
    const rawPrimary = identity?.primaryColor || '#ef4444';
    const rawSecondary = identity?.secondaryColor || '#fbbf24';
    const schoolLabel = identity?.schoolName || bandName || 'Your School';
    const mascot = identity?.mascot || 'Champions';

    // Ensure accent isn't near-black on dark school canvas
    const primaryLum = getRelativeLuminance(rawPrimary);
    const secondaryLum = getRelativeLuminance(rawSecondary);

    const accent = primaryLum >= secondaryLum ? rawPrimary : rawSecondary;
    const secondary = primaryLum >= secondaryLum ? rawSecondary : rawPrimary;
    const safeAccent = getRelativeLuminance(accent) < 0.08 ? '#fbbf24' : accent;
    const safeSecondary = getRelativeLuminance(secondary) < 0.08 ? '#e2e8f0' : secondary;

    const bgCanvas = blendHex('#07080d', rawPrimary, 0.14);
    const bgPanel = blendHex('#0e111a', rawPrimary, 0.22);
    const bgSubtle = blendHex('#080a10', rawSecondary, 0.12);
    const border = blendHex(safeAccent, safeSecondary, 0.35);

    return {
        id: 'theme_school_auto',
        name: `${schoolLabel} Signature`,
        tagline: `Auto-crafted in your school colors for the ${mascot}. Updates dynamically on rebrand.`,
        category: 'SCHOOL',
        price: 0,
        isAutoSchool: true,
        colors: {
            bgCanvas,
            bgPanel,
            bgSubtle,
            border,
            accent: safeAccent,
            accentText: getContrastText(safeAccent),
            secondary: safeSecondary,
            textPrimary: '#f8fafc',
            textMuted: blendHex('#94a3b8', safeSecondary, 0.22),
            glowColor: safeAccent
        },
        buttonShape: 'VARSITY',
        buttonStyle: 'GRADIENT',
        fontVibe: 'VARSITY',
        panelRadiusPx: 10,
        borderWidthPx: 2,
        hardShadow: false
    };
};

export const DEFAULT_CUSTOM_THEME: UITheme = {
    id: 'theme_custom_user',
    name: 'My Signature Studio Theme',
    tagline: 'Custom-built palette, corners & button finish designed by you.',
    category: 'CUSTOM',
    price: 0,
    isCustom: true,
    colors: {
        bgCanvas: '#09090b',
        bgPanel: '#141418',
        bgSubtle: '#1c1c22',
        border: '#fbbf24',
        accent: '#fbbf24',
        accentText: '#09090b',
        secondary: '#38bdf8',
        textPrimary: '#fafafa',
        textMuted: '#a1a1aa',
        glowColor: '#fbbf24'
    },
    buttonShape: 'PILL',
    buttonStyle: 'SOLID',
    fontVibe: 'SLEEK',
    panelRadiusPx: 16,
    borderWidthPx: 2,
    hardShadow: false
};

export const getEffectiveUiTheme = (
    gameState?: Partial<GameState> | null,
    overrideThemeId?: string | null,
    previewTheme?: UITheme | null
): UITheme => {
    if (previewTheme) return previewTheme;
    const id = overrideThemeId || gameState?.activeUiThemeId || 'theme_classic_arcade';
    if (id === 'theme_school_auto') {
        return generateSchoolAutoTheme(gameState?.identity, gameState?.bandName);
    }
    if (id === 'theme_custom_user') {
        return gameState?.customUiTheme || DEFAULT_CUSTOM_THEME;
    }
    const found = UI_THEME_CATALOG.find(t => t.id === id);
    return found || CLASSIC_ARCADE_THEME;
};

export const getThemeCssVars = (theme: UITheme): Record<string, string> => {
    const { colors } = theme;
    const btnRadius = getButtonRadiusPx(theme.buttonShape);
    const panelShadow = theme.hardShadow
        ? `4px 4px 0 0 #000000`
        : `0 10px 28px -6px ${hexToRgba(colors.glowColor, 0.25)}, 0 4px 12px rgba(0,0,0,0.45)`;

    const btnShadow = theme.buttonStyle === 'ARCADE_3D' || theme.hardShadow
        ? `4px 4px 0 0 #000000`
        : `0 6px 18px -4px ${hexToRgba(colors.glowColor, 0.35)}`;

    return {
        '--ui-bg': colors.bgCanvas,
        '--ui-panel': colors.bgPanel,
        '--ui-subtle': colors.bgSubtle,
        '--ui-border': colors.border,
        '--ui-accent': colors.accent,
        '--ui-accent-text': colors.accentText || getContrastText(colors.accent),
        '--ui-secondary': colors.secondary,
        '--ui-text': colors.textPrimary,
        '--ui-muted': colors.textMuted,
        '--ui-glow': hexToRgba(colors.glowColor, 0.45),
        '--ui-btn-radius': btnRadius,
        '--ui-panel-radius': `${theme.panelRadiusPx}px`,
        '--ui-border-width': `${theme.borderWidthPx}px`,
        '--ui-font-stack': getFontStack(theme.fontVibe),
        '--ui-panel-shadow': panelShadow,
        '--ui-btn-shadow': btnShadow
    };
};

export const saveLastUsedThemeToStorage = (theme: UITheme) => {
    try {
        localStorage.setItem('MF_ACTIVE_UI_THEME', JSON.stringify(theme));
    } catch {
        // ignore storage errors
    }
};

export const loadLastUsedThemeFromStorage = (): UITheme | null => {
    try {
        const raw = localStorage.getItem('MF_ACTIVE_UI_THEME');
        if (raw) return JSON.parse(raw) as UITheme;
    } catch {
        // ignore
    }
    return null;
};
