import React, { useState, useEffect, useMemo, useRef } from 'react';
import { GameState, InstrumentType, Uniform } from '../types';
import { Button } from './Button';
import { soundManager } from '../services/soundManager';
import { getSectionDisplayName } from '../constants';

interface ShortsPlayerProps {
    gameState: GameState;
    onBack: () => void;
}

export interface BandShortItem {
    id: string;
    title: string;
    channel: string;
    subscribers: string;
    verified: boolean;
    likes: number;
    category: 'GOOD' | 'MESSUP' | 'SECTION' | 'MY_BAND';
    sectionType: 'SNARE' | 'TENOR' | 'TROMBONE' | 'TUBA' | 'TRUMPET' | 'WOODWINDS' | 'MAJORETTE' | 'MACE' | 'DRILL' | 'SOLO';
    audioCue: 'cadence' | 'fanfare' | 'fail' | 'cheer' | 'screamer' | 'horn_slide';
    tag: string;
    description: string;
    primaryColor: string;
    secondaryColor: string;
    isUserBand?: boolean;
    initialComments: Array<{ id: string | number; user: string; text: string; time: string; likes: number }>;
}

export const ShortsPlayer: React.FC<ShortsPlayerProps> = ({ gameState, onBack }) => {
    const userBandName = gameState.bandName || 'Our Marching Band';
    const userSchool = gameState.identity?.schoolName || 'Our School';
    const userPrimary = gameState.identity?.primaryColor || '#dc2626';
    const userSecondary = gameState.identity?.secondaryColor || '#ffffff';
    const rivalSchool = gameState.rivalIdentity?.schoolName || 'St. Jude State';
    const rivalPrimary = gameState.rivalIdentity?.primaryColor || '#7c2d12';
    const rivalSecondary = gameState.rivalIdentity?.secondaryColor || '#fbbf24';

    // Base shorts catalog
    const baseShorts: BandShortItem[] = useMemo(() => [
        // 1. SECTION: Snare Close-up
        {
            id: 'short-snare-chops',
            title: 'CRANKED CHOPS: Snare line clean flams & backsticking at 134 BPM 🔥🥁',
            channel: 'PercussionLab',
            subscribers: '185K',
            verified: true,
            likes: 42100,
            category: 'SECTION',
            sectionType: 'SNARE',
            audioCue: 'cadence',
            tag: '#SnareLine #Drumline #HBCUChops',
            description: 'Insane batter head close-up! Check the left-hand thumb position and inverted cheeses.',
            primaryColor: '#2563eb',
            secondaryColor: '#ffffff',
            initialComments: [
                { id: 1, user: '@snare_nerd', text: 'Cleaner than my browser history 😭', time: '2h ago', likes: 1420 },
                { id: 2, user: '@rimclicker', text: 'That high-tension crank is hitting 134 BPM like butter.', time: '4h ago', likes: 890 },
                { id: 3, user: '@drumboss', text: 'Backsticking at that speed without clipping rims is wild.', time: '5h ago', likes: 320 }
            ]
        },
        // 2. MESS UP: Dropped Mace
        {
            id: 'short-fail-mace',
            title: 'DROPPED MACE ON NATIONAL TV: Drum major slip caught in 4K 💀😭',
            channel: 'BandBloopersHQ',
            subscribers: '320K',
            verified: true,
            likes: 98400,
            category: 'MESSUP',
            sectionType: 'MACE',
            audioCue: 'fail',
            tag: '#BandFail #DrumMajor #Bloopers',
            description: 'Double helicopter toss went wrong on live television. Look at his recovery salute though!',
            primaryColor: rivalPrimary,
            secondaryColor: rivalSecondary,
            initialComments: [
                { id: 1, user: '@maceking', text: 'Bro saluted the turf like it was intentional 💀', time: '1h ago', likes: 5400 },
                { id: 2, user: '@fieldcritic', text: 'The band director on the sideline: 🗿🗿🗿', time: '3h ago', likes: 3890 },
                { id: 3, user: '@freshman_flute', text: 'He is definitely running stadiums Monday 6 AM.', time: '4h ago', likes: 2100 }
            ]
        },
        // 3. GOOD STUFF: The 100-Yard Wedge Drill
        {
            id: 'short-good-wedge-drill',
            title: 'THE WEDGE DRILL: 200 marchers intersecting at 180 BPM with zero collisions 📐✨',
            channel: 'DrillDesignPro',
            subscribers: '140K',
            verified: true,
            likes: 67300,
            category: 'GOOD',
            sectionType: 'DRILL',
            audioCue: 'fanfare',
            tag: '#DrillPerfection #HalftimeShow #MarchingArt',
            description: 'High-cam stadium view of our diamond wedge intersection. Millimeter precision from every rank!',
            primaryColor: '#059669',
            secondaryColor: '#fef08a',
            initialComments: [
                { id: 1, user: '@drill_geek', text: 'The interval step size on this is pure geometry magic.', time: '2h ago', likes: 1820 },
                { id: 2, user: '@hornleader', text: 'Zero collisions, full tone while backward marching. 10/10.', time: '4h ago', likes: 980 }
            ]
        },
        // 4. SECTION: Trombone Suicides
        {
            id: 'short-trombone-suicide',
            title: 'TROMBONE SUICIDES: Extreme slide ducking routine! Duck or get hit 🤯',
            channel: 'SlideArmy',
            subscribers: '210K',
            verified: true,
            likes: 83500,
            category: 'SECTION',
            sectionType: 'TROMBONE',
            audioCue: 'horn_slide',
            tag: '#TromboneSuicide #LowBrass #BandChoreo',
            description: '4-man suicide routine with outer slides passing within 2 inches of their noses!',
            primaryColor: '#b45309',
            secondaryColor: '#ffffff',
            initialComments: [
                { id: 1, user: '@slide_god', text: 'If anyone flinches the dentist is getting rich 😂', time: '30m ago', likes: 3200 },
                { id: 2, user: '@tuba_player', text: 'Low brass is a different breed of human.', time: '1h ago', likes: 1940 }
            ]
        },
        // 5. USER BAND HIGHLIGHT (n urs too!)
        {
            id: 'short-my-band-highlight',
            title: `${userBandName} Hornline BLASTS the Rival Bench! 🎺🔊 (Recorded live on the 50)`,
            channel: `${userBandName} Official`,
            subscribers: `${gameState.fans} Fans`,
            verified: true,
            likes: Math.max(1200, gameState.fans * 3),
            category: 'MY_BAND',
            sectionType: 'TUBA',
            audioCue: 'cheer',
            tag: `#${userSchool.replace(/\s+/g, '')} #${userBandName.replace(/\s+/g, '')} #OurBand`,
            description: `Live from the 50-yard line! Listen to the power when our tubas and baritones lock into the low chord.`,
            primaryColor: userPrimary,
            secondaryColor: userSecondary,
            isUserBand: true,
            initialComments: [
                { id: 1, user: '@alumni_president', text: `That's our program right there! Sounding like legends! 👏`, time: '10m ago', likes: 450 },
                { id: 2, user: '@stadium_fan', text: `I was in section 108 and my seat was vibrating 🔥`, time: '30m ago', likes: 280 },
                { id: 3, user: '@bandhead26', text: `Director has them playing with serious conviction this year!`, time: '1h ago', likes: 190 }
            ]
        },
        // 6. MESS UP: Drill Collision
        {
            id: 'short-fail-drill-crash',
            title: 'DRILL PILEUP: Trumpet missed the 8-to-5 step and triggered a 4-man crash 🚑💀',
            channel: 'BandBloopersHQ',
            subscribers: '320K',
            verified: true,
            likes: 112000,
            category: 'MESSUP',
            sectionType: 'DRILL',
            audioCue: 'fail',
            tag: '#BandCrash #DrillFail #OutStep',
            description: 'Count 48... one wrong diagonal step caused a full section domino crash!',
            primaryColor: '#7f1d1d',
            secondaryColor: '#ffffff',
            initialComments: [
                { id: 1, user: '@dotbook_lover', text: 'And that is why we check our dot books at the 40 yard line 💀', time: '1h ago', likes: 4900 },
                { id: 2, user: '@mellophone_guy', text: 'The sousaphone casually stepping over the pile and playing on 😭', time: '2h ago', likes: 3600 }
            ]
        },
        // 7. SECTION: Tenor Arounds
        {
            id: 'short-tenor-sweep',
            title: 'EXTREME TENOR SWEEP: 5-drum quad arounds, zero rim clicks 🥁💨',
            channel: 'QuadBeasts',
            subscribers: '95K',
            verified: false,
            likes: 38200,
            category: 'SECTION',
            sectionType: 'TENOR',
            audioCue: 'cadence',
            tag: '#TenorQuads #Quints #DrumlineSpeed',
            description: 'Flying across drums 1 through 4 and the spock in a continuous 32nd note pattern.',
            primaryColor: '#4338ca',
            secondaryColor: '#c7d2fe',
            initialComments: [
                { id: 1, user: '@wrist_speed', text: 'His forearms are going to be made of titanium.', time: '3h ago', likes: 1100 },
                { id: 2, user: '@snare_captain', text: 'Clean arounds, hands stay relaxed.', time: '6h ago', likes: 450 }
            ]
        },
        // 8. SECTION: High Note Screamer
        {
            id: 'short-trumpet-screamer',
            title: 'HIGH NOTE SCREAMER: Trumpet soloist hitting Triple C over 50,000 fans 🎺⚡',
            channel: 'ScreamerNetwork',
            subscribers: '160K',
            verified: true,
            likes: 74900,
            category: 'SECTION',
            sectionType: 'TRUMPET',
            audioCue: 'screamer',
            tag: '#LeadTrumpet #HighNote #TripleC',
            description: 'Unfiltered stadium audio of the final chord lead trumpet release! Straight to the press box.',
            primaryColor: '#854d0e',
            secondaryColor: '#fef08a',
            initialComments: [
                { id: 1, user: '@brass_king', text: 'My eardrums just ascended to a higher plane.', time: '1h ago', likes: 2800 },
                { id: 2, user: '@choir_director', text: 'How do vocal cords or lips even produce that frequency 😳', time: '3h ago', likes: 1400 }
            ]
        },
        // 9. SECTION: Majorette Death Drop
        {
            id: 'short-majorette-drop',
            title: 'SYNCHRONIZED DEATH DROP: 4 majorettes dropping simultaneously on turf 💃👑',
            channel: 'HBCUDanceLife',
            subscribers: '410K',
            verified: true,
            likes: 125000,
            category: 'SECTION',
            sectionType: 'MAJORETTE',
            audioCue: 'cheer',
            tag: '#DeathDrop #Majorettes #HBCUDance #Stroll',
            description: 'Flawless timing on the beat 4 bass drum drop! Sequins, twirl, and straight to the turf.',
            primaryColor: '#9d174d',
            secondaryColor: '#fbcfe8',
            initialComments: [
                { id: 1, user: '@dance_captain', text: 'The synchronicity is completely out of this world 🔥', time: '45m ago', likes: 4100 },
                { id: 2, user: '@band_mom', text: 'My knees hurt just watching this incredible routine!', time: '2h ago', likes: 2300 }
            ]
        },
        // 10. MESS UP: Flying Drumstick
        {
            id: 'short-fail-flying-stick',
            title: 'FLYING DRUMSTICK: Snare stick snapped and flew 40 yards into rival bleachers 🥢💨',
            channel: 'BandBloopersHQ',
            subscribers: '320K',
            verified: true,
            likes: 89000,
            category: 'MESSUP',
            sectionType: 'SNARE',
            audioCue: 'fail',
            tag: '#SnareFail #StickFly #Drumline',
            description: 'He cranked so hard the Vic Firth stick launched like a javelin into section 104.',
            primaryColor: '#374151',
            secondaryColor: '#f3f4f6',
            initialComments: [
                { id: 1, user: '@stick_catcher', text: 'I caught it in row 12! Free souvenir haha', time: '1h ago', likes: 3100 },
                { id: 2, user: '@battery_tech', text: 'Pulled a spare from his boot in 0.5 seconds like a secret agent.', time: '2h ago', likes: 2150 }
            ]
        },
        // 11. GOOD STUFF: Stand Battle Knockout
        {
            id: 'short-good-battle-knockout',
            title: 'STAND BATTLE KNOCKOUT: When the rival band lowered horns and took a seat 💥',
            channel: '5thQuarterCentral',
            subscribers: '280K',
            verified: true,
            likes: 91400,
            category: 'GOOD',
            sectionType: 'SOLO',
            audioCue: 'fanfare',
            tag: '#StandBattle #5thQuarter #BandBeef',
            description: 'Countered their tune in a higher key with 20 BPM faster tempo. Complete knockout!',
            primaryColor: '#7c3aed',
            secondaryColor: '#ede9fe',
            initialComments: [
                { id: 1, user: '@swac_fanatic', text: 'You know it is over when the drum major puts the mace down.', time: '1h ago', likes: 3800 },
                { id: 2, user: '@tuba_boss', text: 'That tubaline tone blew them right off the bleachers.', time: '3h ago', likes: 1950 }
            ]
        },
        // 12. USER BAND DRUMLINE SHORT (n urs too!)
        {
            id: 'short-my-band-drumline',
            title: `${userBandName} Drumline: Flams so clean you could eat off them 🥁✨`,
            channel: `${userBandName} Official`,
            subscribers: `${gameState.fans} Fans`,
            verified: true,
            likes: Math.max(950, gameState.fans * 2),
            category: 'MY_BAND',
            sectionType: 'SNARE',
            audioCue: 'cadence',
            tag: `#${userBandName.replace(/\s+/g, '')} #Drumline #CleanHands`,
            description: 'Section rehearsal close-up before the game. Watch the stick heights match down to the millimeter!',
            primaryColor: userPrimary,
            secondaryColor: userSecondary,
            isUserBand: true,
            initialComments: [
                { id: 1, user: '@alumni_percussion', text: 'Proud to see the traditional grip heritage alive and well! Best line in the nation 🥁👑', time: '1h ago', likes: 310 },
                { id: 2, user: '@salty_rival_snare', text: 'Honestly y’all only get hyped cuz you win every week... let somebody else shine 💀😒', time: '2h ago', likes: 190 },
                { id: 3, user: '@glaze_machine', text: 'Hang these hands in the Hall of Fame already, flawless fanfare!! 🔥', time: '3h ago', likes: 440 }
            ]
        },
        // 13. USER BAND TRUMPET FANFARE (Glaze + Jealous Haters)
        {
            id: 'short-my-band-trumpet-fanfare',
            title: `${userBandName} ${getSectionDisplayName(gameState, 'TRUMPET')} FANFARE: Triple-C Blast Over the 50 🎺🔥`,
            channel: `${userBandName} Official`,
            subscribers: `${gameState.fans} Fans`,
            verified: true,
            likes: Math.max(1850, gameState.fans * 4),
            category: 'MY_BAND',
            sectionType: 'TRUMPET',
            audioCue: 'screamer',
            tag: `#SectionFanfare #${userBandName.replace(/\s+/g, '')} #HighBrass`,
            description: `Full ${getSectionDisplayName(gameState, 'TRUMPET')} fanfare feature lighting up the bleachers. Zero cracked partials!`,
            primaryColor: userPrimary,
            secondaryColor: userSecondary,
            isUserBand: true,
            initialComments: [
                { id: 1, user: '@certified_glazer', text: 'GOAT hornline!! Nobody in this league breathes the same air as them 👑🔊', time: '14m ago', likes: 620 },
                { id: 2, user: '@rival_burners', text: 'Mid tbh 🙄 people only glazing cuz the scoreboard always favors them', time: '29m ago', likes: 95 },
                { id: 3, user: '@brass_head', text: 'That fanfare modulation made the whole press box shake 😭🔥', time: '1h ago', likes: 410 }
            ]
        },
        // 14. USER BAND WOODWIND FANFARE
        {
            id: 'short-my-band-woodwind-fanfare',
            title: `${userBandName} ${getSectionDisplayName(gameState, 'WOODWINDS')} FANFARE: Fastest Woodwind Feature on Turf 🎷✨`,
            channel: 'FifthQuarterReels',
            subscribers: '290K',
            verified: true,
            likes: Math.max(1420, gameState.fans * 3),
            category: 'SECTION',
            sectionType: 'WOODWINDS',
            audioCue: 'fanfare',
            tag: `#WoodwindFanfare #${userBandName.replace(/\s+/g, '')} #SectionLove`,
            description: `${getSectionDisplayName(gameState, 'WOODWINDS')} section fanfare slicing clean through the stadium mix!`,
            primaryColor: userPrimary,
            secondaryColor: userSecondary,
            isUserBand: true,
            initialComments: [
                { id: 1, user: '@flute_stan', text: 'Give the woodwind section a championship statue outside the band hall!! 🎷🏆', time: '22m ago', likes: 530 },
                { id: 2, user: '@jealous_drummer', text: 'I’m sick of seeing them win every category every week, stop being this clean 😭😒', time: '48m ago', likes: 215 }
            ]
        },
        // 15. USER BAND TROMBONE SUICIDE FANFARE
        {
            id: 'short-my-band-trombone-fanfare',
            title: `${userBandName} ${getSectionDisplayName(gameState, 'TROMBONE')} FANFARE: Synchronized Slide Snap + Blast 🎺💥`,
            channel: `${userBandName} Official`,
            subscribers: `${gameState.fans} Fans`,
            verified: true,
            likes: Math.max(1650, gameState.fans * 3),
            category: 'MY_BAND',
            sectionType: 'TROMBONE',
            audioCue: 'horn_slide',
            tag: `#LowBrassFanfare #${userBandName.replace(/\s+/g, '')} #Slides`,
            description: `Close-up from the ${getSectionDisplayName(gameState, 'TROMBONE')} fanfare feature. Unmatched visual snap and pedal tone rumble.`,
            primaryColor: userPrimary,
            secondaryColor: userSecondary,
            isUserBand: true,
            initialComments: [
                { id: 1, user: '@superfan_99', text: 'Best program in the country and it is NOT close 🏆🔥', time: '18m ago', likes: 490 },
                { id: 2, user: '@hater_hq', text: 'All this choreography just to make the rest of us look bad... overrated!! 💀', time: '40m ago', likes: 112 }
            ]
        }
    ], [userBandName, userSchool, userPrimary, userSecondary, rivalPrimary, rivalSecondary, gameState]);

    // Active Category Filter
    const [activeCategory, setActiveCategory] = useState<'ALL' | 'GOOD' | 'MESSUP' | 'SECTION' | 'MY_BAND'>('ALL');
    const [currentShortIndex, setCurrentShortIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [showComments, setShowComments] = useState(false);
    const [likedShorts, setLikedShorts] = useState<Record<string, boolean>>({});
    const [likesCountMap, setLikesCountMap] = useState<Record<string, number>>({});
    const [userCommentsMap, setUserCommentsMap] = useState<Record<string, Array<{ id: string | number; user: string; text: string; time: string; likes: number }>>>({});
    const [newCommentInput, setNewCommentInput] = useState('');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newShortTitle, setNewShortTitle] = useState('');
    const [newShortSection, setNewShortSection] = useState<'SNARE' | 'TENOR' | 'TROMBONE' | 'TUBA' | 'TRUMPET' | 'WOODWINDS' | 'MAJORETTE' | 'MACE' | 'DRILL'>('SNARE');
    const [newShortCategory, setNewShortCategory] = useState<'GOOD' | 'MESSUP' | 'SECTION'>('SECTION');
    const [customCreatedShorts, setCustomCreatedShorts] = useState<BandShortItem[]>([]);
    const [floatingHearts, setFloatingHearts] = useState<Array<{ id: number; left: number }>>([]);
    const [shortToast, setShortToast] = useState<string | null>(null);

    const notifyShort = (msg: string) => {
        setShortToast(msg);
        setTimeout(() => setShortToast(null), 2600);
    };

    // Combine all shorts
    const allShorts = useMemo(() => {
        return [...customCreatedShorts, ...baseShorts];
    }, [customCreatedShorts, baseShorts]);

    const filteredShorts = useMemo(() => {
        if (activeCategory === 'ALL') return allShorts;
        return allShorts.filter(s => s.category === activeCategory);
    }, [allShorts, activeCategory]);

    const activeShort = filteredShorts[currentShortIndex] || filteredShorts[0];

    // Trigger Audio Sound & Focused Section Priority on Short Switch
    useEffect(() => {
        if (!activeShort || isMuted) {
            soundManager.setFocusedSection(null);
            soundManager.stopOpponentBand();
            soundManager.stopSequence();
            return;
        }

        try {
            soundManager.setFocusedSection(activeShort.sectionType);
            if (activeShort.audioCue === 'cadence') {
                soundManager.startOpponentBand('loud', 'good', 'cadence');
            } else if (activeShort.audioCue === 'fanfare' || activeShort.audioCue === 'screamer') {
                soundManager.startOpponentBand('loud', 'good', 'song');
            } else if (activeShort.audioCue === 'fail') {
                soundManager.playError();
            } else if (activeShort.audioCue === 'cheer') {
                soundManager.playCrowdCheer();
            } else if (activeShort.audioCue === 'horn_slide') {
                soundManager.startOpponentBand('loud', 'good', 'song');
            }
        } catch(e) {}

        return () => {
            soundManager.setFocusedSection(null);
            soundManager.stopOpponentBand();
            soundManager.stopSequence();
        };
    }, [activeShort?.id, activeShort?.sectionType, isMuted]);

    const handleNext = () => {
        if (currentShortIndex < filteredShorts.length - 1) {
            setCurrentShortIndex(prev => prev + 1);
        } else {
            setCurrentShortIndex(0); // loop
        }
        setShowComments(false);
    };

    const handlePrev = () => {
        if (currentShortIndex > 0) {
            setCurrentShortIndex(prev => prev - 1);
        } else {
            setCurrentShortIndex(filteredShorts.length - 1);
        }
        setShowComments(false);
    };

    const handleToggleLike = () => {
        if (!activeShort) return;
        const shortId = activeShort.id;
        const currentLiked = likedShorts[shortId];
        const currentCount = likesCountMap[shortId] || activeShort.likes;

        setLikedShorts(prev => ({ ...prev, [shortId]: !currentLiked }));
        setLikesCountMap(prev => ({
            ...prev,
            [shortId]: currentLiked ? currentCount - 1 : currentCount + 1
        }));

        if (!currentLiked) {
            // Spawn floating hearts
            const newHearts = Array.from({ length: 5 }, (_, i) => ({
                id: Date.now() + i,
                left: 35 + Math.random() * 30
            }));
            setFloatingHearts(prev => [...prev, ...newHearts]);
            setTimeout(() => {
                setFloatingHearts(prev => prev.slice(5));
            }, 1200);
            try { soundManager.playSuccess(); } catch(e) {}
        }
    };

    const handleAddComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCommentInput.trim() || !activeShort) return;

        const isCareer = gameState.mode === 'CAREER';
        const authorName = isCareer 
            ? `@${(gameState.career?.playerName || 'Marcher').replace(/\s+/g, '')} (${userBandName})` 
            : `@Director (${userBandName})`;

        const newComment = {
            id: `comm-${Date.now()}`,
            user: authorName,
            text: newCommentInput.trim(),
            time: 'Just now',
            likes: 1
        };

        const shortId = activeShort.id;
        const existing = userCommentsMap[shortId] || activeShort.initialComments;
        setUserCommentsMap(prev => ({
            ...prev,
            [shortId]: [newComment, ...existing]
        }));
        setNewCommentInput('');
    };

    const handleCreateBandShort = () => {
        if (!newShortTitle.trim()) return;
        const customSecName = getSectionDisplayName(gameState, newShortSection);
        const newShort: BandShortItem = {
            id: `user-short-${Date.now()}`,
            title: newShortTitle.trim(),
            channel: `${userBandName} Official`,
            subscribers: `${gameState.fans} Fans`,
            verified: true,
            likes: Math.floor(Math.random() * 500) + 120,
            category: 'MY_BAND',
            sectionType: newShortSection,
            audioCue: newShortCategory === 'MESSUP' ? 'fail' : (newShortSection === 'SNARE' || newShortSection === 'TENOR' ? 'cadence' : 'fanfare'),
            tag: `#${userBandName.replace(/\s+/g, '')} #${customSecName.replace(/\s+/g, '')} #BandLife`,
            description: `Close-up spotlight from ${userBandName}'s ${customSecName}!`,
            primaryColor: userPrimary,
            secondaryColor: userSecondary,
            isUserBand: true,
            initialComments: [
                { id: 1, user: '@superfan_central', text: `Best ${customSecName} fanfare in the whole country!! Unmatched 🏆🔥`, time: 'Just now', likes: 28 },
                { id: 2, user: '@salty_rival_fan', text: `Y'all only get views cuz you never lose... let somebody else breathe 💀😒`, time: 'Just now', likes: 9 },
                { id: 3, user: '@alumni_drumline', text: 'Keep holding down the standards!', time: 'Just now', likes: 16 }
            ]
        };

        setCustomCreatedShorts(prev => [newShort, ...prev]);
        setShowCreateModal(false);
        setNewShortTitle('');
        setActiveCategory('MY_BAND');
        setCurrentShortIndex(0);
        notifyShort(`Published ${customSecName} Short to MeTube!`);
    };

    // Render interactive visual canvas/mock per section
    const renderVisualRepresentation = (short: BandShortItem) => {
        const isMessUp = short.category === 'MESSUP';

        return (
            <div className="w-full h-full relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-gray-900 via-black to-slate-950">
                
                {/* Background stadium blur ambience */}
                <div 
                    className="absolute inset-0 opacity-20 pointer-events-none"
                    style={{
                        backgroundImage: `radial-gradient(circle at 50% 30%, ${short.primaryColor} 0%, transparent 70%)`
                    }}
                ></div>

                {/* Section Specific Close-up Visuals */}
                {short.sectionType === 'SNARE' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-125">
                        {/* High-Tension Snare Drum Top View */}
                        <div className="relative w-48 h-48 rounded-full border-8 border-gray-300 shadow-[0_0_40px_rgba(255,255,255,0.2)] bg-neutral-900 flex items-center justify-center overflow-hidden">
                            {/* Batter Head Texture & Center Dot */}
                            <div className="w-40 h-40 rounded-full border-2 border-gray-600 bg-neutral-800 flex items-center justify-center">
                                <div className="w-16 h-16 rounded-full bg-white/20 border border-white/40 flex items-center justify-center">
                                    <div className="text-[9px] font-black text-gray-400">HIGH TENSION</div>
                                </div>
                            </div>
                            {/* Snare Tension Lugs (10 around rim) */}
                            {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg, i) => (
                                <div 
                                    key={i} 
                                    className="absolute w-2.5 h-3 bg-gray-200 border border-black shadow"
                                    style={{ transform: `rotate(${deg}deg) translate(0, -96px)` }}
                                ></div>
                            ))}
                            {/* Drumsticks playing in motion */}
                            <div className="absolute w-2 h-28 bg-amber-200 border border-amber-900 rounded-full origin-bottom transform -rotate-25 -translate-y-8 animate-[bounce_0.15s_infinite]">
                                <div className="w-3 h-4 bg-amber-300 rounded-full mx-auto -mt-1 border border-black"></div>
                            </div>
                            <div className="absolute w-2 h-28 bg-amber-200 border border-amber-900 rounded-full origin-bottom transform rotate-25 -translate-y-8 animate-[bounce_0.15s_infinite_0.07s]">
                                <div className="w-3 h-4 bg-amber-300 rounded-full mx-auto -mt-1 border border-black"></div>
                            </div>
                        </div>
                        {/* High-speed motion sparks */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none text-2xl animate-ping opacity-60">
                            💥
                        </div>
                        <div className="mt-4 bg-black/80 px-3 py-1 rounded-full border border-yellow-400 text-yellow-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            ⚡ 134 BPM INVERTED FLAMS
                        </div>
                    </div>
                )}

                {short.sectionType === 'TENOR' && (
                    <div className="relative flex flex-col items-center animate-fade-in">
                        {/* 5-Drum Quad / Quint Layout */}
                        <div className="relative w-64 h-48 flex items-center justify-center">
                            {/* Spock (center) */}
                            <div className="absolute top-4 w-16 h-16 rounded-full border-4 border-gray-300 bg-neutral-800 shadow"></div>
                            {/* Drum 1 (left inner) */}
                            <div className="absolute left-6 top-16 w-20 h-20 rounded-full border-4 border-gray-300 bg-neutral-900 shadow"></div>
                            {/* Drum 2 (right inner) */}
                            <div className="absolute right-6 top-16 w-20 h-20 rounded-full border-4 border-gray-300 bg-neutral-900 shadow"></div>
                            {/* Drum 3 (far left) */}
                            <div className="absolute left-0 bottom-2 w-24 h-24 rounded-full border-4 border-gray-300 bg-neutral-800 shadow"></div>
                            {/* Drum 4 (far right) */}
                            <div className="absolute right-0 bottom-2 w-24 h-24 rounded-full border-4 border-gray-300 bg-neutral-800 shadow"></div>
                            {/* Sticks Sweeping Around */}
                            <div className="absolute inset-0 pointer-events-none flex items-center justify-center animate-[spin_1.5s_linear_infinite]">
                                <div className="w-2 h-20 bg-amber-200 border border-black rounded-full shadow-lg"></div>
                            </div>
                        </div>
                        <div className="mt-3 bg-black/80 px-3 py-1 rounded-full border border-indigo-400 text-indigo-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            💨 QUAD AROUND SWEEP ROUTINE
                        </div>
                    </div>
                )}

                {short.sectionType === 'TROMBONE' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-110">
                        {/* 4 Trombone Slides Executing Suicides */}
                        <div className="flex gap-4 items-end">
                            {[0, 1, 2, 3].map(i => (
                                <div key={i} className="flex flex-col items-center">
                                    {/* Marcher Head Ducking */}
                                    <div 
                                        className="w-8 h-8 rounded-full border-2 border-black flex items-center justify-center transition-all duration-300 shadow"
                                        style={{ 
                                            backgroundColor: short.primaryColor,
                                            animation: `bounce 0.5s infinite ${i * 0.12}s`
                                        }}
                                    >
                                        <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full"></div>
                                    </div>
                                    {/* Trombone Slide extending */}
                                    <div 
                                        className="w-2 bg-yellow-400 border border-black transition-all"
                                        style={{ 
                                            height: `${60 + (i % 2 === 0 ? 30 : -20)}px`,
                                            animation: `pulse 0.4s infinite ${i * 0.1}s`
                                        }}
                                    ></div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-6 bg-black/80 px-3 py-1 rounded-full border border-amber-400 text-amber-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            🤯 TROMBONE SUICIDE CHOREO
                        </div>
                    </div>
                )}

                {short.sectionType === 'TUBA' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-125">
                        {/* Sousaphone Huge Bell View */}
                        <div className="relative w-44 h-44 rounded-full border-8 border-yellow-500 bg-gradient-to-br from-yellow-300 via-amber-500 to-yellow-600 flex items-center justify-center shadow-[0_0_50px_rgba(234,179,8,0.5)]">
                            <div className="w-28 h-28 rounded-full border-4 border-yellow-700 bg-black flex items-center justify-center shadow-inner">
                                <div className="text-3xl animate-ping">🔊</div>
                            </div>
                        </div>
                        {/* Pulsing Bass Waves */}
                        <div className="absolute w-56 h-56 rounded-full border-2 border-yellow-400/40 animate-ping pointer-events-none"></div>
                        <div className="mt-4 bg-black/80 px-3 py-1 rounded-full border border-yellow-400 text-yellow-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            🎺 SHAKING THE STADIUM BLEACHERS
                        </div>
                    </div>
                )}

                {short.sectionType === 'TRUMPET' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-125">
                        {/* Screamer Trumpet pointed upwards */}
                        <div className="relative flex flex-col items-center transform -rotate-45">
                            <div className="w-4 h-24 bg-yellow-400 border-2 border-black rounded-b-md shadow-lg flex flex-col justify-between p-0.5">
                                <div className="w-full h-2 bg-gray-200"></div>
                                <div className="w-full h-2 bg-gray-200"></div>
                                <div className="w-full h-2 bg-gray-200"></div>
                            </div>
                            <div className="w-16 h-12 bg-gradient-to-r from-yellow-400 to-amber-500 rounded-t-full border-2 border-black -mt-1 flex items-center justify-center">
                                <span className="text-xl animate-bounce">🎶</span>
                            </div>
                        </div>
                        <div className="mt-8 bg-black/80 px-3 py-1 rounded-full border border-yellow-400 text-yellow-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            🎺 TRIPLE C STRATOSPHERE NOTE
                        </div>
                    </div>
                )}

                {short.sectionType === 'WOODWINDS' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-115">
                        <div className="flex gap-3 items-end">
                            {[0, 1, 2].map(i => (
                                <div key={i} className="flex flex-col items-center animate-[bounce_0.55s_infinite]" style={{ animationDelay: `${i * 0.12}s` }}>
                                    <div className="w-3 h-24 bg-gradient-to-b from-slate-200 to-amber-400 border-2 border-black rounded-full shadow-lg flex flex-col justify-evenly items-center py-2">
                                        <span className="w-1.5 h-1.5 rounded-full bg-black"></span>
                                        <span className="w-1.5 h-1.5 rounded-full bg-black"></span>
                                        <span className="w-1.5 h-1.5 rounded-full bg-black"></span>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-6 bg-black/80 px-3 py-1 rounded-full border border-emerald-400 text-emerald-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            🎷 WOODWIND TECHNICAL FANFARE
                        </div>
                    </div>
                )}

                {short.sectionType === 'MAJORETTE' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-125">
                        {/* Majorettes Dropping on Turf */}
                        <div className="flex gap-6 items-end">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="flex flex-col items-center animate-[bounce_0.6s_infinite]">
                                    <div className="w-5 h-2 bg-white border border-black transform rotate-45 -mb-1 animate-spin"></div>
                                    <div className="w-6 h-7 rounded-t-full bg-pink-600 border border-black shadow"></div>
                                    <div className="w-8 h-2 bg-pink-400 rounded-full border border-black"></div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-6 bg-black/80 px-3 py-1 rounded-full border border-pink-400 text-pink-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            💃 SYNCHRONIZED DEATH DROP
                        </div>
                    </div>
                )}

                {short.sectionType === 'MACE' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-125">
                        {/* Drum Major Mace Aerial Toss */}
                        <div className="relative w-8 h-36 flex flex-col items-center animate-[spin_0.8s_linear_infinite]">
                            {/* Globe Head */}
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-200 to-yellow-600 border-2 border-black shadow-lg"></div>
                            {/* Shaft */}
                            <div className="w-1.5 flex-grow bg-white border border-black"></div>
                            {/* Ferrule */}
                            <div className="w-4 h-5 bg-yellow-500 border border-black rounded-b-full"></div>
                        </div>
                        <div className="mt-6 bg-black/80 px-3 py-1 rounded-full border border-yellow-400 text-yellow-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            🪄 DOUBLE HELICOPTER TOSS
                        </div>
                    </div>
                )}

                {short.sectionType === 'DRILL' && (
                    <div className="relative flex flex-col items-center animate-fade-in">
                        {/* Bird's Eye View Drill Intersections */}
                        <div className="relative w-56 h-56 rounded-lg bg-[#1e5a22] border-4 border-white overflow-hidden shadow-2xl flex items-center justify-center">
                            {/* Yard Lines */}
                            <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_20px,rgba(255,255,255,0.4)_20px,rgba(255,255,255,0.4)_21px)]"></div>
                            {/* Intersecting Wedge Dots */}
                            {[...Array(16)].map((_, i) => (
                                <div 
                                    key={i} 
                                    className="absolute w-3 h-3 rounded-full border border-black shadow animate-pulse"
                                    style={{
                                        backgroundColor: i % 2 === 0 ? short.primaryColor : short.secondaryColor,
                                        left: `${20 + (i % 4) * 20}%`,
                                        top: `${20 + Math.floor(i / 4) * 20}%`
                                    }}
                                ></div>
                            ))}
                        </div>
                        <div className="mt-4 bg-black/80 px-3 py-1 rounded-full border border-emerald-400 text-emerald-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            📐 100-YARD WEDGE DRILL FORMATION
                        </div>
                    </div>
                )}

                {short.sectionType === 'SOLO' && (
                    <div className="relative flex flex-col items-center animate-fade-in scale-125">
                        <div className="text-7xl animate-bounce">🎺💥</div>
                        <div className="mt-4 bg-black/80 px-3 py-1 rounded-full border border-purple-400 text-purple-300 text-xs font-black tracking-widest uppercase animate-pulse">
                            👑 5TH QUARTER STAND BATTLE WINNER
                        </div>
                    </div>
                )}

                {/* Comical Mess-Up Fail Stamp */}
                {isMessUp && (
                    <div className="absolute top-12 left-1/2 -translate-x-1/2 bg-red-600/90 text-white font-black text-sm px-4 py-1 rounded-full border-2 border-yellow-300 transform -rotate-6 shadow-[0_0_30px_rgba(239,68,68,0.8)] animate-pulse uppercase tracking-wider z-20">
                        💀 BAND BLOOPER / MESS UP
                    </div>
                )}

                {/* Floating Hearts from Like Action */}
                {floatingHearts.map(heart => (
                    <div 
                        key={heart.id} 
                        className="absolute bottom-20 pointer-events-none text-3xl animate-[bounce_1s_ease-out_forwards]"
                        style={{ left: `${heart.left}%` }}
                    >
                        ❤️
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="h-full bg-black text-white flex flex-col font-sans select-none overflow-hidden relative">
            
            {/* Top Navigation Bar */}
            <header className="flex items-center justify-between px-4 py-2 bg-neutral-900 border-b border-neutral-800 z-30">
                <div className="flex items-center gap-3">
                    <Button onClick={onBack} variant="secondary" className="text-xs py-1 px-2.5 h-auto">
                        ← Exit Shorts
                    </Button>
                    <div className="flex items-center gap-1.5">
                        <span className="text-red-500 text-xl font-black">⚡</span>
                        <h2 className="text-base font-black tracking-tighter">MeTube Shorts</h2>
                    </div>
                </div>

                {/* Create Short Button */}
                <button 
                    onClick={() => setShowCreateModal(true)}
                    className="bg-red-600 hover:bg-red-500 text-white font-black text-xs px-3 py-1.5 rounded-full shadow flex items-center gap-1.5 animate-pulse"
                >
                    <span>+</span>
                    <span>CREATE BAND SHORT</span>
                </button>
            </header>

            {/* Category Filter Pills */}
            <div className="flex gap-2 p-2 bg-neutral-950 overflow-x-auto scrollbar-none z-20 border-b border-neutral-800">
                {[
                    { id: 'ALL', label: '⚡ ALL SHORTS' },
                    { id: 'GOOD', label: '🔥 GOOD STUFF (VIRAL)' },
                    { id: 'MESSUP', label: '💀 MESS UPS & FAILS' },
                    { id: 'SECTION', label: '🥁 SECTION CLOSE-UPS' },
                    { id: 'MY_BAND', label: '⭐ MY BAND' }
                ].map(cat => (
                    <button
                        key={cat.id}
                        onClick={() => {
                            setActiveCategory(cat.id as any);
                            setCurrentShortIndex(0);
                        }}
                        className={`text-xs font-black px-3 py-1 rounded-full whitespace-nowrap transition-all border ${
                            activeCategory === cat.id 
                                ? 'bg-white text-black border-white shadow' 
                                : 'bg-neutral-800 text-gray-300 border-neutral-700 hover:bg-neutral-700'
                        }`}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Main Shorts Container: 9:16 Vertical Reel Player */}
            <div className="flex-grow flex items-center justify-center p-2 relative bg-neutral-950">
                
                {filteredShorts.length === 0 ? (
                    <div className="text-center p-8 bg-neutral-900 rounded-xl border border-neutral-800">
                        <div className="text-4xl mb-2">🎺</div>
                        <h3 className="text-lg font-bold">No Shorts in this category yet!</h3>
                        <p className="text-sm text-gray-400 mt-1">Tap + CREATE BAND SHORT to film your first viral highlight!</p>
                        <Button onClick={() => setShowCreateModal(true)} className="mt-4">
                            + Film Band Short
                        </Button>
                    </div>
                ) : (
                    <div className="relative w-full max-w-sm h-full max-h-[640px] rounded-2xl overflow-hidden border-4 border-neutral-700 shadow-2xl flex flex-col justify-between bg-black">
                        
                        {/* Video Canvas Layer */}
                        <div className="absolute inset-0 z-0">
                            {renderVisualRepresentation(activeShort)}
                        </div>

                        {/* Top Overlay: Clean Counter + Sound Toggle */}
                        <div className="relative z-20 p-3 flex justify-between items-center gap-2 bg-gradient-to-b from-black/70 to-transparent">
                            <span className="text-[10px] font-mono text-gray-200 bg-black/60 px-2 py-0.5 rounded border border-white/20">
                                {currentShortIndex + 1} / {filteredShorts.length}
                            </span>
                            <button 
                                onClick={() => setIsMuted(prev => !prev)}
                                className="w-8 h-8 rounded-full bg-black/60 border border-gray-600 flex items-center justify-center text-sm hover:bg-black/90 shrink-0"
                                title="Toggle Audio"
                            >
                                {isMuted ? '🔇' : '🔊'}
                            </button>
                        </div>
                        {shortToast && (
                            <div className="relative z-30 mx-3 bg-emerald-600 text-white text-[11px] font-black px-3 py-1.5 rounded text-center shadow-lg">
                                {shortToast}
                            </div>
                        )}

                        {/* Right Floating Actions (Like, Comment, Share, Sound) */}
                        <div className="absolute right-2.5 bottom-20 z-20 flex flex-col items-center gap-4">
                            
                            {/* Like Button */}
                            <button 
                                onClick={handleToggleLike}
                                className="flex flex-col items-center group"
                            >
                                <div className={`w-11 h-11 rounded-full flex items-center justify-center text-xl transition-transform active:scale-75 shadow-lg border ${
                                    likedShorts[activeShort.id]
                                        ? 'bg-red-600 text-white border-red-400'
                                        : 'bg-black/60 text-white border-white/30 hover:bg-black/80'
                                }`}>
                                    ❤️
                                </div>
                                <span className="text-[10px] font-black mt-1 drop-shadow">
                                    {(likesCountMap[activeShort.id] || activeShort.likes).toLocaleString()}
                                </span>
                            </button>

                            {/* Comment Drawer Button */}
                            <button 
                                onClick={() => setShowComments(prev => !prev)}
                                className="flex flex-col items-center group"
                            >
                                <div className="w-11 h-11 rounded-full bg-black/60 border border-white/30 flex items-center justify-center text-lg hover:bg-black/80 transition-transform active:scale-75 shadow-lg">
                                    💬
                                </div>
                                <span className="text-[10px] font-black mt-1 drop-shadow">
                                    {(userCommentsMap[activeShort.id] || activeShort.initialComments).length}
                                </span>
                            </button>

                            {/* Share Button */}
                            <button 
                                onClick={() => notifyShort("MeTube Short link copied to clipboard!")}
                                className="flex flex-col items-center group"
                            >
                                <div className="w-11 h-11 rounded-full bg-black/60 border border-white/30 flex items-center justify-center text-lg hover:bg-black/80 transition-transform active:scale-75 shadow-lg">
                                    ↗️
                                </div>
                                <span className="text-[10px] font-black mt-1 drop-shadow">Share</span>
                            </button>
                        </div>

                        {/* Bottom Overlay: Title, Channel, and Tags */}
                        <div className="relative z-20 p-4 bg-gradient-to-t from-black via-black/80 to-transparent pr-16">
                            <div className="flex items-center gap-2 mb-1.5">
                                <div 
                                    className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-black border border-white/40"
                                    style={{ backgroundColor: activeShort.primaryColor }}
                                >
                                    {activeShort.channel[0]}
                                </div>
                                <span className="text-xs font-bold truncate">{activeShort.channel}</span>
                                {activeShort.verified && (
                                    <span className="bg-gray-600 text-white rounded-full w-3.5 h-3.5 flex items-center justify-center text-[8px]">
                                        ✔
                                    </span>
                                )}
                            </div>

                            <h3 className="text-sm font-bold leading-snug drop-shadow line-clamp-2 mb-1">
                                {activeShort.title}
                            </h3>

                            <div className="text-[11px] text-yellow-300 font-mono font-bold">
                                {activeShort.tag}
                            </div>
                        </div>

                        {/* Interactive Comments Drawer Overlay */}
                        {showComments && (
                            <div className="absolute inset-x-0 bottom-0 top-1/3 bg-neutral-900/98 rounded-t-2xl z-30 p-3 flex flex-col border-t-2 border-neutral-700 shadow-2xl animate-fade-in">
                                <div className="flex justify-between items-center border-b border-neutral-800 pb-2 mb-2">
                                    <span className="text-xs font-black uppercase tracking-wider text-yellow-400">
                                        💬 Comments ({(userCommentsMap[activeShort.id] || activeShort.initialComments).length})
                                    </span>
                                    <button 
                                        onClick={() => setShowComments(false)}
                                        className="text-xs text-gray-400 hover:text-white px-2 py-0.5 rounded bg-neutral-800"
                                    >
                                        ✕
                                    </button>
                                </div>

                                <div className="flex-grow overflow-y-auto space-y-2 pr-1 custom-scrollbar text-xs">
                                    {(userCommentsMap[activeShort.id] || activeShort.initialComments).map((comm: any, i: number) => (
                                        <div key={comm.id || i} className="bg-neutral-800/60 p-2 rounded border border-neutral-700/50">
                                            <div className="flex justify-between text-[10px] text-gray-400 mb-0.5 font-mono">
                                                <span className="font-bold text-gray-200">{comm.user}</span>
                                                <span>{comm.time}</span>
                                            </div>
                                            <p className="text-gray-100 font-sans">{comm.text}</p>
                                        </div>
                                    ))}
                                </div>

                                <form onSubmit={handleAddComment} className="flex gap-2 pt-2 border-t border-neutral-800">
                                    <input 
                                        type="text"
                                        placeholder="Add a comment as Director..."
                                        value={newCommentInput}
                                        onChange={e => setNewCommentInput(e.target.value)}
                                        className="flex-grow bg-neutral-800 border border-neutral-700 text-white px-2 py-1.5 rounded text-xs focus:outline-none focus:border-red-500"
                                    />
                                    <button 
                                        type="submit" 
                                        disabled={!newCommentInput.trim()}
                                        className="bg-red-600 disabled:opacity-40 text-white font-black text-xs px-3 py-1.5 rounded"
                                    >
                                        Post
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                )}

                {/* Vertical Navigation Arrow Controls (Desktop / Side) */}
                <div className="hidden sm:flex flex-col gap-3 ml-4 z-20">
                    <button 
                        onClick={handlePrev}
                        className="w-10 h-10 rounded-full bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 flex items-center justify-center text-lg font-black shadow"
                        title="Previous Short (Up)"
                    >
                        ▲
                    </button>
                    <button 
                        onClick={handleNext}
                        className="w-10 h-10 rounded-full bg-neutral-800 hover:bg-neutral-700 border border-neutral-600 flex items-center justify-center text-lg font-black shadow"
                        title="Next Short (Down)"
                    >
                        ▼
                    </button>
                </div>
            </div>

            {/* Bottom Swipe/Arrow Bar for Mobile */}
            <div className="sm:hidden flex justify-around p-2 bg-neutral-900 border-t border-neutral-800 z-20">
                <Button onClick={handlePrev} variant="secondary" className="text-xs py-1 px-4">
                    ▲ Previous Short
                </Button>
                <Button onClick={handleNext} variant="primary" className="text-xs py-1 px-4">
                    ▼ Next Short
                </Button>
            </div>

            {/* ================= CREATE BAND SHORT MODAL ================= */}
            {showCreateModal && (
                <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-neutral-900 border-2 border-red-500 rounded-xl max-w-md w-full p-5 shadow-2xl animate-bounce-in">
                        <div className="flex justify-between items-center border-b border-neutral-800 pb-2 mb-4">
                            <h3 className="text-lg font-black text-white flex items-center gap-1.5">
                                <span>📱</span> Film a Band Short
                            </h3>
                            <button 
                                onClick={() => setShowCreateModal(false)}
                                className="text-gray-400 hover:text-white font-bold"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-4 text-xs">
                            <div>
                                <label className="block text-gray-300 font-bold mb-1">Short Title</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g. Snares Cranking at 140 BPM! 🔥"
                                    value={newShortTitle}
                                    onChange={e => setNewShortTitle(e.target.value)}
                                    className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded text-white"
                                />
                            </div>

                            <div>
                                <label className="block text-gray-300 font-bold mb-1">Select Section to Spotlight</label>
                                <select 
                                    value={newShortSection}
                                    onChange={e => setNewShortSection(e.target.value as any)}
                                    className="w-full bg-neutral-800 border border-neutral-700 p-2 rounded text-white font-bold"
                                >
                                    <option value="SNARE">🥁 {getSectionDisplayName(gameState, 'SNARE')} (Chops & Flams)</option>
                                    <option value="TENOR">🥁 {getSectionDisplayName(gameState, 'TENOR')} (5-Drum Sweeps)</option>
                                    <option value="TROMBONE">📯 {getSectionDisplayName(gameState, 'TROMBONE')} (Suicides)</option>
                                    <option value="TUBA">🎷 {getSectionDisplayName(gameState, 'TUBA')} (Bleacher Shakers)</option>
                                    <option value="TRUMPET">🎺 {getSectionDisplayName(gameState, 'TRUMPET')} (High Note)</option>
                                    <option value="WOODWINDS">🎶 {getSectionDisplayName(gameState, 'WOODWINDS')} (Technical Fanfare)</option>
                                    <option value="MAJORETTE">💃 {getSectionDisplayName(gameState, 'MAJORETTES')} (Death Drop)</option>
                                    <option value="MACE">🪄 {getSectionDisplayName(gameState, 'DRUM_MAJOR')} (Mace Toss Trick)</option>
                                    <option value="DRILL">📐 100-Yard Precision Drill</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-gray-300 font-bold mb-1">Highlight Category</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {[
                                        { id: 'SECTION', label: '🥁 Section Cam' },
                                        { id: 'GOOD', label: '🔥 Viral Lick' },
                                        { id: 'MESSUP', label: '💀 Band Blooper' }
                                    ].map(cat => (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() => setNewShortCategory(cat.id as any)}
                                            className={`p-2 rounded font-bold border text-center transition-all ${
                                                newShortCategory === cat.id 
                                                    ? 'bg-red-600 border-white text-white' 
                                                    : 'bg-neutral-800 border-neutral-700 text-gray-400'
                                            }`}
                                        >
                                            {cat.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="p-3 bg-neutral-950 rounded border border-neutral-800 text-[11px] text-gray-400">
                                💡 <span className="text-white font-bold">Director's Tip:</span> Band Shorts generate instant social hype, gaining new subscribers and campus reputation on MeTube!
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 mt-5">
                            <Button onClick={() => setShowCreateModal(false)} variant="secondary" className="text-xs">
                                Cancel
                            </Button>
                            <Button 
                                onClick={handleCreateBandShort}
                                disabled={!newShortTitle.trim()}
                                variant="primary" 
                                className="text-xs bg-red-600 hover:bg-red-500"
                            >
                                Publish Short 🚀
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
