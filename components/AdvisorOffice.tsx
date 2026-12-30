import React, { useState } from 'react';
import { Advisor, Job, CareerState, Uniform, Appearance, InstrumentType } from '../types';
import { ADVISOR_DATA, JOBS, DEFAULT_UNIFORMS } from '../constants';
import { Button } from './Button';
import { BandMemberVisual } from './BandMemberVisual';
import { AdvisorOfficeSceneSVG } from './SceneArtwork';

const ADVISOR_UNIFORM: Uniform = {
    ...DEFAULT_UNIFORMS[0],
    id: 'advisor_suit',
    jacketColor: '#7c2d12',
    pantsColor: '#1e293b',
    hatStyle: 'none',
    jacketStyle: 'suit',
    pantsStyle: 'slacks',
    accentColor: '#fef08a',
};

const ADVISOR_APP: Appearance = {
    skinColor: '#7c4722',
    hairColor: '#1a110b',
    hairStyle: 5,
    bodyType: 'average',
    accessoryId: 1,
    height: 0.98,
};

interface AdvisorOfficeProps {
    careerState: CareerState;
    onTakeJob: (job: Job) => void;
    onLeave: () => void;
}

export const AdvisorOffice: React.FC<AdvisorOfficeProps> = ({ careerState, onTakeJob, onLeave }) => {
    const [view, setView] = useState<'DIALOGUE' | 'JOBS'>('DIALOGUE');
    const [dialogueIndex, setDialogueIndex] = useState(0);

    const handleNextDialogue = () => {
        const next = dialogueIndex + 1;
        if (next < ADVISOR_DATA.dialogue.length) {
            setDialogueIndex(next);
        } else {
            setView('JOBS');
        }
    };

    return (
        <div className="w-full h-full bg-[#2c1a0e] flex items-center justify-center p-8 font-mono text-black relative overflow-hidden">
            <div className="absolute inset-0 opacity-35">
                <AdvisorOfficeSceneSVG />
            </div>
            
            <div className="z-10 w-full max-w-4xl bg-white/95 border-4 border-[#8b4513] shadow-[10px_10px_0_rgba(0,0,0,0.3)] p-8 flex flex-col h-full max-h-[640px]">
                
                {/* Header */}
                <div className="flex justify-between items-center border-b-4 border-[#8b4513] pb-4 mb-4">
                    <div>
                        <h2 className="text-3xl font-bold uppercase">Academic Advising</h2>
                        <p className="text-gray-600 font-bold">Dr. Roberts • Student Success Center</p>
                    </div>
                    <Button onClick={onLeave} variant="secondary">LEAVE OFFICE</Button>
                </div>

                <div className="flex-grow flex gap-8">
                    {/* Advisor Drawn Portrait Stage */}
                    <div className="w-1/3 flex flex-col items-center justify-end bg-[#f5e6d3] border-4 border-[#8b4513] relative overflow-hidden shadow-inner">
                        <div className="absolute inset-0">
                            <AdvisorOfficeSceneSVG />
                        </div>
                        <div className="relative z-10 transform scale-[1.85] origin-bottom mb-2">
                            <BandMemberVisual
                                instrument={InstrumentType.MACE}
                                showInstrument={false}
                                uniform={ADVISOR_UNIFORM}
                                appearance={ADVISOR_APP}
                                scale={1}
                            />
                        </div>
                        <div className="relative z-20 w-full bg-[#8b4513] text-amber-200 text-center py-1 text-xs font-black tracking-widest uppercase">
                            DR. ROBERTS · ADVISOR
                        </div>
                    </div>

                    {/* Interaction Area */}
                    <div className="w-2/3 flex flex-col">
                        {view === 'DIALOGUE' ? (
                            <div className="flex-grow flex flex-col justify-between">
                                <div className="bg-[#fffdf0] p-6 border-2 border-black h-full shadow-inner relative">
                                    <div className="absolute -top-3 left-4 bg-[#8b4513] text-white px-2 py-1 text-xs font-bold">DR. ROBERTS SAYS:</div>
                                    <p className="text-xl leading-relaxed mt-4">"{ADVISOR_DATA.dialogue[dialogueIndex]}"</p>
                                </div>
                                <div className="mt-4 flex justify-end">
                                    <Button onClick={handleNextDialogue} className="animate-pulse">NEXT &gt;</Button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex-grow flex flex-col">
                                <h3 className="text-xl font-bold mb-4 bg-yellow-200 inline-block px-2">AVAILABLE CAMPUS JOBS</h3>
                                <div className="space-y-4 overflow-y-auto pr-2">
                                    {JOBS.map(job => (
                                        <div key={job.id} className="border-2 border-gray-300 p-4 hover:border-black transition-colors bg-white">
                                            <div className="flex justify-between items-start mb-2">
                                                <h4 className="font-bold text-lg">{job.title}</h4>
                                                <span className="bg-green-100 text-green-800 px-2 py-1 text-xs font-bold border border-green-300">${job.wage}/shift</span>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-2">{job.description}</p>
                                            <div className="flex justify-between items-center text-xs text-gray-500">
                                                <span>Cost: -{job.energyCost} Energy</span>
                                                <Button 
                                                    onClick={() => onTakeJob(job)} 
                                                    className="text-xs py-2 px-4"
                                                    disabled={careerState.currentJob?.id === job.id}
                                                >
                                                    {careerState.currentJob?.id === job.id ? 'CURRENT JOB' : 'APPLY'}
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
