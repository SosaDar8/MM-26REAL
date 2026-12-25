import { MediaPost, PhotoScene, SectionKey } from '../types';

const FAN_HANDLES = ['@band_geek99', '@marching_life', '@drumline_king', '@brass_fanatic', '@halftime_hero', '@stadium_eats', '@YardGlazerHQ', '@Section108RowA'];
const GLAZER_HANDLES = ['@CertifiedGlazer', '@BandStanCentral', '@5thQuarterStan', '@TubaGlazeFC', '@GoldenHornClub', '@BleacherMVP'];
const HATER_HANDLES = ['@SaltySec210', '@HaterCheckIn', '@MuteTheBrass', '@StillNotImpressed', '@OverratedTracker', '@BitterRivalFan'];
const RIVAL_HANDLES = ['@rival_tracker', '@band_destroyer', '@real_music_only', '@hater_central'];
const NEWS_HANDLES = ['@BandInsider', '@MarchingDaily', '@LocalSports', '@TheScoreboard', '@SectionSpotlightTV'];
const PHOTOGRAPHER_CREDITS = ['@SidelineLensHBCU', '@YardPressVisuals', '@HalftimeFramez', '@GridironCadence', '@FifthQuarterShot'];

const TUFF_PHOTO_TEMPLATES: Array<{
    scene: PhotoScene;
    section: SectionKey;
    caption: string;
    filter: NonNullable<MediaPost['photoFilter']>;
    postText: string;
    author: string;
    handle: string;
}> = [
    {
        scene: 'FULL_BAND',
        section: 'DRUM_MAJOR',
        caption: 'FULL ENSEMBLE · 50-YARD LINE',
        filter: 'STADIUM_LIGHTS',
        postText: '{bandName} marching onto the turf under stadium floodlights. Look at that spacing and posture — straight cinema 📸🔥',
        author: 'Sideline Lens Collective',
        handle: '@SidelineLensHBCU'
    },
    {
        scene: 'DRUMLINE',
        section: 'DRUMLINE',
        caption: 'THE HEAVY BATTERY · CRANK MODE',
        filter: 'GRITTY_NOIR',
        postText: 'Caught {bandName} drumline locked in during pre-game warmup. Stick heights clean, custom slings & tape gleaming 🥁📸',
        author: 'Battery Flicks',
        handle: '@GridironCadence'
    },
    {
        scene: 'TRUMPET',
        section: 'TRUMPET',
        caption: 'HIGH BRASS · BELLS UP',
        filter: 'GOLD_HOUR',
        postText: '{bandName} trumpet line aiming horns straight for the upper deck!! Tuffest section shot of the weekend 🎺⚡️',
        author: 'Brass Cam',
        handle: '@brass_fanatic'
    },
    {
        scene: 'TROMBONES',
        section: 'TROMBONE',
        caption: 'SLIDE ARTILLERY · LOW-MID ROAR',
        filter: 'GOLD_HOUR',
        postText: 'Extension synchronization on 1000!! {bandName} trombone row carving holes in the stadium air 📸🔥',
        author: 'Slide Angle Media',
        handle: '@YardPressVisuals'
    },
    {
        scene: 'TUBA',
        section: 'TUBA',
        caption: 'SOUSAPHONE WALL · LOW END POWER',
        filter: 'STADIUM_LIGHTS',
        postText: 'Nobody walks through campus heavier than {bandName} tubas in the stands. Pure low-brass thunder caught on 70-200mm lens 📸🔥',
        author: 'Yard Press Photo',
        handle: '@YardPressVisuals'
    },
    {
        scene: 'WOODWINDS',
        section: 'WOODWINDS',
        caption: 'PRECISION REEDS · HIGH REGISTER',
        filter: 'STADIUM_LIGHTS',
        postText: 'Flutes, piccolos & saxes of {bandName} running 16th-note flourishes without breaking a sweat 🪈📸',
        author: 'Halftime Framez',
        handle: '@HalftimeFramez'
    },
    {
        scene: 'MAJORETTES',
        section: 'MAJORETTES',
        caption: 'SPOTLIGHT · SHOWTIME AUXILIARY',
        filter: 'FIFTH_QUARTER',
        postText: '{bandName} majorettes & guard owned midfield tonight. Timing, extensions, and aura off the charts ✨📸',
        author: 'Halftime Framez',
        handle: '@HalftimeFramez'
    },
    {
        scene: 'STAND_BATTLE',
        section: 'BRASS',
        caption: '5TH QUARTER · BLEACHER SHOWDOWN',
        filter: 'FIFTH_QUARTER',
        postText: 'Stadium empty? Never when {bandName} is in the stands for the 5th Quarter. Still shaking hours later 📸🏆',
        author: 'Fifth Quarter Shot',
        handle: '@FifthQuarterShot'
    }
];

