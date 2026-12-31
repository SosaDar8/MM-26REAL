import { BandStyle, MusicTrack, SequencerTrack, SongCategory } from '../types';

// Full Marching Band Track Indices (kept aligned with services/musicSequencer.ts)
const KICK = 0;
const SNARE = 1;
const CYMBAL = 2; // 'hat' channel: 1 = crash, 2 = choke, 3 = ride, 4 = sizzle/hat
const TUBA = 3;
const TRUMPET = 4;
const QUINTS = 5;
const TONBASS = 6;
const TROMBONE = 7;
const BARITONE = 8;
const MELLOPHONE = 9;
const FLUTE = 10;
const PICCOLO = 11;
const CLARINET = 12;
const SAX = 13;

export type FightSongProgressionKey =
  | 'CLASSIC_MAJOR'
  | 'VICTORY_CIRCLE'
  | 'SOUTHERN_SWAG'
  | 'HEROIC_LIFT'
  | 'MILITARY_STAMP'
  | 'DOUBLE_TIME'
  | 'CHORAL_TRIUMPH'
  | 'BRASS_SHOUT';

export type FightSongFeel =
  | 'CLASSIC_MARCH'
  | 'SHOW_BOUNCE'
  | 'MILITARY_PRECISION'
  | 'SECONDLINE_RALLY'
  | 'SWING_PEP';

export interface SchoolMusicProfile {
  schoolKey: string;
  schoolLabel: string;
  batteryLabel: string;
  seriesName: string;
  seriesParts: [string, string, string];
  cadenceNames: [string, string, string, string]; // [t_cad_1, t_cad_2, t_cad_3, t_cad_crank]
  cadenceBpms: [number, number, number, number];
  seriesBpms: [number, number, number, number]; // [part1, part2, part3, full]
  fightSongTitle: string;
  fightSongBpm: number;
  fightSongKeyMidi: number; // Tonic MIDI in octave 4 (e.g. F4 = 65, Bb3 = 58 -> rendered around 60..71)
  progression: FightSongProgressionKey;
  feel: FightSongFeel;
  motifIndex: number;
  fanfareIndex: number;
  stingerIndex: number;
  seed: number;
}

export interface SchoolMusicContext {
  schoolId?: string;
  schoolName?: string;
  bandName?: string;
  mascot?: string;
  style?: BandStyle | string;
  drumlineName?: string;
}

export const SIGNATURE_TRACK_IDS = new Set<string>([
  't_fight_song',
  't_cad_1',
  't_cad_2',
  't_cad_3',
  't_cad_crank',
  't_cad_series_1',
  't_cad_series_2',
  't_cad_series_3',
  't_cad_series_full',
]);

