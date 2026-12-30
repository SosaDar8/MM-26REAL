import React from 'react';

export type CareerCutsceneKind =
    | 'home_porch'
    | 'campus_movein'
    | 'dorm_room'
    | 'band_camp_field'
    | 'stadium_lights';

interface DormRoomProps {
    schoolName?: string;
    sectionName?: string;
    primaryColor?: string;
    secondaryColor?: string;
    timeOfDay?: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';
    compactMode?: boolean;
}

export const DormRoomSceneSVG: React.FC<DormRoomProps> = ({
    schoolName = 'University',
    sectionName = 'Sound',
    primaryColor = '#1d4ed8',
    secondaryColor = '#facc15',
    timeOfDay = 'AFTERNOON',
    compactMode = false,
}) => {
    const skyFill =
        timeOfDay === 'MORNING'
            ? '#7dd3fc'
            : timeOfDay === 'EVENING'
                ? '#f97316'
                : timeOfDay === 'NIGHT'
                    ? '#0f172a'
                    : '#38bdf8';

    const wallTop = timeOfDay === 'NIGHT' ? '#1e293b' : '#334155';
    const wallLower = timeOfDay === 'NIGHT' ? '#172030' : '#273549';
    const floorLight = timeOfDay === 'NIGHT' ? '#451a03' : '#78350f';
    const floorDark = timeOfDay === 'NIGHT' ? '#2c1002' : '#5c280a';

    return (
        <svg
            viewBox="0 0 1000 560"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full select-none pointer-events-none"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id="dormWallGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={wallTop} />
                    <stop offset="100%" stopColor={wallLower} />
                </linearGradient>
                <linearGradient id="dormFloorGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={floorLight} />
                    <stop offset="100%" stopColor={floorDark} />
                </linearGradient>
                <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#fde047" stopOpacity="0.48" />
                    <stop offset="100%" stopColor="#fde047" stopOpacity="0" />
                </radialGradient>
                <pattern id="brickDorm" width="44" height="22" patternUnits="userSpaceOnUse">
                    <rect width="44" height="22" fill="none" />
                    <rect x="1" y="1" width="20" height="9" rx="1" fill="#000" fillOpacity="0.14" />
                    <rect x="23" y="1" width="20" height="9" rx="1" fill="#000" fillOpacity="0.1" />
                    <rect x="-10" y="12" width="20" height="9" rx="1" fill="#000" fillOpacity="0.12" />
                    <rect x="12" y="12" width="20" height="9" rx="1" fill="#000" fillOpacity="0.14" />
                    <rect x="34" y="12" width="20" height="9" rx="1" fill="#000" fillOpacity="0.1" />
                </pattern>
            </defs>

            <rect x="0" y="0" width="1000" height="390" fill="url(#dormWallGrad)" />
            <rect x="0" y="0" width="320" height="390" fill="url(#brickDorm)" />
            <rect x="680" y="0" width="320" height="390" fill="url(#brickDorm)" />
            <polygon points="0,0 55,35 55,390 0,430" fill="#1e293b" opacity="0.6" />
            <polygon points="1000,0 945,35 945,390 1000,430" fill="#1e293b" opacity="0.6" />

            <rect x="0" y="292" width="1000" height="98" fill="#1e293b" opacity="0.45" />
            <rect x="0" y="290" width="1000" height="7" fill="#475569" />
            <rect x="0" y="382" width="1000" height="10" fill="#0f172a" />

            <rect x="0" y="390" width="1000" height="170" fill="url(#dormFloorGrad)" />
            {[412, 438, 468, 502, 538].map((y) => (
                <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="#2c1002" strokeWidth="2" opacity="0.55" />
            ))}
            {[110, 260, 410, 560, 720, 880].map((x, idx) => (
                <line
                    key={x}
                    x1={x}
                    y1={390 + (idx % 2) * 22}
                    x2={x - 35}
                    y2={560}
                    stroke="#2c1002"
                    strokeWidth="2"
                    opacity="0.35"
                />
            ))}

            {/* Window Looking Over Campus */}
            <g transform="translate(382, 54)">
                <rect x="-8" y="-8" width="252" height="180" rx="4" fill="#1e1b4b" stroke="#0f172a" strokeWidth="4" />
                <rect x="0" y="0" width="236" height="164" fill={skyFill} />
                {timeOfDay === 'NIGHT' ? (
                    <>
                        <circle cx="190" cy="36" r="14" fill="#fef08a" />
                        <circle cx="195" cy="33" r="11" fill={skyFill} />
                        {[24, 58, 92, 130, 160, 212].map((sx, idx) => (
                            <circle key={sx} cx={sx} cy={22 + (idx % 3) * 16} r="1.8" fill="#ffffff" opacity="0.85" />
                        ))}
                    </>
                ) : (
                    <>
                        <circle cx="186" cy="38" r="18" fill="#fde047" opacity="0.9" />
                        <ellipse cx="64" cy="40" rx="28" ry="10" fill="#ffffff" opacity="0.75" />
                        <ellipse cx="122" cy="28" rx="22" ry="8" fill="#ffffff" opacity="0.6" />
                    </>
                )}
                <path d="M 0 164 L 0 112 L 48 112 L 48 92 L 74 72 L 100 92 L 100 118 L 154 118 L 154 96 L 202 96 L 202 122 L 236 122 L 236 164 Z" fill="#1e293b" opacity="0.82" />
                <rect x="68" y="88" width="12" height="14" rx="6" fill="#fde047" opacity="0.75" />
                <rect x="166" y="108" width="10" height="14" fill="#fde047" opacity="0.55" />
                <rect x="182" y="108" width="10" height="14" fill="#fde047" opacity="0.55" />
                <line x1="118" y1="0" x2="118" y2="164" stroke="#f8fafc" strokeWidth="5" />
                <line x1="0" y1="82" x2="236" y2="82" stroke="#f8fafc" strokeWidth="5" />
                <rect x="-14" y="164" width="264" height="12" rx="3" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
                <path d="M -12 -10 L 34 -10 L 22 164 L -12 164 Z" fill={primaryColor} stroke="#0f172a" strokeWidth="2" />
                <path d="M 214 -10 L 248 -10 L 248 164 L 224 164 Z" fill={primaryColor} stroke="#0f172a" strokeWidth="2" />
                <rect x="-20" y="-16" width="276" height="8" rx="4" fill="#94a3b8" stroke="#0f172a" strokeWidth="2" />
            </g>

            {/* Fairy String Lights */}
            <path d="M 35 28 Q 220 74 375 34 Q 505 70 635 34 Q 795 74 965 28" fill="none" stroke="#1e293b" strokeWidth="2.5" />
            {[75, 145, 220, 295, 420, 500, 580, 705, 785, 865, 935].map((lx, i) => {
                const ly = 36 + (i % 3 === 1 ? 19 : i % 3 === 2 ? 12 : 6);
                return (
                    <g key={lx}>
                        <circle cx={lx} cy={ly} r="9" fill="#fde047" opacity="0.24" />
                        <circle cx={lx} cy={ly} r="3.8" fill="#fef08a" stroke="#ca8a04" strokeWidth="1" />
                    </g>
                );
            })}

            {/* Framed Section Pride Poster */}
            <g transform="translate(88, 66) rotate(-2)">
                <rect x="0" y="0" width="112" height="148" rx="3" fill="#0f172a" stroke={secondaryColor} strokeWidth="4" />
                <rect x="8" y="8" width="96" height="106" fill={primaryColor} />
                <circle cx="56" cy="56" r="30" fill={secondaryColor} opacity="0.25" />
                <polygon points="56,28 62,48 82,48 66,60 72,80 56,68 40,80 46,60 30,48 50,48" fill={secondaryColor} />
                <rect x="8" y="116" width="96" height="24" fill="#020617" />
                <text x="56" y="132" textAnchor="middle" fill="#fde047" fontSize="11" fontWeight="900">
                    {sectionName.slice(0, 12).toUpperCase()}
                </text>
            </g>

            {/* School Pennant Banner */}
            <g transform="translate(220, 82) rotate(3)">
                <polygon points="0,0 132,20 0,40" fill={primaryColor} stroke="#f8fafc" strokeWidth="3" />
                <polygon points="0,0 20,6 20,34 0,40" fill={secondaryColor} />
                <text x="58" y="24" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="900">
                    {schoolName.slice(0, 10).toUpperCase()}
                </text>
            </g>

            {/* Corkboard + Music Notes */}
            <g transform="translate(220, 146)">
                <rect x="0" y="0" width="128" height="82" rx="4" fill="#92400e" stroke="#451a03" strokeWidth="4" />
                <rect x="6" y="6" width="116" height="70" fill="#d97706" opacity="0.72" />
                <rect x="14" y="14" width="44" height="52" fill="#f8fafc" transform="rotate(-4 36 40)" />
                <line x1="20" y1="24" x2="50" y2="22" stroke="#1e293b" strokeWidth="2" />
                <line x1="20" y1="33" x2="50" y2="31" stroke="#1e293b" strokeWidth="2" />
                <line x1="20" y1="42" x2="46" y2="40" stroke="#1e293b" strokeWidth="2" />
                <circle cx="35" cy="17" r="3" fill="#ef4444" />
                <rect x="68" y="16" width="46" height="36" fill="#fef08a" transform="rotate(3 90 34)" />
                <circle cx="91" cy="20" r="3" fill="#3b82f6" />
            </g>

            {/* Wall Shelf (Trophy, Textbooks, Metronome) */}
            <g transform="translate(664, 146)">
                <rect x="0" y="42" width="150" height="10" rx="2" fill="#78350f" stroke="#2c1002" strokeWidth="2" />
                <rect x="16" y="52" width="10" height="14" fill="#451a03" />
                <rect x="124" y="52" width="10" height="14" fill="#451a03" />
                <rect x="12" y="10" width="14" height="32" fill="#ef4444" stroke="#0f172a" strokeWidth="1.5" />
                <rect x="27" y="14" width="12" height="28" fill="#3b82f6" stroke="#0f172a" strokeWidth="1.5" />
                <rect x="40" y="8" width="15" height="34" fill="#10b981" stroke="#0f172a" strokeWidth="1.5" />
                <polygon points="74,42 84,12 96,12 106,42" fill="#92400e" stroke="#0f172a" strokeWidth="1.5" />
                <line x1="90" y1="38" x2="97" y2="18" stroke="#fde047" strokeWidth="2" />
                <path d="M 118 16 L 138 16 L 135 30 L 121 30 Z" fill="#facc15" stroke="#0f172a" strokeWidth="1.5" />
                <rect x="126" y="30" width="4" height="8" fill="#facc15" />
                <rect x="120" y="37" width="16" height="5" fill="#78350f" />
            </g>

            {/* Oak Wardrobe Closet + Hatbox */}
            <g transform="translate(838, 134)">
                <rect x="18" y="-24" width="68" height="24" rx="4" fill={primaryColor} stroke="#0f172a" strokeWidth="2.5" />
                <rect x="15" y="-27" width="74" height="7" rx="2" fill={secondaryColor} stroke="#0f172a" strokeWidth="2" />
                <rect x="0" y="0" width="112" height="260" rx="4" fill="#78350f" stroke="#2c1002" strokeWidth="3.5" />
                <rect x="8" y="10" width="46" height="238" rx="2" fill="#92400e" stroke="#451a03" strokeWidth="2" />
                <rect x="58" y="10" width="46" height="238" rx="2" fill="#92400e" stroke="#451a03" strokeWidth="2" />
                <circle cx="48" cy="130" r="4" fill="#facc15" stroke="#0f172a" strokeWidth="1" />
                <circle cx="64" cy="130" r="4" fill="#facc15" stroke="#0f172a" strokeWidth="1" />
                <rect x="66" y="28" width="30" height="76" rx="2" fill="#bae6fd" opacity="0.4" stroke="#f8fafc" strokeWidth="1.5" />
            </g>

            {/* Study Desk + Laptop + Banker's Lamp + Swivel Chair */}
            <g transform="translate(68, 286)">
                <circle cx="34" cy="-24" r="65" fill="url(#lampGlow)" />
                <rect x="0" y="28" width="214" height="14" rx="3" fill="#92400e" stroke="#2c1002" strokeWidth="2.5" />
                <rect x="10" y="42" width="14" height="84" fill="#5c280a" stroke="#2c1002" strokeWidth="2" />
                <rect x="148" y="42" width="56" height="84" fill="#78350f" stroke="#2c1002" strokeWidth="2" />
                <rect x="155" y="48" width="42" height="20" fill="#92400e" stroke="#2c1002" strokeWidth="1.5" />
                <rect x="155" y="74" width="42" height="20" fill="#92400e" stroke="#2c1002" strokeWidth="1.5" />
                <circle cx="176" cy="58" r="2.5" fill="#fde047" />
                <circle cx="176" cy="84" r="2.5" fill="#fde047" />

                <rect x="20" y="22" width="26" height="6" rx="2" fill="#0f172a" />
                <path d="M 32 22 L 32 -8 L 46 -18" fill="none" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
                <polygon points="34,-26 60,-26 66,-10 28,-10" fill="#facc15" stroke="#0f172a" strokeWidth="2" />

                <rect x="78" y="-12" width="66" height="40" rx="3" fill="#0f172a" stroke="#475569" strokeWidth="2" />
                <rect x="83" y="-7" width="56" height="30" fill="#1e3a8a" />
                <rect x="87" y="-2" width="26" height="6" fill="#60a5fa" opacity="0.8" />
                <rect x="87" y="7" width="42" height="4" fill="#93c5fd" opacity="0.6" />
                <polygon points="74,28 148,28 156,34 66,34" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" />

                <rect x="164" y="-18" width="34" height="46" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
                <circle cx="181" cy="-3" r="6" fill="#475569" />
                <circle cx="181" cy="14" r="9" fill="#0f172a" stroke="#facc15" strokeWidth="1.5" />

                <g transform="translate(88, 44)">
                    <rect x="0" y="0" width="48" height="42" rx="8" fill={primaryColor} stroke="#0f172a" strokeWidth="2" />
                    <rect x="-4" y="42" width="56" height="12" rx="4" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
                    <rect x="20" y="54" width="8" height="24" fill="#475569" />
                    <line x1="6" y1="80" x2="42" y2="80" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
                </g>
            </g>

            <ellipse cx="500" cy="468" rx="210" ry="52" fill={primaryColor} stroke={secondaryColor} strokeWidth="5" opacity="0.92" />
            <ellipse cx="500" cy="468" rx="176" ry="38" fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="8 6" opacity="0.55" />

            {!compactMode && (
                <>
                    <g transform="translate(658, 306)">
                        <rect x="0" y="0" width="86" height="114" rx="6" fill="#e2e8f0" stroke="#0f172a" strokeWidth="3" />
                        <line x1="4" y1="36" x2="82" y2="36" stroke="#94a3b8" strokeWidth="2.5" />
                        <rect x="10" y="14" width="6" height="14" rx="2" fill="#475569" />
                        <rect x="10" y="50" width="6" height="26" rx="2" fill="#475569" />
                        <rect x="24" y="10" width="38" height="18" rx="2" fill={primaryColor} />
                        <text x="43" y="23" textAnchor="middle" fill="#fde047" fontSize="9" fontWeight="900">COOL</text>
                    </g>

                    <g transform="translate(758, 312)">
                        <rect x="0" y="-12" width="194" height="58" rx="6" fill="#451a03" stroke="#0f172a" strokeWidth="3" />
                        <rect x="6" y="26" width="182" height="72" rx="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="3" />
                        <rect x="18" y="10" width="58" height="28" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
                        <rect x="52" y="34" width="136" height="62" rx="5" fill={primaryColor} stroke="#0f172a" strokeWidth="2" />
                        <rect x="52" y="34" width="136" height="14" rx="3" fill={secondaryColor} />
                        <rect x="4" y="96" width="14" height="24" fill="#451a03" stroke="#0f172a" strokeWidth="2" />
                        <rect x="176" y="96" width="14" height="24" fill="#451a03" stroke="#0f172a" strokeWidth="2" />
                    </g>
                </>
            )}
        </svg>
    );
};

