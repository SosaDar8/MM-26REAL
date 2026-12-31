
// ... existing imports ...
export enum GamePhase {
  TITLE = 'TITLE',
  BOARD_MEETING = 'BOARD_MEETING',
  SEASON_END = 'SEASON_END',
  WALK_IN = 'WALK_IN',
  HOME = 'HOME',
  CAREER_HUB = 'CAREER_HUB',
  CAMPUS_MAP = 'CAMPUS_MAP',
  ADVISOR = 'ADVISOR',
  CAREER_SETUP = 'CAREER_SETUP',
  EDITOR = 'EDITOR',
  PERFORMANCE = 'PERFORMANCE',
  STAND_BATTLE = 'STAND_BATTLE',
  BAND_OFFICE = 'BAND_OFFICE', 
  MANAGEMENT = 'MANAGEMENT', 
  RECRUITMENT = 'RECRUITMENT', 
  AUDITION = 'AUDITION',
  ALUMNI_HUB = 'ALUMNI_HUB',
  TUTORIAL = 'TUTORIAL',
  CUSTOMIZATION = 'CUSTOMIZATION',
  UNIFORM_EDITOR = 'UNIFORM_EDITOR',
  AVATAR_EDITOR = 'AVATAR_EDITOR',
  LOGO_EDITOR = 'LOGO_EDITOR',
  BANNER_EDITOR = 'BANNER_EDITOR',
  INSTRUMENT_DESIGNER = 'INSTRUMENT_DESIGNER', 
  STORE = 'STORE', 
  LOADING = 'LOADING',
  PEP_TALK = 'PEP_TALK',
  GAME_DAY = 'GAME_DAY',
  PRACTICE = 'PRACTICE',
  QUESTS = 'QUESTS',
  ACHIEVEMENTS = 'ACHIEVEMENTS',
  MUSIC_LIBRARY = 'MUSIC_LIBRARY',
  MEDIA = 'MEDIA', 
  VIDEO_APP = 'VIDEO_APP',
  MOMENTS = 'MOMENTS',
  CREDITS = 'CREDITS',
  BUS_RIDE = 'BUS_RIDE',
  COMMUNITY_HUB = 'COMMUNITY_HUB',
  MASS_BAND = 'MASS_BAND',
  ONLINE_LEAGUE = 'ONLINE_LEAGUE'
}

export type GameMode = 'DIRECTOR' | 'CAREER';

export type BandPose =
  | 'NONE'
  | 'SNARE_LEAN'
  | 'STICK_CROSS'
  | 'STICK_UP'
  | 'DM_BACKBEND'
  | 'HORN_ARCH'
  | 'PLAYING';

export enum BandStyle {
  SHOW = 'Show-Style',
  MILITARY = 'Traditional/Military'
}

export enum DirectorTrait {
  TACTICAL = 'Tactical',
  SHOWMAN = 'Showman',
  CREATIVE = 'Creative',
  DISCIPLINED = 'Disciplined'
}

export enum InstrumentType {
  PICCOLO = 'Piccolo',
  FLUTE = 'Flute',
  CLARINET = 'Clarinet',
  SAX = 'Saxophone',
  TRUMPET = 'Trumpet',
  MELLOPHONE = 'Mellophone',
  TROMBONE = 'Trombone',
  BARITONE = 'Baritone',
  TUBA = 'Tuba',
  SNARE = 'Snare',
  TENOR_QUADS = 'Quads/Quints', 
  TENOR_CHEST = 'Single Tenor (Chest)',
  TENOR_WAIST = 'Waist Tenor',
  BASS = 'Bass Drum',
  CYMBAL = 'Cymbals',
  GUARD = 'Color Guard',
  MAJORETTE = 'Majorette / Dance',
  MACE = 'Drum Major Mace' 
}

export interface TransformConfig {
    scaleX: number;
    scaleY: number;
    x: number;
    y: number;
    zIndex?: number;
}

export interface Appearance {
    skinColor: string;
    hairStyle: number | string;
    hairColor: string;
    bodyType: 'slim' | 'average' | 'heavy';
    accessoryId: number | string;
    // Facial Features
    eyeId?: number | string;
    eyeColor?: string;
    eyebrowId?: number | string;
    mouthId?: number | string;
    facialHairId?: number | string;
    glassesId?: number | string;
    
    hairScale?: number;
    height?: number; // 0.9 to 1.1 scale factor
    // Advanced Transforms
    hairTransform?: TransformConfig;
    hatTransform?: TransformConfig;
    accessoryTransform?: TransformConfig;
    
