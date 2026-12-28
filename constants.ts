
import { BandMember, InstrumentType, BandStyle, DirectorTrait, Uniform, DirectorOutfit, Appearance, Settings, ScheduleEvent, EventType, Drill, Quest, Achievement, MusicTrack, MediaPost, Moment, School, PhoneSettings, ShopItem, InstrumentDesign, SequencerTrack, MaceDesign, Job, Advisor, CampusLocation, BandIdentity, BattleMove, StaffMember, DrumTuningSettings, SnareTuningType, TenorTuningType, BassTuningType, SectionKey, SectionNamesMap, PcWallpaperConfig } from './types';
import { getCustomTrackSequence } from './services/musicSequencer';

// Names
export const RECRUIT_NAMES = ["Marcus", "Andre", "Tasha", "Xavier", "Isabella", "Dante", "Jasmine", "Malik", "Elena", "Julian", "Fatima", "Quincy", "Nia", "Soren", "Yuki", "Leo", "Maya", "Silas", "Tara", "DeAndre", "Keisha", "Tyrone", "Aaliyah", "Jamal", "Shanice", "Terrell", "Ebony", "Kobe", "Jalen", "Imani"];
export const RECRUIT_SURNAMES = ["Williams", "Chen", "Garcia", "Brown", "Kim", "O'Connor", "Miller", "Rossi", "Patel", "Nkosi", "Jackson", "Lee", "Santiago", "Wong", "Baker", "Murphy", "Zheng", "Silva", "Washington", "Jefferson", "Banks", "Rivers", "Jones", "Davis", "Robinson"];
export const RIVAL_DIRECTOR_NAMES = ["Director Vile", "Dr. Nemesis", "Prof. Chaos", "The Maestro", "Director Cruel", "Bandmaster Bane", "Chief Rival"];

// Game Info
export const GAME_NAME = "March Madness '26";
export const GAME_VERSION = "v2.0.0-HACKER";
export const INITIAL_FUNDS = 5000;
export const INITIAL_FANS = 100;
export const GRID_SIZE = 16;
export const REBRAND_COST = 1000;

export const SPLASH_TEXTS = [
    "Tip: Practice makes perfect! (And boosts stats)",
    "Tip: Don't forget to buy new uniforms in the Booker Store.",
    "Did you know? The Konami Code unlocks Career Mode! (Up, Up, Down, Down, Left, Right, Left, Right, B, A)",
    "Woodwinds? I think you mean 'visual ensemble'.",
    "One more time... means at least five more times.",
    "If you're early, you're on time. If you're on time, you're late.",
    "Tip: Hacker mode is for cheaters... but it's fun!",
    "Water breaks are a privilege, not a right.",
    "Tip: Keep your fans happy to unlock better gear.",
    "Roll step! Don't bounce!"
];

// Achievements
export const MINI_ACHIEVEMENTS = [
    { id: 'first_recruit', title: 'First Hire', icon: '🤝' },
    { id: 'first_drill', title: 'Drill Designer', icon: '📐' },
    { id: 'uniform_edit', title: 'Fashionista', icon: '👕' },
    { id: 'video_upload', title: 'Going Viral', icon: '📹' },
    { id: 'lost_game', title: 'Humble Pie', icon: '📉' },
    { id: 'big_spender', title: 'Big Spender', icon: '💸' },
    { id: 'crank_it', title: 'Crank That!', icon: '🔊' },
    { id: 'practice_makes_perfect', title: 'Woodshedding', icon: '🏠' },
    { id: 'a1', title: 'Band of the Year', icon: '🏆' },
    { id: 'a2', title: 'Legacy Builder', icon: '📈' },
    { id: 'a3', title: 'Style Icon', icon: '🕶️' },
    { id: 'a4', title: 'Master Conductor', icon: '🎼' },
    { id: 'a5', title: 'Grand Battle Champion', icon: '⚔️' },
    { id: 'a6', title: 'Million Dollar Band', icon: '💰' },
    { id: 'a7', title: 'Look at the flick of the wrist', icon: '👾' },
    { id: 'a8', title: 'First Blood', icon: '🥇' },
    { id: 'a9', title: 'Recruitment Drive', icon: '🎺' },
    { id: 'a10', title: 'Shopaholic', icon: '🛍️' },
    { id: 'a11', title: 'Custom Tailor', icon: '🧵' },
    { id: 'a12', title: 'Drill Master', icon: '📋' },
    { id: 'nerd_alert', title: 'Nerd Alert', icon: '🤓', description: 'Reach 4.0 GPA' },
    { id: 'first_practice', title: 'First Steps', icon: '👣', description: 'Complete your first practice' },
    { id: 'virtuoso', title: 'Virtuoso', icon: '🎻', description: 'Reach 100 Skill' },
    { id: 'payday', title: 'Get Paid', icon: '💵', description: 'Complete a work shift' },
    { id: 'rank_up', title: 'Moving On Up', icon: '🚀', description: 'Increase your rank' }
];

// Profanity Filter
export const BAD_WORDS = ["damn", "hell", "suck", "stupid", "idiot", "hate", "trash", "ass", "shit", "fuck", "bitch", "cunt", "dick", "pussy", "fag", "nigg", "chink", "spic", "wetback", "kike", "retard", "whore", "slut", "bastard", "cock", "tits", "penis", "vagina", "sex", "nazi", "hitler", "kill", "die", "suicide", "rapist", "molest", "pedophile"];
export const containsProfanity = (text: string): boolean => {
    if (!text || typeof text !== 'string') return false;
    const normalized = text.toLowerCase().replace(/[^a-z]/g, '');
    const spaced = text.toLowerCase();
    return BAD_WORDS.some(word => spaced.includes(word) || normalized.includes(word));
};

// Battle Moves
export const BATTLE_MOVES: BattleMove[] = [
    { id: 'move_wall', name: 'Wall of Sound', type: 'LOUD', power: 1.5, risk: 0.2, description: 'Overpower them with pure volume.', icon: '🔊', beats: 'TECHNICAL', losesTo: 'HYPE' },
    { id: 'move_tech', name: 'Clean Cut', type: 'TECHNICAL', power: 1.2, risk: 0.1, description: 'Show off superior articulation.', icon: '🎼', beats: 'HYPE', losesTo: 'LOUD' },
    { id: 'move_dance', name: 'Flashy Dance', type: 'HYPE', power: 2.0, risk: 0.4, description: 'Get the crowd involved. High risk.', icon: '💃', beats: 'LOUD', losesTo: 'TECHNICAL' }
];

// Fonts
export const TINY_FONT: Record<string, number[]> = {
    'A': [0,1,0, 1,0,1, 1,1,1, 1,0,1, 1,0,1],
    'B': [1,1,0, 1,0,1, 1,1,0, 1,0,1, 1,1,0],
    'C': [0,1,1, 1,0,0, 1,0,0, 1,0,0, 0,1,1],
    'D': [1,1,0, 1,0,1, 1,0,1, 1,0,1, 1,1,0],
    'E': [1,1,1, 1,0,0, 1,1,0, 1,0,0, 1,1,1],
    'F': [1,1,1, 1,0,0, 1,1,0, 1,0,0, 1,0,0],
    'G': [0,1,1, 1,0,0, 1,0,1, 1,0,1, 0,1,1],
    'H': [1,0,1, 1,0,1, 1,1,1, 1,0,1, 1,0,1],
    'I': [1,1,1, 0,1,0, 0,1,0, 0,1,0, 1,1,1],
    'J': [0,0,1, 0,0,1, 0,0,1, 1,0,1, 0,1,0],
    'K': [1,0,1, 1,0,1, 1,1,0, 1,0,1, 1,0,1],
    'L': [1,0,0, 1,0,0, 1,0,0, 1,0,0, 1,1,1],
    'M': [1,0,1, 1,1,1, 1,0,1, 1,0,1, 1,0,1],
    'N': [1,1,0, 1,0,1, 1,0,1, 1,0,1, 1,0,1],
    'O': [0,1,0, 1,0,1, 1,0,1, 1,0,1, 0,1,0],
    'P': [1,1,0, 1,0,1, 1,1,0, 1,0,0, 1,0,0],
    'Q': [0,1,0, 1,0,1, 1,0,1, 1,1,0, 0,0,1],
    'R': [1,1,0, 1,0,1, 1,1,0, 1,0,1, 1,0,1],
    'S': [0,1,1, 1,0,0, 0,1,0, 0,0,1, 1,1,0],
    'T': [1,1,1, 0,1,0, 0,1,0, 0,1,0, 0,1,0],
    'U': [1,0,1, 1,0,1, 1,0,1, 1,0,1, 0,1,0],
    'V': [1,0,1, 1,0,1, 1,0,1, 1,0,1, 0,1,0],
    'W': [1,0,1, 1,0,1, 1,0,1, 1,1,1, 1,0,1],
    'X': [1,0,1, 1,0,1, 0,1,0, 1,0,1, 1,0,1],
    'Y': [1,0,1, 1,0,1, 0,1,0, 0,1,0, 0,1,0],
    'Z': [1,1,1, 0,0,1, 0,1,0, 1,0,0, 1,1,1],
    '&': [0,1,0, 1,0,1, 0,1,0, 1,0,1, 1,0,1],
    ' ': [0,0,0, 0,0,0, 0,0,0, 0,0,0, 0,0,0]
};

// Descriptions & Text
export const TRAIT_DESCRIPTIONS = {
  [DirectorTrait.TACTICAL]: "Master of the 8-to-5. Precision wins championships.",
  [DirectorTrait.SHOWMAN]: "It's all about the flash. Hype the crowd, win the game.",
  [DirectorTrait.CREATIVE]: "Innovator of the craft. Custom arrangements and style.",
  [DirectorTrait.DISCIPLINED]: "Strict adherence to tradition. Cleanest sound on the yard."
};

export const SCHOOL_PREFIXES = ["Bayou", "Magnolia", "Cypress", "Crestview", "Pinecrest", "Redwood", "Suncoast", "Ironwood", "Silverton", "Oakridge", "Harborview", "Ridgeway"];
export const SCHOOL_NOUNS = ["A&M", "State", "University", "Tech", "College", "Institute"];
export const BAND_ADJECTIVES = ["Marching", "Fighting", "Golden", "Sonic", "Thunder", "Iron", "Royal", "Scarlet", "Blue", "Mighty", "Elite", "Legendary", "Funk", "Soul"];
export const BAND_NOUNS = ["Storm", "Legion", "Force", "Sound", "Brigade", "Machine", "Wave", "Vanguard", "Regiment", "Brass", "Corps", "Empire", "Explosion", "Thunder"];

export const MASCOTS = ["Tigers", "Bulldogs", "Eagles", "Hornets", "Rattlers", "Storm", "Titans", "Knights", "Spartans", "Wolves", "Bears", "Lions", "Gators", "Dragons", "Vikings", "Wildcats", "Cougars", "Mustangs", "Hawks", "Panthers", "Bobcats", "Jaguars", "Aggies"];

export const FORMER_DIRECTORS = ["Dr. Highstep", "Prof. Cadence", "Maestro Beats", "Director Forte", "Dr. Rimshot", "Ms. Glissando", "Doc Brass", "Chief Rhythm"];
export const FIRING_REASONS = ["spending the entire budget on gold capes", "refusing to play anything but 90s R&B for 3 hours", "challenging the rival band to a dance-off and losing", "scheduling practice at 3 AM for 'acoustic optimization'", "trying to replace the woodwinds with more tubas", "using the scholarship fund to buy a solid gold mace"];
export const DIRECTOR_WARNINGS = ["Watch out for this one. Great player, but frequently skips sectionals.", "Academic probation risk. They need to focus on their GPA.", "A bit of a showoff. Might break formation to play a solo.", "Excellent discipline. Future section leader candidate.", "Behavioral concerns in their previous band. Proceed with caution.", "High talent, but prone to fatigue during long parades.", "Previously suspended for 'excessive dancing' during a ballad.", "Transfer student. Claims to have marched Drum Corps, but no proof."];

export const FEEDER_SCHOOLS = ["Oak Grove Middle School", "Lakeside Junior High", "North Valley Prep", "Eastside Academy", "Central Magnet School", "Grand River High", "Metro Tech Academy", "West End Conservatory"];

// Colors
export const COLORS = [
  { name: 'Red', hex: '#ef4444' }, { name: 'Blue', hex: '#3b82f6' }, { name: 'Green', hex: '#22c55e' },
  { name: 'Yellow', hex: '#eab308' }, { name: 'Purple', hex: '#a855f7' }, { name: 'Black', hex: '#09090b' },
  { name: 'White', hex: '#ffffff' }, { name: 'Gold', hex: '#fbbf24' }, { name: 'Orange', hex: '#f97316' },
  { name: 'Maroon', hex: '#800000' }, { name: 'Navy', hex: '#000080' }, { name: 'Teal', hex: '#008080' },
  { name: 'Grey', hex: '#9ca3af' }
];

// Face Options
export const FACE_OPTIONS = {
    EYES: [
        { id: 0, name: 'Dot' }, { id: 1, name: 'Normal' }, { id: 2, name: 'Wide' },
        { id: 3, name: 'Tired' }, { id: 4, name: 'Happy' }, { id: 5, name: 'Focused' },
        { id: 6, name: 'Lashes' }, { id: 7, name: 'Almond' }
    ],
    BROWS: [
        { id: 0, name: 'None' }, { id: 1, name: 'Thin' }, { id: 2, name: 'Thick' },
        { id: 3, name: 'Arched' }, { id: 4, name: 'Angry' }, { id: 5, name: 'Sad' },
        { id: 6, name: 'Unibrow' }
    ],
    MOUTHS: [
        { id: 0, name: 'Neutral' }, { id: 1, name: 'Smile' }, { id: 2, name: 'Frown' },
        { id: 3, name: 'Open' }, { id: 4, name: 'Smirk' }, { id: 5, name: 'Grin' }
    ],
    FACIAL_HAIR: [
        { id: 0, name: 'None' }, { id: 1, name: 'Stubble' }, { id: 2, name: 'Mustache' },
        { id: 3, name: 'Goatee' }, { id: 4, name: 'Full Beard' }, { id: 5, name: 'Chinstrap' }
    ],
    GLASSES: [
        { id: 0, name: 'None' }, { id: 1, name: 'Round' }, { id: 2, name: 'Square' },
        { id: 3, name: 'Aviator' }, { id: 4, name: 'Shades' }, { id: 5, name: 'Cat Eye' }
    ]
};

// Appearance
export const DEFAULT_APPEARANCE: Appearance = { 
    skinColor: '#8d5524', hairColor: '#000000', hairStyle: 1, bodyType: 'average', accessoryId: 0, 
    eyeId: 1, eyebrowId: 1, mouthId: 0, facialHairId: 0, glassesId: 0,
    hairScale: 1, height: 1.0, 
    hairTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 }, 
    hatTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 }, 
    accessoryTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
    eyesTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
    browsTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
    facialHairTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
    glassesTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 }
};

export const getRandomAppearance = (): Appearance => {
    // Rich natural skin tones
    const skins = [
        '#fce0d8', '#f5cda7', '#e8b88a', '#e0ac69', '#c68642', '#ad733e', '#8d5524', '#734426', '#5D4037', '#3E2723'
    ];
    // Natural hair colors
    const hairs = [
        '#000000', '#1c1917', '#3f2305', '#4a3b32', '#653819', '#854d0e', '#b45309', '#d97706', '#a8a29e', '#e2e8f0'
    ];
    const bodyTypes: Appearance['bodyType'][] = ['slim', 'average', 'heavy'];
    
    // Expressive flattering eyes (Normal, Wide, Happy, Focused, Lashes, Almond) - avoid 0 (Dot)
    const attractiveEyes = [1, 2, 4, 5, 6, 7];
    const eyeId = attractiveEyes[Math.floor(Math.random() * attractiveEyes.length)];

    // Defined eyebrows (Thin, Thick, Arched) - avoid 0 (None)
    const attractiveBrows = [1, 2, 3];
    const eyebrowId = attractiveBrows[Math.floor(Math.random() * attractiveBrows.length)];

    // Expressive mouth styles
    const mouthId = [0, 1, 3, 4, 5][Math.floor(Math.random() * 5)];

    // Full range of hair styles (0..28)
    const hairStyle = Math.floor(Math.random() * 28);

    return { 
        skinColor: skins[Math.floor(Math.random() * skins.length)], 
        hairColor: hairs[Math.floor(Math.random() * hairs.length)], 
        hairStyle, 
        bodyType: bodyTypes[Math.floor(Math.random() * bodyTypes.length)], 
        accessoryId: Math.random() < 0.1 ? Math.floor(Math.random() * 3) + 1 : 0,
        eyeId,
        eyebrowId,
        mouthId,
        facialHairId: Math.random() < 0.1 ? Math.floor(Math.random() * 3) + 1 : 0, 
        glassesId: Math.random() < 0.12 ? Math.floor(Math.random() * 5) + 1 : 0,
        hairScale: 1,
        height: 0.96 + Math.random() * 0.08,
        hairTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
        hatTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
        accessoryTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
        eyesTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
        browsTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
        facialHairTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 },
        glassesTransform: { scaleX: 1, scaleY: 1, x: 0, y: 0 }
    };
};

// Schedules - Structured by Football Season and Off-Season (Basketball, Concert Band, Community Events)
export const BASE_HS_SCHEDULE: ScheduleEvent[] = [
    // --- FOOTBALL SEASON ---
    { id: 'hs_fb_1', type: EventType.FOOTBALL_GAME, name: 'Season Opener Kickoff', opponent: 'East Side High', date: 1, reward: 300, completed: false, isHome: true, level: 'HS', seasonPhase: 'FOOTBALL' },
    { id: 'hs_fb_2', type: EventType.PARADE, name: 'Fall Homecoming Parade', date: 3, reward: 250, completed: false, level: 'HS', seasonPhase: 'FOOTBALL' },
    { id: 'hs_fb_3', type: EventType.FOOTBALL_GAME, name: 'Cross-Town Rivalry Game', opponent: 'West Tech', date: 6, reward: 500, completed: false, isHome: true, isRivalry: true, level: 'HS', seasonPhase: 'FOOTBALL' },
    { id: 'hs_fb_4', type: EventType.HOMECOMING, name: 'HOMECOMING CLASSIC', opponent: 'South Shore High', date: 9, reward: 800, completed: false, isHome: true, level: 'HS', seasonPhase: 'FOOTBALL' },
    { id: 'hs_fb_5', type: EventType.FOOTBALL_GAME, name: 'State Playoff Quarterfinal', opponent: 'Central Catholic', date: 12, reward: 750, completed: false, isHome: false, level: 'HS', seasonPhase: 'FOOTBALL' },
    { id: 'hs_fb_6', type: EventType.BATTLE, name: 'Fall Gridiron Battle of the Bands', opponent: 'North Academy', date: 14, reward: 1000, completed: false, level: 'HS', seasonPhase: 'FOOTBALL' },
    
    // --- OFF-SEASON: BASKETBALL, CONCERT BAND, COMMUNITY EVENTS ---
    { id: 'hs_off_1', type: EventType.BASKETBALL_GAME, name: 'Winter Court Classic (Pep Band)', opponent: 'East Side High', date: 16, reward: 400, completed: false, isHome: true, level: 'HS', seasonPhase: 'OFF_SEASON' },
    { id: 'hs_off_2', type: EventType.COMMUNITY, name: 'Downtown MLK Unity Parade & Street Jam', date: 18, reward: 450, completed: false, level: 'HS', seasonPhase: 'OFF_SEASON' },
    { id: 'hs_off_3', type: EventType.CONCERT, name: 'State Symphonic Concert Festival (Indoor)', date: 20, reward: 600, completed: false, level: 'HS', seasonPhase: 'OFF_SEASON' },
    { id: 'hs_off_4', type: EventType.BASKETBALL_GAME, name: 'Rivalry Gym Battle (Timeout Hype)', opponent: 'West Tech', date: 22, reward: 550, completed: false, isHome: false, isRivalry: true, level: 'HS', seasonPhase: 'OFF_SEASON' },
    { id: 'hs_off_5', type: EventType.COMMUNITY, name: 'City Park Spring Benefit Exhibition', date: 24, reward: 500, completed: false, level: 'HS', seasonPhase: 'OFF_SEASON' },
    { id: 'hs_off_6', type: EventType.CONCERT, name: 'Annual Spring Concert Hall Gala', date: 26, reward: 900, completed: false, level: 'HS', seasonPhase: 'OFF_SEASON' },
    { id: 'hs_off_7', type: EventType.BASKETBALL_GAME, name: 'District Championship Basketball Game', opponent: 'Central Catholic', date: 28, reward: 800, completed: false, isHome: true, level: 'HS', seasonPhase: 'OFF_SEASON' }
];