// Deterministic FNV-1a string hash
export function hashMusicSeed(input: string): number {
  let h = 2166136261;
  const s = (input || 'sizzlbrick').toLowerCase().trim();
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Deterministic Mulberry32 PRNG
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeSchoolMusicKey(raw?: string): string {
  const clean = (raw || 'default_school')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return clean || 'default_school';
}

const createBlankTracks = (steps: number): SequencerTrack[] => [
  { instrument: 'kick', notes: Array(steps).fill(0) },
  { instrument: 'snare', notes: Array(steps).fill(0) },
  { instrument: 'hat', notes: Array(steps).fill(0) },
  { instrument: 'tuba', notes: Array(steps).fill(0) },
  { instrument: 'trumpet', notes: Array(steps).fill(0) },
  { instrument: 'quints', notes: Array(steps).fill(0) },
  { instrument: 'tonal bass', notes: Array(steps).fill(0) },
  { instrument: 'trombone', notes: Array(steps).fill(0) },
  { instrument: 'baritone', notes: Array(steps).fill(0) },
  { instrument: 'mellophone', notes: Array(steps).fill(0) },
  { instrument: 'flute', notes: Array(steps).fill(0) },
  { instrument: 'piccolo', notes: Array(steps).fill(0) },
  { instrument: 'clarinet', notes: Array(steps).fill(0) },
  { instrument: 'saxophone', notes: Array(steps).fill(0) },
];

const putNote = (
  t: SequencerTrack[],
  trackIdx: number,
  step: number,
  pitch: number,
  duration = 1,
  dynamics?: string,
  articulations?: string[]
) => {
  if (!t[trackIdx] || step < 0 || step >= t[trackIdx].notes.length || pitch <= 0) return;
  if (duration === 1 && !dynamics && (!articulations || articulations.length === 0)) {
    t[trackIdx].notes[step] = pitch;
  } else {
    const obj: any = { pitch, duration };
    if (dynamics) obj.dynamics = dynamics;
    if (articulations && articulations.length > 0) obj.articulations = articulations;
    t[trackIdx].notes[step] = obj;
  }
};

// Keep pitch safely in instrument MIDI range
const clampPitch = (midi: number, lo: number, hi: number): number => {
  let p = midi;
  while (p < lo) p += 12;
  while (p > hi) p -= 12;
  return p;
};

// Brass-friendly collegiate fight song tonic pitches (C4..A4 / Bb3..G4 range)
const FIGHT_SONG_KEYS = [65, 70, 63, 68, 60, 67, 62, 61, 69, 64, 66, 71];
// F, Bb, Eb, Ab, C, G, D, Db, A, E, Gb, B

const PROGRESSIONS: Record<FightSongProgressionKey, [number, number, number, number]> = {
  // Semitone offsets from tonic root for 4-measure harmony cycle (bass & chord root)
  CLASSIC_MAJOR: [0, 5, 7, 0], // I -> IV -> V -> I
  VICTORY_CIRCLE: [0, 9, 2, 7], // I -> vi -> ii -> V
  SOUTHERN_SWAG: [0, 5, 0, 7], // I -> IV -> I -> V
  HEROIC_LIFT: [0, 10, 5, 7], // I -> bVII -> IV -> V
  MILITARY_STAMP: [0, 7, 5, 0], // I -> V -> IV -> I
  DOUBLE_TIME: [0, 2, 5, 7], // I -> ii -> IV -> V
  CHORAL_TRIUMPH: [0, 4, 9, 7], // I -> III -> vi -> V
  BRASS_SHOUT: [0, 8, 10, 0], // I -> bVI -> bVII -> I
};

const PROGRESSION_KEYS: FightSongProgressionKey[] = [
  'CLASSIC_MAJOR',
  'VICTORY_CIRCLE',
  'SOUTHERN_SWAG',
  'HEROIC_LIFT',
  'MILITARY_STAMP',
  'DOUBLE_TIME',
  'CHORAL_TRIUMPH',
  'BRASS_SHOUT',
];

const FEEL_KEYS: FightSongFeel[] = [
  'CLASSIC_MARCH',
  'SHOW_BOUNCE',
  'MILITARY_PRECISION',
  'SECONDLINE_RALLY',
  'SWING_PEP',
];

// Curated unique profiles for ALL 34 preset schools in SCHOOLS_DATA.
// Zero duplicate cadence names, zero duplicate series names, zero duplicate fight song titles!
interface CuratedSchoolMusic {
  schoolLabel: string;
  batteryLabel: string;
  seriesName: string;
  seriesParts: [string, string, string];
  cadenceNames: [string, string, string, string];
  fightSongTitle: string;
  fightSongBpm: number;
  fightSongKeyMidi: number;
  progression: FightSongProgressionKey;
  feel: FightSongFeel;
}

const CURATED_SCHOOL_MUSIC: Record<string, CuratedSchoolMusic> = {
  col_southern: {
    schoolLabel: 'Bayou Crest University',
    batteryLabel: 'Gale Force Battery',
    seriesName: 'Hurricane Swag Series',
    seriesParts: ['Eye of the Storm', 'Levee Lockdown', 'Category Five Out'],
    cadenceNames: ['Cypress Sway', 'Riptide Groove', 'Bayou Bounce', 'Hurricane Crank'],
    fightSongTitle: 'Hail the Bayou Panthers',
    fightSongBpm: 138,
    fightSongKeyMidi: 65, // F
    progression: 'SOUTHERN_SWAG',
    feel: 'SECONDLINE_RALLY',
  },
  col_famu: {
    schoolLabel: 'Suncoast A&M University',
    batteryLabel: 'Strike Force Battery',
    seriesName: 'Venom Strike Series',
    seriesParts: ['Rattle Call', 'Fang Strike', 'Cobra Out'],
    cadenceNames: ['Palmetto Strut', 'Viper Snap', 'Citrus Sting', 'Strike 120 Crank'],
    fightSongTitle: 'Charge On, Suncoast Vipers',
    fightSongBpm: 144,
    fightSongKeyMidi: 70, // Bb
    progression: 'CLASSIC_MAJOR',
    feel: 'SHOW_BOUNCE',
  },
  col_jsu: {
    schoolLabel: 'Magnolia State University',
    batteryLabel: 'Iron Pulse Battery',
    seriesName: 'Delta Thunder Series',
    seriesParts: ['Low Roll', 'Seismic Split', 'Royal Roar'],
    cadenceNames: ['Magnolia Shuffle', 'Delta Boom', 'Lion Stomp', 'Thunderhead Jam'],
    fightSongTitle: 'Roar for Magnolia State',
    fightSongBpm: 134,
    fightSongKeyMidi: 63, // Eb
    progression: 'BRASS_SHOUT',
    feel: 'SHOW_BOUNCE',
  },
  col_bcu: {
    schoolLabel: 'Coral Ridge University',
    batteryLabel: 'Tideway Drumline',
    seriesName: 'Tideway Surge Series',
    seriesParts: ['High Tide', 'Reef Break', 'Riptide Finale'],
    cadenceNames: ['Boardwalk Stride', 'Coral Clack', 'Bobcat Prowl', 'Surfside Sizzle'],
    fightSongTitle: 'Crimson Tideway Victory',
    fightSongBpm: 142,
    fightSongKeyMidi: 68, // Ab
    progression: 'HEROIC_LIFT',
    feel: 'SHOW_BOUNCE',
  },
  col_ncat: {
    schoolLabel: 'Piedmont A&T State University',
    batteryLabel: 'Blue Machine Battery',
    seriesName: 'Blue Collar Machine Series',
    seriesParts: ['Gear Check', 'Piston Drive', 'Full Throttle'],
    cadenceNames: ['Aggie Walk', 'Ram Horn Groove', 'Blue Steel Chop', 'Oakridge Overdrive'],
    fightSongTitle: 'March On, Piedmont Rams',
    fightSongBpm: 136,
    fightSongKeyMidi: 60, // C
    progression: 'VICTORY_CIRCLE',
    feel: 'CLASSIC_MARCH',
  },
  col_grambling: {
    schoolLabel: 'Red River State University',
    batteryLabel: 'Golden Claw Battery',
    seriesName: 'Golden Jaguar Series',
    seriesParts: ['River Call', 'Gold Rush', 'World Class Tag'],
    cadenceNames: ['Red River Roll', 'Jaguar Pocket', 'Gold Dust Split', 'Claw House Funk'],
    fightSongTitle: 'Stand Up for Red River',
    fightSongBpm: 132,
    fightSongKeyMidi: 67, // G
    progression: 'SOUTHERN_SWAG',
    feel: 'SECONDLINE_RALLY',
  },
  col_tsu: {
    schoolLabel: 'Cumberland State University',
    batteryLabel: 'Crown Jewel Battery',
    seriesName: 'Crown Jewel Series',
    seriesParts: ['Polish Up', 'Facet Run', 'Royal Finish'],
    cadenceNames: ['Music Ridge Step', 'Tiger Stripe', 'Jewel Box Groove', 'Velvet Crown Jam'],
    fightSongTitle: 'Glory to the Tigers',
    fightSongBpm: 140,
    fightSongKeyMidi: 62, // D
    progression: 'DOUBLE_TIME',
    feel: 'CLASSIC_MARCH',
  },
  col_asu: {
    schoolLabel: 'Blackbelt State University',
    batteryLabel: 'Stinger Battery',
    seriesName: 'Hornet Swarm Series',
    seriesParts: ['Buzz Intro', 'Stinger Flurry', 'Swarm Drop'],
    cadenceNames: ['Hive Hop', 'Blackbelt Swing', 'Yellow Jacket Cut', 'Buzzsaw Crank'],
    fightSongTitle: 'Sting ’Em, Blackbelt Hornets',
    fightSongBpm: 139,
    fightSongKeyMidi: 61, // Db
    progression: 'CHORAL_TRIUMPH',
    feel: 'SWING_PEP',
  },
  col_nsu: {
    schoolLabel: 'Tidewater State University',
    batteryLabel: 'Sentinel Battery',
    seriesName: 'Emerald Legion Series',
    seriesParts: ['Watchtower', 'Shield Wall', 'Emerald March'],
    cadenceNames: ['Harbor Cadence', 'Green Line Lock', 'Sentinel Tap', 'Bayfront Battery'],
    fightSongTitle: 'Forward, Emerald Legion',
    fightSongBpm: 146,
    fightSongKeyMidi: 69, // A
    progression: 'MILITARY_STAMP',
    feel: 'MILITARY_PRECISION',
  },
  col_pvam: {
    schoolLabel: 'Brazos Valley A&M University',
    batteryLabel: 'Thunderbolt Battery',
    seriesName: 'Lightning Storm Series',
    seriesParts: ['Static Spark', 'Bolt Run', 'Skyline Crack'],
    cadenceNames: ['Brazos Boogie', 'Wolf Pack Stomp', 'Plains Pulse', 'Storm Front Crank'],
    fightSongTitle: 'Howl for Brazos Valley',
    fightSongBpm: 135,
    fightSongKeyMidi: 64, // E
    progression: 'HEROIC_LIFT',
    feel: 'SHOW_BOUNCE',
  },
  col_tsou: {
    schoolLabel: 'Lone Star Gulf University',
    batteryLabel: 'Tidal Battery',
    seriesName: 'Gulf Wave Series',
    seriesParts: ['Swell Up', 'Breaker Split', 'Tsunami Tag'],
    cadenceNames: ['Shark Fin Glide', 'Gulfport Grit', 'Anchor Drop Beat', 'High Water Groove'],
    fightSongTitle: 'Fight On, Gulf Sharks',
    fightSongBpm: 137,
    fightSongKeyMidi: 66, // F#
    progression: 'BRASS_SHOUT',
    feel: 'SECONDLINE_RALLY',
  },
  col_howard: {
    schoolLabel: 'Capital Hill University',
    batteryLabel: 'Prime Time Battery',
    seriesName: 'Prime Time Stampede Series',
    seriesParts: ['Check-In', 'District Run', 'Bison Charge'],
    cadenceNames: ['Potomac Pocket', 'Capitol Click', 'Bison Herd Groove', 'Showtime DC Crank'],
    fightSongTitle: 'Rise Up, Capital Bison',
    fightSongBpm: 141,
    fightSongKeyMidi: 71, // B
    progression: 'VICTORY_CIRCLE',
    feel: 'SWING_PEP',
  },
  col_hampton: {
    schoolLabel: 'Chesapeake Bay University',
    batteryLabel: 'Harbor Force Battery',
    seriesName: 'Harbor Anchor Series',
    seriesParts: ['Bell Buoy', 'Deck Scrub', 'Full Sail'],
    cadenceNames: ['Bayshore Breeze', 'Mariner March', 'Sea Knot Split', 'Tide Bell Jam'],
    fightSongTitle: 'Sail to Victory, Mariners',
    fightSongBpm: 143,
    fightSongKeyMidi: 65, // F
    progression: 'CLASSIC_MAJOR',
    feel: 'CLASSIC_MARCH',
  },
  col_asurams: {
    schoolLabel: 'Pinewood State University',
    batteryLabel: 'Golden Fleece Battery',
    seriesName: 'Golden Fleece Series',
    seriesParts: ['Loom Start', 'Ram Charge', 'Gold Crown Out'],
    cadenceNames: ['Pinewood Pat', 'Fleece Bounce', 'Amber Ram Groove', 'Timberline Jam'],
    fightSongTitle: 'Pinewood Rams Forever',
    fightSongBpm: 133,
    fightSongKeyMidi: 70, // Bb
    progression: 'SOUTHERN_SWAG',
    feel: 'SHOW_BOUNCE',
  },
  col_miles: {
    schoolLabel: 'Iron City College',
    batteryLabel: 'Foundry Battery',
    seriesName: 'Iron Foundry Series',
    seriesParts: ['Anvil Hit', 'Forge Heat', 'Steel Pour'],
    cadenceNames: ['Iron Valley Slam', 'Bear Claw Beat', 'Furnace Shuffle', 'Purple Steel Jam'],
    fightSongTitle: 'Forge Ahead, Iron Bears',
    fightSongBpm: 131,
    fightSongKeyMidi: 63, // Eb
    progression: 'BRASS_SHOUT',
    feel: 'SHOW_BOUNCE',
  },
  col_morehouse: {
    schoolLabel: "Peachtree Men's College",
    batteryLabel: 'House Battery',
    seriesName: 'House of Brass Series',
    seriesParts: ['Porch Knock', 'Maroon Drive', 'Stallion Close'],
    cadenceNames: ['Peachtree Strut', 'Maroon Dignity', 'Stallion Trot', 'Crown House Groove'],
    fightSongTitle: 'Stand Tall, Peachtree Men',
    fightSongBpm: 129,
    fightSongKeyMidi: 68, // Ab
    progression: 'CHORAL_TRIUMPH',
    feel: 'SWING_PEP',
  },
  col_alcorn: {
    schoolLabel: 'Natchez Bluff University',
    batteryLabel: 'Dynamite Battery',
    seriesName: 'Dynamite Bluff Series',
    seriesParts: ['Short Fuse', 'Powder Keg', 'Blast Wave'],
    cadenceNames: ['Bluff Creek Pop', 'Falcon Dive', 'Purple Fuse', 'TNT Split Cadence'],
    fightSongTitle: 'Fly High, Bluff Falcons',
    fightSongBpm: 145,
    fightSongKeyMidi: 60, // C
    progression: 'DOUBLE_TIME',
    feel: 'SHOW_BOUNCE',
  },
  col_tuskegee: {
    schoolLabel: 'Red Clay Institute',
    batteryLabel: 'Crimson Talon Battery',
    seriesName: 'Crimson Talon Series',
    seriesParts: ['Wing Check', 'Talon Lock', 'Sky Dive'],
    cadenceNames: ['Red Clay Rumble', 'Hawk Flight Beat', 'Crimson Stick', 'Old Gold Groove'],
    fightSongTitle: 'Soar On, Red Clay Hawks',
    fightSongBpm: 137,
    fightSongKeyMidi: 67, // G
    progression: 'VICTORY_CIRCLE',
    feel: 'CLASSIC_MARCH',
  },
  col_scsu: {
    schoolLabel: 'Palmetto State University',
    batteryLabel: '108 Battery',
    seriesName: 'Sweetgrass 108 Series',
    seriesParts: ['Lowcountry Step', 'Bulldog Bite', 'Marsh Out'],
    cadenceNames: ['Sweetgrass Sway', 'Garnet Bite', 'Palmetto Chop', 'Lowcountry Crank'],
    fightSongTitle: 'Fight for Palmetto Blue',
    fightSongBpm: 140,
    fightSongKeyMidi: 62, // D
    progression: 'MILITARY_STAMP',
    feel: 'CLASSIC_MARCH',
  },
  col_cau: {
    schoolLabel: 'Midtown Metro University',
    batteryLabel: 'Metro Pulse Battery',
    seriesName: 'Midtown Prolific Series',
    seriesParts: ['Transit Check', 'Redline Rush', 'Downtown Drop'],
    cadenceNames: ['Peachtree Pulse', 'Metro Pounce', 'Skyline Rim', 'Midtown Throwdown'],
    fightSongTitle: 'Defend the Midtown Pride',
    fightSongBpm: 136,
    fightSongKeyMidi: 61, // Db
    progression: 'HEROIC_LIFT',
    feel: 'SHOW_BOUNCE',
  },
  col_morgan: {
    schoolLabel: 'Harborcrest State University',
    batteryLabel: 'Magnificent Battery',
    seriesName: 'Magnificent Bay Series',
    seriesParts: ['Blue Call', 'Grizzly Roar', 'Bayfront Crown'],
    cadenceNames: ['Charm City Snap', 'Grizzly Stomp', 'Harborcrest Swing', 'Orange Crush Groove'],
    fightSongTitle: 'Ring Out for Harborcrest',
    fightSongBpm: 134,
    fightSongKeyMidi: 69, // A
    progression: 'CLASSIC_MAJOR',
    feel: 'SWING_PEP',
  },
  col2: {
    schoolLabel: 'Cypress Tech University',
    batteryLabel: 'Jukebox Battery',
    seriesName: 'Platinum Jukebox Series',
    seriesParts: ['Coin Drop', 'Needle Spin', 'Side B Finale'],
    cadenceNames: ['Willow Groove', 'Gator Snap', 'Vinyl Flip Beat', 'Platinum Juke Crank'],
    fightSongTitle: 'Roll On, Cypress Gators',
    fightSongBpm: 142,
    fightSongKeyMidi: 64, // E
    progression: 'SOUTHERN_SWAG',
    feel: 'SECONDLINE_RALLY',
  },
  col1: {
    schoolLabel: 'Pixel University',
    batteryLabel: '8-Bit Battery',
    seriesName: '8-Bit Arcade Series',
    seriesParts: ['Insert Coin', 'Boss Level', 'High Score Out'],
    cadenceNames: ['Sprite Step', 'Chiptune Chop', 'Combo Breaker', 'Turbo Pixel Crank'],
    fightSongTitle: 'Power Up, Pixel Pride',
    fightSongBpm: 148,
    fightSongKeyMidi: 66, // F#
    progression: 'HEROIC_LIFT',
    feel: 'SWING_PEP',
  },
  hs1: {
    schoolLabel: 'Oak Valley High',
    batteryLabel: 'Green Machine Battery',
    seriesName: 'Green Machine Parade Series',
    seriesParts: ['Attention', 'Column Forward', 'Halt Salute'],
    cadenceNames: ['Oakwood March', 'Mustang Cadence', 'Valley Precision', 'Greenline Drive'],
    fightSongTitle: 'Ride On, Oak Valley Mustangs',
    fightSongBpm: 130,
    fightSongKeyMidi: 65, // F
    progression: 'MILITARY_STAMP',
    feel: 'MILITARY_PRECISION',
  },
  hs2: {
    schoolLabel: 'Metro Arts Academy',
    batteryLabel: 'City Sound Battery',
    seriesName: 'Atlanta Pulse Series',
    seriesParts: ['Loop In', 'Phoenix Rise', 'Encore Hit'],
    cadenceNames: ['Studio Bounce', 'Phoenix Wing', 'Downtown Sync', 'City Lights Jam'],
    fightSongTitle: 'Rise from the Ashes, Phoenix',
    fightSongBpm: 138,
    fightSongKeyMidi: 70, // Bb
    progression: 'CHORAL_TRIUMPH',
    feel: 'SHOW_BOUNCE',
  },
  hs3: {
    schoolLabel: 'Southwest Sound High',
    batteryLabel: 'Mighty Mustang Battery',
    seriesName: 'Metroplex Stampede Series',
    seriesParts: ['Gate Open', 'Hoofbeat Run', 'Prairie Finish'],
    cadenceNames: ['Dallas Double-Time', 'Spur Click', 'Saddle Swing', 'Stampede Crank'],
    fightSongTitle: 'Charge the Field, Sound Mustangs',
    fightSongBpm: 144,
    fightSongKeyMidi: 63, // Eb
    progression: 'DOUBLE_TIME',
    feel: 'CLASSIC_MARCH',
  },
  hs4: {
    schoolLabel: 'Tri-Cities High School',
    batteryLabel: 'Bulldog Battery',
    seriesName: 'East Point Bounce Series',
    seriesParts: ['Line Up', 'Bite Back', 'Block Close'],
    cadenceNames: ['Southside Step', 'Tri-City Bark', 'Chainlink Chop', 'East Point Jam'],
    fightSongTitle: 'Go You Tri-Cities Bulldogs',
    fightSongBpm: 136,
    fightSongKeyMidi: 68, // Ab
    progression: 'SOUTHERN_SWAG',
    feel: 'SHOW_BOUNCE',
  },
  hs5: {
    schoolLabel: 'Booker T. Washington High',
    batteryLabel: 'Golden Tornado Battery',
    seriesName: 'Bluff City Twister Series',
    seriesParts: ['Funnel Spin', 'Whirlwind Split', 'Touchdown Tag'],
    cadenceNames: ['Beale Street Tap', 'Twister Groove', 'Memphis Pocket', 'Tornado Alley Crank'],
    fightSongTitle: 'Spin to Win, Tornadoes',
    fightSongBpm: 139,
    fightSongKeyMidi: 60, // C
    progression: 'BRASS_SHOUT',
    feel: 'SWING_PEP',
  },
  hs6: {
    schoolLabel: 'Lincoln Magnet High',
    batteryLabel: 'Patriot Field Battery',
    seriesName: 'Lakefront Precision Series',
    seriesParts: ['Post Colors', 'Flank Turn', 'Review Pass'],
    cadenceNames: ['Windy City Cadence', 'Patriot Drumline', 'Lakefront Lock', 'Magnet Streetbeat'],
    fightSongTitle: 'True to Lincoln Patriots',
    fightSongBpm: 128,
    fightSongKeyMidi: 67, // G
    progression: 'MILITARY_STAMP',
    feel: 'MILITARY_PRECISION',
  },
  hs_swdekalb: {
    schoolLabel: 'Southwest DeKalb High School',
    batteryLabel: 'SWD Panther Battery',
    seriesName: 'DeKalb Drive Series',
    seriesParts: ['Kickoff', 'Panther Pounce', 'Fourth Quarter'],
    cadenceNames: ['Decatur Shuffle', 'Royal Panther Hit', 'Eastside Rim', 'SWD Friday Crank'],
    fightSongTitle: 'Onward, DeKalb Panthers',
    fightSongBpm: 141,
    fightSongKeyMidi: 62, // D
    progression: 'VICTORY_CIRCLE',
    feel: 'SHOW_BOUNCE',
  },
  hs_staug: {
    schoolLabel: 'St. Augustine High School',
    batteryLabel: 'Purple 100 Battery',
    seriesName: 'Purple Knight 100 Series',
    seriesParts: ['Crescent Call', 'Knight March', 'Mardi Gras Out'],
    cadenceNames: ['Seventh Ward Roll', 'Purple Lance', 'Crescent Funk', 'Knight 100 Crank'],
    fightSongTitle: 'Hail to the Purple Knights',
    fightSongBpm: 133,
    fightSongKeyMidi: 61, // Db
    progression: 'CLASSIC_MAJOR',
    feel: 'SECONDLINE_RALLY',
  },
  hs_mlk: {
    schoolLabel: 'Martin Luther King Jr. High',
    batteryLabel: 'Royal Kings Battery',
    seriesName: 'Royal Kingdom Series',
    seriesParts: ['Trumpet Decree', 'Crown March', 'Throne Drop'],
    cadenceNames: ['Lithonia Lift', 'Lionheart Groove', 'Gold Scepter', 'Kingdom Come Crank'],
    fightSongTitle: 'Long Live the MLK Lions',
    fightSongBpm: 135,
    fightSongKeyMidi: 69, // A
    progression: 'CHORAL_TRIUMPH',
    feel: 'CLASSIC_MARCH',
  },
  hs_miami_nw: {
    schoolLabel: 'Miami Northwestern High',
    batteryLabel: 'Bull Rush Battery',
    seriesName: 'Dade County Charge Series',
    seriesParts: ['Warmup', 'Bull Horn', 'Goal Line Push'],
    cadenceNames: ['Liberty City Hit', 'Bull Charge Beat', 'Biscayne Bounce', '305 Battery Crank'],
    fightSongTitle: 'Run Over ’Em, NW Bulls',
    fightSongBpm: 147,
    fightSongKeyMidi: 64, // E
    progression: 'HEROIC_LIFT',
    feel: 'SHOW_BOUNCE',
  },
  hs_casstech: {
    schoolLabel: 'Cass Tech High School',
    batteryLabel: 'Technicians Battery',
    seriesName: 'Motor City Tech Series',
    seriesParts: ['Blueprint', 'Assembly Line', 'Engine Roar'],
    cadenceNames: ['Woodward Walk', 'Tech Circuit', 'Chrome Bumper', 'Detroit Turbo Crank'],
    fightSongTitle: 'Build the Win, Cass Tech',
    fightSongBpm: 140,
    fightSongKeyMidi: 66, // F#
    progression: 'DOUBLE_TIME',
    feel: 'SWING_PEP',
  },
};

const CUSTOM_ADJECTIVES = [
  'Crimson', 'Emerald', 'Silver', 'Golden', 'Iron', 'Cobalt', 'Midnight', 'Scarlet',
  'Platinum', 'Royal', 'Electric', 'Blazing', 'Granite', 'Onyx', 'Sonic', 'Copper',
];
const CUSTOM_NOUNS = [
  'Voltage', 'Stampede', 'Tempest', 'Surge', 'Ignite', 'Overdrive', 'Thunder', 'Echo',
  'Pulse', 'Velocity', 'Vanguard', 'Titan', 'Comet', 'Horizon', 'Avalanche', 'Riot',
];
const CUSTOM_VERBS = [
  'Roll', 'Snap', 'Strut', 'Groove', 'Split', 'Stomp', 'Bounce', 'Drive',
  'Chop', 'Shuffle', 'Lock', 'Crank', 'Slide', 'Rumble', 'Stride', 'Push',
];

function shortSchoolLabel(name: string): string {
  return (name || 'Campus')
    .replace(/\b(University|College|High School|Institute|Academy|State|School)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 22) || 'Campus';
}

function resolveCuratedKey(ctx?: SchoolMusicContext | string): string | null {
  if (!ctx) return null;
  if (typeof ctx === 'string') {
    const raw = ctx.trim();
    if (CURATED_SCHOOL_MUSIC[raw]) return raw;
    const lower = raw.toLowerCase();
    for (const [key, val] of Object.entries(CURATED_SCHOOL_MUSIC)) {
      if (val.schoolLabel.toLowerCase() === lower) return key;
    }
    return null;
  }
  if (ctx.schoolId && CURATED_SCHOOL_MUSIC[ctx.schoolId]) return ctx.schoolId;
  if (ctx.schoolName) {
    const lower = ctx.schoolName.trim().toLowerCase();
    for (const [key, val] of Object.entries(CURATED_SCHOOL_MUSIC)) {
      if (val.schoolLabel.toLowerCase() === lower) return key;
    }
  }
  return null;
}

export function getSchoolMusicProfile(ctx?: SchoolMusicContext | string): SchoolMusicProfile {
  const curatedKey = resolveCuratedKey(ctx);
  if (curatedKey) {
    const c = CURATED_SCHOOL_MUSIC[curatedKey];
    const seed = hashMusicSeed(curatedKey);
    const rng = createRng(seed);
    const baseCad = 112 + Math.floor(rng() * 14);
    const c1 = baseCad + (c.feel === 'MILITARY_PRECISION' ? 6 : 0);
    const c2 = Math.min(144, c1 + 5 + Math.floor(rng() * 4));
    const c3 = Math.min(148, c2 + 5 + Math.floor(rng() * 4));
    const cCrank = 118 + Math.floor(rng() * 14);
    const s1 = 114 + Math.floor(rng() * 8);
    const s2 = Math.min(142, s1 + 8 + Math.floor(rng() * 4));
    const s3 = Math.min(148, s2 + 8 + Math.floor(rng() * 4));
    const sFull = Math.round((s1 + s2 + s3) / 3);
    return {
      schoolKey: curatedKey,
      schoolLabel: c.schoolLabel,
      batteryLabel: c.batteryLabel,
      seriesName: c.seriesName,
      seriesParts: c.seriesParts,
      cadenceNames: c.cadenceNames,
      cadenceBpms: [c1, c2, c3, cCrank],
      seriesBpms: [s1, s2, s3, sFull],
      fightSongTitle: c.fightSongTitle,
      fightSongBpm: c.fightSongBpm,
      fightSongKeyMidi: c.fightSongKeyMidi,
      progression: c.progression,
      feel: c.feel,
      motifIndex: seed % 12,
      fanfareIndex: (seed >>> 4) % 6,
      stingerIndex: (seed >>> 8) % 4,
      seed,
    };
  }

  // Deterministic custom school profile (always unique by school name/ID!)
  const obj: SchoolMusicContext = typeof ctx === 'string' ? { schoolName: ctx } : (ctx || {});
  const schoolLabel = (obj.schoolName || 'SizzlBrick University').trim();
  const schoolKey = normalizeSchoolMusicKey(obj.schoolId || schoolLabel);
  const seed = hashMusicSeed(`custom_${schoolKey}`);
  const rng = createRng(seed);
  const short = shortSchoolLabel(schoolLabel);
  const mascot = (obj.mascot || 'Champions').trim().slice(0, 18);
  const adj = CUSTOM_ADJECTIVES[Math.floor(rng() * CUSTOM_ADJECTIVES.length)];
  const noun = CUSTOM_NOUNS[Math.floor(rng() * CUSTOM_NOUNS.length)];
  const v1 = CUSTOM_VERBS[Math.floor(rng() * CUSTOM_VERBS.length)];
  const v2 = CUSTOM_VERBS[(Math.floor(rng() * CUSTOM_VERBS.length) + 3) % CUSTOM_VERBS.length];
  const v3 = CUSTOM_VERBS[(Math.floor(rng() * CUSTOM_VERBS.length) + 7) % CUSTOM_VERBS.length];
  const v4 = CUSTOM_VERBS[(Math.floor(rng() * CUSTOM_VERBS.length) + 11) % CUSTOM_VERBS.length];

  const isMilitary = String(obj.style || '').toLowerCase().includes('military') || String(obj.style || '').toLowerCase().includes('traditional');
  const feel: FightSongFeel = isMilitary
    ? 'MILITARY_PRECISION'
    : FEEL_KEYS[seed % FEEL_KEYS.length];
  const progression = PROGRESSION_KEYS[(seed >>> 3) % PROGRESSION_KEYS.length];
  const fightSongKeyMidi = FIGHT_SONG_KEYS[(seed >>> 6) % FIGHT_SONG_KEYS.length];
  const fightSongBpm = 128 + (seed % 21); // 128..148 BPM

  const baseCad = 112 + (seed % 14);
  const c1 = baseCad;
  const c2 = Math.min(144, c1 + 6);
  const c3 = Math.min(148, c2 + 6);
  const cCrank = 118 + ((seed >>> 2) % 14);
  const s1 = 114 + ((seed >>> 5) % 8);
  const s2 = s1 + 8;
  const s3 = s2 + 8;
  const sFull = Math.round((s1 + s2 + s3) / 3);

  const seriesName = `${short} ${adj} ${noun} Series`;
  const fightTitles = [
    `Hail to the ${short} ${mascot}`,
    `March On, ${short} ${mascot}`,
    `Fight for ${short} Glory`,
    `Rise Up, ${short} ${mascot}`,
    `Victory for ${short}`,
    `Charge Ahead, ${short} ${mascot}`,
  ];

  return {
    schoolKey,
    schoolLabel,
    batteryLabel: (obj.drumlineName || `${short} Battery`).slice(0, 32),
    seriesName,
    seriesParts: [`${short} Opener`, `${adj} Split`, `${noun} Finale`],
    cadenceNames: [
      `${short} ${v1}`,
      `${mascot} ${v2}`,
      `${adj} ${v3}`,
      `${short} ${v4} Crank`,
    ],
    cadenceBpms: [c1, c2, c3, cCrank],
    seriesBpms: [s1, s2, s3, sFull],
    fightSongTitle: fightTitles[(seed >>> 9) % fightTitles.length],
    fightSongBpm,
    fightSongKeyMidi,
    progression,
    feel,
    motifIndex: seed % 12,
    fanfareIndex: (seed >>> 4) % 6,
    stingerIndex: (seed >>> 8) % 4,
    seed,
  };
}

// =========================================================================
// SCHOOL-UNIQUE FIGHT SONG COMPOSER (128 steps = 8 measures of 4/4)
// Structure that sounds unmistakably like a REAL collegiate fight song:
//   0..31:   Triumphant Brass Fanfare Intro (ascending tonic triad + snare roll + crash)
//   32..63:  Singable Fight Song Chorus A (major-key melody + oom-pah tuba + offbeat horns)
//   64..95:  Trombone/Baritone Trio Strain ("Stand up and cheer!") + woodwind descant
//   96..127: Explosive fff Out-Chorus + rhythmic "FIGHT! FIGHT!" stinger tag!
// =========================================================================

// Major scale degree offsets (0-indexed: 0=1, 1=2, 2=3, 3=4, 4=5, 5=6, 6=7, 7=8, ...)
const MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
const degToSemi = (deg: number): number => {
  if (deg >= 0 && deg < MAJOR_SCALE.length) return MAJOR_SCALE[deg];
  if (deg < 0) return MAJOR_SCALE[((deg % 7) + 7) % 7] - 12 * Math.ceil(-deg / 7);
  return MAJOR_SCALE[deg % 7] + 12 * Math.floor(deg / 7);
};

// Classic fight song melodic archetypes (step 0..31, degree relative to tonic)
type MotifNote = [step: number, deg: number, dur: number];
const FIGHT_MOTIFS: MotifNote[][] = [
  // 0: Classic triadic leap rally (like "On, Wisconsin" / classic Big Ten)
  [[0, 0, 2], [2, 2, 2], [4, 4, 3], [8, 7, 4], [12, 6, 2], [14, 4, 2], [16, 5, 3], [20, 4, 2], [22, 2, 2], [24, 3, 2], [26, 2, 2], [28, 0, 4]],
  // 1: Dotted-eighth marching bounce (classic "Rah! Rah! Rah!")
  [[0, 4, 3], [3, 4, 1], [4, 5, 2], [6, 4, 2], [8, 2, 3], [11, 0, 1], [12, 4, 4], [16, 7, 3], [19, 6, 1], [20, 5, 2], [22, 4, 2], [24, 3, 3], [27, 2, 1], [28, 4, 4]],
  // 2: Bold ascending anthem call
  [[0, 0, 2], [2, 0, 2], [4, 2, 2], [6, 4, 2], [8, 5, 4], [12, 7, 4], [16, 7, 2], [18, 6, 2], [20, 5, 2], [22, 4, 2], [24, 4, 3], [28, 2, 2], [30, 0, 2]],
  // 3: Syncopated pep-band hook
  [[0, 7, 2], [2, 4, 2], [4, 7, 3], [8, 5, 2], [10, 4, 2], [12, 2, 4], [16, 3, 2], [18, 4, 2], [20, 5, 3], [24, 6, 2], [26, 4, 2], [28, 7, 4]],
  // 4: Triumphant bugle-style fanfare march
  [[0, 0, 4], [4, 4, 2], [6, 2, 2], [8, 4, 4], [12, 7, 4], [16, 6, 3], [19, 5, 1], [20, 4, 4], [24, 2, 2], [26, 4, 2], [28, 0, 4]],
  // 5: Southern brass swing-march stride
  [[0, 2, 2], [2, 4, 2], [4, 4, 2], [6, 5, 2], [8, 4, 3], [11, 2, 1], [12, 0, 4], [16, 4, 2], [18, 5, 2], [20, 6, 2], [22, 7, 2], [24, 7, 3], [28, 4, 4]],
  // 6: Driving chromatic-neighbor cheer
  [[0, 4, 2], [2, 3, 2], [4, 4, 2], [6, 5, 2], [8, 7, 4], [12, 4, 4], [16, 5, 3], [20, 3, 2], [22, 5, 2], [24, 4, 2], [26, 2, 2], [28, 0, 4]],
  // 7: High-stepping octave jump
  [[0, 0, 3], [3, 4, 1], [4, 7, 4], [8, 5, 2], [10, 4, 2], [12, 3, 4], [16, 2, 2], [18, 4, 2], [20, 5, 4], [24, 7, 2], [26, 5, 2], [28, 4, 4]],
  // 8: Punchy staccato "Go! Team! Go!"
  [[0, 4, 2], [4, 4, 2], [8, 5, 2], [10, 6, 2], [12, 7, 4], [16, 7, 2], [20, 5, 2], [24, 4, 2], [26, 2, 2], [28, 4, 2], [30, 7, 2]],
  // 9: Broad alma-mater rally chorus
  [[0, 0, 4], [4, 2, 4], [8, 4, 2], [10, 5, 2], [12, 7, 4], [16, 8, 2], [18, 7, 2], [20, 5, 4], [24, 4, 2], [26, 3, 2], [28, 2, 4]],
  // 10: Bouncy two-step gallop
  [[0, 4, 2], [2, 4, 1], [3, 5, 1], [4, 7, 2], [6, 5, 2], [8, 4, 2], [10, 2, 2], [12, 0, 4], [16, 2, 2], [18, 4, 2], [20, 5, 2], [22, 6, 2], [24, 7, 2], [26, 4, 2], [28, 7, 4]],
  // 11: Majestic parade march hook
  [[0, 7, 3], [3, 7, 1], [4, 6, 2], [6, 5, 2], [8, 4, 4], [12, 2, 4], [16, 0, 2], [18, 2, 2], [20, 4, 2], [22, 5, 2], [24, 6, 2], [26, 7, 2], [28, 7, 4]],
];

const FANFARE_PATTERNS: MotifNote[][] = [
  [[0, 0, 3], [3, 0, 1], [4, 4, 4], [8, 7, 6], [16, 5, 3], [19, 4, 1], [20, 3, 4], [24, 4, 4], [28, 7, 4]],
  [[0, 4, 2], [2, 4, 2], [4, 7, 4], [8, 7, 2], [10, 5, 2], [12, 4, 4], [16, 2, 2], [18, 4, 2], [20, 5, 4], [24, 4, 4], [28, 4, 4]],
  [[0, 0, 2], [2, 2, 2], [4, 4, 2], [6, 7, 6], [16, 8, 2], [18, 7, 2], [20, 5, 2], [22, 4, 2], [24, 4, 4], [28, 2, 4]],
  [[0, 7, 4], [4, 4, 2], [6, 4, 2], [8, 7, 4], [12, 9, 4], [16, 7, 2], [18, 6, 2], [20, 5, 4], [24, 4, 8]],
  [[0, 0, 4], [4, 0, 2], [6, 2, 2], [8, 4, 4], [12, 4, 4], [16, 5, 4], [20, 7, 4], [24, 4, 4], [28, 7, 4]],
  [[0, 4, 3], [3, 5, 1], [4, 7, 4], [8, 5, 2], [10, 4, 2], [12, 2, 4], [16, 4, 2], [18, 5, 2], [20, 6, 4], [24, 7, 8]],
];

const addFightSongBattery = (
  t: SequencerTrack[],
  offset: number,
  len: number,
  feel: FightSongFeel,
  isLoud: boolean,
  isFinale: boolean,
  rng: () => number
) => {
  const dyn = isLoud ? 'fff' : 'f';
  const art = isLoud ? ['accent'] : undefined;
  const pickOff = rng() > 0.5 ? 2 : 10;

  for (let i = 0; i < len; i++) {
    const s = offset + i;
    const b = i % 16;

    // Punchy finale stinger on final bar (last 8 steps of song)
    if (isFinale && i >= len - 8) {
      if (i === len - 8 || i === len - 4) {
        putNote(t, KICK, s, 1, 1, 'fff', ['accent']);
        putNote(t, SNARE, s, 2, 1, 'fff', ['accent']);
        putNote(t, CYMBAL, s, i === len - 4 ? 1 : 2, 1, 'fff', ['accent']);
        putNote(t, TONBASS, s, 5, 1, 'fff', ['accent']);
        putNote(t, QUINTS, s, i === len - 4 ? 1 : 3, 1, 'fff', ['accent']);
      } else if (i === len - 6) {
        putNote(t, SNARE, s, 1, 1, 'fff');
        putNote(t, TONBASS, s, 3, 1, 'fff');
      }
      continue;
    }

    if (feel === 'CLASSIC_MARCH') {
      if (b % 4 === 0) putNote(t, KICK, s, 1, 1, dyn, art);
      if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, dyn, art);
      else if (b === 0 || b === 8 || b === 14 || (isLoud && b % 2 === 1)) putNote(t, SNARE, s, 1, 1, dyn);
      if (b === 0) putNote(t, CYMBAL, s, 1, 1, dyn, art);
      else if (b === 8) putNote(t, CYMBAL, s, isLoud ? 1 : 3, 1, dyn);
      else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, 'mf');
      if (b === pickOff || b === 14) putNote(t, QUINTS, s, (b % 4) + 1, 1, dyn);
      if (b === 0 || b === 8) putNote(t, TONBASS, s, b === 0 ? 5 : 3, 1, dyn);
      else if (b === 4 || b === 12) putNote(t, TONBASS, s, 1, 1, 'f');
    } else if (feel === 'SHOW_BOUNCE') {
      if (b === 0 || b === 6 || b === 8 || b === 14) putNote(t, KICK, s, 1, 1, dyn, art);
      if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, dyn, art);
      else if (b === 2 || b === 7 || b === 10 || b === 15) putNote(t, SNARE, s, 1, 1, isLoud ? 'ff' : 'f');
      if (b === 0) putNote(t, CYMBAL, s, 1, 1, dyn, art);
      else if (b === 14 && isLoud) putNote(t, CYMBAL, s, 2, 1, dyn, art);
      else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, 'mf');
      if (b === 6 || b === 10 || b === 14) putNote(t, QUINTS, s, b === 6 ? 1 : (b === 10 ? 2 : 4), 1, dyn);
      if (b === 0) putNote(t, TONBASS, s, 5, 1, dyn);
      if (b === 6) putNote(t, TONBASS, s, 4, 1, dyn);
      if (b === 8) putNote(t, TONBASS, s, 3, 1, dyn);
      if (b === 12) putNote(t, TONBASS, s, 2, 1, dyn);
    } else if (feel === 'MILITARY_PRECISION') {
      if (b % 4 === 0) putNote(t, KICK, s, 1, 1, dyn, art);
      if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, dyn, art);
      else if (b === 0 || b === 2 || b === 6 || b === 8 || b === 10 || b === 14 || b === 15) putNote(t, SNARE, s, 1, 1, dyn);
      if (b === 0) putNote(t, CYMBAL, s, 1, 1, dyn, art);
      else if (b === 4 || b === 12) putNote(t, CYMBAL, s, 3, 1, 'f');
      if (b === 14 || b === 15) putNote(t, QUINTS, s, b === 14 ? 2 : 1, 1, dyn);
      if (b === 0 || b === 4 || b === 8 || b === 12) putNote(t, TONBASS, s, ((b / 4) % 2 === 0) ? 5 : 4, 1, dyn);
    } else if (feel === 'SECONDLINE_RALLY') {
      if (b === 0 || b === 6 || b === 10 || b === 12) putNote(t, KICK, s, 1, 1, dyn, art);
      if (b === 4 || b === 9 || b === 14) putNote(t, SNARE, s, 2, 1, dyn, art);
      else if (b === 2 || b === 7 || b === 11) putNote(t, SNARE, s, 1, 1, 'f');
      if (b === 0) putNote(t, CYMBAL, s, 1, 1, dyn, art);
      else if (b === 10) putNote(t, CYMBAL, s, 2, 1, dyn);
      else if (b % 2 === 0) putNote(t, CYMBAL, s, 4, 1, 'mf');
      if (b === 3 || b === 11 || b === 14) putNote(t, QUINTS, s, b === 3 ? 2 : (b === 11 ? 3 : 5), 1, dyn);
      if (b === 0) putNote(t, TONBASS, s, 5, 1, dyn);
      if (b === 6) putNote(t, TONBASS, s, 3, 1, dyn);
      if (b === 10) putNote(t, TONBASS, s, 2, 1, dyn);
    } else {
      // SWING_PEP
      if (b === 0 || b === 8 || b === 11) putNote(t, KICK, s, 1, 1, dyn, art);
      if (b === 4 || b === 12) putNote(t, SNARE, s, 2, 1, dyn, art);
      else if (b === 3 || b === 7 || b === 11 || b === 15) putNote(t, SNARE, s, 1, 1, 'f');
      if (b === 0) putNote(t, CYMBAL, s, 1, 1, dyn, art);
      else if (b === 4 || b === 7 || b === 12 || b === 15) putNote(t, CYMBAL, s, 3, 1, 'mf');
      if (b === 7 || b === 15) putNote(t, QUINTS, s, b === 7 ? 3 : 1, 1, dyn);
      if (b === 0 || b === 8) putNote(t, TONBASS, s, b === 0 ? 5 : 4, 1, dyn);
      if (b === 11) putNote(t, TONBASS, s, 2, 1, 'f');
    }
  }
};

