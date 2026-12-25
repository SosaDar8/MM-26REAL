
import React, { useState } from 'react';
import { GameState, BandMember, StaffMember, SectionKey, SectionNamesMap } from '../types';
import { MOCK_RECRUITS, MOCK_STAFF, DEFAULT_SECTION_NAMES, SECTION_METADATA, SECTION_NAME_PRESETS, getSectionDisplayName } from '../constants';
import { SECTION_CULTURAL_SPOTLIGHTS, campusQuadArt, drumlineCloseupArt } from '../services/artAssets';
import { soundManager } from '../services/soundManager';
import { Button } from './Button';

interface ManagementProps {
  gameState: GameState;
  onRecruit: (member: BandMember) => void;
  onHireStaff: (staff: StaffMember) => void;
  onBack: () => void;
  setGameState?: React.Dispatch<React.SetStateAction<GameState>>;
}

export const Management: React.FC<ManagementProps> = ({ gameState, onRecruit, onHireStaff, onBack, setGameState }) => {
  const [sectionNamesDraft, setSectionNamesDraft] = useState<SectionNamesMap>({
    ...DEFAULT_SECTION_NAMES,
    ...(gameState.sectionNames || gameState.identity?.sectionNames || {})
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSaveSectionNames = () => {
    if (!setGameState) return;
    const cleaned: SectionNamesMap = { ...DEFAULT_SECTION_NAMES };
    for (const key of Object.keys(SECTION_METADATA) as SectionKey[]) {
      cleaned[key] = (sectionNamesDraft[key] || DEFAULT_SECTION_NAMES[key]).trim().slice(0, 28) || DEFAULT_SECTION_NAMES[key];
    }
    setGameState(prev => ({
      ...prev,
      sectionNames: cleaned,
      identity: {
        ...prev.identity,
        sectionNames: cleaned
      }
    }));
    soundManager.playSuccess();
    setSavedMsg('Section Names updated across video close-ups, audio focus mix, and rosters!');
    setTimeout(() => setSavedMsg(null), 4000);
  };

  const applyTraditionPreset = (presetId: string) => {
    const preset = SECTION_NAME_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    const next = { ...DEFAULT_SECTION_NAMES, ...preset.names };
    setSectionNamesDraft(next);
    soundManager.playClick();
    if (setGameState) {
      setGameState(prev => ({
        ...prev,
        sectionNames: next,
        identity: { ...prev.identity, sectionNames: next }
      }));
      setSavedMsg(`Applied "${preset.name}" Section Identities!`);
      setTimeout(() => setSavedMsg(null), 3500);
    }
  };

  return (
    <div className="h-full bg-slate-900 p-6 sm:p-8 text-white font-mono overflow-y-auto space-y-6">
      {/* Editorial Artwork Banner */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-amber-500/60 shadow-2xl">
        <div className="grid grid-cols-1 md:grid-cols-2 h-44 sm:h-48">
          <img src={campusQuadArt} alt="HBCU Campus Band Practice" className="w-full h-full object-cover" style={{ imageRendering: 'pixelated' }} />
          <img src={drumlineCloseupArt} alt="HBCU Drumline Excellence" className="w-full h-full object-cover hidden md:block" style={{ imageRendering: 'pixelated' }} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/75 to-slate-950/55 flex flex-col sm:flex-row justify-between items-start sm:items-end p-5 gap-4">
          <div>
            <div className="inline-block bg-amber-400 text-black text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded mb-1.5">
              DIRECTOR OPERATIONS &amp; HERITAGE COMMAND
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-yellow-400 tracking-tight uppercase">
              {gameState.bandName || 'BAND OFFICE'} PERSONNEL
            </h1>
            <p className="text-xs sm:text-sm text-gray-300">
              Manage Roster, Section Names &amp; HBCU Musical Leadership
            </p>
          </div>
          <div className="bg-black/80 border-2 border-emerald-500/60 px-4 py-2 rounded-lg text-right shrink-0">
            <div className="text-[10px] text-gray-400 uppercase font-bold">CURRENT TREASURY</div>
            <div className="text-2xl font-black text-emerald-400">${gameState.funds.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* SECTION IDENTITIES & CULTURAL ROLES */}
      <section className="bg-slate-950/90 border-2 border-amber-500/50 rounded-xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-gray-800 pb-3">
          <div>
            <h2 className="text-xl font-black text-amber-400 uppercase flex items-center gap-2">
              <span>🥁</span>
              <span>Section Names &amp; HBCU Cultural Roles</span>
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Customize every section&apos;s signature nickname. Close-up video cams bear these exact names and elevate that section to <span className="text-yellow-300 font-bold">LOUDEST IN THE MIX</span>.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SECTION_NAME_PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyTraditionPreset(p.id)}
                className="px-2.5 py-1.5 bg-slate-900 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 rounded text-[10px] font-bold text-amber-300 transition-colors cursor-pointer"
                title={p.tradition}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {(Object.keys(SECTION_METADATA) as SectionKey[]).map(key => {
            const meta = SECTION_METADATA[key];
            const spotlight = SECTION_CULTURAL_SPOTLIGHTS[key];
            const activeName = setGameState
              ? sectionNamesDraft[key]
              : getSectionDisplayName(gameState, key);
            return (
              <div key={key} className="bg-slate-900 border border-slate-700 rounded-lg p-3 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-black text-white flex items-center gap-1.5">
                      <span>{meta.icon}</span>
                      <span>{meta.label}</span>
                    </span>
                    <span className="text-[9px] font-bold uppercase text-amber-400 bg-amber-950/60 border border-amber-500/30 px-1.5 py-0.5 rounded">
                      {meta.shortTag}
                    </span>
                  </div>
                  {setGameState ? (
                    <input
                      type="text"
                      maxLength={28}
                      value={activeName || ''}
                      onChange={e => setSectionNamesDraft(prev => ({ ...prev, [key]: e.target.value }))}
                      placeholder={DEFAULT_SECTION_NAMES[key]}
                      className="w-full bg-black border border-gray-700 focus:border-amber-400 px-2.5 py-1.5 rounded text-xs font-bold text-yellow-200 outline-none"
                    />
                  ) : (
                    <div className="bg-black/70 border border-gray-800 px-2.5 py-1.5 rounded text-xs font-bold text-yellow-300">
                      {activeName}
                    </div>
                  )}
                </div>
                {spotlight && (
                  <p className="text-[10px] text-gray-400 leading-relaxed">
                    <span className="text-amber-300 font-bold">{spotlight.tradition}</span> {spotlight.sonicRole}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {savedMsg && (
          <div className="bg-emerald-950/80 border border-emerald-500 text-emerald-200 text-xs px-3 py-2 rounded font-bold">
            ✅ {savedMsg}
          </div>
        )}

        {setGameState && (
          <div className="flex justify-end">
            <Button onClick={handleSaveSectionNames} variant="success" className="text-xs px-5 py-2">
              💾 SAVE SECTION IDENTITIES (FREE)
            </Button>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Current Roster */}
        <div className="bg-slate-950/80 p-4 border-2 border-slate-700 rounded-xl">
            <h2 className="text-xl mb-4 text-blue-300 font-black">ACTIVE ROSTER</h2>
            <ul className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {gameState.members.map(m => (
                    <li key={m.id} className="flex justify-between items-center bg-slate-800 p-2 border-b border-gray-700 rounded">
                        <div>
                            <div className="font-bold text-sm">{m.name}</div>
                            <div className="text-[11px] text-gray-400">
                              {m.instrument} • <span className="text-amber-300">{getSectionDisplayName(gameState, m.instrument)}</span>
                            </div>
                        </div>
                        <div className="flex flex-col gap-1 text-right">
                           <div className="flex gap-2 text-xs">
                               <span className="text-blue-400 font-bold" title="Marching Skill">M:{m.marchSkill}</span>
                               <span className="text-green-400 font-bold" title="Playing Skill">P:{m.playSkill}</span>
                           </div>
                           <div className="text-[10px]">
                               Chem: <span className={(m.chemistry || 50) > 70 ? 'text-pink-400' : 'text-gray-400'}>{m.chemistry || 50}%</span>
                           </div>
                        </div>
                    </li>
                ))}
            </ul>
        </div>

        {/* Recruiting */}
        <div className="bg-slate-950/80 p-4 border-2 border-slate-700 rounded-xl">
            <h2 className="text-xl mb-4 text-yellow-300 font-black">RECRUITING</h2>
            <ul className="space-y-4">
                {MOCK_RECRUITS.map(recruit => {
                    const hasRecruiter = gameState.staff.some(s => s.role === 'Recruiter');
                    const finalSalary = hasRecruiter ? Math.floor(recruit.salary * 0.8) : recruit.salary;
                    const canAfford = gameState.funds >= finalSalary;
                    const isHired = gameState.members.some(m => m.id === recruit.id);

                    if (isHired) return null;

                    return (
                        <li key={recruit.id} className="bg-slate-800 p-3 border border-slate-600 rounded flex flex-col gap-2">
                            <div className="flex justify-between">
                                <span className="font-bold">{recruit.name}</span>
                                <span className="text-yellow-400">
                                    {hasRecruiter ? <span className="line-through text-gray-500 mr-2">${recruit.salary}</span> : null}
                                    ${finalSalary}
                                </span>
                            </div>
                            <div className="text-xs text-gray-300">{recruit.instrument} ({getSectionDisplayName(gameState, recruit.instrument)})</div>
                            <div className="flex gap-2 text-xs mb-2">
                                <div className="bg-blue-900 px-1.5 py-0.5 rounded">March: {recruit.marchSkill}</div>
                                <div className="bg-green-900 px-1.5 py-0.5 rounded">Play: {recruit.playSkill}</div>
                                <div className="bg-purple-900 px-1.5 py-0.5 rounded">Show: {recruit.showmanship}</div>
                            </div>
                            <Button 
                                disabled={!canAfford} 
                                onClick={() => onRecruit(recruit)}
                                variant={canAfford ? 'success' : 'secondary'}
                                className="w-full text-xs"
                            >
                                {canAfford ? 'HIRE TALENT' : 'INSUFFICIENT FUNDS'}
                            </Button>
                        </li>
                    );
                })}
            </ul>
        </div>

        {/* Current Staff */}
        <div className="bg-slate-950/80 p-4 border-2 border-slate-700 rounded-xl">
            <h2 className="text-xl mb-4 text-purple-300 font-black">CURRENT STAFF</h2>
            {gameState.staff.length === 0 ? (
                <div className="text-sm text-gray-500 italic">No staff hired yet.</div>
            ) : (
                <ul className="space-y-2">
                    {gameState.staff.map(s => {
                        let effect = '';
                        if (s.role === 'Recruiter') effect = '-20% Recruiting Cost';
                        if (s.role === 'Equipment Manager') effect = '-20% Uniform Cost';
                        if (s.role === 'Music Arranger') effect = '+2 Skill/Practice';
                        if (s.role === 'Visual Tech') effect = '+2 Skill/Practice';
                        if (s.role === 'Assistant Director') effect = '-3 Energy/Practice';
                        if (s.role === 'Percussion Instructor') effect = '+3 Percussion Skill/Practice';
                        if (s.role === 'Guard Instructor') effect = '+3 Guard Skill/Practice';
                        if (s.role === 'Brass Caption Head') effect = '+3 Brass Skill/Practice';

                        return (
                            <li key={s.id} className="flex flex-col bg-slate-800 p-2 border-b border-gray-700 rounded">
                                <div className="font-bold">{s.name}</div>
                                <div className="text-xs text-gray-400">{s.role}</div>
                                <div className="text-xs text-yellow-400 mt-1">{effect}</div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>

        {/* Staff Hiring */}
        <div className="bg-slate-950/80 p-4 border-2 border-slate-700 rounded-xl">
            <h2 className="text-xl mb-4 text-green-300 font-black">HIRE STAFF</h2>
            <ul className="space-y-4">
                {MOCK_STAFF.map(staff => {
                    const canAfford = gameState.funds >= staff.salary;
                    const isHired = gameState.staff.some(s => s.id === staff.id);

                    if (isHired) return null;

                    let effect = '';
                    if (staff.role === 'Recruiter') effect = '-20% Recruiting Cost';
                    if (staff.role === 'Equipment Manager') effect = '-20% Uniform Cost';
                    if (staff.role === 'Music Arranger') effect = '+2 Skill/Practice';
                    if (staff.role === 'Visual Tech') effect = '+2 Skill/Practice';
                    if (staff.role === 'Assistant Director') effect = '-3 Energy/Practice';
                    if (staff.role === 'Percussion Instructor') effect = '+3 Percussion Skill/Practice';
                    if (staff.role === 'Guard Instructor') effect = '+3 Guard Skill/Practice';
                    if (staff.role === 'Brass Caption Head') effect = '+3 Brass Skill/Practice';

                    return (
                        <li key={staff.id} className="bg-slate-800 p-3 border border-slate-600 rounded flex flex-col gap-2">
                            <div className="flex justify-between">
                                <span className="font-bold">{staff.name}</span>
                                <span className="text-yellow-400">${staff.salary}</span>
                            </div>
                            <div className="text-sm text-gray-400">{staff.role}</div>
                            <div className="text-xs text-yellow-400">{effect}</div>
                            <Button 
                                disabled={!canAfford} 
                                onClick={() => onHireStaff(staff)}
                                variant={canAfford ? 'success' : 'secondary'}
                                className="w-full text-xs mt-2"
                            >
                                {canAfford ? 'HIRE STAFF' : 'INSUFFICIENT FUNDS'}
                            </Button>
                        </li>
                    );
                })}
            </ul>
        </div>
      </div>

      <div className="pt-2 pb-4 text-center">
         <Button onClick={onBack} className="w-64">RETURN TO DASHBOARD</Button>
      </div>
    </div>
  );
};