const SECTION_FANFARE_TEMPLATES: Array<{
    section: SectionKey;
    photoScene: PhotoScene;
    caption: string;
    author: string;
    handle: string;
    avatarColor: string;
    texts: string[];
}> = [
    {
        section: 'SNARE',
        photoScene: 'DRUMLINE',
        caption: 'SNARELINE FANFARE · RAZOR CLEAN',
        author: 'Battery Fanfare Network',
        handle: '@SectionSpotlightTV',
        avatarColor: '#f59e0b',
        texts: [
            "SECTION FANFARE 🥁🚨: Can we talk about {bandName}'s snareline?! Every rimshot snapped like thunder and stick heights were millimeter-identical!",
            "SNARE FANFARE 🥢🔥: Just dropped close-up mic audio of {bandName}'s center snare section — zero dirt, pure Kevlar snap!"
        ]
    },
    {
        section: 'TENOR',
        photoScene: 'DRUMLINE',
        caption: 'TENOR LINE FANFARE · AROUND THE WORLD',
        author: 'Quad & Chest Tenor Hub',
        handle: '@drumline_king',
        avatarColor: '#8b5cf6',
        texts: [
            "SECTION FANFARE 🥁⚡️: {bandName}'s tenors swept across the shells so clean the front row stood up mid-cadence!!",
            "TENOR FANFARE 🚨: Whether it's sweeps or chest tenor groove, {bandName}'s tenor section might be #1 in the conference!"
        ]
    },
    {
        section: 'TRUMPET',
        photoScene: 'TRUMPET',
        caption: 'TRUMPET FANFARE · SCREAMER ALERT',
        author: 'Brass Fanfare Weekly',
        handle: '@brass_fanatic',
        avatarColor: '#eab308',
        texts: [
            "TRUMPET SECTION FANFARE 🎺🔥: When {bandName}'s high brass hit that double-C fanfare on 3rd down, my phone microphone literally clipped!!",
            "HIGH BRASS FANFARE 👑🎺: Give {bandName}'s trumpet section an official noise ordinance plaque tonight!"
        ]
    },
    {
        section: 'TROMBONE',
        photoScene: 'TROMBONES',
        caption: 'TROMBONE FANFARE · SLIDE POWER',
        author: 'Low-Mid Brass Wire',
        handle: '@SlideNationHQ',
        avatarColor: '#ea580c',
        texts: [
            "TROMBONE FANFARE 📯🔥: The grit on {bandName}'s trombone choir during that fanfare intro shook the upper bleachers!!",
            "SECTION FANFARE 📯: {bandName} trombones doing synchronized horn flashes mid-blast had the whole stadium going crazy!"
        ]
    },
    {
        section: 'TUBA',
        photoScene: 'TUBA',
        caption: 'SOUSAPHONE FANFARE · STADIUM QUAKE',
        author: 'Low Brass Authority',
        handle: '@SousaSeismic',
        avatarColor: '#0284c7',
        texts: [
            "SOUSA SECTION FANFARE 🚨📯: {bandName}'s tuba wall just registered a 3.4 magnitude tremor on the 50-yard line!! Unreal low-end tone.",
            "TUBA FANFARE 🏆: Nobody walks in harder or holds a heavier chord floor than {bandName}'s sousaphone section right now!"
        ]
    },
    {
        section: 'WOODWINDS',
        photoScene: 'WOODWINDS',
        caption: 'WOODWIND FANFARE · CRYSTAL RUNS',
        author: 'Symphonic Yard Dispatch',
        handle: '@WoodwindDaily',
        avatarColor: '#10b981',
        texts: [
            "WOODWIND FANFARE 🪈✨: Shoutout {bandName}'s flutes, piccolos, clarinets & saxes cutting RIGHT over full brass with crystal runs!",
            "SECTION FANFARE 🎷🪈: Usually reeds get buried outside — not {bandName}'s woodwinds, those high runs sparkled across the stadium!"
        ]
    },
    {
        section: 'MAJORETTES',
        photoScene: 'MAJORETTES',
        caption: 'MAJORETTE FANFARE · PURE SHOWTIME',
        author: 'Fifth Quarter Dance Cam',
        handle: '@HalftimeFramez',
        avatarColor: '#ec4899',
        texts: [
            "MAJORETTE FANFARE 💃👑: Every kickline and drop from {bandName}'s dance line hit ON THE DOT of the snare rimshot!!",
            "AUXILIARY FANFARE ✨🔥: Crowd popped louder for {bandName}'s majorettes than the football team's touchdown!"
        ]
    },
    {
        section: 'GUARD',
        photoScene: 'GUARD',
        caption: 'COLOR GUARD FANFARE · SKY HIGH TOSSES',
        author: 'Visual Pageantry Feed',
        handle: '@GuardVisualsHQ',
        avatarColor: '#a855f7',
        texts: [
            "COLOR GUARD FANFARE 🚩✨: {bandName}'s silks painted the stadium night sky — simultaneous triple-toss catches with zero drops!",
            "GUARD FANFARE 🚩🔥: The color contrast with {bandName}'s uniforms tonight was an instant classic visual!"
        ]
    },
    {
        section: 'DRUM_MAJOR',
        photoScene: 'FULL_BAND',
        caption: 'DRUM MAJOR FANFARE · COMMAND PRESENCE',
        author: 'Podium & Mace Digest',
        handle: '@MaceAndStride',
        avatarColor: '#facc15',
        texts: [
            "DRUM MAJOR FANFARE 🪄👑: That tunnel walkout backbend and whistle cutoff by {bandName}'s Drum Major sent chills down the press box!",
            "COMMAND FANFARE 🪄: Look at {bandName}'s Drum Major owning the ladder — whole 100-piece wall moves on one wrist flick!"
        ]
    }
];