export function generateSchoolFightSongSequence(ctx?: SchoolMusicContext | string): SequencerTrack[] {
  const profile = getSchoolMusicProfile(ctx);
  const steps = 128;
  const t = createBlankTracks(steps);
  const rng = createRng(hashMusicSeed(`${profile.schoolKey}__fight`));
  const tonic = profile.fightSongKeyMidi; // ~60..71
  const prog = PROGRESSIONS[profile.progression];
  const motif = FIGHT_MOTIFS[profile.motifIndex % FIGHT_MOTIFS.length];
  const fanfare = FANFARE_PATTERNS[profile.fanfareIndex % FANFARE_PATTERNS.length];

  // Tuba root MIDI helper (deep brass 29..41)
  const tubaRoot = (barIdx: number): number => {
    const semi = prog[barIdx % 4];
    return clampPitch(tonic - 24 + semi, 28, 41);
  };

  // --- SECTION 1 (0..31): TRIUMPHANT BRASS FANFARE INTRO ---
  fanfare.forEach(([s, deg, d]) => {
    const p = clampPitch(tonic + degToSemi(deg), 60, 81);
    putNote(t, TRUMPET, s, p, d, 'ff', ['accent']);
    putNote(t, FLUTE, s, clampPitch(p + 12, 72, 91), d, 'f');
    putNote(t, PICCOLO, s, clampPitch(p + 12, 79, 96), d, 'f');
    putNote(t, CLARINET, s, clampPitch(p, 60, 82), d, 'f');
    putNote(t, MELLOPHONE, s, clampPitch(p - 5, 55, 74), d, 'f');
    putNote(t, SAX, s, clampPitch(p - 12, 50, 70), d, 'f');
  });
  for (let bar = 0; bar < 2; bar++) {
    const bOff = bar * 16;
    const root = tubaRoot(bar);
    const fifth = clampPitch(root + 7, 29, 43);
    putNote(t, TUBA, bOff + 0, root, 4, 'ff', ['accent']);
    putNote(t, TUBA, bOff + 8, fifth, 4, 'ff', ['accent']);
    putNote(t, TUBA, bOff + 12, root, 4, 'f');
    putNote(t, TROMBONE, bOff + 0, clampPitch(root + 24, 48, 67), 6, 'ff', ['accent']);
    putNote(t, TROMBONE, bOff + 8, clampPitch(fifth + 12, 48, 67), 6, 'ff', ['accent']);
    putNote(t, BARITONE, bOff + 0, clampPitch(root + 12, 45, 62), 8, 'ff');
    putNote(t, BARITONE, bOff + 8, clampPitch(root + 19, 48, 65), 8, 'ff');
  }
  addFightSongBattery(t, 0, 32, profile.feel, false, false, rng);

  // --- SECTION 2 (32..63): CLASSIC FIGHT SONG CHORUS A (Singable Hook + Oom-Pah!) ---
  const writeChorus = (offset: number, isLoud: boolean, useStinger: boolean) => {
    const dyn = isLoud ? 'fff' : 'f';
    const art = isLoud ? ['accent'] : undefined;
    const octShift = isLoud ? 12 : 0;

    motif.forEach(([s, deg, d]) => {
      if (useStinger && s >= 24) return;
      const base = clampPitch(tonic + degToSemi(deg), 60, 79);
      const tpt = isLoud ? clampPitch(base + octShift, 67, 84) : base;
      putNote(t, TRUMPET, offset + s, tpt, d, dyn, art);
      putNote(t, FLUTE, offset + s, clampPitch(base + 12, 72, 92), d, dyn, art);
      putNote(t, PICCOLO, offset + s, clampPitch(base + 24, 79, 99), d, isLoud ? 'fff' : 'f', art);
      putNote(t, CLARINET, offset + s, clampPitch(base, 60, 82), d, dyn, art);
      putNote(t, MELLOPHONE, offset + s, clampPitch(base - 5, 55, 74), d, dyn, art);
      putNote(t, SAX, offset + s, clampPitch(base - 12, 50, 70), d, dyn, art);
    });

    // Oom-Pah tuba + offbeat brass punches (classic pep/fight song drive!)
    for (let bar = 0; bar < 2; bar++) {
      const bOff = offset + bar * 16;
      const root = tubaRoot(bar + (isLoud ? 2 : 0));
      const fifth = clampPitch(root + 7, 29, 43);
      const walk = clampPitch(root + (bar === 0 ? 4 : 5), 29, 43);
      if (useStinger && bar === 1) {
        putNote(t, TUBA, bOff + 0, root, 4, 'fff', ['accent']);
        putNote(t, TUBA, bOff + 4, fifth, 4, 'fff', ['accent']);
      } else {
        putNote(t, TUBA, bOff + 0, root, 3, dyn, art);
        putNote(t, TUBA, bOff + 4, fifth, 3, dyn);
        putNote(t, TUBA, bOff + 8, walk, 3, dyn);
        putNote(t, TUBA, bOff + 12, fifth, 3, dyn);
      }

      const boneRoot = clampPitch(root + 24, 48, 66);
      const boneFifth = clampPitch(boneRoot + 7, 48, 68);
      // Offbeat "&" horn punches for authentic marching fight-song bounce!
      if (!useStinger || bar === 0) {
        putNote(t, TROMBONE, bOff + 2, boneRoot, 2, dyn, art);
        putNote(t, TROMBONE, bOff + 6, boneFifth, 2, dyn, art);
        putNote(t, TROMBONE, bOff + 10, boneRoot, 2, dyn, art);
        putNote(t, TROMBONE, bOff + 14, boneFifth, 2, dyn, art);

        putNote(t, BARITONE, bOff + 0, clampPitch(root + 12, 46, 62), 4, dyn);
        putNote(t, BARITONE, bOff + 6, clampPitch(root + 19, 48, 65), 2, dyn);
        putNote(t, BARITONE, bOff + 8, clampPitch(root + 12, 46, 62), 4, dyn);
        putNote(t, BARITONE, bOff + 14, clampPitch(root + 16, 48, 64), 2, dyn);
      }
    }

    // Explosive "HEY! FIGHT!" V-I final stinger chord on last 8 steps!
    if (useStinger) {
      const domRoot = clampPitch(tonic - 24 + 7, 29, 41);
      const tonRoot = clampPitch(tonic - 24, 29, 41);
      const hitSteps: Array<[number, number]> =
        profile.stingerIndex % 3 === 0
          ? [[24, domRoot], [28, tonRoot]] // classic "FIGHT! WIN!"
          : profile.stingerIndex % 3 === 1
            ? [[24, domRoot], [26, clampPitch(domRoot + 2, 29, 43)], [28, tonRoot]] // triple chant hit!
            : [[24, tonRoot], [28, tonRoot]]; // double stomp!
      hitSteps.forEach(([hs, bass], idx) => {
        const isLast = idx === hitSteps.length - 1;
        const d = isLast ? 4 : 2;
        const leadRoot = isLast ? tonic : tonic + 7;
        putNote(t, TUBA, offset + hs, bass, d, 'fff', ['accent']);
        putNote(t, TROMBONE, offset + hs, clampPitch(leadRoot - 12, 48, 65), d, 'fff', ['accent']);
        putNote(t, BARITONE, offset + hs, clampPitch(leadRoot - 5, 48, 67), d, 'fff', ['accent']);
        putNote(t, MELLOPHONE, offset + hs, clampPitch(leadRoot - 8, 55, 72), d, 'fff', ['accent']);
        putNote(t, TRUMPET, offset + hs, clampPitch(leadRoot + (isLast ? 12 : 0), 67, 84), d, 'fff', ['accent']);
        putNote(t, FLUTE, offset + hs, clampPitch(leadRoot + 12, 72, 92), d, 'fff', ['accent']);
        putNote(t, PICCOLO, offset + hs, clampPitch(leadRoot + 24, 79, 99), d, 'fff', ['accent']);
        putNote(t, CLARINET, offset + hs, clampPitch(leadRoot, 60, 82), d, 'fff', ['accent']);
        putNote(t, SAX, offset + hs, clampPitch(leadRoot - 12, 50, 70), d, 'fff', ['accent']);
      });
    }
  };

  writeChorus(32, false, false);
  addFightSongBattery(t, 32, 32, profile.feel, false, false, rng);

  // --- SECTION 3 (64..95): LOW-BRASS TRIO STRAIN ("STAND UP & CHEER!") + ANSWER STABS ---
  const trioSteps: MotifNote[] = [
    [0, 0, 4], [4, 2, 4], [8, 3, 4], [12, 4, 4],
    [16, 5, 2], [18, 4, 2], [20, 3, 4], [24, 2, 2], [26, 4, 2], [28, 0, 4],
  ];
  const shiftTrio = (profile.seed % 3) - 1; // subtle melodic inflection per school
  trioSteps.forEach(([s, deg, d], idx) => {
    const adjustedDeg = deg + (idx % 3 === 1 ? shiftTrio : 0);
    const lowP = clampPitch(tonic - 12 + degToSemi(adjustedDeg), 48, 66);
    putNote(t, TROMBONE, 64 + s, lowP, d, 'ff', ['accent']);
    putNote(t, BARITONE, 64 + s, clampPitch(lowP, 45, 62), d, 'ff');
    putNote(t, SAX, 64 + s, clampPitch(lowP + 12, 55, 72), d, 'f');
    putNote(t, MELLOPHONE, 64 + s, clampPitch(lowP + 7, 55, 74), d, 'f');
    putNote(t, CLARINET, 64 + s, clampPitch(lowP + 12, 60, 82), d, 'mf');
    putNote(t, FLUTE, 64 + s, clampPitch(lowP + 24, 72, 92), d, 'mf');
  });
  // High trumpet answering fanfare stabs every 8 steps!
  [6, 14, 22, 30].forEach((hs, idx) => {
    const stabDeg = idx % 2 === 0 ? 4 : 7;
    putNote(t, TRUMPET, 64 + hs, clampPitch(tonic + degToSemi(stabDeg), 67, 82), 2, 'ff', ['accent']);
    putNote(t, PICCOLO, 64 + hs, clampPitch(tonic + degToSemi(stabDeg) + 12, 79, 96), 2, 'ff', ['accent']);
  });
  for (let bar = 0; bar < 2; bar++) {
    const bOff = 64 + bar * 16;
    const root = tubaRoot(bar + 1);
    const fifth = clampPitch(root + 7, 29, 43);
    putNote(t, TUBA, bOff + 0, root, 3, 'ff');
    putNote(t, TUBA, bOff + 4, fifth, 3, 'ff');
    putNote(t, TUBA, bOff + 8, clampPitch(root + 2, 29, 43), 3, 'ff');
    putNote(t, TUBA, bOff + 12, fifth, 3, 'ff');
  }
  addFightSongBattery(t, 64, 32, profile.feel, false, false, rng);

  // --- SECTION 4 (96..127): EXPLOSIVE fff OUT-CHORUS + STINGER TAG! ---
  writeChorus(96, true, true);
  addFightSongBattery(t, 96, 32, profile.feel, true, true, rng);

  return t;
}