    // Detailed Facial Transforms
    eyesTransform?: TransformConfig;
    browsTransform?: TransformConfig;
    facialHairTransform?: TransformConfig;
    glassesTransform?: TransformConfig;
}

export interface DirectorOutfit {
    id: string;
    name: string;
    topColor: string;
    bottomColor: string;
    secondaryColor?: string; // New field
    hatColor?: string;
    shoeColor?: string;
    style: 'suit' | 'tracksuit' | 'casual' | 'hbcu_heritage'; 
    topId?: string; 
    bottomId?: string;
    hatId?: string;
    accentColor?: string; 
    logoPlacement?: LogoPlacement;
    greekLetters?: string;
    orgType?: 'FRATERNITY' | 'SORORITY';
}

export interface LogoPlacement {
    enabled: boolean;
    logoType?: 'SCHOOL' | 'BAND' | 'CUSTOM' | 'NONE';
    position: 'CHEST_LEFT' | 'CHEST_CENTER' | 'BACK' | 'HAT' | 'CAPE' | 'CHESTPLATE';
    size: 'SMALL' | 'MEDIUM' | 'LARGE';
    applyTo: 'UNIFORM' | 'CASUAL' | 'BOTH';
    customText?: string;
    textOrientation?: 'HORIZONTAL' | 'VERTICAL' | 'DIAGONAL';
    font?: string;
    fontColor?: string;
    xOffset?: number;
    yOffset?: number;
    logoXOffset?: number;
    logoYOffset?: number;
    logoXScale?: number;
    logoYScale?: number;
    textXOffset?: number;
    textYOffset?: number;
    textScale?: number;
}

export interface MaceDesign {
    id: string;
    headShape: 'GLOBE' | 'EAGLE' | 'SPEAR';
    headColor: string; 
    shaftColor: string; 
    cordPrimary: string;
    cordSecondary: string;
    ferruleColor: string; 
    finish: 'MATTE' | 'SHINY' | 'CHROME' | 'GOLD' | 'WORN';
}

export interface InstrumentDesign {
    id: string;
    type: 'BRASS' | 'WOODWIND' | 'PERCUSSION';
    primaryColor: string; 
    secondaryColor: string; 
    detailColor?: string; 
    snareSlingColor?: string;
    bassSlingColor?: string;
    chestTenorSlingColor?: string;
    legTenorSlingColor?: string;
    stickTapeColor?: string;
    stickTapeSecondaryColor?: string;
    finish: 'MATTE' | 'SHINY' | 'CHROME' | 'GOLD' | 'WORN';
    decalId?: string;
}

export type SnareTuningType = 'HIGH_TENSION' | 'HBCU_TRADITIONAL' | 'FAT_LOW_POCKET' | 'CRANKED_TRAP';
export type TenorTuningType = 'MODERN_QUINTS' | 'SINGLE_CHEST_TENOR' | 'WAIST_TENORS' | 'CRANKED_SPOCK';
export type BassTuningType = 'TONAL_BASS' | 'DROP_BASS' | 'PUNCHY_DCI' | 'OPEN_RESONANT';
export type AcousticEnvironment = 'STUDIO' | 'GYM' | 'FIELD' | 'STADIUM_DOME';

export interface DrumTuningSettings {
    snare: SnareTuningType;
    tenor: TenorTuningType;
    bass: BassTuningType;
    snarePitchOffset?: number;
    tenorPitchOffset?: number;
    bassPitchOffset?: number;
    muffleAmount?: number;
    acousticEnvironment?: AcousticEnvironment;
    bleacherReverbMix?: number; // 0 to 100
}

export interface PerformanceGradeOverviewData {
    letterGrade: 'S+' | 'A' | 'B' | 'C' | 'D' | 'F';
    rankTitle: string;
    isVictory: boolean;
    playerScore: number;
    opponentScore: number;
    opponentName?: string;
    accuracy: number;
    maxCombo: number;
    hitNotes: number;
    totalNotes: number;
    crowdEnergy: number;
    standingOvation: boolean;
    goodParts: string[];
    messUps: string[];
    judgeCommentary: string;
    judgeName: string;
    fansGained: number;
    fundsEarned: number;
    trackTitle: string;
    perfectHits?: number;
    greatHits?: number;
    goodHits?: number;
    missCount?: number;
    earlyHits?: number;
    lateHits?: number;
    crankHits?: number;
    decibels?: number;
    crowdReactionQuote?: string;
    directorTitle?: string;
}