interface CareerCutsceneBackdropProps {
    scene: CareerCutsceneKind;
    primaryColor?: string;
    secondaryColor?: string;
    schoolName?: string;
    sectionName?: string;
}

export const CareerCutsceneBackdrop: React.FC<CareerCutsceneBackdropProps> = ({
    scene,
    primaryColor = '#1d4ed8',
    secondaryColor = '#facc15',
    schoolName = 'University',
    sectionName = 'Brass',
}) => {
    if (scene === 'dorm_room') {
        return (
            <DormRoomSceneSVG
                schoolName={schoolName}
                sectionName={sectionName}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                timeOfDay="AFTERNOON"
                compactMode={false}
            />
        );
    }

    if (scene === 'home_porch') {
        return (
            <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                <defs>
                    <linearGradient id="morningSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="60%" stopColor="#bae6fd" />
                        <stop offset="100%" stopColor="#fde68a" />
                    </linearGradient>
                </defs>
                <rect width="1000" height="560" fill="url(#morningSky)" />
                <circle cx="825" cy="95" r="46" fill="#fef08a" opacity="0.95" />
                <circle cx="825" cy="95" r="70" fill="#fef08a" opacity="0.25" />
                <ellipse cx="195" cy="86" rx="68" ry="20" fill="#ffffff" opacity="0.82" />
                <ellipse cx="520" cy="68" rx="54" ry="16" fill="#ffffff" opacity="0.72" />

                <path d="M 0 365 Q 60 285 135 335 Q 200 265 280 335 Q 350 280 420 345 L 420 400 L 0 400 Z" fill="#166534" />
                <path d="M 650 350 Q 740 270 830 330 Q 920 260 1000 325 L 1000 400 L 650 400 Z" fill="#15803d" />

                <g transform="translate(80, 95)">
                    <polygon points="0,108 245,8 490,108" fill="#451a03" stroke="#1e293b" strokeWidth="4" />
                    <rect x="345" y="18" width="38" height="62" fill="#7f1d1d" stroke="#1e293b" strokeWidth="3" />
                    <rect x="28" y="108" width="434" height="224" fill="#991b1b" stroke="#450a0a" strokeWidth="4" />
                    {[72, 336].map((wx) => (
                        <g key={wx} transform={`translate(${wx}, 128)`}>
                            <rect width="74" height="68" fill="#e0f2fe" stroke="#ffffff" strokeWidth="4" />
                            <line x1="37" y1="0" x2="37" y2="68" stroke="#ffffff" strokeWidth="3" />
                            <line x1="0" y1="34" x2="74" y2="34" stroke="#ffffff" strokeWidth="3" />
                        </g>
                    ))}
                    <rect x="196" y="212" width="94" height="120" fill="#3b0764" stroke="#ffffff" strokeWidth="4" />
                    <rect x="212" y="228" width="62" height="44" fill="#bae6fd" />
                    <circle cx="276" cy="274" r="4" fill="#facc15" />
                    <rect x="172" y="232" width="14" height="22" rx="2" fill="#fde047" stroke="#0f172a" strokeWidth="2" />
                    <polygon points="10,192 245,148 480,192" fill="#f8fafc" stroke="#334155" strokeWidth="3" />
                    <rect x="52" y="192" width="18" height="140" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
                    <rect x="160" y="192" width="16" height="140" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
                    <rect x="312" y="192" width="16" height="140" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
                    <rect x="420" y="192" width="18" height="140" fill="#f8fafc" stroke="#64748b" strokeWidth="2" />
                    <rect x="38" y="330" width="414" height="22" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
                </g>

                <rect x="0" y="425" width="1000" height="135" fill="#16a34a" />
                <polygon points="560,425 990,425 1000,560 475,560" fill="#475569" stroke="#334155" strokeWidth="3" />
                <polygon points="275,425 365,425 410,560 230,560" fill="#cbd5e1" />

                <g transform="translate(615, 290)">
                    <polygon points="14,52 -24,6 10,-6 44,44" fill="#1e3a8a" stroke="#0f172a" strokeWidth="3" />
                    <path d="M 18 52 L 54 14 L 195 14 L 245 52 L 285 62 L 285 108 L 12 108 Z" fill="#1d4ed8" stroke="#0f172a" strokeWidth="3" />
                    <polygon points="62,22 122,22 122,50 42,50" fill="#bae6fd" stroke="#0f172a" strokeWidth="2" />
                    <polygon points="130,22 188,22 222,50 130,50" fill="#bae6fd" stroke="#0f172a" strokeWidth="2" />
                    <rect x="16" y="34" width="38" height="28" rx="3" fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
                    <rect x="44" y="28" width="44" height="22" rx="4" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
                    <circle cx="72" cy="108" r="24" fill="#0f172a" stroke="#475569" strokeWidth="4" />
                    <circle cx="72" cy="108" r="11" fill="#cbd5e1" />
                    <circle cx="232" cy="108" r="24" fill="#0f172a" stroke="#475569" strokeWidth="4" />
                    <circle cx="232" cy="108" r="11" fill="#cbd5e1" />
                </g>
            </svg>
        );
    }

    if (scene === 'campus_movein') {
        return (
            <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                <defs>
                    <linearGradient id="quadSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0284c7" />
                        <stop offset="100%" stopColor="#bae6fd" />
                    </linearGradient>
                </defs>
                <rect width="1000" height="560" fill="url(#quadSky)" />
                <ellipse cx="180" cy="85" rx="70" ry="22" fill="#ffffff" opacity="0.8" />
                <ellipse cx="810" cy="70" rx="85" ry="24" fill="#ffffff" opacity="0.75" />

                <g transform="translate(260, 72)">
                    <rect x="195" y="-22" width="90" height="190" fill="#7f1d1d" stroke="#450a0a" strokeWidth="3" />
                    <polygon points="186,-22 240,-70 294,-22" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
                    <circle cx="240" cy="36" r="24" fill="#fef3c7" stroke="#0f172a" strokeWidth="3" />
                    <line x1="240" y1="36" x2="240" y2="20" stroke="#0f172a" strokeWidth="3" />
                    <line x1="240" y1="36" x2="253" y2="40" stroke="#0f172a" strokeWidth="2.5" />
                    <rect x="0" y="96" width="480" height="190" fill="#991b1b" stroke="#450a0a" strokeWidth="3" />
                    <polygon points="-14,96 240,56 494,96" fill="#1e293b" />
                    {[30, 96, 162, 310, 376, 442].map((wx) => (
                        <rect key={wx} x={wx} y="124" width="32" height="52" rx="16" fill="#bae6fd" stroke="#ffffff" strokeWidth="3" />
                    ))}
                    <rect x="206" y="182" width="68" height="104" rx="34" fill="#1e293b" stroke="#facc15" strokeWidth="4" />
                </g>

                <rect x="0" y="356" width="1000" height="204" fill="#15803d" />
                <polygon points="415,356 585,356 760,560 240,560" fill="#d6d3d1" stroke="#78716c" strokeWidth="3" />

                <rect x="140" y="198" width="18" height="192" fill="#1e293b" />
                <rect x="842" y="198" width="18" height="192" fill="#1e293b" />
                <rect x="135" y="190" width="730" height="46" rx="6" fill={primaryColor} stroke={secondaryColor} strokeWidth="4" />
                <text x="500" y="220" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900" letterSpacing="4">
                    WELCOME TO {schoolName.toUpperCase()}
                </text>

                {[90, 910].map((tx) => (
                    <g key={tx} transform={`translate(${tx}, 210)`}>
                        <rect x="-12" y="60" width="24" height="115" fill="#78350f" stroke="#451a03" strokeWidth="2" />
                        <circle cx="0" cy="40" r="64" fill="#166534" />
                        <circle cx="-34" cy="60" r="44" fill="#14532d" />
                        <circle cx="36" cy="58" r="46" fill="#15803d" />
                    </g>
                ))}

                <g transform="translate(720, 366)">
                    <rect x="0" y="34" width="96" height="44" rx="4" fill="#f59e0b" stroke="#0f172a" strokeWidth="3" />
                    <rect x="10" y="6" width="38" height="28" fill="#3b82f6" stroke="#0f172a" strokeWidth="2" />
                    <rect x="52" y="12" width="34" height="22" fill="#ef4444" stroke="#0f172a" strokeWidth="2" />
                    <path d="M 96 76 L 112 20 L 122 20" fill="none" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
                    <circle cx="18" cy="84" r="10" fill="#0f172a" />
                    <circle cx="78" cy="84" r="10" fill="#0f172a" />
                </g>
            </svg>
        );
    }

    if (scene === 'stadium_lights') {
        return (
            <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                <defs>
                    <linearGradient id="twilightSky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#090d1f" />
                        <stop offset="55%" stopColor="#1e1b4b" />
                        <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                    <radialGradient id="towerGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.85" />
                        <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
                    </radialGradient>
                </defs>
                <rect width="1000" height="560" fill="url(#twilightSky)" />

                {[180, 390, 610, 820].map((fx) => (
                    <g key={fx}>
                        <circle cx={fx} cy="92" r="95" fill="url(#towerGlow)" />
                        <polygon points={`${fx - 38},95 ${fx + 38},95 ${fx + 140},410 ${fx - 140},410`} fill="#fef08a" opacity="0.1" />
                        <rect x={fx - 6} y="92" width="12" height="190" fill="#475569" />
                        <rect x={fx - 40} y="66" width="80" height="32" rx="4" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
                        {[-24, -8, 8, 24].map((bx) => (
                            <circle key={bx} cx={fx + bx} cy="82" r="6" fill="#ffffff" />
                        ))}
                    </g>
                ))}

                <path d="M 0 365 L 0 218 L 1000 218 L 1000 365 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
                {[70, 195, 320, 445, 570, 695, 820, 945].map((ax) => (
                    <rect key={ax} x={ax - 35} y="246" width="70" height="90" rx="35" fill="#0f172a" opacity="0.65" />
                ))}
                <rect x="415" y="135" width="170" height="72" rx="4" fill="#020617" stroke={secondaryColor} strokeWidth="4" />
                <text x="500" y="168" textAnchor="middle" fill={secondaryColor} fontSize="14" fontWeight="900">
                    {schoolName.slice(0, 14).toUpperCase()}
                </text>
                <text x="500" y="190" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="900">
                    NIGHT SHOWDOWN
                </text>

                <rect x="0" y="365" width="1000" height="195" fill="#15803d" />
                <line x1="0" y1="365" x2="1000" y2="365" stroke="#ffffff" strokeWidth="4" />
                {[120, 260, 400, 500, 600, 740, 880].map((yl) => (
                    <line key={yl} x1={yl} y1="365" x2={500 + (yl - 500) * 1.38} y2="560" stroke="#ffffff" strokeWidth="3" opacity="0.72" />
                ))}
                <ellipse cx="500" cy="458" rx="68" ry="26" fill={primaryColor} stroke={secondaryColor} strokeWidth="4" opacity="0.88" />
            </svg>
        );
    }

    return (
        <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            <defs>
                <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1d4ed8" />
                    <stop offset="55%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#fed7aa" />
                </linearGradient>
            </defs>
            <rect width="1000" height="560" fill="url(#dawnSky)" />
            <circle cx="500" cy="272" r="56" fill="#fde047" />
            <circle cx="500" cy="272" r="90" fill="#fde047" opacity="0.22" />

            <rect x="65" y="218" width="240" height="92" fill="#475569" stroke="#1e293b" strokeWidth="3" />
            {[236, 256, 276, 296].map((by) => (
                <line key={by} x1="65" y1={by} x2="305" y2={by} stroke="#94a3b8" strokeWidth="4" />
            ))}
            <g transform="translate(760, 155)">
                <rect x="18" y="34" width="66" height="122" fill="none" stroke="#94a3b8" strokeWidth="4" />
                <line x1="18" y1="34" x2="84" y2="156" stroke="#94a3b8" strokeWidth="2.5" />
                <line x1="84" y1="34" x2="18" y2="156" stroke="#94a3b8" strokeWidth="2.5" />
                <rect x="8" y="24" width="86" height="12" fill={primaryColor} stroke="#0f172a" strokeWidth="2" />
            </g>

            <rect x="0" y="310" width="1000" height="250" fill="#16a34a" />
            {[0, 355, 420, 500].map((y, idx) => (
                <rect key={y} x="0" y={310 + idx * 62} width="1000" height="31" fill="#15803d" opacity="0.45" />
            ))}
            {[100, 220, 360, 500, 640, 780, 900].map((yl) => (
                <line key={yl} x1={yl} y1="310" x2={500 + (yl - 500) * 1.45} y2="560" stroke="#ffffff" strokeWidth="3" opacity="0.7" />
            ))}

            {[230, 385, 615, 770].map((cx) => (
                <polygon key={cx} points={`${cx},346 ${cx - 10},372 ${cx + 10},372`} fill="#f97316" stroke="#0f172a" strokeWidth="2" />
            ))}
            <g transform="translate(88, 355)">
                <rect x="0" y="24" width="66" height="26" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
                <rect x="14" y="-12" width="38" height="36" rx="4" fill="#ea580c" stroke="#0f172a" strokeWidth="2" />
                <rect x="12" y="-16" width="42" height="8" rx="2" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            </g>
        </svg>
    );
};