// =========================================================================
// SCHOOL-UNIQUE DRUMLINE CADENCE & SERIES COMPOSER
// Every school + every cadence slot gets its own distinct musical DNA!
// =========================================================================

type QuintContour = 'UP' | 'DOWN' | 'ZIGZAG' | 'AROUND' | 'INSIDE_OUT' | 'CROSSOVER' | 'BOUNCE' | 'SPLIT_RUN';
const QUINT_CONTOURS: Record<QuintContour, number[]> = {
  UP: [5, 4, 3, 2, 1],
  DOWN: [1, 2, 3, 4, 5],
  ZIGZAG: [1, 3, 2, 4, 5, 3, 2, 1],
  AROUND: [1, 2, 4, 5, 3, 1],
  INSIDE_OUT: [3, 2, 4, 1, 5, 3],
  CROSSOVER: [2, 1, 4, 3, 5, 2],
  BOUNCE: [4, 2, 4, 1, 3, 5],
  SPLIT_RUN: [1, 1, 2, 3, 4, 5, 2, 1],
};
const CONTOUR_KEYS: QuintContour[] = ['UP', 'DOWN', 'ZIGZAG', 'AROUND', 'INSIDE_OUT', 'CROSSOVER', 'BOUNCE', 'SPLIT_RUN'];