export const BASE_COLLEGE_SCHEDULE: ScheduleEvent[] = [
    // --- FOOTBALL SEASON ---
    { id: 'col_fb_1', type: EventType.FOOTBALL_GAME, name: 'Labor Day Classic Kickoff', opponent: 'State U', date: 1, reward: 1200, completed: false, isHome: true, level: 'COLLEGE', seasonPhase: 'FOOTBALL' },
    { id: 'col_fb_2', type: EventType.BATTLE, name: 'Stadium Battle of the Bands', opponent: 'Bayou Crest', date: 4, reward: 2200, completed: false, level: 'COLLEGE', seasonPhase: 'FOOTBALL' },
    { id: 'col_fb_3', type: EventType.HOMECOMING, name: 'HOMECOMING MEGA BOWL', opponent: 'Tech State', date: 7, reward: 3500, completed: false, isHome: true, level: 'COLLEGE', seasonPhase: 'FOOTBALL' },
    { id: 'col_fb_4', type: EventType.FOOTBALL_GAME, name: 'River Classic Gridiron Clash', opponent: 'Red River State', date: 10, reward: 3000, completed: false, isHome: false, level: 'COLLEGE', seasonPhase: 'FOOTBALL' },
    { id: 'col_fb_5', type: EventType.BATTLE, name: 'NATIONAL CHAMPIONSHIP BATTLE', opponent: 'Grand Valley', date: 12, reward: 10000, completed: false, level: 'COLLEGE', seasonPhase: 'FOOTBALL' },
    
    // --- OFF-SEASON: BASKETBALL, CONCERT BAND, COMMUNITY EVENTS ---
    { id: 'col_off_1', type: EventType.BASKETBALL_GAME, name: 'Arena Pep Band Opener', opponent: 'State U', date: 14, reward: 1200, completed: false, isHome: true, level: 'COLLEGE', seasonPhase: 'OFF_SEASON' },
    { id: 'col_off_2', type: EventType.COMMUNITY, name: 'Mardi Gras & Civic Heritage Parade', date: 16, reward: 1500, completed: false, level: 'COLLEGE', seasonPhase: 'OFF_SEASON' },
    { id: 'col_off_3', type: EventType.CONCERT, name: 'Intercollegiate Wind Ensemble Invitational', date: 18, reward: 2000, completed: false, level: 'COLLEGE', seasonPhase: 'OFF_SEASON' },
    { id: 'col_off_4', type: EventType.BASKETBALL_GAME, name: 'Conference Tournament Quarterfinals', opponent: 'Tech State', date: 20, reward: 1800, completed: false, isHome: false, level: 'COLLEGE', seasonPhase: 'OFF_SEASON' },
    { id: 'col_off_5', type: EventType.COMMUNITY, name: 'Mayor’s Youth Arts Showcase & Exhibition', date: 22, reward: 1600, completed: false, level: 'COLLEGE', seasonPhase: 'OFF_SEASON' },
    { id: 'col_off_6', type: EventType.CONCERT, name: 'Spring Symphony Hall Masterworks Gala', date: 24, reward: 2800, completed: false, level: 'COLLEGE', seasonPhase: 'OFF_SEASON' },
    { id: 'col_off_7', type: EventType.BASKETBALL_GAME, name: 'March Madness Conference Championship', opponent: 'Bayou Crest', date: 26, reward: 3500, completed: false, isHome: true, level: 'COLLEGE', seasonPhase: 'OFF_SEASON' }
];

