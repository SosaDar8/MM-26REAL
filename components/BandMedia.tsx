import React, { useState, useEffect, useMemo } from 'react';
import { MediaPost, InstrumentType, SectionNamesMap, GameState, PhotoScene, Moment, Uniform } from '../types';
import { Button } from './Button';
import { BandMemberVisual } from './BandMemberVisual';
import { DEFAULT_UNIFORMS, getRandomAppearance, getSectionDisplayName } from '../constants';
import { soundManager } from '../services/soundManager';

interface BandMediaProps {
    media: MediaPost[];
    gameState?: GameState;
    onUpdateMedia?: (media: MediaPost[]) => void;
    onSaveMoment?: (moment: Moment) => void;
    onBack: () => void;
    isCareerMode?: boolean;
    playerName?: string;
    sectionNames?: Partial<SectionNamesMap>;
}

const PHOTO_SCENE_CHOICES: { id: PhotoScene; label: string; caption: string }[] = [
    { id: 'FULL_BAND', label: 'Full Band (50-Yd Line)', caption: 'FULL ENSEMBLE · 50-YARD LINE' },
    { id: 'DRUMLINE', label: 'Drumline Battery', caption: 'HEAVY BATTERY · CRANK MODE' },
    { id: 'TRUMPET', label: 'Trumpet Screamers', caption: 'HIGH BRASS · BELLS UP' },
    { id: 'TROMBONES', label: 'Trombone Artillery', caption: 'SLIDE ARTILLERY · LOW-MID ROAR' },
    { id: 'TUBA', label: 'Tuba / Sousa Wall', caption: 'SOUSAPHONE WALL · LOW END' },
    { id: 'WOODWINDS', label: 'Woodwind Runs', caption: 'PRECISION REEDS · HIGH REGISTER' },
    { id: 'MAJORETTES', label: 'Majorettes & Guard', caption: 'AUXILIARY SPOTLIGHT' },
    { id: 'STAND_BATTLE', label: '5th Quarter Stands', caption: 'FIFTH QUARTER SHOWDOWN' },
];

