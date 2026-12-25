import React from 'react';
import { BandPose } from '../types';

interface PoseSelectorProps {
    pose: BandPose;
    onChange: (pose: BandPose) => void;
    className?: string;
}

const POSE_OPTIONS: { id: BandPose; label: string; title: string }[] = [
    { id: 'NONE', label: 'Idle', title: 'Static attention stance (default)' },
    { id: 'PLAYING', label: 'Animate', title: 'Preview live playing & marching motion' },
    { id: 'SNARE_LEAN', label: 'Crab Squat', title: 'Wide bent-knee drumline power squat' },
    { id: 'STICK_CROSS', label: 'Stick X', title: 'Drumsticks or mallets crossed high at chest' },
    { id: 'STICK_UP', label: 'Stick Up', title: 'Right stick upright beside shoulder, left angled across drum' },
    { id: 'DM_BACKBEND', label: 'DM Arch', title: 'Drum Major deep backward arch with mace raised' },
    { id: 'HORN_ARCH', label: 'Horn Arch', title: 'Hornline upward bell arch back' }
];

export const PoseSelector: React.FC<PoseSelectorProps> = ({ pose, onChange, className = '' }) => {
    return (
        <div className={`flex flex-wrap items-center gap-1 bg-black/85 border border-white/25 p-1 shadow-xl ${className}`}>
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-400 px-1.5 select-none">
                POSE
            </span>
            {POSE_OPTIONS.map((opt) => {
                const active = pose === opt.id;
                return (
                    <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange(opt.id)}
                        title={opt.title}
                        className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                            active
                                ? 'bg-amber-500 text-black border-white'
                                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800 hover:text-white'
                        }`}
                    >
                        {opt.label}
                    </button>
                );
            })}
        </div>
    );
};