export const BoardroomSceneSVG: React.FC<{
    schoolName?: string;
    primaryColor?: string;
    secondaryColor?: string;
    evening?: boolean;
}> = ({ schoolName = 'University', primaryColor = '#1d4ed8', secondaryColor = '#facc15', evening = false }) => (
    <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <defs>
            <linearGradient id="boardWall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={evening ? '#0f172a' : '#2e1a10'} />
                <stop offset="100%" stopColor={evening ? '#1e293b' : '#1b0f09'} />
            </linearGradient>
            <linearGradient id="boardTable" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#78350f" />
                <stop offset="100%" stopColor="#451a03" />
            </linearGradient>
        </defs>
        <rect width="1000" height="560" fill="url(#boardWall)" />
        {[38, 820].map((px) => (
            <rect key={px} x={px} y="34" width="142" height="270" rx="4" fill="none" stroke="#92400e" strokeWidth="4" opacity="0.5" />
        ))}
        <g transform="translate(260, 40)">
            <rect x="-10" y="-10" width="500" height="230" rx="4" fill="#0f172a" stroke="#78350f" strokeWidth="8" />
            <rect width="480" height="210" fill={evening ? '#0f172a' : '#7dd3fc'} />
            {evening ? (
                <>
                    <circle cx="405" cy="44" r="18" fill="#fef08a" />
                    {[60, 120, 210, 300, 355].map((sx, idx) => (
                        <circle key={sx} cx={sx} cy={28 + (idx % 3) * 18} r="2" fill="#fff" opacity="0.8" />
                    ))}
                </>
            ) : (
                <ellipse cx="140" cy="44" rx="54" ry="18" fill="#ffffff" opacity="0.8" />
            )}
            <path d="M 0 210 L 0 142 L 74 142 L 74 115 L 116 86 L 158 115 L 158 152 L 265 152 L 265 110 L 348 110 L 348 145 L 480 145 L 480 210 Z" fill="#1e293b" opacity="0.85" />
            <line x1="160" y1="0" x2="160" y2="210" stroke="#e2e8f0" strokeWidth="4" />
            <line x1="320" y1="0" x2="320" y2="210" stroke="#e2e8f0" strokeWidth="4" />
            <line x1="0" y1="105" x2="480" y2="105" stroke="#e2e8f0" strokeWidth="4" />
            <path d="M -10 -10 L 58 -10 L 38 214 L -10 214 Z" fill={primaryColor} stroke="#0f172a" strokeWidth="2" />
            <path d="M 422 -10 L 490 -10 L 490 214 L 442 214 Z" fill={primaryColor} stroke="#0f172a" strokeWidth="2" />
        </g>

        <g transform="translate(500, 146)">
            <circle cx="0" cy="0" r="46" fill="#0f172a" stroke={secondaryColor} strokeWidth="5" />
            <circle cx="0" cy="0" r="36" fill={primaryColor} />
            <polygon points="0,-24 7,-6 25,-6 11,5 16,23 0,12 -16,23 -11,5 -25,-6 -7,-6" fill={secondaryColor} />
            <text x="0" y="34" textAnchor="middle" fill="#ffffff" fontSize="8" fontWeight="900">
                {schoolName.slice(0, 10).toUpperCase()}
            </text>
        </g>

        {[178, 822].map((sx) => (
            <g key={sx} transform={`translate(${sx}, 140)`}>
                <circle cx="0" cy="0" r="48" fill="#fde047" opacity="0.16" />
                <polygon points="-14,-14 14,-14 20,10 -20,10" fill="#fef08a" stroke="#ca8a04" strokeWidth="2" />
                <rect x="-4" y="10" width="8" height="24" fill="#ca8a04" />
            </g>
        ))}

        <polygon points="40,344 960,344 1000,560 0,560" fill="url(#boardTable)" stroke="#2c1002" strokeWidth="5" />
        <line x1="45" y1="354" x2="955" y2="354" stroke="#b45309" strokeWidth="3" opacity="0.55" />

        {[210, 415, 620, 810].map((mx) => (
            <g key={mx} transform={`translate(${mx}, 362)`}>
                <rect x="-14" y="12" width="28" height="10" rx="2" fill="#0f172a" />
                <path d="M 0 12 L 0 -18 L 8 -26" fill="none" stroke="#64748b" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="10" cy="-28" r="5" fill="#94a3b8" />
                <rect x="-34" y="24" width="68" height="32" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            </g>
        ))}
        <g transform="translate(500, 392)">
            <rect x="-26" y="-4" width="52" height="10" rx="3" fill="#b45309" stroke="#2c1002" strokeWidth="2" />
            <rect x="-18" y="-14" width="16" height="22" rx="3" fill="#78350f" stroke="#2c1002" strokeWidth="2" />
        </g>
    </svg>
);