export const BandMedia: React.FC<BandMediaProps> = ({
    media: initialMedia,
    gameState,
    onUpdateMedia,
    onSaveMoment,
    onBack,
    isCareerMode = false,
    playerName,
    sectionNames
}) => {
    const [media, setMedia] = useState<MediaPost[]>(initialMedia);
    const [filter, setFilter] = useState<'ALL' | 'FANFARE' | 'GLAZE' | 'HATERS' | 'PHOTOS' | 'NEWS' | 'SOCIAL' | 'RIVAL'>('ALL');
    const [tweetText, setTweetText] = useState("");
    const [attachVideo, setAttachVideo] = useState(false);
    const [attachPhotoScene, setAttachPhotoScene] = useState<PhotoScene | null>(null);
    const [showPhotoPicker, setShowPhotoPicker] = useState(false);
    const [replyingToId, setReplyingToId] = useState<string | null>(null);
    const [replyText, setReplyText] = useState("");
    const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
    const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
    const [videoProgress, setVideoProgress] = useState<number>(0);
    const [lightboxPost, setLightboxPost] = useState<MediaPost | null>(null);
    const [selectedProfile, setSelectedProfile] = useState<{ author: string; handle: string; avatarColor?: string; bio: string; followers: number; role: string } | null>(null);
    const [commentsThreadId, setCommentsThreadId] = useState<string | null>(null);

    const effectiveSectionNames = sectionNames || gameState?.sectionNames || gameState?.identity?.sectionNames;
    const bandName = gameState?.bandName || gameState?.identity?.bandName || gameState?.identity?.schoolName || 'Our Band';
    const primaryColor = gameState?.identity?.primaryColor || '#eab308';
    const secondaryColor = gameState?.identity?.secondaryColor || '#0f172a';
    const uniformsList = gameState?.uniforms || DEFAULT_UNIFORMS;
    const activeUniform: Uniform = uniformsList.find(u => u.id === gameState?.currentUniformId) || uniformsList[0] || DEFAULT_UNIFORMS[0];
    const dmUniform: Uniform = uniformsList.find(u => u.id === gameState?.dmUniformId) || activeUniform;
    const majoretteUniform: Uniform = uniformsList.find(u => u.id === gameState?.majoretteUniformId) || activeUniform;
    const guardUniform: Uniform = uniformsList.find(u => u.id === gameState?.guardUniformId) || activeUniform;
    const instrumentDesigns = gameState?.instrumentDesigns;

    // Pre-generate fallback appearances deterministically per post key so characters don't flicker on re-render
    const fallbackApps = useMemo(() => {
        return Array.from({ length: 8 }, () => getRandomAppearance());
    }, []);

    const currentAuthor = isCareerMode ? (playerName || "Student Marcher") : "Director";
    const currentHandle = isCareerMode ? `@${(playerName || "Marcher").replace(/\s+/g, '')}` : "@TheDirector";
    const currentAvatarColor = isCareerMode ? '#3b82f6' : '#eab308';
    const [commentInputMap, setCommentInputMap] = useState<Record<string, string>>({});
    const [postCommentsMap, setPostCommentsMap] = useState<Record<string, Array<{ id: string; user: string; handle: string; text: string; time: string; likes: number }>>>({
        'init-rival-1': [
            { id: 'c-1', user: 'SnareGod', handle: '@snare_god', text: 'That rimshot cadence was ridiculous!', time: '10m ago', likes: 14 },
            { id: 'c-2', user: 'BandMom', handle: '@proud_mom', text: 'Can not wait for the halftime show Saturday!', time: '25m ago', likes: 8 }
        ]
    });
    const [shareToast, setShareToast] = useState<string | null>(null);

    const notify = (msg: string) => {
        setShareToast(msg);
        setTimeout(() => setShareToast(null), 2600);
    };

    const didPlayVideoRef = React.useRef(false);

    useEffect(() => {
        return () => {
            soundManager.setFocusedSection(null);
            if (didPlayVideoRef.current) {
                didPlayVideoRef.current = false;
                soundManager.stopOpponentBand();
                soundManager.stopSequence();
                soundManager.resumeBGMAfterPlayback();
            }
        };
    }, []);

    useEffect(() => {
        let interval: any;
        if (activeVideoId) {
            didPlayVideoRef.current = true;
            const currentPost = media.find(p => p.id === activeVideoId);
            const lower = (currentPost?.content || "").toLowerCase();
            const isDrumline = currentPost?.featuredSection === 'DRUMLINE' || currentPost?.featuredSection === 'SNARE' || currentPost?.featuredSection === 'TENOR' || lower.includes('cadence') || lower.includes('snare') || lower.includes('drumline') || lower.includes('percussion') || lower.includes('tenor');
            const focusSec = currentPost?.featuredSection
                || (lower.includes('snare')
                    ? 'SNARE'
                    : (lower.includes('tenor') || lower.includes('quad'))
                        ? 'TENOR'
                        : isDrumline
                            ? 'DRUMLINE'
                            : (lower.includes('tuba') || lower.includes('sousa'))
                                ? 'TUBA'
                                : lower.includes('trombone')
                                    ? 'TROMBONE'
                                    : (lower.includes('flute') || lower.includes('woodwind') || lower.includes('sax') || lower.includes('clarinet'))
                                        ? 'WOODWINDS'
                                        : (lower.includes('trumpet') || lower.includes('horn') || lower.includes('brass'))
                                            ? 'TRUMPET'
                                            : 'MAJORETTES');

            soundManager.pauseBGMForPlayback();
            soundManager.setFocusedSection(focusSec);
            soundManager.startOpponentBand('loud', 'good', isDrumline ? 'cadence' : 'song');

            interval = setInterval(() => {
                setVideoProgress(prev => {
                    if (prev >= 100) {
                        didPlayVideoRef.current = false;
                        soundManager.setFocusedSection(null);
                        soundManager.stopOpponentBand();
                        soundManager.resumeBGMAfterPlayback();
                        setActiveVideoId(null);
                        return 0;
                    }
                    return prev + 1.5;
                });
            }, 100);
        } else {
            soundManager.setFocusedSection(null);
            if (didPlayVideoRef.current) {
                didPlayVideoRef.current = false;
                soundManager.stopOpponentBand();
                soundManager.resumeBGMAfterPlayback();
            }
            setVideoProgress(0);
        }
        return () => {
            soundManager.setFocusedSection(null);
            if (interval) clearInterval(interval);
        };
    }, [activeVideoId]);

    const inferPostVibe = (p: MediaPost): 'FANFARE' | 'GLAZE' | 'HATER' | 'RIVAL' | 'NEWS' | 'SOCIAL' => {
        if (p.mediaVibe) return p.mediaVibe;
        if (p.type === 'RIVAL') return 'RIVAL';
        if (p.type === 'NEWS') return 'NEWS';
        const lower = (p.content || '').toLowerCase();
        if (lower.includes('fanfare') || !!p.featuredSection) return 'FANFARE';
        if (p.sentiment === 'NEGATIVE' || lower.includes('overrated') || lower.includes('judges') || lower.includes('practice more')) return 'HATER';
        if (lower.includes('hall of fame') || lower.includes('generational') || lower.includes('chills') || lower.includes('grammy')) return 'GLAZE';
        return 'SOCIAL';
    };

    const filteredFeed = media.filter(p => {
        if (filter === 'ALL') return true;
        if (filter === 'FANFARE') return inferPostVibe(p) === 'FANFARE';
        if (filter === 'GLAZE') return inferPostVibe(p) === 'GLAZE';
        if (filter === 'HATERS') return inferPostVibe(p) === 'HATER';
        if (filter === 'PHOTOS') return p.mediaType === 'PHOTO';
        if (filter === 'SOCIAL') return p.type === 'SOCIAL' || p.type === 'FAN_REACTION';
        return p.type === filter;
    });

    const updateAndSyncMedia = (newMedia: MediaPost[]) => {
        setMedia(newMedia);
        if (onUpdateMedia) onUpdateMedia(newMedia);
    };

    const handleLike = (postId: string) => {
        const isLiked = !!likedPosts[postId];
        setLikedPosts(prev => ({ ...prev, [postId]: !isLiked }));
        const updated = media.map(p => {
            if (p.id === postId) {
                return {
                    ...p,
                    likes: isLiked ? Math.max(0, p.likes - 1) : p.likes + 1
                };
            }
            return p;
        });
        updateAndSyncMedia(updated);
    };

    const handleSendReply = (parentPost: MediaPost) => {
        if (!replyText.trim()) return;

        const userReply: MediaPost = {
            id: `reply-${Date.now()}`,
            author: currentAuthor,
            handle: currentHandle,
            content: `Replying to ${parentPost.handle}: ${replyText.trim()}`,
            likes: 1,
            shares: 0,
            timestamp: "Just now",
            type: 'SOCIAL',
            sentiment: 'NEUTRAL',
            avatarColor: currentAvatarColor
        };

        const updated = [userReply, ...media];
        updateAndSyncMedia(updated);
        setReplyingToId(null);
        setReplyText("");

        if (parentPost.type === 'RIVAL' || parentPost.handle.toLowerCase().includes('director') || parentPost.handle.toLowerCase().includes('rival')) {
            setTimeout(() => {
                const comebacks = isCareerMode ? [
                    "Freshman really typing essays on Instatweet instead of memorizing your drill charts 😭💀",
                    "We'll see if your section has that same energy at the 50-yard line Saturday 😉",
                    "Cute reply. Make sure your chops don't give out before the 4th quarter.",
                    "Save the tweets for the post-game bus ride home 🥱",
                ] : [
                    "Director really typing essays on Instatweet instead of tuning your mellophones 😭💀",
                    "We'll see if your hornline has that same energy at the 50-yard line Saturday 😉",
                    "Cute reply. Make sure your freshmen memorize their drill charts before Friday.",
                    "Leaving you on read because our drumline is practicing clean rimshots right now ☕️"
                ];
                const rivalComeback: MediaPost = {
                    id: `rival-cb-${Date.now()}`,
                    author: parentPost.author,
                    handle: parentPost.handle,
                    content: `Replying to ${currentHandle}: ${comebacks[Math.floor(Math.random() * comebacks.length)]}`,
                    likes: Math.floor(Math.random() * 250) + 75,
                    shares: 24,
                    timestamp: "Just now",
                    type: 'RIVAL',
                    mediaType: Math.random() < 0.5 ? 'VIDEO' : undefined,
                    sentiment: 'NEGATIVE',
                    avatarColor: '#ef4444'
                };
                setMedia(prev => {
                    const finalMedia = [rivalComeback, ...prev];
                    if (onUpdateMedia) onUpdateMedia(finalMedia);
                    return finalMedia;
                });
            }, 1200);
        }
    };

    const handlePostTweet = () => {
        if (!tweetText.trim() && !attachPhotoScene) return;

        const chosenMeta = PHOTO_SCENE_CHOICES.find(c => c.id === attachPhotoScene);
        const newPost: MediaPost = {
            id: `my-tweet-${Date.now()}`,
            author: currentAuthor,
            handle: currentHandle,
            content: (tweetText.trim() || `${bandName} locked in! 📸`) + (attachVideo ? (isCareerMode ? " 🎥 [Student Rehearsal Cam Clip]" : " 🎥 [Director's Field Cam Clip]") : ""),
            likes: 1,
            shares: 0,
            timestamp: "Just now",
            type: 'SOCIAL',
            mediaType: attachPhotoScene ? 'PHOTO' : (attachVideo ? 'VIDEO' : undefined),
            photoScene: attachPhotoScene || undefined,
            photoCaption: chosenMeta?.caption,
            photoFilter: 'STADIUM_LIGHTS',
            photoCredit: currentHandle,
            visualStyle: attachVideo ? (isCareerMode ? 'bg-blue-950' : 'bg-amber-950') : undefined,
            sentiment: 'POSITIVE',
            avatarColor: currentAvatarColor
        };

        const updated = [newPost, ...media];
        updateAndSyncMedia(updated);
        setTweetText("");
        setAttachVideo(false);
        setAttachPhotoScene(null);
        setShowPhotoPicker(false);
    };

    const pickMemberAppearance = (inst: InstrumentType, slotIdx: number) => {
        const real = (gameState?.members || []).find(m => m && m.instrument === inst);
        if (real?.appearance) return real.appearance;
        return fallbackApps[slotIdx % fallbackApps.length];
    };

    const detectSceneForPost = (post: MediaPost): PhotoScene => {
        if (post.photoScene) return post.photoScene;
        if (post.featuredSection === 'DRUMLINE' || post.featuredSection === 'SNARE' || post.featuredSection === 'TENOR') return 'DRUMLINE';
        if (post.featuredSection === 'TROMBONE') return 'TROMBONES';
        if (post.featuredSection === 'WOODWINDS') return 'WOODWINDS';
        if (post.featuredSection === 'TUBA') return 'TUBA';
        if (post.featuredSection === 'TRUMPET') return 'TRUMPET';
        if (post.featuredSection === 'MAJORETTES') return 'MAJORETTES';
        if (post.featuredSection === 'GUARD') return 'GUARD';
        const lower = (post.content || '').toLowerCase();
        if (lower.includes('snare') || lower.includes('drumline') || lower.includes('percussion') || lower.includes('cadence') || lower.includes('battery') || lower.includes('tenor')) return 'DRUMLINE';
        if (lower.includes('trombone') || lower.includes('slide')) return 'TROMBONES';
        if (lower.includes('woodwind') || lower.includes('flute') || lower.includes('piccolo') || lower.includes('clarinet') || lower.includes('sax')) return 'WOODWINDS';
        if (lower.includes('tuba') || lower.includes('sousa') || lower.includes('low brass')) return 'TUBA';
        if (lower.includes('trumpet') || lower.includes('horn') || lower.includes('screamer')) return 'TRUMPET';
        if (lower.includes('majorette') || lower.includes('dance') || lower.includes('guard') || lower.includes('flag')) return 'MAJORETTES';
        if (lower.includes('5th quarter') || lower.includes('stand')) return 'STAND_BATTLE';
        return 'FULL_BAND';
    };

    const getDeterministicFollowers = (handle: string) => {
        let sum = 0;
        for (let i = 0; i < handle.length; i++) sum += handle.charCodeAt(i) * (i + 1);
        return 1800 + (sum % 42000);
    };

    // High-impact action photo / clip visual frame using real band colors, uniforms, and sections
    const renderVisualStage = (post: MediaPost, isLightbox: boolean = false) => {
        const isVideo = post.mediaType === 'VIDEO';
        const isPhoto = post.mediaType === 'PHOTO';
        const isPlayingThis = activeVideoId === post.id;
        const scene = detectSceneForPost(post);
        const filterMode = post.photoFilter || 'STADIUM_LIGHTS';

        const drumDesign = instrumentDesigns?.percussion;
        const brassDesign = instrumentDesigns?.brass;
        const woodwindDesign = instrumentDesigns?.woodwind;
        const maceDesign = instrumentDesigns?.mace;

        const sectionTitle = (() => {
            switch (scene) {
                case 'DRUMLINE': return getSectionDisplayName(effectiveSectionNames, 'DRUMLINE').toUpperCase();
                case 'TRUMPET': return getSectionDisplayName(effectiveSectionNames, 'TRUMPET').toUpperCase();
                case 'TROMBONES': return getSectionDisplayName(effectiveSectionNames, 'TROMBONE').toUpperCase();
                case 'TUBA': return getSectionDisplayName(effectiveSectionNames, 'TUBA').toUpperCase();
                case 'WOODWINDS': return getSectionDisplayName(effectiveSectionNames, 'WOODWINDS').toUpperCase();
                case 'MAJORETTES': return getSectionDisplayName(effectiveSectionNames, 'MAJORETTES').toUpperCase();
                case 'GUARD': return getSectionDisplayName(effectiveSectionNames, 'GUARD').toUpperCase();
                case 'STAND_BATTLE': return '5TH QUARTER SHOWDOWN';
                default: return `${bandName.toUpperCase()} · FULL BAND`;
            }
        })();

        // Filter backdrop styling
        const backdropStyle: React.CSSProperties = filterMode === 'GOLD_HOUR'
            ? { background: `radial-gradient(circle at 50% 15%, rgba(251,191,36,0.42), #18100a 72%)` }
            : filterMode === 'GRITTY_NOIR'
                ? { background: `radial-gradient(circle at 50% 25%, rgba(226,232,240,0.22), #07090e 74%)` }
                : filterMode === 'FIFTH_QUARTER'
                    ? { background: `radial-gradient(circle at 50% 15%, ${primaryColor}55, #090714 74%)` }
                    : { background: `radial-gradient(circle at 50% 10%, ${primaryColor}40, #060b16 74%)` };

        const performerScale = isLightbox ? 1.15 : 0.88;

        const renderPerformersForScene = () => {
            if (scene === 'DRUMLINE') {
                const slots = [
                    { inst: InstrumentType.SNARE, u: activeUniform },
                    { inst: InstrumentType.TENOR_CHEST, u: activeUniform },
                    { inst: InstrumentType.TENOR_QUADS, u: activeUniform },
                    { inst: InstrumentType.TENOR_WAIST, u: activeUniform },
                    { inst: InstrumentType.BASS, u: activeUniform },
                ];
                return slots.map((s, idx) => (
                    <div key={`${s.inst}-${idx}`} className="transform" style={{ marginBottom: idx === 2 ? 6 : 0 }}>
                        <BandMemberVisual
                            instrument={s.inst}
                            uniform={s.u}
                            appearance={pickMemberAppearance(s.inst, idx)}
                            scale={performerScale}
                            isPlaying={isPhoto || isPlayingThis}
                            noBounce={isPhoto}
                            instrumentConfig={drumDesign}
                            bandIdentity={gameState?.identity}
                        />
                    </div>
                ));
            }
            if (scene === 'TRUMPET') {
                return [0, 1, 2, 3].map(idx => (
                    <div key={idx} style={{ transform: idx === 1 || idx === 2 ? 'translateY(-4px)' : undefined }}>
                        <BandMemberVisual
                            instrument={idx === 2 ? InstrumentType.MELLOPHONE : InstrumentType.TRUMPET}
                            uniform={activeUniform}
                            appearance={pickMemberAppearance(InstrumentType.TRUMPET, idx)}
                            scale={performerScale}
                            isPlaying={isPhoto || isPlayingThis}
                            noBounce={isPhoto}
                            instrumentConfig={brassDesign}
                            bandIdentity={gameState?.identity}
                        />
                    </div>
                ));
            }
            if (scene === 'TROMBONES') {
                return [InstrumentType.TROMBONE, InstrumentType.TROMBONE, InstrumentType.BARITONE, InstrumentType.TROMBONE].map((inst, idx) => (
                    <div key={idx} style={{ transform: idx === 1 || idx === 2 ? 'translateY(-4px)' : undefined }}>
                        <BandMemberVisual
                            instrument={inst}
                            uniform={activeUniform}
                            appearance={pickMemberAppearance(inst, idx)}
                            scale={performerScale}
                            isPlaying={isPhoto || isPlayingThis}
                            noBounce={isPhoto}
                            instrumentConfig={brassDesign}
                            bandIdentity={gameState?.identity}
                        />
                    </div>
                ));
            }
            if (scene === 'WOODWINDS') {
                return [InstrumentType.PICCOLO, InstrumentType.FLUTE, InstrumentType.CLARINET, InstrumentType.SAX].map((inst, idx) => (
                    <div key={idx} style={{ transform: idx === 1 || idx === 2 ? 'translateY(-4px)' : undefined }}>
                        <BandMemberVisual
                            instrument={inst}
                            uniform={activeUniform}
                            appearance={pickMemberAppearance(inst, idx)}
                            scale={performerScale}
                            isPlaying={isPhoto || isPlayingThis}
                            noBounce={isPhoto}
                            instrumentConfig={woodwindDesign}
                            bandIdentity={gameState?.identity}
                        />
                    </div>
                ));
            }
            if (scene === 'TUBA') {
                return [0, 1, 2, 3].map(idx => (
                    <div key={idx}>
                        <BandMemberVisual
                            instrument={idx === 0 || idx === 3 ? InstrumentType.TROMBONE : InstrumentType.TUBA}
                            uniform={activeUniform}
                            appearance={pickMemberAppearance(InstrumentType.TUBA, idx)}
                            scale={performerScale}
                            isPlaying={isPhoto || isPlayingThis}
                            noBounce={isPhoto}
                            instrumentConfig={brassDesign}
                            bandIdentity={gameState?.identity}
                        />
                    </div>
                ));
            }
            if (scene === 'MAJORETTES' || scene === 'GUARD') {
                const slots = [
                    { inst: InstrumentType.GUARD, u: guardUniform },
                    { inst: InstrumentType.MAJORETTE, u: majoretteUniform },
                    { inst: InstrumentType.MAJORETTE, u: majoretteUniform },
                    { inst: InstrumentType.GUARD, u: guardUniform },
                ];
                return slots.map((s, idx) => (
                    <div key={idx} style={{ transform: idx === 1 || idx === 2 ? 'translateY(-6px)' : undefined }}>
                        <BandMemberVisual
                            instrument={s.inst}
                            uniform={s.u}
                            appearance={pickMemberAppearance(s.inst, idx)}
                            scale={performerScale}
                            isPlaying={isPhoto || isPlayingThis}
                            noBounce={isPhoto}
                            bandIdentity={gameState?.identity}
                        />
                    </div>
                ));
            }
            if (scene === 'STAND_BATTLE') {
                const slots = [
                    { inst: InstrumentType.TUBA, u: activeUniform, inStands: true },
                    { inst: InstrumentType.TROMBONE, u: activeUniform, inStands: true },
                    { inst: InstrumentType.TENOR_CHEST, u: activeUniform, inStands: true },
                    { inst: InstrumentType.BASS, u: activeUniform, inStands: true },
                    { inst: InstrumentType.TRUMPET, u: activeUniform, inStands: true },
                ];
                return slots.map((s, idx) => (
                    <div key={idx} style={{ marginBottom: idx % 2 === 1 ? 10 : 0 }}>
                        <BandMemberVisual
                            instrument={s.inst}
                            uniform={s.u}
                            appearance={pickMemberAppearance(s.inst, idx)}
                            scale={performerScale * 0.92}
                            isPlaying={isPhoto || isPlayingThis}
                            noBounce={isPhoto}
                            inStands={true}
                            instrumentConfig={[InstrumentType.TENOR_CHEST, InstrumentType.BASS].includes(s.inst) ? drumDesign : brassDesign}
                            bandIdentity={gameState?.identity}
                        />
                    </div>
                ));
            }

            // FULL_BAND: Dramatic 50-yard line action wall led by Drum Major
            const slots = [
                { inst: InstrumentType.TUBA, u: activeUniform },
                { inst: InstrumentType.SNARE, u: activeUniform },
                { inst: InstrumentType.MACE, u: dmUniform },
                { inst: InstrumentType.TRUMPET, u: activeUniform },
                { inst: InstrumentType.MAJORETTE, u: majoretteUniform },
            ];
            return slots.map((s, idx) => (
                <div key={idx} style={{ marginBottom: idx === 2 ? 8 : 0 }}>
                    <BandMemberVisual
                        instrument={s.inst}
                        uniform={s.u}
                        appearance={pickMemberAppearance(s.inst, idx)}
                        scale={performerScale * (idx === 2 ? 1.04 : 0.95)}
                        isPlaying={isPhoto || isPlayingThis}
                        noBounce={isPhoto}
                        instrumentConfig={s.inst === InstrumentType.SNARE ? drumDesign : brassDesign}
                        maceConfig={maceDesign}
                        bandIdentity={gameState?.identity}
                    />
                </div>
            ));
        };

        return (
            <div
                onClick={isPhoto && !isLightbox ? () => setLightboxPost(post) : undefined}
                className={`w-full ${isLightbox ? 'h-96' : 'h-56'} bg-slate-950 relative overflow-hidden flex flex-col justify-end border border-white/15 rounded-lg mt-2.5 shadow-xl group ${isPhoto && !isLightbox ? 'cursor-zoom-in' : ''}`}
                style={backdropStyle}
            >
                {/* Stadium Spotlight Cones */}
                <div
                    className="absolute -top-10 left-1/4 w-44 h-64 opacity-25 pointer-events-none"
                    style={{
                        background: `linear-gradient(180deg, #ffffff 0%, transparent 90%)`,
                        transform: 'rotate(-16deg)',
                        filter: 'blur(8px)'
                    }}
                />
                <div
                    className="absolute -top-10 right-1/4 w-44 h-64 opacity-25 pointer-events-none"
                    style={{
                        background: `linear-gradient(180deg, ${primaryColor} 0%, transparent 90%)`,
                        transform: 'rotate(16deg)',
                        filter: 'blur(8px)'
                    }}
                />

                {/* Turf Yard Lines / Bleacher Tiers */}
                {scene === 'STAND_BATTLE' ? (
                    <div className="absolute bottom-0 inset-x-0 h-24 pointer-events-none opacity-45 flex flex-col justify-end">
                        <div className="h-6 bg-slate-700/70 border-t border-slate-500/50" />
                        <div className="h-6 bg-slate-800/80 border-t border-slate-600/50" />
                        <div className="h-6 bg-slate-900 border-t border-slate-700" />
                    </div>
                ) : (
                    <div
                        className="absolute bottom-0 inset-x-0 h-20 pointer-events-none opacity-40"
                        style={{
                            background: 'linear-gradient(180deg, #14532d 0%, #052e16 100%)',
                            backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 44px, rgba(255,255,255,0.45) 44px, rgba(255,255,255,0.45) 46px)',
                            transform: 'perspective(340px) rotateX(38deg)',
                            transformOrigin: 'bottom center'
                        }}
                    />
                )}

                {/* School/Band Watermark Tag on Stadium Jumbotron */}
                <div className="absolute top-2.5 left-3 right-3 z-20 flex items-center justify-between text-[10px] font-mono text-white/85 pointer-events-none">
                    <span className="bg-black/60 px-2 py-0.5 border border-white/15 tracking-wider">
                        {isPhoto ? 'RAW SIDELINE SHOT' : 'FIELD CAM REEL'}
                    </span>
                    {post.photoCredit && (
                        <span className="bg-black/60 px-2 py-0.5 text-amber-300">
                            {post.photoCredit}
                        </span>
                    )}
                </div>

                {/* Performers Action Row */}
                <div className="relative z-10 flex items-end justify-center gap-1 sm:gap-2 px-2 pb-6">
                    {renderPerformersForScene()}
                </div>

                {/* Measured Bottom Scrim + Typography Caption for Photos */}
                {isPhoto && (
                    <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-3.5 py-2.5 flex items-end justify-between pointer-events-none">
                        <div>
                            <div className="text-[10px] font-mono tracking-widest text-amber-300 uppercase">
                                {post.photoCaption || sectionTitle}
                            </div>
                            <div className="text-xs font-bold text-white">
                                {sectionTitle}
                            </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-300">50mm f/1.8</span>
                    </div>
                )}

                {/* Video Play Overlay */}
                {isVideo && (
                    <div
                        onClick={(e) => {
                            e.stopPropagation();
                            setActiveVideoId(isPlayingThis ? null : post.id);
                        }}
                        className={`absolute inset-0 flex flex-col items-center justify-between p-3 bg-black/40 z-20 cursor-pointer transition-colors ${isPlayingThis ? 'hover:bg-black/20' : 'hover:bg-black/30'}`}
                    >
                        <div className="w-full flex justify-end items-center">
                            <span className="bg-black/70 text-gray-200 text-[9px] font-mono px-1.5 py-0.5 rounded tabular-nums">
                                {isPlayingThis ? `${Math.round(videoProgress)}%` : '0:45'}
                            </span>
                        </div>

                        <button
                            type="button"
                            className="w-12 h-12 rounded-full bg-white/90 hover:bg-white flex items-center justify-center pl-1 shadow-2xl transition-transform transform group-hover:scale-110"
                        >
                            {isPlayingThis ? (
                                <span className="text-black font-black text-sm pr-1">⏸</span>
                            ) : (
                                <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[14px] border-l-black border-b-[8px] border-b-transparent"></div>
                            )}
                        </button>

                        <div className="w-full">
                            <div className="w-full h-1.5 bg-gray-700/80 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-red-500 transition-all duration-100"
                                    style={{ width: `${isPlayingThis ? videoProgress : 0}%` }}
                                ></div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    const renderPost = (post: MediaPost) => {
        const vibe = inferPostVibe(post);
        let labelTag: string | null = null;
        let labelColor = 'text-sky-400';
        if (vibe === 'FANFARE') {
            labelTag = post.featuredSection
                ? `${getSectionDisplayName(effectiveSectionNames, post.featuredSection).toUpperCase()} FANFARE`
                : 'SECTION FANFARE';
            labelColor = 'text-amber-300';
        } else if (vibe === 'GLAZE') {
            labelTag = 'FAN GLAZE';
            labelColor = 'text-emerald-400';
        } else if (vibe === 'HATER') {
            labelTag = 'SALTY HATER';
            labelColor = 'text-orange-400';
        } else if (post.type === 'NEWS') {
            labelTag = 'NEWS';
            labelColor = 'text-sky-400';
        } else if (post.type === 'RIVAL') {
            labelTag = 'RIVAL';
            labelColor = 'text-rose-400';
        }

        const comments = postCommentsMap[post.id] || [];
        const isCommentsOpen = commentsThreadId === post.id;
        const currentInput = commentInputMap[post.id] || '';

        const handleAddPostComment = (e?: React.FormEvent) => {
            if (e) e.preventDefault();
            if (!currentInput.trim()) return;
            const newComment = {
                id: `comm-${Date.now()}`,
                user: currentAuthor,
                handle: currentHandle,
                text: currentInput.trim(),
                time: "Just now",
                likes: 0
            };
            setPostCommentsMap(prev => ({
                ...prev,
                [post.id]: [...(prev[post.id] || []), newComment]
            }));
            setCommentInputMap(prev => ({ ...prev, [post.id]: '' }));
        };

        const handleSharePost = (p: MediaPost) => {
            const updated = media.map(m => m.id === p.id ? { ...m, shares: (m.shares || 0) + 1 } : m);
            updateAndSyncMedia(updated);
            notify(`Reposted ${p.handle}`);
        };

        return (
            <div key={post.id} className="bg-slate-800/95 p-4 border border-slate-700 rounded-lg mb-4 shadow-md">
                <div className="flex justify-between items-start mb-2">
                    <div
                        onClick={() => setSelectedProfile({
                            author: post.author,
                            handle: post.handle,
                            avatarColor: post.avatarColor,
                            bio: post.type === 'RIVAL'
                                ? 'Competitive marching program insider. We bring the heat to every stand battle.'
                                : vibe === 'HATER'
                                    ? 'Always complaining on band Twitter while secretly watching every halftime stream.'
                                    : vibe === 'GLAZE'
                                        ? 'Season ticket holder strictly for 5th quarter stand battles & section fanfares.'
                                        : (post.type === 'NEWS' ? 'Official marching conference press & photography updates.' : 'Passionate marching band supporter and sideline photographer.'),
                            followers: getDeterministicFollowers(post.handle || post.author),
                            role: post.type === 'RIVAL' ? 'Rival Program' : vibe === 'HATER' ? 'Critic / Hater' : vibe === 'GLAZE' ? 'Superfan' : (post.type === 'NEWS' ? 'Media Network' : 'Band Community')
                        })}
                        className="flex items-center gap-3 cursor-pointer group"
                    >
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shadow-sm border border-white/20 group-hover:scale-105 transition-transform"
                            style={{ backgroundColor: post.avatarColor || '#475569' }}
                        >
                            {post.author[0]}
                        </div>
                        <div>
                            <div className="font-bold text-sm flex flex-wrap items-center gap-2 group-hover:text-blue-400 transition-colors">
                                <span>{post.author}</span>
                                {labelTag && (
                                    <span className={`text-[10px] font-mono ${labelColor}`}>
                                        · {labelTag}
                                    </span>
                                )}
                            </div>
                            <div className="text-xs text-slate-400">{post.handle} · {post.timestamp}</div>
                        </div>
                    </div>
                </div>

                <p className="text-sm text-slate-100 mb-3 leading-relaxed">
                    {post.content}
                </p>

                {(post.mediaType === 'PHOTO' || post.mediaType === 'VIDEO') && renderVisualStage(post)}

                <div className="flex items-center justify-between text-xs text-slate-400 font-mono border-t border-slate-700/80 pt-3 mt-3 tabular-nums">
                    <div className="flex items-center gap-5">
                        <button
                            type="button"
                            onClick={() => handleLike(post.id)}
                            className={`flex items-center gap-1 transition-colors cursor-pointer ${
                                likedPosts[post.id] ? 'text-rose-400 font-bold' : 'hover:text-rose-400'
                            }`}
                        >
                            <span>{likedPosts[post.id] ? '❤️' : '🤍'}</span> <span>{post.likes}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleSharePost(post)}
                            className="flex items-center gap-1 cursor-pointer hover:text-sky-400 transition-colors"
                            title="Repost"
                        >
                            <span>🔁</span> <span>{post.shares || 0}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setCommentsThreadId(isCommentsOpen ? null : post.id)}
                            className={`cursor-pointer hover:text-sky-400 transition-colors flex items-center gap-1 font-sans ${isCommentsOpen ? 'text-sky-400 font-bold' : ''}`}
                        >
                            💬 <span>Comments ({comments.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setReplyingToId(replyingToId === post.id ? null : post.id)}
                            className={`cursor-pointer hover:text-amber-300 transition-colors font-sans ${replyingToId === post.id ? 'text-amber-300 font-bold' : ''}`}
                        >
                            ↩ Reply
                        </button>
                    </div>
                    {post.mediaType === 'PHOTO' && onSaveMoment && (
                        <button
                            type="button"
                            onClick={() => {
                                onSaveMoment({
                                    id: `mom-photo-${Date.now()}`,
                                    title: post.photoCaption || `${bandName} Action Shot`,
                                    date: 'Today',
                                    description: post.content,
                                    thumbnailColor: primaryColor
                                });
                                notify('Saved shot to Moments Gallery');
                            }}
                            className="text-[11px] font-sans font-bold text-amber-300 hover:underline cursor-pointer"
                        >
                            Save Photo
                        </button>
                    )}
                </div>

                {isCommentsOpen && (
                    <div className="mt-3 pt-3 border-t border-slate-700/80 bg-slate-900/60 p-3 rounded-lg">
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                            Comments ({comments.length})
                        </div>

                        <div className="space-y-2 mb-3">
                            {comments.map(c => (
                                <div key={c.id} className="bg-slate-800/80 p-2 rounded text-xs flex justify-between items-start">
                                    <div>
                                        <div className="flex items-center gap-1.5 font-bold text-blue-300 text-[11px]">
                                            <span>{c.user}</span>
                                            <span className="text-slate-500 font-normal">{c.handle} · {c.time}</span>
                                        </div>
                                        <div className="text-slate-200 mt-0.5">{c.text}</div>
                                    </div>
                                    <span className="text-[10px] text-slate-400 tabular-nums">🤍 {c.likes}</span>
                                </div>
                            ))}
                        </div>

                        <form onSubmit={handleAddPostComment} className="flex gap-2">
                            <input
                                type="text"
                                value={currentInput}
                                onChange={(e) => setCommentInputMap(prev => ({ ...prev, [post.id]: e.target.value }))}
                                placeholder="Write a comment..."
                                className="flex-grow bg-slate-950 border border-slate-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-400"
                            />
                            <button
                                type="submit"
                                disabled={!currentInput.trim()}
                                className={`px-3 py-1.5 rounded text-xs font-bold ${
                                    currentInput.trim() ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer' : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                }`}
                            >
                                Send
                            </button>
                        </form>
                    </div>
                )}

                {replyingToId === post.id && (
                    <div className="mt-3 pt-3 border-t border-slate-700/80">
                        <div className="text-[11px] text-slate-400 mb-1.5">
                            Replying to <span className="text-blue-400 font-bold">{post.handle}</span>
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Tweet your reply..."
                                className="flex-grow bg-slate-900 border border-slate-600 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-400"
                                autoFocus
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSendReply(post);
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => handleSendReply(post)}
                                disabled={!replyText.trim()}
                                className={`px-3 py-1.5 rounded text-xs font-bold ${
                                    replyText.trim() ? 'bg-blue-600 hover:bg-blue-500 text-white cursor-pointer' : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                                }`}
                            >
                                Reply
                            </button>
                        </div>
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="h-full bg-slate-900 text-white flex flex-col relative">
            <header className="flex items-center justify-between p-4 border-b border-slate-700 bg-slate-950 shadow-md z-10">
                <div className="flex items-center gap-3">
                    <span className="text-3xl">🐦</span>
                    <h1 className="text-2xl text-blue-400 font-black tracking-tight italic">InstaTweet</h1>
                </div>
                <Button onClick={onBack} variant="secondary" className="text-xs py-2 px-4">CLOSE</Button>
            </header>

            <div className="flex flex-grow overflow-hidden relative">
                {/* Sidebar Filters */}
                <div className="w-52 bg-slate-950 p-4 border-r border-slate-800 hidden md:block">
                    <h3 className="text-slate-400 text-xs font-bold mb-3 uppercase tracking-widest">Feed Channels</h3>
                    <div className="space-y-1.5">
                        {[
                            { id: 'ALL', label: '#all' },
                            { id: 'FANFARE', label: '#section-fanfares' },
                            { id: 'GLAZE', label: '#glaze' },
                            { id: 'HATERS', label: '#haters' },
                            { id: 'PHOTOS', label: '#photos' },
                            { id: 'NEWS', label: '#news' },
                            { id: 'SOCIAL', label: '#social' },
                            { id: 'RIVAL', label: '#rival' }
                        ].map(f => (
                            <button
                                key={f.id}
                                onClick={() => setFilter(f.id as any)}
                                className={`w-full text-left px-3 py-2 text-sm rounded transition-colors cursor-pointer ${filter === f.id ? 'bg-blue-700 text-white font-bold' : 'text-slate-400 hover:bg-slate-800'}`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    <div className="mt-6 p-3 bg-slate-900 rounded border border-slate-700">
                        <h4 className="text-amber-400 font-bold text-xs mb-2 uppercase">Sideline Photographers</h4>
                        <ul className="text-xs text-slate-400 space-y-1.5">
                            <li>@SidelineLensHBCU</li>
                            <li>@GridironCadence</li>
                            <li>@YardPressVisuals</li>
                            <li>@HalftimeFramez</li>
                        </ul>
                    </div>
                </div>

                {/* Main Feed Content */}
                <div className="flex-grow p-4 overflow-y-auto bg-slate-900">
                    <div className="max-w-xl mx-auto">
                        {/* Mobile Channel Strip */}
                        <div className="flex md:hidden gap-1.5 overflow-x-auto pb-3 mb-3 border-b border-slate-800">
                            {[
                                { id: 'ALL', label: '#all' },
                                { id: 'FANFARE', label: '#fanfare' },
                                { id: 'GLAZE', label: '#glaze' },
                                { id: 'HATERS', label: '#haters' },
                                { id: 'PHOTOS', label: '#photos' },
                                { id: 'RIVAL', label: '#rival' }
                            ].map(f => (
                                <button
                                    key={f.id}
                                    onClick={() => setFilter(f.id as any)}
                                    className={`px-2.5 py-1 text-xs rounded whitespace-nowrap cursor-pointer ${filter === f.id ? 'bg-blue-700 text-white font-bold' : 'bg-slate-800 text-slate-300'}`}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </div>
                        {/* Composer */}
                        <div className="bg-slate-800 p-4 rounded-lg mb-5 border border-slate-700 shadow-sm">
                            <div className="flex gap-3">
                                <div
                                    className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center font-bold text-black shrink-0"
                                    style={{ backgroundColor: currentAvatarColor }}
                                >
                                    {currentAuthor[0]}
                                </div>
                                <input
                                    type="text"
                                    placeholder={`Share an update from ${bandName}...`}
                                    className="bg-transparent w-full outline-none text-white placeholder-slate-500 text-sm"
                                    value={tweetText}
                                    onChange={(e) => setTweetText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handlePostTweet()}
                                />
                            </div>

                            {/* Action Photo Scene Picker */}
                            {showPhotoPicker && (
                                <div className="mt-3 pt-3 border-t border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                    {PHOTO_SCENE_CHOICES.map(opt => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => {
                                                setAttachPhotoScene(opt.id);
                                                setAttachVideo(false);
                                            }}
                                            className={`px-2 py-1.5 text-[11px] font-bold rounded border text-left transition-colors cursor-pointer ${
                                                attachPhotoScene === opt.id
                                                    ? 'bg-amber-500 text-black border-amber-300'
                                                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-700'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div className="flex flex-wrap justify-between items-center gap-2 mt-3 pt-2.5 border-t border-slate-700">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowPhotoPicker(prev => !prev)}
                                        className={`text-xs px-3 py-1.5 rounded-md font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                                            attachPhotoScene
                                                ? 'bg-amber-500 text-black border-amber-300'
                                                : 'bg-slate-700 text-slate-200 border-slate-600 hover:bg-slate-600'
                                        }`}
                                    >
                                        <span>📷</span>
                                        <span>{attachPhotoScene ? `Photo: ${PHOTO_SCENE_CHOICES.find(c => c.id === attachPhotoScene)?.label}` : 'Snap Band Photo'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAttachVideo(!attachVideo);
                                            setAttachPhotoScene(null);
                                            setShowPhotoPicker(false);
                                        }}
                                        className={`text-xs px-3 py-1.5 rounded-md font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                                            attachVideo
                                                ? 'bg-red-600 text-white border-red-400'
                                                : 'bg-slate-700 text-slate-200 border-slate-600 hover:bg-slate-600'
                                        }`}
                                    >
                                        <span>🎥</span> <span>{attachVideo ? 'Video Ready' : 'Clip'}</span>
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={handlePostTweet}
                                    disabled={!tweetText.trim() && !attachPhotoScene}
                                    className={`text-white text-xs font-bold px-4 py-1.5 rounded-md transition-all ${(tweetText.trim() || attachPhotoScene) ? 'bg-blue-600 hover:bg-blue-500 shadow-md cursor-pointer' : 'bg-blue-900/60 opacity-50 cursor-not-allowed'}`}
                                >
                                    Post
                                </button>
                            </div>
                        </div>

                        {filteredFeed.length === 0 ? (
                            <div className="text-center text-slate-500 py-20">
                                <div className="text-4xl mb-2">📭</div>
                                <p>No posts in this feed yet.</p>
                            </div>
                        ) : (
                            filteredFeed.map(renderPost)
                        )}

                        <div className="text-center py-8 text-slate-600 text-xs uppercase tracking-widest">
                            End of Feed
                        </div>
                    </div>
                </div>
            </div>

            {/* Action Photo Lightbox Modal */}
            {lightboxPost && (
                <div
                    className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
                    onClick={() => setLightboxPost(null)}
                >
                    <div
                        className="max-w-3xl w-full bg-slate-900 border border-slate-700 rounded-xl p-5 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <div className="text-sm font-bold text-white">{lightboxPost.author} <span className="text-slate-400 font-normal">{lightboxPost.handle}</span></div>
                                <div className="text-xs text-amber-300 font-mono">{lightboxPost.photoCaption || 'BAND ACTION SHOT'}</div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setLightboxPost(null)}
                                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                        {renderVisualStage(lightboxPost, true)}
                        <p className="text-sm text-slate-200 mt-4 leading-relaxed">{lightboxPost.content}</p>
                    </div>
                </div>
            )}

            {/* Author Profile Modal */}
            {selectedProfile && (
                <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-blue-500/80 rounded-xl max-w-sm w-full p-6 text-white shadow-2xl relative">
                        <button
                            onClick={() => setSelectedProfile(null)}
                            className="absolute top-4 right-4 text-slate-400 hover:text-white font-bold text-sm cursor-pointer"
                        >
                            ✕
                        </button>

                        <div className="flex items-center gap-4 mb-4">
                            <div
                                className="w-14 h-14 rounded-full flex items-center justify-center font-black text-2xl text-white border border-white/20"
                                style={{ backgroundColor: selectedProfile.avatarColor || '#3b82f6' }}
                            >
                                {selectedProfile.author[0]}
                            </div>
                            <div>
                                <h3 className="font-black text-lg text-white leading-tight">{selectedProfile.author}</h3>
                                <div className="text-xs text-blue-400 font-mono">{selectedProfile.handle}</div>
                                <div className="text-[11px] text-amber-300 font-bold mt-0.5">{selectedProfile.role}</div>
                            </div>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed mb-4 bg-black/30 p-3 rounded-lg border border-slate-800">
                            {selectedProfile.bio}
                        </p>

                        <div className="flex justify-between items-center text-xs font-mono text-slate-400 border-t border-slate-800 pt-3 tabular-nums">
                            <div><strong className="text-white">{selectedProfile.followers.toLocaleString()}</strong> Followers</div>
                            <div><strong className="text-white">340</strong> Following</div>
                        </div>

                        <Button
                            onClick={() => setSelectedProfile(null)}
                            className="w-full mt-5 !text-xs !py-2 !bg-blue-600 hover:!bg-blue-500 !font-bold"
                        >
                            CLOSE PROFILE
                        </Button>
                    </div>
                </div>
            )}

            {/* Share Notification Toast */}
            {shareToast && (
                <div className="fixed bottom-6 right-6 bg-blue-600 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow-2xl border border-blue-400 z-50">
                    {shareToast}
                </div>
            )}
        </div>
    );
};