// Populates a 32-step unique drumline pattern into tracks `t` starting at `offset`.
function writeUniqueCadenceBlock(
  t: SequencerTrack[],
  offset: number,
  seed: number,
  intensity: number, // 0..3
  includeBrassHook: boolean,
  tonicMidi: number
) {
  const rng = createRng(seed);
  const dynMain = intensity >= 3 ? 'fff' : intensity >= 2 ? 'ff' : 'f';
  const contour = CONTOUR_KEYS[Math.floor(rng() * CONTOUR_KEYS.length)];
  const quintSeq = QUINT_CONTOURS[contour];

  // Unique 16-step snare accent & tap rhythm
  const accentPool = [2, 4, 6, 7, 9, 10, 11, 12, 13, 14];
  const accents = new Set<number>([4, 12]);
  const extraAccents = 1 + Math.floor(rng() * 3);
  for (let k = 0; k < extraAccents; k++) {
    accents.add(accentPool[Math.floor(rng() * accentPool.length)]);
  }
  const ghostProb = 0.25 + rng() * 0.35;
  const clickSteps = new Set<number>();
  if (rng() > 0.35) clickSteps.add(rng() > 0.5 ? 2 : 6);
  if (rng() > 0.45) clickSteps.add(rng() > 0.5 ? 10 : 14);

  // Unique 16-step bass split pattern (drums 1..5)
  const bassPattern: number[] = Array(16).fill(0);
  bassPattern[0] = 5;
  const bassHits = 4 + Math.floor(rng() * 4);
  for (let k = 0; k < bassHits; k++) {
    const pos = 1 + Math.floor(rng() * 15);
    bassPattern[pos] = 1 + Math.floor(rng() * 5);
  }
  if (!bassPattern[8]) bassPattern[8] = rng() > 0.4 ? 3 : 4;

  // Unique kick pattern
  const kickSteps = new Set<number>([0]);
  const kickCandidates = [3, 6, 8, 10, 11, 12, 14];
  const kickCount = 2 + Math.floor(rng() * 3);
  for (let k = 0; k < kickCount; k++) {
    kickSteps.add(kickCandidates[Math.floor(rng() * kickCandidates.length)]);
  }

  // Unique cymbal ride/sizzle pattern
  const cymStep = rng() > 0.5 ? 2 : 4;
  const chokeStep = rng() > 0.4 ? (rng() > 0.5 ? 14 : 10) : -1;

  for (let i = 0; i < 32; i++) {
    const s = offset + i;
    const b = i % 16;
    const isSecondBar = i >= 16;

    // Snare
    if (accents.has(b) || (isSecondBar && b === 14 && intensity >= 2)) {
      putNote(t, SNARE, s, 2, 1, dynMain, intensity >= 2 ? ['accent'] : undefined);
    } else if (clickSteps.has(b)) {
      putNote(t, SNARE, s, 3, 1, 'f'); // stick click
    } else if (rng() < ghostProb) {
      putNote(t, SNARE, s, 1, 1, isSecondBar ? 'f' : 'mf');
    }

    // Quints / Tenors (with distinct contour per school!)
    const hitQuint = isSecondBar
      ? (b % 2 === 0 || b >= 11 || rng() < 0.35)
      : (b % 3 === 0 || b === 14 || rng() < 0.25);
    if (hitQuint) {
      const qDrum = quintSeq[(i + Math.floor(rng() * 2)) % quintSeq.length];
      putNote(t, QUINTS, s, qDrum, 1, isSecondBar ? dynMain : 'f', isSecondBar && b === 14 ? ['accent'] : undefined);
    }

    // Marching Tonal Bass 1..5 splits
    const bp = bassPattern[b];
    if (bp > 0) {
      const shifted = isSecondBar && b >= 10 ? ((bp + 1) % 5) + 1 : bp;
      putNote(t, TONBASS, s, shifted, 1, shifted === 5 ? dynMain : 'f');
    }

    // Kick
    if (kickSteps.has(b)) {
      putNote(t, KICK, s, 1, 1, dynMain);
    }

    // Cymbals
    if (i === 0 || (isSecondBar && b === 0 && intensity >= 2)) {
      putNote(t, CYMBAL, s, 1, 1, dynMain, ['accent']);
    } else if (isSecondBar && b === chokeStep) {
      putNote(t, CYMBAL, s, 2, 1, dynMain);
    } else if (b % cymStep === 0) {
      putNote(t, CYMBAL, s, intensity >= 3 ? 3 : 4, 1, 'mf');
    }
  }

  // Optional signature brass/tuba stadium callout hook for the school's feature cadence (`t_cad_crank`)
  if (includeBrassHook) {
    const hookDegrees = [0, 2, 3, 4, 5, 7];
    const riffNotes: Array<[number, number, number]> = [];
    let cursor = 0;
    while (cursor < 28) {
      const deg = hookDegrees[Math.floor(rng() * hookDegrees.length)];
      const dur = rng() > 0.5 ? 2 : 3;
      riffNotes.push([cursor, deg, dur]);
      cursor += dur + (rng() > 0.65 ? 1 : 2);
    }
    riffNotes.forEach(([rs, deg, dur]) => {
      const tubaP = clampPitch(tonicMidi - 24 + degToSemi(deg), 28, 41);
      const boneP = clampPitch(tonicMidi - 12 + degToSemi(deg), 48, 66);
      const tptP = clampPitch(tonicMidi + degToSemi(deg), 60, 80);
      putNote(t, TUBA, offset + rs, tubaP, dur, 'ff', ['accent']);
      putNote(t, TROMBONE, offset + rs, boneP, dur, 'ff', ['accent']);
      putNote(t, BARITONE, offset + rs, clampPitch(boneP, 45, 62), dur, 'f');
      putNote(t, TRUMPET, offset + rs, tptP, dur, 'ff', ['accent']);
      putNote(t, MELLOPHONE, offset + rs, clampPitch(tptP - 5, 55, 74), dur, 'f');
      putNote(t, SAX, offset + rs, clampPitch(tptP - 12, 50, 70), dur, 'f');
    });
  }
}

