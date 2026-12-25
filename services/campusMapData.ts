import { CampusLocation, CampusLocationId, School, Job, CareerTimeState } from '../types';
import { SCHOOLS_DATA } from '../constants';

export interface DateDialogueChoice {
    id: string;
    text: string;
    reactionText: string;
    points: number; // Affinity/Romance or Friendship points
    tone: 'CHARMING' | 'FUNNY' | 'PASSIONATE' | 'NERDY' | 'BOLD' | 'SUPPORTIVE';
    expression: 'HAPPY' | 'FLIRTY' | 'LAUGHING' | 'BLUSHING' | 'SURPRISED' | 'THINKING';
}

export interface DateDialogueStep {
    speakerText: string;
    speakerEmotion: 'NORMAL' | 'HAPPY' | 'FLIRTY' | 'LAUGHING' | 'BLUSHING' | 'THINKING' | 'SURPRISED';
    choices: DateDialogueChoice[];
}

export interface DateScenario {
    id: string;
    characterId: string;
    characterName: string;
    characterRole: string;
    characterAvatarColor: string;
    characterInstrument: string;
    type: 'DATE' | 'HANGOUT';
    title: string;
    description: string;
    locationId: CampusLocationId;
    locationName: string;
    bgTheme: string;
    energyCost: number;
    walletCost: number;
    dialogueSteps: DateDialogueStep[];
    outcomes: {
        perfect: { text: string; bonusRomance: number; bonusChemistry: number; energyBonus: number };
        great: { text: string; bonusRomance: number; bonusChemistry: number };
        okay: { text: string; bonusRomance: number; bonusChemistry: number };
    };
}

export const CAMPUS_JOBS: Job[] = [
    {
        id: 'job_burger',
        title: 'Campus Burger & Grill Cook',
        wage: 25,
        energyCost: 20,
        description: 'Sizzle burgers, drop fries, and feed hungry band members after rehearsal.',
        sceneType: 'WORK_BURGER'
    },
    {
        id: 'job_barista',
        title: 'Artisan Barista & Cafe Host',
        wage: 30,
        energyCost: 15,
        description: 'Craft caramel macchiatos and cold brews. Earn great customer tips and a caffeine stamina boost.',
        sceneType: 'WORK_BARISTA'
    },
    {
        id: 'job_tutor',
        title: 'Music Department Theory Tutor',
        wage: 38,
        energyCost: 25,
        description: 'Coach freshmen on scales, sight reading, and music theory. Boosts your own musicianship skill.',
        sceneType: 'WORK_TUTOR'
    }
];