export const DirectorCampusWalkSVG: React.FC<{
    scrollOffset: number;
    schoolName?: string;
    primaryColor?: string;
    secondaryColor?: string;
}> = ({ scrollOffset, schoolName = 'University', primaryColor = '#1d4ed8', secondaryColor = '#facc15' }) => {
    const buildingOffset = (scrollOffset * 0.45) % 420;
    const treeOffset = (scrollOffset * 0.9) % 280;

    return (
        <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            <defs>
                <linearGradient id="walkSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0284c7" />
                    <stop offset="100%" stopColor="#bae6fd" />
                </linearGradient>
            </defs>
            <rect width="1000" height="560" fill="url(#walkSky)" />
            <circle cx="840" cy="82" r="38" fill="#fef08a" />

            <g transform={`translate(${-buildingOffset}, 0)`}>
                {[0, 420, 840, 1260].map((bx) => (
                    <g key={bx} transform={`translate(${bx}, 115)`}>
                        <rect x="0" y="34" width="330" height="236" fill="#7f1d1d" stroke="#450a0a" strokeWidth="3" />
                        <polygon points="-14,34 165,-16 344,34" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
                        <rect x="92" y="-38" width="146" height="24" rx="2" fill={primaryColor} stroke={secondaryColor} strokeWidth="2" />
                        <text x="165" y="-22" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">
                            {schoolName.slice(0, 14).toUpperCase()}
                        </text>
                        {[26, 94, 196, 264].map((wx) => (
                            <rect key={wx} x={wx} y="64" width="36" height="60" rx="4" fill="#bae6fd" stroke="#f8fafc" strokeWidth="3" />
                        ))}
                        <rect x="132" y="156" width="66" height="114" rx="33" fill="#1e293b" stroke="#facc15" strokeWidth="3" />
                    </g>
                ))}
            </g>

            <rect x="0" y="380" width="1000" height="180" fill="#15803d" />
            <rect x="0" y="420" width="1000" height="84" fill="#cbd5e1" stroke="#64748b" strokeWidth="3" />

            <g transform={`translate(${-treeOffset}, 0)`}>
                {[80, 360, 640, 920, 1200].map((tx) => (
                    <g key={tx} transform={`translate(${tx}, 235)`}>
                        <rect x="-10" y="70" width="20" height="96" fill="#78350f" />
                        <circle cx="0" cy="48" r="54" fill="#166534" />
                        <circle cx="-26" cy="64" r="36" fill="#14532d" />
                        <rect x="115" y="42" width="7" height="145" fill="#0f172a" />
                        <circle cx="118.5" cy="36" r="12" fill="#fef08a" stroke="#0f172a" strokeWidth="2" />
                    </g>
                ))}
            </g>
        </svg>
    );
};