export type CadenceSlotKey =
  | 't_cad_1'
  | 't_cad_2'
  | 't_cad_3'
  | 't_cad_crank'
  | 't_cad_series_1'
  | 't_cad_series_2'
  | 't_cad_series_3'
  | 't_cad_series_full';

export function generateSchoolCadenceSequence(
  ctx: SchoolMusicContext | string | undefined,
  slot: CadenceSlotKey
): SequencerTrack[] {
  const profile = getSchoolMusicProfile(ctx);
  const baseKey = profile.schoolKey;

  if (slot === 't_cad_series_full') {
    // Literally stitches THAT school's Section A -> Section B -> Section C -> Explosive Finale Tag!
    const t = createBlankTracks(128);
    writeUniqueCadenceBlock(t, 0, hashMusicSeed(`${baseKey}__t_cad_series_1_a`), 1, false, profile.fightSongKeyMidi);
    writeUniqueCadenceBlock(t, 32, hashMusicSeed(`${baseKey}__t_cad_series_2_a`), 2, false, profile.fightSongKeyMidi);
    writeUniqueCadenceBlock(t, 64, hashMusicSeed(`${baseKey}__t_cad_series_3_a`), 2, false, profile.fightSongKeyMidi);
    writeUniqueCadenceBlock(t, 96, hashMusicSeed(`${baseKey}__t_cad_series_full_tag`), 3, true, profile.fightSongKeyMidi);
    return t;
  }

  if (slot === 't_cad_crank') {
    // 128-step feature cadence with the school's own signature brass/tuba crank hook!
    const t = createBlankTracks(128);
    writeUniqueCadenceBlock(t, 0, hashMusicSeed(`${baseKey}__t_cad_crank_a`), 2, true, profile.fightSongKeyMidi);
    writeUniqueCadenceBlock(t, 32, hashMusicSeed(`${baseKey}__t_cad_crank_b`), 2, false, profile.fightSongKeyMidi);
    writeUniqueCadenceBlock(t, 64, hashMusicSeed(`${baseKey}__t_cad_crank_c`), 2, true, profile.fightSongKeyMidi);
    writeUniqueCadenceBlock(t, 96, hashMusicSeed(`${baseKey}__t_cad_crank_d`), 3, true, profile.fightSongKeyMidi);
    return t;
  }

  const intensity = slot === 't_cad_series_3' || slot === 't_cad_3' ? 3 : 2;
  const t = createBlankTracks(64);
  writeUniqueCadenceBlock(t, 0, hashMusicSeed(`${baseKey}__${slot}_a`), Math.max(1, intensity - 1), false, profile.fightSongKeyMidi);
  writeUniqueCadenceBlock(t, 32, hashMusicSeed(`${baseKey}__${slot}_b`), intensity, false, profile.fightSongKeyMidi);
  return t;
}