export interface Uniform {
    id: string;
    name: string;
    jacketColor: string;
    pantsColor: string;
    hatColor: string;
    plumeColor: string;
    accentColor?: string; 
    shoeColor?: string;
    gloveColor?: string;
    hatStyle: 'shako' | 'stetson' | 'beret' | 'cap' | 'none' | 'tall_shako' | 'bearskin' | 'bowler' | 'fedora' | 'trilby' | 'pride_hat' | 'bucket' | 'aussie' | 'busby' | 'visor_cap'; 
    jacketStyle: 'classic' | 'sash' | 'vest' | 'military' | 'tracksuit' | 'tshirt' | 'suit' | 'polo' | 'hoodie' | 'varsity' | 'frat_jacket' | 'hbcu_heritage' | 'windbreaker' | 'bodysuit' | 'bodysuit_no_sleeves' | 'dress' | 'tunic' | 'unitard' | 'tuxedo' | 'blazer' | 'sweater' | 'tank_top' | 'crop_top' | 'pride_shirt' | 'double_breasted' | 'chevron_coat' | 'regal_tunic' | 'diamond_crest';
    pantsStyle: 'regular' | 'shorts' | 'slacks' | 'bibbers' | 'leggings' | 'leggings_transparent' | 'sweatpants' | 'jeans' | 'skirt' | 'kilt' | 'pride_pants' | 'double_stripe' | 'tux_stripe';
    styleId?: number; 
    logoPlacement?: LogoPlacement; 
    isDrumMajor?: boolean;
    topId?: string;
    bottomId?: string;
    hatId?: string;
    // Updated Cape Logic
    capeStyle?: 'none' | 'short' | 'long' | 'side'; 
    hasCape?: boolean; // Deprecated, kept for backward compatibility load
    hasGauntlets?: boolean;
    hasSpats?: boolean;
    hasShoulderCords?: boolean;
    shoulderCordColor?: string;
    hasEpaulettes?: boolean;
    epauletteColor?: string;
    hasBaldric?: boolean;
    baldricColor?: string;
    hasWaistSash?: boolean;
    waistSashColor?: string;
    hasShakoTassel?: boolean;
    hasBootCuffs?: boolean;
    plumeStyle?: 'classic' | 'feather' | 'tall_burst' | 'fountain';
    capeColor?: string;
    chestPlate?: boolean;
    chestPlateColor?: string;
    tieColor?: string; // New slot for tie color
    backDesign?: string; // New slot for back design
    // Advanced Transforms
    hatVariant?: number; // 0 = OG, 1 = Variant B, 2 = Variant C
    jacketVariant?: number;
    pantsVariant?: number;
    hatTransform?: TransformConfig;
    jacketTransform?: TransformConfig;
    pantsTransform?: TransformConfig;
    chestPlateTransform?: TransformConfig;
}

export interface Director {
  name: string;
  gender: 'MALE' | 'FEMALE';
  trait: DirectorTrait;
  appearance: Appearance;
  currentOutfitId: string;
  outfits: DirectorOutfit[];
}

export type SectionKey =
  | 'BRASS'
  | 'TRUMPET'
  | 'TROMBONE'
  | 'TUBA'
  | 'WOODWINDS'
  | 'DRUMLINE'
  | 'SNARE'
  | 'TENOR'
  | 'DRUM_MAJOR'
  | 'MAJORETTES'
  | 'GUARD';

export type SectionNamesMap = Record<SectionKey, string>;

export interface BandIdentity {
  schoolName: string;
  schoolType: 'High School' | 'College'; 
  location?: string;
  foundingYear?: number;
  mascot: string;
  primaryColor: string;
  secondaryColor: string;
  schoolLogo?: string[];
  bandLogo?: string[];
  schoolLogoText?: string;
  bandLogoText?: string;
  bannerSchoolName?: string;
  bannerBandName?: string;
  bannerLocation?: string;
  bannerQuote?: string;
  bannerText?: string;
  bannerPrimaryColor?: string;
  bannerSecondaryColor?: string;
  bannerLogo?: string;
  useSchoolLogo: boolean;
  bandName?: string;
  directorName?: string;
  schoolLocation?: string;
  schoolStyle?: BandStyle;
  sectionNames?: SectionNamesMap;
}

export interface BandMember {
  id: string;
  name: string;
  instrument: InstrumentType;
  marchSkill: number; 
  playSkill: number; 
  showmanship: number; 
  salary: number;
  appearance: Appearance;
  archetype?: 'Prodigy' | 'Grinder' | 'Showoff' | 'Stoic';
  bio?: string;
  isOG?: boolean;
  status?: 'P1' | 'P2' | 'P3' | 'P4' | 'P5'; 
  directorNote?: string;
  chemistry?: number; // 0-100 Relationship with section
  rarity?: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
}