export const BandHallEntranceSVG: React.FC<{
    schoolName?: string;
    primaryColor?: string;
    secondaryColor?: string;
}> = ({ schoolName = 'University', primaryColor = '#1d4ed8', secondaryColor = '#facc15' }) => (
    <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <defs>
            <pattern id="hallBricks" width="48" height="24" patternUnits="userSpaceOnUse">
                <rect width="48" height="24" fill="#334155" />
                <rect x="2" y="2" width="20" height="9" fill="#1e293b" />
                <rect x="26" y="2" width="20" height="9" fill="#1e293b" />
                <rect x="-10" y="13" width="20" height="9" fill="#1e293b" />
                <rect x="14" y="13" width="20" height="9" fill="#1e293b" />
                <rect x="38" y="13" width="20" height="9" fill="#1e293b" />
            </pattern>
        </defs>
        <rect width="1000" height="560" fill="url(#hallBricks)" />
        <rect x="255" y="54" width="490" height="422" fill="#1e293b" stroke="#0f172a" strokeWidth="6" />
        <rect x="230" y="34" width="540" height="54" rx="4" fill={primaryColor} stroke={secondaryColor} strokeWidth="5" />
        <text x="500" y="68" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="900" letterSpacing="5">
            {schoolName.slice(0, 12).toUpperCase()} BAND HALL
        </text>
        {[200, 800].map((lx) => (
            <g key={lx} transform={`translate(${lx}, 168)`}>
                <circle cx="0" cy="0" r="56" fill="#fde047" opacity="0.22" />
                <rect x="-12" y="-16" width="24" height="32" rx="4" fill="#fef08a" stroke="#ca8a04" strokeWidth="3" />
            </g>
        ))}
        <rect x="330" y="114" width="166" height="330" fill="#475569" stroke="#0f172a" strokeWidth="4" />
        <rect x="504" y="114" width="166" height="330" fill="#475569" stroke="#0f172a" strokeWidth="4" />
        <rect x="354" y="142" width="118" height="128" fill="#bae6fd" opacity="0.35" stroke="#cbd5e1" strokeWidth="3" />
        <rect x="528" y="142" width="118" height="128" fill="#bae6fd" opacity="0.35" stroke="#cbd5e1" strokeWidth="3" />
        <rect x="478" y="268" width="10" height="44" rx="3" fill={secondaryColor} />
        <rect x="512" y="268" width="10" height="44" rx="3" fill={secondaryColor} />
        <rect x="0" y="444" width="1000" height="116" fill="#475569" stroke="#1e293b" strokeWidth="4" />
        <rect x="240" y="444" width="520" height="22" fill="#94a3b8" />
        <rect x="210" y="466" width="580" height="24" fill="#64748b" />
    </svg>
);

