import React, { useState } from 'react';
import { Button } from './Button';
import { SCHOOLS_DATA, DEFAULT_APPEARANCE, DEFAULT_SECTION_NAMES, GREEK_ORGS, generateProceduralLogo, DEFAULT_STUDENT_OUTFITS, getSchoolUniform } from '../constants';
import { INITIAL_CAREER_MESSAGES } from '../services/messageGenerator';
import { CareerState, InstrumentType, Appearance, Director, DirectorTrait, DirectorOutfit } from '../types';
import { AvatarEditor } from './AvatarEditor';
import { CareerIntroCutscene, CareerIntroRewards } from './CareerIntroCutscene';
import { SchoolCrestLogo } from './SchoolCrestLogo';
import { BandMemberVisual } from './BandMemberVisual';
import { ImportedSchoolPayload, SchoolImportModal } from './SchoolImportModal';

interface CareerSetupProps {
    onComplete: (careerState: CareerState, identity: any) => void;
    onBack: () => void;
}

export const CareerSetup: React.FC<CareerSetupProps> = ({ onComplete, onBack }) => {
    const [step, setStep] = useState<'PATH' | 'CHARACTER' | 'FAMILY_ASK' | 'SCHOOL'>('PATH');
    const [careerPath, setCareerPath] = useState<'HS' | 'COLLEGE'>('HS');
    const [familyBonuses, setFamilyBonuses] = useState<CareerIntroRewards | null>(null);
    
    // Character State
    const [name, setName] = useState('Player One');
    const [gender, setGender] = useState<'Male'|'Female'|'Non-Binary'>('Male');
    const [socialGroup, setSocialGroup] = useState<string>('');
    const [bandName, setBandName] = useState('');
    const [customMascot, setCustomMascot] = useState('');
    const [location, setLocation] = useState('');
    const [instrument, setInstrument] = useState<InstrumentType>(InstrumentType.SNARE);
    const [appearance, setAppearance] = useState<Appearance>(DEFAULT_APPEARANCE);
    const [studentOutfit, setStudentOutfit] = useState<DirectorOutfit>({ ...DEFAULT_STUDENT_OUTFITS[0] });
    const [selectedSchoolId, setSelectedSchoolId] = useState<string>('');
    const [schoolSearch, setSchoolSearch] = useState('');
    const [showSchoolLocker, setShowSchoolLocker] = useState(false);
    
    // Mock director for editing visuals
    const mockDirector: Director = {
        name: name || 'Band Student',
        gender: gender === 'Female' ? 'FEMALE' : 'MALE',
        trait: DirectorTrait.SHOWMAN,
        appearance: appearance,
        currentOutfitId: studentOutfit.id,
        outfits: DEFAULT_STUDENT_OUTFITS.map(o => ({ ...o }))
    };

    const handleAvatarSave = (d: Director) => {
        setAppearance(d.appearance);
        const active = d.outfits.find(o => o.id === d.currentOutfitId) || d.outfits[0] || DEFAULT_STUDENT_OUTFITS[0];
        setStudentOutfit(active);
        setStep('FAMILY_ASK');
    };

    const handleSchoolSelect = (schoolId: string) => {
        setSelectedSchoolId(schoolId);
        // Fraternities and Greek life are now optional and explored on campus during Career Mode
        finalizeSetup(schoolId, '');
    };

    const handleEnrollImportedSchool = (imported: ImportedSchoolPayload) => {
        const initials = (imported.logoText || imported.schoolName.slice(0, 2)).toUpperCase().slice(0, 3);
        const schoolLogo = generateProceduralLogo(imported.primaryColor, imported.secondaryColor, initials, `imp_${imported.schoolName}`);
        const initialSectionMembers = [
            { id: 'sec-1', name: 'Mike (Section Leader)', rank: 'SECTION LEADER', instrument, chemistry: 60, avatarColor: '#3b82f6', bio: 'Senior caption leader. Demands clean tempo and high knees.' },
            { id: 'sec-2', name: 'Jay (Roommate)', rank: 'P1 (STARTER)', instrument, chemistry: 85, avatarColor: '#10b981', bio: 'Freshman roommate. Loves dining hall pizza and late-night pad sessions.' },
            { id: 'sec-3', name: 'Jessica', rank: 'P2 (CORE)', instrument, chemistry: 70, avatarColor: '#f59e0b', bio: 'Sophomore powerhouse. Has every drill coordinate memorized.' },
            { id: 'sec-4', name: 'Alex', rank: 'P3 (RESERVE)', instrument, chemistry: 55, avatarColor: '#8b5cf6', bio: 'Junior alternate working hard to regain starter chair.' }
        ];
        const bonusWallet = familyBonuses?.wallet || 0;
        const baseSkill = careerPath === 'HS' ? 30 : 50;
        const initialState: CareerState = {
            playerName: name,
            gender,
            socialGroup: '',
            playerAppearance: appearance,
            instrument,
            level: 'Freshman',
            schoolId: `imported_${imported.sourceGame}_${Date.now()}`,
            energy: Math.max(25, Math.min(100, 100 + (familyBonuses?.energy || 0))),
            academics: Math.max(0, Math.min(100, 85 + (familyBonuses?.academics || 0))),
            skill: Math.max(0, Math.min(100, baseSkill + (familyBonuses?.skill || 0))),
            xp: familyBonuses?.xp || 0,
            directorTrust: Math.max(0, Math.min(100, 50 + (familyBonuses?.directorTrust || 0))),
            sectionHype: Math.max(0, Math.min(100, 50 + (familyBonuses?.sectionHype || 0))),
            rank: 'P4 (ALTERNATE)',
            rankIndex: 0,
            week: 1,
            timeSlots: 5,
            seenTutorial: false,
            hasCompletedOnboarding: false,
            hasCompletedBandCamp: false,
            casualOutfit: { ...studentOutfit },
            outfits: DEFAULT_STUDENT_OUTFITS.map(o => ({ ...o })),
            messages: INITIAL_CAREER_MESSAGES.map(m => ({ ...m })),
            unlockedItems: ['item_freshman_tee'],
            dormDecor: ['item_dorm_poster'],
            transactions: [{ id: `tx-init-${Date.now()}`, date: 'Today', type: 'INCOME', category: 'PERFORMANCE', amount: 50, description: 'Freshman Band Stipend' }],
            currentLocation: 'DORM',
            wallet: 50 + bonusWallet,
            perks: [],
            skillPoints: 1,
            history: [`Imported ${imported.schoolName} from ${imported.sourceGame} and enrolled as a ${instrument} marcher.`],
            practiceStats: { totalSessions: 0, highScore: 0, streak: 0 },
            sectionMembers: initialSectionMembers
        };
        const identity = {
            schoolName: imported.schoolName,
            schoolType: imported.schoolType,
            foundingYear: imported.foundingYear || 1892,
            mascot: customMascot || imported.mascot || 'Marchers',
            primaryColor: imported.primaryColor,
            secondaryColor: imported.secondaryColor,
            schoolLogo,
            bandLogo: schoolLogo,
            schoolLogoText: initials,
            bandLogoText: initials,
            useSchoolLogo: true,
            bandName: bandName || imported.bandName || `${imported.schoolName} Band`,
            directorName: 'Dr. Director',
            schoolLocation: location || imported.location || 'Campus',
            schoolStyle: imported.schoolStyle,
            sectionNames: { ...DEFAULT_SECTION_NAMES },
        };
        onComplete(initialState, identity);
    };

    const finalizeSetup = (schoolId: string, group: string) => {
        const school = SCHOOLS_DATA.find(s => s.id === schoolId);
        if (!school) return;

        const initialSectionMembers = [
            { id: 'sec-1', name: 'Mike (Section Leader)', rank: 'SECTION LEADER', instrument: instrument, chemistry: 60, avatarColor: '#3b82f6', bio: 'Senior caption leader. Demands clean tempo and high knees.' },
            { id: 'sec-2', name: 'Jay (Roommate)', rank: 'P1 (STARTER)', instrument: instrument, chemistry: 85, avatarColor: '#10b981', bio: 'Freshman roommate. Loves dining hall pizza and late-night pad sessions.' },
            { id: 'sec-3', name: 'Jessica', rank: 'P2 (CORE)', instrument: instrument, chemistry: 70, avatarColor: '#f59e0b', bio: 'Sophomore powerhouse. Has every drill coordinate memorized.' },
            { id: 'sec-4', name: 'Alex', rank: 'P3 (RESERVE)', instrument: instrument, chemistry: 55, avatarColor: '#8b5cf6', bio: 'Junior alternate working hard to regain starter chair.' }
        ];

        const bonusWallet = familyBonuses?.wallet || 0;
        const baseSkill = careerPath === 'HS' ? 30 : 50;
        const initialHistory = [`Enrolled at ${school.name} as a ${instrument} marcher.`];
        if (familyBonuses) {
            initialHistory.push(`Said goodbye to Mom, Dad, Maya, and Nana before picking ${school.name}.`);
        }
        const initialTransactions = [
            { id: `tx-init-${Date.now()}`, date: 'Today', type: 'INCOME' as const, category: 'PERFORMANCE' as const, amount: 50, description: 'Freshman Band Stipend' }
        ];
        if (bonusWallet > 0) {
            initialTransactions.unshift({
                id: `tx-family-sendoff-${Date.now()}`,
                date: 'Send-Off',
                type: 'INCOME',
                category: 'PERFORMANCE',
                amount: bonusWallet,
                description: 'Nana & Family Send-Off Gift',
            });
        }

        const initialState: CareerState = {
            playerName: name,
            gender: gender,
            socialGroup: group,
            playerAppearance: appearance,
            instrument: instrument,
            level: careerPath === 'HS' ? 'Freshman' : 'Freshman',
            schoolId: school.id,
            energy: Math.max(25, Math.min(100, 100 + (familyBonuses?.energy || 0))),
            academics: Math.max(0, Math.min(100, 85 + (familyBonuses?.academics || 0))),
            skill: Math.max(0, Math.min(100, baseSkill + (familyBonuses?.skill || 0))),
            xp: familyBonuses?.xp || 0,
            directorTrust: Math.max(0, Math.min(100, 50 + (familyBonuses?.directorTrust || 0))),
            sectionHype: Math.max(0, Math.min(100, 50 + (familyBonuses?.sectionHype || 0))),
            rank: 'P4 (ALTERNATE)',
            rankIndex: 0, // Start as P4 Alternate
            week: 1,
            timeSlots: 5,
            seenTutorial: false,
            hasCompletedOnboarding: false,
            hasCompletedBandCamp: false,
            casualOutfit: { ...studentOutfit },
            outfits: DEFAULT_STUDENT_OUTFITS.map(o => o.id === studentOutfit.id ? { ...studentOutfit } : { ...o }),
            messages: INITIAL_CAREER_MESSAGES.map(m => ({ ...m })),
            unlockedItems: ['item_freshman_tee'],
            dormDecor: ['item_dorm_poster'],
            transactions: initialTransactions,
            currentLocation: 'DORM',
            wallet: 50 + bonusWallet,
            perks: [], // Will be inited in Hub
            skillPoints: 1,
            history: initialHistory,
            practiceStats: {
                totalSessions: 0,
                highScore: 0,
                streak: 0
            },
            sectionMembers: initialSectionMembers
        };

        // Auto-generate 16x16 crest logo & unique section names for the selected school
        const effectiveBandName = bandName || school.bandName || school.name + ' Band';
        const effectiveMascot = customMascot || school.mascot || 'Mascot';
        const initials = school.name
            .replace(/University|College|High School|High|Institute|Academy|Men's/gi, ' ')
            .replace(/[^a-zA-Z0-9\s]/g, ' ')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(w => w[0])
            .join('')
            .toUpperCase() || 'MB';
        const schoolLogo = generateProceduralLogo(school.colors[0], school.colors[1], initials, school.id);
        const schoolSectionNames = school.sectionNames
            ? { ...school.sectionNames }
            : { ...DEFAULT_SECTION_NAMES };

        const identity = {
            schoolName: school.name,
            schoolType: school.type,
            foundingYear: 1881,
            mascot: effectiveMascot,
            primaryColor: school.colors[0],
            secondaryColor: school.colors[1],
            schoolLogo: schoolLogo,
            bandLogo: schoolLogo,
            schoolLogoText: initials,
            bandLogoText: initials,
            useSchoolLogo: true,
            bandName: effectiveBandName,
            directorName: school.directorName || 'Dr. Director',
            schoolLocation: location || school.location || 'Campus',
            schoolStyle: school.style,
            sectionNames: schoolSectionNames,
        };

        onComplete(initialState, identity);
    };

    return (
        <div className="h-full bg-slate-900 text-white font-mono flex flex-col overflow-hidden">
            {step === 'PATH' && (
                <div className="flex-grow flex flex-col items-center justify-center p-8">
                    <h1 className="text-5xl font-black text-yellow-400 mb-8">CHOOSE YOUR PATH</h1>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
                        <div 
                            onClick={() => { setCareerPath('HS'); setStep('CHARACTER'); }}
                            className="bg-slate-800 border-4 border-white p-8 hover:bg-slate-700 cursor-pointer transition-transform hover:scale-105"
                        >
                            <h2 className="text-3xl font-bold mb-2">HIGH SCHOOL</h2>
                            <p className="text-green-400 mb-4">START AS AN 8TH GRADER</p>
                            <ul className="text-sm space-y-2 text-gray-300">
                                <li>• Learn the fundamentals</li>
                                <li>• 4 Years of Progression</li>
                                <li>• Sectionals & Small Events</li>
                                <li>• Goal: Earn a Scholarship</li>
                            </ul>
                        </div>
                        <div 
                            onClick={() => { setCareerPath('COLLEGE'); setStep('CHARACTER'); }}
                            className="bg-slate-800 border-4 border-yellow-500 p-8 hover:bg-slate-700 cursor-pointer transition-transform hover:scale-105"
                        >
                            <h2 className="text-3xl font-bold mb-2">COLLEGE</h2>
                            <p className="text-yellow-400 mb-4">START AS A FRESHMAN</p>
                            <ul className="text-sm space-y-2 text-gray-300">
                                <li>• Elite Performance Level</li>
                                <li>• Fight for your spot on the line</li>
                                <li>• Huge Stadiums & TV Broadcasts</li>
                                <li>• Goal: Become Drum Major</li>
                            </ul>
                        </div>
                    </div>
                    <Button onClick={onBack} variant="secondary" className="mt-12">CANCEL</Button>
                </div>
            )}

            {step === 'CHARACTER' && (
                <div className="flex flex-col h-full overflow-hidden">
                    <div className="bg-black p-4 border-b border-gray-700 flex flex-col gap-2 z-50 flex-shrink-0 shadow-md">
                        <h2 className="text-2xl text-yellow-400">CREATE BAND MEMBER</h2>
                        <div className="flex flex-wrap gap-4">
                            <input 
                                value={name} 
                                onChange={(e) => setName(e.target.value)}
                                className="bg-gray-800 border border-gray-600 px-2 py-1 text-white"
                                placeholder="Enter Name"
                            />
                            <select 
                                value={gender}
                                onChange={(e) => setGender(e.target.value as any)}
                                className="bg-gray-800 border border-gray-600 px-2 py-1 text-white"
                            >
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                                <option value="Non-Binary">Non-Binary</option>
                            </select>
                            <select 
                                value={instrument}
                                onChange={(e) => setInstrument(e.target.value as InstrumentType)}
                                className="bg-gray-800 border border-gray-600 px-2 py-1 text-white"
                            >
                                {Object.values(InstrumentType).filter(i => i !== InstrumentType.MACE && i !== InstrumentType.GUARD && i !== InstrumentType.MAJORETTE).map(i => <option key={i} value={i}>{i}</option>)}
                            </select>
                        </div>
                    </div>
                    
                    {/* Editor Container - Flex Grow to take remaining height */}
                    <div className="flex-grow relative overflow-hidden">
                        <AvatarEditor 
                            director={mockDirector} 
                            isStudent={true}
                            onBack={() => setStep('PATH')}
                            onSave={handleAvatarSave}
                        />
                    </div>
                </div>
            )}

            {step === 'FAMILY_ASK' && (
                <CareerIntroCutscene
                    mode="FAMILY_ASK"
                    careerPath={careerPath}
                    career={{
                        playerName: name || 'Player One',
                        gender,
                        playerAppearance: appearance,
                        instrument,
                        level: 'Freshman',
                        schoolId: '',
                        energy: 100,
                        academics: 85,
                        skill: careerPath === 'HS' ? 30 : 50,
                        xp: 0,
                        directorTrust: 50,
                        sectionHype: 50,
                        rank: 'P4 (ALTERNATE)',
                        rankIndex: 0,
                        week: 1,
                        timeSlots: 5,
                        seenTutorial: false,
                        casualOutfit: { ...studentOutfit },
                        outfits: DEFAULT_STUDENT_OUTFITS.map(o => ({ ...o })),
                        messages: [],
                        unlockedItems: [],
                        dormDecor: [],
                        transactions: [],
                        currentLocation: 'DORM',
                        wallet: 50,
                        perks: [],
                        skillPoints: 1,
                        history: [],
                    }}
                    onFamilyAskComplete={(bonuses) => {
                        setFamilyBonuses(bonuses);
                        setStep('SCHOOL');
                    }}
                    onComplete={() => setStep('SCHOOL')}
                />
            )}

            {step === 'SCHOOL' && (
                <div className="flex-grow p-6 sm:p-8 overflow-y-auto custom-scrollbar">
                    <h1 className="text-3xl sm:text-4xl text-center font-black text-yellow-400 mb-2 tracking-wider">
                        SELECT YOUR {careerPath === 'HS' ? 'HIGH SCHOOL' : 'COLLEGE'}
                    </h1>
                    <p className="text-center text-gray-400 text-xs sm:text-sm mb-6 max-w-xl mx-auto">
                        Choose your band program. You will march as an auditioned student member under the leadership of the school's Band Director!
                    </p>
                    
                    {/* Search & Custom Override Bar */}
                    <div className="max-w-4xl mx-auto mb-6 bg-black/90 p-4 border-2 border-gray-700 rounded-lg shadow-xl">
                        <div className="mb-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                              <label className="block text-yellow-400 text-xs font-bold uppercase">🔍 SEARCH SCHOOLS OR BANDS</label>
                              <button
                                type="button"
                                onClick={() => setShowSchoolLocker(true)}
                                className="bg-cyan-700 hover:bg-cyan-600 border border-cyan-300 text-white text-[10px] font-black px-3 py-1 rounded cursor-pointer whitespace-nowrap"
                              >
                                🏫 IMPORT FROM THE YARD 26 / CODE
                              </button>
                            </div>
                            <input 
                                value={schoolSearch}
                                onChange={(e) => setSchoolSearch(e.target.value)}
                                className="w-full bg-gray-900 px-3 py-2 text-white border border-gray-600 rounded text-sm placeholder-gray-500 focus:border-yellow-400 focus:outline-none"
                                placeholder="Search e.g. Bayou Crest, Suncoast, Magnolia, Brass Hurricane, Marching 120..."
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-800 text-xs">
                            <div>
                                <label className="block text-gray-400 text-[10px] uppercase font-bold mb-1">CUSTOM MASCOT (OPTIONAL)</label>
                                <input 
                                    value={customMascot}
                                    onChange={(e) => setCustomMascot(e.target.value)}
                                    className="w-full bg-gray-900 p-1.5 text-white border border-gray-700 rounded text-xs"
                                    placeholder="Overrides school default"
                                />
                            </div>
                            <div>
                                <label className="block text-gray-400 text-[10px] uppercase font-bold mb-1">CUSTOM BAND NAME (OPTIONAL)</label>
                                <input 
                                    value={bandName}
                                    onChange={(e) => setBandName(e.target.value)}
                                    className="w-full bg-gray-900 p-1.5 text-white border border-gray-700 rounded text-xs"
                                    placeholder="Overrides school band name"
                                />
                            </div>
                            <div>
                                <label className="block text-gray-400 text-[10px] uppercase font-bold mb-1">LOCATION (OPTIONAL)</label>
                                <input 
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    className="w-full bg-gray-900 p-1.5 text-white border border-gray-700 rounded text-xs"
                                    placeholder="e.g. Baton Rouge, LA"
                                />
                            </div>
                        </div>
                    </div>

                    {/* School Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                        {SCHOOLS_DATA
                            .filter(s => careerPath === 'HS' ? s.type === 'High School' : s.type === 'College')
                            .filter(s => {
                                if (!schoolSearch.trim()) return true;
                                const q = schoolSearch.toLowerCase();
                                return s.name.toLowerCase().includes(q) ||
                                       (s.bandName && s.bandName.toLowerCase().includes(q)) ||
                                       (s.directorName && s.directorName.toLowerCase().includes(q)) ||
                                       (s.mascot && s.mascot.toLowerCase().includes(q)) ||
                                       (s.location && s.location.toLowerCase().includes(q));
                            })
                            .map(school => {
                            const previewUniform = getSchoolUniform(school);
                            const fmt = (v?: string) => (v || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                            const uniformSummary = [fmt(previewUniform.jacketStyle), fmt(previewUniform.hatStyle), previewUniform.capeStyle && previewUniform.capeStyle !== 'none' ? `${fmt(previewUniform.capeStyle)} Cape` : null]
                                .filter(Boolean)
                                .join(' · ');
                            return (
                            <div key={school.id} className="bg-slate-800/90 border-2 border-gray-700 hover:border-yellow-400 rounded-lg overflow-hidden flex flex-col shadow-xl transition-all duration-200 hover:-translate-y-1 group">
                                {/* School Colors Header Banner with Custom Crest Logo & Live Uniform Preview */}
                                <div className="min-h-24 w-full relative overflow-hidden flex items-center gap-3 p-3" style={{ backgroundColor: school.colors[0] }}>
                                    <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/75"></div>
                                    <div className="absolute top-2 right-2 flex gap-1 items-center z-10">
                                        <div className="w-3.5 h-3.5 rounded-full border border-white/80 shadow" style={{ backgroundColor: school.colors[0] }} title="Primary Color"></div>
                                        <div className="w-3.5 h-3.5 rounded-full border border-white/80 shadow" style={{ backgroundColor: school.colors[1] }} title="Secondary Color"></div>
                                    </div>
                                    <div className="relative z-10 shrink-0">
                                        <SchoolCrestLogo school={school} size={58} />
                                    </div>
                                    <div className="relative z-10 min-w-0 flex-1 pr-6">
                                        <div className="text-[10px] font-black uppercase tracking-wider text-yellow-300 drop-shadow truncate">
                                            {school.location || (school.type === 'College' ? 'University Campus' : 'District')}
                                        </div>
                                        <h2 className="text-lg font-black text-white leading-tight drop-shadow line-clamp-2">{school.name}</h2>
                                    </div>
                                </div>

                                <div className="p-4 flex-grow flex flex-col justify-between gap-3">
                                    {/* Band & Uniform Showcase */}
                                    <div>
                                        <div className="flex items-center gap-3 bg-black/60 px-2.5 py-2 rounded border border-yellow-500/30 mb-2">
                                            <div className="w-16 h-28 pb-1 shrink-0 flex items-end justify-center overflow-hidden bg-gradient-to-b from-slate-800/80 to-slate-950 rounded border border-white/10">
                                                <BandMemberVisual
                                                    instrument={InstrumentType.TRUMPET}
                                                    uniform={previewUniform}
                                                    appearance={{ ...DEFAULT_APPEARANCE, skinColor: '#8d5524', hairColor: '#000000', hairStyle: 1, bodyType: 'athletic', height: 1 }}
                                                    scale={0.44}
                                                    showInstrument={false}
                                                    noBounce={true}
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="text-[10px] font-bold text-gray-400 uppercase">Marching Band</div>
                                                <div className="text-sm font-black text-yellow-400 truncate">
                                                    {school.bandName || `${school.name} Band`}
                                                </div>
                                                <div className="mt-1.5 text-[9px] font-bold text-gray-400 uppercase">Signature Uniform</div>
                                                <div className="text-[10px] font-semibold text-white/90 leading-snug">
                                                    {uniformSummary}
                                                </div>
                                                <div className="mt-1 flex flex-wrap gap-1">
                                                    {previewUniform.hasEpaulettes && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">Epaulettes</span>}
                                                    {previewUniform.hasBaldric && <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">Baldric</span>}
                                                    {previewUniform.hasWaistSash && <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Sash</span>}
                                                    {previewUniform.chestPlate && <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">Shield</span>}
                                                    {previewUniform.hasBootCuffs && <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">Boots</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-2 text-xs mb-2">
                                            <div className="bg-gray-900/60 p-1.5 rounded">
                                                <span className="text-[9px] text-gray-500 block uppercase">Director</span>
                                                <span className="font-bold text-gray-200 truncate block">{school.directorName || 'Dr. Director'}</span>
                                            </div>
                                            <div className="bg-gray-900/60 p-1.5 rounded">
                                                <span className="text-[9px] text-gray-500 block uppercase">Mascot</span>
                                                <span className="font-bold text-gray-200 truncate block">{school.mascot || 'Tigers'}</span>
                                            </div>
                                        </div>

                                        {school.sectionNames && (
                                            <div className="bg-slate-900/80 border border-slate-700/80 rounded px-2.5 py-1.5 mb-2 text-[10px] leading-snug">
                                                <div className="text-[9px] font-bold text-gray-400 uppercase mb-0.5">Signature Sections</div>
                                                <div className="text-amber-300 truncate">
                                                    🥁 {school.sectionNames.SNARE} · 🎺 {school.sectionNames.BRASS}
                                                </div>
                                                <div className="text-sky-300 truncate">
                                                    💃 {school.sectionNames.MAJORETTES} · 🚩 {school.sectionNames.GUARD}
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="text-[10px] text-gray-400 uppercase font-bold">Prestige:</span>
                                            <div className="flex gap-0.5 text-yellow-400 text-xs">
                                                {[...Array(school.prestige)].map((_, i) => <span key={i}>★</span>)}
                                            </div>
                                            <span className="text-[9px] text-gray-500 ml-auto uppercase font-mono font-bold bg-gray-900 px-1.5 py-0.5 rounded">
                                                {school.style}
                                            </span>
                                        </div>

                                        <p className="text-xs text-gray-300 line-clamp-3 leading-relaxed">{school.description}</p>
                                    </div>

                                    {/* Enroll Action */}
                                    <div className="pt-2 border-t border-gray-700/60">
                                        <Button 
                                            onClick={() => handleSchoolSelect(school.id)} 
                                            className="w-full text-xs font-black py-2.5 bg-yellow-500 hover:bg-yellow-400 text-black border-2 border-yellow-300 shadow-[2px_2px_0_0_#000] cursor-pointer"
                                        >
                                            AUDITION & ENROLL &rarr;
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        );})}
                    </div>

                    {SCHOOLS_DATA.filter(s => careerPath === 'HS' ? s.type === 'High School' : s.type === 'College').filter(s => {
                        if (!schoolSearch.trim()) return true;
                        const q = schoolSearch.toLowerCase();
                        return s.name.toLowerCase().includes(q) || (s.bandName && s.bandName.toLowerCase().includes(q));
                    }).length === 0 && (
                        <div className="text-center py-12 text-gray-400">
                            <p className="text-lg">No schools matched "{schoolSearch}".</p>
                            <button onClick={() => setSchoolSearch('')} className="mt-2 text-yellow-400 underline cursor-pointer text-sm">
                                Clear search filter
                            </button>
                        </div>
                    )}

                    <div className="mt-8 text-center pb-8">
                        <Button onClick={() => setStep('CHARACTER')} variant="secondary">BACK TO CHARACTER</Button>
                    </div>
                </div>
            )}
            {showSchoolLocker && (
                <SchoolImportModal
                    onClose={() => setShowSchoolLocker(false)}
                    onImport={handleEnrollImportedSchool}
                />
            )}
        </div>
    );
};