export interface FormationPoint {
  id: string;
  x: number; 
  y: number; 
  memberId?: string;
}

export interface DrillFrame {
    id: string;
    order: number;
    points: FormationPoint[];
    name?: string;
    stepWarnings?: string[]; // Physics analysis
}

export interface Drill {
    id: string;
    name: string;
    frames: DrillFrame[];
    songs?: string[]; // IDs of songs
}

export type DeviceMode = 'PC' | 'MOBILE' | 'TABLET';

export interface Settings {
    masterVolume: number;
    musicVolume: number;
    sfxVolume: number;
    graphicsQuality: 'LOW' | 'MEDIUM' | 'HIGH';
    inputMode: 'PC' | 'MOBILE' | 'TABLET';
    deviceMode?: 'PC' | 'MOBILE' | 'TABLET';
    retroMode: boolean;
    reduceMotion?: boolean;
    disableEffects?: boolean;
    disableRhythmSounds?: boolean;
    keyBindings?: { [key: string]: string };
    enableUniformCost?: boolean;
    difficulty?: 'NORMAL' | 'HARD' | 'HACKER';
    partyMode?: boolean;
    uiScale?: number; // 70 to 140 percent
    defaultArmLength?: number; // base arm length in px (default 64)
    defaultArmWidth?: number; // base arm width in px (default 17)
}

export enum EventType {
    FOOTBALL_GAME = 'Football Game',
    BASKETBALL_GAME = 'Basketball Game',
    PARADE = 'Parade',
    CONCERT = 'Concert',
    BATTLE = 'Battle of Bands',
    HOMECOMING = 'Homecoming',
    FUNDRAISER = 'Fundraiser',
    COMMUNITY = 'Community Event'
}

export interface ScheduleEvent {
    id: string;
    type: EventType;
    name: string;
    opponent?: string;
    isHome?: boolean; 
    isRivalry?: boolean;
    date: number; 
    reward: number;
    completed: boolean;
    level: 'HS' | 'COLLEGE';
    result?: { us: number, them: number, win: boolean };
    seasonPhase?: 'FOOTBALL' | 'OFF_SEASON';
}

export interface QuestRewardData {
    funds?: number;
    fans?: number;
    rep?: number;
    wallet?: number;
    skillPoints?: number;
    xp?: number;
}

export interface Quest {
    id: string;
    title: string;
    description: string;
    current: number;
    target: number;
    reward: string;
    rewardData?: QuestRewardData;
    completed: boolean;
    type: 'DAILY' | 'SEASON' | 'CAREER';
    mode?: GameMode | 'BOTH'; 
}

export type PcWallpaperMode = 'PRESET' | 'BAND_LOGO' | 'SCHOOL_LOGO' | 'ARTWORK' | 'CUSTOM_COLOR' | 'CUSTOM_IMAGE';

export interface PcWallpaperConfig {
    mode: PcWallpaperMode;
    presetId?: 'default' | 'classic' | 'matrix' | 'sunset' | 'hbcu_gold';
    artworkId?: string;
    primaryColor?: string;
    secondaryColor?: string;
    gradientDirection?: 'to bottom right' | 'to right' | 'to bottom' | 'radial';
    customImageDataUrl?: string;
    logoScale?: 'SM' | 'MD' | 'LG';
    tiledLogo?: boolean;
    showIdentityBanner?: boolean;
    dimOverlay?: number;
    imageFit?: 'cover' | 'contain';
}

export interface Achievement {
    id: string;
    name: string;
    description: string;
    icon: string;
    unlocked: boolean;
    dateUnlocked?: string;
    mode?: GameMode | 'BOTH'; 
    rewardItem?: string;
}

export interface SequencerTrack {
    notes: any[]; // Supports numbers or { pitch: number, duration: number, articulations?: string[], dynamics?: string, ornaments?: string[] }
    instrument: string;
}

export type SongCategory = 'HYPE' | 'CADENCE' | 'CALLOUT' | 'CHANT' | 'SHOW';

export interface MusicTrack {
    id: string;
    title: string;
    artist: string;
    bpm: number;
    isCustom: boolean;
    duration: string;
    sequence?: SequencerTrack[];
    audioUrl?: string;
    sheetMusicUrl?: string;
    category: SongCategory;
    lyrics?: string; // New field for Chants
    loopToggle?: boolean; // Controls whether this track should loop
    isSecret?: boolean; // Hidden/Secret track in music library (podcasts & hit songs)
    cadenceSeriesName?: string; // School-unique cadence series name
    schoolMusicKey?: string; // Deterministic school key for signature fight song & cadences
}