const GLAZE_TEMPLATES: Array<{
    author: string;
    handle: string;
    avatarColor: string;
    section?: SectionKey;
    text: string;
}> = [
    {
        author: 'DayOne Band Stan',
        handle: '@CertifiedGlazer',
        avatarColor: '#eab308',
        text: "I'm officially retiring from comparing bands — {bandName} is generational. Hang every jersey and shako from tonight in the Hall of Fame 😭👑🔥"
    },
    {
        author: 'Section 108 Believer',
        handle: '@5thQuarterStan',
        avatarColor: '#22c55e',
        section: 'TUBA',
        text: "Zero exaggeration: I paid $40 for football tickets just to stand behind {bandName}'s tuba section for 12 minutes. Life changed. 😭🙏📯"
    },
    {
        author: 'Pure Aura Observer',
        handle: '@BandStanCentral',
        avatarColor: '#3b82f6',
        section: 'DRUMLINE',
        text: "Give {bandName}'s drumline a Grammy, an Emmy, and key to the city TONIGHT!! Best hands I've witnessed in a decade 🥁🏆"
    },
    {
        author: 'Trumpet Stan Club',
        handle: '@GoldenHornClub',
        avatarColor: '#f59e0b',
        section: 'TRUMPET',
        text: "That {bandName} brass swell should be taught in college music theory classes. Straight chills from kickoff to the bus ride home 🎺✨😭"
    },
    {
        author: 'Stadium Glazer #1',
        handle: '@BleacherMVP',
        avatarColor: '#ec4899',
        section: 'MAJORETTES',
        text: "Nobody touches {bandName}'s aura right now. Cleanest uniforms, cleanest drill, loudest stands. Undisputed champs in my book 🏆👑"
    },
    {
        author: 'Rewind Button Broken',
        handle: '@TubaGlazeFC',
        avatarColor: '#06b6d4',
        text: "I have replayed {bandName}'s halftime break 38 times since walking to the parking lot. Might honestly move to campus just for Fridays 😭🔥"
    }
];

