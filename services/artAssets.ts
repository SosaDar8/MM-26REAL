import stadiumClassicArt from '../src/assets/images/pixel_stadium_classic_1795289184577.webp';
import blackExcellenceMuralArt from '../src/assets/images/pixel_heritage_mural_1795289185372.webp';
import drumlineCloseupArt from '../src/assets/images/pixel_drumline_crank_1795289186999.webp';
import brassMajoretteArt from '../src/assets/images/pixel_brass_majorette_1795289187627.webp';
import campusQuadArt from '../src/assets/images/pixel_campus_quad_1795289187828.webp';
import langstonTyphoonArt from '../src/assets/images/pixel_langston_typhoon_1795541953708.webp';
import coverArtDefinitive from '../src/assets/images/cover_art_definitive.webp';
import type { SectionKey } from '../types';

export {
  stadiumClassicArt,
  blackExcellenceMuralArt,
  drumlineCloseupArt,
  brassMajoretteArt,
  campusQuadArt,
  langstonTyphoonArt,
  coverArtDefinitive,
};

export interface ArtworkItem {
  id: string;
  title: string;
  subtitle: string;
  era: string;
  image: string;
  caption: string;
  historicSignificance: string;
  tag: string;
}

export interface FictionalLegend {
  id: string;
  name: string;
  title: string;
  institution: string;
  era: string;
  impact: string;
  signatureQuote: string;
  art: string;
}

export const FICTIONAL_MUSEUM_LEGENDS: FictionalLegend[] = [
  {
    id: 'legend_carrington',
    name: 'Dr. Elijah D. Carrington',
    title: 'Showman Architect of the National #1 Typhoon',
    institution: 'Langston State University · Mighty Maroon Typhoon (Est. 1871)',
    era: 'National Champions · #1 Era',
    impact: 'Led Langston State University’s Mighty Maroon Typhoon to National Champion #1 status, uniting crisp maroon-and-white show-style uniforms, gold-sash and cape Drum Major pageantry, and iconic beret-clad podium command.',
    signatureQuote: 'When the Mighty Maroon Typhoon steps onto the yard, precision and showmanship storm the stadium as one.',
    art: langstonTyphoonArt
  },
  {
    id: 'legend_holloway',
    name: 'Dr. Marcus "8-to-5" Holloway',
    title: 'The Architect of High-Stepping Precision',
    institution: 'Magnolia A&M Marching Monarchs',
    era: '1946–1994',
    impact: 'Created the signature 90-degree knee lift, rapid cadence transitions, and synchronized halftime pageantry that transformed Black collegiate bands into championship spectacles.',
    signatureQuote: 'Every yard line belongs to the band that outworks gravity.',
    art: blackExcellenceMuralArt
  },
  {
    id: 'legend_toussaint',
    name: 'Director Virgil "Doc Boom" Toussaint',
    title: 'Master of the Fifth Quarter Wall of Sound',
    institution: 'Delta Tech Sonic Imperials',
    era: '1968–2006',
    impact: 'Pioneered directional sousaphone choir arrays and gospel-funk brass voicings that shook stadiums from dusk through the final chord of the Fifth Quarter.',
    signatureQuote: 'Balance the bottom first, and the melody will fly clear out the bowl.',
    art: stadiumClassicArt
  },
  {
    id: 'legend_vance',
    name: 'Prof. Lucille "Miss Rhythm" Vance',
    title: 'Founder of Showtime Auxiliary & Majorette Craft',
    institution: 'Brazos State Golden Fire',
    era: '1962–1991',
    impact: 'Merged Jazz-funk bucking, ballet athleticism, and synchronized flag storytelling into an indispensable centerpiece of HBCU halftime culture.',
    signatureQuote: 'Movement is music made visible to the top row.',
    art: brassMajoretteArt
  },
  {
    id: 'legend_booker',
    name: 'Maestro Solomon "King Crank" Booker',
    title: 'Innovator of High-Tension Battery Polyrhythm',
    institution: 'Savannah Bay Royal Aristocrats',
    era: '1975–2012',
    impact: 'Built the iconic split five-bass melodic cadence book and visual rimshot choreography practiced in band rooms across the league today.',
    signatureQuote: 'If Beat Two breathes right, a hundred horns catch lightning.',
    art: drumlineCloseupArt
  },
  {
    id: 'legend_bellamy',
    name: 'Dr. Evelyn "Cadence" Bellamy',
    title: 'Dean of Music Education & Yard Scholars',
    institution: 'Langston Heights Conservatory',
    era: '1954–1988',
    impact: 'Championed full-tuition band scholarships and mentored over three hundred future band directors, arrangers, and community music educators.',
    signatureQuote: 'First-class musicianship starts with first-class scholarship on the yard.',
    art: campusQuadArt
  },
  {
    id: 'legend_dave',
    name: 'Drum Major Dave & Class of ’99 Captains',
    title: 'Champions of "The First Step" Era',
    institution: 'Alumni Trailblazers Heritage Wing',
    era: '1995–1999',
    impact: 'Led their rebuilding program from an 18-piece pep line into a 160-horn National Classic champion through relentless early-morning basics blocks.',
    signatureQuote: 'Nobody skips beat one when the whole section marches as family.',
    art: brassMajoretteArt
  }
];