export type PhotoScene = 'FULL_BAND' | 'DRUMLINE' | 'TRUMPET' | 'TROMBONES' | 'TUBA' | 'WOODWINDS' | 'MAJORETTES' | 'GUARD' | 'STAND_BATTLE';

export interface MediaPost {
    id: string;
    author: string;
    handle: string;
    content: string;
    likes: number;
    shares?: number;
    timestamp: string;
    type: 'NEWS' | 'SOCIAL' | 'RIVAL' | 'FAN_REACTION';
    mediaVibe?: 'FANFARE' | 'GLAZE' | 'HATER' | 'RIVAL' | 'NEWS';
    featuredSection?: SectionKey;
    mediaType?: 'TEXT' | 'PHOTO' | 'VIDEO'; 
    photoScene?: PhotoScene;
    photoCaption?: string;
    photoFilter?: 'STADIUM_LIGHTS' | 'GOLD_HOUR' | 'GRITTY_NOIR' | 'FIFTH_QUARTER';
    photoCredit?: string;
    visualStyle?: string; 
    sentiment?: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
    avatarColor?: string;
    image?: string; 
    caption?: string;
    videoThumbnail?: string;
    videoDuration?: string;
    commentsCount?: number;
    comments?: Array<{ id: string; author: string; handle: string; text: string; time: string; avatarColor?: string }>;
    profileBio?: string;
    followersCount?: number;
}

export interface Moment {
    id: string;
    title: string;
    date: string;
    description: string;
    thumbnailColor: string; 
    screenshot?: string; 
}

export interface School {
    id: string;
    name: string;
    bandName?: string;
    directorName?: string;
    mascot?: string;
    location?: string;
    type: 'High School' | 'College';
    prestige: number; 
    style: BandStyle;
    colors: [string, string];
    description: string;
    sectionNames?: SectionNamesMap;
    uniformPreset?: Partial<Uniform>;
}

export type PlayerRank = 'ROOKIE' | 'CORE_MEMBER' | 'SECTION_LEADER' | 'DRUM_MAJOR';

export interface Job {
    id: string;
    title: string;
    wage: number; 
    energyCost: number;
    description: string;
    requirements?: string;
    sceneType: 'WORK_BURGER' | 'WORK_BARISTA' | 'WORK_TUTOR';
}

export interface Advisor {
    name: string;
    gender: 'Male' | 'Female';
    dialogue: string[];
}

export type CampusLocationId = 'DORM' | 'BAND_HALL' | 'FIELD' | 'STADIUM' | 'LIBRARY' | 'DINING' | 'JOB_BURGER' | 'JOB_CAFE' | 'JOB_TUTOR' | 'STUDENT_UNION' | 'PARK_LAKE' | 'ARCADE' | 'ADVISOR' | 'SCOUTING' | 'CLUB' | 'SCHOOL' | 'WORK' | 'GREEK_ROW' | 'FRAT_HOUSE';

export interface CampusLocation {
    id: CampusLocationId;
    name: string;
    buildingName?: string;
    x: number; 
    y: number; 
    icon: string;
    isOpen: boolean;
    color: string;
    description?: string;
    activities?: string[];
    category?: 'ACADEMIC' | 'BAND' | 'WORK' | 'SOCIAL' | 'ROMANCE' | 'REST' | 'DINING';
}

export interface Perk {
    id: string;
    name: string;
    description: string;
    cost: number;
    icon: string;
    unlocked: boolean;
    effect: 'ENERGY' | 'SKILL' | 'ACADEMIC' | 'SOCIAL';
    value: number;
}

export interface CareerTimeState {
    hour: number;
    minute: number;
    dayOfWeek: 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
    dayNumber: number;
    period: 'EARLY_REHEARSAL' | 'CLASSES' | 'AFTERNOON_ROAM' | 'BAND_BLOCK' | 'EVENING_ROAM' | 'NIGHT_REST';
}

export interface CareerState {
    playerName: string;
    gender: 'Male' | 'Female' | 'Non-Binary';
    socialGroup?: string; 
    pledgeOrg?: string;
    pledgeStage?: 'NONE' | 'RUSH' | 'PLEDGING' | 'CROSSED';
    pledgeProgress?: number;
    strollSkill?: number;
    lineName?: string;
    playerAppearance: Appearance;
    instrument: InstrumentType;
    level: 'Freshman' | 'Sophomore' | 'Junior' | 'Senior' | string;
    schoolId: string;
    
    energy: number; 
    academics: number; 
    skill: number; 
    directorTrust: number; 
    sectionHype: number; 
    
