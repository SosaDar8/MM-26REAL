
import React, { useMemo, useState, useEffect } from 'react';
import { InstrumentType, Uniform, Appearance, InstrumentDesign, MaceDesign, CustomAsset, BandIdentity, BandPose } from '../types';
import { sanitizeSvg } from '../services/svgSanitizer';

export const DEFAULT_ARM_LENGTH = 64;
export const DEFAULT_ARM_WIDTH = 17;

export const getScaledArmMetrics = (
    bodyType: string | undefined,
    baseLength: number = DEFAULT_ARM_LENGTH,
    baseWidth: number = DEFAULT_ARM_WIDTH
): { armWidth: number; armHeight: number } => {
    const type = (bodyType || 'athletic').toLowerCase();
    const widthMult = type === 'slim' ? 0.82 : type === 'heavy' ? 1.18 : 1.0;
    const lengthMult = type === 'slim' ? 0.96 : type === 'heavy' ? 1.03 : type === 'tall' ? 1.08 : 1.0;
    return {
        armWidth: Math.max(8, Math.round(baseWidth * widthMult)),
        armHeight: Math.max(28, Math.round(baseLength * lengthMult)),
    };
};

let globalArmMetricsCache: { length: number; width: number } | null = null;

export const getGlobalArmMetrics = (): { length: number; width: number } => {
    if (globalArmMetricsCache) return globalArmMetricsCache;
    try {
        const direct = localStorage.getItem('MF_ARM_METRICS');
        if (direct) {
            const parsed = JSON.parse(direct);
            if (typeof parsed?.length === 'number' && typeof parsed?.width === 'number') {
                globalArmMetricsCache = { length: parsed.length, width: parsed.width };
                return globalArmMetricsCache;
            }
        }
        const saved = localStorage.getItem('MF_GAME_STATE');
        if (saved) {
            const state = JSON.parse(saved);
            const length = typeof state?.settings?.defaultArmLength === 'number' ? state.settings.defaultArmLength : DEFAULT_ARM_LENGTH;
            const width = typeof state?.settings?.defaultArmWidth === 'number' ? state.settings.defaultArmWidth : DEFAULT_ARM_WIDTH;
            globalArmMetricsCache = { length, width };
            return globalArmMetricsCache;
        }
    } catch (e) {
        // ignore storage errors
    }
    return { length: DEFAULT_ARM_LENGTH, width: DEFAULT_ARM_WIDTH };
};

export const setGlobalArmMetrics = (length?: number, width?: number) => {
    const next = {
        length: typeof length === 'number' && !Number.isNaN(length) ? length : DEFAULT_ARM_LENGTH,
        width: typeof width === 'number' && !Number.isNaN(width) ? width : DEFAULT_ARM_WIDTH,
    };
    globalArmMetricsCache = next;
    try {
        localStorage.setItem('MF_ARM_METRICS', JSON.stringify(next));
    } catch (e) {
        // ignore storage errors
    }
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mf-arm-metrics-changed', { detail: next }));
    }
};

let cachedCustomAssetsSnapshot: CustomAsset[] = [];
let lastCustomAssetsReadAt = 0;
const getCachedCustomAssets = (): CustomAsset[] => {
    const now = Date.now();
    if (now - lastCustomAssetsReadAt < 2500) {
        return cachedCustomAssetsSnapshot;
    }
    lastCustomAssetsReadAt = now;
    try {
        const saved = localStorage.getItem('MF_GAME_STATE');
        if (saved) {
            const state = JSON.parse(saved);
            cachedCustomAssetsSnapshot = Array.isArray(state?.customAssets) ? state.customAssets : [];
        } else {
            cachedCustomAssetsSnapshot = [];
        }
    } catch (e) {
        cachedCustomAssetsSnapshot = [];
    }
    return cachedCustomAssetsSnapshot;
};

interface BandMemberVisualProps {
    instrument: InstrumentType;
    uniform: Uniform;
    appearance: Appearance;
    isPlaying?: boolean;
    isMarching?: boolean;
    pose?: BandPose | string;
    scale?: number;
    showInstrument?: boolean;
    showHat?: boolean;
    instrumentConfig?: InstrumentDesign;
    maceConfig?: MaceDesign;
    logoGrid?: string[];
    logoText?: string;
    view?: 'FRONT' | 'BACK'; 
    facing?: 'FRONT' | 'LEFT' | 'RIGHT';
    inStands?: boolean;
    noBounce?: boolean;
    isCranking?: boolean;
    customAssets?: CustomAsset[];
    bandIdentity?: BandIdentity;
}