export const ARTWORK_GALLERY: ArtworkItem[] = [
  {
    id: 'art_langston_typhoon',
    title: 'Mighty Maroon Typhoon: National #1 Dynasty',
    subtitle: 'Dr. Elijah D. Carrington & Langston State University (Est. 1871)',
    era: 'National Champions • Langston State Univ. Est. 1871',
    image: langstonTyphoonArt,
    caption: 'Beret-clad Showman Director Dr. Elijah D. Carrington leads the Mighty Maroon Typhoon in crisp maroon-and-white chest-shield uniforms and gold-sash, caped Drum Major regalia.',
    historicSignificance: 'From Langston State University’s founding in 1871 to their National Champion #1 show-style dominance under Dr. Carrington, the Mighty Maroon Typhoon embodies discipline, swagger, and championship sound.',
    tag: 'NATIONAL CHAMPIONS'
  },
  {
    id: 'art_classic',
    title: 'Saturday Night Classic: Zero Yard Line',
    subtitle: 'Full Stadium Halftime Pageantry & 5th Quarter Atmosphere',
    era: 'Classic Era • Bayou Crown / Heritage Bowl',
    image: stadiumClassicArt,
    caption: 'Under stadium floodlights, 200+ horns lock into high-step unison while tens of thousands stay in the stands long after the scoreboard hits 0:00.',
    historicSignificance: 'Classic weekends turn Southern and Midwestern stadiums into nationwide celebrations of Black collegiate culture, alumni reunions, scholarship fundraising, and musical brotherhood.',
    tag: 'STADIUM CLASSIC'
  },
  {
    id: 'art_mural',
    title: 'Wall of Sound: Legacy of Black Excellence',
    subtitle: 'Tribute to Dr. Holloway, Prof. Vance & Fictional Band Pioneers',
    era: '1946–Present • The Show-Style Revolution',
    image: blackExcellenceMuralArt,
    caption: 'From Dr. Marcus "8-to-5" Holloway’s revolutionary drill geometry to Doc Boom Toussaint’s wall of brass—every downbeat carries generations of pride.',
    historicSignificance: 'Pioneer HBCU bands transformed collegiate marching from stiff military parade drills into high-energy choreography, polyphonic pop-soul arranging, and community uplift.',
    tag: 'HERITAGE MURAL'
  },
  {
    id: 'art_drumline',
    title: 'Stick Control & Crank: The Heavy Battery',
    subtitle: 'Close-Up on the Heartbeat of Friday Night Lights',
    era: 'Modern Battery • High-Tension Kevlar & Split Basses',
    image: drumlineCloseupArt,
    caption: 'Crisp rimshots, lightning stick-tricks, and 5-way tonal bass splits taught under Maestro Solomon Booker lock the groove before the horns raise to box position.',
    historicSignificance: 'HBCU percussion sections pioneered showmanship cadences, choreographed visual stick work, and polyrhythmic grooves rooted directly in diaspora rhythmic traditions.',
    tag: 'DRUMLINE CLOSE-UP'
  },
  {
    id: 'art_brass_majorette',
    title: '5th Quarter: Brass Power & Majorette Grace',
    subtitle: 'Screaming Leads, Sousaphone Wall & Dance-Line Precision',
    era: 'Golden Era of the Stand Battle',
    image: brassMajoretteArt,
    caption: 'Trumpet bells flash skyward in synchronized ripples while Prof. Lucille Vance’s majorette standard leaps under dual stadium spotlights.',
    historicSignificance: 'Black women majorettes and dance lines elevated bucking, Jazz-funk choreography, and athleticism to an indispensable pillar of Black college halftime artistry.',
    tag: '5TH QUARTER'
  },
  {
    id: 'art_campus_quad',
    title: 'The Yard & Historic Band Hall',
    subtitle: 'Where Early Morning Arcs & Lifelong Friendships Begin',
    era: 'The Yard • Fall Camp & Homecoming Week',
    image: campusQuadArt,
    caption: 'Sunrise brick archways, campus oaks, and horn cases carried past Dr. Evelyn Bellamy’s historic Band Hall steps before dawn sectional rehearsals.',
    historicSignificance: 'Founded in the post-Civil War era, Historically Black Colleges and Universities nurtured music educators, civic leaders, and first-generation scholars against extraordinary odds.',
    tag: 'CAMPUS TRADITION'
  }
];