    xp: number;
    rank: PlayerRank | string;
    rankIndex: number; // 0 = P4, 1 = P3, 2 = P2, 3 = P1, 4 = Section Leader, 5 = Drum Major
    
    week: number;
    timeSlots: number; 
    timeOfDay?: CareerTimeState;

    seenTutorial: boolean;
    hasCompletedOnboarding?: boolean;
    hasCompletedBandCamp?: boolean;
    startingHubTab?: 'DORM' | 'MAP' | 'PRACTICE' | 'SECTION' | 'DATES' | 'JOBS' | 'ACADEMICS' | 'PERKS' | 'GREEK';
    
    casualOutfit: DirectorOutfit; // Current active student outfit
    outfits?: DirectorOutfit[]; // Student's personal wardrobe
    
    messages?: Message[]; // Dedicated student messages/inbox
    unlockedItems?: string[]; // Student unlocked bookstore items
    dormDecor?: string[]; // Placed items in student dorm
    transactions?: Transaction[]; // Student personal budget ledger
    
    currentJob?: Job;
    currentLocation: CampusLocationId;
    wallet: number; 

    romanceLevels?: { [characterId: string]: number };
    hangoutCount?: { [characterId: string]: number };
    jobsWorked?: { [jobId: string]: number };
    dateHistory?: {
        id: string;
        characterId: string;
        characterName: string;
        locationName: string;
        rating: 'PERFECT' | 'GREAT' | 'OKAY' | 'AWKWARD';
        timestamp: string;
    }[];
    
    perks: Perk[];
    skillPoints: number;
    history: string[]; // Log of major career events
    practiceStats?: {
        totalSessions: number;
        highScore: number;
        streak: number;
    };
    sectionMembers?: {
        id: string;
        name: string;
        rank: string;
        instrument: string;
        chemistry: number;
        avatarColor: string;
        bio: string;
    }[];
}

export interface GameBuff {
    type: 'PRECISION' | 'HYPE' | 'FOCUS' | 'NONE';
    value: number; 
    description: string;
}

export interface BandDilemmaChoice {
    id: string;
    text: string;
    impactSummary: string;
    fundsDelta?: number;
    fansDelta?: number;
    moraleDelta?: number;
    reputationDelta?: number;
    buffGranted?: GameBuff;
    inboxMessage?: {
        sender: string;
        subject: string;
        body: string;
    };
    outcomeNote: string;
}

export interface BandDilemma {
    id: string;
    title: string;
    category: 'BATTERY' | 'BRASS' | 'TRAVEL' | 'RIVALRY' | 'ACADEMIC' | 'BOOSTER';
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRISIS';
    icon: string;
    speakerName: string;
    speakerRole: string;
    speakerAvatarInstrument?: InstrumentType;
    speakerQuote: string;
    description: string;
    choices: BandDilemmaChoice[];
}

export interface Transaction {
    id: string;
    date: string;
    type: 'INCOME' | 'EXPENSE';
    category: 'PERFORMANCE' | 'RECRUITMENT' | 'UNIFORMS' | 'TRAVEL' | 'SPONSORSHIP' | 'UPGRADE' | 'SHOP' | 'DONATION';
    amount: number;
    description: string;
}

export interface InboxMessage {
    id: string;
    sender: string;
    subject: string;
    body: string;
    timestamp: number;
    read: boolean;
    gift?: {
        type: 'FUNDS' | 'REPUTATION' | 'FANS';
        amount: number;
    };
    claimed?: boolean;
}

export interface Message {
    id: string;
    contactId: string;
    sender: string;
    text: string;
    timestamp: string;
    read: boolean;
    isReply?: boolean; 
    type: 'TEXT' | 'INVITE' | 'DECISION' | 'EMAIL';
    subject?: string; // For emails
    body?: string; // Full body for emails
    data?: any; 
    replies?: { label: string, action: string }[];
}

export interface PhoneSettings {
    wallpaper: string;
    theme: 'dark' | 'light' | 'retro';
}

export interface ShopItem {
    id: string;
    name: string;
    category: 'CLOTHING' | 'ACCESSORY' | 'DECOR' | 'GEAR';
    price: number;
    description: string;
    icon: string;
    clothingId?: string; 
    clothingType?: 'TOP' | 'BOTTOM' | 'HAT';
    reqReputation?: number; 
}