const BandMemberVisualInner: React.FC<BandMemberVisualProps> = ({ 
    instrument, 
    uniform: propUniform, 
    appearance: propAppearance, 
    isPlaying = false, 
    isMarching = false,
    pose = 'NONE',
    scale = 1,
    showInstrument = true,
    showHat = true,
    instrumentConfig,
    maceConfig,
    logoGrid,
    logoText,
    view = 'FRONT',
    facing,
    inStands = false,
    noBounce = false,
    isCranking = false,
    customAssets: propCustomAssets,
    bandIdentity
}) => {
    const appearance = useMemo(() => {
        const p = propAppearance || ({} as Partial<Appearance>);
        return {
            skinColor: p.skinColor || '#e0ac69',
            hairColor: p.hairColor || '#2c1608',
            hairStyle: p.hairStyle ?? 1,
            bodyType: p.bodyType || 'athletic',
            gender: p.gender || 'male',
            eyeColor: p.eyeColor || '#2c1608',
            height: p.height ?? 1.0,
            accessoryId: p.accessoryId ?? 0,
            eyeId: p.eyeId ?? 1,
            eyebrowId: p.eyebrowId ?? 1,
            mouthId: p.mouthId ?? 0,
            facialHairId: p.facialHairId ?? 0,
            glassesId: p.glassesId ?? 0,
            hairTransform: p.hairTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 },
            hatTransform: p.hatTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 },
            accessoryTransform: p.accessoryTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 },
            eyesTransform: p.eyesTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 },
            browsTransform: p.browsTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 },
            facialHairTransform: p.facialHairTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 },
            glassesTransform: p.glassesTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 }
        };
    }, [propAppearance]);

    const uniform = useMemo(() => propUniform || ({} as Uniform), [propUniform]);

    const effectiveFacing: 'FRONT' | 'LEFT' | 'RIGHT' = facing
        || ((instrument === InstrumentType.BASS || instrument === InstrumentType.TENOR_CHEST)
            ? (inStands
                ? (instrument === InstrumentType.TENOR_CHEST ? 'RIGHT' : 'LEFT')
                : 'RIGHT')
            : 'FRONT');
    const isSideView = effectiveFacing === 'LEFT' || effectiveFacing === 'RIGHT';

    const activePose: BandPose = (pose as BandPose) || 'NONE';
    const effectiveIsPlaying = isPlaying || activePose === 'PLAYING';
    const effectiveIsMarching = isMarching || activePose === 'PLAYING';

    const animDelay = useMemo(() => Math.random() * -2 + 's', []);

    const [armMetrics, setArmMetrics] = useState<{ length: number; width: number }>(() => getGlobalArmMetrics());
    useEffect(() => {
        const handleMetricsChange = (e: Event) => {
            const detail = (e as CustomEvent<{ length: number; width: number }>)?.detail;
            if (detail && typeof detail.length === 'number' && typeof detail.width === 'number') {
                setArmMetrics(detail);
            } else {
                setArmMetrics(getGlobalArmMetrics());
            }
        };
        window.addEventListener('mf-arm-metrics-changed', handleMetricsChange);
        return () => window.removeEventListener('mf-arm-metrics-changed', handleMetricsChange);
    }, []);

    const bodyType = appearance.bodyType || 'athletic';
    const torsoWidth = bodyType === 'slim' ? 32 : bodyType === 'heavy' ? 48 : 40;
    const renderTorsoWidth = isSideView ? Math.round(torsoWidth * 0.72) : torsoWidth;
    const totalHeight = 160;
    const legWidth = bodyType === 'slim' ? 12 : bodyType === 'heavy' ? 16 : 14;
    const legHeight = 60;
    const legSpacing = bodyType === 'slim' ? 2 : bodyType === 'heavy' ? 6 : 4;
    const armSpacing = bodyType === 'slim' ? 12 : bodyType === 'heavy' ? 20 : 16;
    const { armWidth, armHeight } = getScaledArmMetrics(bodyType, armMetrics.length, armMetrics.width);
    const sideArmBackWidth = Math.max(8, Math.round(armWidth * 0.94));
    const sideArmBackHeight = Math.max(24, Math.round(armHeight * 0.81));
    const sideArmFrontWidth = Math.max(9, Math.round(armWidth * 1.05));
    const sideArmFrontHeight = Math.max(26, Math.round(armHeight * 0.875));

    const hatStyle = uniform.hatStyle || 'shako';
    const jacketStyle = uniform.jacketStyle || 'classic';
    const pantsStyle = uniform.pantsStyle || 'slacks';
    const capeType = uniform.capeStyle || 'none';
    
    const jacketColor = uniform.jacketColor || '#333';
    const pantsColor = uniform.pantsColor || '#333';
    const shoeColor = uniform.shoeColor || '#111';
    const gloveColor = uniform.gloveColor || '#fff';
    const capeColor = uniform.capeColor || '#333';
    // Fix: Use plumeColor specifically for plumes, and accentColor for secondary details
    const plumeColor = uniform.plumeColor || '#f00'; 
    const secondaryColor = (uniform as any).secondaryColor || uniform.accentColor || '#fff'; 
    // Use secondaryColor for stripes/ties if not explicitly set
    const tieColor = uniform.tieColor || (uniform as any).secondaryColor || secondaryColor;

    const isShortSleeve = jacketStyle === 'polo' || jacketStyle === 'vest' || jacketStyle === 'tshirt';
    const isNoSleeve = jacketStyle === 'bodysuit_no_sleeves' || jacketStyle === 'tank_top';

    const hatTransform = uniform.hatTransform || { x: 0, y: 0, scaleX: 1, scaleY: 1, zIndex: 50 };
    const jacketTransform = uniform.jacketTransform || { x: 0, y: 0, scaleX: 1, scaleY: 1, zIndex: 30 };
    const pantsTransform = uniform.pantsTransform || { x: 0, y: 0, scaleX: 1, scaleY: 1, zIndex: 20 };
    const chestPlateTransform = uniform.chestPlateTransform || { x: 0, y: 0, scaleX: 1, scaleY: 1, zIndex: 35 };

    const customAssets = useMemo(() => {
        if (propCustomAssets) return propCustomAssets;
        return getCachedCustomAssets();
    }, [propCustomAssets]);

    const getAcronym = (name: string) => {
        const words = name.split(' ').filter(w => w.length > 0);
        if (words.length === 1) return words[0].substring(0, 3).toUpperCase();
        return words.map(w => w[0]).join('').toUpperCase().substring(0, 4);
    };

    const schoolAcronym = bandIdentity ? getAcronym(bandIdentity.schoolName) : 'PRIDE';
    const prideText = bandIdentity?.mascot ? bandIdentity.mascot.toUpperCase() : schoolAcronym;
    const prideYear = bandIdentity?.foundingYear || '';

    const getFinishStyle = (finish: string, color: string) => {
        if (finish === 'MATTE') return { backgroundColor: color };
        if (finish === 'SHINY') return { backgroundColor: color, backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.4) 50%, rgba(255,255,255,0.1) 100%)', backgroundSize: '200% 200%', animation: 'shine 3s infinite linear' };
        if (finish === 'METALLIC') return { backgroundColor: color, backgroundImage: 'linear-gradient(to bottom, rgba(255,255,255,0.2), transparent, rgba(0,0,0,0.2))' };
        return { backgroundColor: color };
    };

    const renderCustomAsset = (type: string, id: string | number) => {
        const asset = customAssets.find((a: any) => a.id === id && a.type === type);
        if (!asset) return null;

        const forceStretch = type === 'JACKET' || type === 'PANTS';
        const safeSvg = sanitizeSvg(asset.svgContent, forceStretch);
        if (!safeSvg) return null;

        return <div dangerouslySetInnerHTML={{ __html: safeSvg }} className="w-full h-full flex items-center justify-center" />;
    };

    const renderFace = () => {
        if (view === 'BACK') return null;
        
        const eyeId = appearance.eyeId ?? 1;
        const browId = appearance.eyebrowId ?? 1;
        const mouthId = appearance.mouthId ?? 0;
        const beardId = appearance.facialHairId ?? 0;
        const glassesId = appearance.glassesId ?? 0;
        const hairColor = appearance.hairColor; // For brows/beard

        const eyesTransform = appearance.eyesTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 };
        const browsTransform = appearance.browsTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 };
        const facialHairTransform = appearance.facialHairTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 };
        const glassesTransform = appearance.glassesTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 };

        if (isSideView) {
            return (
                <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 45 }}>
                    {/* Profile Nose */}
                    <div
                        className="absolute -right-[4px] top-[17px] w-[5px] h-[6px] border-r-2 border-b border-black/25 rounded-r-sm"
                        style={{ backgroundColor: appearance.skinColor }}
                    ></div>
                    {/* Profile Ear */}
                    <div
                        className="absolute left-[10px] top-[17px] w-[5px] h-[7px] border border-black/25 rounded-sm bg-black/5"
                        style={{ backgroundColor: appearance.skinColor }}
                    ></div>
                    {/* Side Eye */}
                    <div
                        className="absolute top-[14px] right-[5px] w-[5px] h-[5px] rounded-sm bg-black"
                        style={{
                            transform: `translate(${eyesTransform.x}px, ${eyesTransform.y}px) scale(${eyesTransform.scaleX}, ${eyesTransform.scaleY})`,
                        }}
                    ></div>
                    {/* Side Brow */}
                    {browId !== 0 && (
                        <div
                            className="absolute top-[10px] right-[4px] w-[7px] h-[2px]"
                            style={{ backgroundColor: hairColor }}
                        ></div>
                    )}
                    {/* Side Mouth */}
                    <div className="absolute bottom-[8px] right-[2px] w-[7px] h-[2px] bg-black/80"></div>
                    {/* Side Facial Hair */}
                    {beardId > 0 && (
                        <div
                            className="absolute bottom-0 right-0 w-[18px] h-[11px] rounded-bl-lg opacity-90"
                            style={{ backgroundColor: hairColor }}
                        ></div>
                    )}
                    {/* Side Glasses / Shades */}
                    {glassesId > 0 && (
                        <div className="absolute top-[13px] right-0 flex items-center">
                            <div className="w-[14px] h-[2px] bg-black"></div>
                            <div className={`w-[10px] h-[7px] border-2 border-black ${glassesId === 4 ? 'bg-black' : 'bg-blue-200/40'}`}></div>
                        </div>
                    )}
                </div>
            );
        }

        return (
            <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 45 }}>
                {/* Eyes */}
                <div 
                    className="absolute top-[14px] w-full flex justify-center gap-1"
                    style={{
                        transform: `translate(${eyesTransform.x}px, ${eyesTransform.y}px) scale(${eyesTransform.scaleX}, ${eyesTransform.scaleY})`,
                        transformOrigin: 'center'
                    }}
                >
                    {[0, 1].map(i => {
                        let eyeStyle: React.CSSProperties = {};
                        if (eyeId === 0) eyeStyle = { width: '4px', height: '4px', borderRadius: '50%' }; // Dot
                        else if (eyeId === 1) eyeStyle = { width: '4px', height: '6px', borderRadius: '1px' }; // Normal
                        else if (eyeId === 2) eyeStyle = { width: '6px', height: '6px', borderRadius: '50%' }; // Wide
                        else if (eyeId === 3) eyeStyle = { width: '6px', height: '2px', marginTop: '3px' }; // Tired/Closed
                        else if (eyeId === 4) eyeStyle = { width: '5px', height: '5px', borderRadius: '50% 50% 0 0', border: '1px solid black', borderBottom: 'none' }; // Happy ^
                        else if (eyeId === 5) eyeStyle = { width: '5px', height: '2px', marginTop: '2px', backgroundColor: 'black' }; // Focused
                        else if (eyeId === 6) eyeStyle = { width: '5px', height: '4px', borderRadius: '50%', borderTop: '2px solid black' }; // Lashes
                        else if (eyeId === 7) eyeStyle = { width: '6px', height: '4px', borderRadius: '0 50% 0 50%', transform: i===0?'rotate(-10deg)':'rotate(10deg)' }; // Almond

                        return <div key={i} style={{ backgroundColor: eyeId !== 4 ? 'black' : 'transparent', ...eyeStyle }}></div>;
                    })}
                </div>

                        {/* Eyebrows */}
                <div 
                    className="absolute top-[10px] w-full flex justify-between px-[9px]"
                    style={{
                        transform: `translate(${browsTransform.x}px, ${browsTransform.y}px) scale(${browsTransform.scaleX}, ${browsTransform.scaleY})`,
                        transformOrigin: 'center'
                    }}
                >
                    {[0, 1].map(i => {
                        if (browId === 0) return <div key={i}></div>;
                        let browStyle: React.CSSProperties = { backgroundColor: hairColor };
                        if (browId === 1) browStyle = { ...browStyle, width: '6px', height: '1px' }; // Thin
                        else if (browId === 2) browStyle = { ...browStyle, width: '7px', height: '3px' }; // Thick
                        else if (browId === 3) browStyle = { ...browStyle, width: '6px', height: '2px', borderRadius: '50%', marginTop: '-1px' }; // Arched
                        else if (browId === 4) browStyle = { ...browStyle, width: '7px', height: '2px', transform: i===0?'rotate(15deg)':'rotate(-15deg)' }; // Angry
                        else if (browId === 5) browStyle = { ...browStyle, width: '6px', height: '2px', transform: i===0?'rotate(-10deg)':'rotate(10deg)' }; // Sad
                        else if (browId === 6) return i === 0 ? <div key={i} className="absolute left-[13px] w-[14px] h-[3px]" style={{ backgroundColor: hairColor }}></div> : <div key={i}></div>; // Unibrow

                        return <div key={i} style={browStyle}></div>;
                    })}
                </div>

                {/* Mouth */}
                <div className="absolute bottom-[8px] w-full flex justify-center">
                    {mouthId === 0 && <div key="m0" className="w-[8px] h-[2px] bg-black/80"></div>} {/* Neutral */}
                    {mouthId === 1 && <div key="m1" className="w-[8px] h-[4px] border-b-2 border-black/80 rounded-b-full"></div>} {/* Smile */}
                    {mouthId === 2 && <div key="m2" className="w-[8px] h-[4px] border-t-2 border-black/80 rounded-t-full mt-[2px]"></div>} {/* Frown */}
                    {mouthId === 3 && <div key="m3" className="w-[6px] h-[4px] bg-black/80 rounded-[1px]"></div>} {/* Open */}
                    {mouthId === 4 && <div key="m4" className="w-[8px] h-[2px] bg-black/80 transform -rotate-6"></div>} {/* Smirk */}
                    {mouthId === 5 && <div key="m5" className="w-[10px] h-[5px] bg-white border border-black/80 rounded-b-full"></div>} {/* Grin */}
                </div>

                {/* Facial Hair */}
                {beardId > 0 && (
                    <div 
                        className="absolute bottom-0 w-full flex justify-center pointer-events-none"
                        style={{
                            transform: `translate(${facialHairTransform.x}px, ${facialHairTransform.y}px) scale(${facialHairTransform.scaleX}, ${facialHairTransform.scaleY})`,
                            transformOrigin: 'bottom center'
                        }}
                    >
                        {beardId === 1 && <div key="b1" className="w-full h-[12px] bg-black/10 absolute bottom-0"></div>} {/* Stubble */}
                        {beardId === 2 && <div key="b2" className="w-[16px] h-[4px] absolute bottom-[12px] rounded-full" style={{backgroundColor: hairColor}}></div>} {/* Mustache */}
                        {beardId === 3 && <div key="b3" className="w-[10px] h-[6px] absolute bottom-[2px] rounded-b-lg" style={{backgroundColor: hairColor}}></div>} {/* Goatee */}
                        {beardId === 4 && <div key="b4" className="w-[36px] h-[16px] absolute bottom-[-2px] rounded-b-xl border-t border-black/10" style={{backgroundColor: hairColor}}></div>} {/* Full Beard */}
                        {beardId === 5 && <div key="b5" className="w-[38px] h-[20px] absolute bottom-[-2px] border-x-[4px] border-b-[4px] rounded-b-xl border-transparent" style={{borderColor: hairColor}}></div>} {/* Chinstrap */}
                    </div>
                )}

                {/* Glasses */}
                {glassesId > 0 && (
                    <div 
                        className="absolute top-[14px] w-full flex justify-center gap-1 pointer-events-none"
                        style={{
                            transform: `translate(${glassesTransform.x}px, ${glassesTransform.y}px) scale(${glassesTransform.scaleX}, ${glassesTransform.scaleY})`,
                            transformOrigin: 'center'
                        }}
                    >
                        {glassesId === 1 && <div key="g1" className="flex gap-1"><div className="w-[10px] h-[10px] border-2 border-black rounded-full bg-blue-200/30"></div><div className="w-[10px] h-[10px] border-2 border-black rounded-full bg-blue-200/30"></div></div>} {/* Round */}
                        {glassesId === 2 && <div key="g2" className="flex gap-1"><div className="w-[12px] h-[8px] border-2 border-black bg-blue-200/30"></div><div className="w-[12px] h-[8px] border-2 border-black bg-blue-200/30"></div></div>} {/* Square */}
                        {glassesId === 3 && <div key="g3" className="flex gap-0"><div className="w-[14px] h-[10px] border-2 border-amber-600 rounded-b-full bg-black/50"></div><div className="w-[14px] h-[10px] border-2 border-amber-600 rounded-b-full bg-black/50"></div></div>} {/* Aviator */}
                        {glassesId === 4 && <div key="g4" className="w-[32px] h-[8px] bg-black rounded-sm relative"><div className="absolute top-0 left-[15px] w-[2px] h-1 bg-white/20"></div></div>} {/* Shades */}
                        {glassesId === 5 && <div key="g5" className="flex gap-2"><div className="w-[12px] h-[6px] bg-black rounded-t-lg transform rotate-12"></div><div className="w-[12px] h-[6px] bg-black rounded-t-lg transform -rotate-12"></div></div>} {/* Cat Eye */}
                        {/* Bridge for glasses */}
                        {(glassesId === 1 || glassesId === 2) && <div key="bridge" className="absolute top-[4px] w-[4px] h-[2px] bg-black"></div>}
                    </div>
                )}
            </div>
        );
    }

    const renderHair = () => {
        if (showHat && hatStyle !== 'none' && hatStyle !== 'cap' && hatStyle !== 'beret') return null; 
        const color = appearance.hairColor;
        const style = appearance.hairStyle;
        const transforms = appearance.hairTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 };
        const scaleX = transforms.scaleX || (transforms as any).scale || 1;
        const scaleY = transforms.scaleY || (transforms as any).scale || 1;
        const scaleVal = appearance.hairScale || 1;
        const xVal = transforms.x;
        const yVal = transforms.y;

        let content = null;
        let isBehindHead = false;

        const customHair = renderCustomAsset('HAIR', style);
        if (customHair) {
            content = customHair;
        } else {
            switch (style) {
                case 0: content = null; break;
                case 1: content = <div className="absolute -top-1 left-0 w-full h-4 bg-transparent overflow-hidden"><div className="w-full h-full rounded-t-lg" style={{ backgroundColor: color }}></div></div>; break;
            case 2: content = <div className="absolute -top-1 left-0 w-full h-4"><div className="w-full h-2 rounded-t-lg" style={{ backgroundColor: color }}></div><div className="w-full h-2 opacity-50" style={{ backgroundColor: color }}></div></div>; break;
            case 3: content = <div className="absolute -top-3 -left-2 w-[140%] h-10 rounded-full" style={{ backgroundColor: color, boxShadow: 'inset -2px -2px 0 rgba(0,0,0,0.3)', backgroundImage: 'radial-gradient(circle, transparent 20%, rgba(0,0,0,0.1) 20%)', backgroundSize: '4px 4px', zIndex: 10 }}></div>; break;
            case 4: isBehindHead = true; content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute top-2 -left-1 w-[120%] h-12 -z-10 rounded-b-lg" style={{ backgroundColor: color }}></div></>; break;
            case 5: content = <div className="absolute -top-4 left-0 w-full h-8"><div className="w-full h-full rounded-t-sm" style={{ backgroundColor: color }}></div><div className="absolute bottom-0 w-full h-2 opacity-60" style={{ backgroundColor: color }}></div></div>; break;
            case 6: isBehindHead = true; content = <div className="absolute -top-2 left-[-10%] w-[120%] h-8 z-20"><div className="w-full h-full rounded-t-xl" style={{ backgroundColor: color }}></div><div className="absolute top-2 left-0 w-3 h-10 rounded-full border-r border-black/20" style={{ backgroundColor: color }}></div><div className="absolute top-2 right-0 w-3 h-10 rounded-full border-r border-black/20" style={{ backgroundColor: color }}></div><div className="absolute top-2 left-2 w-6 h-12 -z-10 bg-black/20" style={{ backgroundColor: color }}></div></div>; break;
            case 7: content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg" style={{ backgroundColor: color }}></div><div className="absolute -top-5 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full border border-black/10" style={{ backgroundColor: color }}><div className="absolute top-1 left-1 w-2 h-2 rounded-full bg-white/10"></div></div></>; break;
            case 8: content = <div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg overflow-hidden" style={{ backgroundColor: 'transparent' }}><div className="absolute inset-0 opacity-80" style={{ backgroundImage: `repeating-radial-gradient(circle at 50% 100%, ${color} 0, ${color} 1px, transparent 1px, transparent 3px)` }}></div></div>; break;
            case 9: content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg" style={{ backgroundColor: color }}></div><div className="absolute -top-2 left-0 w-full h-6 flex flex-wrap justify-center gap-0.5">{[...Array(12)].map((_, i) => <div key={i} className="w-2 h-2 rounded-full" style={{ backgroundColor: color }}></div>)}</div></>; break;
            case 10: content = <><div className="absolute -top-3 -left-2 w-6 h-6 rounded-full border border-black/10" style={{ backgroundColor: color }}></div><div className="absolute -top-3 -right-2 w-6 h-6 rounded-full border border-black/10" style={{ backgroundColor: color }}></div><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg" style={{ backgroundColor: color }}></div></>; break;
            case 11: content = <div className="absolute -top-1 left-0 w-full h-5 rounded-t-lg overflow-hidden" style={{ backgroundColor: 'transparent' }}><div className="flex justify-between px-1 h-full pt-1"><div className="w-1.5 h-full rounded-t-full" style={{ backgroundColor: color }}></div><div className="w-1.5 h-full rounded-t-full" style={{ backgroundColor: color }}></div><div className="w-1.5 h-full rounded-t-full" style={{ backgroundColor: color }}></div><div className="w-1.5 h-full rounded-t-full" style={{ backgroundColor: color }}></div></div></div>; break;
            case 12: isBehindHead = true; content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute top-2 -left-2 w-[130%] h-14 -z-10 flex justify-around"><div className="w-2 h-full rounded-full border-r border-black/20" style={{ backgroundColor: color }}></div><div className="w-2 h-full rounded-full border-r border-black/20" style={{ backgroundColor: color }}></div><div className="w-2 h-full rounded-full border-r border-black/20" style={{ backgroundColor: color }}></div><div className="w-2 h-full rounded-full border-r border-black/20" style={{ backgroundColor: color }}></div></div></>; break;
            case 13: content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg opacity-30" style={{ backgroundColor: color }}></div><div className="absolute -top-4 left-1/2 -translate-x-1/2 w-4 h-8 bg-gradient-to-t from-transparent to-black/20 rounded-t-lg" style={{ backgroundColor: color }}></div></>; break;
            
            // FEMALE STYLES (20+)
            case 20: // Long Straight
                isBehindHead = true;
                content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute top-0 -left-1 w-[120%] h-16 -z-10 bg-black/10 rounded-b-lg" style={{ backgroundColor: color }}></div></>;
                break;
            case 21: // Ponytail
                isBehindHead = true;
                content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute top-0 right-[-5px] w-4 h-12 -z-10 rounded-full" style={{ backgroundColor: color, transform: 'rotate(15deg)' }}></div></>;
                break;
            case 22: // Bob Cut
                isBehindHead = true;
                content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute top-0 -left-1 w-[120%] h-8 -z-10 rounded-b-xl" style={{ backgroundColor: color }}></div></>;
                break;
            case 23: // Bun (Top)
                content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg" style={{ backgroundColor: color }}></div><div className="absolute -top-5 left-1/2 -translate-x-1/2 w-8 h-6 rounded-full border border-black/10" style={{ backgroundColor: color }}></div></>;
                break;
            case 24: // Braids
                isBehindHead = true;
                content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute top-0 left-[-4px] w-3 h-16 -z-10 flex flex-col items-center"><div className="w-full h-full border-r border-black/20" style={{backgroundColor: color}}></div></div><div className="absolute top-0 right-[-4px] w-3 h-16 -z-10 flex flex-col items-center"><div className="w-full h-full border-l border-black/20" style={{backgroundColor: color}}></div></div></>;
                break;
            case 25: // Pixie
                content = <div className="absolute -top-2 left-0 w-full h-6 rounded-t-xl" style={{ backgroundColor: color }}></div>;
                break;
            case 26: // Curly
                isBehindHead = true;
                content = <><div className="absolute -top-2 left-[-10%] w-[120%] h-8 z-20 rounded-t-xl" style={{ backgroundColor: color }}></div><div className="absolute top-0 -left-2 w-[140%] h-12 -z-10 rounded-full" style={{ backgroundColor: color, backgroundImage: 'radial-gradient(circle, transparent 20%, rgba(0,0,0,0.1) 20%)', backgroundSize: '6px 6px' }}></div></>;
                break;
            case 27: // Afro Puff
                content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute -top-6 left-1/2 -translate-x-1/2 w-10 h-8 rounded-full border border-black/10" style={{ backgroundColor: color }}></div></>;
                break;
            case 28: // Pigtails
                isBehindHead = true;
                content = <><div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg z-20" style={{ backgroundColor: color }}></div><div className="absolute top-2 left-[-10px] w-4 h-12 -z-10 rounded-full border border-black/10" style={{ backgroundColor: color }}></div><div className="absolute top-2 right-[-10px] w-4 h-12 -z-10 rounded-full border border-black/10" style={{ backgroundColor: color }}></div></>;
                break;

            default: content = <div className="absolute -top-1 left-0 w-full h-4 rounded-t-lg" style={{ backgroundColor: color }}></div>; break;
            }
        }

        return (
            <div style={{ transform: `translate(${xVal}px, ${yVal}px) scale(${scaleX * scaleVal}, ${scaleY * scaleVal})`, transformOrigin: 'bottom center', zIndex: isBehindHead ? -1 : 10 }} className="w-full h-full absolute inset-0 pointer-events-none">
                {content}
            </div>
        );
    };

    // ... renderHat, renderCape, renderJacket, renderInstrument, renderMace logic ...
    const renderAccessory = () => {
        if (!appearance.accessoryId || appearance.accessoryId === 0) return null;
        const customAccessory = renderCustomAsset('ACCESSORY', appearance.accessoryId);
        if (customAccessory) {
            return (
                <div className="absolute inset-0 z-50 pointer-events-none flex items-center justify-center">
                    {customAccessory}
                </div>
            );
        }
        return null;
    };

    const resolveLogo = () => {
        if (!uniform.logoPlacement) return { grid: logoGrid, text: logoText };
        switch (uniform.logoPlacement.logoType) {
            case 'SCHOOL': return { grid: bandIdentity?.schoolLogo, text: bandIdentity?.schoolLogoText };
            case 'BAND': return { grid: bandIdentity?.bandLogo, text: bandIdentity?.bandLogoText };
            case 'CUSTOM': return { grid: logoGrid, text: logoText };
            case 'NONE': return { grid: undefined, text: undefined };
            default: return { grid: logoGrid, text: logoText };
        }
    };

    const { grid: activeLogoGrid, text: activeLogoText } = resolveLogo();

    const renderHat = () => {
        // ... (existing hat logic)
        if (!showHat || hatStyle === 'none') return null;
        let hatContent = null;
        let hatOffset = "-top-5";
        const isDM = uniform.isDrumMajor;
        const transforms = appearance.hatTransform || { scaleX: 1, scaleY: 1, x: 0, y: 0 };
        const scaleX = transforms.scaleX || (transforms as any).scale || 1;
        const scaleY = transforms.scaleY || (transforms as any).scale || 1;
        const baseScale = isDM ? 1.2 : 1.0;
        const xVal = transforms.x;
        const yVal = transforms.y;

        const renderPlume = (heightClass: string, widthClass: string, topOffsetClass: string) => {
            if (uniform.plumeColor === 'transparent') return null;
            const pStyle = uniform.plumeStyle || 'classic';
            if (pStyle === 'fountain') {
                return (
                    <div className={`absolute ${topOffsetClass} left-1/2 -translate-x-1/2 flex items-end justify-center pointer-events-none z-20`}>
                        <div className="w-2.5 h-8 rounded-t-full -rotate-[22deg] translate-x-1 border border-black/25 opacity-95" style={{ backgroundColor: plumeColor }}></div>
                        <div className="w-3.5 h-11 rounded-t-full border border-black/25 -mx-1 z-10 shadow-sm" style={{ backgroundColor: plumeColor }}>
                            <div className="w-1 h-6 bg-white/30 rounded-full mx-auto mt-1"></div>
                        </div>
                        <div className="w-2.5 h-8 rounded-t-full rotate-[22deg] -translate-x-1 border border-black/25 opacity-95" style={{ backgroundColor: plumeColor }}></div>
                        <div className="w-2 h-2 rounded-full bg-amber-300 border border-black/40 absolute -bottom-0.5 z-20"></div>
                    </div>
                );
            }
            if (pStyle === 'tall_burst') {
                return (
                    <div className={`absolute ${topOffsetClass} left-1/2 -translate-x-1/2 flex items-end justify-center pointer-events-none z-20`}>
                        <div className="w-5 h-12 border border-black/25 rounded-t-[55%] relative overflow-hidden shadow-sm" style={{ backgroundColor: plumeColor, clipPath: 'polygon(10% 0, 90% 0, 68% 100%, 32% 100%)' }}>
                            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 bg-white/35"></div>
                        </div>
                        <div className="w-2.5 h-2 rounded-sm border border-black/40 absolute -bottom-0.5" style={{ backgroundColor: secondaryColor }}></div>
                    </div>
                );
            }
            if (pStyle === 'feather') {
                return (
                    <div className={`absolute ${topOffsetClass} left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-20`}>
                        <div className="w-3.5 h-9 border border-black/25 relative shadow-sm transform rotate-[10deg]" style={{ backgroundColor: plumeColor, borderRadius: '80% 20% 50% 50%' }}>
                            <div className="absolute inset-y-1 left-1 w-[1px] bg-white/45 rotate-6"></div>
                        </div>
                        <div className="w-2 h-2 rounded-full border border-black/40 -mt-1.5" style={{ backgroundColor: '#fbbf24' }}></div>
                    </div>
                );
            }
            return (
                <div className={`absolute ${topOffsetClass} left-1/2 -translate-x-1/2 ${widthClass} ${heightClass} border border-black/20 ${uniform.hatVariant === 1 ? 'rounded-full' : 'rounded-t-lg'} z-20 shadow-sm`} style={{ backgroundColor: plumeColor }}>
                    <div className="w-0.5 h-3/4 bg-white/25 mx-auto mt-1 rounded-full"></div>
                </div>
            );
        };

        const renderShakoTassel = () => {
            if (!uniform.hasShakoTassel || view === 'BACK') return null;
            return (
                <>
                    <div className="absolute bottom-1 inset-x-1 h-1 border-b-2 border-dotted pointer-events-none" style={{ borderColor: uniform.shoulderCordColor || '#fbbf24' }}></div>
                    <div className="absolute top-3 -right-1 flex flex-col items-center pointer-events-none z-30">
                        <div className="w-0.5 h-3.5" style={{ backgroundColor: uniform.shoulderCordColor || '#fbbf24' }}></div>
                        <div className="w-2 h-2 rounded-b-md border border-black/30" style={{ backgroundColor: uniform.shoulderCordColor || '#fbbf24' }}></div>
                    </div>
                </>
            );
        };

        const customHat = renderCustomAsset('HAT', hatStyle);
        if (customHat) {
            hatContent = customHat;
        } else {
            switch (hatStyle) {
                case 'shako':
                hatContent = (
                    <div className="w-12 h-10 relative border-2 border-black/40 shadow-lg" style={{ backgroundColor: uniform.hatColor }}>
                        {renderPlume('h-8', 'w-3.5', uniform.plumeStyle === 'fountain' || uniform.plumeStyle === 'tall_burst' ? '-top-10' : '-top-6')}
                        <div className="absolute top-2 w-full h-2 border-y border-black/15" style={{ backgroundColor: secondaryColor }}></div>
                        {uniform.hatVariant === 1 && <div className="absolute bottom-2 w-full h-1 bg-white/25"></div>}
                        {uniform.hatVariant === 2 && <div className="absolute top-0 w-full h-1.5" style={{ backgroundColor: '#fbbf24' }}></div>}
                        {view === 'FRONT' && !isSideView && <div className="absolute bottom-0.5 left-1 right-1 h-1.5 bg-black/75 rounded-b-full"></div>}
                        {view === 'FRONT' && isSideView && <div className="absolute -bottom-0.5 -right-3 w-6 h-1.5 bg-black/85 rounded-r-full border border-black/40"></div>}
                        {view === 'FRONT' && !isSideView && <div className="absolute top-1 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border border-black/30 shadow-sm flex items-center justify-center" style={{ backgroundColor: secondaryColor }}><div className="w-1.5 h-1.5 rounded-full bg-white/50"></div></div>}
                        {view === 'FRONT' && isSideView && <div className="absolute top-1 right-1 w-2.5 h-3 rounded-full border border-black/20" style={{ backgroundColor: secondaryColor }}></div>}
                        {renderShakoTassel()}
                    </div>
                );
                break;
            case 'tall_shako':
                hatOffset = "-top-8";
                hatContent = (
                    <div className="w-12 h-14 relative border-2 border-black/40 shadow-lg" style={{ backgroundColor: uniform.hatColor }}>
                        {renderPlume('h-10', 'w-4', uniform.plumeStyle === 'fountain' || uniform.plumeStyle === 'tall_burst' ? '-top-11' : '-top-8')}
                        {uniform.hatVariant === 1 && <div className="absolute top-8 w-full h-2 bg-white/20"></div>}
                        {uniform.hatVariant === 2 && <div className="absolute top-1 w-full h-1.5 border-y border-black/20" style={{ backgroundColor: '#fbbf24' }}></div>}
                        {view === 'FRONT' && !isSideView && <div className="absolute top-4 left-0 w-full h-8 border-b-4 border-l-4 border-r-4 border-transparent" style={{ borderColor: `transparent ${secondaryColor} ${secondaryColor} ${secondaryColor}` }}></div>}
                        {view === 'FRONT' && !isSideView && <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-sm rotate-45 border border-black/30" style={{ backgroundColor: '#fbbf24' }}></div>}
                        {view === 'FRONT' && !isSideView && <div className="absolute -bottom-0.5 inset-x-0.5 h-1.5 bg-black/80 rounded-b-full"></div>}
                        {view === 'FRONT' && isSideView && <div className="absolute -bottom-0.5 -right-3 w-6 h-1.5 bg-black/85 rounded-r-full border border-black/40"></div>}
                        {renderShakoTassel()}
                    </div>
                );
                break;
            case 'aussie':
                hatOffset = "-top-5";
                hatContent = (
                    <div className="relative flex justify-center items-end">
                        {/* Side Plume */}
                        {uniform.plumeColor !== 'transparent' && (
                            <div className="absolute -top-6 -left-1 w-3.5 h-9 rounded-t-full -rotate-[24deg] border border-black/30 shadow-sm z-20" style={{ backgroundColor: plumeColor }}>
                                <div className="w-0.5 h-6 bg-white/35 mx-auto mt-1 rounded-full"></div>
                            </div>
                        )}
                        {/* Slouch Wide Brim */}
                        <div className="w-20 h-4 absolute bottom-0 border-2 border-black/50 rounded-[50%] -rotate-6 shadow-md" style={{ backgroundColor: uniform.hatColor }}></div>
                        {/* Upturned Side Flap + Medallion */}
                        <div className="absolute bottom-1 left-0.5 w-4 h-5 border-2 border-black/40 rounded-t-full -rotate-12 z-20" style={{ backgroundColor: uniform.hatColor }}>
                            <div className="w-2 h-2 rounded-full bg-amber-300 border border-black/40 mx-auto mt-1"></div>
                        </div>
                        {/* Crown */}
                        <div className="w-11 h-8 mb-1.5 border-2 border-black/40 relative z-10 rounded-t-md shadow-inner" style={{ backgroundColor: uniform.hatColor }}>
                            <div className="absolute bottom-0 inset-x-0 h-2 border-y border-black/25" style={{ backgroundColor: secondaryColor }}></div>
                        </div>
                    </div>
                );
                break;
            case 'busby':
                hatOffset = "-top-9";
                hatContent = (
                    <div className="relative flex justify-center items-end">
                        {renderPlume('h-8', 'w-3', '-top-7')}
                        {/* Hanging Royal Flank Bag */}
                        <div className="w-4 h-9 absolute top-2 -right-2 rounded-b-full border-2 border-black/40 rotate-[-12deg] z-0" style={{ backgroundColor: secondaryColor }}>
                            <div className="w-2 h-2 rounded-full bg-amber-300 border border-black/40 mx-auto mt-5"></div>
                        </div>
                        {/* Rounded Tall Plush Crown */}
                        <div className="w-13 h-14 border-2 border-black/50 rounded-t-[45%] rounded-b-md relative z-10 shadow-xl" style={{ backgroundColor: uniform.hatColor, backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(0,0,0,0.18) 2px, rgba(0,0,0,0.18) 3px)' }}>
                            {view === 'FRONT' && !isSideView && (
                                <div className="absolute bottom-2 inset-x-1 h-2 border-b-2 rounded-b-full" style={{ borderColor: '#fbbf24' }}></div>
                            )}
                            {renderShakoTassel()}
                        </div>
                    </div>
                );
                break;
            case 'visor_cap':
                hatOffset = "-top-4";
                hatContent = (
                    <div className="relative flex flex-col items-center">
                        {/* Flared Peaked Officer Crown */}
                        <div className="w-14 h-7 rounded-t-[40%] border-2 border-black/50 relative shadow-md flex flex-col justify-end overflow-hidden" style={{ backgroundColor: uniform.hatColor }}>
                            <div className="w-full h-2 border-t border-black/30" style={{ backgroundColor: secondaryColor }}></div>
                            {view === 'FRONT' && !isSideView && (
                                <div className="absolute top-1 left-1/2 -translate-x-1/2 w-4 h-3.5 rounded-t-full rounded-b-md border border-black/40 flex items-center justify-center" style={{ backgroundColor: '#fbbf24' }}>
                                    <div className="w-1.5 h-1.5 rounded-full bg-white/70"></div>
                                </div>
                            )}
                        </div>
                        {/* Glossy Dark Officer Visor */}
                        {view === 'FRONT' && (
                            <div className={`h-2 bg-slate-950 border border-black shadow-sm -mt-0.5 ${isSideView ? 'w-7 translate-x-4 rounded-r-full' : 'w-12 rounded-b-full'}`}>
                                <div className="w-3/4 h-[1px] bg-white/35 mx-auto mt-[1px]"></div>
                            </div>
                        )}
                    </div>
                );
                break;
            case 'stetson':
                hatOffset = "-top-4";
                hatContent = (
                    <div className="relative flex justify-center items-end">
                        <div className="w-20 h-4 absolute bottom-0 border-2 border-black/40" style={{ backgroundColor: uniform.hatColor, borderRadius: '50%' }}></div>
                        <div className="w-10 h-8 mb-2 border-2 border-black/40 relative z-10 overflow-hidden" style={{ backgroundColor: uniform.hatColor, borderRadius: '4px 4px 0 0' }}>
                            <div className="absolute bottom-0 inset-x-0 h-2 border-t border-black/25" style={{ backgroundColor: secondaryColor }}></div>
                            <div className="absolute top-1 left-1/2 -translate-x-1/2 w-3 h-1 bg-black/25 rounded-full"></div>
                        </div>
                    </div>
                );
                break;
            case 'beret':
                hatOffset = "-top-2";
                hatContent = (
                    <div className="w-14 h-6 relative border-2 border-black/40 rounded-tl-full rounded-tr-full transform -skew-x-12" style={{ backgroundColor: uniform.hatColor }}>
                        <div className="absolute left-2 bottom-1 w-2 h-2 rounded-full border border-black/20" style={{backgroundColor: secondaryColor}}></div>
                    </div>
                );
                break;
            case 'pride_hat':
                hatOffset = "-top-3";
                hatContent = (
                    <div className="relative">
                        <div className="w-12 h-6 rounded-t-lg border-2 border-black/40 flex items-center justify-center overflow-hidden" style={{ backgroundColor: uniform.hatColor }}>
                            <div className="text-[5px] font-black text-white drop-shadow-md uppercase tracking-widest truncate px-1" style={{ color: secondaryColor }}>
                                {schoolAcronym}
                            </div>
                        </div>
                        {view === 'FRONT' && <div className={`h-2 bg-black/80 absolute bottom-0 ${isSideView ? '-right-4 w-7 rounded-r-full' : 'w-10 -right-2 transform rotate-12'}`}></div>}
                        {view === 'BACK' && <div className="absolute bottom-1 w-full h-1 bg-black/20"></div>}
                    </div>
                );
                break;
            case 'cap':
                hatOffset = "-top-3";
                hatContent = (
                    <div className="relative">
                        <div className="w-12 h-6 rounded-t-lg border-2 border-black/40" style={{ backgroundColor: uniform.hatColor }}></div>
                        {view === 'FRONT' && <div className={`h-2 bg-black/80 absolute bottom-0 ${isSideView ? '-right-4 w-7 rounded-r-full' : 'w-10 -right-2 transform rotate-12'}`}></div>}
                        {view === 'BACK' && <div className="absolute bottom-1 w-full h-1 bg-black/20"></div>}
                    </div>
                );
                break;
            case 'bearskin':
                hatOffset = "-top-10";
                hatContent = (
                    <div className="w-14 h-16 relative border-2 border-black/50 shadow-xl rounded-t-full" style={{ backgroundColor: uniform.hatColor, backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(0,0,0,0.22) 2px, rgba(0,0,0,0.22) 3px)' }}>
                        {uniform.plumeColor !== 'transparent' && (
                            <div className="absolute top-3 -left-1.5 w-3 h-9 rounded-full border border-black/30 -rotate-6 shadow" style={{ backgroundColor: plumeColor }}></div>
                        )}
                        {view === 'FRONT' && !isSideView && (
                            <div className="absolute bottom-1.5 inset-x-1 h-2 border-b-2 rounded-b-full" style={{ borderColor: '#fbbf24' }}></div>
                        )}
                        {renderShakoTassel()}
                    </div>
                );
                break;
            case 'bucket':
                hatOffset = "-top-4";
                hatContent = (
                    <div className="relative flex justify-center items-end">
                        <div className="w-16 h-4 absolute bottom-0 border-2 border-black/40" style={{ backgroundColor: uniform.hatColor, borderRadius: '50%' }}></div>
                        <div className="w-12 h-6 mb-2 border-2 border-black/40 relative z-10" style={{ backgroundColor: uniform.hatColor, borderRadius: '4px 4px 0 0' }}></div>
                    </div>
                );
                break;
            case 'bowler':
                hatOffset = "-top-5";
                hatContent = (
                    <div className="relative flex justify-center items-end">
                        <div className="w-16 h-3 absolute bottom-0 border-2 border-black/40 shadow-sm" style={{ backgroundColor: uniform.hatColor, borderRadius: '50%' }}></div>
                        <div className="w-10 h-8 mb-1 border-2 border-black/40 relative z-10 rounded-t-full shadow-inner" style={{ backgroundColor: uniform.hatColor }}>
                            <div className="absolute bottom-1 w-full h-2 flex items-center justify-center" style={{ backgroundColor: secondaryColor }}>
                                <div className="w-2 h-1 bg-white/50 rounded-full"></div>
                            </div>
                            <div className="absolute top-1 left-2 w-2 h-2 bg-white/20 rounded-full"></div>
                        </div>
                    </div>
                );
                break;
            case 'fedora':
                hatOffset = "-top-5";
                hatContent = (
                    <div className="relative flex justify-center items-end">
                        <div className="w-18 h-4 absolute bottom-0 border-2 border-black/40 shadow-sm" style={{ backgroundColor: uniform.hatColor, borderRadius: '50%' }}></div>
                        <div className="w-10 h-8 mb-1 border-2 border-black/40 relative z-10 shadow-inner" style={{ backgroundColor: uniform.hatColor, borderRadius: '4px 4px 0 0' }}>
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-3 bg-black/30 rounded-b-full"></div>
                            <div className="absolute top-1 left-1 w-2 h-4 bg-black/20 rounded-full transform -rotate-12"></div>
                            <div className="absolute top-1 right-1 w-2 h-4 bg-black/20 rounded-full transform rotate-12"></div>
                            <div className="absolute bottom-1 w-full h-2 flex items-center justify-start pl-1" style={{ backgroundColor: secondaryColor }}>
                                <div className="w-1 h-3 bg-white/80 transform rotate-45 -translate-y-1"></div>
                            </div>
                        </div>
                    </div>
                );
                break;
            case 'trilby':
                hatOffset = "-top-4";
                hatContent = (
                    <div className="relative flex justify-center items-end">
                        <div className="w-14 h-3 absolute bottom-0 border-2 border-black/40 shadow-sm transform -rotate-6" style={{ backgroundColor: uniform.hatColor, borderRadius: '50%' }}></div>
                        <div className="w-9 h-7 mb-1 border-2 border-black/40 relative z-10 shadow-inner" style={{ backgroundColor: uniform.hatColor, borderRadius: '4px 4px 0 0' }}>
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-2 bg-black/30 rounded-b-full"></div>
                            <div className="absolute bottom-1 w-full h-1.5" style={{ backgroundColor: secondaryColor }}></div>
                            <div className="absolute top-1 left-1 w-1 h-3 bg-white/20 rounded-full transform -rotate-12"></div>
                        </div>
                    </div>
                );
                break;
            }
        }

        return (
            <div className={`absolute ${hatOffset} w-full flex justify-center`} style={{ zIndex: hatTransform.zIndex || 50, transform: `translate(${xVal + (hatTransform.x || 0)}px, ${yVal + (hatTransform.y || 0)}px) scale(${baseScale * scaleX * (hatTransform.scaleX || 1)}, ${baseScale * scaleY * (hatTransform.scaleY || 1)})` }}>
                {hatContent}
            </div>
        );
    };

    const renderCape = () => {
        // ... (existing cape logic)
        if (!capeType || capeType === 'none' || instrument === InstrumentType.MAJORETTE) return null;
        
        const zIndex = view === 'BACK' ? 40 : 10;
        
        const styleProps: React.CSSProperties = {
            backgroundColor: capeColor,
            transformOrigin: 'top center',
            animation: isPlaying ? 'sway 2s infinite ease-in-out' : 'none'
        };

        return (
            <div className={`absolute top-14 left-1/2 -translate-x-1/2 pointer-events-none`} style={{ zIndex, width: torsoWidth + 12 }}>
                {capeType === 'short' && (
                    <div 
                        className="w-full h-24 border-x-2 border-black/20 shadow-lg"
                        style={{ 
                            ...styleProps,
                            clipPath: 'polygon(15% 0, 85% 0, 100% 80%, 50% 100%, 0 80%)'
                        }}
                    >
                        <div className="w-full h-full bg-gradient-to-b from-black/10 to-transparent"></div>
                    </div>
                )}
                {capeType === 'long' && (
                    <div 
                        className="w-full h-48 border-x-2 border-black/20 shadow-xl"
                        style={{ 
                            ...styleProps,
                            clipPath: 'polygon(15% 0, 85% 0, 100% 100%, 0 100%)'
                        }}
                    >
                        <div className="w-full h-full bg-gradient-to-b from-black/10 to-transparent"></div>
                    </div>
                )}
                {capeType === 'side' && (
                    <div 
                        className="w-full h-40 border-r-2 border-black/20 shadow-lg"
                        style={{ 
                            ...styleProps,
                            clipPath: view === 'BACK' ? 'polygon(0 0, 50% 0, 80% 100%, 20% 90%)' : 'polygon(50% 0, 100% 0, 80% 90%, 20% 100%)', // Flip for view
                            transformOrigin: view === 'BACK' ? 'top left' : 'top right'
                        }}
                    >
                        <div className="w-full h-full bg-gradient-to-b from-black/10 to-transparent"></div>
                    </div>
                )}
                {view === 'BACK' && uniform.logoPlacement?.enabled && (uniform.logoPlacement.position === 'BACK' || uniform.logoPlacement.position === 'CAPE') && activeLogoGrid && (
                    <div className="absolute top-4 left-1/2 opacity-80 z-30 pointer-events-none"
                         style={{ 
                             transform: `translate(calc(-50% + ${uniform.logoPlacement.logoXOffset || 0}px), ${uniform.logoPlacement.logoYOffset || 0}px) scale(${uniform.logoPlacement.logoXScale || 1}, ${uniform.logoPlacement.logoYScale || 1})`
                         }}
                    >
                         <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${Math.sqrt(activeLogoGrid.length)}, 1fr)`, width: '40px', height: '40px' }}>
                            {activeLogoGrid.map((c, i) => <div key={i} style={{ backgroundColor: c }}></div>)}
                         </div>
                         {activeLogoText && (
                             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                 <span className="font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]" style={{ fontSize: '16px', WebkitTextStroke: '1px black' }}>
                                     {activeLogoText}
                                 </span>
                             </div>
                         )}
                    </div>
                )}
                {view === 'BACK' && uniform.logoPlacement?.customText && (uniform.logoPlacement.position === 'BACK' || uniform.logoPlacement.position === 'CAPE') && (
                     <div 
                        className="absolute top-20 left-1/2 text-center text-[6px] font-black uppercase text-white/90 px-1 z-40 pointer-events-none"
                        style={{ 
                            fontFamily: uniform.logoPlacement.font || 'inherit',
                            writingMode: uniform.logoPlacement.textOrientation === 'VERTICAL' ? 'vertical-rl' : 'horizontal-tb',
                            textOrientation: uniform.logoPlacement.textOrientation === 'VERTICAL' ? 'upright' : 'mixed',
                            transform: `translate(calc(-50% + ${uniform.logoPlacement.textXOffset || 0}px), ${uniform.logoPlacement.textYOffset || 0}px) scale(${uniform.logoPlacement.textScale || 1}) ${uniform.logoPlacement.textOrientation === 'DIAGONAL' ? 'rotate(-45deg)' : ''}`,
                            color: uniform.logoPlacement.fontColor || '#ffffff'
                        }}
                     >
                         {uniform.logoPlacement.customText}
                     </div>
                )}
            </div>
        );
    };

    const renderJacket = () => {
        // ... (existing jacket logic)
        const customJacket = renderCustomAsset('JACKET', jacketStyle);
        if (customJacket) {
            return (
                <div className="h-full relative overflow-hidden border-2 border-black/40 shadow-[4px_4px_0_rgba(0,0,0,0.3)]"
                     style={{ 
                         backgroundColor: jacketColor, 
                         width: torsoWidth,
                         transform: `translate(${jacketTransform.x || 0}px, ${jacketTransform.y || 0}px) scale(${jacketTransform.scaleX || 1}, ${jacketTransform.scaleY || 1})`,
                         transformOrigin: 'top center'
                     }}>
                    {customJacket}
                </div>
            );
        }

        if (instrument === InstrumentType.MAJORETTE) {
            return (
                <div className="relative z-30" style={{ 
                    width: torsoWidth,
                    transform: `translate(${jacketTransform.x || 0}px, ${jacketTransform.y || 0}px) scale(${jacketTransform.scaleX || 1}, ${jacketTransform.scaleY || 1})`,
                    transformOrigin: 'top center'
                }}>
                    {/* Leotard Body */}
                    <div className="h-[120%] relative overflow-hidden border-2 border-black/40 shadow-[4px_4px_0_rgba(0,0,0,0.3)] rounded-b-3xl"
                         style={{ backgroundColor: jacketColor }}>
                        {/* Sparkle effect */}
                        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9InRyYW5zcGFyZW50Ii8+PGNpcmNsZSBjeD0iMiIgY3k9IjIiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC44KSIvPjwvc3ZnPg==')] opacity-90 animate-pulse mix-blend-overlay"></div>
                        <div className="absolute inset-0 bg-gradient-to-tr from-white/30 via-transparent to-white/50 pointer-events-none"></div>
                        <div className="absolute top-0 w-full h-full border-x-4 border-transparent" style={{ borderColor: `transparent ${secondaryColor} transparent transparent` }}></div>
                        {/* Sequin pattern */}
                        <div className="absolute inset-0 opacity-60" style={{ backgroundImage: `radial-gradient(${secondaryColor} 1.5px, transparent 1.5px)`, backgroundSize: '5px 5px' }}></div>
                        {/* Center design */}
                        <div className="absolute top-2 bottom-4 left-1/2 -translate-x-1/2 w-4 bg-white/30 rounded-full blur-[1px]"></div>
                    </div>
                    {/* Fringe / Skirt */}
                    <div className="absolute -bottom-4 left-[-10%] w-[120%] h-6 flex justify-around items-start overflow-hidden z-[-1]">
                        {[...Array(10)].map((_, i) => (
                            <div key={i} className="w-1.5 h-full bg-gradient-to-b from-white to-transparent rounded-b-full opacity-80" style={{ backgroundColor: secondaryColor, transform: `rotate(${(i - 4.5) * 5}deg)` }}></div>
                        ))}
                    </div>
                </div>
            );
        }

        return (
            <div className="h-full relative overflow-hidden border-2 border-black/40 shadow-[4px_4px_0_rgba(0,0,0,0.3)]"
                 style={{ 
                     backgroundColor: jacketColor, 
                     width: torsoWidth,
                     transform: `translate(${jacketTransform.x || 0}px, ${jacketTransform.y || 0}px) scale(${jacketTransform.scaleX || 1}, ${jacketTransform.scaleY || 1})`,
                     transformOrigin: 'top center'
                 }}>
                
                <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-black/20 pointer-events-none"></div>
                
                {view === 'BACK' ? (
                    <>
                        {jacketStyle === 'hoodie' && (
                            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-10 rounded-b-xl bg-black/20 border-b border-black/10"></div>
                        )}
                        {(!capeType || capeType === 'none' || capeType === 'side') && uniform.logoPlacement?.position === 'BACK' && uniform.logoPlacement.enabled && activeLogoGrid && (
                            <div className="absolute top-4 left-1/2 -translate-x-1/2 scale-[0.4] relative"
                                style={{ transform: `translate(${uniform.logoPlacement.logoXOffset || 0}px, ${uniform.logoPlacement.logoYOffset || 0}px) scale(0.4)` }}
                            >
                                 <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${Math.sqrt(activeLogoGrid.length)}, 1fr)`, width: '40px', height: '40px' }}>
                                    {activeLogoGrid.map((c, i) => <div key={i} style={{ backgroundColor: c }}></div>)}
                                 </div>
                                 {activeLogoText && (
                                     <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                         <span className="font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]" style={{ fontSize: '16px', WebkitTextStroke: '1px black' }}>
                                             {activeLogoText}
                                         </span>
                                     </div>
                                 )}
                            </div>
                        )}
                        {uniform.logoPlacement?.customText && (!capeType || capeType === 'none') && (
                             <div 
                                className="absolute bottom-4 w-full text-center text-[6px] font-black uppercase text-white/90 px-1 z-20"
                                style={{ 
                                    fontFamily: uniform.logoPlacement.font || 'inherit',
                                    writingMode: uniform.logoPlacement.textOrientation === 'VERTICAL' ? 'vertical-rl' : 'horizontal-tb',
                                    textOrientation: uniform.logoPlacement.textOrientation === 'VERTICAL' ? 'upright' : 'mixed',
                                    transform: `translate(${uniform.logoPlacement.textXOffset || 0}px, ${uniform.logoPlacement.textYOffset || 0}px) scale(${uniform.logoPlacement.textScale || 1}) ${uniform.logoPlacement.textOrientation === 'DIAGONAL' ? 'rotate(-45deg)' : ''}`,
                                    color: uniform.logoPlacement.fontColor || '#ffffff'
                                }}
                             >
                                 {uniform.logoPlacement.customText}
                             </div>
                        )}
                        {uniform.backDesign && uniform.backDesign !== 'none' && (!capeType || capeType === 'none') && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-80 z-0">
                                {uniform.backDesign === 'stripes' && <div className="w-full h-full" style={{ backgroundImage: `repeating-linear-gradient(90deg,transparent,transparent 10px,${secondaryColor} 10px,${secondaryColor} 20px)`, opacity: 0.5 }}></div>}
                                {uniform.backDesign === 'chevron' && <div className="w-full h-1/2 border-b-8 transform rotate-45 translate-y-4 scale-150" style={{ borderColor: secondaryColor }}></div>}
                                {uniform.backDesign === 'diamond' && <div className="w-8 h-8 border-4 transform rotate-45" style={{ borderColor: secondaryColor }}></div>}
                                {uniform.backDesign === 'star' && <div className="text-2xl" style={{ color: secondaryColor }}>★</div>}
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        {jacketStyle === 'pride_shirt' && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <div className="text-[10px] font-black text-white drop-shadow-md uppercase tracking-widest truncate px-1 w-full text-center" style={{ color: secondaryColor }}>
                                    {prideText}
                                </div>
                                {prideYear && (
                                    <div className="text-[6px] font-bold text-white drop-shadow-md" style={{ color: secondaryColor }}>
                                        EST. {prideYear}
                                    </div>
                                )}
                            </div>
                        )}
                        {jacketStyle === 'varsity' && (
                            <div className="absolute inset-0 flex flex-col items-center">
                                <div className="h-full border-r border-l w-4 border-gray-400/30 flex flex-col items-center gap-2 pt-2">
                                    <div className="w-1.5 h-1.5 rounded-full" style={{backgroundColor: secondaryColor}}></div>
                                    <div className="w-1.5 h-1.5 rounded-full" style={{backgroundColor: secondaryColor}}></div>
                                    <div className="w-1.5 h-1.5 rounded-full" style={{backgroundColor: secondaryColor}}></div>
                                </div>
                                {uniform.logoPlacement?.customText ? (
                                    <div
                                        className="absolute top-1.5 left-1/2 -translate-x-1/2 px-1 py-0.2 rounded-sm text-[7px] font-black tracking-tight leading-none whitespace-nowrap shadow border border-black/40"
                                        style={{
                                            color: uniform.logoPlacement.fontColor || secondaryColor,
                                            backgroundColor: 'rgba(0,0,0,0.45)',
                                        }}
                                    >
                                        {uniform.logoPlacement.customText}
                                    </div>
                                ) : (
                                    <div className="absolute top-2 left-1 text-[8px] font-black drop-shadow-md" style={{color: secondaryColor}}>
                                        {uniform.name.charAt(0)}
                                    </div>
                                )}
                            </div>
                        )}
                        {jacketStyle === 'frat_jacket' && (
                            <div className="absolute inset-0 flex flex-col items-center overflow-hidden">
                                {/* Satin highlight sheen */}
                                <div
                                    className="absolute inset-0 opacity-25 pointer-events-none"
                                    style={{ background: 'linear-gradient(115deg, transparent 20%, rgba(255,255,255,0.6) 40%, transparent 55%)' }}
                                />
                                {/* Striped ribbed stand collar */}
                                <div className="absolute top-0 inset-x-0 h-2 border-b border-black/40 flex flex-col justify-between" style={{ backgroundColor: secondaryColor }}>
                                    <div className="w-full h-[1px] opacity-60" style={{ backgroundColor: jacketColor }} />
                                </div>
                                {/* Center snap-button jacket placket */}
                                <div className="h-full w-3.5 bg-black/20 border-x border-white/25 flex flex-col items-center justify-center gap-2 pt-2 pb-2">
                                    <div className="w-1.5 h-1.5 rounded-full border border-black/40 shadow-sm" style={{ backgroundColor: secondaryColor }} />
                                    <div className="w-1.5 h-1.5 rounded-full border border-black/40 shadow-sm" style={{ backgroundColor: secondaryColor }} />
                                    <div className="w-1.5 h-1.5 rounded-full border border-black/40 shadow-sm" style={{ backgroundColor: secondaryColor }} />
                                </div>
                                {/* Left chest Greek crest patch */}
                                <div
                                    className="absolute top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-sm border text-[7.5px] font-black tracking-wider leading-none whitespace-nowrap shadow-md"
                                    style={{
                                        color: uniform.logoPlacement?.fontColor || secondaryColor,
                                        backgroundColor: 'rgba(0,0,0,0.62)',
                                        borderColor: secondaryColor,
                                    }}
                                >
                                    {uniform.logoPlacement?.customText || 'ΑΩΝ'}
                                </div>
                                {/* Diagonal welt pocket trim */}
                                <div className="absolute bottom-3 left-1 w-2 h-[2px] -rotate-45 opacity-80" style={{ backgroundColor: secondaryColor }} />
                                <div className="absolute bottom-3 right-1 w-2 h-[2px] rotate-45 opacity-80" style={{ backgroundColor: secondaryColor }} />
                                {/* Striped ribbed bottom jacket hem */}
                                <div className="absolute bottom-0 inset-x-0 h-2 border-t border-black/40 flex items-center" style={{ backgroundColor: secondaryColor }}>
                                    <div className="w-full h-[2px]" style={{ backgroundColor: jacketColor }} />
                                </div>
                            </div>
                        )}
                        {jacketStyle === 'hbcu_heritage' && (
                            <div className="absolute inset-0">
                                <div 
                                    className="absolute top-0 right-0 w-full h-full opacity-90"
                                    style={{ 
                                        background: uniform.jacketVariant === 1 
                                            ? `repeating-linear-gradient(90deg, ${secondaryColor} 0px, ${secondaryColor} 2px, ${tieColor} 2px, ${tieColor} 4px)`
                                            : `repeating-linear-gradient(45deg, ${secondaryColor} 0px, ${secondaryColor} 5px, ${tieColor} 5px, ${tieColor} 10px)` 
                                    }}
                                ></div>
                                <div className="absolute top-0 bottom-0 left-2 right-2" style={{ backgroundColor: jacketColor }}></div>
                                <div className="absolute top-0 inset-x-0 h-2.5 border-b border-black/30" style={{ backgroundColor: secondaryColor }}></div>
                                <div className="absolute top-3 bottom-2 left-1/2 -translate-x-1/2 flex flex-col justify-evenly">
                                    {[0, 1, 2].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full border border-black/40" style={{ backgroundColor: '#fbbf24' }}></div>)}
                                </div>
                            </div>
                        )}
                        {jacketStyle === 'windbreaker' && (
                            <div className="absolute inset-0 flex flex-col">
                                <div className="h-1/3 w-full" style={{ backgroundColor: jacketColor }}></div>
                                <div className="h-1/3 w-full border-y-2 border-white/50" style={{ backgroundColor: secondaryColor }}></div>
                                <div className="h-1/3 w-full" style={{ backgroundColor: tieColor }}></div>
                            </div>
                        )}
                        {jacketStyle === 'classic' && (
                            <>
                                <div className="absolute top-0 inset-x-0 h-2 border-b border-black/25" style={{ backgroundColor: secondaryColor }}></div>
                                <div className="absolute top-2 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-black/20"></div>
                                <div className="absolute top-3 bottom-3 left-1/2 -translate-x-1/2 flex flex-col justify-evenly">
                                    {[0, 1, 2].map(i => <div key={i} className="w-1 h-1 rounded-full border border-black/30" style={{ backgroundColor: '#fbbf24' }}></div>)}
                                </div>
                                {uniform.jacketVariant === 1 && (
                                    <>
                                        <div className="absolute top-2 bottom-0 left-1/4 w-0.5" style={{ backgroundColor: secondaryColor }}></div>
                                        <div className="absolute top-2 bottom-0 right-1/4 w-0.5" style={{ backgroundColor: secondaryColor }}></div>
                                    </>
                                )}
                                {uniform.jacketVariant === 2 && (
                                    <div className="absolute bottom-0 inset-x-0 h-1.5" style={{ backgroundColor: secondaryColor }}></div>
                                )}
                            </>
                        )}
                        {jacketStyle === 'suit' && (
                            <div className="absolute top-0 w-full h-full flex flex-col items-center">
                                <div className="w-4 h-16 absolute top-0 border-x border-gray-300" style={{backgroundColor: secondaryColor}}></div>
                                <div className="w-2 h-10 absolute top-0 border border-black/20" style={{backgroundColor: tieColor}}></div>
                                <div className="w-full h-full border-l-[12px] border-r-[12px] border-transparent" style={{ borderColor: `${jacketColor} transparent` }}></div>
                                <div className="absolute top-12 w-1 h-1 bg-black/50 rounded-full"></div>
                            </div>
                        )}
                        {jacketStyle === 'polo' && (
                            <div className="absolute top-0 w-full h-full flex flex-col items-center">
                                <div className="absolute top-0 w-full h-4 flex justify-between px-1">
                                    <div className="w-5 h-full bg-black/10 transform skew-x-12 origin-top-right rounded-bl-md"></div>
                                    <div className="w-5 h-full bg-black/10 transform -skew-x-12 origin-top-left rounded-br-md"></div>
                                </div>
                                <div className="w-3 h-10 bg-black/10 absolute top-2 border-b border-black/10">
                                    <div className="w-1 h-1 bg-white/50 rounded-full mx-auto mt-2"></div>
                                    <div className="w-1 h-1 bg-white/50 rounded-full mx-auto mt-2"></div>
                                </div>
                            </div>
                        )}
                        {jacketStyle === 'hoodie' && (
                            <div className="absolute top-0 w-full h-full flex flex-col items-center">
                                <div className="w-1 h-6 bg-white/80 absolute top-2 left-4 transform rotate-6 shadow-sm"></div>
                                <div className="w-1 h-6 bg-white/80 absolute top-2 right-4 transform -rotate-6 shadow-sm"></div>
                                <div className="absolute bottom-0 w-10 h-6 bg-black/20 rounded-t-lg border-t border-black/10"></div>
                            </div>
                        )}
                        {jacketStyle === 'sash' && (
                            <div className="absolute inset-0 bg-transparent">
                                <div className="absolute top-[-10px] left-[-10px] w-32 h-8 bg-white border-y border-black/20 transform rotate-45" style={{ backgroundColor: secondaryColor }}></div>
                            </div>
                        )}
                        {jacketStyle === 'vest' && (
                            <>
                                <div className="absolute top-0 left-0 w-2 h-6 bg-white" style={{backgroundColor: appearance.skinColor}}></div> 
                                <div className="absolute top-0 right-0 w-2 h-6 bg-white" style={{backgroundColor: appearance.skinColor}}></div>
                                <div className="absolute inset-x-2 top-0 bottom-0 border-x border-black/20" style={{ backgroundColor: jacketColor }}>
                                    <div className="w-full h-full flex flex-col items-center pt-2 gap-2">
                                        <div className="w-1 h-1 rounded-full bg-black/30"></div>
                                        <div className="w-1 h-1 rounded-full bg-black/30"></div>
                                        <div className="w-1 h-1 rounded-full bg-black/30"></div>
                                    </div>
                                </div>
                            </>
                        )}
                        {jacketStyle === 'military' && (
                            <div className="flex flex-col items-center pt-2 gap-2 w-full relative">
                                <div className="w-full h-1 opacity-50" style={{ backgroundColor: secondaryColor }}></div>
                                <div className="w-8 h-0.5" style={{ backgroundColor: secondaryColor }}></div>
                                <div className="w-8 h-0.5" style={{ backgroundColor: secondaryColor }}></div>
                                <div className="w-8 h-0.5" style={{ backgroundColor: secondaryColor }}></div>
                                {uniform.jacketVariant === 1 && (
                                    <>
                                        <div className="absolute top-2 left-1 w-1.5 h-6 rounded-sm" style={{ backgroundColor: secondaryColor }}></div>
                                        <div className="absolute top-2 right-1 w-1.5 h-6 rounded-sm" style={{ backgroundColor: secondaryColor }}></div>
                                    </>
                                )}
                            </div>
                        )}
                        {jacketStyle === 'tracksuit' && (
                            <div className="absolute left-2 w-1 h-full" style={{ backgroundColor: secondaryColor }}></div>
                        )}
                        {jacketStyle === 'unitard' && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center border-x-2 border-white/20">
                                <div className="w-full h-1/2 bg-gradient-to-b from-transparent to-black/10"></div>
                            </div>
                        )}
                        {jacketStyle === 'dress' && (
                            <div className="absolute top-0 w-full h-[150%] bg-inherit rounded-b-3xl border-b-4 border-black/10 z-10 shadow-md">
                                <div className="absolute top-0 w-full h-full border-x-4 border-transparent" style={{ borderColor: `transparent ${secondaryColor} transparent transparent` }}></div>
                            </div>
                        )}
                        {jacketStyle === 'bodysuit' && (
                            <div className="absolute inset-0 flex flex-col items-center">
                                <div className="w-3/4 h-full border-x-2 border-white/30 bg-black/5"></div>
                                <div className="absolute bottom-0 w-full h-4 bg-black/20 rounded-t-full"></div>
                            </div>
                        )}
                        {jacketStyle === 'bodysuit_no_sleeves' && (
                            <div className="absolute inset-0 flex flex-col items-center">
                                <div className="absolute top-0 left-0 w-2 h-full" style={{backgroundColor: appearance.skinColor}}></div>
                                <div className="absolute top-0 right-0 w-2 h-full" style={{backgroundColor: appearance.skinColor}}></div>
                                <div className="w-3/4 h-full border-x-2 border-white/30 bg-black/5 relative z-10"></div>
                                <div className="absolute bottom-0 w-full h-4 bg-black/20 rounded-t-full z-20"></div>
                                <div className="absolute top-0 w-full h-4 bg-black/10 rounded-b-full z-20"></div>
                            </div>
                        )}
                        {jacketStyle === 'tunic' && (
                            <div className="absolute top-0 w-full h-[120%] bg-inherit border-b-4 border-black/20 z-10 shadow-sm">
                                <div className="absolute bottom-2 w-full h-2" style={{ backgroundColor: secondaryColor }}></div>
                            </div>
                        )}
                        {jacketStyle === 'tuxedo' && (
                            <div className="absolute inset-0 flex flex-col items-center">
                                <div className="w-1/2 h-full border-x border-black/20" style={{backgroundColor: secondaryColor}}>
                                    <div className="w-full h-4 flex justify-center items-center mt-2" style={{backgroundColor: tieColor}}>
                                        <div className="w-2 h-1" style={{backgroundColor: secondaryColor}}></div>
                                    </div>
                                    <div className="w-1 h-1 rounded-full mx-auto mt-2" style={{backgroundColor: tieColor}}></div>
                                    <div className="w-1 h-1 rounded-full mx-auto mt-2" style={{backgroundColor: tieColor}}></div>
                                </div>
                                <div className="absolute top-0 left-0 w-1/4 h-full rounded-br-full" style={{backgroundColor: jacketColor}}></div>
                                <div className="absolute top-0 right-0 w-1/4 h-full rounded-bl-full" style={{backgroundColor: jacketColor}}></div>
                            </div>
                        )}
                        {jacketStyle === 'blazer' && (
                            <div className="absolute inset-0 flex flex-col items-center">
                                <div className="w-1/2 h-full border-x border-black/20" style={{ backgroundColor: secondaryColor }}>
                                    <div className="w-full h-full flex flex-col items-center pt-4 gap-2">
                                        <div className="w-1 h-1 rounded-full" style={{ backgroundColor: tieColor }}></div>
                                        <div className="w-1 h-1 rounded-full" style={{ backgroundColor: tieColor }}></div>
                                    </div>
                                </div>
                                <div className="absolute top-0 left-0 w-1/4 h-full rounded-br-lg border-r border-black/20" style={{ backgroundColor: jacketColor }}></div>
                                <div className="absolute top-0 right-0 w-1/4 h-full rounded-bl-lg border-l border-black/20" style={{ backgroundColor: jacketColor }}></div>
                            </div>
                        )}
                        {jacketStyle === 'sweater' && (
                            <div className="absolute inset-0 bg-inherit border-b-4 border-black/20 flex flex-col items-center justify-center">
                                <div className="w-full h-full bg-[repeating-linear-gradient(45deg,transparent,transparent_5px,rgba(0,0,0,0.1)_5px,rgba(0,0,0,0.1)_10px)]"></div>
                                <div className="absolute top-0 w-full h-2 bg-black/10"></div>
                                <div className="absolute bottom-0 w-full h-2 bg-black/10"></div>
                            </div>
                        )}
                        {jacketStyle === 'tank_top' && (
                            <div className="absolute inset-0 flex flex-col items-center">
                                <div className="absolute top-0 left-0 w-2 h-full" style={{backgroundColor: appearance.skinColor}}></div>
                                <div className="absolute top-0 right-0 w-2 h-full" style={{backgroundColor: appearance.skinColor}}></div>
                                <div className="w-3/4 h-full bg-inherit border-x border-black/20 relative z-10"></div>
                                <div className="absolute top-0 w-full h-4 bg-black/10 rounded-b-full z-20"></div>
                            </div>
                        )}
                        {jacketStyle === 'crop_top' && (
                            <>
                                <div className="absolute top-0 w-full h-2/3 bg-inherit border-b border-black/20 shadow-sm z-10"></div>
                                <div className="absolute bottom-0 w-full h-1/3 z-20" style={{ backgroundColor: appearance.skinColor }}></div>
                            </>
                        )}
                        {jacketStyle === 'double_breasted' && (
                            <div className="absolute inset-0 flex flex-col items-center">
                                {/* High stand collar */}
                                <div className="w-full h-2.5 border-b border-black/40" style={{ backgroundColor: secondaryColor }}></div>
                                {/* Contrast center front panel */}
                                <div className="absolute top-2.5 bottom-0 left-1/2 -translate-x-1/2 w-5 border-x border-black/30 bg-black/15"></div>
                                {/* Twin rows of metallic buttons */}
                                <div className="absolute top-3.5 left-1/2 -translate-x-1/2 w-6 flex justify-between px-0.5">
                                    <div className="flex flex-col gap-2">
                                        {[0, 1, 2, 3].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full border border-black/50 shadow-sm" style={{ backgroundColor: '#fbbf24' }}></div>)}
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        {[0, 1, 2, 3].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full border border-black/50 shadow-sm" style={{ backgroundColor: '#fbbf24' }}></div>)}
                                    </div>
                                </div>
                                {uniform.jacketVariant === 1 && (
                                    <div className="absolute bottom-0 inset-x-0 h-2 border-t border-black/30" style={{ backgroundColor: secondaryColor }}></div>
                                )}
                            </div>
                        )}
                        {jacketStyle === 'chevron_coat' && (
                            <div className="absolute inset-0 overflow-hidden">
                                {/* High collar */}
                                <div className="absolute top-0 inset-x-0 h-2 border-b border-black/30" style={{ backgroundColor: secondaryColor }}></div>
                                {/* Upper V-Chevron Stripe */}
                                <div className="absolute top-2 inset-x-0 h-9" style={{ backgroundColor: secondaryColor, clipPath: 'polygon(0 0, 100% 0, 50% 95%)' }}></div>
                                {/* Inner Contrast Chevron */}
                                <div className="absolute top-2 inset-x-1 h-7" style={{ backgroundColor: uniform.jacketVariant === 1 ? '#ffffff' : plumeColor, clipPath: 'polygon(0 0, 100% 0, 50% 88%)' }}></div>
                                {/* Inner Core Chevron */}
                                <div className="absolute top-2 inset-x-2.5 h-5" style={{ backgroundColor: jacketColor, clipPath: 'polygon(0 0, 100% 0, 50% 82%)' }}></div>
                                {/* Center Seam */}
                                <div className="absolute bottom-0 top-10 left-1/2 -translate-x-1/2 w-0.5 bg-white/30"></div>
                            </div>
                        )}
                        {jacketStyle === 'regal_tunic' && (
                            <div className="absolute inset-0 overflow-hidden">
                                {/* High gold-braided collar */}
                                <div className="absolute top-0 inset-x-0 h-2.5 border-b border-black/40" style={{ backgroundColor: '#fbbf24' }}></div>
                                {/* Horizontal frog closures */}
                                <div className="absolute top-3.5 inset-x-2 flex flex-col gap-2">
                                    {[0, 1, 2, 3].map(i => (
                                        <div key={i} className="w-full flex items-center justify-center gap-0.5">
                                            <div className="h-[2px] flex-1" style={{ backgroundColor: secondaryColor }}></div>
                                            <div className="w-1.5 h-1.5 rounded-full border border-black/40" style={{ backgroundColor: '#fbbf24' }}></div>
                                            <div className="h-[2px] flex-1" style={{ backgroundColor: secondaryColor }}></div>
                                        </div>
                                    ))}
                                </div>
                                {/* Contrast bottom skirt trim */}
                                <div className="absolute bottom-0 inset-x-0 h-2 border-t border-black/30" style={{ backgroundColor: secondaryColor }}></div>
                            </div>
                        )}
                        {jacketStyle === 'diamond_crest' && (
                            <div className="absolute inset-0 overflow-hidden flex items-center justify-center">
                                {/* Crisp shoulder yoke */}
                                <div className="absolute top-0 inset-x-0 h-3 border-b-2 border-black/30" style={{ backgroundColor: secondaryColor }}></div>
                                {/* Center diamond shield */}
                                <div className="w-6 h-6 rotate-45 border-2 shadow-sm mt-2 flex items-center justify-center" style={{ backgroundColor: secondaryColor, borderColor: '#ffffff' }}>
                                    <div className="w-3 h-3" style={{ backgroundColor: jacketColor }}></div>
                                </div>
                                {/* Side vertical piping */}
                                <div className="absolute top-3 bottom-0 left-1 w-[2px] opacity-80" style={{ backgroundColor: secondaryColor }}></div>
                                <div className="absolute top-3 bottom-0 right-1 w-[2px] opacity-80" style={{ backgroundColor: secondaryColor }}></div>
                            </div>
                        )}
                        {uniform.hasBaldric && (
                            <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
                                <div className="absolute -top-4 -left-4 w-28 h-3 rotate-[48deg] origin-top-left border-y border-black/40 shadow-sm flex items-center justify-center" style={{ backgroundColor: uniform.baldricColor || secondaryColor }}>
                                    <div className="w-3 h-3.5 rounded-sm border border-black/50" style={{ backgroundColor: '#fbbf24' }}></div>
                                </div>
                            </div>
                        )}
                        {uniform.hasWaistSash && (
                            <div className="absolute bottom-0 inset-x-0 h-3 border-t border-black/40 flex items-center justify-center z-20 shadow-sm" style={{ backgroundColor: uniform.waistSashColor || secondaryColor }}>
                                <div className="w-3.5 h-2.5 rounded-[2px] border border-black/50 shadow-sm" style={{ backgroundColor: '#fbbf24' }}></div>
                            </div>
                        )}
                        {uniform.isDrumMajor && (
                            <>
                                <div className="absolute top-0 left-0 w-5 h-3 bg-yellow-500 border border-black/20 rounded-br z-30"></div>
                                <div className="absolute top-0 right-0 w-5 h-3 bg-yellow-500 border border-black/20 rounded-bl z-30"></div>
                            </>
                        )}
                        {activeLogoGrid && uniform.logoPlacement?.enabled && uniform.logoPlacement.position.includes('CHEST') && (
                            <div className={`absolute top-3 ${uniform.logoPlacement.position === 'CHEST_CENTER' ? 'left-1/2 -translate-x-1/2' : 'left-1'} scale-[0.3] z-20 relative`}
                                 style={{ transform: `translate(${uniform.logoPlacement.logoXOffset || 0}px, ${uniform.logoPlacement.logoYOffset || 0}px) scale(0.3)` }}
                            >
                                 <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${Math.sqrt(activeLogoGrid.length)}, 1fr)`, width: '40px', height: '40px' }}>
                                    {activeLogoGrid.map((c, i) => <div key={i} style={{ backgroundColor: c }}></div>)}
                                 </div>
                                 {activeLogoText && (
                                     <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                         <span className="font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]" style={{ fontSize: '16px', WebkitTextStroke: '1px black' }}>
                                             {activeLogoText}
                                         </span>
                                     </div>
                                 )}
                            </div>
                        )}
                        {uniform.logoPlacement?.customText && (!capeType || capeType === 'none') && (
                             <div 
                                className="absolute bottom-4 w-full text-center text-[6px] font-black uppercase text-white/90 px-1 z-20"
                                style={{ 
                                    fontFamily: uniform.logoPlacement.font || 'inherit',
                                    writingMode: uniform.logoPlacement.textOrientation === 'VERTICAL' ? 'vertical-rl' : 'horizontal-tb',
                                    textOrientation: uniform.logoPlacement.textOrientation === 'VERTICAL' ? 'upright' : 'mixed',
                                    transform: `translate(${uniform.logoPlacement.textXOffset || 0}px, ${uniform.logoPlacement.textYOffset || 0}px) scale(${uniform.logoPlacement.textScale || 1}) ${uniform.logoPlacement.textOrientation === 'DIAGONAL' ? 'rotate(-45deg)' : ''}`,
                                    color: uniform.logoPlacement.fontColor || '#ffffff'
                                }}
                             >
                                 {uniform.logoPlacement.customText}
                             </div>
                        )}
                    </>
                )}
            </div>
        );
    };

    const renderInstrument = () => {
        if (!showInstrument || instrument === InstrumentType.MACE || view === 'BACK') return null;
        const config: Partial<InstrumentDesign> & { primaryColor: string; secondaryColor: string; finish: string; type: string } = instrumentConfig || { primaryColor: '#d4af37', secondaryColor: '#e5e7eb', finish: 'SHINY', type: 'BRASS' };
        const hornAnim = effectiveIsPlaying ? (isCranking ? 'animate-horn-swing-crank' : 'animate-horn-swing') : '';

        if (instrument === InstrumentType.PICCOLO || instrument === InstrumentType.FLUTE) {
            const isPiccolo = instrument === InstrumentType.PICCOLO;
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-5px]' : 'top-4'} left-6 z-50 ${hornAnim}`}>
                    <div className={`${isPiccolo ? 'w-10' : 'w-16'} h-1.5 border border-gray-400 rotate-[-5deg] shadow-sm relative rounded-full`} style={getFinishStyle(config.finish, config.primaryColor)}>
                        <div className="absolute left-2 w-1 h-1 rounded-full bg-black/30"></div>
                        <div className="absolute left-4 w-1 h-1 rounded-full bg-black/30"></div>
                        <div className="absolute left-6 w-1 h-1 rounded-full bg-black/30"></div>
                        {!isPiccolo && <div className="absolute left-8 w-1 h-1 rounded-full bg-black/30"></div>}
                    </div>
                </div>
            );
        }
        if (instrument === InstrumentType.CLARINET) {
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-5px]' : 'top-4'} z-50 flex justify-center ${hornAnim}`}>
                    <div className="w-2 h-20 border border-[#333] relative flex flex-col items-center" style={getFinishStyle(config.finish, config.primaryColor)}>
                        <div className="absolute bottom-0 w-4 h-4 rounded-full clip-path-bell" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                        {[...Array(6)].map((_, i) => <div key={i} className="w-1 h-1 rounded-full my-1" style={{ backgroundColor: config.secondaryColor }}></div>)}
                    </div>
                </div>
            );
        }
        if (instrument === InstrumentType.SAX) {
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-5px]' : 'top-3'} left-4 z-50 ${hornAnim}`}>
                    <div className="w-6 h-12 border-4 border-l-0 rounded-r-full relative transform rotate-12" style={{ borderColor: config.primaryColor }}>
                         <div className="absolute -bottom-2 -left-2 w-6 h-6 rounded-full border-4 border-t-0 border-r-0 transform -rotate-45" style={{ borderColor: config.primaryColor }}></div>
                         <div className="absolute top-0 left-0 w-2 h-8 transform -rotate-12 origin-bottom" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                         <div className="absolute top-2 left-2 flex flex-col gap-[2px]">
                            <div className="w-1 h-1 rounded-full" style={{ backgroundColor: config.secondaryColor }}></div>
                            <div className="w-1 h-1 rounded-full" style={{ backgroundColor: config.secondaryColor }}></div>
                            <div className="w-1 h-1 rounded-full" style={{ backgroundColor: config.secondaryColor }}></div>
                            <div className="w-1 h-1 rounded-full" style={{ backgroundColor: config.secondaryColor }}></div>
                         </div>
                    </div>
                </div>
            );
        }
        if (instrument === InstrumentType.TRUMPET) {
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-5px] translate-x-1' : 'top-3'} left-4 w-16 h-2.5 shadow-sm z-50 ${hornAnim}`} style={getFinishStyle(config.finish, config.primaryColor)}>
                     <div className="absolute top-0 left-4 w-1 h-1 bg-white/80"></div>
                     <div className="absolute right-[-5px] top-[-3px] w-4 h-5 clip-path-bell-forward" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                     <div className="absolute top-[-3px] left-6 flex gap-[2px]">
                        <div className="w-[2px] h-[3px] bg-white/80 border border-black/40"></div>
                        <div className="w-[2px] h-[3px] bg-white/80 border border-black/40"></div>
                        <div className="w-[2px] h-[3px] bg-white/80 border border-black/40"></div>
                     </div>
                </div>
            );
        }
        if (instrument === InstrumentType.MELLOPHONE) {
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-5px]' : 'top-3'} left-3 z-50 ${hornAnim}`}>
                    <div className="w-10 h-6 rounded-full border-[4px] border-r-0 relative shadow-md" style={{ borderColor: config.primaryColor }}>
                        <div className="absolute top-1/2 right-[-10px] w-4 h-4 transform -translate-y-1/2 rounded-full" style={getFinishStyle(config.finish, config.primaryColor)}>
                            <div className="absolute inset-[2px] bg-black/60 rounded-full"></div>
                        </div>
                    </div>
                </div>
            );
        }
        if (instrument === InstrumentType.TROMBONE) {
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-5px]' : 'top-3'} left-[-10px] z-50 w-44 h-4 ${hornAnim}`}>
                    {/* Fixed Bell Section */}
                    <div className="absolute top-0 left-0 w-24 h-1.5" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                    <div className="absolute left-[-8px] top-[-4px] w-4 h-4 rounded-full border-[2px]" style={{ borderColor: config.primaryColor }}></div>
                    <div className="absolute top-[-2px] left-4 w-4 h-5 clip-path-bell-forward rotate-180" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                    {/* Animated Outer Slide */}
                    <div className={`absolute top-0 left-10 w-28 h-3.5 ${effectiveIsPlaying ? 'animate-trombone-slide' : ''}`}>
                        <div className="w-full h-1" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                        <div className="mt-1 w-full h-1" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                        <div className="absolute right-0 top-0 bottom-0 w-2 rounded-r-full border-r-2" style={{ borderColor: config.primaryColor }}></div>
                    </div>
                </div>
            );
        }
        if (instrument === InstrumentType.BARITONE) {
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-5px]' : 'top-3'} left-2 z-50 ${hornAnim}`}>
                    <div className="w-16 h-6 border-y-[3px] border-l-[3px] border-r-0 rounded-l-lg relative" style={{ borderColor: config.primaryColor }}>
                         <div className="absolute right-[-12px] top-[-4px] w-6 h-8 clip-path-bell-forward" style={getFinishStyle(config.finish, config.primaryColor)}></div>
                         <div className="absolute bottom-[-3px] left-0 w-full h-[2px] bg-black/20"></div>
                    </div>
                </div>
            );
        }
        if (instrument === InstrumentType.TUBA) {
            return (
                <div className={`relative ${effectiveIsPlaying ? 'top-[-30px] animate-tuba-sway' : 'top-[-20px]'} left-[-15px] z-50`}>
                     <div className="w-24 h-24 rounded-full border-[8px] relative shadow-2xl" style={{ borderColor: config.primaryColor }}>
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full border-[4px]" style={{ borderColor: config.primaryColor, ...getFinishStyle(config.finish, config.primaryColor) }}>
                            <div className="absolute inset-2 rounded-full border-[2px] border-black/10 bg-black/20"></div>
                        </div>
                     </div>
                </div>
            );
        }

        // === CUSTOM STICK TAPE COLORS FOR ALL STICKS & MALLETS ===
        const tapePrimary = config.stickTapeColor || '#ffffff';
        const tapeSecondary = config.stickTapeSecondaryColor || config.secondaryColor || '#ef4444';

        // === DRUMLINE: DYNASTY DFT TRADITIONAL MARCHING SNARE (PIXEL REMODEL + FITTED SLING) ===
        if (instrument === InstrumentType.SNARE) {
            const snareSlingColor = config.snareSlingColor || config.secondaryColor || '#f8fafc';
            return (
                <div className="relative top-0 w-16 flex flex-col items-center z-50">
                    {/* Fitted Shoulder Snare Sling Anchored Flush to Shoulder Seam (left-[14px], top-[2px]) */}
                    <div
                        className="absolute top-[2px] left-[14px] w-[40px] h-2 border border-black/70 origin-top-left rotate-[44deg] z-10 shadow-sm flex items-center justify-center"
                        style={{ backgroundColor: snareSlingColor }}
                    >
                        <div className="w-2.5 h-1.5 bg-slate-300 border border-black/60 rounded-[1px]"></div>
                    </div>
                    {/* Chrome Sling Hook & Traditional Leg Rest Bracket */}
                    <div className="absolute top-[28px] right-[14px] w-2 h-2.5 bg-slate-200 border border-black/70 z-30 rounded-sm"></div>
                    <div className="absolute bottom-[-4px] left-[12px] w-2.5 h-3 border-l-2 border-b-2 border-slate-300 rounded-bl-sm z-20"></div>

                    {/* Animated Traditional Snare Drumsticks with Editable Stick Tape & Poses */}
                    <div className="relative mt-[30px] w-16 h-0 z-40">
                        <div className={`absolute w-1.5 h-10 bg-amber-200 border border-amber-950 rounded-full origin-bottom flex flex-col items-center transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-top-14 left-5 rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-top-3 left-1 rotate-[58deg]'
                                    : `-top-6 left-1.5 ${effectiveIsPlaying ? 'animate-drum-stick-left' : '-rotate-[24deg]'}`
                        }`}>
                            <div className="w-2 h-2 rounded-full bg-white border border-black/50 -mt-1 shrink-0"></div>
                            <div className="w-full h-3.5 mt-1 relative border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                                <div className="w-full h-[2px] mt-[3px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                        <div className={`absolute w-1.5 h-10 bg-amber-200 border border-amber-950 rounded-full origin-bottom flex flex-col items-center transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-top-14 right-5 -rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-top-14 right-1 rotate-0'
                                    : `-top-6 right-1.5 ${effectiveIsPlaying ? 'animate-drum-stick-right' : 'rotate-[24deg]'}`
                        }`}>
                            <div className="w-2 h-2 rounded-full bg-white border border-black/50 -mt-1 shrink-0"></div>
                            <div className="w-full h-3.5 mt-1 relative border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                                <div className="w-full h-[2px] mt-[3px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                    </div>

                    {/* Dynasty DFT 12"x14" Traditional Marching Snare Shell (Slight Traditional Sling Tilt) */}
                    <div className={`relative flex flex-col items-center transform z-20 ${activePose === 'SNARE_LEAN' ? '-rotate-[12deg]' : '-rotate-[7deg]'}`}>
                        {/* Visible Top Elliptical Batter Head */}
                        <div
                            className="w-16 h-3.5 rounded-[50%] border-2 border-slate-200 z-30 -mb-2 shadow-inner flex items-center justify-center"
                            style={{ backgroundColor: config.detailColor || '#f8fafc' }}
                        >
                            <div className="w-4 h-1 rounded-[50%] bg-black/25"></div>
                        </div>

                        {/* Top Heavy-Duty Die-Cast Hoop */}
                        <div className="w-[68px] h-2 bg-gradient-to-b from-slate-100 via-slate-300 to-slate-400 border-x-2 border-y border-black/80 rounded-t-[2px] z-20 relative">
                            <div className="w-full h-[2px] opacity-80" style={{ backgroundColor: config.secondaryColor }}></div>
                        </div>

                        {/* 12x14 Wrap Shell Body */}
                        <div
                            className="w-16 h-10 border-x-2 border-black/80 shadow-2xl relative overflow-hidden"
                            style={getFinishStyle(config.finish, config.primaryColor)}
                        >
                            {/* Cylindrical Shading */}
                            <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-white/15 to-black/40 pointer-events-none"></div>

                            {/* Dynasty Signature 12-Lug Style Double-Ended Chrome Lugs & 6mm Tension Rods */}
                            <div className="w-full h-full flex justify-between items-stretch px-1 relative z-10">
                                {[0, 1, 2, 3, 4].map(lug => (
                                    <div key={lug} className="flex flex-col items-center justify-between h-full py-[1px]">
                                        <div className="w-1.5 h-2 bg-slate-200 border border-black/60 rounded-[1px]"></div>
                                        <div className="w-[1px] flex-1 bg-slate-100/90"></div>
                                        <div className="w-1.5 h-2 bg-slate-200 border border-black/60 rounded-[1px]"></div>
                                    </div>
                                ))}
                            </div>

                            {/* Center Emblem Badge + Front Snare Strainer Throw-Off */}
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2 bg-slate-200 border border-black/70 z-20 flex items-center justify-center">
                                <div className="w-1 h-1" style={{ backgroundColor: config.secondaryColor }}></div>
                            </div>
                            <div className="absolute top-1 right-1.5 w-1.5 h-7 bg-slate-300 border border-black/80 z-20 rounded-[1px]">
                                <div className="w-2 h-1.5 bg-black -ml-[1px] -mt-0.5 rounded-[1px]"></div>
                            </div>
                        </div>

                        {/* Bottom Die-Cast Hoop + 16-Strand Gut Snare Guard */}
                        <div className="w-[68px] h-2 bg-gradient-to-b from-slate-200 via-slate-300 to-slate-500 border-x-2 border-y border-black/80 rounded-b-[2px] z-20 relative">
                            <div className="w-full h-[2px] opacity-80" style={{ backgroundColor: config.secondaryColor }}></div>
                        </div>
                        <div className="w-12 h-1 bg-slate-300/90 border-x border-b border-black/60 flex justify-around px-1">
                            {[0, 1, 2, 3].map(s => <div key={s} className="w-[1px] h-full bg-black/50"></div>)}
                        </div>
                    </div>
                </div>
            );
        }

        // === DRUMLINE: QUADS / QUINTS ===
        if (instrument === InstrumentType.TENOR_QUADS) {
            return (
                <div className="relative top-10 flex flex-col items-center z-50">
                    {/* Carrier J-Bars */}
                    <div className="w-14 h-3 border-x-[3px] border-t-[3px] border-slate-300 rounded-t-md -mb-1 shadow-sm"></div>
                    {/* Spock Drum (Center Top) */}
                    <div className="w-5 h-3.5 rounded-t-sm border-2 border-black/60 shadow -mb-1 z-20" style={getFinishStyle(config.finish, config.primaryColor)}>
                        <div className="w-full h-1 bg-white/90 border-b border-black/30"></div>
                    </div>
                    {/* Sweeping Sticks with Editable Stick Tape & Poses */}
                    <div className="relative w-20 h-0 z-30">
                        <div className={`absolute w-1.5 h-9 bg-amber-200 border border-amber-900 rounded-full origin-bottom flex flex-col items-center transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-top-14 left-6 rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-top-4 left-2 rotate-[58deg]'
                                    : `-top-7 left-2 ${effectiveIsPlaying ? 'animate-drum-stick-left' : '-rotate-[20deg]'}`
                        }`}>
                            <div className="w-2 h-2 rounded-full bg-white border border-black/40 -mt-1 shrink-0"></div>
                            <div className="w-full h-3.5 mt-0.5 relative border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                        <div className={`absolute w-1.5 h-9 bg-amber-200 border border-amber-900 rounded-full origin-bottom flex flex-col items-center transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-top-14 right-6 -rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-top-14 right-2 rotate-0'
                                    : `-top-7 right-2 ${effectiveIsPlaying ? 'animate-drum-stick-right' : 'rotate-[20deg]'}`
                        }`}>
                            <div className="w-2 h-2 rounded-full bg-white border border-black/40 -mt-1 shrink-0"></div>
                            <div className="w-full h-3.5 mt-0.5 relative border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                    </div>
                    {/* 4 Main Graduated Shells */}
                    <div className="flex justify-center items-end gap-0.5">
                        {[7, 6, 6, 7].map((h, i) => (
                            <div
                                key={i}
                                className="w-4 border-2 border-black/50 relative overflow-hidden rounded-b-sm shadow-md"
                                style={{ height: `${h * 4}px`, ...getFinishStyle(config.finish, config.primaryColor) }}
                            >
                                <div className="w-full h-1 bg-white/85 border-b border-black/30"></div>
                                <div className="absolute bottom-0 w-full h-1" style={{ backgroundColor: config.secondaryColor }}></div>
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        // === DRUMLINE: CHEST TENOR (SMALL HORIZONTAL BASS-STYLE DRUM + FITTED SLING + MOVING MALLETS) ===
        if (instrument === InstrumentType.TENOR_CHEST) {
            const chestSlingColor = config.chestTenorSlingColor || config.secondaryColor || '#f8fafc';
            return (
                <div className="relative top-0 w-24 h-20 z-50">
                    {/* Fitted Chest Tenor Sling Flush to Shoulder Seam (left-[36px], top-[2px]) & Drum Hook */}
                    <div
                        className="absolute top-[2px] left-[36px] w-[26px] h-2 border border-black/70 origin-top-left rotate-[38deg] z-10 shadow-sm flex items-center justify-center"
                        style={{ backgroundColor: chestSlingColor }}
                    >
                        <div className="w-2 h-1.5 bg-slate-300 border border-black/60 rounded-[1px]"></div>
                    </div>
                    {/* Snug Torso Harness Wrap Into Back Shell */}
                    <div
                        className="absolute top-[33px] left-[33px] w-[18px] h-2 border border-black/70 z-10 shadow-sm"
                        style={{ backgroundColor: chestSlingColor }}
                    ></div>

                    {/* Horizontal Small Bass-Style Chest Tenor Assembly Mounted Tight to Chest */}
                    <div className="absolute top-[14px] left-[44px] flex items-center">
                        {/* Chrome Top Sling Hook */}
                        <div className="absolute -top-1 left-[11px] w-2 h-2.5 bg-slate-200 border border-black/70 rounded-sm z-30"></div>

                        {/* Horizontal Cylindrical Drum Shell Behind Circular Head */}
                        <div
                            className="absolute -left-2.5 w-5 h-12 rounded-l-lg border-l-[3px] border-y-[2px] border-black/75 shadow-lg overflow-hidden flex flex-col justify-between"
                            style={getFinishStyle(config.finish, config.primaryColor)}
                        >
                            <div className="w-full h-1.5 border-b border-black/40" style={{ backgroundColor: config.secondaryColor }}></div>
                            <div className="w-full h-1 bg-slate-200/80 border-y border-black/40"></div>
                            <div className="w-full h-1.5 border-t border-black/40" style={{ backgroundColor: config.secondaryColor }}></div>
                        </div>

                        {/* Compact Circular Head (48px - Clearly Smaller Than 80px Bass) */}
                        <div
                            className="relative w-12 h-12 rounded-full border-[3px] shadow-xl flex items-center justify-center overflow-hidden z-20"
                            style={{ backgroundColor: config.detailColor || '#f8fafc', borderColor: config.secondaryColor }}
                        >
                            <div className="absolute inset-0 rounded-full border border-black/40 pointer-events-none"></div>
                            {[0, 60, 120, 180, 240, 300].map(deg => (
                                <div
                                    key={deg}
                                    className="absolute w-1 h-1.5 bg-slate-200 border border-black/60"
                                    style={{
                                        top: '50%',
                                        left: '50%',
                                        transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-21px)`,
                                    }}
                                ></div>
                            ))}
                            {/* Inner Damping Ring & Center Crest */}
                            <div className="w-7 h-7 rounded-full border border-black/20 flex items-center justify-center">
                                <div className="w-4 h-4 rounded-full border border-black/50 flex items-center justify-center" style={{ backgroundColor: config.primaryColor }}>
                                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: config.secondaryColor }}></div>
                                </div>
                            </div>
                        </div>

                        {/* Animated Chest Tenor Felt Mallets (Front Face + Far Upper Rim, Clearly Moving with Tape & Poses) */}
                        <div className={`absolute w-1.5 h-10 bg-amber-700 border border-black rounded-full origin-bottom flex flex-col items-center z-40 transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-left-3 -top-8 rotate-[38deg]'
                                : activePose === 'STICK_UP'
                                    ? '-left-3 top-3 rotate-[56deg]'
                                    : `-left-2 top-3 ${effectiveIsPlaying ? 'animate-bass-mallet-right' : '-rotate-[28deg]'}`
                        }`}>
                            <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-black/70 -mt-2 shrink-0 shadow"></div>
                            <div className="w-full h-3.5 mt-0.5 border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                        <div className={`absolute w-1.5 h-9 bg-amber-800 border border-black rounded-full origin-bottom flex flex-col items-center z-30 transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-left-1 -top-8 -rotate-[38deg]'
                                : activePose === 'STICK_UP'
                                    ? '-left-1 -top-10 rotate-0'
                                    : `right-0 -top-4 ${effectiveIsPlaying ? 'animate-bass-mallet-left' : 'rotate-[24deg]'}`
                        }`}>
                            <div className="w-3 h-3 rounded-full bg-white border-2 border-black/70 -mt-1.5 shrink-0 shadow"></div>
                            <div className="w-full h-3 mt-0.5 border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        // === DRUMLINE: LEG TENOR / WAIST TENOR (FITTED SLING + MOVING MALLETS + TAPE) ===
        if (instrument === InstrumentType.TENOR_WAIST) {
            const legSlingColor = config.legTenorSlingColor || config.secondaryColor || '#f8fafc';
            return (
                <div className="relative top-0 w-16 flex flex-col items-center z-50">
                    {/* Diagonal Sling Strap Anchored Flush to Shoulder Seam (left-[14px], top-[2px]) */}
                    <div
                        className="absolute top-[2px] left-[14px] w-[42px] h-2 border border-black/70 origin-top-left rotate-[50deg] z-10 shadow-sm flex items-center justify-center"
                        style={{ backgroundColor: legSlingColor }}
                    >
                        <div className="w-2 h-1.5 bg-slate-300 border border-black/60 rounded-[1px]"></div>
                    </div>
                    {/* Chrome Sling Hook & Thigh/Leg Rest Brace */}
                    <div className="absolute top-[33px] right-[14px] w-2 h-2.5 bg-slate-200 border border-black/70 z-30 rounded-sm"></div>
                    <div className="absolute bottom-[-3px] left-[6px] w-3.5 h-6 border-l-[3px] border-b-[3px] border-slate-300 rounded-bl-lg z-10 shadow"></div>

                    {/* Prominent Animated Leg Tenor Mallets with Felt Beaters & Stick Tape & Poses */}
                    <div className="relative mt-[35px] w-14 h-0 z-40">
                        <div className={`absolute w-1.5 h-11 bg-amber-300 border border-amber-950 rounded-full origin-bottom flex flex-col items-center transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-top-14 left-4 rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-top-4 left-0 rotate-[58deg]'
                                    : `-top-7 left-0 ${effectiveIsPlaying ? 'animate-drum-stick-left' : '-rotate-[28deg]'}`
                        }`}>
                            <div className="w-3 h-3 rounded-full bg-white border-2 border-black/60 -mt-1.5 shrink-0 shadow"></div>
                            <div className="w-full h-3.5 mt-1 border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                                <div className="w-full h-[2px] mt-[3px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                        <div className={`absolute w-1.5 h-11 bg-amber-300 border border-amber-950 rounded-full origin-bottom flex flex-col items-center transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-top-14 right-4 -rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-top-14 right-1 rotate-0'
                                    : `-top-7 right-0 ${effectiveIsPlaying ? 'animate-drum-stick-right' : 'rotate-[22deg]'}`
                        }`}>
                            <div className="w-3 h-3 rounded-full bg-white border-2 border-black/60 -mt-1.5 shrink-0 shadow"></div>
                            <div className="w-full h-3.5 mt-1 border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                                <div className="w-full h-[2px] mt-[3px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                    </div>

                    {/* Deep Leg-Rested Cylindrical Tenor Shell */}
                    <div className="relative w-14 h-16 flex flex-col items-center transform rotate-[8deg] z-20">
                        {/* Top Batter Head & Tension Hoop */}
                        <div
                            className="w-14 h-5 rounded-[50%] border-[3px] z-20 relative shadow flex items-center justify-center"
                            style={{ backgroundColor: config.detailColor || '#f8fafc', borderColor: config.secondaryColor }}
                        >
                            <div className="w-4 h-1.5 rounded-[50%] bg-amber-500/80 border border-black/40"></div>
                        </div>
                        {/* Deep Side Shell Resting on Leg */}
                        <div
                            className="w-14 h-12 -mt-2.5 pt-2.5 border-x-2 border-b-[3px] border-black/60 rounded-b-lg relative overflow-hidden shadow-2xl"
                            style={getFinishStyle(config.finish, config.primaryColor)}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-black/30"></div>
                            <div className="flex justify-around items-center h-full px-1">
                                {[0, 1, 2].map(lug => (
                                    <div key={lug} className="w-1 h-full bg-slate-200/80 border-x border-black/40"></div>
                                ))}
                            </div>
                            {/* Center Stripe & Bottom Hoop */}
                            <div className="absolute top-1/2 w-full h-1.5 opacity-85" style={{ backgroundColor: config.secondaryColor }}></div>
                            <div className="absolute bottom-0 w-full h-1.5 border-t border-black/40" style={{ backgroundColor: config.secondaryColor }}></div>
                        </div>
                    </div>
                </div>
            );
        }

        // === DRUMLINE: MARCHING BASS DRUM (SIDE PROFILE + FITTED TWO-POINT BASS SLING + MOVING MALLETS) ===
        if (instrument === InstrumentType.BASS) {
            const bassSlingColor = config.bassSlingColor || config.secondaryColor || '#f8fafc';
            return (
                <div className="relative top-0 w-24 h-24 z-50">
                    {/* Fitted Two-Point Bass Sling Straps Anchored Tightly on Shoulders & Torso */}
                    <div
                        className="absolute top-[1px] left-[36px] w-[28px] h-2.5 border border-black/70 origin-top-left rotate-[22deg] z-10 shadow-sm flex items-center justify-center"
                        style={{ backgroundColor: bassSlingColor }}
                    >
                        <div className="w-2.5 h-1.5 bg-slate-300 border border-black/60 rounded-[1px]"></div>
                    </div>
                    <div
                        className="absolute top-[2px] left-[34px] w-[18px] h-2 border border-black/70 origin-top-left rotate-[34deg] z-10 shadow-sm"
                        style={{ backgroundColor: bassSlingColor }}
                    ></div>
                    {/* Lower Torso Stabilizer Belt */}
                    <div
                        className="absolute top-[38px] left-[33px] w-[16px] h-2 border border-black/70 z-10 shadow-sm"
                        style={{ backgroundColor: bassSlingColor }}
                    ></div>

                    <div className="absolute top-[6px] left-[46px] flex items-center justify-center">
                        {/* Chrome Top Snap Hooks on Bass Rim */}
                        <div className="absolute top-0 left-[2px] w-2 h-2.5 bg-slate-200 border border-black/70 rounded-sm z-30"></div>
                        <div className="absolute top-1 left-[15px] w-2 h-2.5 bg-slate-200 border border-black/70 rounded-sm z-30"></div>

                        {/* Side-Profile Bass Drum Depth Cylinder Behind Circular Head */}
                        <div
                            className="absolute -left-3 w-7 h-20 rounded-l-xl border-l-[3px] border-y-[3px] border-black/70 shadow-xl overflow-hidden flex flex-col justify-between"
                            style={getFinishStyle(config.finish, config.primaryColor)}
                        >
                            <div className="w-full h-2 border-b border-black/40" style={{ backgroundColor: config.secondaryColor }}></div>
                            <div className="w-full h-1 bg-slate-200/80 border-y border-black/40"></div>
                            <div className="w-full h-2 border-t border-black/40" style={{ backgroundColor: config.secondaryColor }}></div>
                        </div>

                        {/* Large Side-Facing Circular Bass Drumhead (80px) */}
                        <div
                            className="relative w-20 h-20 rounded-full border-[4px] shadow-2xl flex items-center justify-center overflow-hidden z-20"
                            style={{ backgroundColor: config.detailColor || '#f8fafc', borderColor: config.secondaryColor }}
                        >
                            {/* Outer Rim Shadow */}
                            <div className="absolute inset-0 rounded-full border-2 border-black/40 pointer-events-none"></div>

                            {/* Radial Chrome Tension Claws */}
                            {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
                                <div
                                    key={deg}
                                    className="absolute w-1.5 h-2 bg-slate-200 border border-black/60"
                                    style={{
                                        top: '50%',
                                        left: '50%',
                                        transform: `translate(-50%, -50%) rotate(${deg}deg) translateY(-37px)`,
                                    }}
                                ></div>
                            ))}

                            {/* Inner Foam Muffler Ring & Crest */}
                            <div className="rounded-full border-2 border-black/15 flex items-center justify-center" style={{ width: '52px', height: '52px' }}>
                                <div className="w-7 h-7 rounded-full border-2 border-black/40 flex items-center justify-center" style={{ backgroundColor: config.primaryColor }}>
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.secondaryColor }}></div>
                                </div>
                            </div>
                        </div>

                        {/* Animated Felt Bass Mallets Striking Near & Far Heads with Editable Stick Tape & Poses */}
                        <div className={`absolute w-1.5 h-12 bg-amber-800 border border-black rounded-full origin-bottom flex flex-col items-center z-40 transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-left-4 -top-10 rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-left-3 top-3 rotate-[56deg]'
                                    : `-left-2 top-3 ${effectiveIsPlaying ? 'animate-bass-mallet-right' : '-rotate-[24deg]'}`
                        }`}>
                            <div className="w-4 h-4 rounded-full bg-white border-2 border-black/70 -mt-2 shrink-0 shadow"></div>
                            <div className="w-full h-4 mt-1 border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                                <div className="w-full h-[2px] mt-[3px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                        <div className={`absolute w-1.5 h-11 bg-amber-900 border border-black rounded-full origin-bottom flex flex-col items-center z-30 transition-transform duration-150 ${
                            activePose === 'STICK_CROSS'
                                ? '-left-1 -top-10 -rotate-[36deg]'
                                : activePose === 'STICK_UP'
                                    ? '-left-1 -top-12 rotate-0'
                                    : `right-0 -top-4 ${effectiveIsPlaying ? 'animate-bass-mallet-left' : 'rotate-[22deg]'}`
                        }`}>
                            <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-black/70 -mt-1.5 shrink-0 shadow"></div>
                            <div className="w-full h-3.5 mt-0.5 border-y border-black/40" style={{ backgroundColor: tapePrimary }}>
                                <div className="w-full h-[2px] mt-[2px]" style={{ backgroundColor: tapeSecondary }}></div>
                            </div>
                        </div>
                    </div>
                </div>
            );
        }

        if (instrument === InstrumentType.CYMBAL) {
            return (
                <div className="relative top-8 z-50 flex justify-between w-20">
                    <div className={`w-2.5 h-16 border border-black rounded-sm shadow-md transform rotate-12 ${effectiveIsPlaying ? 'animate-cymbal-left' : ''}`} style={getFinishStyle(config.finish, config.primaryColor)}></div>
                    <div className={`w-2.5 h-16 border border-black rounded-sm shadow-md transform -rotate-12 ${effectiveIsPlaying ? 'animate-cymbal-right' : ''}`} style={getFinishStyle(config.finish, config.primaryColor)}></div>
                </div>
            );
        }
        if (instrument === InstrumentType.GUARD) {
            return (
                <div className="relative top-[-40px] left-8 z-[60]">
                    <div className="w-1 h-64 bg-gray-300 border-x border-black/40 absolute left-0"></div>
                    <div className={`absolute top-4 left-1 w-32 h-24 origin-left ${effectiveIsPlaying ? 'animate-[wave_1.2s_infinite_ease-in-out]' : ''}`} style={{ backgroundColor: uniform.plumeColor || '#ef4444' }}>
                        <div className="absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-white/20"></div>
                    </div>
                </div>
            );
        }
        if (instrument === InstrumentType.MAJORETTE) {
            return (
                <div className={`absolute top-4 left-1/2 z-[60] w-1 h-28 pointer-events-none flex justify-center ${effectiveIsPlaying ? 'animate-baton-twirl' : '-translate-x-1/2 rotate-45'}`}>
                    <div className="w-1.5 h-28 bg-gradient-to-b from-white via-gray-300 to-white border border-black/40 relative rounded-full shadow">
                        <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300 border border-black"></div>
                        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-amber-300 border border-black"></div>
                    </div>
                </div>
            );
        }
        return null;
    };

    const renderMace = () => {
        if (instrument !== InstrumentType.MACE || view === 'BACK') return null;
        const config = maceConfig || { headShape: 'GLOBE', headColor: '#fbbf24', shaftColor: '#451a03', cordPrimary: '#fbbf24', cordSecondary: '#ef4444', finish: 'SHINY', ferruleColor: '#fbbf24' };
        const getHeadShape = () => { if (config.headShape === 'SPEAR') return 'polygon(50% 0%, 0% 100%, 100% 100%)'; if (config.headShape === 'EAGLE') return 'polygon(20% 0%, 80% 0%, 100% 20%, 80% 100%, 20% 100%, 0% 20%)'; return 'circle(50% at 50% 50%)'; };
        const isDmArch = activePose === 'DM_BACKBEND';
        return (
            <div
                className={`absolute top-0 left-1/2 -translate-x-1/2 z-[60] w-full h-full pointer-events-none flex justify-center ${!isDmArch && effectiveIsPlaying ? 'animate-mace-salute' : ''}`}
                style={isDmArch ? { transform: 'translate(-50%, -26px) rotate(58deg)', transformOrigin: 'center 55%' } : undefined}
            >
                <div className="relative h-64 w-4 flex flex-col items-center origin-center translate-y-[-20%]">
                    <div className={`w-10 h-10 relative z-20 drop-shadow-md ${effectiveIsPlaying ? 'animate-[pulse_3s_infinite]' : ''}`}>
                        <div className="w-full h-full border-2 border-black/20" style={{ ...getFinishStyle(config.finish, config.headColor), clipPath: getHeadShape() }}></div>
                    </div>
                    <div className="w-2 h-48 border-x border-black/20 z-10" style={{ backgroundColor: config.shaftColor, backgroundImage: `repeating-linear-gradient(45deg, ${config.cordPrimary} 0px, ${config.cordPrimary} 5px, ${config.cordSecondary} 5px, ${config.cordSecondary} 10px, transparent 10px, transparent 20px )` }}></div>
                    <div className="w-4 h-6 border-2 border-black/20 rounded-b-full" style={getFinishStyle(config.finish, config.ferruleColor)}></div>
                </div>
            </div>
        );
    };

    const renderChestPlate = () => {
        if (!uniform.chestPlate) return null;
        return (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 flex justify-center" style={{ width: torsoWidth, zIndex: chestPlateTransform.zIndex || 35 }}>
                 <div className="w-3/4 h-12 relative" 
                      style={{
                          transform: `translate(${chestPlateTransform.x || 0}px, ${chestPlateTransform.y || 0}px) scale(${chestPlateTransform.scaleX || 1}, ${chestPlateTransform.scaleY || 1})`
                      }}
                 >
                    <div className="w-full h-full clip-path-shield border-2 border-black/30 shadow-lg relative" style={{ backgroundColor: uniform.chestPlateColor || '#fbbf24' }}>
                        <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent"></div>
                        <div className="absolute top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-black/20"></div>
                    </div>
                    
                    {uniform.logoPlacement?.position === 'CHESTPLATE' && uniform.logoPlacement.enabled && activeLogoGrid && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                             <div 
                                 className="relative"
                                 style={{ 
                                     transform: `translate(${uniform.logoPlacement.logoXOffset || 0}px, ${uniform.logoPlacement.logoYOffset || 0}px) scale(${uniform.logoPlacement.logoXScale || 1}, ${uniform.logoPlacement.logoYScale || 1})`
                                 }}
                             >
                                 <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${Math.sqrt(activeLogoGrid.length)}, 1fr)`, width: '40px', height: '40px' }}>
                                    {activeLogoGrid.map((c, i) => <div key={i} style={{ backgroundColor: c }}></div>)}
                                 </div>
                                 {activeLogoText && (
                                     <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                         <span className="font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]" style={{ fontSize: '16px', WebkitTextStroke: '1px black' }}>
                                             {activeLogoText}
                                         </span>
                                     </div>
                                 )}
                             </div>
                        </div>
                    )}
                    {uniform.logoPlacement?.position === 'CHESTPLATE' && uniform.logoPlacement?.customText && (
                         <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-40">
                             <div 
                                className="text-[6px] font-black uppercase text-white/90"
                                style={{ 
                                    fontFamily: uniform.logoPlacement.font || 'inherit',
                                    transform: `translate(${uniform.logoPlacement.textXOffset || 0}px, ${uniform.logoPlacement.textYOffset || 0}px) scale(${uniform.logoPlacement.textScale || 1}) ${uniform.logoPlacement.textOrientation === 'DIAGONAL' ? 'rotate(-45deg)' : ''}`,
                                    color: uniform.logoPlacement.fontColor || '#ffffff'
                                }}
                             >
                                 {uniform.logoPlacement.customText}
                             </div>
                         </div>
                    )}
                 </div>
            </div>
        );
    };

    const renderPants = () => {
        const customPants = renderCustomAsset('PANTS', pantsStyle);
        if (customPants) {
            return (
                <div className="absolute top-[118px] left-1/2 flex justify-center" 
                     style={{ 
                         zIndex: pantsTransform.zIndex || 20,
                         gap: `${legSpacing}px`, 
                         height: `${legHeight}px`,
                         transform: `translateX(-50%) translate(${pantsTransform.x || 0}px, ${pantsTransform.y || 0}px) scale(${pantsTransform.scaleX || 1}, ${pantsTransform.scaleY || 1})`,
                         transformOrigin: 'top center'
                     }}>
                     <div className="h-full relative march-leg-left" style={{ width: legWidth }}>
                         {customPants}
                     </div>
                     <div className="h-full relative march-leg-right animation-delay-300" style={{ width: legWidth }}>
                         {customPants}
                     </div>
                </div>
            );
        }

        if (instrument === InstrumentType.MAJORETTE) {
            return (
                <div className="absolute top-[118px] left-1/2 flex justify-center" 
                     style={{ 
                         zIndex: pantsTransform.zIndex || 20,
                         gap: `${legSpacing}px`, 
                         height: `${legHeight}px`,
                         transform: `translateX(-50%) translate(${pantsTransform.x || 0}px, ${pantsTransform.y || 0}px) scale(${pantsTransform.scaleX || 1}, ${pantsTransform.scaleY || 1})`,
                         transformOrigin: 'top center'
                     }}>
                     <div className="h-full border-x border-black/10 relative dance-leg-left" style={{ backgroundColor: appearance.skinColor, width: legWidth }}>
                         <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent"></div>
                         {/* Shimmer tights effect */}
                         <div className="absolute inset-0 bg-white/10 mix-blend-overlay"></div>
                         {/* Tall Boots */}
                         <div className="absolute bottom-0 w-full h-12 border-t border-black/20" style={{backgroundColor: shoeColor}}>
                             <div className="absolute top-0 w-full h-1 bg-white/30"></div>
                         </div>
                     </div>
                     <div className="h-full border-x border-black/10 relative dance-leg-right animation-delay-300" style={{ backgroundColor: appearance.skinColor, width: legWidth }}>
                         <div className="absolute inset-0 bg-gradient-to-l from-black/20 to-transparent"></div>
                         {/* Shimmer tights effect */}
                         <div className="absolute inset-0 bg-white/10 mix-blend-overlay"></div>
                         {/* Tall Boots */}
                         <div className="absolute bottom-0 w-full h-12 border-t border-black/20" style={{backgroundColor: shoeColor}}>
                             <div className="absolute top-0 w-full h-1 bg-white/30"></div>
                         </div>
                     </div>
                </div>
            );
        }

        return (
            <div className="absolute top-[118px] left-1/2 flex justify-center" 
                 style={{ 
                     zIndex: pantsTransform.zIndex || 20,
                     gap: `${legSpacing}px`, 
                     height: `${legHeight}px`,
                     transform: `translateX(-50%) translate(${pantsTransform.x || 0}px, ${pantsTransform.y || 0}px) scale(${pantsTransform.scaleX || 1}, ${pantsTransform.scaleY || 1})`,
                     transformOrigin: 'top center'
                 }}>
                 <div className="h-full border-x border-black/10 relative march-leg-left" style={{ backgroundColor: pantsStyle === 'leggings_transparent' ? appearance.skinColor : pantsColor, width: legWidth }}>
                     <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent"></div>
                     {pantsStyle !== 'slacks' && pantsStyle !== 'leggings' && pantsStyle !== 'leggings_transparent' && pantsStyle !== 'jeans' && pantsStyle !== 'sweatpants' && pantsStyle !== 'kilt' && pantsStyle !== 'pride_pants' && pantsStyle !== 'double_stripe' && pantsStyle !== 'tux_stripe' && <div className="absolute top-0 bottom-0 left-0 w-1.5" style={{ backgroundColor: secondaryColor }}></div>}
                     {pantsStyle === 'double_stripe' && (
                         <>
                             <div className="absolute top-0 bottom-0 left-0.5 w-1" style={{ backgroundColor: secondaryColor }}></div>
                             <div className="absolute top-0 bottom-0 left-2 w-0.5" style={{ backgroundColor: '#ffffff' }}></div>
                         </>
                     )}
                     {pantsStyle === 'tux_stripe' && (
                         <div className="absolute top-0 bottom-0 left-1 w-1.5 border-x border-black/20 opacity-90" style={{ backgroundColor: uniform.accentColor || '#111827' }}></div>
                     )}
                     {uniform.pantsVariant === 1 && <div className="absolute top-0 bottom-0 left-2 w-0.5 bg-white/30"></div>}
                     {(jacketStyle === 'tracksuit' || jacketStyle === 'windbreaker') && <div className="absolute left-0 w-1 h-full" style={{ backgroundColor: secondaryColor }}></div>}
                     {pantsStyle === 'pride_pants' && (
                         <div className="absolute left-0 w-2 h-full flex flex-col items-center justify-center overflow-hidden" style={{ backgroundColor: secondaryColor }}>
                             <div className="text-[5px] font-black text-white leading-none tracking-widest" style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}>
                                 {prideYear || schoolAcronym}
                             </div>
                         </div>
                     )}
                     {uniform.hasBootCuffs && <div className="absolute bottom-1 w-full h-6 border-t-2 border-black/30 shadow-inner" style={{ backgroundColor: shoeColor }}><div className="w-full h-1" style={{ backgroundColor: secondaryColor }}></div></div>}
                     {uniform.hasSpats && <div className="absolute bottom-0 w-full h-4 border-t border-black/20" style={{backgroundColor: secondaryColor}}></div>}
                     {pantsStyle === 'shorts' && <div className="absolute bottom-0 w-full h-8 bg-white" style={{backgroundColor: appearance.skinColor}}></div>}
                     {pantsStyle === 'skirt' && <div className="absolute top-0 w-full h-12 bg-inherit border-b-2 border-black/20 z-10"></div>}
                     {pantsStyle === 'skirt' && <div className="absolute bottom-0 w-full h-10 bg-white" style={{backgroundColor: appearance.skinColor}}></div>}
                     {pantsStyle === 'leggings' && <div className="absolute inset-0 bg-black/10"></div>}
                     {pantsStyle === 'sweatpants' && <div className="absolute bottom-0 w-full h-2 bg-black/20 rounded-t-sm"></div>}
                     {pantsStyle === 'jeans' && <div className="absolute inset-0 border-r border-yellow-600/50 mix-blend-multiply"></div>}
                     {pantsStyle === 'kilt' && <div className="absolute top-0 w-full h-16 bg-[repeating-linear-gradient(45deg,transparent,transparent_2px,rgba(0,0,0,0.2)_2px,rgba(0,0,0,0.2)_4px)] border-b-2 border-black/30 z-10"></div>}
                     {pantsStyle === 'kilt' && <div className="absolute bottom-0 w-full h-6 bg-white" style={{backgroundColor: appearance.skinColor}}></div>}
                     {instrument === InstrumentType.MAJORETTE ? <div className="absolute bottom-0 w-full h-8 border-t border-black/20" style={{backgroundColor: shoeColor}}></div> : <div className="absolute -bottom-1 w-full h-2 bg-black rounded-b" style={{backgroundColor: shoeColor}}></div>}
                 </div>
                 <div className="h-full border-x border-black/10 relative march-leg-right animation-delay-300" style={{ backgroundColor: pantsStyle === 'leggings_transparent' ? appearance.skinColor : pantsColor, width: legWidth }}>
                     <div className="absolute inset-0 bg-gradient-to-l from-black/30 to-transparent"></div>
                     {pantsStyle !== 'slacks' && pantsStyle !== 'leggings' && pantsStyle !== 'leggings_transparent' && pantsStyle !== 'jeans' && pantsStyle !== 'sweatpants' && pantsStyle !== 'kilt' && pantsStyle !== 'pride_pants' && pantsStyle !== 'double_stripe' && pantsStyle !== 'tux_stripe' && <div className="absolute top-0 bottom-0 right-0 w-1.5" style={{ backgroundColor: secondaryColor }}></div>}
                     {pantsStyle === 'double_stripe' && (
                         <>
                             <div className="absolute top-0 bottom-0 right-0.5 w-1" style={{ backgroundColor: secondaryColor }}></div>
                             <div className="absolute top-0 bottom-0 right-2 w-0.5" style={{ backgroundColor: '#ffffff' }}></div>
                         </>
                     )}
                     {pantsStyle === 'tux_stripe' && (
                         <div className="absolute top-0 bottom-0 right-1 w-1.5 border-x border-black/20 opacity-90" style={{ backgroundColor: uniform.accentColor || '#111827' }}></div>
                     )}
                     {uniform.pantsVariant === 1 && <div className="absolute top-0 bottom-0 right-2 w-0.5 bg-white/30"></div>}
                     {(jacketStyle === 'tracksuit' || jacketStyle === 'windbreaker') && <div className="absolute right-0 w-1 h-full" style={{ backgroundColor: secondaryColor }}></div>}
                     {pantsStyle === 'pride_pants' && (
                         <div className="absolute right-0 w-2 h-full flex flex-col items-center justify-center overflow-hidden" style={{ backgroundColor: secondaryColor }}>
                             <div className="text-[5px] font-black text-white leading-none tracking-widest" style={{ writingMode: 'vertical-rl', textOrientation: 'upright' }}>
                                 {prideYear || schoolAcronym}
                             </div>
                         </div>
                     )}
                     {uniform.hasBootCuffs && <div className="absolute bottom-1 w-full h-6 border-t-2 border-black/30 shadow-inner" style={{ backgroundColor: shoeColor }}><div className="w-full h-1" style={{ backgroundColor: secondaryColor }}></div></div>}
                     {uniform.hasSpats && <div className="absolute bottom-0 w-full h-4 border-t border-black/20" style={{backgroundColor: secondaryColor}}></div>}
                     {pantsStyle === 'shorts' && <div className="absolute bottom-0 w-full h-8 bg-white" style={{backgroundColor: appearance.skinColor}}></div>}
                     {pantsStyle === 'skirt' && <div className="absolute top-0 w-full h-12 bg-inherit border-b-2 border-black/20 z-10"></div>}
                     {pantsStyle === 'skirt' && <div className="absolute bottom-0 w-full h-10 bg-white" style={{backgroundColor: appearance.skinColor}}></div>}
                     {pantsStyle === 'leggings' && <div className="absolute inset-0 bg-black/10"></div>}
                     {pantsStyle === 'sweatpants' && <div className="absolute bottom-0 w-full h-2 bg-black/20 rounded-t-sm"></div>}
                     {pantsStyle === 'jeans' && <div className="absolute inset-0 border-l border-yellow-600/50 mix-blend-multiply"></div>}
                     {pantsStyle === 'kilt' && <div className="absolute top-0 w-full h-16 bg-[repeating-linear-gradient(45deg,transparent,transparent_2px,rgba(0,0,0,0.2)_2px,rgba(0,0,0,0.2)_4px)] border-b-2 border-black/30 z-10"></div>}
                     {pantsStyle === 'kilt' && <div className="absolute bottom-0 w-full h-6 bg-white" style={{backgroundColor: appearance.skinColor}}></div>}
                     {instrument === InstrumentType.MAJORETTE ? <div className="absolute bottom-0 w-full h-8 border-t border-black/20" style={{backgroundColor: shoeColor}}></div> : <div className="absolute -bottom-1 w-full h-2 bg-black rounded-b" style={{backgroundColor: shoeColor}}></div>}
                 </div>
            </div>
        );
    };

    const isBrass = instrument === InstrumentType.TRUMPET || instrument === InstrumentType.MELLOPHONE || instrument === InstrumentType.TROMBONE || instrument === InstrumentType.BARITONE || instrument === InstrumentType.TUBA;
    const isHorn = isBrass || instrument === InstrumentType.PICCOLO || instrument === InstrumentType.FLUTE || instrument === InstrumentType.CLARINET || instrument === InstrumentType.SAX;
    const isDrumline = instrument === InstrumentType.SNARE || instrument === InstrumentType.TENOR_QUADS || instrument === InstrumentType.TENOR_CHEST || instrument === InstrumentType.TENOR_WAIST || instrument === InstrumentType.BASS || instrument === InstrumentType.CYMBAL;
    const isDancer = instrument === InstrumentType.MAJORETTE;

    const bounceClass = !noBounce && effectiveIsPlaying && activePose !== 'DM_BACKBEND' && activePose !== 'SNARE_LEAN' && activePose !== 'HORN_ARCH'
        ? (isDancer ? 'animate-dance-body' : (isHorn ? (isCranking ? 'animate-horn-swing-crank' : 'animate-horn-swing') : 'animate-bounce-subtle'))
        : '';

    const leftArmAnimClass =
        activePose === 'STICK_CROSS'
            ? 'origin-top-right rotate-[26deg] -translate-y-1'
            : activePose === 'STICK_UP'
                ? 'origin-top-right rotate-[14deg] -translate-y-1'
                : activePose === 'DM_BACKBEND'
                    ? 'origin-top rotate-[54deg] -translate-y-3'
                    : effectiveIsPlaying
                        ? (isDrumline ? 'animate-arm-drum-left' : isDancer ? 'animate-dance-arm-left' : isHorn ? 'origin-top-right rotate-[18deg] -translate-y-1' : '')
                        : '';
    const rightArmAnimClass =
        activePose === 'STICK_CROSS'
            ? 'origin-top-left -rotate-[26deg] -translate-y-1'
            : activePose === 'STICK_UP'
                ? 'origin-top-left -rotate-[14deg] -translate-y-1'
                : activePose === 'DM_BACKBEND'
                    ? 'origin-top -rotate-[48deg] -translate-y-2'
                    : effectiveIsPlaying
                        ? (isDrumline ? 'animate-arm-drum-right' : isDancer ? 'animate-dance-arm-right' : isHorn ? 'origin-top-left -rotate-[18deg] -translate-y-1' : '')
                        : '';

    const upperBodyPoseStyle: React.CSSProperties =
        activePose === 'DM_BACKBEND'
            ? { transform: 'translate(-6px, 14px) rotate(-62deg)', transformOrigin: 'center 118px', transition: 'transform 180ms ease-out' }
            : activePose === 'SNARE_LEAN'
                ? { transform: 'translateY(12px) rotate(7deg)', transformOrigin: 'center 118px', transition: 'transform 160ms ease-out' }
                : activePose === 'HORN_ARCH'
                    ? { transform: 'translate(-2px, 4px) rotate(-18deg)', transformOrigin: 'center 118px', transition: 'transform 160ms ease-out' }
                    : { transition: 'transform 160ms ease-out' };

    const legsPoseStyle: React.CSSProperties =
        activePose === 'DM_BACKBEND'
            ? { transform: 'translate(-12px, 12px) scaleY(0.84) skewX(-22deg)', transformOrigin: 'center bottom', transition: 'transform 180ms ease-out' }
            : activePose === 'SNARE_LEAN'
                ? { transform: 'translateY(6px) scaleX(1.38) scaleY(0.80)', transformOrigin: 'center bottom', transition: 'transform 160ms ease-out' }
                : isSideView
                    ? { transform: 'scaleX(0.82)', transformOrigin: 'center top' }
                    : { transition: 'transform 160ms ease-out' };

    const finalScale = scale * (appearance.height || 1.0);

    return (
        <div
            className="relative select-none flex-shrink-0"
            style={{
                width: `${torsoWidth * finalScale}px`,
                height: `${totalHeight * finalScale}px`,
            }}
        >
            <div
                className="relative"
                style={{
                    width: `${torsoWidth}px`,
                    height: `${totalHeight}px`,
                    transform: `scale(${finalScale})`,
                    transformOrigin: 'top left',
                }}
            >
                <div
                    className={`relative w-full h-full flex flex-col items-center ${effectiveIsPlaying ? 'is-playing' : ''} ${effectiveIsMarching ? 'is-marching' : ''} ${bounceClass}`}
                    style={{
                        animationDelay: isHorn || isDancer ? '0s' : animDelay,
                        transform: !effectiveIsPlaying && isCranking && isBrass ? 'rotate(-10deg)' : undefined,
                        transformOrigin: 'bottom center',
                    }}
                >
                    <div
                        className="relative w-full h-full flex flex-col items-center"
                        style={{
                            transform: effectiveFacing === 'LEFT' ? 'scaleX(-1)' : undefined,
                            transformOrigin: 'center center',
                        }}
                    >
            <style>{`
                @keyframes shine { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
                .clip-path-bell { clip-path: polygon(0% 100%, 100% 100%, 80% 0%, 20% 0%); }
                .clip-path-bell-forward { clip-path: polygon(0% 20%, 100% 0%, 100% 100%, 0% 80%); }
                .clip-path-bell-up { clip-path: polygon(20% 100%, 80% 100%, 100% 0%, 0% 0%); }
                .clip-path-shield { clip-path: polygon(0 0, 100% 0, 100% 70%, 50% 100%, 0 70%); }
            `}</style>

            {/* UPPER BODY GROUP (Head, Hat, Cape, Torso, Arms, Instrument/Mace - supports poses cleanly) */}
            <div className="absolute inset-0 pointer-events-none" style={upperBodyPoseStyle}>
                {/* HEAD */}
                <div className={`absolute top-4 left-1/2 -translate-x-1/2 ${isSideView ? 'w-9' : 'w-10'} h-10 border-2 border-black/20 shadow-sm rounded-none`} style={{ backgroundColor: appearance.skinColor, zIndex: 40 }}>
                    {view === 'FRONT' ? renderFace() : <div className="absolute inset-0 bg-black/10"></div>}
                    {renderHair()}
                    {renderAccessory()}
                </div>

                {renderHat()}
                {renderMace()}
                
                {/* CAPES (Render Logic determines Z-Index) */}
                {!isSideView && renderCape()}

                {/* TORSO */}
                <div className="absolute top-14 left-1/2 -translate-x-1/2 h-16 flex justify-center" style={{ width: renderTorsoWidth, zIndex: jacketTransform.zIndex || 30 }}>
                    {renderJacket()}
                </div>
                {!isSideView && renderChestPlate()}

                {/* ARMS - Placed cleanly at character sides, normal proportional size, in front of jacket */}
                {isSideView ? (
                    <div className="absolute top-[58px] left-1/2 -translate-x-1/2 z-40 w-12 pointer-events-none" style={{ height: `${armHeight}px` }}>
                        {/* Far/Back Side Arm Reaching Forward to Drum */}
                        <div
                            className={`absolute left-3 top-0 border-2 border-black/30 brightness-90 origin-top ${
                                activePose === 'STICK_CROSS'
                                    ? '-rotate-[64deg] -translate-y-2'
                                    : activePose === 'STICK_UP'
                                        ? '-rotate-[58deg] -translate-y-2'
                                        : effectiveIsPlaying ? 'animate-arm-drum-left' : '-rotate-[38deg]'
                            }`}
                            style={{ width: `${sideArmBackWidth}px`, height: `${sideArmBackHeight}px`, backgroundColor: (isShortSleeve || isNoSleeve || (jacketStyle as string) === 'vest') ? appearance.skinColor : ((jacketStyle === 'varsity' || jacketStyle === 'frat_jacket') ? secondaryColor : jacketColor) }}
                        >
                            {jacketStyle === 'frat_jacket' && <div className="w-full h-1 mt-1" style={{ backgroundColor: jacketColor }}></div>}
                            {!isShortSleeve && !isNoSleeve && jacketStyle !== 'suit' && <div className="absolute bottom-0 w-full h-3.5 border-t border-black/30" style={{ backgroundColor: jacketStyle === 'frat_jacket' ? jacketColor : gloveColor }}></div>}
                        </div>
                        {/* Near/Front Side Arm Reaching Forward to Drum */}
                        <div
                            className={`absolute left-1 top-1 border-2 border-black/30 origin-top ${
                                activePose === 'STICK_CROSS'
                                    ? '-rotate-[68deg] -translate-y-2'
                                    : activePose === 'STICK_UP'
                                        ? '-rotate-[28deg]'
                                        : effectiveIsPlaying ? 'animate-arm-drum-right' : '-rotate-[46deg]'
                            }`}
                            style={{ width: `${sideArmFrontWidth}px`, height: `${sideArmFrontHeight}px`, backgroundColor: (isShortSleeve || isNoSleeve || (jacketStyle as string) === 'vest') ? appearance.skinColor : ((jacketStyle === 'varsity' || jacketStyle === 'frat_jacket') ? secondaryColor : jacketColor) }}
                        >
                            {isShortSleeve && <div className="absolute top-0 w-full h-3.5 border-b border-black/10" style={{ backgroundColor: jacketColor }}></div>}
                            {jacketStyle === 'frat_jacket' && <div className="w-full h-1 mt-1" style={{ backgroundColor: jacketColor }}></div>}
                            {!isShortSleeve && !isNoSleeve && jacketStyle !== 'suit' && <div className="absolute bottom-0 w-full h-4 border-t border-black/30" style={{ backgroundColor: jacketStyle === 'frat_jacket' ? jacketColor : gloveColor }}></div>}
                            {uniform.hasGauntlets && !isShortSleeve && !isNoSleeve && jacketStyle !== 'suit' && <div className="absolute bottom-4 w-full h-3.5 border-t border-black/30" style={{ backgroundColor: secondaryColor }}></div>}
                        </div>
                    </div>
                ) : (
                    <div 
                        className="absolute top-[58px] left-1/2 -translate-x-1/2 z-40 flex justify-between pointer-events-none" 
                        style={{ 
                            width: `${torsoWidth + (armWidth * 2) - 4}px`, 
                            height: `${armHeight}px` 
                        }}
                    >
                        <div 
                            className={`border-2 border-black/20 relative transition-transform ${leftArmAnimClass}`} 
                            style={{ 
                                width: `${armWidth}px`, 
                                height: `${armHeight}px`,
                                backgroundColor: (isShortSleeve || isNoSleeve || (jacketStyle as string) === 'vest') ? appearance.skinColor : ((jacketStyle === 'varsity' || jacketStyle === 'frat_jacket') ? secondaryColor : jacketColor) 
                            }}
                        >
                            {uniform.hasEpaulettes && (
                                <div className="absolute -top-1 -left-1 z-30 flex flex-col items-center pointer-events-none">
                                    <div className="w-5 h-2 rounded-sm border border-black/40 shadow-sm" style={{ backgroundColor: uniform.epauletteColor || secondaryColor }}></div>
                                    <div className="w-5 flex justify-between px-0.5">
                                        {[0, 1, 2, 3].map(f => <div key={f} className="w-[2px] h-2 rounded-b-sm" style={{ backgroundColor: uniform.shoulderCordColor || '#fbbf24' }}></div>)}
                                    </div>
                                </div>
                            )}
                            {uniform.hasShoulderCords && (
                                <div className="absolute top-0 left-0 z-20 pointer-events-none">
                                    <div className="absolute top-[-2px] left-[-4px] w-4 h-3 rounded-sm shadow-sm" style={{ backgroundColor: uniform.shoulderCordColor || '#FFD700' }}></div>
                                    <div className="absolute top-1 left-0 w-5 h-9 border-3 border-t-0 rounded-b-full" style={{ borderColor: uniform.shoulderCordColor || '#FFD700', transform: 'rotate(10deg)' }}></div>
                                </div>
                            )}
                            {jacketStyle === 'frat_jacket' && (
                                <div className="absolute top-2 inset-x-0 flex flex-col gap-0.5 pointer-events-none">
                                    <div className="w-full h-1" style={{ backgroundColor: jacketColor }}></div>
                                    <div className="w-full h-0.5 opacity-80" style={{ backgroundColor: jacketColor }}></div>
                                </div>
                            )}
                            {isShortSleeve && <div className="absolute top-0 w-full h-4 bg-white border-b border-black/10" style={{backgroundColor: jacketColor}}></div>}
                            {!isShortSleeve && !isNoSleeve && jacketStyle !== 'suit' && <div className="absolute bottom-0 w-full h-4 bg-white border-t border-black/30" style={{backgroundColor: jacketStyle === 'frat_jacket' ? jacketColor : gloveColor}}></div>}
                            {jacketStyle === 'suit' && <div className="absolute bottom-0 w-full h-2 bg-white border-t border-black/30"></div>}
                            {uniform.hasGauntlets && !isShortSleeve && !isNoSleeve && jacketStyle !== 'suit' && <div className="absolute bottom-4 w-full h-4 bg-white border-t border-black/30" style={{backgroundColor: secondaryColor}}></div>}
                            {jacketStyle === 'tracksuit' && <div className="absolute left-1 w-1 h-full" style={{ backgroundColor: secondaryColor }}></div>}
                        </div>
                        <div 
                            className={`border-2 border-black/20 relative transition-transform ${rightArmAnimClass}`} 
                            style={{ 
                                width: `${armWidth}px`, 
                                height: `${armHeight}px`,
                                backgroundColor: (isShortSleeve || isNoSleeve || (jacketStyle as string) === 'vest') ? appearance.skinColor : ((jacketStyle === 'varsity' || jacketStyle === 'frat_jacket') ? secondaryColor : jacketColor) 
                            }}
                        >
                            {uniform.hasEpaulettes && (
                                <div className="absolute -top-1 -right-1 z-30 flex flex-col items-center pointer-events-none">
                                    <div className="w-5 h-2 rounded-sm border border-black/40 shadow-sm" style={{ backgroundColor: uniform.epauletteColor || secondaryColor }}></div>
                                    <div className="w-5 flex justify-between px-0.5">
                                        {[0, 1, 2, 3].map(f => <div key={f} className="w-[2px] h-2 rounded-b-sm" style={{ backgroundColor: uniform.shoulderCordColor || '#fbbf24' }}></div>)}
                                    </div>
                                </div>
                            )}
                            {uniform.hasShoulderCords && (
                                <div className="absolute top-0 right-0 z-20 pointer-events-none">
                                    <div className="absolute top-[-2px] right-[-4px] w-4 h-3 rounded-sm shadow-sm" style={{ backgroundColor: uniform.shoulderCordColor || '#FFD700' }}></div>
                                    <div className="absolute top-1 right-0 w-5 h-9 border-3 border-t-0 rounded-b-full" style={{ borderColor: uniform.shoulderCordColor || '#FFD700', transform: 'rotate(-10deg)' }}></div>
                                </div>
                            )}
                            {jacketStyle === 'frat_jacket' && (
                                <div className="absolute top-2 inset-x-0 flex flex-col gap-0.5 pointer-events-none">
                                    <div className="w-full h-1" style={{ backgroundColor: jacketColor }}></div>
                                    <div className="w-full h-0.5 opacity-80" style={{ backgroundColor: jacketColor }}></div>
                                </div>
                            )}
                            {isShortSleeve && <div className="absolute top-0 w-full h-4 bg-white border-b border-black/10" style={{backgroundColor: jacketColor}}></div>}
                            {!isShortSleeve && !isNoSleeve && jacketStyle !== 'suit' && <div className="absolute bottom-0 w-full h-4 bg-white border-t border-black/30" style={{backgroundColor: jacketStyle === 'frat_jacket' ? jacketColor : gloveColor}}></div>}
                            {jacketStyle === 'suit' && <div className="absolute bottom-0 w-full h-2 bg-white border-t border-black/30"></div>}
                            {uniform.hasGauntlets && !isShortSleeve && !isNoSleeve && jacketStyle !== 'suit' && <div className="absolute bottom-4 w-full h-4 bg-white border-t border-black/30" style={{backgroundColor: secondaryColor}}></div>}
                            {jacketStyle === 'tracksuit' && <div className="absolute right-1 w-1 h-full" style={{ backgroundColor: secondaryColor }}></div>}
                        </div>
                    </div>
                )}

                <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 w-full h-full pointer-events-none flex justify-center">
                    {renderInstrument()}
                </div>
            </div>

            {/* LEGS */}
            <div className="absolute inset-0 pointer-events-none" style={legsPoseStyle}>
                {renderPants()}
            </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const BandMemberVisual = React.memo(BandMemberVisualInner);