const HATER_CUZ_GOOD_TEMPLATES: Array<{
    author: string;
    handle: string;
    avatarColor: string;
    section?: SectionKey;
    text: string;
}> = [
    {
        author: 'Salty Spectator',
        handle: '@SaltySec210',
        avatarColor: '#f97316',
        text: "Okay we get it {bandName} won again 😭 why y'all gotta blast every stadium speaker into orbit?? Let another band breathe for once 🙄💀"
    },
    {
        author: 'Mute Button Needed',
        handle: '@MuteTheBrass',
        avatarColor: '#ef4444',
        section: 'TRUMPET',
        text: "Unpopular opinion: {bandName}'s trumpet section isn't even fair anymore, they're just flexing high notes at this point to embarrass folks 😒🎺"
    },
    {
        author: 'Conspiracy Band Fan',
        handle: '@HaterCheckIn',
        avatarColor: '#dc2626',
        text: "Judges definitely slipping {bandName} extra points under the table because ain't no way a halftime line stays THAT tight in the 4th quarter 🙄🗑️"
    },
    {
        author: 'Tired Timeline',
        handle: '@OverratedTracker',
        avatarColor: '#991b1b',
        section: 'DRUMLINE',
        text: "If I see one more glaze clip of {bandName}'s drumline cadence on my timeline I'm deleting this app 💀 (ok the snare break was clean whatever 😒)"
    },
    {
        author: 'Visiting Bleachers',
        handle: '@StillNotImpressed',
        avatarColor: '#b91c1c',
        section: 'TUBA',
        text: "Why do {bandName}'s tubas feel the need to rattle people's nachos out of their hands every single game?! Doing way too much just cuz y'all #1 🙄📯"
    },
    {
        author: 'Jealous Rival Alum',
        handle: '@BitterRivalFan',
        avatarColor: '#ea580c',
        text: "{bandName} fans glazin like they invented marching band... cool you got trophies and clean lines, try being humble once 😭🥱"
    }
];

const POSITIVE_TEMPLATES = [
    "Okay, that halftime show just CHANGED MY LIFE. 🔥 #marchingfrenzy",
    "Did y'all see that formation?! Cleanest lines I've seen all season.",
    "The drumline is absolutely eating today. NO CRUMBS. 🥁",
    "Respect to {bandName}, they really brought the energy tonight.",
    "My ears are ringing but my soul is happy. What a sound!",
    "That trumpet solo... I have chills. Literal chills.",
    "UNDEFEATED aura coming from the band section right now.",
    "{bandName} > everyone else. Don't @ me."
];

const NEGATIVE_TEMPLATES = [
    "Someone tell {bandName} to practice more... that was rough. 😬",
    "Lines looking like spaghetti out there. Fix the spacing!",
    "Imagine paying for a ticket to see THAT performance. Yikes.",
    "The trumpet section is fighting for their lives right now.",
    "Low energy. Boring visuals. We deserve better.",
    "Did they even rehearse? #messy",
    "{bandName} falling off? Hate to see it.",
    "Rival band definitely cleared them today. Not even close."
];

const GAME_REACTION_WIN = [
    "Good job {bandName}! Helped us secure the W!",
    "The energy from the band definitely pushed the team to win.",
    "Man, if the band didn't play that defense chant, we might have lost!",
    "Great game, great music. Perfect night."
];

const GAME_REACTION_LOSS = [
    "Man we woulda won if the {mascot} hadn't fumbled that play...",
    "At least the band sounded good, even if the team lost.",
    "Tough loss today. Band tried to hype them up but no luck.",
    "Team played like trash. Band was okay I guess."
];

const RIVAL_TRASH_TALK = [
    "Saw a clip of {bandName}'s halftime show drill... that set 14 spacing looked like an accidental QR code 💀 #CleanItUp",
    "Did y'all see our field show drill today? We literally marched an arrow pointing at {bandName}'s empty trophy case 🥱",
    "We just dropped our 5th Quarter battle cadence on MeTube. If {bandName} wants to borrow our charts, link is in bio 😂🥁",
    "Heard {bandName}'s tubas tried to match our low brass volume. Hope their embouchures have good health insurance 🎺💀",
    "Friendly reminder to {bandName}: waving your drum major mace faster doesn't magically fix a dragging 116 BPM tempo ☕️",
    "Cute song choice in {bandName}'s halftime show... our junior varsity band played that three seasons ago though.",
    "Did anyone else catch our band playing {bandName}'s fight song in minor key during 3rd down? Maximum shade 😭",
    "Subliminal message in our field show drill charts today: look closely at the 50-yard line, {bandName} 👀",
    "To {bandName}: you can buy all the flashy uniform accessories you want, but tone quality isn't sold in stores.",
    "Watching {bandName}'s MeTube replay... the piccolo section was fighting for their lives on that high run 💀",
    "Our director told us not to look at {bandName}'s drill sheets because bad marching habits are contagious 😭",
    "{rivalName} Band > {bandName}. The stadium decibel meter spoke for itself tonight. 🥱",
    "Leaving {bandName} on read so their director has more time to fix their trumpet intonation before Saturday."
];