export interface VideoContent {
    id: string;
    title: string;
    views: number;
    comments: number;
    likes: number;
    duration: string; // e.g. "4:20"
    thumbnailId: number;
    uploadedAt: number; // Timestamp
    uniform?: Uniform;
    track?: MusicTrack;
    replayData?: {
        type: 'RHYTHM' | 'BATTLE';
        eventId: string;
        trackId?: string;
        scores?: { us: number, them: number };
        totalDurationSeconds: number;
    };
}

export type BattleMoveType = 'TECHNICAL' | 'LOUD' | 'HYPE' | 'DANCE';

export interface BattleMove {
    id: string;
    name: string;
    type: BattleMoveType;
    power: number; // Base score multiplier
    risk: number; // Chance to fail/miss
    description: string;
    icon: string;
    beats: BattleMoveType; // Rock paper scissors logic
    losesTo: BattleMoveType;
}

export interface Notification {
    id: string;
    title: string;
    icon: string;
    color: string;
}

export interface CustomAsset {
    id: string;
    type: 'HAIR' | 'HAT' | 'JACKET' | 'PANTS' | 'ACCESSORY';
    name: string;
    svgContent: string;
}

export interface Skin {
    id: string;
    name: string;
    description: string;
    type: 'TEXTURE' | 'COLOR_PALETTE';
    assetUrl: string;
}

export type ThemeButtonShape = 'PIXEL' | 'VARSITY' | 'SOFT' | 'PILL';
export type ThemeButtonStyle = 'ARCADE_3D' | 'SOLID' | 'GLASS' | 'OUTLINE' | 'GRADIENT';
export type ThemeFontVibe = 'ARCADE' | 'VARSITY' | 'SLEEK' | 'EDITORIAL';

export interface UITheme {
    id: string;
    name: string;
    tagline: string;
    category: 'FREE' | 'SCHOOL' | 'BOUTIQUE' | 'CUSTOM';
    price: number;
    isAutoSchool?: boolean;
    isCustom?: boolean;
    isLight?: boolean;
    colors: {
        bgCanvas: string;
        bgPanel: string;
        bgSubtle: string;
        border: string;
        accent: string;
        accentText: string;
        secondary: string;
        textPrimary: string;
        textMuted: string;
        glowColor: string;
    };
    buttonShape: ThemeButtonShape;
    buttonStyle: ThemeButtonStyle;
    fontVibe: ThemeFontVibe;
    panelRadiusPx: number;
    borderWidthPx: number;
    hardShadow: boolean;
}

export interface StaffMember {
    id: string;
    name: string;
    role: 'Assistant Director' | 'Equipment Manager' | 'Music Arranger' | 'Recruiter' | 'Percussion Instructor' | 'Guard Instructor' | 'Visual Tech' | 'Brass Caption Head';
    salary: number;
    skill: number;
}

export type RadioStationId = 'FM_98_7' | 'FM_101_3' | 'FM_88_5' | 'FM_104_1' | 'FM_106_5';

export interface RadioBroadcastItem {
    id: string;
    stationId: RadioStationId;
    djName: string;
    callerName?: string;
    message: string;
    trackTitle?: string;
    timestamp: string;
    isPlayerHighlight?: boolean;
}

export interface NationalPollEntry {
    id: string;
    bandName: string;
    schoolName: string;
    directorName: string;
    mascot: string;
    style: BandStyle | string;
    primaryColor: string;
    secondaryColor: string;
    wins: number;
    losses: number;
    fans: number;
    reputation: number;
    powerScore: number;
    lastRank: number;
    isPlayer?: boolean;
    isCommunityReal?: boolean;
    trophiesCount?: number;
    latestHeadline?: string;
}

export interface CrewReaction {
    id: string;
    senderName: string;
    role: string;
    handle: string;
    avatarColor: string;
    message: string;
    timestamp: string;
    badge?: string;
}

export interface CelebrationPayload {
    id: string;
    title: string;
    subtitle: string;
    category: 'WIN' | 'TROPHY' | 'ACHIEVEMENT' | 'RANK_UP' | 'POLL_JUMP' | 'MILESTONE';
    badgeIcon: string;
    statsDelta?: { funds?: number; fans?: number; rep?: number; xp?: number };
    oldRank?: number;
    newRank?: number;
    radioShoutout: string;
    crewReactions: CrewReaction[];
}

export interface GameState {
  mode: GameMode; 
  year: number;
  funds: number;
  transactions: Transaction[]; 
  fans: number;
  reputation: number;
  bandName: string;
  style: BandStyle;
  members: BandMember[];
  staff: StaffMember[];
  recruitPool: BandMember[]; 
  career?: CareerState;

