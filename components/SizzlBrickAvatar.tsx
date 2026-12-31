import React, { useState } from 'react';

export interface SizzlBrickAvatarPreset {
  id: string;
  label: string;
  bg: string;
  ring: string;
  accent: string;
  badgeText: string;
}

export const SIZZLEBRICK_AVATARS: SizzlBrickAvatarPreset[] = [
  { id: 'sb:drum_major', label: 'Drum Major', bg: '#7f1d1d', ring: '#fbbf24', accent: '#fde047', badgeText: 'DM' },
  { id: 'sb:brass_king', label: 'Brass Lead', bg: '#1e3a8a', ring: '#f59e0b', accent: '#93c5fd', badgeText: 'BR' },
  { id: 'sb:snare_ace', label: 'Snare Captain', bg: '#0f172a', ring: '#38bdf8', accent: '#e0f2fe', badgeText: 'SN' },
  { id: 'sb:sousa_titan', label: 'Sousa Thunder', bg: '#312e81', ring: '#a855f7', accent: '#e9d5ff', badgeText: 'TB' },
  { id: 'sb:pixel_brick', label: 'SizzlBrick Dev', bg: '#9a3412', ring: '#fb923c', accent: '#ffedd5', badgeText: 'SB' },
  { id: 'sb:gold_crown', label: 'Dynasty Crown', bg: '#422006', ring: '#eab308', accent: '#fef08a', badgeText: 'HQ' },
  { id: 'sb:vinyl_dj', label: 'Yard Radio DJ', bg: '#134e4a', ring: '#2dd4bf', accent: '#ccfbf1', badgeText: 'FM' },
  { id: 'sb:flag_captain', label: 'Guard Captain', bg: '#701a75', ring: '#f472b6', accent: '#fce7f3', badgeText: 'CG' },
];

export const DEFAULT_AVATAR_ID = SIZZLEBRICK_AVATARS[0].id;

export function getAvatarPreset(photoURL?: string | null): SizzlBrickAvatarPreset | null {
  if (!photoURL) return null;
  return SIZZLEBRICK_AVATARS.find((a) => a.id === photoURL) || null;
}

const renderPresetArtwork = (preset: SizzlBrickAvatarPreset) => {
  switch (preset.id) {
    case 'sb:drum_major':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <path d="M20 12 L44 12 L41 26 L23 26 Z" fill={preset.ring} stroke="#000" strokeWidth="2" />
          <rect x="29" y="4" width="6" height="9" rx="2" fill="#fff" />
          <circle cx="32" cy="36" r="10" fill="#d97706" stroke="#000" strokeWidth="2" />
          <rect x="18" y="46" width="28" height="16" rx="4" fill="#111827" stroke={preset.accent} strokeWidth="2" />
          <line x1="20" y1="50" x2="44" y2="50" stroke={preset.ring} strokeWidth="3" />
        </svg>
      );
    case 'sb:brass_king':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <path d="M12 36 L38 26 L52 16 L52 46 L38 36 Z" fill="#fbbf24" stroke="#000" strokeWidth="2" />
          <rect x="18" y="29" width="16" height="5" fill="#fef08a" stroke="#000" strokeWidth="1.5" />
          <circle cx="24" cy="24" r="3" fill="#fff" />
          <circle cx="30" cy="24" r="3" fill="#fff" />
        </svg>
      );
    case 'sb:snare_ace':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <ellipse cx="32" cy="26" rx="20" ry="7" fill="#f8fafc" stroke="#000" strokeWidth="2" />
          <rect x="12" y="26" width="40" height="18" fill="#cbd5e1" stroke="#000" strokeWidth="2" />
          <ellipse cx="32" cy="44" rx="20" ry="6" fill="#64748b" stroke="#000" strokeWidth="2" />
          <line x1="16" y1="16" x2="48" y2="30" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          <line x1="48" y1="16" x2="16" y2="30" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'sb:sousa_titan':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <circle cx="32" cy="36" r="18" fill="none" stroke="#fbbf24" strokeWidth="7" />
          <circle cx="38" cy="22" r="13" fill="#fde047" stroke="#000" strokeWidth="2" />
          <circle cx="38" cy="22" r="7" fill="#b45309" />
        </svg>
      );
    case 'sb:pixel_brick':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <rect x="10" y="16" width="20" height="12" fill="#ea580c" stroke="#fff" strokeWidth="2" />
          <rect x="34" y="16" width="20" height="12" fill="#f97316" stroke="#fff" strokeWidth="2" />
          <rect x="20" y="30" width="24" height="12" fill="#fb923c" stroke="#fff" strokeWidth="2" />
          <rect x="10" y="44" width="44" height="10" fill="#fbbf24" stroke="#000" strokeWidth="2" />
        </svg>
      );
    case 'sb:gold_crown':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <path d="M12 46 L16 20 L26 32 L32 14 L38 32 L48 20 L52 46 Z" fill="#facc15" stroke="#000" strokeWidth="2" />
          <rect x="12" y="44" width="40" height="7" fill="#ca8a04" stroke="#000" strokeWidth="2" />
          <circle cx="32" cy="14" r="3" fill="#fef08a" />
        </svg>
      );
    case 'sb:vinyl_dj':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <circle cx="32" cy="32" r="22" fill="#0f172a" stroke="#2dd4bf" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="15" fill="none" stroke="#334155" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="7" fill="#14b8a6" />
          <circle cx="32" cy="32" r="2.5" fill="#fff" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full">
          <rect width="64" height="64" fill={preset.bg} />
          <line x1="20" y1="10" x2="20" y2="56" stroke="#e2e8f0" strokeWidth="3" />
          <path d="M22 12 L52 18 L44 32 L52 42 L22 36 Z" fill={preset.ring} stroke="#000" strokeWidth="2" />
        </svg>
      );
  }
};

interface SizzlBrickAvatarProps {
  photoURL?: string | null;
  displayName?: string | null;
  sizeClass?: string;
  borderClass?: string;
  className?: string;
}

export const SizzlBrickAvatar: React.FC<SizzlBrickAvatarProps> = ({
  photoURL,
  displayName,
  sizeClass = 'w-10 h-10',
  borderClass = 'border-2 border-amber-400',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const preset = getAvatarPreset(photoURL);
  const initials = (displayName || 'SB').trim().slice(0, 2).toUpperCase();

  if (preset) {
    return (
      <div
        className={`${sizeClass} ${borderClass} rounded-full overflow-hidden shrink-0 select-none bg-slate-900 ${className}`}
        title={displayName || preset.label}
      >
        {renderPresetArtwork(preset)}
      </div>
    );
  }

  if (photoURL && !imgFailed && (photoURL.startsWith('https://') || photoURL.startsWith('http://') || photoURL.startsWith('data:image/'))) {
    return (
      <div className={`${sizeClass} ${borderClass} rounded-full overflow-hidden shrink-0 bg-slate-900 ${className}`}>
        <img
          src={photoURL}
          alt={displayName || 'SizzlBrick Avatar'}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${borderClass} rounded-full overflow-hidden shrink-0 bg-gradient-to-br from-amber-600 via-orange-600 to-slate-900 flex items-center justify-center font-black text-white text-xs select-none ${className}`}
      title={displayName || 'SizzlBrick Player'}
    >
      {initials}
    </div>
  );
};
