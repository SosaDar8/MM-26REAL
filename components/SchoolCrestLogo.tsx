import React from 'react';
import { School } from '../types';

interface SchoolCrestLogoProps {
    school: Pick<School, 'id' | 'name' | 'bandName' | 'mascot' | 'colors' | 'type' | 'prestige'>;
    size?: number;
    className?: string;
}

const hashString = (str: string): number => {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
        h = (h * 31 + str.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
};

const getLuminance = (hex: string): number => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return 0.5;
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const getSchoolInitials = (name: string): string => {
    const cleaned = name
        .replace(/University|College|High School|High|Institute|Academy|Men's/gi, ' ')
        .replace(/[^a-zA-Z0-9\s]/g, ' ')
        .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (parts[0] || name).slice(0, 2).toUpperCase();
};

const renderMascotGlyph = (mascot: string, accent: string) => {
    const m = mascot.toLowerCase();
    if (m.includes('hurricane') || m.includes('tornado') || m.includes('storm') || m.includes('lightning')) {
        return <path d="M52 14 L43 28 H50 L46 40 L58 25 H51 Z" fill={accent} stroke="#000" strokeWidth="1.5" strokeLinejoin="round" />;
    }
    if (m.includes('shark') || m.includes('gator') || m.includes('mariner') || m.includes('wave')) {
        return <path d="M36 27 Q43 19 50 27 Q57 19 64 27 Q57 25 50 32 Q43 25 36 27 Z" fill={accent} stroke="#000" strokeWidth="1.3" strokeLinejoin="round" />;
    }
    if (m.includes('viper') || m.includes('hornet') || m.includes('sting')) {
        return <path d="M50 15 L56 26 L50 35 L44 26 Z" fill={accent} stroke="#000" strokeWidth="1.4" strokeLinejoin="round" />;
    }
    if (m.includes('hawk') || m.includes('falcon') || m.includes('phoenix') || m.includes('eagle')) {
        return <path d="M33 22 Q43 18 50 26 Q57 18 67 22 Q60 28 50 30 Q40 28 33 22 Z" fill={accent} stroke="#000" strokeWidth="1.3" strokeLinejoin="round" />;
    }
    if (m.includes('panther') || m.includes('tiger') || m.includes('lion') || m.includes('jaguar') || m.includes('bobcat') || m.includes('wolf') || m.includes('bear') || m.includes('grizzl')) {
        return (
            <g fill={accent} stroke="#000" strokeWidth="1.2" strokeLinejoin="round">
                <path d="M39 29 L41 18 L46 25 L50 16 L54 25 L59 18 L61 29 Z" />
            </g>
        );
    }
    if (m.includes('ram') || m.includes('bull') || m.includes('bison') || m.includes('mustang') || m.includes('stallion') || m.includes('bulldog')) {
        return (
            <path
                d="M36 21 C36 14 44 14 47 22 L50 26 L53 22 C56 14 64 14 64 21 C64 26 57 27 53 25 L50 31 L47 25 C43 27 36 26 36 21 Z"
                fill={accent}
                stroke="#000"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
        );
    }
    if (m.includes('knight') || m.includes('sentinel') || m.includes('patriot') || m.includes('tech')) {
        return (
            <path
                d="M50 14 L53 21 L61 21 L54.5 26 L57 34 L50 29 L43 34 L45.5 26 L39 21 L47 21 Z"
                fill={accent}
                stroke="#000"
                strokeWidth="1.3"
                strokeLinejoin="round"
            />
        );
    }
    if (m.includes('pixel')) {
        return (
            <g fill={accent} stroke="#000" strokeWidth="1">
                <rect x="42" y="18" width="6" height="6" />
                <rect x="52" y="18" width="6" height="6" />
                <rect x="47" y="23" width="6" height="6" />
            </g>
        );
    }
    return <path d="M50 15 L53 22 L60 22 L54 27 L56 34 L50 29 L44 34 L46 27 L40 22 L47 22 Z" fill={accent} stroke="#000" strokeWidth="1.2" />;
};

export const SchoolCrestLogo: React.FC<SchoolCrestLogoProps> = ({ school, size = 58, className = '' }) => {
    const seed = hashString(school.id || school.name);
    const shapeVariant = seed % 4; // 0: Shield, 1: Diamond, 2: Hex Badge, 3: Crowned Shield
    const splitVariant = (seed >> 2) % 3; // 0: vertical split, 1: diagonal, 2: chevron band

    const primary = school.colors[0] || '#1e3a8a';
    const secondary = school.colors[1] || '#fbbf24';
    const isLightPrimary = getLuminance(primary) > 0.72;
    const isLightSecondary = getLuminance(secondary) > 0.72;
    const outerTrim = isLightSecondary ? '#f8fafc' : secondary;
    const textFill = isLightPrimary && isLightSecondary ? '#0f172a' : '#ffffff';
    const textStroke = textFill === '#ffffff' ? '#09090b' : '#ffffff';
    const glyphColor = isLightSecondary ? '#fde047' : secondary;
    const initials = getSchoolInitials(school.name);
    const clipId = `crest-clip-${(school.id || school.name).replace(/[^a-zA-Z0-9]/g, '')}`;
    const shineId = `crest-shine-${(school.id || school.name).replace(/[^a-zA-Z0-9]/g, '')}`;

    const outerPath =
        shapeVariant === 1
            ? 'M50 5 L92 50 L50 95 L8 50 Z'
            : shapeVariant === 2
                ? 'M50 5 L88 22 L88 64 L50 94 L12 64 L12 22 Z'
                : 'M14 14 Q50 5 86 14 L86 48 Q86 78 50 94 Q14 78 14 48 Z';

    const innerPath =
        shapeVariant === 1
            ? 'M50 13 L83 50 L50 87 L17 50 Z'
            : shapeVariant === 2
                ? 'M50 12 L81 26 L81 60 L50 86 L19 60 L19 26 Z'
                : 'M21 20 Q50 13 79 20 L79 48 Q79 73 50 86 Q21 73 21 48 Z';

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            className={`shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)] select-none ${className}`}
            role="img"
            aria-label={`${school.name} crest logo`}
        >
            <defs>
                <clipPath id={clipId}>
                    <path d={innerPath} />
                </clipPath>
                <linearGradient id={shineId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
                    <stop offset="48%" stopColor="rgba(255,255,255,0.02)" />
                    <stop offset="100%" stopColor="rgba(0,0,0,0.32)" />
                </linearGradient>
            </defs>

            {/* Crown accents for variant 3 */}
            {shapeVariant === 3 && (
                <path
                    d="M34 12 L39 4 L46 10 L50 2 L54 10 L61 4 L66 12 Z"
                    fill={outerTrim}
                    stroke="#09090b"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                />
            )}

            {/* Outer dark outline & metallic rim */}
            <path d={outerPath} fill={outerTrim} stroke="#09090b" strokeWidth="4.5" strokeLinejoin="round" />

            {/* Inner clipped crest field */}
            <g clipPath={`url(#${clipId})`}>
                <rect x="0" y="0" width="100" height="100" fill={primary} />
                {splitVariant === 0 && (
                    <rect x="50" y="0" width="50" height="100" fill={secondary} opacity={0.38} />
                )}
                {splitVariant === 1 && (
                    <polygon points="0,100 100,20 100,100" fill={secondary} opacity={0.42} />
                )}
                {splitVariant === 2 && (
                    <path d="M0 54 L50 74 L100 54 L100 72 L50 92 L0 72 Z" fill={secondary} opacity={0.62} />
                )}
                {/* Diagonal banner sheen */}
                <rect x="0" y="0" width="100" height="100" fill={`url(#${shineId})`} />
            </g>

            {/* Inner crisp border */}
            <path d={innerPath} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeLinejoin="round" />

            {/* Mascot Emblem */}
            {renderMascotGlyph(school.mascot || school.bandName || '', glyphColor)}

            {/* Bold Athletic Monogram */}
            <text
                x="50"
                y="62"
                textAnchor="middle"
                fontFamily="'Oswald', 'Impact', 'Arial Black', sans-serif"
                fontWeight="900"
                fontSize={initials.length > 2 ? '24' : '30'}
                letterSpacing="1.5"
                fill={textFill}
                stroke={textStroke}
                strokeWidth="3.2"
                paintOrder="stroke fill"
            >
                {initials}
            </text>

            {/* Bottom accent bar / prestige dots */}
            <g>
                {school.type === 'College' ? (
                    Array.from({ length: Math.min(3, Math.max(1, school.prestige - 2)) }).map((_, i, arr) => {
                        const spacing = 11;
                        const x = 50 + (i - (arr.length - 1) / 2) * spacing;
                        return <circle key={i} cx={x} cy="75" r="2.6" fill="#fde047" stroke="#000" strokeWidth="1" />;
                    })
                ) : (
                    <path d="M36 74 H64" stroke={outerTrim} strokeWidth="3.2" strokeLinecap="round" />
                )}
            </g>
        </svg>
    );
};
