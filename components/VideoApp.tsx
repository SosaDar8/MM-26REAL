
import React, { useState, useMemo, useEffect } from 'react';
import { GameState, VideoContent, Uniform, InstrumentType } from '../types';
import { Button } from './Button';
import { VIDEO_TITLES, DEFAULT_UNIFORMS, getRandomAppearance, SCHOOL_PREFIXES, SCHOOL_NOUNS, BAND_NOUNS, BAND_ADJECTIVES, COLORS, getSectionDisplayName } from '../constants';
import { BandMemberVisual } from './BandMemberVisual';
import { soundManager } from '../services/soundManager';
import { RhythmGame, CameraAngle } from './RhythmGame';
import { StandBattle } from './StandBattle';
import { ShortsPlayer } from './ShortsPlayer';

interface VideoAppProps {
    gameState: GameState;
    onBack: () => void;
}

export const VideoApp: React.FC<VideoAppProps> = ({ gameState, onBack }) => {
    const [view, setView] = useState<'FEED' | 'SHORTS' | 'CHANNEL' | 'UPLOAD' | 'WATCH'>('FEED');
    const [selectedVideo, setSelectedVideo] = useState<any | null>(null);
    const [uploadStep, setUploadStep] = useState(0);
    const [uploadTitle, setUploadTitle] = useState("");
    const [selectedThumbnail, setSelectedThumbnail] = useState<number | null>(null);
    
    // Watch State
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [showControls, setShowControls] = useState(true);
    const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
    const [commentInput, setCommentInput] = useState('');
    const [userCommentsMap, setUserCommentsMap] = useState<Record<string, Array<{ id: string | number; user: string; text: string; time: string }>>>({});
    const [likedVideoIds, setLikedVideoIds] = useState<Record<string, boolean>>({});
    const [dislikedVideoIds, setDislikedVideoIds] = useState<Record<string, boolean>>({});
    const [subscribedChannels, setSubscribedChannels] = useState<Record<string, boolean>>({});
    const [shareNotice, setShareNotice] = useState<boolean>(false);
    const [descExpanded, setDescExpanded] = useState<boolean>(false);
    const [watchCloseUpSection, setWatchCloseUpSection] = useState<CameraAngle>('WIDE');
    const [showCamPicker, setShowCamPicker] = useState<boolean>(false);
    const [videoToast, setVideoToast] = useState<string | null>(null);
    const staticAppearances = useMemo(() => Array.from({ length: 12 }, () => getRandomAppearance()), []);
    const getStableApp = (idx: number) => staticAppearances[((idx % staticAppearances.length) + staticAppearances.length) % staticAppearances.length];

    const showToast = (msg: string) => {
        setVideoToast(msg);
        setTimeout(() => setVideoToast(null), 3200);
    };

    const inferSectionFromTitle = (title?: string): CameraAngle => {
        const lower = (title || '').toLowerCase();
        if (lower.includes('snare')) return 'SNARE';
        if (lower.includes('tenor') || lower.includes('quad') || lower.includes('quint')) return 'TENOR';
        if (lower.includes('drumline') || lower.includes('cadence') || lower.includes('percussion')) return 'DRUMLINE';
        if (lower.includes('trumpet') || lower.includes('screamer')) return 'TRUMPET';
        if (lower.includes('trombone') || lower.includes('slide')) return 'TROMBONE';
        if (lower.includes('tuba') || lower.includes('sousa')) return 'TUBA';
        if (lower.includes('woodwind') || lower.includes('flute') || lower.includes('piccolo') || lower.includes('sax')) return 'WOODWINDS';
        if (lower.includes('brass') || lower.includes('horn') || lower.includes('blast') || lower.includes('5th quarter') || lower.includes('minor key')) return 'BRASS';
        if (lower.includes('majorette') || lower.includes('dance')) return 'MAJORETTES';
        if (lower.includes('drum major') || lower.includes('mace')) return 'DRUM_MAJOR';
        return 'WIDE';
    };

    const handleAddComment = (e: React.FormEvent) => {
        e.preventDefault();
        if (!commentInput.trim() || !selectedVideo) return;
        const isCareer = gameState.mode === 'CAREER';
        const commentUser = isCareer 
            ? `@${(gameState.career?.playerName || 'Marcher').replace(/\s+/g, '')} (${gameState.bandName || 'Band'})` 
            : `@Director (${gameState.bandName || 'Band'})`;
        const newComm = {
            id: `comm-${Date.now()}`,
            user: commentUser,
            text: commentInput.trim(),
            time: 'Just now'
        };

        const vId = selectedVideo.id;
        const baseComments = userCommentsMap[vId] || selectedVideo.currentComments || selectedVideo.customComments || [];
        setUserCommentsMap(prev => ({
            ...prev,
            [vId]: [newComm, ...baseComments]
        }));
        setCommentInput('');

        // If commenting on a rival video, rival students/fans reply back with sneak disses!
        if (vId.startsWith('rival-')) {
            setTimeout(() => {
                const comebacks = [
                    { user: '@rival_sousa', text: `Director really in our MeTube comments instead of fixing your trumpet section's intonation 😭💀` },
                    { user: '@stadium_critic', text: `The tension between these two programs is crazy! Can't wait for Saturday's 5th quarter.` },
                    { user: '@rival_percussion', text: `Keep that same talk at the 50-yard line... our snares already have the BPM cranked to 132 🥁` },
                    { user: '@alumni_watcher', text: `Watching opposing directors get triggered in the MeTube comments is why I love marching season 🍿` },
                    { user: '@bandhead_26', text: `He really came to MeTube to complain 😂 Don't get blown away Saturday!` }
                ];
                const reply = comebacks[Math.floor(Math.random() * comebacks.length)];
                setUserCommentsMap(prev => ({
                    ...prev,
                    [vId]: [
                        { id: `rival-reply-${Date.now()}`, user: reply.user, text: reply.text, time: 'Just now' },
                        ...(prev[vId] || [])
                    ]
                }));
            }, 1200);
        }
    };

    const COMMENTS_POOL = [
        "First!!", "Honestly they're getting annoying cuz how do you never miss a set 💀", "My cousin is in this band!",
        "That trumpet solo was straight Hall of Fame 🔥", "Stop glazing them (even though the hornline really did sound unreal)",
        "Only hyped cuz they keep blowing teams off the field 😒", "What uniform is that? Clean.",
        "Wait for the brass fanfare drop at 1:30... goosebumps", "I'm a certified hater and I STILL replayed that snare break 6 times 😭",
        "Why is every section locked in like a pro drum corps?!", "Underrated performance.",
        "Judges definitely glazing them... wait nvm that chord actually rattled my phone speakers", "LET'S GOOOOO 🏆", "Overrated!! (lies I'm terrified to play them)",
        "Section leader needs to chill out, nobody asked them to flex that hard", "Best halftime show of the year hands down"
    ];

    // Mock Upload Logic
    const handleUpload = () => {
        const newVideo: VideoContent = {
            id: `vid-${Date.now()}`,
            title: uploadTitle || "Untitled Performance",
            views: 0,
            comments: 0,
            likes: 0,
            duration: "2:30",
            thumbnailId: selectedThumbnail || 0,
            uploadedAt: Date.now()
        };
        
        const event = new CustomEvent('mf-phone-action', { detail: { action: 'UPLOAD_VIDEO', data: newVideo } });
        window.dispatchEvent(event);
        
        showToast("Video Uploaded to Channel!");
        setView('CHANNEL');
        setUploadStep(0);
        setUploadTitle("");
        setSelectedThumbnail(null);
    };

    // Video Playback Logic
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;
        if (isPlaying && view === 'WATCH') {
            const vTitle = (selectedVideo?.title || '').toLowerCase();
            const isCadence = vTitle.includes('cadence') || vTitle.includes('drumline') || vTitle.includes('percussion') || vTitle.includes('snare');
            const isInterview = vTitle.includes('interview') || vTitle.includes('post-practice') || vTitle.includes('press');
            const isMinorDiss = vTitle.includes('minor key') || vTitle.includes('stand battle') || vTitle.includes('5th quarter');
            const isTrumpet = vTitle.includes('trumpet') || vTitle.includes('screamer') || vTitle.includes('brass') || vTitle.includes('blast');
            const isDayInLife = vTitle.includes('day in the life') || vTitle.includes('camp') || vTitle.includes('behind the scenes') || vTitle.includes('vlog');

            if (selectedVideo?.track && selectedVideo.track.sequence) {
                const bpm = selectedVideo.track.bpm || 120;
                soundManager.startSequence(selectedVideo.track.sequence, bpm);
            } else if (isCadence) {
                soundManager.startOpponentBand('loud', 'good', 'cadence');
            } else if (isInterview) {
                // Play camera clicks & press chatter
                soundManager.playClick();
            } else if (isTrumpet) {
                soundManager.startOpponentBand('loud', 'good', 'song');
            } else if (isMinorDiss) {
                soundManager.startOpponentBand('loud', 'good', 'song');
            } else if (isDayInLife) {
                soundManager.startOpponentBand('low', 'good', 'cadence');
            } else {
                soundManager.startOpponentBand('loud', 'good', 'song');
            }

            interval = setInterval(() => {
                setProgress(prev => {
                    if (prev >= 100) {
                        setIsPlaying(false);
                        return 100;
                    }
                    return prev + 0.5; // Speed of playback
                });
            }, 100);
        } else {
            soundManager.stopOpponentBand();
            soundManager.stopSequence();
        }
        return () => {
            clearInterval(interval);
            soundManager.stopOpponentBand();
            soundManager.stopSequence();
        };
    }, [isPlaying, view, selectedVideo]);

    // Sync focused close-up audio priority cleanly when watching or switching sections
    useEffect(() => {
        if (isPlaying && view === 'WATCH') {
            soundManager.setFocusedSection(watchCloseUpSection);
        } else {
            soundManager.setFocusedSection(null);
        }
        return () => {
            soundManager.setFocusedSection(null);
        };
    }, [isPlaying, view, watchCloseUpSection]);

    const handleWatchVideo = (video: any) => {
        // Ensure comments are generated if missing
        if (!video.currentComments) {
            video.currentComments = video.customComments || Array(5 + Math.floor(Math.random() * 10)).fill('').map((_, i) => ({
                id: i,
                user: `User${Math.floor(Math.random()*10000)}`,
                text: COMMENTS_POOL[Math.floor(Math.random() * COMMENTS_POOL.length)]
            }));
        }
        setSelectedVideo(video);
        setWatchCloseUpSection(inferSectionFromTitle(video.title));
        setCurrentTrackIndex(0);
        setView('WATCH');
        setProgress(0);
        setIsPlaying(true);
    };

    // Helper to generate a random band name deterministically based on index
    const generateIdentity = (index: number) => {
        const prefix = SCHOOL_PREFIXES[index % SCHOOL_PREFIXES.length];
        const noun = SCHOOL_NOUNS[(index * 3) % SCHOOL_NOUNS.length];
        const bandAdj = BAND_ADJECTIVES[(index * 7) % BAND_ADJECTIVES.length];
        const bandNoun = BAND_NOUNS[(index * 2) % BAND_NOUNS.length];
        
        // Deterministic colors
        const color1 = COLORS[index % COLORS.length].hex;
        const color2 = COLORS[(index + 5) % COLORS.length].hex;

        return {
            school: `${prefix} ${noun}`,
            band: `The ${bandAdj} ${bandNoun}`,
            colors: [color1, color2]
        };
    };

    // Generate dynamic videos for Feed with active rival disses
    const feedVideos = useMemo(() => {
        const seed = gameState.fans + gameState.funds; 
        const count = 10;
        const videos = [];

        const rivalSchool = gameState.rivalIdentity?.schoolName || 'St. Jude State';
        const rivalPrimary = gameState.rivalIdentity?.primaryColor || '#dc2626';
        const rivalSecondary = gameState.rivalIdentity?.secondaryColor || '#ffffff';
        const playerBand = gameState.bandName || 'Our Band';
        const playerMascot = gameState.identity?.mascot || 'Opponent';
        const rivalDirector = gameState.rivalDirector || 'Director Vile';

        const rivalUniform: Uniform = {
            id: 'rival_vid_uniform',
            name: 'Rival Uniform',
            jacketColor: rivalPrimary,
            pantsColor: '#111111',
            hatColor: rivalPrimary,
            plumeColor: rivalSecondary,
            accentColor: rivalSecondary,
            shoeColor: '#000000',
            gloveColor: '#ffffff',
            hatStyle: 'shako',
            jacketStyle: 'military',
            pantsStyle: 'regular',
            isDrumMajor: false
        };

        const playerPrimary = gameState.identity?.primaryColor || '#b91c1c';
        const playerSecondary = gameState.identity?.secondaryColor || '#facc15';
        const playerUniform: Uniform = gameState.uniforms?.[0] || {
            id: 'player_vid_uniform',
            name: 'Home Uniform',
            jacketColor: playerPrimary,
            pantsColor: '#111111',
            hatColor: playerPrimary,
            plumeColor: playerSecondary,
            accentColor: playerSecondary,
            shoeColor: '#000000',
            gloveColor: '#ffffff',
            hatStyle: 'shako',
            jacketStyle: 'military',
            pantsStyle: 'regular',
            isDrumMajor: false
        };

        const drumlineLabel = getSectionDisplayName(gameState, 'DRUMLINE');
        const trumpetLabel = getSectionDisplayName(gameState, 'TRUMPET');
        const woodwindLabel = getSectionDisplayName(gameState, 'WOODWINDS');
        const tubaLabel = getSectionDisplayName(gameState, 'TUBA');

        // 0A. Player Band Section Fanfare: Drumline Spotlight (Glaze + Jealous Haters)
        videos.push({
            id: 'player-fanfare-drumline',
            title: `${playerBand} ${drumlineLabel} SECTION FANFARE: Cleanest Hands in the State 🥁🔥`,
            description: `Full sideline close-up of ${playerBand}'s ${drumlineLabel} throwing down an undefeated fanfare cadence feature!\n\nSection spotlight: Snares, Tenors, Basses & Cymbals\n\n#SectionFanfare #Drumline #${playerBand.replace(/\s+/g, '')}`,
            views: Math.max(48200, (gameState.fans || 100) * 190),
            timeAgo: '24 mins ago',
            duration: '2:48',
            channel: `${playerBand} Official`,
            subscribers: `${Math.max(12, Math.floor((gameState.fans || 100) / 10))}K Subscribers`,
            verified: true,
            thumbnailId: 0,
            uniform: playerUniform,
            customComments: [
                { id: 1, user: '@glaze_captain', text: `Hang this ${drumlineLabel} tape in the Louvre right now, nobody touching those stick heights 🔥🏆` },
                { id: 2, user: '@salty_rival_fan', text: `Y'all only getting hyped because you win every battle, let somebody else get a turn 💀😒` },
                { id: 3, user: '@battery_obsessed', text: `I've replayed this fanfare 35 times and I'm still finding new splits. Pure perfection.` },
                { id: 4, user: '@hatin_daily', text: `Rigged audio!! Nobody plays that clean at 134 BPM without studio editing 😤 (I'm lying I'm terrified)` }
            ]
        });

        // 0B. Player Band Section Fanfare: Trumpet / High Brass
        videos.push({
            id: 'player-fanfare-trumpet',
            title: `${playerBand} ${trumpetLabel} Fanfare Feature: Screaming Triple-Forte Stadium Blast 🎺⚡`,
            description: `Uncompressed press-box audio of ${playerBand}'s ${trumpetLabel} section piercing straight across the 50-yard line!\n\n#SectionFanfare #BrassFanfare #TrumpetScreamer`,
            views: Math.max(61500, (gameState.fans || 100) * 230),
            timeAgo: '45 mins ago',
            duration: '2:19',
            channel: 'FifthQuarterArchive',
            subscribers: '295K Subscribers',
            verified: true,
            thumbnailId: 5,
            uniform: playerUniform,
            customComments: [
                { id: 1, user: '@brass_glazer', text: `My phone speakers literally overheated during that trumpet fanfare release 😭🔥🔥 GOATS!!` },
                { id: 2, user: '@jealous_hornline', text: `Mid fanfare tbh, y'all only loud cuz your director drills fundamentals 4 hours a day 😡` },
                { id: 3, user: '@trumpet_fanatic', text: `Best high brass fanfare in the conference, debate a wall 👑` }
            ]
        });

        // 0C. Player Band Section Fanfare: Woodwinds
        videos.push({
            id: 'player-fanfare-woodwinds',
            title: `${playerBand} ${woodwindLabel} Technical Fanfare Run (Flutes, Clarinets & Saxes Gone Viral 🎷✨)`,
            description: `Proof that woodwinds run the stadium too! Watch ${playerBand}'s ${woodwindLabel} execute a razor-sharp 16th-note fanfare feature in unison.\n\n#WoodwindFanfare #MarchingBand #SectionSpotlight`,
            views: Math.max(39400, (gameState.fans || 100) * 145),
            timeAgo: '2 hours ago',
            duration: '2:04',
            channel: 'BandReacts',
            subscribers: '198K Subscribers',
            verified: true,
            thumbnailId: 4,
            uniform: playerUniform,
            customComments: [
                { id: 1, user: '@sax_superfan', text: `Who said woodwinds don't get heard in the stadium?! Give the whole ${woodwindLabel} section varsity rings!! 💍🔥` },
                { id: 2, user: '@bitter_brass_guy', text: `Bro why are their woodwinds out-projecting our entire hornline, I hate how good this band is 😭` },
                { id: 3, user: '@piccolo_stan', text: `Absolute cinema. Zero missed fingerings across the whole line.` }
            ]
        });

        // 0D. Player Band Section Fanfare: Tubas / Low Brass
        videos.push({
            id: 'player-fanfare-tuba',
            title: `${playerBand} ${tubaLabel} & Low Brass Bassline Fanfare Shakes the Press Box 🔊👑`,
            description: `Wait for the 0:42 tuba fanfare drop. Stadium security had to check the concrete bleachers!\n\n#TubaFanfare #LowBrass #${playerBand.replace(/\s+/g, '')}`,
            views: Math.max(54100, (gameState.fans || 100) * 175),
            timeAgo: '3 hours ago',
            duration: '3:12',
            channel: `${playerBand} Official`,
            subscribers: `${Math.max(12, Math.floor((gameState.fans || 100) / 10))}K Subscribers`,
            verified: true,
            thumbnailId: 2,
            uniform: playerUniform,
            customComments: [
                { id: 1, user: '@sousa_worship', text: `Walking around town chanting their tuba fanfare bassline all week, unbeatable aura 👑🔊` },
                { id: 2, user: '@rival_burners', text: `Bro stop posting ${playerBand} every day we get it y'all are undefeated, let the rest of us breathe 😩` },
                { id: 3, user: '@lowbrass_legend', text: `Tone quality thicker than concrete. Undisputed #1 low brass.` }
            ]
        });

        // 1. Prominent Rival Diss Field Show
        videos.push({
            id: 'rival-diss-field-show',
            title: `${rivalSchool} Field Show DRILL DISSES ${playerBand}! (Ending was crazy 💀)`,
            description: `Full multi-cam footage of ${rivalSchool}'s championship field show drill performance facing ${playerBand}. Watch the high brass rotation into the final formation where our hornline points right at their bench!\n\nTimestamps:\n0:00 - High-cam field entrance\n1:15 - Woodwind precision dance break\n2:30 - Sousaphone bassline drop\n3:45 - The controversial final drill set\n\n#HBCUBands #FieldShow #MarchingBand #HalftimeShow #StandBattle`,
            views: 89400,
            timeAgo: '1 hour ago',
            duration: '4:20',
            channel: `${rivalSchool} Band Media`,
            subscribers: '142K Subscribers',
            verified: true,
            thumbnailId: 1,
            uniform: rivalUniform,
            customComments: [
                { id: 1, user: '@tuba_king', text: `Did y'all see their sousas face ${playerBand}'s sideline and play their tune backwards 😭💀` },
                { id: 2, user: '@drumline_hype', text: `${playerBand} has been in witness protection since this show dropped.` },
                { id: 3, user: '@drill_critic', text: `The formation spell-out of an L towards ${playerBand} was diabolical.` },
                { id: 4, user: '@fieldgeneral', text: `${rivalSchool} hornline has way too much power this season.` }
            ]
        });

        // 2. Rival Drumline Diss Cadence
        videos.push({
            id: 'rival-diss-drumline',
            title: `${rivalSchool} Drumline Cadence: 'Smoking on that ${playerMascot}' (Live Battle Audio)`,
            description: `Raw live stadium audio from ${rivalSchool}'s drumline at 134 BPM. Snares throwing blazing rolls, tenor quads sweeping clean, and bass drums dropping thunderous accents right across from ${playerBand}'s stands!\n\nBattery: Snares, Tenors, Cymbals, Basses\nArranged by: Percussion Staff\n\n#Drumline #Cadence #MarchingPercussion #Snare #Tenors #HBCUDrumline`,
            views: 134200,
            timeAgo: '3 hours ago',
            duration: '3:05',
            channel: `${rivalSchool} Percussion Dept`,
            subscribers: '89K Subscribers',
            verified: true,
            thumbnailId: 3,
            uniform: rivalUniform,
            customComments: [
                { id: 1, user: '@snare_god', text: `Hands were so clean! ${playerBand}'s drumline could never play at this BPM.` },
                { id: 2, user: '@quad_beast', text: `Quints went stupid on this. Total disrespect to ${playerBand} haha` },
                { id: 3, user: '@marching_life', text: `RIP to ${playerBand}'s confidence. Pack it up.` }
            ]
        });

        // 3. Rival Director Breakdown
        videos.push({
            id: 'rival-director-interview',
            title: `${rivalDirector} Post-Practice: 'Honestly ${playerBand} is lacking tone quality'`,
            description: `Post-practice exclusive press scrum with ${rivalDirector} discussing Saturday's upcoming rivalry showdown against ${playerBand}. Full quotes on brass balance, discipline, and halftime expectations.\n\nReporter: Channel 8 Sports\nLocation: Practice Field Sideline\n\n#BandDirector #PressConference #MarchingLife #BandBeef`,
            views: 61800,
            timeAgo: '5 hours ago',
            duration: '5:12',
            channel: 'HBCU Band Network',
            subscribers: '310K Subscribers',
            verified: true,
            thumbnailId: 2,
            uniform: rivalUniform,
            customComments: [
                { id: 1, user: '@alumni_watcher', text: `The passive aggressive sneak dissing from ${rivalDirector} is legendary.` },
                { id: 2, user: '@bandhead26', text: `He smiled when he said their piccolos were fighting for their lives 😂` }
            ]
        });

        // 4. Rival Stand Battle Diss Song (Minor Key Anthem)
        videos.push({
            id: 'rival-diss-song-minor-key',
            title: `${rivalSchool} 5th Quarter Stand Battle: Playing ${playerBand}'s Fight Song in Minor Key 💀`,
            description: `The viral 5th quarter stand battle moment! ${rivalSchool}'s brass section transposed ${playerBand}'s signature fight song into a heavy minor-key funeral march. Complete stadium stunned silence!\n\nArrangement: Low Brass Special\nRecorded: Section 104 Bleachers\n\n#StandBattle #5thQuarter #TubaBlast #MinorKeyAnthem #MarchingBand`,
            views: 184500,
            timeAgo: '6 hours ago',
            duration: '3:45',
            channel: `${rivalSchool} Athletic Bands`,
            subscribers: '215K Subscribers',
            verified: true,
            thumbnailId: 1,
            uniform: rivalUniform,
            customComments: [
                { id: 1, user: '@low_brass_fan', text: `The sheer level of disrespect to play their alma mater in a sad minor key 😂` },
                { id: 2, user: '@stadium_insider', text: `${playerBand}'s sideline looked completely stunned when the tubas dropped that bassline.` },
                { id: 3, user: '@fifth_quarter_hype', text: `Best stand battle moment of the decade hands down.` }
            ]
        });

        // 5. Rival Halftime Drill Diss Breakdown
        videos.push({
            id: 'rival-diss-drill-breakdown',
            title: `${rivalSchool} Halftime Field Show: The 'Little Brother' Subliminal Drill Diss (Watch till end!)`,
            description: `Frame-by-frame marching chart analysis of ${rivalSchool}'s field show. Check out Set 24 and Set 36 where the drill specifically spells out an arrow pointing towards ${playerBand}'s sideline.\n\nAnalyzed by: Marching Drill Breakdown\nSoftware: Pyware 3D Pro\n\n#DrillDesign #MarchingArts #FieldDrill #HalftimeBreakdown`,
            views: 102300,
            timeAgo: '8 hours ago',
            duration: '4:15',
            channel: 'Marching Drill Breakdown',
            subscribers: '78K Subscribers',
            verified: true,
            thumbnailId: 3,
            uniform: rivalUniform,
            customComments: [
                { id: 1, user: '@drill_nerd', text: `Set 24 literally formed an arrow pointing right at ${playerBand}'s bench. Tactical shade.` },
                { id: 2, user: '@sousa_savage', text: `Our drill writer took it very personal during band camp haha` }
            ]
        });

        // 6. Overpowering Brass Song Diss
        videos.push({
            id: 'rival-diss-brass-blast',
            title: `${rivalSchool} Brass Section: 'Can You Hear Us Over There, ${playerBand}?' (RAW STADIUM AUDIO 🔊)`,
            description: `Raw, uncompressed decibel audio recorded directly facing ${rivalSchool}'s hornline. Triple-forte power chords and screaming trumpet leads that drowned out the entire stadium.\n\nRecorded on: Zoom H4n Pro Field Recorder\nDecibel Peak: 118 dB\n\n#BrassBlast #TrumpetScreamer #MarchingBandAudio #LowBrassPower`,
            views: 147800,
            timeAgo: '12 hours ago',
            duration: '2:55',
            channel: `${rivalSchool} Band Media`,
            subscribers: '142K Subscribers',
            verified: true,
            thumbnailId: 2,
            uniform: rivalUniform,
            customComments: [
                { id: 1, user: '@trumpet_beast', text: `Blew the dust right off their stadium seats! Ear protection needed.` },
                { id: 2, user: '@marching_junkie', text: `The response at Saturday's game is going to be violent.` }
            ]
        });
        
        for(let i = 0; i < count; i++) {
            const identity = generateIdentity(i + seed);
            const rivalIdentity = generateIdentity(i + seed + 50);
            
            const baseTitle = VIDEO_TITLES[i % VIDEO_TITLES.length];
            const title = baseTitle
                .replace('{bandName}', identity.band)
                .replace('{rivalName}', rivalIdentity.school);

            const videoUniform: Uniform = {
                id: `vid_u_${i}`,
                name: 'Vid',
                jacketColor: identity.colors[0],
                pantsColor: identity.colors[1],
                hatColor: identity.colors[0],
                plumeColor: identity.colors[1],
                accentColor: identity.colors[1],
                shoeColor: '#000000',
                gloveColor: '#ffffff',
                hatStyle: i % 3 === 0 ? 'stetson' : 'shako',
                jacketStyle: i % 2 === 0 ? 'military' : 'classic',
                pantsStyle: 'regular',
                isDrumMajor: false
            };

            const min = 1 + (i % 10);
            const sec = Math.floor(Math.random() * 60).toString().padStart(2, '0');

            const isDrum = title.toLowerCase().includes('cadence') || title.toLowerCase().includes('drumline');
            const isTrump = title.toLowerCase().includes('trumpet') || title.toLowerCase().includes('screamer') || title.toLowerCase().includes('blast');
            const isField = title.toLowerCase().includes('drill') || title.toLowerCase().includes('halftime') || title.toLowerCase().includes('field');

            const feedDesc = isDrum
                ? `High-energy drumline performance by ${identity.band} featuring intricate snare stick tricks, bass drum split rolls, and high-tempo cadences recorded live on the yard!\n\n#Drumline #Cadence #MarchingPercussion #BandCadence`
                : isTrump
                ? `Incredible brass projection and high-register trumpet solos from ${identity.band}. Listen to that hornline cut through the stadium!\n\n#TrumpetScreamer #BrassBlast #MarchingBand #Hornline`
                : isField
                ? `Full stadium field show drill performance by ${identity.band}. Watch the sharp marching intervals, rapid block transitions, and horn snaps!\n\n#FieldShow #MarchingBand #HalftimeShow #BandDrill`
                : `Official performance and highlights from ${identity.band}. Full stadium sound, section hype, and crowd energy!\n\n#MarchingBand #BandMedia #CollegeBands`;

            videos.push({
                id: `feed-${i}`,
                title: title,
                description: feedDesc,
                views: Math.floor((seed * (i + 1) * 392) % 900000 + 1000),
                timeAgo: `${(i % 12) + 1} hours ago`,
                duration: `${min}:${sec}`,
                channel: i % 2 === 0 ? identity.school + " Media" : "BandReacts",
                subscribers: `${Math.floor(((i + 1) * 37) % 250 + 15)}K Subscribers`,
                verified: i % 3 === 0,
                thumbnailId: i,
                uniform: videoUniform
            });
        }
        return videos;
    }, [gameState.fans, gameState.funds, gameState.bandName, gameState.rivalDirector, gameState.rivalIdentity, gameState.identity]);

    const myVideos = gameState.uploadedVideos || [];

    const renderThumbnail = (id: number, isUploadPreview = false, customUniform?: Uniform, duration: string = "2:30", title: string = "") => {
        const bgColors = ['bg-red-950', 'bg-blue-950', 'bg-purple-950', 'bg-slate-900', 'bg-emerald-950', 'bg-amber-950'];
        const bgColor = bgColors[id % bgColors.length];
        
        // Use provided uniform or fallback to user's main uniform
        const displayUniform = customUniform || gameState.uniforms[0];
        const lowerTitle = (title || "").toLowerCase();

        const isDrumline = lowerTitle.includes('cadence') || lowerTitle.includes('drumline') || lowerTitle.includes('percussion') || lowerTitle.includes('snare');
        const isWoodwind = lowerTitle.includes('woodwind') || lowerTitle.includes('flute') || lowerTitle.includes('piccolo') || lowerTitle.includes('clarinet') || lowerTitle.includes('sax');
        const isTuba = lowerTitle.includes('tuba') || lowerTitle.includes('sousa') || lowerTitle.includes('low brass');
        const isTrumpet = lowerTitle.includes('trumpet') || lowerTitle.includes('screamer') || lowerTitle.includes('brass') || lowerTitle.includes('blast');
        const isFieldShow = lowerTitle.includes('field show') || lowerTitle.includes('drill') || lowerTitle.includes('halftime') || lowerTitle.includes('high cam') || lowerTitle.includes('full show');
        const isReaction = lowerTitle.includes('react') || lowerTitle.includes('reaction');
        const isInterview = lowerTitle.includes('interview') || lowerTitle.includes('press') || lowerTitle.includes('post-practice');
        const isDayInLife = lowerTitle.includes('day in the life') || lowerTitle.includes('camp') || lowerTitle.includes('behind the scenes') || lowerTitle.includes('vlog');
        const isUndefeated = lowerTitle.includes('undefeated') || lowerTitle.includes('championship') || lowerTitle.includes('why') || lowerTitle.includes('trophy');
        const isMajorette = lowerTitle.includes('majorette') || lowerTitle.includes('dance') || lowerTitle.includes('routine') || lowerTitle.includes('twirl');
        const isFifthQuarter = lowerTitle.includes('5th quarter') || lowerTitle.includes('battle') || lowerTitle.includes('minor key');

        let badgeText = "FULL BAND";
        let badgeColor = "bg-neutral-800 text-gray-200 border-gray-600";
        if (isDrumline) { badgeText = getSectionDisplayName(gameState, 'DRUMLINE'); badgeColor = "bg-red-900/90 text-red-200 border-red-500"; }
        else if (isWoodwind) { badgeText = getSectionDisplayName(gameState, 'WOODWINDS'); badgeColor = "bg-emerald-900/90 text-emerald-200 border-emerald-400"; }
        else if (isTuba) { badgeText = getSectionDisplayName(gameState, 'TUBA'); badgeColor = "bg-amber-950/90 text-amber-200 border-amber-500"; }
        else if (isTrumpet) { badgeText = getSectionDisplayName(gameState, 'TRUMPET'); badgeColor = "bg-amber-900/90 text-yellow-300 border-yellow-500"; }
        else if (isFieldShow) { badgeText = "FIELD SHOW 📐"; badgeColor = "bg-emerald-900/90 text-emerald-200 border-emerald-500"; }
        else if (isReaction) { badgeText = "REACTION"; badgeColor = "bg-purple-900/90 text-purple-200 border-purple-500"; }
        else if (isInterview) { badgeText = "INTERVIEW 📹"; badgeColor = "bg-blue-900/90 text-blue-200 border-blue-500"; }
        else if (isDayInLife) { badgeText = "CAMP VLOG 🎒"; badgeColor = "bg-sky-900/90 text-sky-200 border-sky-500"; }
        else if (isUndefeated) { badgeText = "CHAMPIONS 🏆"; badgeColor = "bg-yellow-900/90 text-yellow-200 border-yellow-400"; }
        else if (isMajorette) { badgeText = getSectionDisplayName(gameState, 'MAJORETTES'); badgeColor = "bg-pink-900/90 text-pink-200 border-pink-500"; }
        else if (isFifthQuarter) { badgeText = `${getSectionDisplayName(gameState, 'BRASS')} 5TH QTR`; badgeColor = "bg-red-950/90 text-orange-300 border-orange-500"; }

        return (
            <div className={`w-full aspect-video ${bgColor} relative overflow-hidden flex items-center justify-center group-hover:scale-105 transition-transform duration-300 border border-white/10 ${selectedThumbnail === id && isUploadPreview ? 'ring-4 ring-yellow-400' : ''}`}>
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent z-10"></div>
                
                {/* Specific Visual Scene on Thumbnail */}
                <div className="flex items-end justify-center transform scale-75 gap-2 z-0">
                    {isDrumline ? (
                        <>
                            <BandMemberVisual instrument={InstrumentType.SNARE} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.TENOR_QUADS} uniform={displayUniform} appearance={getStableApp(id + 1)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.CYMBAL} uniform={displayUniform} appearance={getStableApp(id + 2)} isPlaying={true} />
                        </>
                    ) : isWoodwind ? (
                        <>
                            <BandMemberVisual instrument={InstrumentType.FLUTE} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.CLARINET} uniform={displayUniform} appearance={getStableApp(id + 1)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.SAX} uniform={displayUniform} appearance={getStableApp(id + 2)} isPlaying={true} />
                        </>
                    ) : isTuba ? (
                        <>
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.TROMBONE} uniform={displayUniform} appearance={getStableApp(id + 1)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={displayUniform} appearance={getStableApp(id + 2)} isPlaying={true} />
                        </>
                    ) : isTrumpet ? (
                        <>
                            <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={displayUniform} appearance={getStableApp(id + 1)} isPlaying={true} />
                        </>
                    ) : isFieldShow ? (
                        <div className="flex flex-col items-center gap-1">
                            <div className="flex gap-2">
                                <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={displayUniform} appearance={getStableApp(id + 1)} isPlaying={true} />
                            </div>
                            <div className="w-24 h-1 bg-white/40 rounded"></div>
                        </div>
                    ) : isReaction || isInterview ? (
                        <div className="flex items-center gap-2">
                            <BandMemberVisual instrument={InstrumentType.MACE} uniform={displayUniform} appearance={gameState.director?.appearance || getStableApp(id)} isPlaying={true} scale={1.2} />
                        </div>
                    ) : isMajorette ? (
                        <>
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={displayUniform} appearance={getStableApp(id + 1)} isPlaying={true} />
                        </>
                    ) : isUndefeated ? (
                        <div className="flex items-center gap-2">
                            <span className="text-3xl animate-bounce">🏆</span>
                            <BandMemberVisual instrument={InstrumentType.MACE} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                        </div>
                    ) : (
                        <>
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={displayUniform} appearance={getStableApp(id)} isPlaying={true} />
                            <BandMemberVisual instrument={InstrumentType.SNARE} uniform={displayUniform} appearance={getStableApp(id + 1)} isPlaying={true} />
                        </>
                    )}
                </div>

                {/* Genre Tag Badge */}
                <div className={`absolute top-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider uppercase border shadow-md z-20 ${badgeColor}`}>
                    {badgeText}
                </div>

                {!isUploadPreview && (
                    <div className="absolute bottom-2 right-2 bg-black/90 text-white text-[10px] px-1.5 py-0.5 rounded z-20 font-mono font-bold border border-white/20">
                        {duration}
                    </div>
                )}
            </div>
        );
    };

    const handleNextTrack = () => {
        if (selectedVideo?.replayData?.trackIds && currentTrackIndex < selectedVideo.replayData.trackIds.length - 1) {
            setCurrentTrackIndex(prev => prev + 1);
        } else {
            setIsPlaying(false);
            setProgress(100);
        }
    };

    const renderWatchView = () => {
        if (!selectedVideo) return null;
        
        const sectionCameraButtons: { id: CameraAngle; label: string }[] = [
            { id: 'WIDE', label: 'Wide Angle' },
            { id: 'TRUMPET', label: getSectionDisplayName(gameState, 'TRUMPET') },
            { id: 'TROMBONE', label: getSectionDisplayName(gameState, 'TROMBONE') },
            { id: 'TUBA', label: getSectionDisplayName(gameState, 'TUBA') },
            { id: 'BRASS', label: getSectionDisplayName(gameState, 'BRASS') },
            { id: 'WOODWINDS', label: getSectionDisplayName(gameState, 'WOODWINDS') },
            { id: 'SNARE', label: getSectionDisplayName(gameState, 'SNARE') },
            { id: 'TENOR', label: getSectionDisplayName(gameState, 'TENOR') },
            { id: 'DRUMLINE', label: getSectionDisplayName(gameState, 'DRUMLINE') },
            { id: 'MAJORETTES', label: getSectionDisplayName(gameState, 'MAJORETTES') },
            { id: 'DRUM_MAJOR', label: getSectionDisplayName(gameState, 'DRUM_MAJOR') }
        ];
        const isSectionFocused = watchCloseUpSection !== 'WIDE' && watchCloseUpSection !== 'CROWD';

        if (selectedVideo.replayData) {
            let trackList = [selectedVideo.track || gameState.musicLibrary[0]];
            if (selectedVideo.replayData.trackIds) {
                trackList = selectedVideo.replayData.trackIds.map((id: string) => gameState.musicLibrary.find(t => t.id === id) || gameState.musicLibrary[0]);
            } else if (selectedVideo.replayData.trackId) {
                trackList = [gameState.musicLibrary.find(t => t.id === selectedVideo.replayData.trackId) || gameState.musicLibrary[0]];
            }
            const currentTrack = trackList[currentTrackIndex] || trackList[0];

            return (
                <div className="h-full bg-black relative overflow-hidden flex flex-col">
                    <div className="flex-grow relative">
                        <RhythmGame 
                            difficulty="medium"
                            onComplete={handleNextTrack}
                            uniform={selectedVideo.uniform || gameState.uniforms[0]}
                            members={gameState.members}
                            tuneType={selectedVideo.replayData.type === 'BATTLE' ? 'BATTLE' : (selectedVideo.replayData.type === 'HALFTIME' ? 'SHOW' : 'STANDS')}
                            environment={selectedVideo.replayData.type === 'BATTLE' ? 'ARENA' : 'STADIUM'}
                            logoGrid={gameState.identity.bandLogo}
                            logoText={gameState.identity.bandLogoText}
                            gameState={gameState}
                            director={gameState.director}
                            isMarching={selectedVideo.replayData.type === 'HALFTIME'}
                            autoPlay={true}
                            forceTrack={currentTrack}
                            forcedCameraAngle={watchCloseUpSection}
                            onCameraAngleChange={setWatchCloseUpSection}
                        />
                    </div>
                    {/* Clean Replay Header Overlay */}
                    <div className="absolute top-0 left-0 right-0 p-3 bg-gradient-to-b from-black/80 to-transparent z-50 flex justify-between items-start gap-2 pointer-events-none">
                        <div className="text-white text-sm sm:text-base font-bold drop-shadow-md">
                            {selectedVideo.title}
                            {selectedVideo.replayData.trackIds && selectedVideo.replayData.trackIds.length > 1 && (
                                <span className="ml-2 text-xs text-gray-300 font-mono">
                                    (Track {currentTrackIndex + 1}/{selectedVideo.replayData.trackIds.length})
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2 pointer-events-auto relative">
                            <button
                                type="button"
                                onClick={() => setShowCamPicker(prev => !prev)}
                                className="px-2 py-1 text-[10px] font-bold bg-black/80 hover:bg-neutral-800 text-white border border-white/30 rounded cursor-pointer"
                                title="Switch camera angle"
                            >
                                🎥 Cam
                            </button>
                            <div className="text-red-500 font-bold text-xs bg-black/70 px-2 py-1 rounded border border-red-500 animate-pulse">
                                LIVE REPLAY
                            </div>
                            {showCamPicker && (
                                <div className="absolute right-0 top-9 w-44 bg-black/95 border border-white/30 p-1.5 shadow-2xl flex flex-col gap-0.5 z-50 max-h-56 overflow-y-auto rounded">
                                    {sectionCameraButtons.map(cam => (
                                        <button
                                            key={cam.id}
                                            type="button"
                                            onClick={() => { setWatchCloseUpSection(cam.id); setShowCamPicker(false); }}
                                            className={`px-2 py-1 text-left text-[10px] font-bold uppercase cursor-pointer rounded ${
                                                watchCloseUpSection === cam.id ? 'bg-amber-400 text-black' : 'text-gray-200 hover:bg-white/10'
                                            }`}
                                        >
                                            {cam.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        const videoTitle = (selectedVideo?.title || '').toLowerCase();
        const isDrumline = videoTitle.includes('cadence') || videoTitle.includes('drumline') || videoTitle.includes('percussion') || videoTitle.includes('snare');
        const isFifthQuarter = videoTitle.includes('5th quarter') || videoTitle.includes('battle') || videoTitle.includes('minor key');
        const isMarching = videoTitle.includes('march in') || videoTitle.includes('march out');
        const isInterview = videoTitle.includes('interview') || videoTitle.includes('post-practice') || videoTitle.includes('press');
        const isFieldShow = videoTitle.includes('field show') || videoTitle.includes('drill') || videoTitle.includes('halftime') || videoTitle.includes('high cam') || videoTitle.includes('full show');
        const isWoodwind = videoTitle.includes('woodwind') || videoTitle.includes('flute') || videoTitle.includes('piccolo') || videoTitle.includes('clarinet') || videoTitle.includes('sax');
        const isTuba = videoTitle.includes('tuba') || videoTitle.includes('sousa') || videoTitle.includes('low brass');
        const isTrumpet = videoTitle.includes('trumpet') || videoTitle.includes('screamer') || videoTitle.includes('brass') || videoTitle.includes('raw audio') || videoTitle.includes('blast');
        const isReaction = videoTitle.includes('react') || videoTitle.includes('reaction');
        const isDayInLife = videoTitle.includes('day in the life') || videoTitle.includes('camp') || videoTitle.includes('behind the scenes') || videoTitle.includes('vlog');
        const isUndefeated = videoTitle.includes('undefeated') || videoTitle.includes('championship') || videoTitle.includes('why') || videoTitle.includes('trophy');
        const isMajorette = videoTitle.includes('majorette') || videoTitle.includes('dance') || videoTitle.includes('routine') || videoTitle.includes('twirl');
        
        const renderPerformers = () => {
            const uniform = selectedVideo.uniform || gameState.uniforms[0];
            
            // 1. REACTION VIDEO (Director Reacts to Performance)
            if (isReaction) {
                return (
                    <div className="w-full h-full relative bg-slate-950 flex items-center justify-center p-2 overflow-hidden">
                        {/* Main Screen: Band Performance Replay */}
                        <div className="w-4/5 h-4/5 bg-slate-900 border-2 border-slate-700 rounded-lg overflow-hidden relative flex flex-col items-center justify-center shadow-2xl">
                            <div className="flex gap-4 items-center">
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.1} />
                                <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.1} />
                                <BandMemberVisual instrument={InstrumentType.SNARE} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.1} />
                            </div>
                            <div className="absolute top-2 left-2 bg-black/60 px-2 py-0.5 rounded text-[9px] font-mono text-gray-300">
                                ORIGINAL BROADCAST REPLAY
                            </div>
                        </div>

                        {/* PiP Reactor Cam (Bottom Right) */}
                        <div className="absolute bottom-3 right-3 w-40 h-32 bg-slate-900 border-2 border-purple-500 rounded-lg p-2 flex flex-col items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.4)] z-30 animate-fade-in">
                            <div className="relative">
                                <BandMemberVisual instrument={InstrumentType.MACE} uniform={uniform} appearance={gameState.director?.appearance || staticAppearances[3]} isPlaying={isPlaying} scale={0.9} />
                                {/* Headphone Earpieces overlay */}
                                <div className="absolute top-1 left-[-4px] w-3 h-4 bg-purple-600 rounded-sm"></div>
                                <div className="absolute top-1 right-[-4px] w-3 h-4 bg-purple-600 rounded-sm"></div>
                            </div>
                            <div className="text-[9px] font-black text-purple-300 tracking-wider uppercase mt-1">DIRECTOR CAM</div>
                            {isPlaying && (
                                <div className="text-[8px] bg-purple-950 text-purple-200 px-1 rounded animate-pulse text-center truncate max-w-full">
                                    "Listen to that chord!"
                                </div>
                            )}
                        </div>
                    </div>
                );
            }

            // 2. DAY IN THE LIFE / BAND CAMP REHEARSAL
            if (isDayInLife) {
                return (
                    <div className="w-full h-full relative bg-gradient-to-b from-sky-900 via-emerald-950 to-slate-950 flex flex-col items-center justify-center p-3">
                        <div className="flex items-center gap-6 z-10">
                            {/* Practice gear performers */}
                            <div className="flex flex-col items-center">
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.15} />
                                <span className="text-[8px] text-gray-300 font-mono mt-1">Sectionals</span>
                            </div>
                            <div className="flex flex-col items-center bg-black/40 p-2 rounded-lg border border-white/20">
                                <span className="text-xl">🚰</span>
                                <span className="text-[8px] text-yellow-300 font-mono">Water Break</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <BandMemberVisual instrument={InstrumentType.SNARE} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.15} />
                                <span className="text-[8px] text-gray-300 font-mono mt-1">Metronome 132</span>
                            </div>
                        </div>
                        <div className="absolute top-3 left-3 bg-sky-950/80 border border-sky-400 text-sky-200 text-[10px] font-mono px-2 py-0.5 rounded">
                            CAMP VLOG: 6AM SECTIONALS
                        </div>
                    </div>
                );
            }

            // 3. UNDEFEATED / CHAMPIONSHIP DOCUMENTARY
            if (isUndefeated) {
                return (
                    <div className="w-full h-full relative bg-gradient-to-b from-yellow-950 via-slate-900 to-black flex flex-col items-center justify-center p-4">
                        {/* Confetti particles */}
                        {isPlaying && (
                            <div className="absolute inset-0 pointer-events-none flex justify-around opacity-75">
                                <span className="animate-bounce text-yellow-400 text-sm">✨</span>
                                <span className="animate-pulse text-amber-300 text-lg">⭐</span>
                                <span className="animate-bounce text-yellow-200 text-sm">✨</span>
                            </div>
                        )}
                        <div className="flex items-center gap-6 z-10">
                            <BandMemberVisual instrument={InstrumentType.MACE} uniform={uniform} appearance={gameState.director?.appearance || staticAppearances[0]} isPlaying={isPlaying} scale={1.2} />
                            <div className="flex flex-col items-center bg-yellow-950/70 border-2 border-yellow-400 p-3 rounded-xl shadow-2xl">
                                <span className="text-5xl animate-bounce">🏆</span>
                                <span className="text-xs font-black text-yellow-300 uppercase tracking-widest mt-1">UNDEFEATED CHAMPIONS</span>
                            </div>
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.2} />
                        </div>
                        <div className="absolute top-3 left-3 bg-yellow-950/90 border border-yellow-400 text-yellow-300 text-[10px] font-mono px-2 py-0.5 rounded">
                            CHAMPIONSHIP DOCUMENTARY
                        </div>
                    </div>
                );
            }

            // 4. MAJORETTE & DANCE TEAM FEATURE
            if (isMajorette) {
                return (
                    <div className="w-full h-full relative bg-gradient-to-t from-purple-950 via-pink-950 to-black flex flex-col items-center justify-center p-2">
                        {isPlaying && (
                            <div className="absolute inset-0 flex justify-center items-center pointer-events-none">
                                <div className="w-48 h-48 border border-pink-500/30 rounded-full animate-ping"></div>
                            </div>
                        )}
                        <div className="flex gap-4 items-center justify-center z-10">
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.3} />
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.4} />
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.3} />
                        </div>
                        <div className="absolute top-3 left-3 bg-pink-950/80 border border-pink-500 text-pink-200 text-[10px] font-mono px-2 py-0.5 rounded">
                            MAJORETTE DANCE LINE FEATURE
                        </div>
                    </div>
                );
            }

            // 4B. WOODWIND TECHNICAL FANFARE
            if (isWoodwind) {
                return (
                    <div className="flex flex-col items-center justify-center w-full h-full relative bg-gradient-to-t from-emerald-950 via-slate-900 to-black p-2">
                        <div className="flex gap-4 items-center justify-center relative z-10">
                            <BandMemberVisual instrument={InstrumentType.PICCOLO} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.3} />
                            <BandMemberVisual instrument={InstrumentType.CLARINET} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.3} />
                            <BandMemberVisual instrument={InstrumentType.SAX} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.35} />
                        </div>
                        <div className="absolute top-3 left-3 bg-emerald-950/85 border border-emerald-400 text-emerald-200 text-[10px] font-mono px-2 py-0.5 rounded">
                            WOODWIND TECHNICAL FANFARE
                        </div>
                    </div>
                );
            }

            // 4C. TUBA / LOW BRASS FANFARE
            if (isTuba) {
                return (
                    <div className="flex flex-col items-center justify-center w-full h-full relative bg-gradient-to-t from-amber-950 via-slate-900 to-black p-2">
                        <div className="flex gap-5 items-center justify-center relative z-10">
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.35} />
                            <BandMemberVisual instrument={InstrumentType.BARITONE} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.25} />
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.35} />
                        </div>
                        <div className="absolute top-3 left-3 bg-amber-950/85 border border-amber-400 text-amber-200 text-[10px] font-mono px-2 py-0.5 rounded">
                            LOW BRASS & TUBA FANFARE
                        </div>
                    </div>
                );
            }

            // 5. TRUMPET SCREAMER / HIGH BRASS POWER BLAST
            if (isTrumpet) {
                return (
                    <div className="flex flex-col items-center justify-center w-full h-full relative bg-gradient-to-t from-amber-950 via-slate-900 to-black p-2">
                        {/* Sonic soundwave pulsating rings */}
                        {isPlaying && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-64 h-64 border-2 border-yellow-400/30 rounded-full animate-ping"></div>
                                <div className="w-32 h-32 border-2 border-amber-500/40 rounded-full animate-pulse"></div>
                            </div>
                        )}

                        <div className="flex gap-4 items-center justify-center relative z-10 transform scale-95">
                            <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.35} />
                            <BandMemberVisual instrument={InstrumentType.MELLOPHONE} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.25} />
                            <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.35} />
                        </div>

                        <div className="absolute top-3 left-3 bg-yellow-950/80 border border-yellow-500 text-yellow-300 text-[10px] font-mono px-2 py-0.5 rounded">
                            TRUMPET SCREAMER SOLO COMPILATION 🔥
                        </div>
                    </div>
                );
            }

            // 6. PRESS CONFERENCE / DIRECTOR INTERVIEW
            if (isInterview) {
                return (
                    <div className="flex flex-col items-center justify-center w-full h-full relative bg-[#1e293b] p-4">
                        {/* Press Conference Backdrop with Logos */}
                        <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] opacity-40"></div>
                        
                        {/* Flashing camera flashes */}
                        {isPlaying && (
                            <div className="absolute inset-0 pointer-events-none animate-pulse bg-white/10"></div>
                        )}

                        <div className="relative z-10 flex flex-col items-center transform scale-90">
                            {/* Director Avatar at Podium */}
                            <div className="relative">
                                <BandMemberVisual instrument={InstrumentType.MACE} uniform={uniform} appearance={gameState.director?.appearance || staticAppearances[0]} isPlaying={isPlaying} scale={1.3} />
                            </div>

                            {/* Press Microphone Stand */}
                            <div className="w-48 h-20 bg-slate-900 border-t-4 border-yellow-500 rounded-t-lg flex flex-col items-center justify-center relative shadow-2xl mt-[-10px] z-20">
                                <div className="flex gap-2 mb-1">
                                    <div className="w-3 h-4 bg-gray-300 rounded-t-sm border border-gray-900"></div>
                                    <div className="w-3 h-5 bg-red-600 rounded-t-sm border border-gray-900"></div>
                                    <div className="w-3 h-4 bg-blue-600 rounded-t-sm border border-gray-900"></div>
                                </div>
                                <span className="text-[10px] font-black text-white tracking-widest uppercase">
                                    {selectedVideo.channel || 'PRESS CONFERENCE'}
                                </span>
                            </div>
                        </div>

                        {/* Lower-Third News Graphic */}
                        <div className="absolute bottom-6 left-6 right-6 z-30 bg-gradient-to-r from-red-700 via-red-900 to-black p-2.5 rounded border-l-4 border-yellow-400 shadow-2xl flex justify-between items-center animate-fade-in">
                            <div>
                                <div className="text-[9px] font-black uppercase text-yellow-300 tracking-wider">EXCLUSIVE INTERVIEW</div>
                                <div className="text-xs font-bold text-white line-clamp-1">{selectedVideo.title}</div>
                            </div>
                            <span className="bg-red-600 text-white text-[9px] font-bold px-2 py-0.5 rounded animate-pulse">LIVE</span>
                        </div>
                    </div>
                );
            }

            // 7. FIELD SHOW & DRILL FORMATIONS
            if (isFieldShow) {
                return (
                    <div className="w-full h-full relative bg-[#15803d] flex flex-col items-center justify-center overflow-hidden">
                        {/* Football Field Lines */}
                        <div className="absolute inset-0 flex flex-col justify-between opacity-30 pointer-events-none">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="w-full h-1 bg-white"></div>
                            ))}
                        </div>
                        {/* 50 Yard Marker */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-5xl font-black text-white/15 italic">50</div>
                        
                        {/* Marching Formation Shape */}
                        <div className="relative z-10 flex flex-col items-center gap-3 transform scale-90">
                            <div className="flex gap-4 items-center">
                                <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.0} />
                                <BandMemberVisual instrument={InstrumentType.GUARD} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.0} />
                                <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.0} />
                            </div>
                            <div className="flex gap-3 items-center transform -translate-y-2">
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[3]} isPlaying={isPlaying} scale={1.1} />
                                <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[4]} isPlaying={isPlaying} scale={1.1} />
                                <BandMemberVisual instrument={InstrumentType.SNARE} uniform={uniform} appearance={staticAppearances[5]} isPlaying={isPlaying} scale={1.1} />
                                <BandMemberVisual instrument={InstrumentType.TROMBONE} uniform={uniform} appearance={staticAppearances[6]} isPlaying={isPlaying} scale={1.1} />
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[7]} isPlaying={isPlaying} scale={1.1} />
                            </div>
                        </div>

                        <div className="absolute top-3 left-3 z-30 bg-black/60 backdrop-blur px-2.5 py-1 rounded border border-white/20 text-[10px] font-mono text-yellow-300">
                            FIELD SHOW HALFTIME DRILL CAM
                        </div>
                    </div>
                );
            }

            // 8. MARCH IN / PRE-GAME
            if (isMarching) {
                return (
                    <div className="flex flex-col gap-6 items-center mt-6 w-full transform scale-90">
                        {/* Banner & Holders (Front) */}
                        <div className="flex justify-center items-center gap-2 z-40">
                             <BandMemberVisual instrument={InstrumentType.GUARD} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.0} />
                             <div className="bg-blue-900 border-4 border-yellow-500 shadow-[0_5px_15px_rgba(0,0,0,1)] px-4 py-2 w-32 flex justify-center items-center">
                                 <span className="text-[8px] font-black tracking-widest text-white">{gameState.identity.bandName || 'BAND'}</span>
                             </div>
                             <BandMemberVisual instrument={InstrumentType.GUARD} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.0} />
                        </div>
                        {/* Majorettes */}
                        <div className="flex justify-center gap-4 z-30 transform -translate-y-4">
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.0} />
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[3]} isPlaying={isPlaying} scale={1.0} />
                            <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[4]} isPlaying={isPlaying} scale={1.0} />
                        </div>
                        {/* Drum Majors */}
                        <div className="flex justify-center gap-6 z-20 transform -translate-y-8">
                            <BandMemberVisual instrument={InstrumentType.MACE} uniform={uniform} appearance={staticAppearances[5]} isPlaying={isPlaying} scale={1.1} />
                            <BandMemberVisual instrument={InstrumentType.MACE} uniform={uniform} appearance={staticAppearances[6]} isPlaying={isPlaying} scale={1.1} />
                        </div>
                        {/* Rest of Band */}
                        <div className="flex justify-center gap-2 z-10 transform -translate-y-12">
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[7]} isPlaying={isPlaying} scale={0.9} />
                            <BandMemberVisual instrument={InstrumentType.TROMBONE} uniform={uniform} appearance={staticAppearances[8]} isPlaying={isPlaying} scale={0.9} />
                            <BandMemberVisual instrument={InstrumentType.SNARE} uniform={uniform} appearance={staticAppearances[9]} isPlaying={isPlaying} scale={0.9} />
                            <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[10]} isPlaying={isPlaying} scale={0.9} />
                            <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[11]} isPlaying={isPlaying} scale={0.9} />
                        </div>
                    </div>
                );
            }

            // 9. DRUMLINE CADENCE
            if (isDrumline) {
                return (
                    <div className="flex flex-col items-center justify-center w-full h-full relative bg-gradient-to-t from-slate-950 via-slate-900 to-black p-4">
                        <div className="absolute inset-0 bg-[radial-gradient(#ef4444_1px,transparent_1px)] [background-size:20px_20px] opacity-20"></div>
                        <div className="flex gap-4 items-center justify-center w-full relative z-10">
                            <BandMemberVisual instrument={InstrumentType.SNARE} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.25} />
                            <BandMemberVisual instrument={InstrumentType.TENOR_QUADS} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.25} />
                            <BandMemberVisual instrument={InstrumentType.BASS} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.25} />
                            <BandMemberVisual instrument={InstrumentType.CYMBAL} uniform={uniform} appearance={staticAppearances[3]} isPlaying={isPlaying} scale={1.25} />
                        </div>
                        <div className="absolute top-3 left-3 bg-red-950/80 border border-red-500 text-red-300 text-[10px] font-mono px-2 py-0.5 rounded flex items-center gap-1.5">
                            <span className="animate-ping w-1.5 h-1.5 rounded-full bg-red-500"></span>
                            <span>DRUMLINE CADENCE BATTLE CAM</span>
                        </div>
                    </div>
                );
            }

            // 10. 5TH QUARTER STAND BATTLE / MINOR KEY DISS
            if (isFifthQuarter) {
                return (
                    <div className="flex flex-col items-center justify-center w-full h-full relative bg-gradient-to-t from-purple-950 via-slate-900 to-black p-2">
                        {/* Stadium Lights Effect */}
                        <div className="absolute top-0 left-10 w-40 h-40 bg-yellow-500/10 blur-3xl rounded-full pointer-events-none"></div>
                        <div className="absolute top-0 right-10 w-40 h-40 bg-blue-500/10 blur-3xl rounded-full pointer-events-none"></div>

                        <div className="flex flex-col gap-2 items-center relative z-10 transform scale-95">
                            <div className="flex justify-center gap-6 z-10">
                                <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.35} />
                                <BandMemberVisual instrument={InstrumentType.MACE} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.35} />
                                <BandMemberVisual instrument={InstrumentType.TUBA} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.35} />
                            </div>
                            <div className="flex justify-center gap-4 transform -translate-y-4">
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[3]} isPlaying={isPlaying} scale={1.2} />
                                <BandMemberVisual instrument={InstrumentType.TROMBONE} uniform={uniform} appearance={staticAppearances[4]} isPlaying={isPlaying} scale={1.2} />
                                <BandMemberVisual instrument={InstrumentType.MELLOPHONE} uniform={uniform} appearance={staticAppearances[5]} isPlaying={isPlaying} scale={1.2} />
                                <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[6]} isPlaying={isPlaying} scale={1.2} />
                            </div>
                        </div>

                        <div className="absolute top-3 left-3 bg-purple-950/80 border border-purple-500 text-purple-200 text-[10px] font-mono px-2 py-0.5 rounded">
                            5TH QUARTER STAND BATTLE
                        </div>
                    </div>
                );
            }
            
            // Default "Show" view
            return (
                <div className="flex flex-col gap-4 items-center mt-8">
                     <div className="flex justify-center gap-8 z-10 w-full px-10">
                        <BandMemberVisual instrument={InstrumentType.MAJORETTE} uniform={uniform} appearance={staticAppearances[0]} isPlaying={isPlaying} scale={1.2} />
                        <BandMemberVisual instrument={InstrumentType.GUARD} uniform={uniform} appearance={staticAppearances[1]} isPlaying={isPlaying} scale={1.2} />
                     </div>
                     <div className="flex justify-center gap-4 transform -translate-y-4">
                        <BandMemberVisual instrument={InstrumentType.TRUMPET} uniform={uniform} appearance={staticAppearances[2]} isPlaying={isPlaying} scale={1.2} />
                        <BandMemberVisual instrument={InstrumentType.SNARE} uniform={uniform} appearance={staticAppearances[3]} isPlaying={isPlaying} scale={1.2} />
                        <BandMemberVisual instrument={InstrumentType.TROMBONE} uniform={uniform} appearance={staticAppearances[4]} isPlaying={isPlaying} scale={1.2} />
                    </div>
                </div>
            );
        };

        return (
            <div className="h-full bg-black flex flex-col">
                <div className="aspect-video bg-black relative flex items-center justify-center overflow-hidden border-b border-gray-800" 
                     onMouseEnter={() => setShowControls(true)} onMouseLeave={() => setShowControls(false)}>
                    
                    {/* Video Content Simulation or Replay */}
                    {selectedVideo.replayData ? (
                        <div className="absolute inset-0 z-0">
                            <RhythmGame 
                                difficulty="medium"
                                onComplete={() => {
                                    setIsPlaying(false);
                                    setProgress(100);
                                }}
                                uniform={selectedVideo.uniform || gameState.uniforms[0]}
                                members={gameState.members}
                                tuneType={selectedVideo.replayData.type === 'BATTLE' ? 'BATTLE' : 'STANDS'}
                                environment={selectedVideo.replayData.type === 'BATTLE' ? 'ARENA' : 'STADIUM'}
                                logoGrid={gameState.identity.bandLogo}
                                logoText={gameState.identity.bandLogoText}
                                gameState={gameState}
                                director={gameState.director}
                                isMarching={false}
                                autoPlay={isPlaying}
                                forceTrack={gameState.musicLibrary.find((t: any) => t.id === selectedVideo.replayData.trackId) || gameState.musicLibrary[0]}
                            />
                            {/* Overlay to prevent interactions with the rhythm game inside video player */}
                            <div className="absolute inset-0 z-50"></div>
                        </div>
                    ) : (
                        <div
                            className="absolute inset-0 flex items-center justify-center opacity-95 overflow-hidden bg-gradient-to-t from-black to-slate-900 border-2 border-black transition-transform duration-500"
                            style={{ transform: isSectionFocused ? 'scale(1.16)' : 'scale(1)' }}
                        >
                            {renderPerformers()}
                        </div>
                    )}

                    {/* Controls Overlay */}
                    <div className={`absolute inset-0 bg-black/40 flex flex-col justify-between p-4 transition-opacity duration-300 z-[60] ${isPlaying && !showControls ? 'opacity-0' : 'opacity-100'}`}>
                        <div className="flex justify-between items-start gap-2">
                            <div className="text-white text-xs font-bold drop-shadow-md">
                                {selectedVideo.title}
                            </div>
                            <div className="flex items-center gap-2 relative pointer-events-auto">
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setShowCamPicker(prev => !prev); }}
                                    className="px-2 py-1 text-[10px] font-bold bg-black/70 hover:bg-neutral-800 text-white border border-white/30 rounded cursor-pointer"
                                    title="Switch camera angle"
                                >
                                    🎥 Cam
                                </button>
                                {selectedVideo.replayData && <div className="text-[10px] text-red-500 font-bold bg-black/50 px-2 py-1 rounded border border-red-500">REPLAY</div>}
                                {showCamPicker && (
                                    <div className="absolute right-0 top-8 w-44 bg-black/95 border border-white/30 p-1.5 shadow-2xl flex flex-col gap-0.5 z-50 max-h-52 overflow-y-auto rounded" onClick={(e) => e.stopPropagation()}>
                                        {sectionCameraButtons.map(cam => (
                                            <button
                                                key={cam.id}
                                                type="button"
                                                onClick={() => { setWatchCloseUpSection(cam.id); setShowCamPicker(false); }}
                                                className={`px-2 py-1 text-left text-[10px] font-bold uppercase cursor-pointer rounded ${
                                                    watchCloseUpSection === cam.id ? 'bg-amber-400 text-black' : 'text-gray-200 hover:bg-white/10'
                                                }`}
                                            >
                                                {cam.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        <div className="flex items-center justify-center">
                            <button onClick={() => setIsPlaying(!isPlaying)} className="bg-black/50 hover:bg-red-600 rounded-full w-12 h-12 flex items-center justify-center text-2xl transition-colors border-2 border-white pointer-events-auto">
                                {isPlaying ? '⏸' : '▶'}
                            </button>
                        </div>

                        <div className="w-full">
                            <div className="flex justify-between text-[10px] text-gray-300 mb-1 font-mono">
                                <span>{(() => {
                                    const [m, s] = (selectedVideo.duration || "0:00").split(':').map(Number);
                                    const total = m * 60 + s;
                                    const curr = (progress / 100) * total;
                                    return `${Math.floor(curr / 60)}:${Math.floor(curr % 60).toString().padStart(2, '0')}`;
                                })()}</span>
                                <span>{selectedVideo.duration}</span>
                            </div>
                            <div className="w-full h-1 bg-gray-600 rounded-full cursor-pointer pointer-events-auto" onClick={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const x = e.clientX - rect.left;
                                setProgress((x / rect.width) * 100);
                            }}>
                                <div className="h-full bg-red-600 rounded-full relative" style={{ width: `${progress}%` }}>
                                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-red-600 rounded-full shadow-md"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex-grow bg-[#0f0f0f] overflow-y-auto p-4 space-y-4">
                    {/* Video Title */}
                    <h1 className="text-lg font-bold text-white leading-snug">
                        {selectedVideo.title}
                    </h1>
                    
                    {/* View Count & Interactive Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400 pb-3 border-b border-neutral-800">
                        <span className="font-mono">{(selectedVideo.views || 0).toLocaleString()} views • {selectedVideo.timeAgo || 'Just now'}</span>
                        
                        <div className="flex items-center gap-2">
                            {/* Like Button */}
                            <button
                                onClick={() => {
                                    const vId = selectedVideo.id;
                                    setLikedVideoIds(p => ({ ...p, [vId]: !p[vId] }));
                                    if (!likedVideoIds[vId]) setDislikedVideoIds(p => ({ ...p, [vId]: false }));
                                }}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors font-bold cursor-pointer border ${
                                    likedVideoIds[selectedVideo.id]
                                        ? 'bg-blue-600 text-white border-blue-500'
                                        : 'bg-[#222] hover:bg-[#333] text-gray-200 border-neutral-700'
                                }`}
                            >
                                <span>👍</span>
                                <span>{Math.floor((selectedVideo.views || 0) / 20) + (likedVideoIds[selectedVideo.id] ? 1 : 0)}</span>
                            </button>

                            {/* Dislike Button */}
                            <button
                                onClick={() => {
                                    const vId = selectedVideo.id;
                                    setDislikedVideoIds(p => ({ ...p, [vId]: !p[vId] }));
                                    if (!dislikedVideoIds[vId]) setLikedVideoIds(p => ({ ...p, [vId]: false }));
                                }}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors font-bold cursor-pointer border ${
                                    dislikedVideoIds[selectedVideo.id]
                                        ? 'bg-red-600 text-white border-red-500'
                                        : 'bg-[#222] hover:bg-[#333] text-gray-200 border-neutral-700'
                                }`}
                            >
                                <span>👎</span>
                            </button>

                            {/* Share Button */}
                            <button
                                onClick={() => {
                                    setShareNotice(true);
                                    setTimeout(() => setShareNotice(false), 2000);
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#222] hover:bg-[#333] text-gray-200 border border-neutral-700 font-bold cursor-pointer transition-colors"
                            >
                                <span>🔗</span>
                                <span>{shareNotice ? 'Link Copied! 📋' : 'Share'}</span>
                            </button>
                        </div>
                    </div>

                    {/* Creator Channel Bar */}
                    <div className="flex items-center justify-between bg-[#161616] p-3 rounded-xl border border-neutral-800">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-tr from-purple-700 to-indigo-600 rounded-full flex items-center justify-center font-black text-white text-base shadow">
                                {selectedVideo.channel ? selectedVideo.channel[0] : 'B'}
                            </div>
                            <div>
                                <div className="font-bold text-sm text-white flex items-center gap-1.5">
                                    <span>{selectedVideo.channel || 'Band Creator Media'}</span>
                                    {selectedVideo.verified && <span className="text-[10px] bg-blue-500 text-white px-1 rounded-full">✓</span>}
                                </div>
                                <div className="text-xs text-gray-400">
                                    {selectedVideo.subscribers || '120K Subscribers'}
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => {
                                const ch = selectedVideo.channel || 'channel';
                                setSubscribedChannels(p => ({ ...p, [ch]: !p[ch] }));
                            }}
                            className={`font-black text-xs px-4 py-2 rounded-full cursor-pointer transition-all shadow ${
                                subscribedChannels[selectedVideo.channel || 'channel']
                                    ? 'bg-neutral-800 text-gray-300 border border-neutral-700'
                                    : 'bg-white hover:bg-gray-100 text-black'
                            }`}
                        >
                            {subscribedChannels[selectedVideo.channel || 'channel'] ? 'SUBSCRIBED ✔' : 'SUBSCRIBE'}
                        </button>
                    </div>

                    {/* Matching Video Description Box */}
                    <div className="bg-[#181818] p-3.5 rounded-xl border border-neutral-800 text-xs">
                        <div className="flex items-center gap-2 text-gray-300 font-bold mb-1.5">
                            <span>{(selectedVideo.views || 0).toLocaleString()} views</span>
                            <span>•</span>
                            <span>{selectedVideo.timeAgo || 'Just now'}</span>
                            <span>•</span>
                            <span className="text-blue-400">#MarchingBand #StandBattle</span>
                        </div>
                        
                        <div className={`text-gray-200 whitespace-pre-line leading-relaxed ${descExpanded ? '' : 'line-clamp-3'}`}>
                            {selectedVideo.description || `${selectedVideo.title}\n\nLive stadium audio and multi-cam performance footage from the battle classic. Recorded directly facing the 50-yard line!\n\n#HBCUBands #FieldShow #MarchingBand`}
                        </div>

                        <button 
                            onClick={() => setDescExpanded(!descExpanded)} 
                            className="mt-2 text-blue-400 hover:underline font-bold cursor-pointer text-[11px] block"
                        >
                            {descExpanded ? 'Show less ▲' : 'Show more ▼'}
                        </button>
                    </div>

                    {/* Two-Column / Grid: Comments & Related Videos */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-2">
                        {/* Comments Section (2 Cols on Large) */}
                        <div className="lg:col-span-2">
                            {(() => {
                                const commentsList = userCommentsMap[selectedVideo.id] || selectedVideo.currentComments || selectedVideo.customComments || [];
                                return (
                                    <>
                                        <div className="flex items-center justify-between mb-3">
                                            <h3 className="font-bold text-white text-sm">Comments ({commentsList.length})</h3>
                                            <span className="text-[10px] text-gray-400">Join the discussion</span>
                                        </div>

                                        {/* Add Comment Form */}
                                        <form onSubmit={handleAddComment} className="flex gap-2.5 mb-5 bg-[#181818] p-2.5 rounded-xl border border-neutral-800">
                                            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-black text-xs text-white shrink-0">
                                                D
                                            </div>
                                            <input 
                                                type="text"
                                                value={commentInput}
                                                onChange={(e) => setCommentInput(e.target.value)}
                                                placeholder={selectedVideo.id.startsWith('rival-') ? "Clap back at this rival video..." : "Add a public comment..."}
                                                className="flex-grow bg-transparent text-xs text-white placeholder-gray-500 outline-none"
                                            />
                                            <button 
                                                type="submit"
                                                disabled={!commentInput.trim()}
                                                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                                                    commentInput.trim() 
                                                        ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer shadow-sm' 
                                                        : 'bg-neutral-800 text-gray-500 cursor-not-allowed'
                                                }`}
                                            >
                                                Comment
                                            </button>
                                        </form>

                                        <div className="space-y-3.5">
                                            {commentsList.map((c: any) => (
                                                <div key={c.id} className="flex gap-3 items-start animate-fade-in">
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs text-white flex-shrink-0 ${
                                                        c.user.includes('Director') ? 'bg-amber-600' : (c.user.includes('rival') ? 'bg-red-700' : 'bg-gray-700')
                                                    }`}>
                                                        {c.user[1] || 'U'}
                                                    </div>
                                                    <div className="min-w-0 flex-grow">
                                                        <div className="text-xs text-gray-400 font-bold mb-0.5 flex items-center gap-1.5">
                                                            <span className={c.user.includes('Director') ? 'text-amber-400' : (c.user.includes('rival') ? 'text-red-400' : 'text-gray-300')}>
                                                                {c.user}
                                                            </span>
                                                            <span className="font-normal opacity-50 text-[10px]">• {c.time || '2h ago'}</span>
                                                        </div>
                                                        <div className="text-xs text-gray-200 leading-relaxed">{c.text}</div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                );
                            })()}
                        </div>

                        {/* Related Videos Section (1 Col on Large) */}
                        <div className="lg:col-span-1 border-t lg:border-t-0 lg:border-l border-neutral-800 lg:pl-4 pt-4 lg:pt-0">
                            <h3 className="font-bold text-white text-sm mb-3 flex items-center gap-1.5">
                                <span>📺</span> <span>Related Videos</span>
                            </h3>

                            <div className="space-y-3">
                                {feedVideos
                                    .filter(v => v.id !== selectedVideo.id)
                                    .slice(0, 5)
                                    .map(relVid => (
                                        <div 
                                            key={relVid.id}
                                            onClick={() => handleWatchVideo(relVid)}
                                            className="flex gap-2.5 cursor-pointer group hover:bg-[#181818] p-1.5 rounded-lg transition-colors"
                                        >
                                            {/* Thumbnail */}
                                            <div className="w-28 h-16 shrink-0 rounded-lg overflow-hidden relative border border-neutral-800">
                                                {renderThumbnail(relVid.thumbnailId || 0, false, relVid.uniform, relVid.duration, relVid.title)}
                                            </div>

                                            {/* Info */}
                                            <div className="min-w-0 flex-grow flex flex-col justify-between py-0.5">
                                                <h4 className="text-xs font-bold text-white line-clamp-2 leading-tight group-hover:text-red-400 transition-colors">
                                                    {relVid.title}
                                                </h4>
                                                <div className="text-[10px] text-gray-400">
                                                    <div>{relVid.channel}</div>
                                                    <div>{(relVid.views || 0).toLocaleString()} views</div>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                }
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="h-full bg-[#0f0f0f] text-white flex flex-col font-sans">
            {/* Header */}
            {view !== 'WATCH' && (
                <header className="flex items-center justify-between p-3 bg-[#202020] shadow-sm z-10 border-b border-[#303030]">
                    <div className="flex items-center gap-1">
                        <div className="w-8 h-6 bg-red-600 rounded-lg flex items-center justify-center">
                            <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[8px] border-l-white border-b-[4px] border-b-transparent ml-1"></div>
                        </div>
                        <h1 className="font-bold text-lg tracking-tighter">MeTube</h1>
                    </div>
                    <div className="flex items-center gap-3 text-sm font-bold">
                        <button 
                            onClick={() => setView('FEED')} 
                            className={`px-3 py-1 rounded-md transition-colors ${view === 'FEED' ? 'bg-white/10 text-white font-black' : 'text-gray-400 hover:text-white'}`}
                        >
                            Home
                        </button>
                        <button 
                            onClick={() => setView('SHORTS')} 
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black transition-all ${
                                view === 'SHORTS' 
                                    ? 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 text-white shadow-lg shadow-red-900/50' 
                                    : 'bg-red-950/40 text-red-400 border border-red-500/30 hover:bg-red-900/50 hover:text-white'
                            }`}
                        >
                            <span className="text-amber-300 animate-pulse">⚡</span>
                            <span>Shorts</span>
                            <span className="text-[9px] bg-red-600 text-white px-1 rounded-full uppercase tracking-wider font-mono">NEW</span>
                        </button>
                        <button 
                            onClick={() => setView('CHANNEL')} 
                            className={`px-3 py-1 rounded-md transition-colors ${view === 'CHANNEL' ? 'bg-white/10 text-white font-black' : 'text-gray-400 hover:text-white'}`}
                        >
                            My Channel
                        </button>
                        <button onClick={() => {
                            if (gameState.clips > 0) {
                                setView('UPLOAD');
                            } else {
                                showToast("Record a Band Clip in Staff Duties (Band Office) before uploading!");
                            }
                        }} className="text-red-400 hover:text-red-300 font-bold text-xs bg-red-900/20 px-2.5 py-1 rounded border border-red-900/50">
                            + Upload ({gameState.clips || 0} Clips)
                        </button>
                        <Button onClick={onBack} variant="secondary" className="text-[10px] py-1 px-2.5 h-auto">EXIT</Button>
                    </div>
                </header>
            )}

            {videoToast && (
                <div className="bg-amber-500 text-black text-xs font-black px-4 py-2 text-center shadow-lg">
                    {videoToast}
                </div>
            )}
            
            {view === 'WATCH' && (
                <div className="bg-[#202020] p-2 flex items-center gap-2">
                    <button onClick={() => { setView('FEED'); setIsPlaying(false); }} className="text-white font-bold text-xl px-2">←</button>
                    <span className="font-bold text-sm">Watching</span>
                </div>
            )}

            <div className="flex-grow overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600">
                
                {view === 'WATCH' && renderWatchView()}

                {view === 'UPLOAD' && (
                    <div className="max-w-2xl mx-auto bg-[#1a1a1a] p-6 rounded-lg border border-gray-700 m-4">
                        <h2 className="text-2xl font-bold mb-6">Upload Video</h2>
                        
                        {uploadStep === 0 && (
                            <div className="space-y-4">
                                <label className="block text-gray-400 text-sm">Select Thumbnail</label>
                                <div className="grid grid-cols-3 gap-4">
                                    {[0, 1, 2, 3, 4, 5].map(i => {
                                        const sampleTitles = [
                                            "EPIC Drumline Battle Cadence",
                                            "Halftime Drill High Cam 2024",
                                            "Trumpet Screamer Solo Compilation",
                                            "Band Director Reacts Live",
                                            "Day in the Life: Band Camp Rehearsal",
                                            "Championship Trophy Showcase"
                                        ];
                                        return (
                                            <div key={i} onClick={() => setSelectedThumbnail(i)} className="cursor-pointer">
                                                {renderThumbnail(i, true, undefined, "2:30", uploadTitle || sampleTitles[i])}
                                            </div>
                                        );
                                    })}
                                </div>
                                <div className="flex justify-end mt-4">
                                    <Button disabled={selectedThumbnail === null} onClick={() => setUploadStep(1)}>NEXT</Button>
                                </div>
                            </div>
                        )}

                        {uploadStep === 1 && (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-gray-400 text-sm mb-1">Video Title</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-[#333] border border-gray-600 p-2 text-white rounded"
                                        placeholder="e.g. EPIC Drumline Battle!"
                                        value={uploadTitle}
                                        onChange={(e) => setUploadTitle(e.target.value)}
                                    />
                                </div>
                                <div className="flex justify-between mt-8">
                                    <Button onClick={() => setUploadStep(0)} variant="secondary">BACK</Button>
                                    <Button disabled={!uploadTitle} onClick={handleUpload} variant="success">PUBLISH</Button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {view === 'CHANNEL' && (
                    <div className="max-w-4xl mx-auto p-4">
                        {/* Channel Banner */}
                        <div className="h-32 bg-gradient-to-r from-blue-900 to-purple-900 rounded-t-lg relative mb-4">
                            <div className="absolute -bottom-8 left-8 flex items-end gap-4">
                                <div className="w-24 h-24 rounded-full bg-black border-4 border-[#0f0f0f] flex items-center justify-center text-3xl">
                                    🎺
                                </div>
                                <div className="mb-2">
                                    <h1 className="text-2xl font-bold">{gameState.bandName || "My Band"} Official</h1>
                                    <p className="text-gray-400 text-sm">{gameState.fans} Subscribers</p>
                                </div>
                            </div>
                        </div>
                        
                        <div className="mt-12">
                            <h3 className="font-bold text-lg mb-4 border-b border-gray-700 pb-2">Uploads</h3>
                            {myVideos.length === 0 ? (
                                <div className="text-center text-gray-500 py-10">
                                    <p>No videos uploaded yet.</p>
                                    <button onClick={() => {
                                        if (gameState.clips > 0) {
                                            setView('UPLOAD');
                                        } else {
                                            showToast("Record a Band Clip in Staff Duties (Band Office) first!");
                                        }
                                    }} className="text-blue-400 text-sm mt-2">Upload your first video!</button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {myVideos.map((vid, idx) => (
                                        <div key={idx} className="cursor-pointer group" onClick={() => handleWatchVideo(vid)}>
                                            <div className="rounded-lg overflow-hidden relative">
                                                {renderThumbnail(vid.thumbnailId, false, undefined, vid.duration, vid.title)}
                                            </div>
                                            <h3 className="font-bold text-sm mt-2">{vid.title}</h3>
                                            <p className="text-xs text-gray-400">{(vid.views || 0).toLocaleString()} views • {vid.uploadedAt ? new Date(vid.uploadedAt).toLocaleDateString() : 'Unknown Date'}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {view === 'SHORTS' && (
                    <ShortsPlayer gameState={gameState} onBack={() => setView('FEED')} />
                )}

                {view === 'FEED' && (
                    <div className="p-4 space-y-6">
                        {/* Trending Shorts Preview Shelf */}
                        <div className="bg-gradient-to-r from-red-950/40 via-neutral-900 to-amber-950/30 border border-red-900/40 rounded-2xl p-4 shadow-xl">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-red-600 to-amber-500 flex items-center justify-center text-sm shadow">⚡</div>
                                    <div>
                                        <h2 className="text-sm font-black tracking-wide text-white uppercase flex items-center gap-1.5">
                                            <span>MeTube Band Shorts</span>
                                            <span className="text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded font-mono font-bold">REELS</span>
                                        </h2>
                                        <p className="text-[11px] text-gray-400">Section close-ups, insane chops, viral bloopers & hype highlights</p>
                                    </div>
                                </div>
                                <button 
                                    onClick={() => setView('SHORTS')}
                                    className="text-xs font-bold text-red-400 hover:text-white flex items-center gap-1 bg-red-950/60 px-3 py-1.5 rounded-lg border border-red-500/30 transition-all hover:bg-red-800"
                                >
                                    <span>Watch All Shorts</span>
                                    <span>→</span>
                                </button>
                            </div>

                            {/* Horizontal quick-peek cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                                {[
                                    { icon: '🥁', tag: 'SNARES', title: 'Frame-By-Frame Quad Chops', type: 'SECTIONS', color: 'border-amber-500/50 bg-amber-950/30' },
                                    { icon: '🎺', tag: 'SCREAMER', title: 'Double High C Halftime Blast', type: 'GOOD STUFF', color: 'border-yellow-500/50 bg-yellow-950/30' },
                                    { icon: '💀', tag: 'BLOOPER', title: 'Tuba Bell Collides on Crab Step', type: 'MESS UPS', color: 'border-red-500/50 bg-red-950/30' },
                                    { icon: '🌟', tag: 'MAJORETTE', title: 'Synchronized Triple Baton Drop', type: 'SECTIONS', color: 'border-pink-500/50 bg-pink-950/30' },
                                    { icon: '🔥', tag: 'SUICIDE', title: 'Insane Trombone Suicide Wave', type: 'GOOD STUFF', color: 'border-emerald-500/50 bg-emerald-950/30' },
                                    { icon: '⭐', tag: 'OUR BAND', title: `${gameState.bandName || 'Our Band'} Hype Clip`, type: 'MY BAND', color: 'border-blue-500/50 bg-blue-950/30' },
                                ].map((item, idx) => (
                                    <div 
                                        key={idx}
                                        onClick={() => setView('SHORTS')}
                                        className={`group cursor-pointer rounded-xl border ${item.color} p-3 flex flex-col justify-between h-36 transition-all transform hover:-translate-y-1 hover:shadow-lg hover:border-red-400 relative overflow-hidden`}
                                    >
                                        <div className="flex justify-between items-start">
                                            <span className="text-2xl filter drop-shadow">{item.icon}</span>
                                            <span className="text-[9px] font-mono font-black text-gray-300 bg-black/60 px-1.5 py-0.5 rounded">
                                                {item.tag}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="text-[11px] font-black text-white line-clamp-2 leading-tight group-hover:text-red-300">
                                                {item.title}
                                            </p>
                                            <div className="flex items-center gap-1 text-[9px] font-mono text-gray-400 mt-1">
                                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
                                                <span>{item.type}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Standard Video Feed */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-6 gap-x-4">
                            {feedVideos.map(video => (
                                <div key={video.id} className="cursor-pointer group" onClick={() => handleWatchVideo(video)}>
                                    <div className="rounded-lg overflow-hidden relative">
                                        {renderThumbnail(video.thumbnailId, false, video.uniform, video.duration, video.title)}
                                    </div>
                                    <div className="flex gap-3 mt-2">
                                        <div className="w-8 h-8 rounded-full bg-gray-700 flex-shrink-0 mt-1 flex items-center justify-center font-bold text-[10px]">
                                            {video.channel[0]}
                                        </div>
                                        <div className="flex-grow">
                                            <h3 className="text-sm font-bold leading-tight group-hover:text-blue-400 transition-colors line-clamp-2">
                                                {video.title}
                                            </h3>
                                            <div className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                                {video.channel} {video.verified && <span className="bg-gray-600 rounded-full w-3 h-3 flex items-center justify-center text-[8px]">✔</span>}
                                            </div>
                                            <div className="text-xs text-gray-400">
                                                {(video.views || 0).toLocaleString()} views • {video.timeAgo}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