export function isCadenceSlotId(trackId?: string): trackId is CadenceSlotKey {
  if (!trackId) return false;
  return (
    trackId === 't_cad_1' ||
    trackId === 't_cad_2' ||
    trackId === 't_cad_3' ||
    trackId === 't_cad_crank' ||
    trackId === 't_cad_series_1' ||
    trackId === 't_cad_series_2' ||
    trackId === 't_cad_series_3' ||
    trackId === 't_cad_series_full'
  );
}

/**
 * Applies a school's unique fight song, unique cadences, unique cadence names,
 * and unique cadence series onto a track library (non-mutating).
 */
export function applySchoolSignatureTracks(
  tracks: MusicTrack[],
  ctx?: SchoolMusicContext | string
): MusicTrack[] {
  const profile = getSchoolMusicProfile(ctx);
  const shortArtist = profile.batteryLabel || `${profile.schoolLabel} Drumline`;
  const spiritArtist = `${profile.schoolLabel} Band`;

  return tracks.map((track) => {
    if (!track || track.isCustom) return track;

    if (track.id === 't_fight_song') {
      return {
        ...track,
        title: profile.fightSongTitle,
        artist: spiritArtist,
        bpm: profile.fightSongBpm,
        duration: '0:48',
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolFightSongSequence(profile.schoolKey),
      };
    }

    if (track.id === 't_cad_1') {
      return {
        ...track,
        title: profile.cadenceNames[0],
        artist: shortArtist,
        bpm: profile.cadenceBpms[0],
        duration: '0:22',
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_1'),
      };
    }
    if (track.id === 't_cad_2') {
      return {
        ...track,
        title: profile.cadenceNames[1],
        artist: shortArtist,
        bpm: profile.cadenceBpms[1],
        duration: '0:22',
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_2'),
      };
    }
    if (track.id === 't_cad_3') {
      return {
        ...track,
        title: profile.cadenceNames[2],
        artist: shortArtist,
        bpm: profile.cadenceBpms[2],
        duration: '0:20',
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_3'),
      };
    }
    if (track.id === 't_cad_crank') {
      return {
        ...track,
        title: profile.cadenceNames[3],
        artist: shortArtist,
        bpm: profile.cadenceBpms[3],
        duration: '0:32',
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_crank'),
      };
    }
    if (track.id === 't_cad_series_1') {
      return {
        ...track,
        title: `${profile.seriesName}: ${profile.seriesParts[0]}`,
        artist: shortArtist,
        bpm: profile.seriesBpms[0],
        duration: '0:25',
        cadenceSeriesName: profile.seriesName,
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_series_1'),
      };
    }
    if (track.id === 't_cad_series_2') {
      return {
        ...track,
        title: `${profile.seriesName}: ${profile.seriesParts[1]}`,
        artist: shortArtist,
        bpm: profile.seriesBpms[1],
        duration: '0:25',
        cadenceSeriesName: profile.seriesName,
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_series_2'),
      };
    }
    if (track.id === 't_cad_series_3') {
      return {
        ...track,
        title: `${profile.seriesName}: ${profile.seriesParts[2]}`,
        artist: shortArtist,
        bpm: profile.seriesBpms[2],
        duration: '0:25',
        cadenceSeriesName: profile.seriesName,
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_series_3'),
      };
    }
    if (track.id === 't_cad_series_full') {
      return {
        ...track,
        title: `${profile.seriesName} (Full)`,
        artist: shortArtist,
        bpm: profile.seriesBpms[3],
        duration: '1:10',
        cadenceSeriesName: profile.seriesName,
        schoolMusicKey: profile.schoolKey,
        sequence: generateSchoolCadenceSequence(profile.schoolKey, 't_cad_series_full'),
      };
    }

    return track;
  });
}

export function getAllCuratedSchoolKeys(): string[] {
  return Object.keys(CURATED_SCHOOL_MUSIC);
}

export function getSchoolFallbackCadenceTitle(ctx?: SchoolMusicContext | string): string {
  return getSchoolMusicProfile(ctx).cadenceNames[0];
}

export function getSchoolCategoryLabel(category: SongCategory): string {
  return category;
}