export const generateRandomSchedule = (level: 'HS' | 'COLLEGE'): ScheduleEvent[] => {
    const baseSchedule = level === 'HS' ? BASE_HS_SCHEDULE : BASE_COLLEGE_SCHEDULE;
    return baseSchedule.map((event, idx) => {
        const isDynamicOpponent = event.type === EventType.FOOTBALL_GAME || 
                                  event.type === EventType.BASKETBALL_GAME || 
                                  event.type === EventType.BATTLE || 
                                  event.type === EventType.HOMECOMING;
                                  
        if (!isDynamicOpponent) {
            return { ...event, id: `${event.id}_${Date.now()}_${idx}` };
        }
        const prefix = SCHOOL_PREFIXES[Math.floor(Math.random() * SCHOOL_PREFIXES.length)];
        const noun = SCHOOL_NOUNS[Math.floor(Math.random() * SCHOOL_NOUNS.length)];
        const newOpponent = event.opponent ? event.opponent : `${prefix} ${noun}`;
        return {
            ...event,
            id: `${event.id}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            opponent: newOpponent
        };
    });
};

// Designs
export const DEFAULT_MACE_DESIGN: MaceDesign = { id: 'dm_mace_default', headShape: 'GLOBE', headColor: '#ffffff', shaftColor: '#ef4444', cordPrimary: '#ffffff', cordSecondary: '#ef4444', ferruleColor: '#ffffff', finish: 'SHINY' };
export const DEFAULT_INSTRUMENT_DESIGNS = {
    brass: { id: 'def_brass', type: 'BRASS', primaryColor: '#fbbf24', secondaryColor: '#ffffff', finish: 'SHINY' } as InstrumentDesign,
    woodwind: { id: 'def_ww', type: 'WOODWIND', primaryColor: '#000000', secondaryColor: '#c0c0c0', finish: 'MATTE' } as InstrumentDesign,
    percussion: { id: 'def_perc', type: 'PERCUSSION', primaryColor: '#ffffff', secondaryColor: '#ef4444', detailColor: '#ffffff', snareSlingColor: '#f8fafc', bassSlingColor: '#f8fafc', chestTenorSlingColor: '#f8fafc', legTenorSlingColor: '#f8fafc', stickTapeColor: '#ffffff', stickTapeSecondaryColor: '#ef4444', finish: 'SHINY' } as InstrumentDesign,
    mace: DEFAULT_MACE_DESIGN
};

// Drum Tuning & Battery Lab
export const DEFAULT_DRUM_TUNING: DrumTuningSettings = {
    snare: 'HBCU_TRADITIONAL',
    tenor: 'MODERN_QUINTS',
    bass: 'TONAL_BASS',
    snarePitchOffset: 0,
    tenorPitchOffset: 0,
    bassPitchOffset: 0,
    muffleAmount: 25
};

export const SNARE_TUNING_PROFILES: {
    id: SnareTuningType;
    name: string;
    badge: string;
    badgeColor: string;
    description: string;
    headType: string;
    tension: string;
    icon: string;
}[] = [
    {
        id: 'HBCU_TRADITIONAL',
        name: 'HBCU Show-Style / Mylar Gut',
        badge: 'HBCU CLASSIC',
        badgeColor: 'bg-amber-600 text-white',
        description: 'Classic SWAC/MEAC sound: deep shell body, fat resonant pop, snappy gut snare wires with metallic ring and sizzle.',
        headType: 'Coated Mylar Top / Clear Resonant Bottom',
        tension: 'Medium-High (Fat Pocket)',
        icon: '🥁'
    },
    {
        id: 'HIGH_TENSION',
        name: 'High-Tension / PWI & DCI Kevlar',
        badge: 'PWI / DCI KEVLAR',
        badgeColor: 'bg-blue-600 text-white',
        description: 'Modern corp style: ultra-tight woven Kevlar heads cranked to maximum pitch. Dry, sharp gunshot rimshot crack with zero ring.',
        headType: 'High-Tension Woven Aramid Fiber',
        tension: 'Maximum High Tension (Dry & Fast)',
        icon: '🎯'
    },
    {
        id: 'FAT_LOW_POCKET',
        name: 'Old-School Fat Low Pocket',
        badge: 'VINTAGE 80s',
        badgeColor: 'bg-purple-600 text-white',
        description: 'Warm, damp, thuddy 70s/80s fat marching snare. Low fundamental frequency with deep backbeat punch and heavy presence.',
        headType: 'Double-Ply Hydraulic Dampened',
        tension: 'Low-Medium (Deep Thud)',
        icon: '📻'
    },
    {
        id: 'CRANKED_TRAP',
        name: 'Cranked Trap / Street Sizzle',
        badge: 'STREET BEAT',
        badgeColor: 'bg-emerald-600 text-white',
        description: 'Ultra high-pitch bright crack with singing rim accents, blazing roll projection, and fast transient cut.',
        headType: 'Single-Ply Bright Mylar with Center Dot',
        tension: 'Super Cranked (High Ping)',
        icon: '⚡'
    }
];

export const TENOR_TUNING_PROFILES: {
    id: TenorTuningType;
    name: string;
    badge: string;
    badgeColor: string;
    description: string;
    setup: string;
    icon: string;
}[] = [
    {
        id: 'MODERN_QUINTS',
        name: 'Modern Quints / Quads Array',
        badge: '6-DRUM ARRAY',
        badgeColor: 'bg-blue-600 text-white',
        description: '5-6 drum tenor array (6", 8", 10", 12", 13", 14"). Cascading melodic sweeps, high spock cut, and lightning-fast arounds.',
        setup: '6", 8", 10", 12", 13" Quints + Spock',
        icon: '🪘'
    },
    {
        id: 'SINGLE_CHEST_TENOR',
        name: 'Single Chest Tenor (HBCU Classic)',
        badge: 'CHEST HARNESS',
        badgeColor: 'bg-amber-600 text-white',
        description: 'Traditional HBCU single 14" or 15" chest-mounted tenor drum! Deep, singing, melodic resonant punch with bouncy mallet chops.',
        setup: 'Single 15" Deep Marching Tenor with Heavy Mallets',
        icon: '🎖️'
    },
    {
        id: 'WAIST_TENORS',
        name: 'Low Waist Tenors / Duo',
        badge: 'LOW BOOM',
        badgeColor: 'bg-purple-600 text-white',
        description: 'Deep, warm, acoustic waist-mounted duo tenors with round bottom-end and natural ringing decay.',
        setup: '14" & 16" Deep Wooden Shells',
        icon: '🪵'
    },
    {
        id: 'CRANKED_SPOCK',
        name: 'Cranked Spock / Latin Timbales Cut',
        badge: 'HIGH PING',
        badgeColor: 'bg-emerald-600 text-white',
        description: 'Aggressive, sharp, high-pitched metallic ping tuned tight for intricate high-speed stick tricks and rim pings.',
        setup: '6" Mini-Spock Cranked + 8"/10" High Cut',
        icon: '🔔'
    }
];

export const BASS_TUNING_PROFILES: {
    id: BassTuningType;
    name: string;
    badge: string;
    badgeColor: string;
    description: string;
    diameterRange: string;
    icon: string;
}[] = [
    {
        id: 'TONAL_BASS',
        name: 'Tonal Marching Bass (5-Drum Splits)',
        badge: 'MELODIC SPLITS',
        badgeColor: 'bg-blue-600 text-white',
        description: '5 distinct tuned pitches from 18" to 28". Clean melodic definition designed specifically for rapid split runs down the line.',
        diameterRange: '18", 20", 22", 24", 28" Tuned Battery',
        icon: '🎵'
    },
    {
        id: 'DROP_BASS',
        name: 'Drop Bass / Scotch Sub-Bass Boom',
        badge: 'STADIUM SHAKER',
        badgeColor: 'bg-red-600 text-white',
        description: 'Massive, stadium-shaking sub-bass thunder! Deep 38Hz fundamental boom with huge reverberation that rattles the bleachers.',
        diameterRange: '30" & 32" Extra-Deep Scotch Marching Drums',
        icon: '💣'
    },
    {
        id: 'PUNCHY_DCI',
        name: 'Punchy DCI Muffled (Tight & Dry)',
        badge: 'DAMPENED FOAM',
        badgeColor: 'bg-purple-600 text-white',
        description: 'Heavy perimeter foam muffling. Instantaneous punchy slap with short controlled decay for technical unison clarity.',
        diameterRange: 'Heavily Muffled 20" to 26" Shells',
        icon: '🥊'
    },
    {
        id: 'OPEN_RESONANT',
        name: 'Open Resonant Concert Marching Bass',
        badge: 'WIDE ACOUSTIC',
        badgeColor: 'bg-amber-600 text-white',
        description: 'Unmuffled natural acoustic heads with wide reverberation and warm concert hall decay.',
        diameterRange: '26" & 28" Open Acoustic Shells',
        icon: '🔊'
    }
];

export interface DrumTuningPreset {
    id: string;
    name: string;
    subtitle: string;
    badge: string;
    badgeColor: string;
    description: string;
    tuning: DrumTuningSettings;
    icon: string;
}

export const DRUM_TUNING_PRESETS: DrumTuningPreset[] = [
    {
        id: 'hbcu_showstyle',
        name: 'HBCU Show-Style Legend',
        subtitle: 'Authentic Southern Showstyle',
        badge: 'HBCU CLASSIC',
        badgeColor: 'bg-amber-600 text-white',
        description: 'Classic SWAC/MEAC battery: Mylar gut snare sizzle with ringing rim, traditional Single Chest Tenors with bouncy mallet chops, and bleacher-shaking 38Hz Drop Bass thunder!',
        icon: '🎺',
        tuning: {
            snare: 'HBCU_TRADITIONAL',
            tenor: 'SINGLE_CHEST_TENOR',
            bass: 'DROP_BASS',
            snarePitchOffset: 0,
            tenorPitchOffset: 0,
            bassPitchOffset: 0,
            muffleAmount: 18
        }
    },
    {
        id: 'modern_pwi_dci',
        name: 'Modern PWI / DCI High-Tension',
        subtitle: 'Ultra-Tight Drum Corps Sound',
        badge: 'PWI / DCI KEVLAR',
        badgeColor: 'bg-blue-600 text-white',
        description: 'High-tension woven Kevlar heads tuned to the sky. Instant piercing gunshot rimshot crack, cascading 6-drum quints with spock, and dry foam-muffled punchy bass splits.',
        icon: '🎯',
        tuning: {
            snare: 'HIGH_TENSION',
            tenor: 'MODERN_QUINTS',
            bass: 'PUNCHY_DCI',
            snarePitchOffset: 2,
            tenorPitchOffset: 1,
            bassPitchOffset: 0,
            muffleAmount: 65
        }
    },
    {
        id: 'collegiate_tonal',
        name: 'Collegiate Tonal 5-Drum Splits',
        subtitle: 'Balanced University Cadence',
        badge: '5-BASS LINE',
        badgeColor: 'bg-cyan-600 text-white',
        description: 'Balanced college marching line: resonant coated snare, modern quints arounds, and 5 tuned tonal bass pitches (18" to 28") for melodic split cadences down the line.',
        icon: '🎼',
        tuning: {
            snare: 'HBCU_TRADITIONAL',
            tenor: 'MODERN_QUINTS',
            bass: 'TONAL_BASS',
            snarePitchOffset: 0,
            tenorPitchOffset: 0,
            bassPitchOffset: 0,
            muffleAmount: 30
        }
    },
    {
        id: 'street_808_trapline',
        name: 'Aggressive 808 Street Trapline',
        subtitle: 'Maximum Energy Stand Battle',
        badge: 'CRANKED TRAP',
        badgeColor: 'bg-emerald-600 text-white',
        description: 'Heavy stadium trap beat: super cranked bright snare with lightning rim accents, high-pitched spock tenors, and massive sub-bass drops that shake the stadium.',
        icon: '⚡',
        tuning: {
            snare: 'CRANKED_TRAP',
            tenor: 'CRANKED_SPOCK',
            bass: 'DROP_BASS',
            snarePitchOffset: 3,
            tenorPitchOffset: 2,
            bassPitchOffset: -2,
            muffleAmount: 10
        }
    },
    {
        id: 'vintage_80s',
        name: 'Vintage 80s Deep Pocket',
        subtitle: 'Thick & Warm Analog Marching',
        badge: 'RETRO GROOVE',
        badgeColor: 'bg-purple-600 text-white',
        description: 'Dampened hydraulic heads, fat low-frequency snare backbeat thud, warm wooden waist tenors duo, and open resonant marching bass boom.',
        icon: '📻',
        tuning: {
            snare: 'FAT_LOW_POCKET',
            tenor: 'WAIST_TENORS',
            bass: 'OPEN_RESONANT',
            snarePitchOffset: -2,
            tenorPitchOffset: -1,
            bassPitchOffset: 0,
            muffleAmount: 45
        }
    }
];

// Default Office PC Wallpaper
export const DEFAULT_PC_WALLPAPER: PcWallpaperConfig = {
    mode: 'BAND_LOGO',
    presetId: 'hbcu_gold',
    artworkId: 'art_classic',
    gradientDirection: 'to bottom right',
    logoScale: 'MD',
    tiledLogo: false,
    showIdentityBanner: true,
    dimOverlay: 25,
    imageFit: 'cover'
};

// Settings & Drill
export const INITIAL_SETTINGS: Settings = { masterVolume: 80, musicVolume: 60, sfxVolume: 100, graphicsQuality: 'HIGH', inputMode: 'PC', deviceMode: 'PC', retroMode: true, keyBindings: { L0: 'd', L1: 'f', L2: 'j', L3: 'k' }, enableUniformCost: true, difficulty: 'NORMAL', partyMode: false, uiScale: 100 };
export const INITIAL_DRILL: Drill = { id: 'd1', name: 'Standard Opener', frames: [{ id: 'f1', order: 0, points: [], name: 'Set 1' }] };

// Quests
export const INITIAL_QUESTS: Quest[] = [
    { id: 'q1', title: 'Road to Glory', description: 'Complete your first scheduled game or band event.', current: 0, target: 1, reward: '+$500 Funds · +40 Fans', rewardData: { funds: 500, fans: 40, wallet: 100, xp: 150 }, completed: false, type: 'SEASON', mode: 'BOTH' },
    { id: 'q2', title: 'Full House', description: 'Recruit 2 new band members onto your active roster.', current: 0, target: 2, reward: '+$400 Funds · +10 Rep', rewardData: { funds: 400, rep: 10 }, completed: false, type: 'CAREER', mode: 'DIRECTOR' },
    { id: 'q3', title: 'Precision Standard', description: 'Hit an A or S+ segment (90%+ accuracy) on the yard.', current: 0, target: 1, reward: '+$350 · +50 Fans · +5 Rep', rewardData: { funds: 350, fans: 50, rep: 5, wallet: 80, xp: 120 }, completed: false, type: 'DAILY', mode: 'BOTH' },
    { id: 'q4', title: 'Showtime Headliner', description: 'Perform 2 Halftime / Football Field Shows.', current: 0, target: 2, reward: '+$750 · +100 Fans · +8 Rep', rewardData: { funds: 750, fans: 100, rep: 8 }, completed: false, type: 'SEASON', mode: 'DIRECTOR' },
    { id: 'q5', title: 'Yard Trendsetter', description: 'Build your fanbase to 250 supporters.', current: 0, target: 250, reward: '+$500 · +6 Rep', rewardData: { funds: 500, rep: 6, wallet: 120, xp: 150 }, completed: false, type: 'CAREER', mode: 'BOTH' },
    { id: 'q6', title: 'Woodshedding Grind', description: 'Complete 3 band or chops practice sessions.', current: 0, target: 3, reward: '+$300 · Roster/Player Boost', rewardData: { funds: 300, fans: 35, rep: 5, skillPoints: 1, xp: 200 }, completed: false, type: 'DAILY', mode: 'BOTH' },
    { id: 'q7', title: 'Blueprint Architect', description: 'Build a drill formation show with at least 3 saved frames.', current: 0, target: 3, reward: '+$600 · +8 Rep', rewardData: { funds: 600, rep: 8 }, completed: false, type: 'SEASON', mode: 'DIRECTOR' },
    { id: 'q8', title: 'Viral on MeTube', description: 'Upload or record 1 performance video in your archive.', current: 0, target: 1, reward: '+$450 · +120 Fans', rewardData: { funds: 450, fans: 120, wallet: 90, xp: 100 }, completed: false, type: 'DAILY', mode: 'BOTH' },
    { id: 'q9', title: 'Chair Climber', description: 'Win chair challenges to reach P2 Core Starter (Rank 3+) or higher.', current: 1, target: 3, reward: '+$200 Wallet · +2 Skill Pts', rewardData: { wallet: 200, skillPoints: 2, xp: 250 }, completed: false, type: 'CAREER', mode: 'CAREER' },
    { id: 'q10', title: 'Yard Honor Scholar', description: 'Reach 80+ Academics (3.20+ GPA) while marching.', current: 0, target: 80, reward: '+$175 Scholarship · +150 XP', rewardData: { wallet: 175, xp: 150, skillPoints: 1 }, completed: false, type: 'SEASON', mode: 'CAREER' }
];

// Achievements
export const INITIAL_ACHIEVEMENTS: Achievement[] = [
    { id: 'a1', name: 'Band of the Year', description: 'Win the final Battle of the Bands tournament.', icon: '🏆', unlocked: false },
    { id: 'a2', name: 'Legacy Builder', description: 'Reach 500 Fans.', icon: '📈', unlocked: false },
    { id: 'a3', name: 'Style Icon', description: 'Unlock 3 Shop Items.', icon: '🕶️', unlocked: false },
    { id: 'a4', name: 'Master Conductor', description: 'Score 90% on a Medium song.', icon: '🎼', unlocked: false },
    { id: 'a5', name: 'Grand Battle Champion', description: 'Defeat a Rival in a Stand Battle.', icon: '⚔️', unlocked: false },
    { id: 'a6', name: 'Million Dollar Band', description: 'Accumulate $5,000 in funds.', icon: '💰', unlocked: false },
    { id: 'a7', name: 'Look at the flick of the wrist', description: 'You dirty cheater! (Enabled Hacker Mode)', icon: '👾', unlocked: false },
    { id: 'a8', name: 'First Blood', description: 'Win your first game.', icon: '🥇', unlocked: false },
    { id: 'a9', name: 'Recruitment Drive', description: 'Hire 5 new members.', icon: '🎺', unlocked: false },
    { id: 'a10', name: 'Shopaholic', description: 'Buy your first item from the Booker Store.', icon: '🛍️', unlocked: false },
    { id: 'a11', name: 'Custom Tailor', description: 'Create a custom uniform.', icon: '🧵', unlocked: false },
    { id: 'a12', name: 'Drill Master', description: 'Create a custom drill with at least 3 frames.', icon: '📋', unlocked: false }
];

// Tracks
export const INITIAL_TRACKS: MusicTrack[] = [
    { id: 't_fight_1', title: 'Victory March', artist: 'Traditional', bpm: 120, isCustom: false, duration: '0:30', category: 'SHOW', sequence: getCustomTrackSequence('SHOW', 120, 't_fight_1') },
    { id: 't_fight_2', title: 'Fight for Glory', artist: 'School Spirit', bpm: 128, isCustom: false, duration: '0:25', category: 'SHOW', sequence: getCustomTrackSequence('SHOW', 128, 't_fight_2') },
    { id: 't_fight_song', title: 'School Fight Song', artist: 'School Spirit', bpm: 135, isCustom: false, duration: '0:45', category: 'SHOW', sequence: getCustomTrackSequence('SHOW', 135, 't_fight_song') },
    { id: 't_hype_1', title: 'Neck (Tribute)', artist: 'The Band', bpm: 100, isCustom: false, duration: '1:20', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 100, 't_hype_1') },
    { id: 't_hype_2', title: 'Swag Surf', artist: 'Stadium Crew', bpm: 140, isCustom: false, duration: '1:30', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 140, 't_hype_2') },
    { id: 't_hype_big_ballin', title: "Big Ballin'", artist: 'Sonic Boom Style', bpm: 107, isCustom: false, duration: '1:41', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 107, 't_hype_big_ballin') },
    { id: 't_hype_jsu', title: 'JSU - JSU', artist: 'Sonic Boom Style', bpm: 70, isCustom: false, duration: '1:22', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 70, 't_hype_jsu') },
    { id: 't_hype_danger', title: 'Danger', artist: 'Sonic Boom Style', bpm: 98, isCustom: false, duration: '1:23', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 98, 't_hype_danger') },
    { id: 't_hype_get_ready', title: 'Get Ready', artist: 'Sonic Boom Style', bpm: 130, isCustom: false, duration: '1:53', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 130, 't_hype_get_ready') },
    { id: 't_hype_sangria_wine', title: 'Sangria Wine', artist: 'Sonic Boom Style', bpm: 63, isCustom: false, duration: '2:10', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 63, 't_hype_sangria_wine') },
    { id: 't_hype_stacks', title: 'Stacks From All Sides', artist: 'GAMB Style', bpm: 124, isCustom: false, duration: '2:27', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 124, 't_hype_stacks') },
    { id: 't_hype_400_degrees', title: '400 Degrees', artist: 'Arr. Chandler L. Wilson', bpm: 108, isCustom: false, duration: '1:24', category: 'HYPE', sheetMusicUrl: './assets/aistudio/400_Degrees__FAMU__58976f63.pdf', sequence: getCustomTrackSequence('HYPE', 108, 't_hype_400_degrees') },
    { id: 't_show_espn_theme', title: 'ESPN Theme', artist: 'Arr. Chandler Wilson', bpm: 140, isCustom: false, duration: '1:33', category: 'SHOW', sheetMusicUrl: './assets/aistudio/ESPN_Theme__FAMU__fe3460d5.pdf', sequence: getCustomTrackSequence('SHOW', 140, 't_show_espn_theme') },
    { id: 't_show_im_so_glad', title: "I'm So Glad", artist: 'Marching Arrangement', bpm: 145, isCustom: false, duration: '1:01', category: 'SHOW', sheetMusicUrl: './assets/aistudio/Im_So_Glad___xrxctxllxz_2183eefc.pdf', sequence: getCustomTrackSequence('SHOW', 145, 't_show_im_so_glad') },
    { id: 't_hype_cold_hearted_snake', title: 'Cold Hearted Snake', artist: 'Marching Arrangement', bpm: 125, isCustom: false, duration: '1:55', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Cold_Hearted_Snake_7a1aa5fe.pdf', sequence: getCustomTrackSequence('HYPE', 125, 't_hype_cold_hearted_snake') },
    { id: 't_hype_mr_ice_cream_man', title: 'Mr. Ice Cream Man', artist: 'Arr. Chandler L. Wilson', bpm: 130, isCustom: false, duration: '1:53', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Mr_Ice_Cream_Man__FAMU__821a083f.pdf', sequence: getCustomTrackSequence('HYPE', 130, 't_hype_mr_ice_cream_man') },
    { id: 't_show_black_and_blues', title: 'Black And Blues', artist: 'Arr. Lindsey B. Sarjeant', bpm: 190, isCustom: false, duration: '1:38', category: 'SHOW', sheetMusicUrl: './assets/aistudio/Black_And_Blues__FAMU__545cf091.pdf', sequence: getCustomTrackSequence('SHOW', 190, 't_show_black_and_blues') },
    { id: 't_hype_set_it_off', title: 'Set It Off', artist: 'Arr. Janaye Bell', bpm: 90, isCustom: false, duration: '2:05', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Arr._Janaye_Bell_-_Set_It_Off_8744b331.pdf', sequence: getCustomTrackSequence('HYPE', 90, 't_hype_set_it_off') },
    { id: 't_hype_wipe_me_down', title: 'Wipe Me Down', artist: 'Arr. Janaye Bell', bpm: 90, isCustom: false, duration: '1:52', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Arr._Janaye_Bell_-_Wipe_Me_Down_f287ba6e.pdf', sequence: getCustomTrackSequence('HYPE', 90, 't_hype_wipe_me_down') },
    { id: 't_hype_knuck_if_you_buck', title: 'Knuck If You Buck', artist: 'Arr. Janaye Bell', bpm: 80, isCustom: false, duration: '2:12', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Arr._Janaye_Bell_-_Knuck_If_You_Buck_639294c4.pdf', sequence: getCustomTrackSequence('HYPE', 80, 't_hype_knuck_if_you_buck') },
    { id: 't_hype_right_above_it', title: 'Right Above It', artist: 'Arr. Janaye Bell', bpm: 85, isCustom: false, duration: '1:36', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Arr._Janaye_Bell_-_Right_Above_It_baf6c3c8.pdf', sequence: getCustomTrackSequence('HYPE', 85, 't_hype_right_above_it') },
    { id: 't_hype_no_hands', title: 'No Hands', artist: 'Arr. Janaye Bell', bpm: 132, isCustom: false, duration: '1:15', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Arr._Janaye_Bell_-_No_Hands_3fe50c9c.pdf', sequence: getCustomTrackSequence('HYPE', 132, 't_hype_no_hands') },
    { id: 't_show_before_i_let_go', title: 'Before I Let Go', artist: 'Arr. B.K. Gaines', bpm: 130, isCustom: false, duration: '1:51', category: 'SHOW', sheetMusicUrl: './assets/aistudio/Before_I_Let_Go__JSU__63fe6cb6.pdf', sequence: getCustomTrackSequence('SHOW', 130, 't_show_before_i_let_go') },
    { id: 't_show_tribute_bob_marley', title: 'A Tribute to Bob Marley', artist: 'Arr. Lindsey B. Sarjeant', bpm: 140, isCustom: false, duration: '1:26', category: 'SHOW', sheetMusicUrl: './assets/aistudio/TRIBUTE_TO_BOB_MARLEY__FAMU__76012b11.pdf', sequence: getCustomTrackSequence('SHOW', 140, 't_show_tribute_bob_marley') },
    { id: 't_hype_drowning', title: 'Drowning', artist: 'Arr. WrongNoteTMPT / Leonardo A.', bpm: 70, isCustom: false, duration: '1:12', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Drowning_-__NOASB_INTRO__SU_b4c700f1.pdf', sequence: getCustomTrackSequence('HYPE', 70, 't_hype_drowning') },
    { id: 't_hype_lil_demon', title: "Lil' Demon", artist: 'Arr. WrongNoteTMPT / Leonardo A.', bpm: 65, isCustom: false, duration: '0:37', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Lil__Demon___TxSU_9f1305ef.pdf', sequence: getCustomTrackSequence('HYPE', 65, 't_hype_lil_demon') },
    { id: 't_hype_2000_excursion', title: '2000 Excursion', artist: 'Arr. WrongNoteTMPT / Leonardo A.', bpm: 72, isCustom: false, duration: '0:37', category: 'HYPE', sheetMusicUrl: './assets/aistudio/2000_Excursion___JSU_b4cc436e.pdf', sequence: getCustomTrackSequence('HYPE', 72, 't_hype_2000_excursion') },
    { id: 't_hype_money_on_money', title: 'Money On Money', artist: 'Arr. WrongNoteTMPT / Leonardo A.', bpm: 62, isCustom: false, duration: '0:46', category: 'HYPE', sheetMusicUrl: './assets/aistudio/Money_On_Money___Memphis_Mass_Band__NEW__3e931fb9.pdf', sequence: getCustomTrackSequence('HYPE', 62, 't_hype_money_on_money') },
    { id: 't_hype_3', title: 'Get Crunk', artist: 'Brass Section', bpm: 145, isCustom: false, duration: '0:30', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 145, 't_hype_3') },
    { id: 't_hype_4', title: 'Sonic Boom', artist: 'Low Brass', bpm: 135, isCustom: false, duration: '0:35', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 135, 't_hype_4') },
    { id: 't_tuba_break_1', title: 'Big Bad Tuba Break', artist: 'Sousa Heavyweight', bpm: 136, isCustom: false, duration: '0:45', category: 'HYPE', sequence: getCustomTrackSequence('HYPE', 136, 't_tuba_break_1') },
    { id: 't_tuba_break_2', title: 'Down South Tuba Groove', artist: 'Low Brass Machine', bpm: 126, isCustom: false, duration: '0:40', category: 'SHOW', sequence: getCustomTrackSequence('SHOW', 126, 't_tuba_break_2') },
    { id: 't_cad_1', title: 'Spider Web', artist: 'Drumline', bpm: 110, isCustom: false, duration: '0:20', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 110, 't_cad_1') },
    { id: 't_cad_2', title: 'Jig 2', artist: 'Drumline', bpm: 120, isCustom: false, duration: '0:20', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 120, 't_cad_2') },
    { id: 't_cad_3', title: 'Buck Wild', artist: 'Drumline', bpm: 130, isCustom: false, duration: '0:15', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 130, 't_cad_3') },
    { id: 't_cad_crank', title: 'Crank Dat Battery', artist: 'Drumline', bpm: 122, isCustom: false, duration: '0:25', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 122, 't_cad_crank') },
    { id: 't_cad_series_1', title: 'Cadence Series: Section A', artist: 'Drumline', bpm: 115, isCustom: false, duration: '0:25', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 115, 't_cad_series_1') },
    { id: 't_cad_series_2', title: 'Cadence Series: Section B', artist: 'Drumline', bpm: 125, isCustom: false, duration: '0:25', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 125, 't_cad_series_2') },
    { id: 't_cad_series_3', title: 'Cadence Series: Section C', artist: 'Drumline', bpm: 135, isCustom: false, duration: '0:25', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 135, 't_cad_series_3') },
    { id: 't_cad_series_full', title: 'Series (Full)', artist: 'Drumline', bpm: 125, isCustom: false, duration: '1:15', category: 'CADENCE', sequence: getCustomTrackSequence('CADENCE', 125, 't_cad_series_full') },
    { id: 't_callout_trumpet', title: 'Trumpet Solo Callout', artist: 'Lead Trumpet', bpm: 130, isCustom: false, duration: '0:06', category: 'CALLOUT', sequence: getCustomTrackSequence('CALLOUT', 130, 't_callout_trumpet') },
    { id: 't_callout_tuba', title: 'Tuba / Sousa Callout', artist: 'Sousaphone Section', bpm: 125, isCustom: false, duration: '0:08', category: 'CALLOUT', sequence: getCustomTrackSequence('CALLOUT', 125, 't_callout_tuba') },
    { id: 't_callout_full', title: 'Full Band Callout', artist: 'The Band', bpm: 120, isCustom: false, duration: '0:06', category: 'CALLOUT', sequence: getCustomTrackSequence('CALLOUT', 120, 't_callout_full') },
    { id: 't_callout_drumline', title: 'Full Drumline Callout', artist: 'Battery Percussion', bpm: 128, isCustom: false, duration: '0:08', category: 'CALLOUT', sequence: getCustomTrackSequence('CALLOUT', 128, 't_callout_drumline') },
    { id: 't_callout_snare', title: 'Snare Solo Callout', artist: 'Center Snare', bpm: 135, isCustom: false, duration: '0:06', category: 'CALLOUT', sequence: getCustomTrackSequence('CALLOUT', 135, 't_callout_snare') },
    { id: 't_callout_brass', title: 'Brass Section Callout', artist: 'Brass Section', bpm: 124, isCustom: false, duration: '0:07', category: 'CALLOUT', sequence: getCustomTrackSequence('CALLOUT', 124, 't_callout_brass') },
    { id: 't_callout_drum', title: 'Drum Solo Callout', artist: 'Drumline', bpm: 120, isCustom: false, duration: '0:05', category: 'CALLOUT', sequence: getCustomTrackSequence('CALLOUT', 120, 't_callout_drum') },
    { id: 't_chant_1', title: 'Let\'s Go Band', artist: 'Cheer Squad', bpm: 0, isCustom: false, duration: '0:10', category: 'CHANT', lyrics: "LET'S GO BAND! LET'S GO!" },
    { id: 't_chant_2', title: 'Defense', artist: 'Crowd', bpm: 0, isCustom: false, duration: '0:10', category: 'CHANT', lyrics: "DE-FENSE! (CLAP CLAP) DE-FENSE!" },
    { id: 't_chant_3', title: 'We Ready', artist: 'Crowd', bpm: 0, isCustom: false, duration: '0:10', category: 'CHANT', lyrics: "WE READY! WE READY! FOR Y'ALL!" },
    // --- CAMPUS WAVE 106.5 FM: EXCLUSIVE COMMERCIAL HITS & PODCASTS (HIDDEN IN MUSIC LIBRARY) ---
    { 
        id: 't_hit_southern_bounce', 
        title: 'Southern Bounce (Campus Hit)', 
        artist: 'Yung Yard & 808 Mafia', 
        bpm: 108, 
        isCustom: false, 
        duration: '2:45', 
        category: 'HYPE', 
        sequence: getCustomTrackSequence('HYPE', 108, 't_hit_southern_bounce'), 
        lyrics: "Yeah! Rolling through the Quad with the windows down! Campus 808s shaking up the ground! Got the whole student section bouncing to the sound! You already know how we do it in our college town!", 
        isSecret: true 
    },
    { 
        id: 't_hit_atlanta_808', 
        title: 'Atlanta Stadium 808 (Trap Hit)', 
        artist: 'Metro Trap & 808s', 
        bpm: 116, 
        isCustom: false, 
        duration: '3:10', 
        category: 'HYPE', 
        sequence: getCustomTrackSequence('HYPE', 116, 't_hit_atlanta_808'), 
        lyrics: "Drop that 808! Stadium lights up in the sky, campus turn up going high! Trap beat rolling, let the bassline ride!", 
        isSecret: true 
    },
    { 
        id: 't_hit_midnight_rnb', 
        title: 'Midnight on the Yard (R&B Groove)', 
        artist: 'Campus Serenade', 
        bpm: 95, 
        isCustom: false, 
        duration: '3:30', 
        category: 'HYPE', 
        sequence: getCustomTrackSequence('HYPE', 95, 't_hit_midnight_rnb'), 
        lyrics: "Baby meet me out on the Quad tonight... under the stadium lights... feeling the smooth groove in your soul... yeah, let the smooth rhythm take control...", 
        isSecret: true 
    },
    { 
        id: 't_hit_tailgate_heat', 
        title: 'Tailgate Heat (Hip-Hop Club)', 
        artist: 'Big Reggie & The Yard Kings', 
        bpm: 118, 
        isCustom: false, 
        duration: '2:55', 
        category: 'HYPE', 
        sequence: getCustomTrackSequence('HYPE', 118, 't_hit_tailgate_heat'), 
        lyrics: "Fire up the grill, it's game day on campus! Turn the subs up, hear the speakers bang! College football Saturday in full effect!", 
        isSecret: true 
    },
    { 
        id: 't_pod_fifth_quarter', 
        title: 'Podcast: The Fifth Quarter Roundtable (Ep. 12)', 
        artist: 'DJ Mecca & Coach Hayes', 
        bpm: 90, 
        isCustom: false, 
        duration: '12:30', 
        category: 'CHANT', 
        sequence: getCustomTrackSequence('CHANT', 90, 't_pod_fifth_quarter'),
        lyrics: "HOST DJ MECCA: Welcome back to The Fifth Quarter Roundtable on 106.5 The Quad! Coach Hayes, how we feeling about the team this week?\nCOACH HAYES: Oh Mecca, the guys are fired up! We broke down film all morning and our defense is looking unstoppable for Saturday!\nCALLER MARCUS: Yo Coach, Marcus from West Dorms! Just calling in to say we got the whole campus rocking for game day!\nDJ MECCA: Appreciate the call Marcus! Let's get right back to the hottest hits on Campus Wave!", 
        isSecret: true 
    },
    { 
        id: 't_pod_tailgate_sports', 
        title: 'Podcast: Tailgate & College Sports Weekly (Ep. 8)', 
        artist: 'Coach Hayes & Tasha Bell', 
        bpm: 88, 
        isCustom: false, 
        duration: '15:00', 
        category: 'CHANT', 
        sequence: getCustomTrackSequence('CHANT', 88, 't_pod_tailgate_sports'),
        lyrics: "COACH HAYES: Welcome in to College Sports Weekly! Rivalry week is officially here and tailgate tickets are completely sold out across the yard.\nTASHA BELL: That's right Coach, campus security says lines are already forming at the gates. Student spirit is off the charts!\nCOACH HAYES: Don't forget, tailgating starts at 8 AM sharp! Bring that energy!", 
        isSecret: true 
    },
    { 
        id: 't_pod_student_pov', 
        title: 'Podcast: Student POV - Surviving 5 AM Rehearsals & Dorm Life', 
        artist: 'The Campus Wave', 
        bpm: 85, 
        isCustom: false, 
        duration: '10:15', 
        category: 'CHANT', 
        sequence: getCustomTrackSequence('CHANT', 85, 't_pod_student_pov'),
        lyrics: "STUDENT MAYA: What is good campus! Welcome to the Student POV podcast. Today we are talking about surviving 5 AM morning workouts, cafeteria hacks, and keeping that 4.0 GPA during season!\nSTUDENT JOSH: Man, nothing beats that feeling when you finally get through Friday night practice and the stadium lights turn on. Stay focused out there!", 
        isSecret: true 
    },
    { 
        id: 't_pod_campus_update', 
        title: 'Podcast: Campus Sports Flash & Band Standings', 
        artist: 'Yard Sports Desk', 
        bpm: 92, 
        isCustom: false, 
        duration: '8:40', 
        category: 'CHANT', 
        sequence: getCustomTrackSequence('CHANT', 92, 't_pod_campus_update'),
        lyrics: "SPORTS DESK: Here is your campus sports flash! The marching program just climbed two spots in the National Yard Poll! Football kickoff is set for 3 PM Saturday with a capacity crowd expected. Now back to your campus music on 106.5 FM!", 
        isSecret: true 
    }
];

// Data
export const SCHOOLS_DATA: School[] = [
    // COLLEGES & UNIVERSITIES (Fictional HBCU Classics & Powerhouses)
    { 
        id: 'col_southern', 
        name: 'Bayou Crest University', 
        bandName: 'The Brass Hurricane', 
        directorName: 'Dr. Malik Vance', 
        mascot: 'Panthers', 
        location: 'Cypress Bend, LA', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#2563eb', '#f59e0b'], 
        description: "The legendary 'Brass Hurricane' and Velvet Dolls. Renowned for thunderous horn power, razor-sharp drills, and iconic halftime showstoppers.",
        sectionNames: {
            BRASS: 'Hurricane Horns',
            TRUMPET: 'Bayou Screamers',
            TROMBONE: 'Levee Slide Crew',
            TUBA: 'Swamp Thunder',
            WOODWINDS: 'Cypress Reeds',
            DRUMLINE: 'Gale Force Battery',
            SNARE: 'Riptide Snares',
            TENOR: 'Cyclone Quads',
            DRUM_MAJOR: 'Panther Commanders',
            MAJORETTES: 'Velvet Dolls',
            GUARD: 'Storm Silk Guard'
        }
    },
    { 
        id: 'col_famu', 
        name: 'Suncoast A&M University', 
        bandName: 'The Marching 120', 
        directorName: 'Dr. Denise Mercer', 
        mascot: 'Vipers', 
        location: 'Palmetto Bay, FL', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#ea580c', '#15803d'], 
        description: "The renowned 'Marching 120'. Pioneers of rapid-tempo high steps, dazzling field choreography, and championship brass balance.",
        sectionNames: {
            BRASS: 'Venom Wall',
            TRUMPET: 'Fang Leads',
            TROMBONE: 'Coil Trombones',
            TUBA: '120 Sub-Bass',
            WOODWINDS: 'Palmetto Winds',
            DRUMLINE: 'Strike Force Battery',
            SNARE: 'Venom Sticks',
            TENOR: 'Cobra Quints',
            DRUM_MAJOR: 'Viper High-Steppers',
            MAJORETTES: 'Suncoast Gems',
            GUARD: 'Citrus Flare Guard'
        }
    },
    { 
        id: 'col_jsu', 
        name: 'Magnolia State University', 
        bandName: 'Thunder of the Delta', 
        directorName: 'Dr. Marcus Holloway', 
        mascot: 'Lions', 
        location: 'Delta Crossing, MS', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#1e3a8a', '#ffffff'], 
        description: "The 'Thunder of the Delta' featuring the Royal M-Settes. Electrifying stadium drive, bold fanfares, and earth-shaking drum cadences.",
        sectionNames: {
            BRASS: 'Delta Roar Brass',
            TRUMPET: 'Crown Screamers',
            TROMBONE: 'Midnight Bones',
            TUBA: 'Seismic Sousas',
            WOODWINDS: 'Magnolia Reeds',
            DRUMLINE: 'Iron Pulse Battery',
            SNARE: 'Thunderhead Snares',
            TENOR: 'Delta Sweepers',
            DRUM_MAJOR: 'M-Set Commanders',
            MAJORETTES: 'Royal M-Settes',
            GUARD: 'Sapphire Silks'
        }
    },
    { 
        id: 'col_bcu', 
        name: 'Coral Ridge University', 
        bandName: 'Crimson Tideway Band', 
        directorName: 'Devon Brooks', 
        mascot: 'Bobcats', 
        location: 'Coral Haven, FL', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#881337', '#eab308'], 
        description: "The 'Pride of Coral Haven'. High-octane field energy, coastal pageantry, and showmanship known across every classic.",
        sectionNames: {
            BRASS: 'Tideway Brass',
            TRUMPET: 'Gold Crest Horns',
            TROMBONE: 'Reef Slide Mafia',
            TUBA: 'Riptide Low Brass',
            WOODWINDS: 'Coastal Flutes',
            DRUMLINE: 'Crimson Impact',
            SNARE: 'Coral Crack Snares',
            TENOR: 'Tidal Quads',
            DRUM_MAJOR: 'Crest Marshals',
            MAJORETTES: 'Wildcat Diamonds',
            GUARD: 'Maroon Waves'
        }
    },
    { 
        id: 'col_ncat', 
        name: 'Piedmont A&T State University', 
        bandName: 'Royal Blue Sound Machine', 
        directorName: 'Dr. Kendra Bell', 
        mascot: 'Rams', 
        location: 'Oakridge, NC', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#1d4ed8', '#fbbf24'], 
        description: "The RBSM! Highest-tier halftime powerhouse with unstoppable drumline groove and immaculate diamond drill formations.",
        sectionNames: {
            BRASS: 'Blue Machine Brass',
            TRUMPET: 'Skyline Trumpets',
            TROMBONE: 'Hornline Artillery',
            TUBA: 'Oakridge Cannon',
            WOODWINDS: 'Platinum Reeds',
            DRUMLINE: 'Blueprint Battery',
            SNARE: 'Blue Steel Snares',
            TENOR: 'Ram Roll Quads',
            DRUM_MAJOR: 'Royal Captains',
            MAJORETTES: 'Golden Delight',
            GUARD: 'Gold Prism Guard'
        }
    },
    { 
        id: 'col_grambling', 
        name: 'Red River State University', 
        bandName: 'World Class Golden Sound', 
        directorName: 'Dr. Renee Carter', 
        mascot: 'Jaguars', 
        location: 'Red River, LA', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#18181b', '#d97706'], 
        description: "The 'World Class Golden Sound'. Historic ambassadors of collegiate show-style marching, national bowls, and headline parades.",
        sectionNames: {
            BRASS: 'Golden Sound Brass',
            TRUMPET: 'Jaguar Flares',
            TROMBONE: 'Amber Bone Squad',
            TUBA: 'World Class Basses',
            WOODWINDS: 'Riverbank Winds',
            DRUMLINE: 'Black Gold Battery',
            SNARE: 'Midnight Rim Snares',
            TENOR: 'Jag Split Quints',
            DRUM_MAJOR: 'Gold Standard DMs',
            MAJORETTES: 'Orchid Mystique',
            GUARD: 'Amber Banner Corps'
        }
    },
    { 
        id: 'col_tsu', 
        name: 'Cumberland State University', 
        bandName: 'Crown Jewel of Bands', 
        directorName: 'Dr. Anthony Grant', 
        mascot: 'Tigers', 
        location: 'Music Ridge, TN', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#2563eb', '#ffffff'], 
        description: "The 'Crown Jewel of Bands'. Famed for blending symphonic brass poise with chart-topping fifth-quarter arrangements.",
        sectionNames: {
            BRASS: 'Jewel Box Brass',
            TRUMPET: 'Ridge Screamers',
            TROMBONE: 'Royal Slide Section',
            TUBA: 'Titan Sousaphones',
            WOODWINDS: 'Symphony Reeds',
            DRUMLINE: 'Diamond Cut Battery',
            SNARE: 'Crown Jewel Snares',
            TENOR: 'Silver Cut Quads',
            DRUM_MAJOR: 'Grand Marshals',
            MAJORETTES: 'Sophisticated Belles',
            GUARD: 'Ice Blue Silks'
        }
    },
    { 
        id: 'col_asu', 
        name: 'Blackbelt State University', 
        bandName: 'Mighty Golden Hornets', 
        directorName: 'Dr. Darius Cole', 
        mascot: 'Hornets', 
        location: 'River Bend, AL', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#ca8a04', '#09090b'], 
        description: "The 'Mighty Golden Hornets' and the Golden Sting. Daring showmanship, stadium-rocking horn bursts, and viral stand battles.",
        sectionNames: {
            BRASS: 'Sting Theory Brass',
            TRUMPET: 'Hornet Stingers',
            TROMBONE: 'Swarm Trombones',
            TUBA: 'Heavy Hive Tubas',
            WOODWINDS: 'Nectar Reeds',
            DRUMLINE: 'Buzzsaw Battery',
            SNARE: 'Yellowjacket Snares',
            TENOR: 'Hive Quads',
            DRUM_MAJOR: 'Swarm Leaders',
            MAJORETTES: 'Golden Sting',
            GUARD: 'Gold Wing Guard'
        }
    },
    { 
        id: 'col_nsu', 
        name: 'Tidewater State University', 
        bandName: 'Emerald Legion', 
        directorName: 'Gregory Dawson', 
        mascot: 'Sentinels', 
        location: 'Harborview, VA', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#166534', '#eab308'], 
        description: "The 'Emerald Legion'. Precision high-step marching, massive sousaphone wall, and thunderous military-to-show transitions.",
        sectionNames: {
            BRASS: 'Legion Wall',
            TRUMPET: 'Harbor Brass Leads',
            TROMBONE: 'Greenline Bones',
            TUBA: 'Anchor Sousaphones',
            WOODWINDS: 'Sea Breeze Reeds',
            DRUMLINE: 'Spartan Steel',
            SNARE: 'Emerald Edge Snares',
            TENOR: 'Legion Quints',
            DRUM_MAJOR: 'Sentinel Commanders',
            MAJORETTES: 'Hot Ice Dancers',
            GUARD: 'Jade Silk Guard'
        }
    },
    { 
        id: 'col_pvam', 
        name: 'Brazos Valley A&M University', 
        bandName: 'Lightning Storm', 
        directorName: 'Dr. Terrell Hayes', 
        mascot: 'Wolves', 
        location: 'Brazos Plains, TX', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#6b21a8', '#f59e0b'], 
        description: "The 'Lightning Storm' and Velvet Foxes. Known for relentless tempos, blazing trumpet screamers, and booming low brass.",
        sectionNames: {
            BRASS: 'High Voltage Brass',
            TRUMPET: 'Static Screamers',
            TROMBONE: 'Bolt Slide Unit',
            TUBA: 'Prairie Rumble',
            WOODWINDS: 'Purple Breeze',
            DRUMLINE: 'Stormfront Battery',
            SNARE: 'Flashpoint Snares',
            TENOR: 'Voltage Quads',
            DRUM_MAJOR: 'Wolfpack Conductors',
            MAJORETTES: 'Velvet Foxes',
            GUARD: 'Violet Storm Guard'
        }
    },
    { 
        id: 'col_tsou', 
        name: 'Lone Star Gulf University', 
        bandName: 'Wave of Sound', 
        directorName: 'Derrick Monroe', 
        mascot: 'Sharks', 
        location: 'Gulfport City, TX', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#881337', '#9ca3af'], 
        description: "The 'Wave of Sound'. Deep, resonant chords and crowd-igniting drumline breaks along the Gulf Coast.",
        sectionNames: {
            BRASS: 'Tidal Wall Brass',
            TRUMPET: 'Finline Trumpets',
            TROMBONE: 'Silver Tide Bones',
            TUBA: 'Deep Sea Sousas',
            WOODWINDS: 'Gulf Stream Winds',
            DRUMLINE: 'Sharkbite Battery',
            SNARE: 'Breaker Snares',
            TENOR: 'Swell Quads',
            DRUM_MAJOR: 'Ocean Captains',
            MAJORETTES: 'Motion of the Ocean',
            GUARD: 'Silver Tide Silks'
        }
    },
    { 
        id: 'col_howard', 
        name: 'Capital Hill University', 
        bandName: 'Prime Time Marching Band', 
        directorName: 'Kelvin Mercer', 
        mascot: 'Bison', 
        location: 'Potomac District', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#1e3a8a', '#dc2626'], 
        description: "The 'Prime Time' Marching Band. Cosmopolitan elegance, crisp modern drill design, and capital-city pageantry.",
        sectionNames: {
            BRASS: 'Prime Time Brass',
            TRUMPET: 'Monument Leads',
            TROMBONE: 'District Slides',
            TUBA: 'Bison Stampede',
            WOODWINDS: 'Potomac Winds',
            DRUMLINE: 'Capital Pulse',
            SNARE: 'Showtime Snares',
            TENOR: 'Broadcast Quads',
            DRUM_MAJOR: 'Prime Commanders',
            MAJORETTES: 'Ooh La La Dancers',
            GUARD: 'Crimson Star Guard'
        }
    },
    { 
        id: 'col_hampton', 
        name: 'Chesapeake Bay University', 
        bandName: 'The Harbor Force', 
        directorName: 'Dr. Thomas Reed', 
        mascot: 'Mariners', 
        location: 'Bayshore, VA', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#1d4ed8', '#f8fafc'], 
        description: "The 'Harbor Force'. Elite musicianship, sharp high-stepping rank files, and pristine sound balance by the bay.",
        sectionNames: {
            BRASS: 'Fleet Brass Line',
            TRUMPET: 'Lighthouse Leads',
            TROMBONE: 'Dockside Slides',
            TUBA: 'Foghorn Basses',
            WOODWINDS: 'Sailor Reeds',
            DRUMLINE: 'Quarterdeck Drums',
            SNARE: 'Blue Wake Snares',
            TENOR: 'Compass Quads',
            DRUM_MAJOR: 'Harbor Admirals',
            MAJORETTES: 'Ebony Fire',
            GUARD: 'Whitecap Flags'
        }
    },
    { 
        id: 'col_asurams', 
        name: 'Pinewood State University', 
        bandName: 'Golden Fleece Marching Band', 
        directorName: 'Dr. Michael Rivers', 
        mascot: 'Rams', 
        location: 'Pinewood, GA', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#1e3a8a', '#eab308'], 
        description: "The 'Golden Fleece' of Pinewood. Renowned for rich brass arrangements, electric dance routines, and high-energy stand presence.",
        sectionNames: {
            BRASS: 'Golden Horns',
            TRUMPET: 'Fleece Screamers',
            TROMBONE: 'Pinewood Bones',
            TUBA: 'Ramhorn Sub-Bass',
            WOODWINDS: 'Goldrush Reeds',
            DRUMLINE: 'Timber Battery',
            SNARE: 'Pine Needle Snares',
            TENOR: 'Fleece Quads',
            DRUM_MAJOR: 'Golden Hornsmen',
            MAJORETTES: 'Royal Sirens',
            GUARD: 'Sunbeam Guard'
        }
    },
    { 
        id: 'col_miles', 
        name: 'Iron City College', 
        bandName: 'Purple Thunder Machine', 
        directorName: 'Willie Harper Jr.', 
        mascot: 'Bears', 
        location: 'Iron Valley, AL', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#581c87', '#fbbf24'], 
        description: "The 'Purple Thunder Machine' (PTM)! Explosive stadium power, crisp 90-degree lift, and earth-rattling stand battles.",
        sectionNames: {
            BRASS: 'Foundry Brass',
            TRUMPET: 'Anvil Screamers',
            TROMBONE: 'Steel Rail Bones',
            TUBA: 'Ironclad Tubas',
            WOODWINDS: 'Valley Reeds',
            DRUMLINE: 'Hammerhead Battery',
            SNARE: 'Forged Steel Snares',
            TENOR: 'Smelter Quads',
            DRUM_MAJOR: 'Iron Captains',
            MAJORETTES: 'Purple Essence',
            GUARD: 'Amethyst Silks'
        }
    },
    { 
        id: 'col_morehouse', 
        name: "Peachtree Men's College", 
        bandName: 'House of Brass', 
        directorName: 'Dr. Chad Lawson', 
        mascot: 'Stallions', 
        location: 'Peachtree City, GA', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#881337', '#ffffff'], 
        description: "The 'House of Brass'. Storied brotherhood, sophisticated modern arrangements, and soul-stirring halftime pageantry.",
        sectionNames: {
            BRASS: 'House Brass',
            TRUMPET: 'Maroon Spire Horns',
            TROMBONE: 'Brotherhood Bones',
            TUBA: 'Stallion Bassline',
            WOODWINDS: 'Chapel Reeds',
            DRUMLINE: 'Maroon Metronome',
            SNARE: 'Pearl Rim Snares',
            TENOR: 'Stride Quads',
            DRUM_MAJOR: 'Yard Gentlemen',
            MAJORETTES: 'House Steppers',
            GUARD: 'Crimson Silk Corps'
        }
    },
    { 
        id: 'col_alcorn', 
        name: 'Natchez Bluff University', 
        bandName: 'Sounds of Dynamite', 
        directorName: 'Dr. Everson Banks', 
        mascot: 'Falcons', 
        location: 'Bluff Creek, MS', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#4c1d95', '#fbbf24'], 
        description: "The 'Sounds of Dynamite' and Golden Gems. Raw acoustic energy, thunderous sousaphone basslines, and nonstop high-velocity dance routines.",
        sectionNames: {
            BRASS: 'Dynamite Brass',
            TRUMPET: 'TNT Trumpets',
            TROMBONE: 'Bluffside Bones',
            TUBA: 'Detonator Tubas',
            WOODWINDS: 'Creekside Winds',
            DRUMLINE: 'Fuse Box Battery',
            SNARE: 'Dynamite Sticks',
            TENOR: 'Blast Quads',
            DRUM_MAJOR: 'Spark Commanders',
            MAJORETTES: 'Golden Gems',
            GUARD: 'Purple Flash Guard'
        }
    },
    { 
        id: 'col_tuskegee', 
        name: 'Red Clay Institute', 
        bandName: 'Crimson Brass Corps', 
        directorName: 'Dr. Warren Fields', 
        mascot: 'Hawks', 
        location: 'Red Clay, AL', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#991b1b', '#fbbf24'], 
        description: "The historic 'Crimson Brass Corps'. Rich collegiate marching legacy, crisp militaristic alignment, and soaring trumpet fanfares.",
        sectionNames: {
            BRASS: 'Heritage Hornline',
            TRUMPET: 'Redtail Screamers',
            TROMBONE: 'Founders Slides',
            TUBA: 'Red Clay Thunder',
            WOODWINDS: 'Crimson Reeds',
            DRUMLINE: 'Flight Deck Drums',
            SNARE: 'Redhawk Snares',
            TENOR: 'Wingtip Quads',
            DRUM_MAJOR: 'Aviator Majors',
            MAJORETTES: 'Crimson Pipers',
            GUARD: 'Gold Talon Guard'
        }
    },
    { 
        id: 'col_scsu', 
        name: 'Palmetto State University', 
        bandName: 'The Marching 108', 
        directorName: 'Dr. Patrick Ellis', 
        mascot: 'Bulldogs', 
        location: 'Sweetgrass, SC', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#991b1b', '#1e3a8a'], 
        description: "The renowned 'Marching 108'. Famous for intricate field pictures, thunderous horn chords, and relentless high-step drive.",
        sectionNames: {
            BRASS: '108 Power Brass',
            TRUMPET: 'Sweetgrass Leads',
            TROMBONE: 'Bulldog Bones',
            TUBA: 'Lowcountry Basses',
            WOODWINDS: 'Palmetto Reeds',
            DRUMLINE: '108 Precision Drums',
            SNARE: 'Garnet Edge Snares',
            TENOR: 'Carolina Quads',
            DRUM_MAJOR: 'Garnet Marshals',
            MAJORETTES: 'Champagne Dancers',
            GUARD: 'Navy Crest Silks'
        }
    },
    { 
        id: 'col_cau', 
        name: 'Midtown Metro University', 
        bandName: 'Mighty Metro Panthers', 
        directorName: 'Phil Sanders', 
        mascot: 'Panthers', 
        location: 'Midtown, GA', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#dc2626', '#09090b'], 
        description: "The 'Mighty Metro Panthers' and Silver Spark. High-octane urban showmanship right in the heart of Midtown.",
        sectionNames: {
            BRASS: 'Metro Sound Wall',
            TRUMPET: 'Redline Leads',
            TROMBONE: 'Downtown Slides',
            TUBA: 'Subway Sub-Bass',
            WOODWINDS: 'Skyway Reeds',
            DRUMLINE: 'Midnight Metro Line',
            SNARE: 'Chrome City Snares',
            TENOR: 'Express Quads',
            DRUM_MAJOR: 'Metro Captains',
            MAJORETTES: 'Silver Spark',
            GUARD: 'Scarlet Pulse Guard'
        }
    },
    { 
        id: 'col_morgan', 
        name: 'Harborcrest State University', 
        bandName: 'Magnificent Sound Machine', 
        directorName: 'Melvin Brooks', 
        mascot: 'Grizzlies', 
        location: 'Harborcrest, MD', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#1e40af', '#ea580c'], 
        description: "The 'Magnificent Sound Machine'. Precision drills, holiday parade headliners, and infectious east-coast groove.",
        sectionNames: {
            BRASS: 'Machine Brass',
            TRUMPET: 'Pier Nine Screamers',
            TROMBONE: 'Orange Blaze Bones',
            TUBA: 'Grizzly Growl Tubas',
            WOODWINDS: 'Chesapeake Reeds',
            DRUMLINE: 'East Coast Battery',
            SNARE: 'Ironwood Snares',
            TENOR: 'Harbor Quads',
            DRUM_MAJOR: 'Machine Generals',
            MAJORETTES: 'Foxxy Ladies',
            GUARD: 'Sunset Flare Guard'
        }
    },
    { 
        id: 'col2', 
        name: 'Cypress Tech University', 
        bandName: 'Platinum Jukebox', 
        directorName: 'Dr. Cedric Lane', 
        mascot: 'Gators', 
        location: 'Willow Creek, LA', 
        type: 'College', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#2563eb', '#f59e0b'], 
        description: "Home of the loudest brass in the bayou and the iconic Platinum Jukebox.",
        sectionNames: {
            BRASS: 'Jukebox Wall',
            TRUMPET: 'Platinum Leads',
            TROMBONE: 'Willow Slide Crew',
            TUBA: 'Gator Bassline',
            WOODWINDS: 'Vinyl Reeds',
            DRUMLINE: '808 Cypress Drums',
            SNARE: 'Platinum Rim Snares',
            TENOR: 'Turntable Quads',
            DRUM_MAJOR: 'Jukebox Maestros',
            MAJORETTES: 'Platinum Pearls',
            GUARD: 'Gold Record Silks'
        }
    },
    { 
        id: 'col1', 
        name: 'Pixel University', 
        bandName: 'Pixel Marching Force', 
        directorName: 'Dr. Alan Reed', 
        mascot: 'Pixels', 
        location: 'Metro City', 
        type: 'College', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#ef4444', '#ffffff'], 
        description: "Legendary halftime innovators and stadium sound specialists.",
        sectionNames: {
            BRASS: '8-Bit Brass',
            TRUMPET: 'Turbo Leads',
            TROMBONE: 'Glitch Slides',
            TUBA: 'Subwoofer Basses',
            WOODWINDS: 'Synth Reeds',
            DRUMLINE: 'Bitcrush Battery',
            SNARE: 'Hyper-Snap Snares',
            TENOR: 'Arcade Quads',
            DRUM_MAJOR: 'Level 100 Majors',
            MAJORETTES: 'Neon Sprites',
            GUARD: 'Laser Grid Guard'
        }
    },

    // HIGH SCHOOLS
    { 
        id: 'hs1', 
        name: 'Oak Valley High', 
        bandName: 'The Green Machine', 
        directorName: 'Marcus Bennett', 
        mascot: 'Mustangs', 
        location: 'Oak Valley, OH', 
        type: 'High School', 
        prestige: 3, 
        style: BandStyle.MILITARY, 
        colors: ['#16a34a', '#ffffff'], 
        description: "Strict discipline, military precision, and crisp alignment. A traditional program with deep fundamentals.",
        sectionNames: {
            BRASS: 'Valley Brass',
            TRUMPET: 'Clover Leads',
            TROMBONE: 'Gallop Bones',
            TUBA: 'Timber Basses',
            WOODWINDS: 'Emerald Winds',
            DRUMLINE: 'Mustang Battery',
            SNARE: 'Cadet Rim Snares',
            TENOR: 'Greenline Quads',
            DRUM_MAJOR: 'Valley Captains',
            MAJORETTES: 'Clover Dancers',
            GUARD: 'Kelly Silk Guard'
        }
    },
    { 
        id: 'hs2', 
        name: 'Metro Arts Academy', 
        bandName: 'Sound of the City', 
        directorName: 'Victoria Price', 
        mascot: 'Phoenix', 
        location: 'Atlanta, GA', 
        type: 'High School', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#9333ea', '#fbbf24'], 
        description: "The flashy show-style champions of the city. Energetic dance breaks, loud stands music, and passionate crowds.",
        sectionNames: {
            BRASS: 'City Sound Brass',
            TRUMPET: 'Spotlight Leads',
            TROMBONE: 'Skyline Bones',
            TUBA: 'Asphalt Basses',
            WOODWINDS: 'Velvet Winds',
            DRUMLINE: 'Encore Battery',
            SNARE: 'Wildfire Snares',
            TENOR: 'Phoenix Quads',
            DRUM_MAJOR: 'Royal Phoenix DMs',
            MAJORETTES: 'City Flames',
            GUARD: 'Amber Flame Silks'
        }
    },
    { 
        id: 'hs3', 
        name: 'Southwest Sound High', 
        bandName: 'Mighty Mustangs', 
        directorName: 'Coach T. Alvarez', 
        mascot: 'Mustangs', 
        location: 'Dallas, TX', 
        type: 'High School', 
        prestige: 3, 
        style: BandStyle.SHOW, 
        colors: ['#b91c1c', '#e2e8f0'], 
        description: "High-stepping Texas power band with screaming trumpets and explosive sideline percussion.",
        sectionNames: {
            BRASS: 'Stampede Brass',
            TRUMPET: 'Lone Star Leads',
            TROMBONE: 'Spur Slides',
            TUBA: 'Rodeo Sousas',
            WOODWINDS: 'Silver Reeds',
            DRUMLINE: 'Outlaw Battery',
            SNARE: 'Maverick Snares',
            TENOR: 'Lasso Quads',
            DRUM_MAJOR: 'Trail Boss DMs',
            MAJORETTES: 'Ruby Wranglers',
            GUARD: 'Scarlet Banner Line'
        }
    },
    { 
        id: 'hs4', 
        name: 'Tri-Cities High School', 
        bandName: 'Bulldog Beat', 
        directorName: 'Darnell Carter', 
        mascot: 'Bulldogs', 
        location: 'East Point, GA', 
        type: 'High School', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#1e40af', '#ea580c'], 
        description: "Renowned performing arts powerhouse with cutting-edge show music arrangements and stellar majorettes.",
        sectionNames: {
            BRASS: 'East Point Brass',
            TRUMPET: 'Tri-City Flares',
            TROMBONE: 'Heavy Collar Bones',
            TUBA: 'Dogpound Basses',
            WOODWINDS: 'Starlight Reeds',
            DRUMLINE: 'Beat Factory',
            SNARE: 'Lockdown Snares',
            TENOR: 'Tri-Roll Quads',
            DRUM_MAJOR: 'Dawg Commanders',
            MAJORETTES: 'Blue Diamonds',
            GUARD: 'Copper Silk Guard'
        }
    },
    { 
        id: 'hs5', 
        name: 'Booker T. Washington High', 
        bandName: 'Golden Tornadoes', 
        directorName: 'Reginald Hayes', 
        mascot: 'Tornadoes', 
        location: 'Memphis, TN', 
        type: 'High School', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#ca8a04', '#09090b'], 
        description: "Historic inner-city band program known for soulful ballads, blazing fast tempos, and battle-tested pride.",
        sectionNames: {
            BRASS: 'Beale Street Brass',
            TRUMPET: 'Twister Screamers',
            TROMBONE: 'Soul Slide Unit',
            TUBA: 'Vortex Sousas',
            WOODWINDS: 'Bluff City Winds',
            DRUMLINE: 'Whirlwind Battery',
            SNARE: 'Goldrush Snares',
            TENOR: 'Funnel Quads',
            DRUM_MAJOR: 'Storm Captains',
            MAJORETTES: 'Golden Twirlers',
            GUARD: 'Obsidian Silks'
        }
    },
    { 
        id: 'hs6', 
        name: 'Lincoln Magnet High', 
        bandName: 'Marching Patriots', 
        directorName: 'Sarah Jenkins', 
        mascot: 'Patriots', 
        location: 'Chicago, IL', 
        type: 'High School', 
        prestige: 3, 
        style: BandStyle.MILITARY, 
        colors: ['#dc2626', '#1d4ed8'], 
        description: "Flawless roll-stepping, complex geometrical drill coordinate movements, and award-winning pit ensemble.",
        sectionNames: {
            BRASS: 'Lakefront Brass',
            TRUMPET: 'Starlight Trumpets',
            TROMBONE: 'Liberty Slides',
            TUBA: 'Windy City Basses',
            WOODWINDS: 'Compass Winds',
            DRUMLINE: 'Sentry Battery',
            SNARE: 'Precision Edge Line',
            TENOR: 'Magnet Quads',
            DRUM_MAJOR: 'Honor Guard DMs',
            MAJORETTES: 'Liberty Belles',
            GUARD: 'Star & Stripe Guard'
        }
    },
    { 
        id: 'hs_swdekalb', 
        name: 'Southwest DeKalb High School', 
        bandName: 'Marching Panther Band', 
        directorName: 'James Seda', 
        mascot: 'Panthers', 
        location: 'Decatur, GA', 
        type: 'High School', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#1e3a8a', '#ffffff'], 
        description: "The premier high school show band powerhouse in Georgia. Performed at Olympic opening ceremonies with pristine high-stepping discipline.",
        sectionNames: {
            BRASS: 'DeKalb Dynasty Brass',
            TRUMPET: 'Olympic Leads',
            TROMBONE: 'Midnight Claw Bones',
            TUBA: 'Blue Wall Tubas',
            WOODWINDS: 'Crown Reeds',
            DRUMLINE: 'Panther Claw Drums',
            SNARE: 'Blue Ice Snares',
            TENOR: 'Shadow Quads',
            DRUM_MAJOR: 'Panther Generals',
            MAJORETTES: 'Blue Sapphire Dolls',
            GUARD: 'Platinum Flag Corps'
        }
    },
    { 
        id: 'hs_staug', 
        name: 'St. Augustine High School', 
        bandName: 'Marching 100', 
        directorName: 'Ray Johnson', 
        mascot: 'Purple Knights', 
        location: 'New Orleans, LA', 
        type: 'High School', 
        prestige: 5, 
        style: BandStyle.SHOW, 
        colors: ['#581c87', '#fbbf24'], 
        description: "The world-renowned 'Marching 100' of New Orleans. Famous for unmatched street parade thunder, impeccable horn arcs, and carnival royalty.",
        sectionNames: {
            BRASS: 'Knighthood Brass',
            TRUMPET: 'Krewe Screamers',
            TROMBONE: 'Second Line Bones',
            TUBA: 'Carnival Thunder',
            WOODWINDS: 'French Quarter Reeds',
            DRUMLINE: 'Purple Shield Drums',
            SNARE: 'Royal Rim Snares',
            TENOR: 'Mardi Gras Quads',
            DRUM_MAJOR: 'Knight Commanders',
            MAJORETTES: 'Gold Crown Court',
            GUARD: 'Royal Standard Guard'
        }
    },
    { 
        id: 'hs_mlk', 
        name: 'Martin Luther King Jr. High', 
        bandName: 'Kings of Sound', 
        directorName: 'Dr. Nehemiah Brown', 
        mascot: 'Lions', 
        location: 'Lithonia, GA', 
        type: 'High School', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#166534', '#ca8a04'], 
        description: "The 'Kings of Sound'. Dynamic crowd-hyping arrangements, explosive drumline cadences, and legendary Atlanta stand battles.",
        sectionNames: {
            BRASS: 'King' + 's' + ' Horn Wall',
            TRUMPET: 'Lion Mane Leads',
            TROMBONE: 'Stonecrest Slides',
            TUBA: 'Monarch Sousas',
            WOODWINDS: 'Regal Reeds',
            DRUMLINE: 'Throne Room Drums',
            SNARE: 'Gold Edge Snares',
            TENOR: 'Crown Quads',
            DRUM_MAJOR: 'Sovereign Majors',
            MAJORETTES: 'Lioness Elite',
            GUARD: 'Gold Leaf Silks'
        }
    },
    { 
        id: 'hs_miami_nw', 
        name: 'Miami Northwestern High', 
        bandName: 'Marching Bulls', 
        directorName: 'Kelvin Washington', 
        mascot: 'Bulls', 
        location: 'Miami, FL', 
        type: 'High School', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#1e3a8a', '#f59e0b'], 
        description: "The 'Marching Bulls' from Liberty City, Miami. South Florida tempo, searing brass, and show-stopping dancers known across the country.",
        sectionNames: {
            BRASS: 'Stampede Horns',
            TRUMPET: '305 Screamers',
            TROMBONE: 'Heatwave Bones',
            TUBA: 'Bullhorn Basses',
            WOODWINDS: 'Ocean Drive Reeds',
            DRUMLINE: 'Liberty City Drums',
            SNARE: 'Raging Bull Snares',
            TENOR: 'Matador Quads',
            DRUM_MAJOR: 'Bullring Majors',
            MAJORETTES: 'G-Girls Dance Line',
            GUARD: 'Solar Flare Silks'
        }
    },
    { 
        id: 'hs_casstech', 
        name: 'Cass Tech High School', 
        bandName: 'Technicians Marching Band', 
        directorName: 'Sharon Allen', 
        mascot: 'Technicians', 
        location: 'Detroit, MI', 
        type: 'High School', 
        prestige: 4, 
        style: BandStyle.SHOW, 
        colors: ['#166534', '#ffffff'], 
        description: "Detroit's legendary music institution. Historic alumni, formidable concert-to-field brass acoustics, and immaculate parade formation.",
        sectionNames: {
            BRASS: 'Motor City Brass',
            TRUMPET: 'Woodward Leads',
            TROMBONE: 'Assembly Line Bones',
            TUBA: 'Motown Sub-Bass',
            WOODWINDS: 'Symphonic Reeds',
            DRUMLINE: 'Tech Torque Battery',
            SNARE: 'Green Tech Snares',
            TENOR: 'Piston Quads',
            DRUM_MAJOR: 'Tech Marshals',
            MAJORETTES: 'Cass Encore Dolls',
            GUARD: 'Forest Silk Guard'
        }
    }
];

export const SCHOOL_UNIFORM_PRESETS: Record<string, Partial<Uniform>> = {
    // COLLEGES (23 completely distinct silhouettes, headwear & accessories)
    col_southern: {
        jacketStyle: 'regal_tunic', pantsStyle: 'double_stripe', hatStyle: 'tall_shako', plumeStyle: 'fountain',
        jacketColor: '#1d4ed8', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        capeStyle: 'side', hasCape: true, capeColor: '#f59e0b',
        hasEpaulettes: true, epauletteColor: '#fbbf24', hasWaistSash: true, waistSashColor: '#fbbf24',
        hasShakoTassel: true, hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_famu: {
        jacketStyle: 'chevron_coat', pantsStyle: 'bibbers', hatStyle: 'shako', plumeStyle: 'tall_burst',
        jacketColor: '#ea580c', pantsColor: '#f8fafc', hatColor: '#15803d', plumeColor: '#ea580c', accentColor: '#15803d',
        hasBaldric: true, baldricColor: '#15803d', hasGauntlets: true, hasSpats: true,
        hasShoulderCords: true, shoulderCordColor: '#ffffff', shoeColor: '#14532d', gloveColor: '#ffffff'
    },
    col_jsu: {
        jacketStyle: 'double_breasted', pantsStyle: 'tux_stripe', hatStyle: 'tall_shako', plumeStyle: 'fountain',
        jacketColor: '#1e3a8a', pantsColor: '#f8fafc', hatColor: '#0f172a', plumeColor: '#ffffff', accentColor: '#93c5fd',
        capeStyle: 'short', hasCape: true, capeColor: '#1e3a8a',
        chestPlate: true, chestPlateColor: '#e2e8f0', hasShoulderCords: true, shoulderCordColor: '#ffffff',
        hasShakoTassel: true, hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_bcu: {
        jacketStyle: 'hbcu_heritage', jacketVariant: 1, pantsStyle: 'double_stripe', hatStyle: 'aussie', plumeStyle: 'feather',
        jacketColor: '#881337', pantsColor: '#18181b', hatColor: '#881337', plumeColor: '#eab308', accentColor: '#eab308',
        hasEpaulettes: true, epauletteColor: '#eab308', hasWaistSash: true, waistSashColor: '#eab308',
        hasGauntlets: true, hasBootCuffs: true, shoeColor: '#09090b', gloveColor: '#fef08a'
    },
    col_ncat: {
        jacketStyle: 'diamond_crest', pantsStyle: 'bibbers', hatStyle: 'visor_cap', plumeStyle: 'classic',
        jacketColor: '#1d4ed8', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        hasBaldric: true, baldricColor: '#fbbf24', hasShoulderCords: true, shoulderCordColor: '#fbbf24',
        hasBootCuffs: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_grambling: {
        jacketStyle: 'double_breasted', jacketVariant: 1, pantsStyle: 'tux_stripe', hatStyle: 'bearskin', plumeStyle: 'feather',
        jacketColor: '#18181b', pantsColor: '#18181b', hatColor: '#09090b', plumeColor: '#f59e0b', accentColor: '#d97706',
        hasEpaulettes: true, epauletteColor: '#f59e0b', hasWaistSash: true, waistSashColor: '#d97706',
        hasShakoTassel: true, hasSpats: true, hasGauntlets: true, shoeColor: '#09090b', gloveColor: '#fef3c7'
    },
    col_tsu: {
        jacketStyle: 'regal_tunic', pantsStyle: 'double_stripe', hatStyle: 'busby', plumeStyle: 'fountain',
        jacketColor: '#2563eb', pantsColor: '#ffffff', hatColor: '#f8fafc', plumeColor: '#3b82f6', accentColor: '#ffffff',
        capeStyle: 'side', hasCape: true, capeColor: '#1d4ed8',
        hasShoulderCords: true, shoulderCordColor: '#ffffff', hasGauntlets: true, hasSpats: true, shoeColor: '#1e293b', gloveColor: '#ffffff'
    },
    col_asu: {
        jacketStyle: 'chevron_coat', jacketVariant: 1, pantsStyle: 'regular', hatStyle: 'tall_shako', plumeStyle: 'tall_burst',
        jacketColor: '#09090b', pantsColor: '#ca8a04', hatColor: '#09090b', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        chestPlate: true, chestPlateColor: '#eab308', hasBootCuffs: true, hasGauntlets: true,
        shoeColor: '#09090b', gloveColor: '#fbbf24'
    },
    col_nsu: {
        jacketStyle: 'military', jacketVariant: 1, pantsStyle: 'double_stripe', hatStyle: 'visor_cap', plumeStyle: 'classic',
        jacketColor: '#166534', pantsColor: '#f8fafc', hatColor: '#14532d', plumeColor: '#eab308', accentColor: '#eab308',
        hasEpaulettes: true, epauletteColor: '#eab308', hasBaldric: true, baldricColor: '#eab308',
        hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_pvam: {
        jacketStyle: 'sash', pantsStyle: 'bibbers', hatStyle: 'stetson', plumeStyle: 'classic',
        jacketColor: '#6b21a8', pantsColor: '#f8fafc', hatColor: '#581c87', plumeColor: '#f59e0b', accentColor: '#f59e0b',
        hasEpaulettes: true, epauletteColor: '#f59e0b', hasWaistSash: true, waistSashColor: '#f59e0b',
        hasBootCuffs: true, shoeColor: '#3b0764', gloveColor: '#ffffff'
    },
    col_tsou: {
        jacketStyle: 'diamond_crest', pantsStyle: 'tux_stripe', hatStyle: 'aussie', plumeStyle: 'feather',
        jacketColor: '#881337', pantsColor: '#374151', hatColor: '#4c0519', plumeColor: '#d1d5db', accentColor: '#d1d5db',
        capeStyle: 'short', hasCape: true, capeColor: '#881337',
        hasGauntlets: true, hasSpats: true, shoeColor: '#111827', gloveColor: '#e5e7eb'
    },
    col_howard: {
        jacketStyle: 'tuxedo', pantsStyle: 'tux_stripe', hatStyle: 'shako', plumeStyle: 'feather',
        jacketColor: '#1e3a8a', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#dc2626', accentColor: '#dc2626',
        tieColor: '#dc2626', hasShoulderCords: true, shoulderCordColor: '#dc2626',
        hasSpats: true, hasShakoTassel: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_hampton: {
        jacketStyle: 'military', pantsStyle: 'double_stripe', hatStyle: 'busby', plumeStyle: 'classic',
        jacketColor: '#1d4ed8', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#f8fafc', accentColor: '#f8fafc',
        hasEpaulettes: true, epauletteColor: '#f8fafc', hasWaistSash: true, waistSashColor: '#f8fafc',
        hasShakoTassel: true, hasGauntlets: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_asurams: {
        jacketStyle: 'hbcu_heritage', pantsStyle: 'bibbers', hatStyle: 'tall_shako', plumeStyle: 'fountain',
        jacketColor: '#1e3a8a', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#eab308', accentColor: '#eab308',
        capeStyle: 'short', hasCape: true, capeColor: '#eab308',
        hasBaldric: true, baldricColor: '#eab308', hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#fef08a'
    },
    col_miles: {
        jacketStyle: 'double_breasted', pantsStyle: 'regular', hatStyle: 'aussie', plumeStyle: 'tall_burst',
        jacketColor: '#581c87', pantsColor: '#0f172a', hatColor: '#3b0764', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        chestPlate: true, chestPlateColor: '#fbbf24', hasShoulderCords: true, shoulderCordColor: '#fbbf24',
        hasBootCuffs: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_morehouse: {
        jacketStyle: 'blazer', pantsStyle: 'slacks', hatStyle: 'fedora', plumeStyle: 'classic',
        jacketColor: '#881337', pantsColor: '#f8fafc', hatColor: '#18181b', plumeColor: '#ffffff', accentColor: '#f8fafc',
        tieColor: '#881337', hasWaistSash: true, waistSashColor: '#18181b',
        hasSpats: true, shoeColor: '#18181b', gloveColor: '#ffffff'
    },
    col_alcorn: {
        jacketStyle: 'chevron_coat', pantsStyle: 'double_stripe', hatStyle: 'busby', plumeStyle: 'tall_burst',
        jacketColor: '#4c1d95', pantsColor: '#f8fafc', hatColor: '#3b0764', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        capeStyle: 'side', hasCape: true, capeColor: '#4c1d95',
        hasEpaulettes: true, epauletteColor: '#fbbf24', hasShakoTassel: true, hasGauntlets: true, shoeColor: '#1e1b4b', gloveColor: '#fef08a'
    },
    col_tuskegee: {
        jacketStyle: 'regal_tunic', pantsStyle: 'bibbers', hatStyle: 'visor_cap', plumeStyle: 'feather',
        jacketColor: '#991b1b', pantsColor: '#fef3c7', hatColor: '#7f1d1d', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        hasBaldric: true, baldricColor: '#fbbf24', hasShoulderCords: true, shoulderCordColor: '#fbbf24',
        hasShakoTassel: true, hasSpats: true, shoeColor: '#450a0a', gloveColor: '#fef3c7'
    },
    col_scsu: {
        jacketStyle: 'diamond_crest', pantsStyle: 'tux_stripe', hatStyle: 'tall_shako', plumeStyle: 'feather',
        jacketColor: '#991b1b', pantsColor: '#1e3a8a', hatColor: '#7f1d1d', plumeColor: '#1e3a8a', accentColor: '#f8fafc',
        chestPlate: true, chestPlateColor: '#1e3a8a', hasEpaulettes: true, epauletteColor: '#f8fafc',
        hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col_cau: {
        jacketStyle: 'varsity', pantsStyle: 'double_stripe', hatStyle: 'cap', plumeStyle: 'classic',
        jacketColor: '#dc2626', pantsColor: '#09090b', hatColor: '#09090b', plumeColor: '#dc2626', accentColor: '#e5e7eb',
        hasWaistSash: true, waistSashColor: '#dc2626', hasBootCuffs: true,
        shoeColor: '#09090b', gloveColor: '#dc2626'
    },
    col_morgan: {
        jacketStyle: 'sash', pantsStyle: 'double_stripe', hatStyle: 'shako', plumeStyle: 'tall_burst',
        jacketColor: '#1e40af', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#ea580c', accentColor: '#ea580c',
        hasShoulderCords: true, shoulderCordColor: '#ea580c', hasSpats: true, hasGauntlets: true,
        shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col2: {
        jacketStyle: 'hbcu_heritage', jacketVariant: 1, pantsStyle: 'bibbers', hatStyle: 'tall_shako', plumeStyle: 'fountain',
        jacketColor: '#2563eb', pantsColor: '#f8fafc', hatColor: '#f8fafc', plumeColor: '#f59e0b', accentColor: '#f59e0b',
        capeStyle: 'short', hasCape: true, capeColor: '#2563eb',
        chestPlate: true, chestPlateColor: '#f59e0b', hasEpaulettes: true, epauletteColor: '#f59e0b',
        hasGauntlets: true, hasShakoTassel: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    col1: {
        jacketStyle: 'diamond_crest', pantsStyle: 'double_stripe', hatStyle: 'visor_cap', plumeStyle: 'classic',
        jacketColor: '#ef4444', pantsColor: '#111827', hatColor: '#111827', plumeColor: '#ffffff', accentColor: '#ffffff',
        hasBaldric: true, baldricColor: '#ffffff', hasShoulderCords: true, shoulderCordColor: '#ffffff',
        hasBootCuffs: true, shoeColor: '#09090b', gloveColor: '#ffffff'
    },

    // HIGH SCHOOLS (11 distinct varsity / military / show looks)
    hs1: {
        jacketStyle: 'military', pantsStyle: 'regular', hatStyle: 'shako', plumeStyle: 'classic',
        jacketColor: '#16a34a', pantsColor: '#f8fafc', hatColor: '#14532d', plumeColor: '#ffffff', accentColor: '#ffffff',
        hasShoulderCords: true, shoulderCordColor: '#ffffff', hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    hs2: {
        jacketStyle: 'chevron_coat', pantsStyle: 'double_stripe', hatStyle: 'tall_shako', plumeStyle: 'tall_burst',
        jacketColor: '#9333ea', pantsColor: '#f8fafc', hatColor: '#581c87', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        hasBaldric: true, baldricColor: '#fbbf24', hasGauntlets: true, shoeColor: '#1e1b4b', gloveColor: '#ffffff'
    },
    hs3: {
        jacketStyle: 'sash', pantsStyle: 'bibbers', hatStyle: 'stetson', plumeStyle: 'classic',
        jacketColor: '#b91c1c', pantsColor: '#e2e8f0', hatColor: '#7f1d1d', plumeColor: '#e2e8f0', accentColor: '#e2e8f0',
        hasWaistSash: true, waistSashColor: '#e2e8f0', hasBootCuffs: true, shoeColor: '#111827', gloveColor: '#ffffff'
    },
    hs4: {
        jacketStyle: 'double_breasted', pantsStyle: 'double_stripe', hatStyle: 'shako', plumeStyle: 'feather',
        jacketColor: '#1e40af', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#ea580c', accentColor: '#ea580c',
        hasEpaulettes: true, epauletteColor: '#ea580c', hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    hs5: {
        jacketStyle: 'hbcu_heritage', pantsStyle: 'tux_stripe', hatStyle: 'busby', plumeStyle: 'classic',
        jacketColor: '#09090b', pantsColor: '#09090b', hatColor: '#09090b', plumeColor: '#ca8a04', accentColor: '#ca8a04',
        hasEpaulettes: true, epauletteColor: '#ca8a04', hasWaistSash: true, waistSashColor: '#ca8a04',
        hasShakoTassel: true, shoeColor: '#09090b', gloveColor: '#fef08a'
    },
    hs6: {
        jacketStyle: 'classic', jacketVariant: 1, pantsStyle: 'regular', hatStyle: 'visor_cap', plumeStyle: 'classic',
        jacketColor: '#dc2626', pantsColor: '#1d4ed8', hatColor: '#1e3a8a', plumeColor: '#ffffff', accentColor: '#ffffff',
        hasBaldric: true, baldricColor: '#ffffff', hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    hs_swdekalb: {
        jacketStyle: 'regal_tunic', pantsStyle: 'double_stripe', hatStyle: 'tall_shako', plumeStyle: 'fountain',
        jacketColor: '#1e3a8a', pantsColor: '#f8fafc', hatColor: '#1e3a8a', plumeColor: '#ffffff', accentColor: '#ffffff',
        capeStyle: 'side', hasCape: true, capeColor: '#1e3a8a',
        hasShoulderCords: true, shoulderCordColor: '#ffffff', hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    hs_staug: {
        jacketStyle: 'double_breasted', jacketVariant: 1, pantsStyle: 'tux_stripe', hatStyle: 'visor_cap', plumeStyle: 'classic',
        jacketColor: '#581c87', pantsColor: '#f8fafc', hatColor: '#3b0764', plumeColor: '#fbbf24', accentColor: '#fbbf24',
        hasEpaulettes: true, epauletteColor: '#fbbf24', hasWaistSash: true, waistSashColor: '#fbbf24',
        hasShakoTassel: true, hasGauntlets: true, hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    },
    hs_mlk: {
        jacketStyle: 'diamond_crest', pantsStyle: 'bibbers', hatStyle: 'aussie', plumeStyle: 'feather',
        jacketColor: '#166534', pantsColor: '#f8fafc', hatColor: '#14532d', plumeColor: '#ca8a04', accentColor: '#ca8a04',
        chestPlate: true, chestPlateColor: '#ca8a04', hasShoulderCords: true, shoulderCordColor: '#ca8a04',
        hasBootCuffs: true, shoeColor: '#0f172a', gloveColor: '#fef08a'
    },
    hs_miami_nw: {
        jacketStyle: 'chevron_coat', jacketVariant: 1, pantsStyle: 'double_stripe', hatStyle: 'shako', plumeStyle: 'tall_burst',
        jacketColor: '#1e3a8a', pantsColor: '#0f172a', hatColor: '#f59e0b', plumeColor: '#1e3a8a', accentColor: '#f59e0b',
        hasWaistSash: true, waistSashColor: '#f59e0b', hasGauntlets: true, hasBootCuffs: true,
        shoeColor: '#0f172a', gloveColor: '#f59e0b'
    },
    hs_casstech: {
        jacketStyle: 'varsity', pantsStyle: 'regular', hatStyle: 'shako', plumeStyle: 'classic',
        jacketColor: '#166534', pantsColor: '#f8fafc', hatColor: '#166534', plumeColor: '#ffffff', accentColor: '#ffffff',
        hasBaldric: true, baldricColor: '#ffffff', hasSpats: true, shoeColor: '#0f172a', gloveColor: '#ffffff'
    }
};

export const getSchoolUniform = (school: School): Uniform => {
    const preset = school.uniformPreset || SCHOOL_UNIFORM_PRESETS[school.id];
    const [primary, secondary] = school.colors;
    const slug = school.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const base: Uniform = {
        id: `u_school_${slug}`,
        name: `${school.name} Official Uniform`,
        jacketColor: primary,
        pantsColor: '#f8fafc',
        hatColor: primary,
        plumeColor: secondary,
        accentColor: secondary,
        shoeColor: '#0f172a',
        gloveColor: '#ffffff',
        hatStyle: school.type === 'College' ? 'tall_shako' : 'shako',
        jacketStyle: school.type === 'College' ? 'hbcu_heritage' : 'classic',
        pantsStyle: school.type === 'College' ? 'double_stripe' : 'regular',
        plumeStyle: 'classic',
        isDrumMajor: false,
        hasSpats: true,
        hasGauntlets: school.type === 'College',
    };
    return { ...base, ...(preset || {}) };
};

export const getSchoolRoleUniforms = (school: School): { band: Uniform; dm: Uniform; majorette: Uniform; guard: Uniform } => {
    const band = getSchoolUniform(school);
    const [primary, secondary] = school.colors;
    const slug = school.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const isWhitePrimary = primary.toLowerCase() === '#ffffff' || primary.toLowerCase() === '#f8fafc';
    const dm: Uniform = {
        ...band,
        id: `u_dm_${slug}`,
        name: `${school.name} Drum Major`,
        jacketColor: isWhitePrimary ? secondary : '#f8fafc',
        pantsColor: isWhitePrimary ? '#0f172a' : primary,
        hatColor: isWhitePrimary ? secondary : '#0f172a',
        plumeColor: secondary,
        accentColor: primary,
        hatStyle: band.hatStyle === 'stetson' ? 'stetson' : band.hatStyle === 'aussie' ? 'aussie' : 'bearskin',
        jacketStyle: band.jacketStyle === 'varsity' ? 'double_breasted' : 'regal_tunic',
        pantsStyle: 'tux_stripe',
        capeStyle: 'long',
        hasCape: true,
        capeColor: primary,
        isDrumMajor: true,
        hasEpaulettes: true,
        epauletteColor: '#fbbf24',
        hasShoulderCords: true,
        shoulderCordColor: '#fbbf24',
        hasGauntlets: true,
        hasSpats: true,
        hasShakoTassel: true,
    };
    const majorette: Uniform = {
        id: `u_maj_${slug}`,
        name: `${school.name} Majorettes`,
        jacketColor: primary,
        pantsColor: primary,
        hatColor: primary,
        plumeColor: secondary,
        accentColor: secondary,
        shoeColor: secondary,
        gloveColor: '#ffffff',
        hatStyle: 'none',
        jacketStyle: school.type === 'College' ? 'bodysuit_no_sleeves' : 'bodysuit',
        pantsStyle: 'leggings_transparent',
        hasSpats: false,
        hasBootCuffs: true,
    };
    const guard: Uniform = {
        id: `u_guard_${slug}`,
        name: `${school.name} Color Guard`,
        jacketColor: secondary === '#ffffff' || secondary === '#f8fafc' ? primary : secondary,
        pantsColor: '#0f172a',
        hatColor: primary,
        plumeColor: primary,
        accentColor: primary,
        shoeColor: '#0f172a',
        gloveColor: '#ffffff',
        hatStyle: band.hatStyle === 'aussie' ? 'aussie' : 'beret',
        jacketStyle: school.type === 'College' ? 'tunic' : 'dress',
        pantsStyle: 'leggings',
        hasWaistSash: true,
        waistSashColor: primary,
    };
    return { band, dm, majorette, guard };
};

export const CAMPUS_LOCATIONS: CampusLocation[] = [
    { id: 'DORM', name: 'Student Dorm', x: 20, y: 70, icon: '🏠', isOpen: true, color: 'bg-blue-600' },
    { id: 'BAND_HALL', name: 'The Practice Pit', x: 50, y: 50, icon: '🎺', isOpen: true, color: 'bg-yellow-600' },
    { id: 'SCOUTING', name: 'Visit High Schools', x: 80, y: 30, icon: '🚐', isOpen: true, color: 'bg-red-600' }
];

export const SHOP_ITEMS: ShopItem[] = [
    { id: 'item_hoodie', name: 'Alumni Hoodie', category: 'CLOTHING', price: 150, description: 'Commemorative tour wear.', icon: '🧥', clothingId: 'top_hoodie', clothingType: 'TOP' },
    { id: 'item_megaphon', name: 'Golden Megaphone', category: 'DECOR', price: 200, description: 'Director classic.', icon: '📣' },
    { id: 'item_sunglasses', name: 'Aviators', category: 'ACCESSORY', price: 100, description: 'Look cool on the field.', icon: '🕶️', clothingId: 'accessory_glasses' },
    { id: 'item_plume', name: 'Golden Plume', category: 'ACCESSORY', price: 300, description: 'Shines under stadium lights.', icon: '🪶', reqReputation: 200 },
    { id: 'item_led', name: 'LED Lights', category: 'DECOR', price: 150, description: 'Makes your room glow.', icon: '💡' },
    { id: 'item_drumkey', name: 'Gold Drum Key', category: 'GEAR', price: 50, description: 'Tuning is everything.', icon: '🔑' },
    { id: 'item_metronome', name: 'Vintage Metronome', category: 'DECOR', price: 120, description: 'Keeps perfect time.', icon: '⏲️' },
    { id: 'item_vest', name: 'Utility Vest', category: 'CLOTHING', price: 180, description: 'Pockets for everything.', icon: '🦺', clothingId: 'top_vest', clothingType: 'TOP' },
    { id: 'item_bucket', name: 'Bucket Hat', category: 'CLOTHING', price: 80, description: 'Rehearsal essential.', icon: '🎩', clothingId: 'hat_bucket', clothingType: 'HAT' },
    { id: 'item_pride_shirt', name: 'School Pride Shirt', category: 'CLOTHING', price: 120, description: 'Show your school spirit.', icon: '👕', clothingId: 'top_pride_shirt', clothingType: 'TOP' },
    { id: 'item_pride_hat', name: 'School Pride Hat', category: 'CLOTHING', price: 60, description: 'Rep your letters.', icon: '🧢', clothingId: 'hat_pride', clothingType: 'HAT' },
    { id: 'item_pride_pants', name: 'School Pride Pants', category: 'CLOTHING', price: 100, description: 'Comfortable game day pants.', icon: '👖', clothingId: 'bottom_pride_pants', clothingType: 'BOTTOM' },
    // STUDENT CAMPUS PRO SHOP ITEMS
    { id: 'item_freshman_tee', name: 'Band Camp Rookie Tee', category: 'CLOTHING', price: 25, description: 'Standard issue freshman rehearsal shirt.', icon: '👕', clothingId: 'top_freshman_tee', clothingType: 'TOP' },
    { id: 'item_section_jacket', name: 'Section Leader Windbreaker', category: 'CLOTHING', price: 45, description: 'Lightweight weather-proof warmups.', icon: '🧥', clothingId: 'top_section_windbreaker', clothingType: 'TOP' },
    { id: 'item_campus_hoodie', name: 'Campus Fleece Pullover', category: 'CLOTHING', price: 40, description: 'Cozy hoodie for dorm chilling.', icon: '🧥', clothingId: 'top_campus_hoodie', clothingType: 'TOP' },
    { id: 'item_student_joggers', name: 'Section Track Joggers', category: 'CLOTHING', price: 30, description: 'Flexible athletic pants for high knee drills.', icon: '👖', clothingId: 'bot_student_joggers', clothingType: 'BOTTOM' },
    { id: 'item_rehearsal_shorts', name: 'Field Rehearsal Shorts', category: 'CLOTHING', price: 20, description: 'Stay cool during 4-hour field blocks.', icon: '🩳', clothingId: 'bot_rehearsal_shorts', clothingType: 'BOTTOM' },
    { id: 'item_snapback', name: 'Section Snapback Cap', category: 'CLOTHING', price: 20, description: 'Flat brim cap with school embroidered logo.', icon: '🧢', clothingId: 'hat_snapback', clothingType: 'HAT' },
    { id: 'item_practice_pad', name: 'Heavy Hitter Practice Pad', category: 'GEAR', price: 30, description: 'Practice rudiments quietly in your dorm room. +5 Skill bonus.', icon: '🥁' },
    { id: 'item_energy_drink', name: 'High-Octane Energy Drink', category: 'GEAR', price: 5, description: 'Quickly recharges +35 Energy on demand.', icon: '⚡' },
    { id: 'item_dorm_poster', name: 'Battle of the Bands Poster', category: 'DECOR', price: 15, description: 'Epic wall art for your student dorm.', icon: '🖼️' },
    { id: 'item_mini_fridge', name: 'Dorm Mini Fridge', category: 'DECOR', price: 65, description: 'Keep snacks cold in your room.', icon: '🧊' }
];

export const WALLPAPERS = [ { id: 'wp_dark', name: 'Tournament Night', color: '#0f172a' }, { id: 'wp_light', name: 'Gameday Sky', color: '#f8fafc' } ];

// Separated Hair Styles for Avatar Editor
export const HAIR_STYLES_MALE = [ { id: 0, name: 'Bald' }, { id: 1, name: 'Buzz' }, { id: 2, name: 'Fade' }, { id: 3, name: 'Afro' }, { id: 4, name: 'Long Flow' }, { id: 5, name: 'High Top' }, { id: 6, name: 'Dreads' }, { id: 7, name: 'Bun' }, { id: 8, name: 'Waves' }, { id: 9, name: 'Twists' }, { id: 10, name: 'Puffs' }, { id: 11, name: 'Cornrows' }, { id: 12, name: 'Locs (Long)' }, { id: 13, name: 'Mohawk' } ];

export const HAIR_STYLES_FEMALE = [
    { id: 20, name: 'Long Straight' },
    { id: 21, name: 'Ponytail' },
    { id: 22, name: 'Bob Cut' },
    { id: 23, name: 'Top Bun' },
    { id: 24, name: 'Braids' },
    { id: 25, name: 'Pixie' },
    { id: 26, name: 'Curly' },
    { id: 27, name: 'Afro Puff' },
    { id: 28, name: 'Pigtails' }
];

export const ASSISTANT_NAMES = [ "Mr. Hightower", "Ms. Vance", "Dr. K", "Coach T", "Prof. X", "Mrs. Robinson", "Mr. Clark", "Ms. Davis" ];

export const CLOTHING_OPTIONS = {
    TOPS: [ 
        { id: 'top_basic_tee', name: 'Section Tee' }, 
        { id: 'top_freshman_tee', name: 'Freshman Camp Tee' },
        { id: 'top_section_windbreaker', name: 'Section Windbreaker' },
        { id: 'top_rehearsal_tank', name: 'Rehearsal Tank' },
        { id: 'top_campus_hoodie', name: 'Campus Hoodie' },
        { id: 'top_varsity', name: 'Alumni Varsity' }, 
        { id: 'top_suit', name: 'Gameday Suit' }, 
        { id: 'top_hbcu', name: 'Heritage Tunic' }, 
        { id: 'top_windbreaker', name: 'Warmup Breaker' }, 
        { id: 'top_polo', name: 'Director Polo' }, 
        { id: 'top_vest', name: 'Utility Vest' }, 
        { id: 'top_hoodie', name: 'Alumni Hoodie' }, 
        { id: 'top_unitard', name: 'Unitard' }, 
        { id: 'top_dress', name: 'Dress' }, 
        { id: 'top_bodysuit', name: 'Body Suit' }, 
        { id: 'top_bodysuit_no_sleeves', name: 'Body Suit (No Sleeves)' }, 
        { id: 'top_tunic', name: 'Tunic' } 
    ],
    BOTTOMS: [ 
        { id: 'bot_jeans', name: 'Jeans' }, 
        { id: 'bot_student_joggers', name: 'Campus Joggers' },
        { id: 'bot_track_pants', name: 'Track Pants' },
        { id: 'bot_rehearsal_shorts', name: 'Rehearsal Shorts' },
        { id: 'bot_shorts', name: 'Shorts' }, 
        { id: 'bot_slacks', name: 'Dress Slacks' }, 
        { id: 'bot_skirt', name: 'Skirt' }, 
        { id: 'bot_leggings', name: 'Leggings' }, 
        { id: 'bot_leggings_transparent', name: 'Leggings (Transparent)' } 
    ],
    HATS: [ 
        { id: 'hat_cap', name: 'Cap' }, 
        { id: 'hat_snapback', name: 'Snapback Cap' },
        { id: 'hat_beanie', name: 'Beanie' }, 
        { id: 'hat_shako', name: 'Shako' }, 
        { id: 'hat_bucket', name: 'Bucket Hat' }, 
        { id: 'hat_stetson', name: 'Stetson' }, 
        { id: 'hat_bearskin', name: 'Bearskin' }, 
        { id: 'hat_tall_shako', name: 'Tall Shako' }, 
        { id: 'hat_fedora', name: 'Fedora' }, 
        { id: 'hat_trilby', name: 'Trilby' }, 
        { id: 'hat_bowler', name: 'Bowler' } 
    ]
};

export const DEFAULT_STUDENT_OUTFITS: DirectorOutfit[] = [
    { id: 's_fit_casual', name: 'Campus Casual', topColor: '#ffffff', bottomColor: '#1e293b', style: 'casual', topId: 'top_basic_tee', bottomId: 'bot_jeans', hatId: 'hat_snapback', accentColor: '#fbbf24' },
    { id: 's_fit_rehearsal', name: 'Field Rehearsal', topColor: '#e11d48', bottomColor: '#0f172a', style: 'casual', topId: 'top_rehearsal_tank', bottomId: 'bot_rehearsal_shorts', hatId: 'hat_bucket', accentColor: '#ffffff' },
    { id: 's_fit_warmup', name: 'Section Warmups', topColor: '#1e40af', bottomColor: '#1e293b', style: 'casual', topId: 'top_section_windbreaker', bottomId: 'bot_student_joggers', hatId: 'hat_beanie', accentColor: '#60a5fa' },
    { id: 's_fit_dorm', name: 'Dorm Chill', topColor: '#334155', bottomColor: '#0f172a', style: 'casual', topId: 'top_campus_hoodie', bottomId: 'bot_student_joggers', accentColor: '#f59e0b' }
];

export const OG_MEMBERS: BandMember[] = [ { id: 'og_dave', name: 'Drum Major Dave', instrument: InstrumentType.MACE, marchSkill: 99, playSkill: 99, showmanship: 100, salary: 1200, appearance: { skinColor: '#8d5524', hairColor: '#000000', hairStyle: 2, bodyType: 'average', accessoryId: 1, hairScale: 1, height: 1.05, hairTransform: {scaleX: 1, scaleY: 1, x:0, y:0}, hatTransform: {scaleX: 1, scaleY: 1, x:0, y:0}, accessoryTransform: {scaleX: 1, scaleY: 1, x:0, y:0} }, archetype: 'Prodigy', bio: 'The legendary leader.', isOG: true, status: 'P1', chemistry: 100 } ];

export const MOCK_RECRUITS: BandMember[] = [ { id: 'r1', name: 'Marcus Williams', instrument: InstrumentType.SNARE, marchSkill: 75, playSkill: 80, showmanship: 60, salary: 500, appearance: getRandomAppearance(), archetype: 'Grinder', bio: 'Former competitive sectional leader.', directorNote: "Very reliable.", chemistry: 75 } ];

export const MOCK_STAFF: StaffMember[] = [
    { id: 'staff-1', name: 'Sarah Jenkins', role: 'Assistant Director', salary: 2000, skill: 85 },
    { id: 'staff-2', name: 'Mike Ross', role: 'Equipment Manager', salary: 1000, skill: 70 },
    { id: 'staff-3', name: 'Emily Chen', role: 'Music Arranger', salary: 2500, skill: 90 },
    { id: 'staff-4', name: 'David Lee', role: 'Recruiter', salary: 1500, skill: 75 },
    { id: 'staff-5', name: 'Marcus Johnson', role: 'Percussion Instructor', salary: 1800, skill: 88 },
    { id: 'staff-6', name: 'Chloe Martinez', role: 'Guard Instructor', salary: 1800, skill: 85 },
    { id: 'staff-7', name: 'James Wilson', role: 'Visual Tech', salary: 1600, skill: 80 },
    { id: 'staff-8', name: 'Robert Taylor', role: 'Brass Caption Head', salary: 2200, skill: 89 }
];


let _rosterIdCounter = 0;

export const generateBalancedRoster = (count: number): BandMember[] => {
    const roster: BandMember[] = [];
    const instruments = Object.values(InstrumentType).filter(i => i !== InstrumentType.MACE);
    for (let i = 0; i < count; i++) {
        const name = RECRUIT_NAMES[Math.floor(Math.random() * RECRUIT_NAMES.length)];
        const surname = RECRUIT_SURNAMES[Math.floor(Math.random() * RECRUIT_SURNAMES.length)];
        
        // Rarity Logic
        const rand = Math.random();
        let rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' = 'COMMON';
        let statBoost = 0;
        let salaryMult = 1;

        if (rand > 0.98) { rarity = 'LEGENDARY'; statBoost = 30; salaryMult = 3; }
        else if (rand > 0.90) { rarity = 'EPIC'; statBoost = 20; salaryMult = 2; }
        else if (rand > 0.70) { rarity = 'RARE'; statBoost = 10; salaryMult = 1.5; }

        _rosterIdCounter += 1;
        roster.push({
            id: `m-${i}-${Date.now()}-${_rosterIdCounter}-${Math.random().toString(36).slice(2, 6)}`,
            name: `${name} ${surname}`,
            instrument: instruments[i % instruments.length],
            marchSkill: Math.min(100, 40 + Math.floor(Math.random() * 50) + statBoost),
            playSkill: Math.min(100, 40 + Math.floor(Math.random() * 50) + statBoost),
            showmanship: Math.min(100, 30 + Math.floor(Math.random() * 60) + statBoost),
            salary: Math.floor((100 + Math.floor(Math.random() * 400)) * salaryMult),
            appearance: getRandomAppearance(),
            archetype: 'Grinder',
            bio: 'Ready to contribute.',
            directorNote: DIRECTOR_WARNINGS[Math.floor(Math.random() * DIRECTOR_WARNINGS.length)],
            chemistry: 50 + Math.floor(Math.random() * 50),
            rarity
        });
    }
    return roster;
};

export const LOGO_PRESETS = [ { name: 'Shield', grid: Array(100).fill('#3b82f6') }, { name: 'Star', grid: Array(100).fill('transparent').map((_,i) => [13,14,15,16,23,24,25,26,32,33,36,37,42,43,46,47,52,53,56,57,62,63,64,65,66,67,73,74,75,76].includes(i) ? '#fbbf24' : 'transparent') } ];
export const DEFAULT_UNIFORMS: Uniform[] = [
    { id: 'u_default', name: 'Royal Heritage Suite', jacketColor: '#ef4444', pantsColor: '#f8fafc', hatColor: '#ef4444', plumeColor: '#fbbf24', accentColor: '#fbbf24', hatStyle: 'tall_shako', plumeStyle: 'fountain', jacketStyle: 'regal_tunic', pantsStyle: 'double_stripe', styleId: 0, hasSpats: true, hasGauntlets: true, hasEpaulettes: true, epauletteColor: '#fbbf24', hasWaistSash: true, waistSashColor: '#fbbf24', hasShakoTassel: true, shoulderCordColor: '#fbbf24', hasShoulderCords: true },
    { id: 'u_chevron', name: 'Modern Chevron Corps', jacketColor: '#1e3a8a', pantsColor: '#f8fafc', hatColor: '#0f172a', plumeColor: '#fbbf24', accentColor: '#fbbf24', hatStyle: 'visor_cap', jacketStyle: 'chevron_coat', pantsStyle: 'tux_stripe', styleId: 1, hasBaldric: true, baldricColor: '#fbbf24', hasBootCuffs: true, hasGauntlets: true }
];

export const getSchoolSongs = (seed: string) => ({
    fight: { title: "Madness Fight", bpm: 132, tracks: [{ instrument: 'melody', notes: [60, 0, 64, 0, 67, 0, 72, 0] }, { instrument: 'kick', notes: [1, 0, 1, 0, 1, 0, 1, 0] }] as SequencerTrack[] },
    cadence: { title: "Heavy Drumming", bpm: 110, tracks: [{ instrument: 'snare', notes: [1, 1, 0, 1, 1, 1, 0, 1] }, { instrument: 'kick', notes: [1, 0, 0, 0, 1, 0, 0, 0] }] as SequencerTrack[] }
});

export const GREEK_ORGS = { FRATERNITIES: ['Kappa Kappa Psi', 'Phi Mu Alpha', 'Alpha Phi Alpha'], SORORITIES: ['Tau Beta Sigma', 'Sigma Alpha Iota', 'Delta Sigma Theta'], COED: ['Mu Beta Psi'] };
export const PREWRITTEN_SPEECHES = { AGGRESSIVE: ["Make them regret stepping on our field!", "No mercy on the downbeat!", "Play loud, play proud!"], INSPIRING: ["Look at the person next to you. Play for them.", "Music is emotion. Make them feel it.", "Be great today."], TECHNICAL: ["Watch your intervals.", "Clean attacks, clean releases.", "Focus on the conductor."] };
export const BOOSTER_REQUESTS = [ { id: 1, text: "The alumni want more TRADITIONAL marches. Play 'Stars & Stripes'?", effect: { funds: 300, hype: -10 } }, { id: 2, text: "A donor demands we cut the trumpet solo. It's too flashy.", effect: { funds: 150, hype: -5 } }, { id: 3, text: "Can we get the mascot to dance more? The kids love it.", effect: { funds: 200, hype: 5 } }, { id: 4, text: "The stadium hot dogs are cold. Fix it or no donation!", effect: { funds: -50, hype: 0 } }, { id: 5, text: "Play louder! We want to hear you from the parking lot!", effect: { funds: 100, hype: 10 } } ];
export const GAME_TIPS = [
    "Suncoast A&M's Marching 120 is famed for blazing high-step tempos and balanced brass chords.",
    "Bayou Crest University's Brass Hurricane dominates classic halftime battles with roaring horns.",
    "Cumberland State's Crown Jewel of Bands blends concert-hall tone with fifth-quarter energy.",
    "Magnolia State's Thunder of the Delta is legendary for its explosive fifth-quarter run-ons.",
    "Coral Ridge's Crimson Tideway Band brings fearless percussion breaks to every coastal classic.",
    "Piedmont A&T's Royal Blue Sound Machine turns halftime into a precision geometry showcase.",
    "Red River State's World Class Golden Sound has headlined national bowls and civic parades.",
    "Visit High Schools on the map to find fresh talent.",
    "Custom section names give your trumpet screamers, snares, and majorettes true campus identity.",
    "Check your phone for messages from the Dean."
];

export const DEFAULT_SECTION_NAMES: SectionNamesMap = {
    BRASS: 'Heavy Brass',
    TRUMPET: 'Screamers',
    TROMBONE: 'Slide Crew',
    TUBA: 'Thunder Heads',
    WOODWINDS: 'Silver Reeds',
    DRUMLINE: 'Cold Steel Battery',
    SNARE: 'Iron Rim Snares',
    TENOR: 'Quad Squad',
    DRUM_MAJOR: 'Mace Commanders',
    MAJORETTES: 'Diamond Dolls',
    GUARD: 'Royal Silk Guard'
};

export const SECTION_METADATA: Record<SectionKey, {
    label: string;
    icon: string;
    role: string;
    shortTag: string;
}> = {
    BRASS: { label: 'Full Brass Line', icon: '🎺', role: 'Lead Wall of Sound', shortTag: 'BRASS' },
    TRUMPET: { label: 'Trumpet Section', icon: '🎺', role: 'High-Note Screamers & Melody', shortTag: 'TRUMPET' },
    TROMBONE: { label: 'Trombone Section', icon: '📯', role: 'Slide Power & Counter-Lines', shortTag: 'TROMBONE' },
    TUBA: { label: 'Tuba / Sousaphone', icon: '🎷', role: 'Stadium Sub-Bass Foundation', shortTag: 'TUBA' },
    WOODWINDS: { label: 'Woodwinds', icon: '🪈', role: 'Flute, Clarinet & Sax Runs', shortTag: 'REEDS' },
    DRUMLINE: { label: 'Full Drumline', icon: '🥁', role: 'Precision Battery Groove', shortTag: 'BATTERY' },
    SNARE: { label: 'Snareline', icon: '🥁', role: 'Crank Rimshots & Stick Tricks', shortTag: 'SNARE' },
    TENOR: { label: 'Tenors / Quints', icon: '🥁', role: 'Melodic Arounds & Sweeps', shortTag: 'QUADS' },
    DRUM_MAJOR: { label: 'Drum Majors', icon: '🪄', role: 'Whistle Cues, Strut & Mace', shortTag: 'MAJORS' },
    MAJORETTES: { label: 'Majorettes / Dance', icon: '💃', role: 'Bucking, Kicklines & Hype', shortTag: 'DANCE' },
    GUARD: { label: 'Color Guard', icon: '🚩', role: 'Silks, Rifles & Visual Flair', shortTag: 'GUARD' }
};

export const SECTION_NAME_PRESETS: { id: string; name: string; tradition: string; names: SectionNamesMap }[] = [
    {
        id: 'sonic_boom',
        name: 'Boom of the South Style',
        tradition: 'Jackson / Mississippi 5th Quarter',
        names: {
            BRASS: 'Sonic Brass',
            TRUMPET: 'Soulful Screamers',
            TROMBONE: 'Bone Crushers',
            TUBA: 'Sonic Boom Tubas',
            WOODWINDS: 'Velvet Winds',
            DRUMLINE: 'Cold Steel',
            SNARE: 'Heartless Snares',
            TENOR: 'Boom Quads',
            DRUM_MAJOR: 'J-Set Masters',
            MAJORETTES: 'Prancing J-Dolls',
            GUARD: 'Royal Silks'
        }
    },
    {
        id: 'human_jukebox',
        name: 'Jukebox Louisiana Style',
        tradition: 'Baton Rouge / Bayou Classic',
        names: {
            BRASS: 'Jukebox Wall of Sound',
            TRUMPET: 'Bayou High-Notes',
            TROMBONE: 'Slide Mechanics',
            TUBA: 'Deep South Cranks',
            WOODWINDS: 'Cajun Reeds',
            DRUMLINE: 'Funky Battery',
            SNARE: 'Bayou Sticks',
            TENOR: 'Sweeper Quints',
            DRUM_MAJOR: 'Jaguar Conductors',
            MAJORETTES: 'Dancing Dolls',
            GUARD: 'Gold Silks'
        }
    },
    {
        id: 'marching_100',
        name: '100 Florida Show Style',
        tradition: 'Tallahassee / Orange Blossom Classic',
        names: {
            BRASS: 'Rattler Venom Brass',
            TRUMPET: '100 Screaming Leads',
            TROMBONE: 'Slide Artillery',
            TUBA: 'Strike Sousas',
            WOODWINDS: 'Precision Woodwinds',
            DRUMLINE: 'Showstoppers Battery',
            SNARE: 'Strike Snares',
            TENOR: 'Strike Quads',
            DRUM_MAJOR: 'High-Step Commanders',
            MAJORETTES: 'Golden Girls',
            GUARD: 'Crimson & Orange Guard'
        }
    },
    {
        id: 'aristocrat',
        name: 'Aristocrat Heritage Style',
        tradition: 'Nashville / Inaugural Precision',
        names: {
            BRASS: 'Royal Aristocrats',
            TRUMPET: 'Crown Trumpets',
            TROMBONE: 'Noble Trombones',
            TUBA: 'Titan Sousaphones',
            WOODWINDS: 'Symphonic Winds',
            DRUMLINE: 'Blue Precision Line',
            SNARE: 'Royal Snares',
            TENOR: 'Blue Tenors',
            DRUM_MAJOR: 'Grand Marshals',
            MAJORETTES: 'Sophisticated Ladies',
            GUARD: 'Dynasty Flags'
        }
    }
];

export const getSectionDisplayName = (
    source: { sectionNames?: Partial<SectionNamesMap>; identity?: { sectionNames?: Partial<SectionNamesMap> } } | Partial<SectionNamesMap> | undefined | null,
    keyOrAngle?: string | null
): string => {
    const raw = (keyOrAngle || 'WIDE').toUpperCase().trim();
    const map: Partial<SectionNamesMap> =
        source && ('sectionNames' in source || 'identity' in source)
            ? ((source as any).sectionNames || (source as any).identity?.sectionNames || {})
            : ((source as Partial<SectionNamesMap>) || {});

    const normalizeKey = (): SectionKey | null => {
        if (raw === 'BRASS' || raw === 'MELODY' || raw === 'MELLOPHONE' || raw === 'HORNS') return 'BRASS';
        if (raw === 'TRUMPET' || raw === 'TRUMPETS' || raw === 'HIGH_BRASS') return 'TRUMPET';
        if (raw === 'TROMBONE' || raw === 'TROMBONES' || raw === 'BONES') return 'TROMBONE';
        if (raw === 'TUBA' || raw === 'TUBAS' || raw === 'SOUSAPHONE' || raw === 'SOUSAPHONES' || raw === 'LOW_BRASS') return 'TUBA';
        if (raw === 'WOODWINDS' || raw === 'WOODWIND' || raw === 'REEDS' || raw === 'FLUTE' || raw === 'CLARINET' || raw === 'SAX') return 'WOODWINDS';
        if (raw === 'DRUMLINE' || raw === 'PERCUSSION' || raw === 'BATTERY' || raw === 'DRUMS') return 'DRUMLINE';
        if (raw === 'SNARE' || raw === 'SNARES') return 'SNARE';
        if (raw === 'TENOR' || raw === 'TENORS' || raw === 'QUADS' || raw === 'QUINTS') return 'TENOR';
        if (raw === 'DRUM_MAJOR' || raw === 'DM' || raw === 'MAJORS' || raw === 'MACE') return 'DRUM_MAJOR';
        if (raw === 'MAJORETTES' || raw === 'MAJORETTE' || raw === 'DANCE' || raw === 'DANCERS') return 'MAJORETTES';
        if (raw === 'GUARD' || raw === 'COLOR_GUARD' || raw === 'FLAGS') return 'GUARD';
        return null;
    };

    const key = normalizeKey();
    if (key) {
        return map[key]?.trim() || DEFAULT_SECTION_NAMES[key];
    }
    if (raw === 'CROWD') return 'Stadium Crowd';
    if (raw === 'DRILL') return 'Drill Formations';
    if (raw === 'SOLO') return 'Featured Soloist';
    return 'Full Band Wide Cam';
};
export const ADVISOR_DATA: Advisor = { name: "Dr. Roberts", gender: 'Female', dialogue: ["GPA affects your eligibility.", "Watch your energy levels."] };
export const JOBS: Job[] = [{ id: 'job_burger', title: 'Burger Flipper', wage: 40, energyCost: 30, description: 'Greasy but pays.', sceneType: 'WORK_BURGER' }];
export const DEFAULT_OUTFITS: DirectorOutfit[] = [{ id: 'do_default', name: 'Standard Uniform', topColor: '#ffffff', bottomColor: '#000000', style: 'casual', topId: 'top_basic_tee', bottomId: 'bot_jeans', accentColor: '#fbbf24' }];
export const INITIAL_MEDIA: MediaPost[] = [
    {
        id: 'post_init_fanfare_brass',
        author: 'Brass Fanfare Weekly',
        handle: '@brass_fanatic',
        content: 'SECTION FANFARE 🎺🔥: Wait till you hear the Trumpet Screamers & Trombones locking into that intro chord — straight chills all the way up to the press box!!',
        likes: 4580,
        shares: 1120,
        timestamp: '12m ago',
        type: 'FAN_REACTION',
        mediaVibe: 'FANFARE',
        featuredSection: 'TRUMPET',
        mediaType: 'VIDEO',
        photoScene: 'TRUMPET',
        photoCaption: 'TRUMPET FANFARE · SCREAMER ALERT',
        photoFilter: 'GOLD_HOUR',
        photoCredit: '@SidelineLensHBCU',
        visualStyle: 'bg-amber-950',
        sentiment: 'POSITIVE',
        avatarColor: '#eab308'
    },
    {
        id: 'post_init_glaze_1',
        author: 'DayOne Band Stan',
        handle: '@CertifiedGlazer',
        content: "I'm officially retiring from comparing marching bands — this squad is generational. Hang every shako, drumstick, and tuba bell in the Hall of Fame right now 😭👑🔥",
        likes: 5340,
        shares: 1390,
        timestamp: '18m ago',
        type: 'FAN_REACTION',
        mediaVibe: 'GLAZE',
        sentiment: 'POSITIVE',
        avatarColor: '#22c55e'
    },
    {
        id: 'post_init_hater_1',
        author: 'Salty Spectator',
        handle: '@SaltySec210',
        content: "Okay we get it y'all ranked up again 😭 why the brass gotta blow every stadium speaker into orbit?? Let another school win a trophy for once 🙄💀",
        likes: 412,
        shares: 88,
        timestamp: '24m ago',
        type: 'SOCIAL',
        mediaVibe: 'HATER',
        featuredSection: 'BRASS',
        sentiment: 'NEGATIVE',
        avatarColor: '#f97316'
    },
    {
        id: 'post_init_photo_full',
        author: 'Sideline Lens Collective',
        handle: '@SidelineLensHBCU',
        content: 'TUNNEL WALKOUT 📸 Stadium lights hit different when the Drum Major raises that mace at the 50-yard line. Unreal presence all night.',
        likes: 4120,
        shares: 980,
        timestamp: '35m ago',
        type: 'SOCIAL',
        mediaVibe: 'FANFARE',
        featuredSection: 'DRUM_MAJOR',
        mediaType: 'PHOTO',
        photoScene: 'FULL_BAND',
        photoCaption: '50-YARD LINE WALKOUT · STADIUM LIGHTS',
        photoFilter: 'STADIUM_LIGHTS',
        photoCredit: '@SidelineLensHBCU',
        sentiment: 'POSITIVE',
        avatarColor: '#eab308'
    },
    {
        id: 'post_init_fanfare_woodwinds',
        author: 'Symphonic Yard Dispatch',
        handle: '@WoodwindDaily',
        content: 'WOODWIND SECTION FANFARE 🪈✨: Shoutout the Piccolos, Flutes, Clarinets & Saxes cutting right through full stadium sound with spotless 16th-note runs!',
        likes: 2890,
        shares: 610,
        timestamp: '48m ago',
        type: 'FAN_REACTION',
        mediaVibe: 'FANFARE',
        featuredSection: 'WOODWINDS',
        mediaType: 'PHOTO',
        photoScene: 'WOODWINDS',
        photoCaption: 'WOODWIND FANFARE · PRECISION REEDS',
        photoFilter: 'STADIUM_LIGHTS',
        photoCredit: '@HalftimeFramez',
        sentiment: 'POSITIVE',
        avatarColor: '#10b981'
    },
    {
        id: 'post_init_video_1',
        author: 'Rival Drumline',
        handle: '@rival_snares',
        content: 'RAW FOOTAGE 🎥: Our snareline warming up at 136 BPM before morning block. Try not to blink 🥁💀 #DrumlineBattle #CleanHands',
        likes: 1240,
        shares: 310,
        timestamp: '1h ago',
        type: 'RIVAL',
        mediaVibe: 'RIVAL',
        featuredSection: 'SNARE',
        mediaType: 'VIDEO',
        visualStyle: 'bg-red-950',
        sentiment: 'NEGATIVE',
        avatarColor: '#dc2626'
    },
    {
        id: 'post_init_photo_drumline',
        author: 'Battery Flicks',
        handle: '@GridironCadence',
        content: 'DRUMLINE FANFARE 🥁🚨: Snare, chest tenor, and bass line locked in side-by-side before kickoff. The tape jobs and stick heights look straight out of a magazine cover.',
        likes: 3680,
        shares: 845,
        timestamp: '1h ago',
        type: 'FAN_REACTION',
        mediaVibe: 'FANFARE',
        featuredSection: 'DRUMLINE',
        mediaType: 'PHOTO',
        photoScene: 'DRUMLINE',
        photoCaption: 'HEAVY BATTERY · PRE-GAME SHED',
        photoFilter: 'GRITTY_NOIR',
        photoCredit: '@GridironCadence',
        sentiment: 'POSITIVE',
        avatarColor: '#10b981'
    },
    {
        id: 'post_init_hater_2',
        author: 'Tired Timeline',
        handle: '@OverratedTracker',
        content: "If I see one more glaze clip of that drumline cadence on my feed I'm muting everybody 😭 judges definitely sliding bonus points because nobody is THAT locked in 🙄 (lowkey snare break was crazy tho 😒)",
        likes: 540,
        shares: 112,
        timestamp: '1h ago',
        type: 'SOCIAL',
        mediaVibe: 'HATER',
        featuredSection: 'DRUMLINE',
        sentiment: 'NEGATIVE',
        avatarColor: '#dc2626'
    },
    {
        id: 'post_init_fanfare_trombones',
        author: 'Low-Mid Brass Wire',
        handle: '@SlideNationHQ',
        content: 'TROMBONE SECTION FANFARE 📯🔥: Synchronized slide blasts shaking the entire lower bowl! Check the glare off those bells under stadium lights.',
        likes: 2710,
        shares: 530,
        timestamp: '2h ago',
        type: 'FAN_REACTION',
        mediaVibe: 'FANFARE',
        featuredSection: 'TROMBONE',
        mediaType: 'PHOTO',
        photoScene: 'TROMBONES',
        photoCaption: 'SLIDE ARTILLERY · TROMBONE FANFARE',
        photoFilter: 'GOLD_HOUR',
        photoCredit: '@YardPressVisuals',
        sentiment: 'POSITIVE',
        avatarColor: '#ea580c'
    },
    {
        id: 'post_init_rival_1',
        author: 'Rival Band Media',
        handle: '@rival_official',
        content: 'Band camp recap: Drill is clean, charts are memorized. Meanwhile heard the band across town is still stuck on Set 4 👀☕️ #CantRelate',
        likes: 428,
        shares: 67,
        timestamp: '2h ago',
        type: 'RIVAL',
        mediaVibe: 'RIVAL',
        sentiment: 'NEGATIVE',
        avatarColor: '#ef4444'
    },
    {
        id: 'post_init_photo_tuba',
        author: 'Yard Press Photo',
        handle: '@YardPressVisuals',
        content: 'SOUSA SECTION FANFARE 📯🏆: Golden-hour flick of the Sousaphone & Low Brass wall standing tall in the stands. You could feel the 808 rumble through the concrete.',
        likes: 2940,
        shares: 615,
        timestamp: '2h ago',
        type: 'NEWS',
        mediaVibe: 'FANFARE',
        featuredSection: 'TUBA',
        mediaType: 'PHOTO',
        photoScene: 'TUBA',
        photoCaption: 'SOUSA WALL · FIFTH QUARTER READY',
        photoFilter: 'GOLD_HOUR',
        photoCredit: '@YardPressVisuals',
        sentiment: 'POSITIVE',
        avatarColor: '#3b82f6'
    },
    {
        id: 'post_init_glaze_2',
        author: 'Section 108 Believer',
        handle: '@5thQuarterStan',
        content: "Zero exaggeration: I paid $40 for a stadium ticket just to watch the tuba section sway in the 3rd quarter. Pure goosebumps 😭🙏📯",
        likes: 3190,
        shares: 740,
        timestamp: '3h ago',
        type: 'FAN_REACTION',
        mediaVibe: 'GLAZE',
        featuredSection: 'TUBA',
        sentiment: 'POSITIVE',
        avatarColor: '#0284c7'
    },
    {
        id: 'post_init_photo_majorettes',
        author: 'Halftime Framez',
        handle: '@HalftimeFramez',
        content: 'AUXILIARY FANFARE ✨👑: Spotlight locked on the Majorettes & Color Guard mid-break. Sharp lines, full stride, pure showtime grace.',
        likes: 3190,
        shares: 790,
        timestamp: '3h ago',
        type: 'SOCIAL',
        mediaVibe: 'FANFARE',
        featuredSection: 'MAJORETTES',
        mediaType: 'PHOTO',
        photoScene: 'MAJORETTES',
        photoCaption: 'CENTER SPOTLIGHT · AUXILIARY FEATURE',
        photoFilter: 'FIFTH_QUARTER',
        photoCredit: '@HalftimeFramez',
        sentiment: 'POSITIVE',
        avatarColor: '#ec4899'
    },
    {
        id: 'post_init_rival_dir',
        author: 'Rival Director',
        handle: '@Director_Rival',
        content: 'Friendly reminder to neighboring programs: loud volume is not a substitute for accurate pitch center. Hydrate and tune your horns 🙏',
        likes: 312,
        shares: 44,
        timestamp: '4h ago',
        type: 'RIVAL',
        mediaVibe: 'RIVAL',
        sentiment: 'NEGATIVE',
        avatarColor: '#b91c1c'
    },
    {
        id: 'post_init_video_3',
        author: 'HBCU Band Zone',
        handle: '@FifthQuarterHype',
        content: 'STADIUM LEAK 🔊: Lead trumpet player hitting triple-high C during 5th quarter stand battle! Turn your volume ALL the way up 🎺🚀',
        likes: 3410,
        shares: 890,
        timestamp: '5h ago',
        type: 'SOCIAL',
        mediaVibe: 'GLAZE',
        featuredSection: 'TRUMPET',
        mediaType: 'VIDEO',
        visualStyle: 'bg-amber-950',
        sentiment: 'POSITIVE',
        avatarColor: '#f59e0b'
    },
    {
        id: 'post_init_news',
        author: 'Band Daily Wire',
        handle: '@MarchingDaily',
        content: 'POLL: Which rivalry matchup are you most hyped for this season? The sneak disses on MeTube and InstaTweet have already begun!',
        likes: 890,
        shares: 120,
        timestamp: '6h ago',
        type: 'NEWS',
        mediaVibe: 'NEWS',
        sentiment: 'POSITIVE',
        avatarColor: '#3b82f6'
    }
];
export const INITIAL_MOMENTS: Moment[] = [];
export const INITIAL_PHONE_SETTINGS: PhoneSettings = { wallpaper: 'wp_dark', theme: 'dark' };
export const DEFAULT_DM_UNIFORM: Uniform = { id: 'u_dm_default', name: 'Drum Major Uniform', jacketColor: '#ffffff', pantsColor: '#ffffff', hatColor: '#ffffff', plumeColor: '#fbbf24', hatStyle: 'tall_shako', jacketStyle: 'military', pantsStyle: 'bibbers', styleId: 0, isDrumMajor: true, capeStyle: 'long', hasGauntlets: true, hasSpats: true, hasShoulderCords: true, shoulderCordColor: '#fbbf24', hatVariant: 1, jacketVariant: 1 };
export const DEFAULT_MAJORETTE_UNIFORM: Uniform = { id: 'u_maj_default', name: 'Majorette Uniform', jacketColor: '#ef4444', pantsColor: '#ef4444', hatColor: '#ef4444', plumeColor: '#ffffff', hatStyle: 'none', jacketStyle: 'bodysuit', pantsStyle: 'leggings', styleId: 0, hasSpats: true };
export const DEFAULT_GUARD_UNIFORM: Uniform = { id: 'u_guard_default', name: 'Color Guard Uniform', jacketColor: '#ef4444', pantsColor: '#000000', hatColor: '#ef4444', plumeColor: '#ffffff', hatStyle: 'beret', jacketStyle: 'tunic', pantsStyle: 'leggings', styleId: 0 };
export const generateProceduralLogo = (primary: string, secondary: string, text: string = "AB", seedKey: string = ""): string[] => {
    const size = 16;
    const grid = Array(size * size).fill('transparent');
    const setPx = (x: number, y: number, color: string) => {
        if (x >= 0 && x < size && y >= 0 && y < size) {
            grid[y * size + x] = color;
        }
    };
    const key = (seedKey || text || 'AB');
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
        hash = (hash * 31 + key.charCodeAt(i)) | 0;
    }
    hash = Math.abs(hash);
    const shape = hash % 4; // 0: Shield, 1: Diamond, 2: Crest Hexagon, 3: Crown Shield
    const split = (hash >> 2) % 3; // 0: diagonal, 1: vertical, 2: chevron band

    const getLum = (hex: string) => {
        const c = hex.replace('#', '');
        if (c.length !== 6) return 0.5;
        return (
            0.2126 * parseInt(c.slice(0, 2), 16) +
            0.7152 * parseInt(c.slice(2, 4), 16) +
            0.0722 * parseInt(c.slice(4, 6), 16)
        ) / 255;
    };
    const outline = '#09090b';
    const trim = getLum(secondary) > 0.78 ? '#f8fafc' : secondary;
    const highlight = getLum(primary) > 0.72 && getLum(secondary) > 0.72 ? '#0f172a' : '#ffffff';

    const inShape = (x: number, y: number, pad = 0): boolean => {
        const cx = 7.5;
        const dx = Math.abs(x - cx);
        if (shape === 1) {
            // Diamond crest
            return dx + Math.abs(y - 7.5) <= 7.2 - pad;
        }
        if (shape === 2) {
            // Hex badge
            if (y < 1 + pad || y > 14 - pad) return false;
            const maxW = y < 4 ? 4.5 + (y - 1) * 1.1 : y > 11 ? 7.5 - (y - 11) * 1.3 : 6.8;
            return dx <= maxW - pad;
        }
        // Classic shield (0) & crowned shield (3)
        if (y < (shape === 3 ? 2 : 1) + pad || y > 14 - pad) return false;
        if (y <= 8) return dx <= 6.5 - pad;
        const t = (y - 8) / 6.5;
        return dx <= (6.5 - pad) * (1 - t * t * 0.92);
    };

    // Draw outer dark border, trim ring, and split field
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (!inShape(x, y, 0)) continue;
            if (!inShape(x, y, 0.9)) {
                setPx(x, y, outline);
            } else if (!inShape(x, y, 2.0)) {
                setPx(x, y, trim);
            } else {
                const isAlt =
                    split === 0
                        ? x + y > 15
                        : split === 1
                            ? x >= 8
                            : Math.abs(y - 11 + Math.abs(x - 7.5) * 0.5) < 1.3;
                setPx(x, y, isAlt ? secondary : primary);
            }
        }
    }

    // Crown notch on top for shape 3
    if (shape === 3) {
        setPx(4, 1, trim);
        setPx(7, 0, trim);
        setPx(8, 0, trim);
        setPx(11, 1, trim);
        setPx(7, 1, highlight);
        setPx(8, 1, highlight);
    }

    // Top sparkle dot
    setPx(7, 3, highlight);
    setPx(8, 3, highlight);

    // Draw centered 2-letter monogram with crisp 1px dark shadow
    const chars = text.replace(/[^a-zA-Z0-9]/g, '').substring(0, 2).toUpperCase().split('');
    if (chars.length > 0) {
        const totalWidth = chars.length * 3 + (chars.length - 1);
        const startX = Math.floor((size - totalWidth) / 2);
        const startY = 6;
        // Shadow pass
        let sx = startX;
        chars.forEach((char) => {
            const bitmap = TINY_FONT[char] || TINY_FONT[' '];
            for (let i = 0; i < 15; i++) {
                if (bitmap[i] === 1) {
                    const col = i % 3;
                    const row = Math.floor(i / 3);
                    setPx(sx + col + 1, startY + row + 1, outline);
                }
            }
            sx += 4;
        });
        // Foreground letter pass
        let fx = startX;
        chars.forEach((char) => {
            const bitmap = TINY_FONT[char] || TINY_FONT[' '];
            for (let i = 0; i < 15; i++) {
                if (bitmap[i] === 1) {
                    const col = i % 3;
                    const row = Math.floor(i / 3);
                    setPx(fx + col, startY + row, highlight);
                }
            }
            fx += 4;
        });
    }

    return grid;
};

export const SCHOOL_PRESETS = [ 
    { name: 'Bayou Crest University', mascot: 'Panthers', primary: '#fbbf24', secondary: '#000000', band: 'The Brass Hurricane', type: 'College' as const, logo: generateProceduralLogo('#fbbf24', '#000000', 'BC', 'col_southern') }, 
    { name: 'Suncoast A&M', mascot: 'Vipers', primary: '#f97316', secondary: '#22c55e', band: 'The Marching 120', type: 'College' as const, logo: generateProceduralLogo('#f97316', '#22c55e', 'SC', 'col_famu') }, 
    { name: 'Tidewater State', mascot: 'Sentinels', primary: '#22c55e', secondary: '#fbbf24', band: 'Emerald Legion', type: 'College' as const, logo: generateProceduralLogo('#22c55e', '#fbbf24', 'TW', 'col_nsu') }, 
    { name: 'Brazos Valley A&M', mascot: 'Wolves', primary: '#a855f7', secondary: '#fbbf24', band: 'Lightning Storm', type: 'College' as const, logo: generateProceduralLogo('#a855f7', '#fbbf24', 'BV', 'col_pvam') }, 
    { name: 'Cumberland State', mascot: 'Tigers', primary: '#3b82f6', secondary: '#ffffff', band: 'Crown Jewel of Bands', type: 'College' as const, logo: generateProceduralLogo('#3b82f6', '#ffffff', 'CS', 'col_tsu') } 
];
export const generateOpponentIdentity = (name: string): { identity: BandIdentity, uniform: Uniform } => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const matched = SCHOOLS_DATA.find(s => s.name.toLowerCase() === name.toLowerCase());
    const colorIndex1 = Math.abs(hash) % COLORS.length;
    const colorIndex2 = Math.abs(hash >> 3) % COLORS.length;
    const primary = matched?.colors[0] || COLORS[colorIndex1].hex;
    const secondary = matched?.colors[1] || COLORS[colorIndex2 === colorIndex1 ? (colorIndex1 + 1) % COLORS.length : colorIndex2].hex;
    const hatStyles: Uniform['hatStyle'][] = ['shako', 'tall_shako', 'aussie', 'busby', 'visor_cap', 'stetson'];
    const jacketStyles: Uniform['jacketStyle'][] = ['double_breasted', 'chevron_coat', 'regal_tunic', 'diamond_crest', 'hbcu_heritage', 'military', 'sash'];
    const pantsStyles: Uniform['pantsStyle'][] = ['double_stripe', 'tux_stripe', 'bibbers', 'regular'];
    const matchedUniform = matched ? getSchoolUniform(matched) : undefined;
    const hatStyle = matchedUniform?.hatStyle || hatStyles[Math.abs(hash) % hatStyles.length];
    const jacketStyle = matchedUniform?.jacketStyle || jacketStyles[Math.abs(hash >> 2) % jacketStyles.length];
    const pantsStyle = matchedUniform?.pantsStyle || pantsStyles[Math.abs(hash >> 4) % pantsStyles.length];
    const mascot = matched?.mascot || MASCOTS[Math.abs(hash) % MASCOTS.length];
    const initials = name
        .replace(/University|College|High School|High|Institute|Academy/gi, ' ')
        .trim()
        .split(/\s+/)
        .map(w => w[0] || '')
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'HS';
    return {
        identity: {
            schoolName: name,
            schoolType: matched?.type || 'High School',
            mascot,
            primaryColor: primary,
            secondaryColor: secondary,
            useSchoolLogo: true,
            schoolLogo: generateProceduralLogo(primary, secondary, initials, matched?.id || name),
            schoolLogoText: initials,
            sectionNames: matched?.sectionNames ? { ...matched.sectionNames } : undefined,
        },
        uniform: matchedUniform ? {
            ...matchedUniform,
            id: `opp_${name}`,
            name,
        } : {
            id: `opp_${name}`,
            name,
            jacketColor: primary,
            pantsColor: Math.abs(hash) % 2 === 0 ? '#f8fafc' : '#0f172a',
            hatColor: primary,
            plumeColor: secondary,
            accentColor: secondary,
            hatStyle,
            jacketStyle,
            pantsStyle,
            hasEpaulettes: Math.abs(hash) % 2 === 0,
            hasBaldric: Math.abs(hash >> 1) % 2 === 0,
            hasGauntlets: true,
            hasSpats: true,
            isDrumMajor: false
        }
    };
};
export const VIDEO_TITLES = [ "INSANE DRUMLINE BATTLE VS {rivalName}", "{bandName} FULL SHOW 2024 (HIGH CAM)", "TRUMPET SCREAMER COMPILATION", "Band Director Reacts to {bandName}", "Day in the Life: Marching Band", "Why {bandName} is UNDEFEATED" ];
export const CREDITS_DATA = [ { role: "Lead Developer", name: "You" }, { role: "Art Direction", name: "CSS & Tailwind" }, { role: "Music Engine", name: "Web Audio API" }, { role: "Special Thanks", name: "React Community" } ];
export const RIVAL_CHANTS = [ "HEY {bandName}! PACK IT UP!", "{mascot} AIN'T LOUD! WE LOUD!", "GET BACK ON THE BUS!", "WE READY! Y'ALL AIN'T READY!", "CAN'T HEAR YOU! TOO QUIET!", "WHO RUN THE YARD? WE RUN THE YARD!", "YOUR HORN LINE IS WEAK! PURE TRASH!", "DON'T START NOTHIN', WON'T BE NOTHIN'!", "WE THE REAL {mascot}! Y'ALL IMPOSTORS!" ];
export const PLAY_TYPES = ['RUN', 'PASS', 'KICK', 'PUNT', 'FG'];
export const PENALTIES = ['HOLDING', 'OFFSIDES', 'FALSE START', 'PASS INTERFERENCE'];