  drills: Drill[];
  activeDrillId: string;
  schedule: ScheduleEvent[];
  activeEventId: string | null;
  activeBuff: GameBuff; 
  quests: Quest[];
  achievements: Achievement[];
  musicLibrary: MusicTrack[];
  mediaFeed: MediaPost[];
  moments: Moment[];
  officeLayout?: number;
  messages: Message[]; 
  inbox: InboxMessage[];
  lastDailyReward?: number;
  tutorialStep: number;
  director: Director;
  identity: BandIdentity;
  rivalIdentity?: BandIdentity; // NEW: Specific Rival
  rivalDirector?: string; // NEW: Name of rival director
  rivalMembers?: BandMember[]; // NEW: Specific Rival Members
  uniforms: Uniform[];
  currentUniformId: string;
  dmUniformId?: string; 
  majoretteUniformId?: string;
  guardUniformId?: string; 
  instrumentDesigns: {
      brass: InstrumentDesign;
      woodwind: InstrumentDesign;
      percussion: InstrumentDesign;
      mace: MaceDesign;
  };
  drumTuning?: DrumTuningSettings;
  settings: Settings;
  phoneSettings: PhoneSettings; 
  unlockedItems: string[];
  placedDecorations: string[]; 
  phoneGameHighScores: { career: number; director: number }; 
  lastSaveDate?: string;
  alumniDonations?: number;
  uploadedVideos: VideoContent[];
  clips: number; // NEW: Clips for video posting
  shownNotifications: string[]; // Track triggered popups
  activeBet?: { amount: number; type: 'FUNDS' | 'FANS'; eventId: string };
  trophies: string[]; // IDs of unlocked trophies
  assistant?: Assistant;
  isCreatorMode?: boolean;
  customShopItems?: ShopItem[];
  customAssets?: CustomAsset[];
  bandRoom?: BandRoomState;
  activeSkinId?: string;
  skins: Skin[];
  activeUiThemeId?: string;
  unlockedUiThemeIds?: string[];
  customUiTheme?: UITheme;
  activeCrazyFeature?: 'BIG_HEAD' | 'DISCO' | 'SLOW_MO' | 'GRAVITY_SHIFT';
  bandNameChanges?: number;
  schoolNameChanges?: number;
  sectionNames?: SectionNamesMap;
  activeDilemma?: BandDilemma | null;
  resolvedDilemmas?: string[];
  nationalPoll?: NationalPollEntry[];
  lastPollRank?: number;
  crewActivity?: CrewReaction[];
  radioStationId?: RadioStationId;
  radioHistory?: RadioBroadcastItem[];
  pcWallpaper?: PcWallpaperConfig;
  pcFont?: 'mono' | 'sans' | 'serif';
  claimedQuestIds?: string[];
  claimedContractIds?: string[];
  totalPracticeSessions?: number;
  halftimeShowsCompleted?: number;
  perfectRhythmSegments?: number;
}



export interface Assistant {
    name: string;
    hiredDate: number;
    lastRecruitDate: number;
}

export interface RhythmNote {
  id: string;
  lane: number; 
  timestamp: number; 
  hit: boolean;
  type: 'TAP' | 'HOLD' | 'SWIPE';
  duration?: number; // For HOLD notes
  swipeDirection?: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'; // For SWIPE notes
}

export enum NoteResult {
  PERFECT = 'PERFECT',
  GOOD = 'GOOD',
  MISS = 'MISS',
  NONE = 'NONE'
}

export type WeatherCondition = 'CLEAR' | 'RAIN' | 'SNOW' | 'NIGHT';

export type CameraView = 'WIDE' | 'BAND' | 'FIELD' | 'DIRECTOR';

export interface CutsceneData {
    id: string;
    text: string;
    type: 'CLASS' | 'PRACTICE' | 'DINNER' | 'EAT' | 'NAP' | 'START_HS' | 'START_COL' | 'HANGOUT' | 'PARTY' | 'WORK_BURGER' | 'WORK_BARISTA' | 'WORK_TUTOR' | 'CLUB' | 'STAFF_MEETING' | 'PAPERWORK' | 'RECORD_CLIP';
    duration: number;
    locationName?: string;
}

export interface BandRoomState {
    wallColor: string;
    floorColor: string;
    decorations: RoomDecoration[];
}

export interface RoomDecoration {
    id: string;
    type: 'POSTER' | 'TROPHY' | 'FURNITURE' | 'INSTRUMENT_RACK' | 'PLANT' | 'CHAIRS' | 'PODIUM' | 'SHELVES' | 'FRAT_LETTERS' | 'OLD_PICTURES' | 'BANNER';
    x: number;
    y: number;
    scale: number;
    rotation: number;
}