export const getCampusLocationsForSchool = (schoolId: string, schoolInfo?: School): CampusLocation[] => {
    const defaultSchool = SCHOOLS_DATA.find(s => s.id === schoolId) || schoolInfo || SCHOOLS_DATA[0];
    const isHBCU = schoolId === 'col2' || schoolId.startsWith('col_') || defaultSchool.name.toLowerCase().includes('bayou') || defaultSchool.name.toLowerCase().includes('a&m');
    const isMetro = schoolId === 'hs2' || defaultSchool.name.toLowerCase().includes('metro') || defaultSchool.name.toLowerCase().includes('arts');
    const isCollege = defaultSchool.type === 'College';

    if (schoolId === 'hs1') {
        // Oak Valley High Campus
        return [
            { id: 'DORM', name: 'Oak Valley Home & Room', buildingName: 'Cadet Residence Quarters', x: 18, y: 76, icon: '🏠', isOpen: true, color: 'bg-emerald-700', description: 'Rest, change outfits, manage schedule, and recharge energy.', category: 'REST' },
            { id: 'BAND_HALL', name: 'Oak Valley Band Hall', buildingName: 'Sousa Rehearsal Hall', x: 50, y: 48, icon: '🎺', isOpen: true, color: 'bg-green-600', description: 'Sectionals, rhythm practice room, and chair challenge ladder.', category: 'BAND' },
            { id: 'FIELD', name: 'Regimental Drill Turf', buildingName: '50-Yard Line Drill Grid', x: 78, y: 55, icon: '🏟️', isOpen: true, color: 'bg-lime-700', description: 'Afternoon full band drill block. Mandatory call time!', category: 'BAND' },
            { id: 'STADIUM', name: 'Eagle Varsity Stadium', buildingName: 'Oak Valley Stadium Bleachers', x: 82, y: 22, icon: '🏆', isOpen: true, color: 'bg-yellow-600', description: 'Gameday battle turf & sunset bleacher hangout spot.', category: 'SOCIAL' },
            { id: 'LIBRARY', name: 'High School Library', buildingName: 'Memorial Study Commons', x: 26, y: 28, icon: '📚', isOpen: true, color: 'bg-blue-600', description: 'Study course charts, boost GPA, and do homework.', category: 'ACADEMIC' },
            { id: 'DINING', name: 'Eagle Cafeteria', buildingName: 'Student Commons Food Court', x: 44, y: 78, icon: '🍔', isOpen: true, color: 'bg-amber-600', description: 'Grab lunch with section mates and refuel stamina.', category: 'REST' },
            { id: 'JOB_BURGER', name: 'Oak Town Burger Shack', buildingName: 'Local Flame Grill', x: 12, y: 42, icon: '🍳', isOpen: true, color: 'bg-red-600', description: 'Work shifts to earn cash ($25/hr) + free meal.', category: 'WORK' },
            { id: 'PARK_LAKE', name: 'Scenic Oak Tree Grove', buildingName: 'Oak Hill Park & Gazebo', x: 52, y: 20, icon: '🌳', isOpen: true, color: 'bg-teal-600', description: 'Romantic park strolls, dates, and quiet relaxation.', category: 'ROMANCE' },
            { id: 'JOB_TUTOR', name: 'Cadet Peer Tutoring Room', buildingName: 'Music Dept Room 104', x: 68, y: 80, icon: '🎓', isOpen: true, color: 'bg-indigo-600', description: 'Tutor rookie band members ($38/hr) + boost skill.', category: 'WORK' }
        ];
    }

    if (isMetro) {
        // Metro Arts High Campus
        return [
            { id: 'DORM', name: 'Downtown Loft Dorm', buildingName: 'Metro Arts High-Rise Quarters', x: 16, y: 80, icon: '🏢', isOpen: true, color: 'bg-purple-700', description: 'Your personal urban dorm room and wardrobe.', category: 'REST' },
            { id: 'BAND_HALL', name: 'Soundstage 4 Hall', buildingName: 'Conservatory Music Studio', x: 48, y: 52, icon: '🎷', isOpen: true, color: 'bg-fuchsia-600', description: 'Rhythm practice room, chops trainer, and section ladder.', category: 'BAND' },
            { id: 'FIELD', name: 'Skyline Turf Grid', buildingName: 'Rooftop AstroTurf Marching Field', x: 80, y: 58, icon: '📐', isOpen: true, color: 'bg-indigo-600', description: 'Full show drill rehearsals overlooking the city.', category: 'BAND' },
            { id: 'STADIUM', name: 'Metro Performing Arena', buildingName: 'Downtown Showcase Colosseum', x: 84, y: 22, icon: '✨', isOpen: true, color: 'bg-amber-500', description: 'Halftime showcase stage & stadium lights.', category: 'SOCIAL' },
            { id: 'LIBRARY', name: 'Digital Media Commons', buildingName: 'Cyber Music Tech Library', x: 28, y: 25, icon: '💻', isOpen: true, color: 'bg-cyan-600', description: 'Study digital audio charts and boost GPA.', category: 'ACADEMIC' },
            { id: 'JOB_CAFE', name: 'Neon Bean Cafe & Lounge', buildingName: 'Artisan Espresso Bar', x: 12, y: 45, icon: '☕', isOpen: true, color: 'bg-violet-600', description: 'Work barista shifts ($30/hr) + earn caffeine energy buffs.', category: 'WORK' },
            { id: 'ARCADE', name: 'Cyber Neon Arcade', buildingName: 'Retro Pinball & VR Lounge', x: 46, y: 80, icon: '🕹️', isOpen: true, color: 'bg-pink-600', description: 'Epic hangout spot with section mates and dates.', category: 'SOCIAL' },
            { id: 'PARK_LAKE', name: 'Skyline Sculpture Terrace', buildingName: 'City Lights Observation Deck', x: 54, y: 18, icon: '🌆', isOpen: true, color: 'bg-purple-900', description: 'Intimate rooftop date spot under the city stars.', category: 'ROMANCE' },
            { id: 'STUDENT_UNION', name: 'The Arts Union Bistro', buildingName: 'Boba & Street Taco Plaza', x: 70, y: 82, icon: '🧋', isOpen: true, color: 'bg-emerald-600', description: 'Hang out with friends and grab boba.', category: 'SOCIAL' }
        ];
    }

    if (isHBCU) {
        // Fictional HBCU Campus
        return [
            { id: 'DORM', name: 'Heritage Quad Dorms', buildingName: 'Soundwave Residential Hall', x: 16, y: 78, icon: '🏛️', isOpen: true, color: 'bg-amber-600', description: 'Dorm closet, mini-fridge, bed, and trophy shelf.', category: 'REST' },
            { id: 'BAND_HALL', name: 'The Sound Factory', buildingName: 'Famous Brass & Percussion Hall', x: 48, y: 50, icon: '🎺', isOpen: true, color: 'bg-yellow-600', description: 'Sectionals, rhythm battle trainer, and chair challenges.', category: 'BAND' },
            { id: 'FIELD', name: 'The Asphalt & Turf Lot', buildingName: 'Bragg Memorial Rehearsal Grid', x: 80, y: 54, icon: '🥁', isOpen: true, color: 'bg-orange-700', description: 'High-knees drill block and fifth-quarter rehearsal.', category: 'BAND' },
            { id: 'STADIUM', name: 'The Thunderdome Stadium', buildingName: 'Colosseum of Sound', x: 82, y: 20, icon: '🏟️', isOpen: true, color: 'bg-yellow-500', description: 'Gameday stand battle turf and 5th quarter showdowns.', category: 'SOCIAL' },
            { id: 'LIBRARY', name: 'Coleman Memorial Library', buildingName: 'HBCU Archives & Study Hall', x: 26, y: 24, icon: '📚', isOpen: true, color: 'bg-emerald-700', description: 'Study sessions to keep performing eligibility above 2.5 GPA.', category: 'ACADEMIC' },
            { id: 'JOB_BURGER', name: "Grandma's Soul Food & BBQ", buildingName: 'Campus BBQ & Wing Shack', x: 12, y: 44, icon: '🍗', isOpen: true, color: 'bg-red-700', description: 'Work kitchen shifts ($25/hr) + get hot wings stamina boost.', category: 'WORK' },
            { id: 'STUDENT_UNION', name: 'The Quad Steps Plaza', buildingName: 'Greek Amphitheater & DJ Booth', x: 48, y: 80, icon: '🔥', isOpen: true, color: 'bg-amber-500', description: 'Campus social center: DJ cyphers, greek life, and hangouts.', category: 'SOCIAL' },
            { id: 'GREEK_ROW', name: 'Divine Greek Row & Houses', buildingName: 'Greek Row & Step Amphitheater', x: 62, y: 72, icon: '🏛️', isOpen: true, color: 'bg-purple-700', description: 'Visit fraternity houses, rush, pledge, and learn how to stroll & step.', category: 'SOCIAL' },
            { id: 'PARK_LAKE', name: 'Magnolia Lake & Pier', buildingName: 'Sunset Willow Gazebo', x: 54, y: 18, icon: '🌅', isOpen: true, color: 'bg-teal-700', description: 'Premier romantic date destination with scenic water views.', category: 'ROMANCE' },
            { id: 'JOB_TUTOR', name: 'Section Peer Tutoring Lab', buildingName: 'Brass Music Center Room 202', x: 72, y: 82, icon: '🎼', isOpen: true, color: 'bg-blue-700', description: 'Teach freshmen lick sheets ($38/hr) and boost director trust.', category: 'WORK' }
        ];
    }

    // Pixel University (Classic University)
    return [
        { id: 'DORM', name: 'Evergreen Quad Dorms', buildingName: 'University Student Residence', x: 18, y: 76, icon: '🏠', isOpen: true, color: 'bg-red-700', description: 'Your home base: wardrobe, mini-fridge, sleep, and stats.', category: 'REST' },
        { id: 'BAND_HALL', name: 'The Pit Music Hall', buildingName: 'Fine Arts Music Complex', x: 50, y: 50, icon: '🎺', isOpen: true, color: 'bg-amber-600', description: 'Chops practice pad, metronome challenge, and chair ladder.', category: 'BAND' },
        { id: 'FIELD', name: 'Memorial Marching Turf', buildingName: 'High Tower Drill Complex', x: 80, y: 56, icon: '🏟️', isOpen: true, color: 'bg-red-600', description: 'Afternoon show drill rehearsals and coordinate sets.', category: 'BAND' },
        { id: 'STADIUM', name: 'Mega Pixel Stadium', buildingName: 'Halftime Show Colosseum', x: 84, y: 22, icon: '🏆', isOpen: true, color: 'bg-yellow-600', description: 'Main game stadium and sunset bleacher view.', category: 'SOCIAL' },
        { id: 'LIBRARY', name: 'Grand Tower Library', buildingName: 'University Academic Commons', x: 26, y: 26, icon: '📖', isOpen: true, color: 'bg-blue-700', description: 'Group study, homework, and GPA booster.', category: 'ACADEMIC' },
        { id: 'JOB_CAFE', name: 'Pixel Roasters Cafe', buildingName: '8-Bit Coffee & Cyber Bar', x: 12, y: 44, icon: '☕', isOpen: true, color: 'bg-stone-700', description: 'Work barista shifts ($30/hr) + enjoy cold brew energy.', category: 'WORK' },
        { id: 'DINING', name: 'Campus Diner & Milkshake Bar', buildingName: 'Retro Dining Hall Booths', x: 46, y: 80, icon: '🥤', isOpen: true, color: 'bg-rose-600', description: 'Classic booth hangout & milkshake dates.', category: 'DINING' },
        { id: 'GREEK_ROW', name: 'University Greek Row', buildingName: 'Greek Houses & Step Quad', x: 62, y: 70, icon: '🏛️', isOpen: true, color: 'bg-purple-700', description: 'Visit fraternity houses, rush a house, and master party strolls.', category: 'SOCIAL' },
        { id: 'PARK_LAKE', name: 'Bell Tower Lake & Gazebo', buildingName: 'Campus Lake Promenade', x: 54, y: 18, icon: '🌊', isOpen: true, color: 'bg-cyan-700', description: 'Romantic lakefront gazebo for walks and deep talks.', category: 'ROMANCE' },
        { id: 'JOB_TUTOR', name: 'Music Department Tutoring', buildingName: 'Undergrad Theory Center', x: 72, y: 82, icon: '🎹', isOpen: true, color: 'bg-indigo-700', description: 'Tutor students in harmony ($38/hr) + boost skill.', category: 'WORK' }
    ];
};