export interface HeritageTimelineItem {
  year: string;
  title: string;
  institution: string;
  detail: string;
  badge: string;
}

export const HBCU_HERITAGE_TIMELINE: HeritageTimelineItem[] = [
  {
    year: '1871',
    title: 'Langston State University & The Mighty Maroon Typhoon Lineage',
    institution: 'Langston State Univ. · Est. 1871',
    detail: 'Founded in 1871, Langston State University builds a proud tradition of Black collegiate scholarship and musical pageantry that culminates in the National #1 Mighty Maroon Typhoon.',
    badge: 'EST. 1871'
  },
  {
    year: '1874–1892',
    title: 'Cornet & Campus Jubilee Ensembles Emerge',
    institution: 'Langston Heights College & St. Augustine Tech',
    detail: 'Early Black collegiate music halls organize brass bands and touring jubilee choirs that fund campus scholarships and new auditoriums.',
    badge: 'FOUNDATION'
  },
  {
    year: '1946',
    title: 'Birth of High-Step Showmanship',
    institution: 'Magnolia A&M Marching Monarchs (Dr. Marcus Holloway)',
    detail: 'Dr. Holloway introduces the crisp 8-to-5 knee lift, soul-jazz horn arrangements, and fast-tempo pageantry that transforms halftime forever.',
    badge: 'REVOLUTION'
  },
  {
    year: '1958',
    title: 'First National Broadcast Showcase',
    institution: 'Savannah Bay State Royal Aristocrats',
    detail: 'The Royal Aristocrats deliver an electrifying televised Classic performance, inspiring a wave of precision show-style programs coast to coast.',
    badge: 'PIONEER'
  },
  {
    year: '1969',
    title: 'Majorette Lines & Mace Acrobatics Elevated',
    institution: 'Brazos State Golden Fire (Prof. Lucille Vance)',
    detail: 'Prof. Vance’s auxiliary corps formalizes high-energy bucking, baton choreography, and synchronized visual storytelling alongside full brass hits.',
    badge: 'AUXILIARY'
  },
  {
    year: '1984',
    title: 'Grand Golden Baton Trophy Victory',
    institution: 'Delta Tech Sonic Imperials (Director Virgil Toussaint)',
    detail: 'Show-style craftsmanship earns college band’s highest national honor, cementing high-octane volume alongside symphonic intonation.',
    badge: 'HONOR'
  },
  {
    year: 'National #1',
    title: 'Mighty Maroon Typhoon Show-Style Championship',
    institution: 'Langston State University (Dr. Elijah D. Carrington)',
    detail: 'With Dr. Carrington directing from the podium in his signature maroon beret and LSU crest, the Mighty Maroon Typhoon claims National Champion #1 honors in electrifying show style.',
    badge: 'CHAMPION'
  },
  {
    year: 'Today',
    title: 'Global Cultural Blueprint',
    institution: '100+ Yard Programs Across the League',
    detail: 'HBCU bands headline championship bowls, festival mainstages, and viral Fifth Quarters while mentoring thousands of student musicians.',
    badge: 'LEGACY'
  }
];