export const StadiumTunnelSceneSVG: React.FC<{
    primaryColor?: string;
    secondaryColor?: string;
}> = ({ primaryColor = '#1d4ed8', secondaryColor = '#facc15' }) => (
    <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <defs>
            <linearGradient id="tunnelCeiling" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#09090b" />
                <stop offset="65%" stopColor="#27272a" />
                <stop offset="100%" stopColor="#fef9c3" />
            </linearGradient>
        </defs>
        <rect width="1000" height="560" fill="url(#tunnelCeiling)" />
        <polygon points="735,96 1000,32 1000,458 735,382" fill="#fef08a" opacity="0.28" />
        <polygon points="785,124 965,86 965,375 785,352" fill="#86efac" opacity="0.72" />
        {[120, 270, 420, 560, 685].map((x, i) => {
            const top = 30 + i * 24;
            const bot = 470 - i * 24;
            return (
                <path key={x} d={`M ${x} ${top} L ${x + 28} ${top + 6} L ${x + 28} ${bot - 6} L ${x} ${bot} Z`} fill="#18181b" stroke="#3f3f46" strokeWidth="2" />
            );
        })}
        {[190, 390, 590].map((lx, idx) => (
            <g key={lx}>
                <ellipse cx={lx} cy={46 + idx * 24} rx="42" ry="10" fill="#fef9c3" opacity="0.8" />
                <ellipse cx={lx} cy={52 + idx * 24} rx="78" ry="26" fill="#fde047" opacity="0.16" />
            </g>
        ))}
        <polygon points="0,470 740,382 1000,458 1000,560 0,560" fill="#27272a" stroke="#52525b" strokeWidth="4" />
        <polygon points="0,486 740,392 740,400 0,498" fill={secondaryColor} opacity="0.75" />
        <g transform="translate(52, 74) rotate(-2)">
            <rect width="206" height="66" rx="4" fill="#09090b" stroke={secondaryColor} strokeWidth="4" />
            <rect x="6" y="6" width="194" height="54" fill={primaryColor} opacity="0.85" />
            <text x="103" y="42" textAnchor="middle" fill="#ffffff" fontSize="26" fontWeight="900" letterSpacing="4">
                TUNNEL 1
            </text>
        </g>
    </svg>
);

export const CharterBusHighwaySVG: React.FC<{
    scrollPos: number;
    schoolName?: string;
    primaryColor?: string;
}> = ({ scrollPos, schoolName = 'Band Charter', primaryColor = '#1d4ed8' }) => {
    const cloudOffset = (scrollPos * 0.4) % 900;
    const hillOffset = (scrollPos * 0.65) % 800;
    const treeOffset = (scrollPos * 1.9) % 300;
    const roadOffset = (scrollPos * 3.8) % 160;

    return (
        <svg viewBox="0 0 1000 380" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            <defs>
                <linearGradient id="hwySky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" />
                    <stop offset="100%" stopColor="#bae6fd" />
                </linearGradient>
            </defs>
            <rect width="1000" height="380" fill="url(#hwySky)" />
            <circle cx="870" cy="68" r="36" fill="#fde047" />
            <circle cx="870" cy="68" r="56" fill="#fde047" opacity="0.22" />

            <g transform={`translate(${-cloudOffset}, 0)`}>
                {[140, 480, 820, 1140, 1480].map((cx, i) => (
                    <g key={cx} transform={`translate(${cx}, ${46 + (i % 2) * 32})`}>
                        <ellipse cx="0" cy="0" rx="52" ry="18" fill="#ffffff" opacity="0.92" />
                        <ellipse cx="-24" cy="4" rx="28" ry="14" fill="#ffffff" opacity="0.92" />
                        <ellipse cx="26" cy="5" rx="30" ry="14" fill="#ffffff" opacity="0.92" />
                    </g>
                ))}
            </g>

            <g transform={`translate(${-hillOffset}, 0)`}>
                <path d="M 0 285 Q 160 190 360 265 Q 540 195 760 260 Q 940 190 1160 265 Q 1340 195 1600 265 L 1600 320 L 0 320 Z" fill="#15803d" opacity="0.72" />
                <rect x="615" y="176" width="5" height="62" fill="#475569" />
                <rect x="602" y="168" width="30" height="10" fill="#fef08a" />
            </g>

            <g transform={`translate(${-treeOffset}, 0)`}>
                {[0, 150, 300, 450, 600, 750, 900, 1050, 1200].map((tx, idx) => (
                    <g key={tx} transform={`translate(${tx}, 182)`}>
                        <rect x="34" y="66" width="12" height="52" fill="#78350f" />
                        {idx % 2 === 0 ? (
                            <polygon points="40,4 8,74 72,74" fill="#14532d" stroke="#052e16" strokeWidth="2" />
                        ) : (
                            <circle cx="40" cy="46" r="32" fill="#166534" stroke="#052e16" strokeWidth="2" />
                        )}
                    </g>
                ))}
            </g>

            <rect x="0" y="290" width="1000" height="10" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
            <rect x="0" y="300" width="1000" height="80" fill="#334155" />
            <g transform={`translate(${-roadOffset}, 0)`}>
                {[0, 160, 320, 480, 640, 800, 960, 1120].map((rx) => (
                    <rect key={rx} x={rx} y="336" width="84" height="8" rx="2" fill="#facc15" />
                ))}
            </g>

            <rect x="0" y="0" width="1000" height="380" fill="none" stroke="#1e293b" strokeWidth="18" />
            <rect x="30" y="24" width="180" height="26" rx="4" fill={primaryColor} opacity="0.82" />
            <text x="120" y="42" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">
                {schoolName.slice(0, 18).toUpperCase()}
            </text>
        </svg>
    );
};