const NEWS_TEMPLATES_WIN = [
    "BREAKING: {bandName} stuns the crowd with an electric performance!",
    "Crowd meter hits 100% as {bandName} dominates halftime.",
    "Is this the best band in the conference? {bandName} makes a strong case.",
    "Local Legends: {bandName} secures another massive victory."
];

const fillPlaceholders = (text: string, bandName: string, mascot: string = 'Team', rivalName: string = 'Rival') =>
    text
        .replace(/\{bandName\}/g, bandName || 'Our Band')
        .replace(/\{mascot\}/g, mascot || 'Team')
        .replace(/\{rivalName\}/g, rivalName || 'Rival');

export const generateSectionFanfarePost = (
    bandName: string,
    forcedSection?: SectionKey,
    preferredMediaType?: 'PHOTO' | 'VIDEO'
): MediaPost => {
    const pool = forcedSection
        ? SECTION_FANFARE_TEMPLATES.filter(t => t.section === forcedSection)
        : SECTION_FANFARE_TEMPLATES;
    const pick = (pool.length > 0 ? pool : SECTION_FANFARE_TEMPLATES)[
        Math.floor(Math.random() * (pool.length > 0 ? pool.length : SECTION_FANFARE_TEMPLATES.length))
    ];
    const line = pick.texts[Math.floor(Math.random() * pick.texts.length)];
    const mediaType = preferredMediaType || (Math.random() > 0.45 ? 'VIDEO' : 'PHOTO');
    const photoCredit = PHOTOGRAPHER_CREDITS[Math.floor(Math.random() * PHOTOGRAPHER_CREDITS.length)];

    return {
        id: `post-fanfare-${Date.now()}-${Math.random()}`,
        author: pick.author,
        handle: pick.handle,
        content: fillPlaceholders(line, bandName),
        likes: Math.floor(Math.random() * 2800) + 650,
        shares: Math.floor(Math.random() * 640) + 120,
        timestamp: 'Just now',
        type: 'FAN_REACTION',
        mediaVibe: 'FANFARE',
        featuredSection: pick.section,
        mediaType,
        photoScene: pick.photoScene,
        photoCaption: pick.caption,
        photoFilter: mediaType === 'PHOTO' ? 'STADIUM_LIGHTS' : 'FIFTH_QUARTER',
        photoCredit,
        visualStyle: mediaType === 'VIDEO' ? 'bg-amber-950' : undefined,
        sentiment: 'POSITIVE',
        avatarColor: pick.avatarColor
    };
};

export const generateGlazePost = (bandName: string): MediaPost => {
    const pick = GLAZE_TEMPLATES[Math.floor(Math.random() * GLAZE_TEMPLATES.length)];
    return {
        id: `post-glaze-${Date.now()}-${Math.random()}`,
        author: pick.author,
        handle: pick.handle,
        content: fillPlaceholders(pick.text, bandName),
        likes: Math.floor(Math.random() * 3200) + 800,
        shares: Math.floor(Math.random() * 720) + 180,
        timestamp: 'Just now',
        type: 'FAN_REACTION',
        mediaVibe: 'GLAZE',
        featuredSection: pick.section,
        sentiment: 'POSITIVE',
        avatarColor: pick.avatarColor
    };
};

export const generateHaterBecauseGoodPost = (bandName: string, rivalName?: string): MediaPost => {
    const pick = HATER_CUZ_GOOD_TEMPLATES[Math.floor(Math.random() * HATER_CUZ_GOOD_TEMPLATES.length)];
    return {
        id: `post-hater-${Date.now()}-${Math.random()}`,
        author: pick.author,
        handle: pick.handle,
        content: fillPlaceholders(pick.text, bandName, 'Team', rivalName || 'Rival'),
        likes: Math.floor(Math.random() * 620) + 95,
        shares: Math.floor(Math.random() * 140) + 25,
        timestamp: 'Just now',
        type: 'SOCIAL',
        mediaVibe: 'HATER',
        featuredSection: pick.section,
        sentiment: 'NEGATIVE',
        avatarColor: pick.avatarColor
    };
};