export interface ExcellenceExhibit {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  summary: string;
  keyFacts: string[];
  accentColor: string;
}

export const BLACK_EXCELLENCE_EXHIBITS: ExcellenceExhibit[] = [
  {
    id: 'exhibit_typhoon',
    title: 'Mighty Maroon Typhoon: Maroon, White & Gold Mace',
    subtitle: 'Langston State University · Dr. Elijah D. Carrington',
    image: langstonTyphoonArt,
    summary: 'At Langston State University (Est. 1871), Director Dr. Elijah D. Carrington paired uncompromising show-style musicianship with unforgettable visual uniforms—maroon-and-white Season 1 chest shields, tall plumed shakos, and a caped Drum Major bearing the striped sash and gold mace.',
    keyFacts: [
      'Recognized as National Champions and ranked National #1 in high-energy Show-Style performance.',
      'Dr. Carrington’s maroon beret, sunglasses, and crisp LSU crest define unmistakable podium leadership.',
      'Drum Majors command the yard in gold-medallion shakos, striped sashes, and crimson-and-gold capes.'
    ],
    accentColor: '#991b1b'
  },
  {
    id: 'exhibit_sound',
    title: 'The Science of the Wall of Sound',
    subtitle: 'Projection Without Compromise',
    image: brassMajoretteArt,
    summary: 'Fictional arrangers like Doc Boom Toussaint balance cranking tuba basslines with crisp articulation, stacked horn voicings, and call-and-response brass stabs rooted in Black church, R&B, and funk idioms.',
    keyFacts: [
      'Directional sousaphone bell walls project low-frequency thunder across stadium bowls.',
      'Trombone counter-melodies voice beneath screaming soprano trumpets for harmonic punch.',
      'Rehearsal ethos blends sectional pride with relentless ear training and pitch balance.'
    ],
    accentColor: '#f59e0b'
  },
  {
    id: 'exhibit_drumline',
    title: 'Polyrhythm & Pocket: Battery Craft',
    subtitle: 'From Heritage Cadences to Kevlar Heads',
    image: drumlineCloseupArt,
    summary: 'Maestro Booker’s cadence books translate African diaspora polyrhythm onto high-tension snares, melodic multi-tenors, and split 5-bass melodic runs.',
    keyFacts: [
      'High-collar snare crank delivers rifle-crack rimshots audible through 100 brass horns.',
      'Bass drummers split cascading 16th-note melodies across five tuned drums.',
      'Back-sticking and visual stick-tricks require absolute rhythmic lock across the arc.'
    ],
    accentColor: '#ef4444'
  },
  {
    id: 'exhibit_classic',
    title: 'Homecoming & The Magic of Classic Weekends',
    subtitle: 'More Than a Football Halftime',
    image: stadiumClassicArt,
    summary: 'Classic games bring generations of alumni, yard service chapters, and aspiring student scholars together under one roof—where halftime is the main event.',
    keyFacts: [
      'The 5th Quarter turns stadium rivalry into mutual musical respect and community joy.',
      'Alumni booster chapters fund instruments, uniforms, and emergency scholarships year-round.',
      'Band service orders anchor academic accountability, horn care, and brotherhood.'
    ],
    accentColor: '#eab308'
  },
  {
    id: 'exhibit_scholars',
    title: 'Scholars First: Life on the Yard',
    subtitle: 'Discipline Behind Every High Mark',
    image: campusQuadArt,
    summary: 'Following Dr. Evelyn Bellamy’s creed, every Saturday show features future engineers, doctors, educators, and student leaders balancing 6 AM basics with full degree loads.',
    keyFacts: [
      'Scholarship retention programs empower first-generation Black college graduates nationwide.',
      'Section captains serve as peer mentors—checking grades, inspection, and wellness.',
      'Former student leaders carry HBCU standards into community halls worldwide.'
    ],
    accentColor: '#10b981'
  }
];