export const AdvisorOfficeSceneSVG: React.FC = () => (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <rect width="800" height="500" fill="#f5e6d3" />
        <rect x="0" y="320" width="800" height="180" fill="#78350f" />
        <rect x="0" y="315" width="800" height="10" fill="#451a03" />

        <g transform="translate(36, 48)">
            <rect width="210" height="280" fill="#5c280a" stroke="#2c1002" strokeWidth="4" />
            {[58, 126, 194].map((sy) => (
                <g key={sy}>
                    <rect x="6" y={sy} width="198" height="8" fill="#451a03" />
                    {[14, 34, 52, 74, 96, 124, 146, 168].map((bx, i) => (
                        <rect
                            key={bx}
                            x={bx}
                            y={sy - 42 + (i % 3) * 4}
                            width="15"
                            height={42 - (i % 3) * 4}
                            fill={['#1d4ed8', '#dc2626', '#059669', '#d97706', '#6d28d9'][i % 5]}
                            stroke="#0f172a"
                            strokeWidth="1"
                        />
                    ))}
                </g>
            ))}
        </g>

        <g transform="translate(490, 44)">
            <rect width="250" height="210" fill="#bae6fd" stroke="#451a03" strokeWidth="8" />
            <path d="M 0 210 Q 125 130 250 210 Z" fill="#16a34a" />
            <line x1="125" y1="0" x2="125" y2="210" stroke="#78350f" strokeWidth="6" />
            <line x1="0" y1="105" x2="250" y2="105" stroke="#78350f" strokeWidth="6" />
        </g>

        <g transform="translate(292, 74)">
            <rect width="144" height="106" fill="#fffbeb" stroke="#78350f" strokeWidth="6" />
            <rect x="20" y="20" width="104" height="10" fill="#1e293b" />
            <rect x="30" y="42" width="84" height="6" fill="#64748b" />
            <circle cx="110" cy="76" r="12" fill="#eab308" />
        </g>

        <rect x="0" y="370" width="800" height="130" fill="#92400e" stroke="#451a03" strokeWidth="5" />
        <rect x="520" y="328" width="90" height="42" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="660" cy="346" r="18" fill="#10b981" />
    </svg>
);

export const DateLocationSceneSVG: React.FC<{
    locationId?: string;
    locationName?: string;
}> = ({ locationId = '', locationName = '' }) => {
    const isCafe = locationId.includes('cafe') || locationName.toLowerCase().includes('coffee') || locationName.toLowerCase().includes('boba');
    const isDiner = locationId.includes('diner') || locationId.includes('pizza') || locationName.toLowerCase().includes('pizza') || locationName.toLowerCase().includes('grill');
    return (
        <svg viewBox="0 0 900 420" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            <defs>
                <linearGradient id="dateBackdropGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={isCafe ? '#29150b' : isDiner ? '#31102f' : '#0f172a'} />
                    <stop offset="100%" stopColor={isCafe ? '#1c0f08' : '#1e1b4b'} />
                </linearGradient>
            </defs>
            <rect width="900" height="420" fill="url(#dateBackdropGrad)" />
            {[150, 450, 750].map((lx) => (
                <g key={lx}>
                    <line x1={lx} y1="0" x2={lx} y2="62" stroke="#94a3b8" strokeWidth="2.5" />
                    <polygon points={`${lx - 26},62 ${lx + 26},62 ${lx + 36},86 ${lx - 36},86`} fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
                    <circle cx={lx} cy="105" r="70" fill="#fde047" opacity="0.14" />
                </g>
            ))}
            {[95, 585].map((wx) => (
                <g key={wx} transform={`translate(${wx}, 72)`}>
                    <rect width="220" height="170" rx="6" fill="#090d1f" stroke="#78350f" strokeWidth="6" />
                    <circle cx="176" cy="42" r="14" fill="#fde047" opacity="0.85" />
                    <path d="M 0 170 L 0 112 L 62 112 L 62 88 L 122 88 L 122 122 L 220 122 L 220 170 Z" fill="#1e293b" />
                    <line x1="110" y1="0" x2="110" y2="170" stroke="#78350f" strokeWidth="4" />
                </g>
            ))}
            <rect x="0" y="302" width="900" height="118" fill="#451a03" stroke="#1c0f08" strokeWidth="4" />
            <ellipse cx="450" cy="316" rx="180" ry="28" fill="#78350f" stroke="#f59e0b" strokeWidth="2" />
            <ellipse cx="450" cy="308" rx="12" ry="6" fill="#fde047" opacity="0.45" />
            <rect x="444" y="294" width="12" height="18" rx="2" fill="#f8fafc" />
            <circle cx="450" cy="288" r="5" fill="#facc15" />
            <rect x="372" y="292" width="22" height="22" rx="4" fill="#f8fafc" />
            <rect x="506" y="292" width="22" height="22" rx="4" fill="#f8fafc" />
        </svg>
    );
};