export const generatePost = (
    bandName: string,
    rivalName: string | undefined,
    type: 'WIN' | 'LOSS' | 'HYPE' | 'TRASH',
    score?: number,
    mascot: string = "Team"
): MediaPost => {
    let content = "";
    let author = "";
    let handle = "";
    let postType: MediaPost['type'] = 'SOCIAL';
    let sentiment: MediaPost['sentiment'] = 'NEUTRAL';
    let mediaVibe: MediaPost['mediaVibe'] = undefined;
    let featuredSection: SectionKey | undefined = undefined;
    let likes = 0;
    let shares = 0;
    let avatarColor = '#cccccc';

    const timestamp = "Just now";
    let mediaType: MediaPost['mediaType'] = undefined;
    let visualStyle: string | undefined = undefined;

    // Roll for dedicated Section Fanfare, Glaze, or Salty Hater post when winning / hyped
    const vibeRoll = Math.random();
    if (type === 'WIN' || type === 'HYPE') {
        if (vibeRoll < 0.28) {
            return generateSectionFanfarePost(bandName);
        }
        if (vibeRoll < 0.48) {
            return generateGlazePost(bandName);
        }
        if (vibeRoll < 0.66) {
            return generateHaterBecauseGoodPost(bandName, rivalName);
        }
    }

    const mediaRoll = Math.random();
    if (mediaRoll < 0.45 && type !== 'TRASH' && type !== 'LOSS') {
        mediaType = 'PHOTO';
    } else if (mediaRoll < 0.7) {
        mediaType = 'VIDEO';
        const styles = ['bg-red-950', 'bg-blue-950', 'bg-purple-950', 'bg-emerald-950', 'bg-amber-950'];
        visualStyle = styles[Math.floor(Math.random() * styles.length)];
    }

    if (mediaType === 'PHOTO') {
        const pick = TUFF_PHOTO_TEMPLATES[Math.floor(Math.random() * TUFF_PHOTO_TEMPLATES.length)];
        const photoScene = pick.scene;
        const photoCaption = pick.caption;
        const photoFilter = pick.filter;
        const photoCredit = PHOTOGRAPHER_CREDITS[Math.floor(Math.random() * PHOTOGRAPHER_CREDITS.length)];
        content = fillPlaceholders(pick.postText, bandName, mascot, rivalName);
        author = pick.author;
        handle = pick.handle;
        postType = type === 'WIN' ? (Math.random() > 0.5 ? 'NEWS' : 'FAN_REACTION') : 'SOCIAL';
        mediaVibe = 'FANFARE';
        featuredSection = pick.section;
        sentiment = 'POSITIVE';
        likes = Math.floor(Math.random() * 2400) + 450;
        shares = Math.floor(Math.random() * 520) + 60;
        avatarColor = postType === 'NEWS' ? '#3b82f6' : '#f59e0b';

        return {
            id: `post-${Date.now()}-${Math.random()}`,
            author,
            handle,
            content,
            likes,
            shares,
            timestamp,
            type: postType,
            mediaVibe,
            featuredSection,
            mediaType: 'PHOTO',
            photoScene,
            photoCaption,
            photoFilter,
            photoCredit,
            sentiment,
            avatarColor
        };
    }

    switch (type) {
        case 'WIN':
            if (Math.random() > 0.5) {
                content = GAME_REACTION_WIN[Math.floor(Math.random() * GAME_REACTION_WIN.length)]
                    .replace("{bandName}", bandName)
                    .replace("{mascot}", mascot);
                if (mediaType === 'VIDEO') content += " 🎥 [Attached Highlight Video]";
                author = "SuperFan " + Math.floor(Math.random() * 100);
                handle = FAN_HANDLES[Math.floor(Math.random() * FAN_HANDLES.length)];
                postType = 'FAN_REACTION';
                mediaVibe = 'GLAZE';
                sentiment = 'POSITIVE';
                likes = Math.floor(Math.random() * 500) + 100;
                avatarColor = '#22c55e';
            } else if (Math.random() > 0.3) {
                content = NEWS_TEMPLATES_WIN[Math.floor(Math.random() * NEWS_TEMPLATES_WIN.length)].replace("{bandName}", bandName);
                if (mediaType === 'VIDEO') content += " 📹 [Full Show Replay Clip]";
                author = "Band News Network";
                handle = NEWS_HANDLES[Math.floor(Math.random() * NEWS_HANDLES.length)];
                postType = 'NEWS';
                mediaVibe = 'NEWS';
                sentiment = 'POSITIVE';
                likes = Math.floor(Math.random() * 2000) + 500;
                shares = Math.floor(Math.random() * 500);
                avatarColor = '#3b82f6';
            } else {
                content = POSITIVE_TEMPLATES[Math.floor(Math.random() * POSITIVE_TEMPLATES.length)].replace("{bandName}", bandName);
                if (mediaType === 'VIDEO') content += " 🎬 [Stadium Clip]";
                author = "Band Geek";
                handle = GLAZER_HANDLES[0];
                mediaVibe = 'GLAZE';
                sentiment = 'POSITIVE';
                likes = 320;
                avatarColor = '#eab308';
            }
            break;

        case 'LOSS':
            if (Math.random() > 0.5) {
                content = GAME_REACTION_LOSS[Math.floor(Math.random() * GAME_REACTION_LOSS.length)]
                    .replace("{bandName}", bandName)
                    .replace("{mascot}", mascot);
                author = "Disappointed Fan";
                handle = FAN_HANDLES[Math.floor(Math.random() * FAN_HANDLES.length)];
                postType = 'FAN_REACTION';
                mediaVibe = 'HATER';
                sentiment = 'NEGATIVE';
                likes = Math.floor(Math.random() * 100) + 10;
                avatarColor = '#f97316';
            } else {
                content = NEGATIVE_TEMPLATES[Math.floor(Math.random() * NEGATIVE_TEMPLATES.length)].replace("{bandName}", bandName);
                author = "Critic";
                handle = HATER_HANDLES[0];
                mediaVibe = 'HATER';
                sentiment = 'NEGATIVE';
                likes = 40;
                avatarColor = '#ef4444';
            }
            break;

        case 'TRASH':
            content = RIVAL_TRASH_TALK[Math.floor(Math.random() * RIVAL_TRASH_TALK.length)]
                .replace("{bandName}", bandName)
                .replace("{rivalName}", rivalName || "Rival");
            if (mediaType === 'VIDEO') content += " 🎥 [Rival Drill Leak]";
            author = Math.random() > 0.5 ? `${rivalName || "Rival"} Band Director` : `${rivalName || "Rival"} Official`;
            handle = Math.random() > 0.5 ? `@Director_${(rivalName || "Rival").replace(/\s+/g, '')}` : RIVAL_HANDLES[Math.floor(Math.random() * RIVAL_HANDLES.length)];
            postType = 'RIVAL';
            mediaVibe = 'RIVAL';
            sentiment = 'NEGATIVE';
            likes = Math.floor(Math.random() * 450) + 50;
            avatarColor = '#ef4444';
            break;

        case 'HYPE':
            content = `Can't wait to see ${bandName} take the field! #gameday`;
            if (mediaType === 'VIDEO') content = `WARMUP VIDEO 🎺: ${bandName} brass section warming up before step-off! Sounding incredible 🔥`;
            author = "Band Mom";
            handle = "@proud_mom_42";
            postType = 'SOCIAL';
            mediaVibe = 'FANFARE';
            featuredSection = 'BRASS';
            sentiment = 'POSITIVE';
            likes = 240;
            avatarColor = '#eab308';
            break;
    }

    return {
        id: `post-${Date.now()}-${Math.random()}`,
        author,
        handle,
        content,
        likes,
        shares,
        timestamp,
        type: postType,
        mediaVibe,
        featuredSection,
        mediaType,
        visualStyle,
        sentiment,
        avatarColor
    };
};

export const generateBatchPosts = (
    count: number,
    bandName: string,
    rivalName: string | undefined,
    result: 'WIN' | 'LOSS' | 'HYPE',
    mascot?: string
): MediaPost[] => {
    const posts: MediaPost[] = [];

    // Guarantee each social media wave delivers section fanfare, extreme glaze, and jealous haters
    if (count >= 3 && (result === 'WIN' || result === 'HYPE')) {
        posts.push(generateSectionFanfarePost(bandName));
        posts.push(generateGlazePost(bandName));
        posts.push(generateHaterBecauseGoodPost(bandName, rivalName));
    }

    while (posts.length < count) {
        const type = result === 'HYPE'
            ? (Math.random() > 0.5 ? 'HYPE' : 'TRASH')
            : result;
        posts.push(generatePost(bandName, rivalName, type as any, undefined, mascot));
    }
    return posts;
};