export const INITIAL_TIME_STATE: CareerTimeState = {
    hour: 7,
    minute: 30,
    dayOfWeek: 'MON',
    dayNumber: 1,
    period: 'EARLY_REHEARSAL'
};

export const advanceCareerTime = (currentTime: CareerTimeState, hoursToAdd: number, minutesToAdd: number = 0): CareerTimeState => {
    let totalMinutes = currentTime.hour * 60 + currentTime.minute + hoursToAdd * 60 + minutesToAdd;
    let dayNumber = currentTime.dayNumber;
    const days: ('MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN')[] = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    let dayIndex = days.indexOf(currentTime.dayOfWeek);

    while (totalMinutes >= 24 * 60) {
        totalMinutes -= 24 * 60;
        dayNumber += 1;
        dayIndex = (dayIndex + 1) % 7;
    }

    const newHour = Math.floor(totalMinutes / 60);
    const newMinute = totalMinutes % 60;
    const newDayOfWeek = days[dayIndex];

    let period: CareerTimeState['period'] = 'AFTERNOON_ROAM';
    if (newHour >= 6 && newHour < 8.5) period = 'EARLY_REHEARSAL';
    else if (newHour >= 8.5 && newHour < 12) period = 'CLASSES';
    else if (newHour >= 12 && newHour < 15.5) period = 'AFTERNOON_ROAM';
    else if (newHour >= 15.5 && newHour < 18.5) period = 'BAND_BLOCK';
    else if (newHour >= 18.5 && newHour < 22) period = 'EVENING_ROAM';
    else period = 'NIGHT_REST';

    return {
        hour: newHour,
        minute: newMinute,
        dayOfWeek: newDayOfWeek,
        dayNumber,
        period
    };
};

