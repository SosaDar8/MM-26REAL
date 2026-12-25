import { BandDilemma, InstrumentType } from '../types';

export const BAND_DILEMMAS: BandDilemma[] = [
    {
        id: 'SNARE_QUAD_COUP',
        title: 'The Snare Line Coup',
        category: 'BATTERY',
        severity: 'HIGH',
        icon: '🥁',
        speakerName: 'Marcus "Sticks" Vance',
        speakerRole: 'Head Snare Captain (Senior)',
        speakerAvatarInstrument: InstrumentType.SNARE,
        speakerQuote: "Director, the quads are rushing the new groove to 142 BPM! It's sloppy and sounds like laundry falling down stairs. Either they follow my count, or the snare line sits out the cadence!",
        description: "A heated standoff erupted in the drumline room between the snares and the quad line over cadence tempo and sticking supremacy. Both sections have their sticks crossed and refuse to run reps.",
        choices: [
            {
                id: 'BACK_SNARES',
                text: 'Enforce Snare Authority (Lock at 128 BPM)',
                impactSummary: '+15 Battery Discipline, -10 Quad Morale, +$0',
                moraleDelta: 5,
                reputationDelta: 5,
                outcomeNote: 'The snare line nods in solemn respect. The quads sulk but lock into a clean, razor-sharp pocket.'
            },
            {
                id: 'LET_QUADS_COOK',
                text: 'Let the Quads Crank! (Full 142 BPM Speed)',
                impactSummary: '+25 Crowd Hype, +15% Drumline Score Buff, -10 Snare Morale',
                buffGranted: {
                    type: 'HYPE',
                    value: 20,
                    description: 'CRANKED CADENCE: +20% Drumline Energy & Hype for next game!'
                },
                fansDelta: 150,
                moraleDelta: -5,
                outcomeNote: 'The quad line explodes into a blistering barrage of spock rolls. The tempo is reckless, but the student section went wild!'
            },
            {
                id: 'MIDNIGHT_BATTERY_DUEL',
                text: 'Order a Midnight Parking Lot Stick Duel',
                impactSummary: '+$350 Video Ad Views, +10 Overall Skill, -$120 Energy Drinks',
                fundsDelta: 230,
                fansDelta: 200,
                reputationDelta: 10,
                outcomeNote: 'Both sections battled until 2 AM under the stadium lights. They forged unbreakable respect and posted a viral MeTube reel.'
            }
        ]
    },
    {
        id: 'FRESHMAN_SOLOIST',
        title: 'Freshman Screamer vs. Senior First Chair',
        category: 'BRASS',
        severity: 'MEDIUM',
        icon: '🎺',
        speakerName: 'DeShawn "High-C" Taylor',
        speakerRole: 'Freshman Trumpet Prodigy',
        speakerAvatarInstrument: InstrumentType.TRUMPET,
        speakerQuote: "Director, I can hit a resonant Double High G without breaking a sweat! Senior first chair can barely squeak a high E. If you want the stadium blown away Saturday, put me on the solo mic!",
        description: "A generational freshman trumpet player from Chicago just shattered windows in the band hall. The senior section leader is threatening to walk if four years of loyalty get pushed aside for a rookie.",
        choices: [
            {
                id: 'HONOR_SENIOR',
                text: 'Honor Senior Tradition (Keep Senior Soloist)',
                impactSummary: '+20 Program Loyalty & Discipline, -5 Viral Hype',
                moraleDelta: 10,
                reputationDelta: 10,
                outcomeNote: 'The upperclassmen salute your integrity. The senior delivers a soulful, seasoned solo that moves the alumni.'
            },
            {
                id: 'UNLEASH_FRESHMAN',
                text: 'Give the Freshman the Solo Mic!',
                impactSummary: '+400 Fans, +$600 Viral Clip, -15 Section Harmony',
                fundsDelta: 600,
                fansDelta: 400,
                buffGranted: {
                    type: 'PRECISION',
                    value: 25,
                    description: 'SCREAMER SOLOS: +25% High Brass Score in Halftime Show!'
                },
                moraleDelta: -10,
                outcomeNote: 'The freshman blew the roof off the stadium. Opposing directors stared with their mouths open as MeTube clips exploded.'
            },
            {
                id: 'DUAL_SCREAMER_FACE_OFF',
                text: 'Arrange a Dual-Trumpet Call & Response Duet',
                impactSummary: '+300 Fans, +15 Harmony, +10 Skill',
                fansDelta: 300,
                reputationDelta: 15,
                moraleDelta: 15,
                outcomeNote: 'You arranged a battle-style duet. When both horns hit the final unison high octave together, the entire stadium erupted!'
            }
        ]
    },
    {
        id: 'BUS_BREAKDOWN',
        title: 'Midnight Bus Breakdown on Route 80',
        category: 'TRAVEL',
        severity: 'HIGH',
        icon: '🚌',
        speakerName: 'Bus Driver Big Ray',
        speakerRole: 'Charter Transportation Lead',
        speakerQuote: "Director Payne, Bus #3 carrying the sousaphones and heavy percussion just blew an alternator 45 miles out in the middle of nowhere. If we don't fix this quick, your bass line won't make kickoff!",
        description: "The main equipment bus is stalled on the dark highway shoulder. The game starts in 4 hours, and competing without low brass is suicide in a 5th quarter battle.",
        choices: [
            {
                id: 'EMERGENCY_TOW',
                text: 'Authorize Emergency Heavy-Duty Tow & Express Shuttle (-$450)',
                impactSummary: '-$450 Funds, Arrive 100% Intact & Fresh',
                fundsDelta: -450,
                moraleDelta: 5,
                outcomeNote: 'Your fast budget call saved the day. The entire low brass section arrived right as the stadium gates opened.'
            },
            {
                id: 'HIGHWAY_REHEARSAL',
                text: 'Have the Band Rehearse on the Highway Shoulder!',
                impactSummary: '+25 Grit & Toughness, +250 Fans, -$100 Gas',
                fundsDelta: -100,
                fansDelta: 250,
                buffGranted: {
                    type: 'FOCUS',
                    value: 20,
                    description: 'HIGHWAY GRIT: Band immune to fatigue for the upcoming event!'
                },
                moraleDelta: 20,
                outcomeNote: 'State troopers stopped to watch 20 sousaphones crank cadences on the highway shoulder. Passing truckers honked in rhythm!'
            },
            {
                id: 'CALL_ALUMNI_CARAVAN',
                text: 'Call Local Alumni Truck Caravan to Pick Up Gear',
                impactSummary: '+20 Alumni Ties, +$200 Booster Support',
                fundsDelta: 200,
                reputationDelta: 15,
                outcomeNote: 'A fleet of alumni pickup trucks arrived within 30 minutes, loaded the sousaphones, and escorted the band to the stadium.'
            }
        ]
    },
    {
        id: 'RIVAL_PRANK',
        title: 'Rival Band Stolen Bell Prank',
        category: 'RIVALRY',
        severity: 'CRISIS',
        icon: '🚨',
        speakerName: 'Kendra "Iron Bell" Scott',
        speakerRole: 'Sousaphone Section Leader',
        speakerAvatarInstrument: InstrumentType.TUBA,
        speakerQuote: "Director! Those clowns from our rival school snuck into our visitor locker room last night and spray-painted their school letters inside our silver sousaphone bells! What are we doing about this?!",
        description: "A brazen midnight prank by the rivals has defaced the pride of your band—the silver sousaphone bells. The low brass section is seeing red and demanding immediate payback.",
        choices: [
            {
                id: 'CHANNEL_RAGE',
                text: 'Channel the Rage: "Blow the Paint Off at the 50-Yard Line!"',
                impactSummary: '+30 Momentum Buff against Rivals, +20 Section Fire',
                buffGranted: {
                    type: 'HYPE',
                    value: 30,
                    description: 'VENGEANCE DRIVE: +30% Momentum gain during Stand Battles!'
                },
                moraleDelta: 25,
                outcomeNote: 'You turned disrespect into pure acoustic fury. The sousaphone section vowed to rattle their press box to the ground.'
            },
            {
                id: 'CONFERENCE_FINE',
                text: 'Submit Security Footage to the Conference Dean',
                impactSummary: '+$850 Damage Compensation, Rivals Publicly Reprimanded',
                fundsDelta: 850,
                reputationDelta: 10,
                outcomeNote: 'The conference forced the rival athletic department to cut a check for professional bell polishing. Justice served!'
            },
            {
                id: 'COUNTER_PRANK',
                text: 'Authorize a Coordinated Halftime Drone Banner Strike',
                impactSummary: '+$300 Viral MeTube Clout, -10 Campus Discipline, +500 Fans',
                fansDelta: 500,
                fundsDelta: 300,
                moraleDelta: 15,
                outcomeNote: 'A custom drone dropped a massive banner over their endzone: "NICE TRY, BUT YOU STILL CANT CRANK." Legendary response!'
            }
        ]
    },
    {
        id: 'BOOSTER_PRESSURE',
        title: 'The Booster Club March Demand',
        category: 'BOOSTER',
        severity: 'MEDIUM',
        icon: '💰',
        speakerName: 'Harold "Money Bags" Sterling',
        speakerRole: 'Class of \'84 Booster President',
        speakerQuote: "Director, we have a $3,000 endowment check waiting for the uniform fund. But our alumni board is sick of this 808 trap music. We want John Philip Sousa's 'Stars and Stripes' on Saturday, or the check goes to the golf team.",
        description: "A wealthy alumni booster wants to control the halftime show music. The students love modern high-energy bounce, while the donors want 19th-century military marches.",
        choices: [
            {
                id: 'TAKE_MONEY',
                text: 'Accept the $3,000 Check & Program the Sousa March',
                impactSummary: '+$3,000 Uniform Funds, -15 Student Morale, +20 Alumni Support',
                fundsDelta: 3000,
                moraleDelta: -15,
                reputationDelta: 15,
                outcomeNote: 'The funds deposited instantly. The students grumbled through the march, but Harold Sterling was beaming in the luxury suite.'
            },
            {
                id: 'STAND_WITH_STUDENTS',
                text: 'Reject the Check: "Our Band Plays for the Culture!"',
                impactSummary: '+30 Student Loyalty & Morale, +400 Fans, -$0',
                fansDelta: 400,
                moraleDelta: 30,
                outcomeNote: 'The band room erupted in cheers when you turned down the money. The students performed with unrivaled passion and love.'
            },
            {
                id: 'SOUSA_TRAP_REMIX',
                text: 'Mash Up "Stars and Stripes" with a Heavy 808 Trap Beat',
                impactSummary: '+$1,500 Compromise Donation, +350 Fans, +20 Innovation',
                fundsDelta: 1500,
                fansDelta: 350,
                moraleDelta: 15,
                reputationDelta: 20,
                outcomeNote: 'A brilliant compromise! When the sousaphones dropped an 808 bass slide under the Sousa flute trill, even Harold Sterling was dancing!'
            }
        ]
    },
    {
        id: 'ACADEMIC_CRUNCH',
        title: 'Organic Chemistry Eligibility Cliff',
        category: 'ACADEMIC',
        severity: 'HIGH',
        icon: '📚',
        speakerName: 'Dr. Evelyn Morales',
        speakerRole: 'Academic Dean of Science',
        speakerQuote: "Director, your center quad player and lead snare both have a 69.2% in Organic Chemistry with their final exam tomorrow. University policy strictly bans failing students from stepping onto the field Saturday.",
        description: "Two of your most vital battery percussionists are on the verge of academic suspension hours before the biggest rivalry game of the semester.",
        choices: [
            {
                id: 'MANDATORY_STUDY_HALL',
                text: 'Enforce Mandatory 8-Hour Band Room Study Lockdown (-$150)',
                impactSummary: 'Both Pass! Keep Battery 100% Eligible, +20 Academic Standing',
                fundsDelta: -150,
                moraleDelta: 10,
                reputationDelta: 20,
                outcomeNote: 'You hired senior honors tutors and ordered pizza. Both drumline members passed with B-minuses and played their hearts out!'
            },
            {
                id: 'BENCH_DRUMMERS',
                text: 'Bench Them & Promote Understudies from the Roster',
                impactSummary: '+25 Academic Integrity, -15 Drumline Power for 1 Game',
                reputationDelta: 25,
                moraleDelta: -5,
                outcomeNote: 'A tough, principled decision. The understudies stepped up bravely, and the program earned praise from the university president.'
            },
            {
                id: 'CHEMISTRY_CADENCE',
                text: 'Have the Entire Section Rap the Chemical Reactions to Drum Beats',
                impactSummary: '+500 Fans, +15 Skill, Both Drummers Score 88% on Exam!',
                fansDelta: 500,
                moraleDelta: 25,
                fundsDelta: 200,
                outcomeNote: 'The drumline turned molecular biology into a cadence. The video went viral on MeTube with 80,000 views and both drummers aced the test!'
            }
        ]
    }
];

export function getRandomDilemma(resolvedIds: string[] = []): BandDilemma {
    const available = BAND_DILEMMAS.filter(d => !resolvedIds.includes(d.id));
    if (available.length === 0) {
        // Recycle if all completed
        return BAND_DILEMMAS[Math.floor(Math.random() * BAND_DILEMMAS.length)];
    }
    return available[Math.floor(Math.random() * available.length)];
}