export const SECTION_CULTURAL_SPOTLIGHTS: Record<SectionKey, { tradition: string; sonicRole: string }> = {
  BRASS: {
    tradition: 'Full Brass Wall — Anchored in gospel, soul, and high-power arena projection.',
    sonicRole: 'Commands the midrange and harmonic punch across every yard line.'
  },
  TRUMPET: {
    tradition: 'Screamer Heritage — Carrying high-note solos and soaring melodic calls since the swing era.',
    sonicRole: 'Cuts cleanly above 100 horns on choruses, fanfares, and stand tune peaks.'
  },
  TROMBONE: {
    tradition: 'Slide & Growl Lineage — Famous for gritty tailgate glissandos and rhythmic counter-lines.',
    sonicRole: 'Drives syncopated low-mid grooves and synchronized horn flashes.'
  },
  TUBA: {
    tradition: 'Sousaphone Heavyweights — The unmistakable thunder of the HBCU 5th Quarter.',
    sonicRole: 'Locks walking basslines, drops sub-harmonic hits, and powers stadium chants.'
  },
  WOODWINDS: {
    tradition: 'Velocity & Color — Flutes, clarinets, and screaming saxes weaving bright ornamental runs.',
    sonicRole: 'Adds blazing 16th-note embellishments, soulful reed riffs, and upper shimmer.'
  },
  DRUMLINE: {
    tradition: 'The Heartbeat — Rooted in diaspora polyrhythms, street parades, and crisp field cadence craft.',
    sonicRole: 'Sets tempo, groove pocket, and electrifying call-and-response breaks.'
  },
  SNARE: {
    tradition: 'Razor-Sharp Hands — Known for deafening rimshots, stick-tricks, and blazing roll cleanliness.',
    sonicRole: 'Defines the articulate front-edge crack of the battery.'
  },
  TENOR: {
    tradition: 'Melodic Sweepers — Quints, quads, or chest tenors painting rapid drum-to-drum contours.',
    sonicRole: 'Bridges high snare articulation and booming tonal bass thunder.'
  },
  DRUM_MAJOR: {
    tradition: 'Mace Commanders — Whistle calls, precision high-step struts, and fearless backbends.',
    sonicRole: 'Cues tempo, downbeats, and dramatic stops across the 100-yard field.'
  },
  MAJORETTES: {
    tradition: 'Queens of the Field — High-kick precision, Jazz-funk bucking, and commanding stage poise.',
    sonicRole: 'Translates every brass hit and drumline drop into unforgettable visual storytelling.'
  },
  GUARD: {
    tradition: 'Visual Architects — Silk flags, rifles, and sabres framing the drill canvas in living color.',
    sonicRole: 'Accentuates dynamic swells and sweeping ballad releases.'
  }
};

export const ICONIC_HBCU_QUOTES: { quote: string; attribution: string }[] = [
  {
    quote: 'Practice until you cannot get it wrong—precision is the highest form of soul.',
    attribution: 'Dr. Marcus "8-to-5" Holloway'
  },
  {
    quote: 'When the Mighty Maroon Typhoon steps onto the yard, every horn, gauntlet, and plume answers to excellence.',
    attribution: 'Dr. Elijah D. Carrington · Langston State University'
  },
  {
    quote: 'Early is on time, on time is late, and halftime belongs to those who earned it on the field.',
    attribution: 'Dr. Evelyn "Cadence" Bellamy'
  },
  {
    quote: 'When the sousaphones breathe together and the snares crack on Beat 2, the whole stadium rises.',
    attribution: 'Director Virgil "Doc Boom" Toussaint'
  },
  {
    quote: 'Every note carries the shoulders of ancestors who built these yards so our music could echo forever.',
    attribution: 'Alumni Heritage Wing Credo'
  }
];