export const DATE_SCENARIOS: DateScenario[] = [
    // 1. SAM (Clarinet) - Coffee Date
    {
        id: 'date_sam_cafe',
        characterId: 'crush_sam',
        characterName: 'Sam',
        characterRole: 'Clarinet / 1st Chair Soloist',
        characterAvatarColor: '#ec4899',
        characterInstrument: 'Clarinet',
        type: 'DATE',
        title: 'Artisan Coffee Date with Sam',
        description: 'Meet Sam at the campus cafe for warm drinks, sweet pastries, and real talk about band life.',
        locationId: 'JOB_CAFE',
        locationName: 'Campus Coffeehouse',
        bgTheme: 'from-pink-950/80 via-slate-900 to-amber-950/80',
        energyCost: 15,
        walletCost: 12,
        dialogueSteps: [
            {
                speakerText: "Hey! You actually made it! I grabbed us a cozy booth by the window. I ordered a vanilla latte... what are you having?",
                speakerEmotion: 'HAPPY',
                choices: [
                    { id: 'c1_sweet', text: "Same as you, double vanilla! Best way to start a date with someone special.", reactionText: "Sam smiles and blushes slightly, taking a warm sip.", points: 15, tone: 'CHARMING', expression: 'BLUSHING' },
                    { id: 'c1_funny', text: "A straight quad-shot espresso. Band rehearsal at 6 AM almost took my soul.", reactionText: "Sam laughs loudly! 'Oh I felt that in my bones! Rehearsal was brutal today!'", points: 12, tone: 'FUNNY', expression: 'LAUGHING' },
                    { id: 'c1_nerd', text: "Hot green tea with honey so my throat stays clear for tonight's practice block.", reactionText: "Sam nods approvingly. 'Always taking care of your craft... I admire that so much.'", points: 10, tone: 'PASSIONATE', expression: 'HAPPY' }
                ]
            },
            {
                speakerText: "I was watching your marching form during the halftime show run today... you really put your whole heart into every set. What got you into marching band in the first place?",
                speakerEmotion: 'THINKING',
                choices: [
                    { id: 'c2_passion', text: "The rush of the crowd when the hornline hits that first loud chord. Nothing on earth feels like it.", reactionText: "'YES! Exactly that goosebump feeling when the whole stadium vibrates!' Sam leans in closer.", points: 18, tone: 'PASSIONATE', expression: 'HAPPY' },
                    { id: 'c2_flirt', text: "Honestly? Hoping I'd get to march alongside amazing people like you.", reactionText: "Sam ducks their head, laughing with bright red cheeks. 'Smooth talker! But thank you...'", points: 20, tone: 'CHARMING', expression: 'FLIRTY' },
                    { id: 'c2_grind', text: "The discipline. Every step has to be exact, every count locked in. I love perfection.", reactionText: "'You're definitely section leader material,' Sam smiles gently.", points: 12, tone: 'NERDY', expression: 'HAPPY' }
                ]
            },
            {
                speakerText: "Look at the time... the sunset outside is turning the sky golden orange. Hey, want to share my earphones and listen to this new ballad chart the director sent?",
                speakerEmotion: 'FLIRTY',
                choices: [
                    { id: 'c3_close', text: "I'd love that. (Slide closer and put on the earphone together)", reactionText: "Sam smiles softly, leaning their shoulder lightly against yours as the music plays.", points: 25, tone: 'CHARMING', expression: 'BLUSHING' },
                    { id: 'c3_hum', text: "Let's hum the harmonies together right here in the booth!", reactionText: "You both blend harmonies quietly in the cafe, laughing whenever someone looks over.", points: 20, tone: 'FUNNY', expression: 'LAUGHING' },
                    { id: 'c3_sweet', text: "Only if you promise to save me a seat next to you on the band bus this weekend.", reactionText: "'Deal,' Sam winks. 'Front row window seat on bus #2 is ours.'", points: 22, tone: 'BOLD', expression: 'FLIRTY' }
                ]
            }
        ],
        outcomes: {
            perfect: { text: "Sam was completely enchanted! You shared an unforgettable moment, deepening your bond into something truly special.", bonusRomance: 35, bonusChemistry: 25, energyBonus: 20 },
            great: { text: "A wonderful date filled with laughter, coffee, and great musical chemistry!", bonusRomance: 20, bonusChemistry: 15 },
            okay: { text: "Nice casual hangout. Sam had fun and appreciated the coffee.", bonusRomance: 10, bonusChemistry: 10 }
        }
    },

    // 2. SAM (Clarinet) - Sunset Lake Gazebo Walk
    {
        id: 'date_sam_lake',
        characterId: 'crush_sam',
        characterName: 'Sam',
        characterRole: 'Clarinet / 1st Chair Soloist',
        characterAvatarColor: '#ec4899',
        characterInstrument: 'Clarinet',
        type: 'DATE',
        title: 'Sunset Walk at the Campus Lake with Sam',
        description: 'Stroll along the waterfront promenade under the willow trees as the evening lights turn on.',
        locationId: 'PARK_LAKE',
        locationName: 'Campus Lake Gazebo',
        bgTheme: 'from-indigo-950 via-slate-900 to-rose-950',
        energyCost: 15,
        walletCost: 5,
        dialogueSteps: [
            {
                speakerText: "The reflection of the campus bell tower in the water is breathtaking tonight... I come here whenever I need to clear my mind after high-stakes rehearsals.",
                speakerEmotion: 'HAPPY',
                choices: [
                    { id: 'l1_peace', text: "It's so peaceful out here with you. The world feels quiet for once.", reactionText: "Sam smiles warmly, gazing out over the water. 'It really does.'", points: 16, tone: 'PASSIONATE', expression: 'HAPPY' },
                    { id: 'l1_flirt', text: "The view is gorgeous, but honestly I can't take my eyes off you.", reactionText: "Sam covers their face in playful embarrassment with a huge blush! 'Stop being so cute!'", points: 22, tone: 'CHARMING', expression: 'BLUSHING' },
                    { id: 'l1_skip', text: "Let's see who can skip a stone the furthest across to the gazebo pier!", reactionText: "Sam laughs and picks up a smooth pebble! 'Oh, you're on!'", points: 14, tone: 'FUNNY', expression: 'LAUGHING' }
                ]
            },
            {
                speakerText: "Do you ever get nervous before performing in front of 60,000 screaming fans under the stadium lights?",
                speakerEmotion: 'THINKING',
                choices: [
                    { id: 'l2_honest', text: "Every single time. But the moment the drum major cuts off the whistle, muscle memory takes over.", reactionText: "'I feel the exact same way,' Sam admits. 'It's terrifying and exhilarating.'", points: 18, tone: 'SUPPORTIVE', expression: 'HAPPY' },
                    { id: 'l2_comfort', text: "Whenever I get nervous, I just look over at you in our block and remember we got this.", reactionText: "Sam's eyes widen and soften. 'That... that means so much to me.'", points: 25, tone: 'CHARMING', expression: 'BLUSHING' },
                    { id: 'l2_hype', text: "Nerves? Nah, that's just pure electric adrenaline waiting to explode!", reactionText: "Sam chuckles. 'Your energy is honestly infectious!'", points: 15, tone: 'BOLD', expression: 'HAPPY' }
                ]
            },
            {
                speakerText: "The wind is getting a little chilly by the water... (Sam rubs their arms lightly)",
                speakerEmotion: 'BLUSHING',
                choices: [
                    { id: 'l3_jacket', text: "Here, take my band jacket. (Gently wrap it around Sam's shoulders)", reactionText: "Sam wraps the jacket tightly around themselves, smiling with pure warmth. 'It smells like you... thank you.'", points: 30, tone: 'CHARMING', expression: 'BLUSHING' },
                    { id: 'l3_hand', text: "My hands are warm... here, hold mine. (Take Sam's hand)", reactionText: "Sam interlocks their fingers with yours tightly, blushing brightly under the lamp post.", points: 28, tone: 'CHARMING', expression: 'FLIRTY' },
                    { id: 'l3_hug', text: "Time for a warm hug then! (Give a big cozy hug)", reactionText: "Sam hugs you tight, laughing happily against your shoulder.", points: 22, tone: 'SUPPORTIVE', expression: 'HAPPY' }
                ]
            }
        ],
        outcomes: {
            perfect: { text: "A magical romantic evening by the lake. Your connection with Sam is unmistakable!", bonusRomance: 40, bonusChemistry: 30, energyBonus: 25 },
            great: { text: "A charming and heartfelt sunset walk that brought you much closer.", bonusRomance: 25, bonusChemistry: 20 },
            okay: { text: "A nice scenic stroll around the lake.", bonusRomance: 12, bonusChemistry: 10 }
        }
    },

    // 3. MIKE (Section Leader) - Late-Night Diner Hangout
    {
        id: 'hangout_mike_diner',
        characterId: 'mike_lead',
        characterName: 'Mike',
        characterRole: 'Section Leader / Senior Veteran',
        characterAvatarColor: '#3b82f6',
        characterInstrument: 'Brass/Percussion',
        type: 'HANGOUT',
        title: 'Late-Night Diner & Rehearsal Film with Mike',
        description: 'Grab diner pancakes and break down halftime show drill tape with your Section Leader.',
        locationId: 'DINING',
        locationName: 'Campus Diner',
        bgTheme: 'from-blue-950 via-slate-900 to-amber-950',
        energyCost: 15,
        walletCost: 15,
        dialogueSteps: [
            {
                speakerText: "Slide into the booth rookie. Waitress just dropped a stack of blueberry pancakes and chocolate milk. Eat up, tomorrow's 4-hour field block ain't for the weak.",
                speakerEmotion: 'HAPPY',
                choices: [
                    { id: 'm1_respect', text: "Thanks Mike. You pushed us hard today, but our interval spacing on Set 14 looks locked.", reactionText: "Mike nods with a grin. 'Glad you noticed. Hard work doesn't lie.'", points: 15, tone: 'SUPPORTIVE', expression: 'HAPPY' },
                    { id: 'm1_syrup', text: "Drowning these pancakes in syrup because my legs burned 4000 calories today.", reactionText: "Mike laughs loudly. 'That's the rookie hunger! Keep feeding those marching muscles!'", points: 14, tone: 'FUNNY', expression: 'LAUGHING' },
                    { id: 'm1_challenge', text: "I'm coming for that 1st Chair solo spot next week, just so you know.", reactionText: "Mike smirks, eyes lighting up. 'That's the fire I wanna see! Bring your A-game then!'", points: 18, tone: 'BOLD', expression: 'HAPPY' }
                ]
            },
            {
                speakerText: "Look at this tablet screen. Set 22 into 26. When we hit the double-time step, the woodwinds are lagging half a count. How would you fix the section alignment?",
                speakerEmotion: 'THINKING',
                choices: [
                    { id: 'm2_solution', text: "Have the back row count out loud on 2 and 4 to anchor the tempo with the drum major.", reactionText: "'Sharp mind,' Mike points at you. 'I'll implement that in morning warmup.'", points: 20, tone: 'NERDY', expression: 'HAPPY' },
                    { id: 'm2_power', text: "Step higher and march with more aggression to pull the whole line forward!", reactionText: "Mike chuckles. 'Attitude helps, but precision saves the score. I like the spirit though.'", points: 12, tone: 'PASSIONATE', expression: 'LAUGHING' },
                    { id: 'm2_lead', text: "Let me lead the sub-sectional for the rookies before call time.", reactionText: "Mike looks at you with deep respect. 'Taking initiative. That's real leadership.'", points: 25, tone: 'SUPPORTIVE', expression: 'HAPPY' }
                ]
            }
        ],
        outcomes: {
            perfect: { text: "Mike gained huge respect for your dedication and leadership insight! Section chemistry skyrocketed.", bonusRomance: 0, bonusChemistry: 35, energyBonus: 20 },
            great: { text: "Great bonding session over diner food and drill strategy.", bonusRomance: 0, bonusChemistry: 25 },
            okay: { text: "Good pancakes and solid sectional talk.", bonusRomance: 0, bonusChemistry: 15 }
        }
    },

    // 4. JAY & MARCUS (Section Mates) - Retro Arcade Showdown
    {
        id: 'hangout_jay_arcade',
        characterId: 'jay_roommate',
        characterName: 'Jay & Marcus',
        characterRole: 'Roommate & Section Bros',
        characterAvatarColor: '#10b981',
        characterInstrument: 'Percussion/Brass',
        type: 'HANGOUT',
        title: 'Retro Arcade & Rhythm Game Battle with Jay & Marcus',
        description: 'Hit the campus neon arcade for air hockey, rhythm games, and endless laughs.',
        locationId: 'ARCADE',
        locationName: 'Campus Arcade & Bowling',
        bgTheme: 'from-emerald-950 via-slate-900 to-purple-950',
        energyCost: 15,
        walletCost: 10,
        dialogueSteps: [
            {
                speakerText: "YOOO! We got 50 tokens and the Dance Beat 2000 machine is open! First to drop a combo buys pizza at midnight!",
                speakerEmotion: 'HAPPY',
                choices: [
                    { id: 'j1_accept', text: "Step aside rookies, you're looking at the rhythm arcade champion!", reactionText: "Jay laughs and cracks his knuckles! 'Big talk! Let's see those fast feet!'", points: 18, tone: 'BOLD', expression: 'HAPPY' },
                    { id: 'j1_team', text: "Let's do co-op mode and break the campus high score record together!", reactionText: "Marcus hypes you up! 'YESSIR! Section synergy on the leaderboards!'", points: 20, tone: 'SUPPORTIVE', expression: 'LAUGHING' },
                    { id: 'j1_pizza', text: "Better start picking your pizza toppings now because I don't miss beats.", reactionText: "They burst into laughter! 'Pepperoni and stuffed crust on you then!'", points: 15, tone: 'FUNNY', expression: 'LAUGHING' }
                ]
            },
            {
                speakerText: "You actually hit a 200-note full combo on Hard mode?! The whole arcade was gathering around to watch!",
                speakerEmotion: 'SURPRISED',
                choices: [
                    { id: 'j2_sauce', text: "All those 4-hour drum pad sessions in the dorm finally paid off!", reactionText: "'Bro is cracked!' Jay high-fives you so hard your palm stings.", points: 22, tone: 'PASSIONATE', expression: 'HAPPY' },
                    { id: 'j2_humble', text: "Couldn't have done it without my hype crew in the back!", reactionText: "Marcus hugs your shoulders. 'Best section in the entire university right here.'", points: 25, tone: 'SUPPORTIVE', expression: 'HAPPY' }
                ]
            }
        ],
        outcomes: {
            perfect: { text: "Legendary arcade night! You conquered the leaderboards and built unbreakable bond with your section mates.", bonusRomance: 0, bonusChemistry: 40, energyBonus: 25 },
            great: { text: "Super fun arcade session with plenty of laughs and high scores.", bonusRomance: 0, bonusChemistry: 25 },
            okay: { text: "Fun quick gaming break between classes.", bonusRomance: 0, bonusChemistry: 15 }
        }
    },

    // 5. TINA (Flute / Socialite) - Bookstore & Boba Run
    {
        id: 'hangout_tina_boba',
        characterId: 'gossip_tina',
        characterName: 'Tina',
        characterRole: 'Flute / Campus Influencer',
        characterAvatarColor: '#f59e0b',
        characterInstrument: 'Woodwinds',
        type: 'HANGOUT',
        title: 'Boba Tea & Campus Gossip with Tina',
        description: 'Grab Brown Sugar Milk Tea and get the latest scoop on rival bands and director drama.',
        locationId: 'STUDENT_UNION',
        locationName: 'Student Union Boba Bar',
        bgTheme: 'from-amber-950 via-slate-900 to-pink-950',
        energyCost: 12,
        walletCost: 8,
        dialogueSteps: [
            {
                speakerText: "I got us Brown Sugar Boba with extra boba pearls! Okay, but did you hear what happened during the rival school's halftime show rehearsal?",
                speakerEmotion: 'HAPPY',
                choices: [
                    { id: 't1_tea', text: "Spill everything! My ears are ready for the drama.", reactionText: "Tina gasps in excitement. 'Okay, so basically their head drum major dropped the mace twice!'", points: 18, tone: 'FUNNY', expression: 'LAUGHING' },
                    { id: 't1_pic', text: "Let's take a selfie with our boba first for the band's social feed!", reactionText: "Tina beams! 'YES! Angles, lighting, perfect! Captioned: Best duo on campus ✨'", points: 22, tone: 'CHARMING', expression: 'HAPPY' },
                    { id: 't1_focus', text: "Let them slip up, we just gotta keep our own sound clean.", reactionText: "Tina nods. 'True, but watching them scramble is still hilarious ☕️'", points: 12, tone: 'PASSIONATE', expression: 'HAPPY' }
                ]
            },
            {
                speakerText: "By the way, everyone's talking about your outfit today. You've got that main character energy on campus.",
                speakerEmotion: 'FLIRTY',
                choices: [
                    { id: 't2_thanks', text: "Thanks Tina! Gotta look sharp whether I'm in rehearsal bibbers or campus fits.", reactionText: "Tina snaps her fingers. 'Period! Always keep the standard high!'", points: 20, tone: 'CHARMING', expression: 'HAPPY' },
                    { id: 't2_stylist', text: "You should help me pick out dorm decor and new jacket colors at the bookstore!", reactionText: "Tina claps her hands! 'OMG yes! Shopping spree at the campus store!'", points: 25, tone: 'SUPPORTIVE', expression: 'LAUGHING' }
                ]
            }
        ],
        outcomes: {
            perfect: { text: "Tina loved hanging out with you! Your social hype and campus popularity surged.", bonusRomance: 15, bonusChemistry: 30, energyBonus: 15 },
            great: { text: "Sweet boba and great conversation with Tina.", bonusRomance: 10, bonusChemistry: 20 },
            okay: { text: "Casual boba break.", bonusRomance: 5, bonusChemistry: 10 }
        }
    }
];