export const AcademicHallSceneSVG: React.FC<{
    type: 'CLASS' | 'STUDY';
    schoolName?: string;
}> = ({ type, schoolName = 'University' }) => {
    if (type === 'STUDY') {
        return (
            <svg viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                <rect width="800" height="260" fill="#1e1b18" />
                {[28, 592].map((bx) => (
                    <g key={bx} transform={`translate(${bx}, 18)`}>
                        <rect width="180" height="215" fill="#451a03" stroke="#2c1002" strokeWidth="4" />
                        {[52, 112, 172].map((sy) => (
                            <g key={sy}>
                                <rect x="6" y={sy} width="168" height="7" fill="#2c1002" />
                                {[14, 34, 52, 74, 96, 118, 142].map((kx, idx) => (
                                    <rect key={kx} x={kx} y={sy - 36} width="14" height="36" fill={['#3b82f6', '#ef4444', '#10b981', '#f59e0b'][idx % 4]} />
                                ))}
                            </g>
                        ))}
                    </g>
                ))}
                <rect x="260" y="24" width="280" height="145" fill="#0f172a" stroke="#78350f" strokeWidth="6" />
                <ellipse cx="400" cy="86" rx="110" ry="44" fill="#fde047" opacity="0.12" />
                <rect x="0" y="205" width="800" height="55" fill="#78350f" stroke="#2c1002" strokeWidth="4" />
                <polygon points="365,160 435,160 450,185 350,185" fill="#16a34a" stroke="#052e16" strokeWidth="2" />
                <rect x="394" y="185" width="12" height="20" fill="#ca8a04" />
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 800 260" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            <rect width="800" height="260" fill="#334155" />
            <rect x="115" y="18" width="570" height="168" rx="4" fill="#14532d" stroke="#78350f" strokeWidth="8" />
            {[56, 68, 80, 92, 104].map((ly) => (
                <line key={ly} x1="150" y1={ly} x2="430" y2={ly} stroke="#e2e8f0" strokeWidth="2" opacity="0.7" />
            ))}
            <text x="160" y="42" fill="#fde047" fontSize="14" fontWeight="900">
                MUSIC THEORY 101 · {schoolName.slice(0, 12).toUpperCase()}
            </text>
            <text x="480" y="88" fill="#ffffff" fontSize="18" fontWeight="700" opacity="0.8">
                8-TO-5 STRIDE
            </text>
            <text x="480" y="120" fill="#86efac" fontSize="14" fontWeight="700" opacity="0.85">
                I · IV · V7 · I
            </text>
            <rect x="0" y="210" width="800" height="50" fill="#92400e" stroke="#451a03" strokeWidth="4" />
        </svg>
    );
};

export const AuditionStageSceneSVG: React.FC = () => (
    <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
        <defs>
            <linearGradient id="audSpot" x1="0.5" y1="0" x2="0.5" y2="1">
                <stop offset="0%" stopColor="#fef08a" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
            </linearGradient>
        </defs>
        <rect width="1000" height="560" fill="#090d1f" />
        {[180, 340, 500, 660, 820].map((px) => (
            <rect key={px} x={px - 72} y="40" width="144" height="360" fill="#1e293b" stroke="#0f172a" strokeWidth="3" />
        ))}
        <polygon points="440,0 560,0 760,440 240,440" fill="url(#audSpot)" />
        <path d="M 0 0 L 145 0 L 105 420 L 0 420 Z" fill="#7f1d1d" stroke="#450a0a" strokeWidth="4" />
        <path d="M 855 0 L 1000 0 L 1000 420 L 895 420 Z" fill="#7f1d1d" stroke="#450a0a" strokeWidth="4" />
        <rect x="0" y="400" width="1000" height="160" fill="#78350f" stroke="#2c1002" strokeWidth="4" />
        <ellipse cx="500" cy="442" rx="185" ry="26" fill="#fde047" opacity="0.22" />
    </svg>
);

export const ActivityCutsceneSVG: React.FC<{
    type: string;
    customText?: string;
}> = ({ type, customText }) => {
    switch (type) {
        case 'WORK_BURGER':
            return (
                <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                    <rect width="1000" height="560" fill="#fef2f2" />
                    <rect x="0" y="0" width="1000" height="125" fill="#dc2626" stroke="#7f1d1d" strokeWidth="6" />
                    <text x="500" y="78" textAnchor="middle" fill="#fde047" fontSize="42" fontWeight="900">BIG BURGER SHACK</text>
                    <rect x="130" y="155" width="740" height="110" fill="#0f172a" stroke="#f59e0b" strokeWidth="4" />
                    <text x="500" y="218" textAnchor="middle" fill="#facc15" fontSize="22" fontWeight="900">DOUBLE STACK COMBO · $9.99 · FRESH FRIES</text>
                    <rect x="180" y="295" width="640" height="125" fill="#94a3b8" stroke="#334155" strokeWidth="5" />
                    {[280, 410, 540, 670].map((px) => (
                        <ellipse key={px} cx={px} cy="342" rx="34" ry="12" fill="#451a03" stroke="#78350f" strokeWidth="3" />
                    ))}
                    <rect x="0" y="420" width="1000" height="140" fill="#e2e8f0" stroke="#475569" strokeWidth="5" />
                </svg>
            );
        case 'EAT':
        case 'DINNER':
            return (
                <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                    <rect width="1000" height="560" fill="#fffbeb" />
                    <rect x="0" y="0" width="1000" height="115" fill="#9a3412" />
                    <ellipse cx="500" cy="395" rx="330" ry="68" fill="#ffffff" stroke="#d97706" strokeWidth="6" />
                    {[280, 500, 720].map((lx) => (
                        <g key={lx}>
                            <line x1={lx} y1="0" x2={lx} y2="145" stroke="#451a03" strokeWidth="4" />
                            <polygon points={`${lx - 44},145 ${lx + 44},145 ${lx + 62},185 ${lx - 62},185`} fill="#f59e0b" stroke="#0f172a" strokeWidth="3" />
                        </g>
                    ))}
                    <ellipse cx="380" cy="388" rx="46" ry="20" fill="#fef3c7" stroke="#b45309" strokeWidth="3" />
                    <ellipse cx="620" cy="388" rx="46" ry="20" fill="#fef3c7" stroke="#b45309" strokeWidth="3" />
                    <circle cx="500" cy="378" r="36" fill="#dc2626" opacity="0.85" />
                </svg>
            );
        case 'NAP':
            return (
                <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                    <rect width="1000" height="560" fill="#0f172a" />
                    <rect x="370" y="54" width="260" height="176" fill="#020617" stroke="#334155" strokeWidth="6" />
                    <circle cx="500" cy="128" r="32" fill="#fef08a" />
                    <circle cx="514" cy="120" r="26" fill="#020617" />
                    <rect x="230" y="295" width="540" height="145" rx="14" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="6" />
                    <rect x="258" y="272" width="135" height="52" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
                    <text x="455" y="255" fill="#fde047" fontSize="42" fontWeight="900">Z</text>
                    <text x="505" y="220" fill="#fde047" fontSize="30" fontWeight="900">z</text>
                </svg>
            );
        case 'CLUB':
        case 'PARTY':
            return (
                <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                    <rect width="1000" height="560" fill="#090d1f" />
                    <polygon points="500,82 140,460 320,460" fill="#ec4899" opacity="0.22" />
                    <polygon points="500,82 440,460 640,460" fill="#3b82f6" opacity="0.22" />
                    <polygon points="500,82 740,460 920,460" fill="#facc15" opacity="0.22" />
                    <line x1="500" y1="0" x2="500" y2="54" stroke="#94a3b8" strokeWidth="4" />
                    <circle cx="500" cy="96" r="46" fill="#cbd5e1" stroke="#ffffff" strokeWidth="3" />
                    <rect x="340" y="320" width="320" height="90" rx="6" fill="#1e1b4b" stroke="#ec4899" strokeWidth="4" />
                    <circle cx="430" cy="365" r="26" fill="#0f172a" stroke="#facc15" strokeWidth="3" />
                    <circle cx="570" cy="365" r="26" fill="#0f172a" stroke="#facc15" strokeWidth="3" />
                    <rect x="0" y="410" width="1000" height="150" fill="#3b0764" stroke="#a855f7" strokeWidth="4" />
                </svg>
            );
        case 'STAFF_MEETING':
        case 'PAPERWORK':
            return (
                <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                    <rect width="1000" height="560" fill="#e2e8f0" />
                    <rect x="190" y="54" width="620" height="225" rx="6" fill="#ffffff" stroke="#475569" strokeWidth="6" />
                    <text x="500" y="110" textAnchor="middle" fill="#1e293b" fontSize="26" fontWeight="900">
                        {type === 'STAFF_MEETING' ? 'STAFF PLANNING BOARD' : 'BUDGET & LOGISTICS DESK'}
                    </text>
                    <line x1="250" y1="150" x2="750" y2="150" stroke="#94a3b8" strokeWidth="3" />
                    <line x1="250" y1="190" x2="680" y2="190" stroke="#3b82f6" strokeWidth="3" />
                    <rect x="0" y="340" width="1000" height="220" fill="#78350f" stroke="#451a03" strokeWidth="6" />
                    <rect x="390" y="295" width="220" height="65" fill="#fef3c7" stroke="#b45309" strokeWidth="3" />
                </svg>
            );
        case 'RECORD_CLIP':
            return (
                <svg viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
                    <rect width="1000" height="560" fill="#090d1f" />
                    <circle cx="500" cy="245" r="140" fill="none" stroke="#e2e8f0" strokeWidth="10" opacity="0.22" />
                    <rect x="140" y="65" width="720" height="390" fill="none" stroke="#ffffff" strokeWidth="3" strokeDasharray="36 280" />
                    <rect x="0" y="425" width="1000" height="135" fill="#1e293b" />
                </svg>
            );
        case 'CLASS':
        case 'STUDY':
            return <AcademicHallSceneSVG type={type === 'STUDY' ? 'STUDY' : 'CLASS'} schoolName={customText || 'Campus'} />;
        default:
            return <CareerCutsceneBackdrop scene="band_camp_field" schoolName={customText || 'Band Camp'} />;
    }
};
