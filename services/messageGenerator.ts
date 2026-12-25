
import { Message, GameMode, GameState } from '../types';

export const INITIAL_DIRECTOR_MESSAGES: Message[] = [
    {
        id: 'msg-init-1',
        contactId: 'principal',
        sender: 'President / Dean',
        text: 'Welcome to the program. The board expects results this year. Do not disappoint us.',
        timestamp: '9:00 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'We will succeed.', action: 'REPLY_POSITIVE' },
            { label: 'Understood.', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-2',
        contactId: 'staff',
        sender: 'Assistant Director',
        text: 'The equipment truck has a flat tire. Might be late for the opener.',
        timestamp: '9:15 AM',
        read: false,
        type: 'DECISION',
        replies: [
            { label: 'Fix it now ($100)', action: 'FIX_TIRE' },
            { label: 'We march anyway', action: 'IGNORE_TIRE' }
        ]
    },
    {
        id: 'msg-init-rival-text',
        contactId: 'rival_dir',
        sender: 'Rival Director',
        text: 'Caught your halftime rehearsal tape. Cute formations... tempo was a bit brave though 👀',
        timestamp: '9:30 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'Worry about your own hornline.', action: 'RIVAL_CLAPBACK_1' },
            { label: 'We will let the 50-yard line talk.', action: 'RIVAL_CLAPBACK_2' },
            { label: 'Keep taking notes from our tape.', action: 'RIVAL_CLAPBACK_3' }
        ]
    },
    {
        id: 'msg-init-3',
        contactId: 'alumni_rep',
        sender: 'Alumni Association Chair',
        text: 'We are planning the annual gala. We would like the band to perform.',
        timestamp: '10:00 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'We would be honored.', action: 'REPLY_POSITIVE' },
            { label: 'Let me check the schedule.', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-4',
        contactId: 'athletics_dir',
        sender: 'Athletics Director',
        text: 'We need the band to play louder during 3rd down. The football team needs the energy.',
        timestamp: '10:30 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'We will crank it up.', action: 'REPLY_POSITIVE' },
            { label: 'We play at a balanced volume.', action: 'REPLY_NEUTRAL' }
        ]
    },
    // --- INITIAL INBOX EMAILS ---
    {
        id: 'email-init-rival',
        contactId: 'rival_dir',
        sender: 'Rival Band Director',
        subject: 'Joint Halftime Logistics (And Some Friendly Advice)',
        text: 'Just wanted to confirm our pre-game field schedule, and maybe suggest some tuning exercises for your high brass before Saturday...',
        body: 'Director,\n\nReaching out ahead of our upcoming clash on the schedule. Our staff noticed your latest field charts floating around online.\n\nWhile the visual ambition is commendable, I would humbly advise spending less rehearsal time on theatrical dancing and more time dialing in basic pitch center in your trumpet section. We would genuinely hate for your students to get demoralized during the Fifth Quarter battle when our low brass section opens up.\n\nSee you on the yard,\nDirector\nRival Band Department',
        timestamp: '8:45 AM',
        read: false,
        type: 'EMAIL',
        replies: [
            { label: 'Keep your advice for your own squad.', action: 'EMAIL_REPLY_SAVAGE' },
            { label: 'We will let our sound speak on game day.', action: 'EMAIL_REPLY_CONFIDENT' },
            { label: 'Appreciate the free scouting report.', action: 'EMAIL_REPLY_WITTY' }
        ]
    },
    {
        id: 'email-init-dean',
        contactId: 'principal',
        sender: 'Dean of Student Affairs',
        subject: 'Official Marching Band Charter & Season Objectives',
        text: 'Welcome to another demanding marching season. The Board has outlined clear expectations for band reputation and competitive excellence.',
        body: 'Dear Director,\n\nWelcome to the start of another competitive marching season. The Board of Trustees and the Athletic Department have high expectations for our program this academic year.\n\nPlease monitor your operating funds diligently. Travel, uniforms, and new music licensing must remain within budget. Most importantly, alumni satisfaction depends heavily on our showing against our conference rivals.\n\nBest of luck,\nDr. R. Sterling\nDean of Academic and Student Affairs',
        timestamp: '8:00 AM',
        read: false,
        type: 'EMAIL',
        replies: [
            { label: 'We are prepared to win.', action: 'EMAIL_REPLY_DEAN_CONFIRM' }
        ]
    },
    {
        id: 'email-init-booster',
        contactId: 'alumni_rep',
        sender: 'Band Booster Club',
        subject: 'Season Kickoff & Fundraiser Updates',
        text: 'The parents and alumni booster association have organized upcoming concession sales and banner sponsorships for our band.',
        body: 'Hello Director!\n\nThe Booster Club is pumped up for the new season! We have already lined up local alumni donors and concession stand slots to help boost band funds.\n\nIf you ever need extra equipment or emergency bus repairs, don\'t hesitate to call the Booster Hotline on your office phone desk.\n\nGo Band!\nBrenda Vance\nBooster Club President',
        timestamp: '7:30 AM',
        read: false,
        type: 'EMAIL',
        replies: [
            { label: 'Thank you for your tireless support!', action: 'EMAIL_REPLY_BOOSTER_THANKS' }
        ]
    }
];

export const INITIAL_CAREER_MESSAGES: Message[] = [
    {
        id: 'msg-init-c1',
        contactId: 'mom',
        sender: 'Mom ❤️',
        text: 'So proud of you starting band! Don\'t forget to drink plenty of water at band camp, eat your vegetables, and call me whenever you have a break.',
        timestamp: '8:30 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'Thanks Mom! Loving every minute of it ❤️', action: 'REPLY_POSITIVE' },
            { label: 'Hydrated and ready! Got morning block soon.', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-dad',
        contactId: 'dad',
        sender: 'Dad 🧢',
        text: 'Hey kiddo! Your mom said you got moved into the dorm okay. Make sure you take care of your chops and don\'t blow your budget in week one. How\'s the practice field looking?',
        timestamp: '8:45 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'Dorm is great Dad, locked in on the music!', action: 'REPLY_POSITIVE' },
            { label: 'Field is hot but the sound is coming together!', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-maya',
        contactId: 'sister_maya',
        sender: 'Maya (Sister) 🎒',
        text: 'HEYY!! Did you get on campus yet?! You promised you\'d send me a college band hoodie and a school mascot sticker! Also did you meet any cool people yet or are you just practicing all day? 😂',
        timestamp: '9:15 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'I\'ll grab you a hoodie from the bookstore soon! 😂', action: 'REPLY_POSITIVE' },
            { label: 'Rehearsal is crazy busy right now Maya lol', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-c2',
        contactId: 'section_lead',
        sender: 'Section Leader Mike',
        text: 'Yo rookie, welcome to the line! Morning rehearsal block starts at 7:00 AM sharp on the practice field. Have your music memorized. Don\'t be late or we run laps.',
        timestamp: '9:00 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'I\'ll be there early with music memorized!', action: 'REPLY_CONFIDENT' },
            { label: 'Got it Mike. Locked in for morning block.', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-c3',
        contactId: 'friend_jay',
        sender: 'Jay (Bass / Roommate)',
        text: 'Yo! We grabbing lunch at the student center after morning block? You gotta try the campus burger and wing spot, food is fire 🔥',
        timestamp: '9:45 AM',
        read: false,
        type: 'INVITE',
        data: { location: 'Student Center', duration: 2000 },
        replies: [
            { label: 'I\'m down! Let\'s go!', action: 'ACCEPT_HANGOUT' },
            { label: 'Gotta hit the practice room first.', action: 'DECLINE_HANGOUT' }
        ]
    },
    {
        id: 'msg-init-c4',
        contactId: 'crush_sam',
        sender: 'Sam (Clarinet)',
        text: 'Hey! Saw your audition run earlier... your sound was actually super clean 👀 Save me a seat on the band bus for the away game?',
        timestamp: '10:15 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'Definitely! Seat is saved 😉', action: 'REPLY_FLIRT' },
            { label: 'Thanks Sam! Working hard on my charts.', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-tina',
        contactId: 'gossip_tina',
        sender: 'Tina (Flute) 🍵',
        text: 'Did you hear what the rival school posted on InstaTweet already?! They\'re talking so much noise before the first game... The section leaders are about to take it out on the field Saturday!',
        timestamp: '10:30 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'Spill the tea! What did they say?', action: 'REPLY_GOSSIP' },
            { label: 'Let them talk. We\'ll let our horns speak.', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-jordan',
        contactId: 'dm_jordan',
        sender: 'Jordan (Head Drum Major) 👑',
        text: 'Welcome to the marching program. As head drum major, I expect every single marcher to keep eyes locked on the podium and maintain pride in the uniform. Let\'s have an undefeated season.',
        timestamp: '10:45 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'Yes Drum Major! Ready to execute.', action: 'REPLY_POSITIVE' },
            { label: 'Honored to march with the band, sir.', action: 'REPLY_NEUTRAL' }
        ]
    },
    {
        id: 'msg-init-c5',
        contactId: 'director',
        sender: 'Band Director',
        text: 'Welcome to the program. I hold all performers—starters and alternates alike—to the highest standard of musicality and precision. Earn your spot.',
        timestamp: '11:00 AM',
        read: false,
        type: 'TEXT',
        replies: [
            { label: 'Yes Director! Ready to work.', action: 'REPLY_POSITIVE' },
            { label: 'Understood, sir.', action: 'REPLY_NEUTRAL' }
        ]
    },
    // Student Emails
    {
        id: 'email-init-c-advisor',
        contactId: 'advisor_dean',
        sender: 'Academic Advising Office',
        subject: 'Student-Athlete & Band Member Eligibility Check',
        text: 'Welcome to the academic year. Please note that all marching band participants must maintain a cumulative GPA of 2.0 or higher.',
        body: 'Dear Student,\n\nWelcome to another semester! We are excited to see you representing our school in the marching band.\n\nPer university and conference athletic regulations, all active performing members must maintain a minimum cumulative GPA of 2.0. If your academic rating falls into probationary status, you may be benched from traveling to away games and battle tournaments.\n\nPlease visit the Library or Study Hall during your free time slots to keep your coursework in order.\n\nBest regards,\nOffice of Academic Advising',
        timestamp: '8:00 AM',
        read: false,
        type: 'EMAIL',
        replies: [
            { label: 'Understood. I will keep my grades up!', action: 'EMAIL_REPLY_ADVISOR_CONFIRM' }
        ]
    },
    {
        id: 'email-init-c-music',
        contactId: 'theory_prof',
        sender: 'Prof. Davis (Music Dept)',
        subject: 'Repertoire Chart Distribution & Practice Room Policy',
        text: 'Your digital drill charts and stand tune packets are now uploaded. Practice room sign-ups are available on your student portal.',
        body: 'Students,\n\nAll halftime show score packets and stand battle tunes have been distributed. You are expected to practice rudiments and pitch consistency daily.\n\nPractice pads, metronomes, and instrument accessories are available at the Campus Bookstore. Keep your instruments oiled and sticks taped.\n\nProf. Davis\nDepartment of Music',
        timestamp: '7:45 AM',
        read: false,
        type: 'EMAIL',
        replies: [
            { label: 'Thank you Professor!', action: 'EMAIL_REPLY_PROF_THANKS' }
        ]
    }
];

export const generateCareerContextualReply = (
    userText: string,
    contactId: string,
    senderName: string,
    instrument: string = 'Instrument',
    isEmail: boolean = false
): { text: string; body?: string } => {
    const lower = userText.toLowerCase();

    // MOM
    if (contactId === 'mom' || senderName.toLowerCase().includes('mom')) {
        if (lower.includes('water') || lower.includes('drink') || lower.includes('hydrate') || lower.includes('hot')) {
            return { text: "Good job honey! Make sure you wear your sunscreen too. Hydration is everything! Love you!" };
        }
        if (lower.includes('money') || lower.includes('broke') || lower.includes('dollars') || lower.includes('wallet') || lower.includes('food')) {
            return { text: "I just sent a little care package with snacks and extra socks. Spend wisely sweetie!" };
        }
        if (lower.includes('tired') || lower.includes('sore') || lower.includes('sleep') || lower.includes('practice') || lower.includes('exhausted')) {
            return { text: "Take a warm shower and get some rest in your dorm tonight. You're working so hard and I couldn't be prouder!" };
        }
        if (lower.includes('solo') || lower.includes('chair') || lower.includes('first') || lower.includes('rank') || lower.includes('starter')) {
            return { text: "THAT'S MY BABY!! I'm telling your aunts and grandma right now! So proud of you! 🎉" };
        }
        if (lower.includes('gameday') || lower.includes('game') || lower.includes('stadium') || lower.includes('halftime')) {
            return { text: "We're going to watch the broadcast stream! Play loud and stand up tall with your shoulders back!" };
        }
        if (lower.includes('love') || lower.includes('miss')) {
            return { text: "I love and miss you more sweetheart! Call home whenever you get a break between classes ❤️" };
        }
        return { text: "Proud of you sweetie! Keep working hard, keep your room clean, and text me whenever you have free time ❤️" };
    }

    // DAD
    if (contactId === 'dad' || senderName.toLowerCase().includes('dad')) {
        if (lower.includes('money') || lower.includes('budget') || lower.includes('cost') || lower.includes('cash')) {
            return { text: "Save your money kiddo. Don't go buying $8 campus coffees every morning. Budget like a champ." };
        }
        if (lower.includes('game') || lower.includes('football') || lower.includes('score') || lower.includes('stadium') || lower.includes('halftime')) {
            return { text: "Game day is what it's all about! Blow the roof off the stadium and make sure the defense hears that hornline!" };
        }
        if (lower.includes('tired') || lower.includes('hard') || lower.includes('tough') || lower.includes('rehearsal')) {
            return { text: "Tough times build real grit. That discipline will pay off for the rest of your life. Push through, you got this." };
        }
        if (lower.includes('car') || lower.includes('drive') || lower.includes('ride') || lower.includes('bus')) {
            return { text: "Check your tire pressure if you're driving, and keep your gear packed ahead of time. Safe travels!" };
        }
        if (lower.includes('love') || lower.includes('thanks') || lower.includes('proud')) {
            return { text: "Always proud of you, sport. Keep your head on straight and make your family proud 👊" };
        }
        return { text: "Keep grinding sport! Fundamentals always win in the end. Proud of your work ethic 🧢" };
    }

    // MAYA (LITTLE SISTER)
    if (contactId === 'sister_maya' || senderName.toLowerCase().includes('maya') || senderName.toLowerCase().includes('sister')) {
        if (lower.includes('hoodie') || lower.includes('merch') || lower.includes('jacket') || lower.includes('shirt')) {
            return { text: "YAYYY size Medium please!! Make sure it has the big school logo on the front! You're the best sibling ever 🥺" };
        }
        if (lower.includes('crush') || lower.includes('sam') || lower.includes('cute') || lower.includes('dating')) {
            return { text: "OOHHH I KNEW IT!! Tell me everything right now!! Is it that clarinet person from your bus?! 😂" };
        }
        if (lower.includes('busy') || lower.includes('practice') || lower.includes('later')) {
            return { text: "Ugh you're always marching lol! Fine, don't forget to FaceTime me this weekend though!" };
        }
        if (lower.includes('music') || lower.includes('band') || lower.includes('stadium')) {
            return { text: "Send me a video of the drumline!! Everyone at my high school thinks your college band is so viral on TikTok!" };
        }
        return { text: "Haha you're living the college dream! Send campus pics and don't forget my bookstore snacks 😂" };
    }

    // JORDAN (HEAD DRUM MAJOR)
    if (contactId === 'dm_jordan' || senderName.toLowerCase().includes('jordan') || senderName.toLowerCase().includes('drum major')) {
        if (lower.includes('tempo') || lower.includes('beat') || lower.includes('count') || lower.includes('drill')) {
            return { text: "Lock in on my hands on the podium. When the stadium crowd gets deafening, don't listen with your ears—watch the baton." };
        }
        if (lower.includes('leadership') || lower.includes('rank') || lower.includes('audition') || lower.includes('starter')) {
            return { text: "True leadership starts with personal accountability. Be the first one on the field and the last one off." };
        }
        if (lower.includes('ready') || lower.includes('sir') || lower.includes('locked')) {
            return { text: "That's the spirit. Show up in full uniform with shoes shined and horns polished. Let's make history." };
        }
        return { text: "Keep your chest high and toes pointed. Every move on the field represents this university 👑" };
    }

    // FRATERNITY / GREEK LIFE / STROLLING
    if (lower.includes('frat') || lower.includes('sorority') || lower.includes('greek') || lower.includes('pledge') || lower.includes('stroll') || lower.includes('probate') || lower.includes('crossing') || lower.includes('kappa') || lower.includes('alpha')) {
        if (contactId === 'friend_jay') {
            return { text: "Bro Greek life on this campus is legendary! You gotta visit the frat houses on Greek Row and see the stroll line!" };
        }
        if (contactId === 'section_lead') {
            return { text: "Pledging is serious business. If you decide to cross, balance your time so your band attendance stays at 100%." };
        }
        return { text: "Greek life brings lifelong brotherhood and networking! Check out the Greek Row court during free time." };
    }

    // SECTION LEADER MIKE
    if (contactId === 'section_lead' || contactId === 'sec_lead' || senderName.toLowerCase().includes('section leader') || senderName.toLowerCase().includes('mike')) {
        if (lower.includes('late') || lower.includes('traffic') || lower.includes('sorry')) {
            return { text: "Don't let it happen again. Drop and give me 10 pushups when you get to the field. Let's lock in." };
        }
        if (lower.includes('chart') || lower.includes('drill') || lower.includes('music') || lower.includes('sets')) {
            return { text: "Check set 24 to 36. High knees on the backward march. We can run reps together after lunch." };
        }
        if (lower.includes('ready') || lower.includes('locked') || lower.includes('practiced') || lower.includes('clean')) {
            return { text: "That's what I like to hear rookie. Set the standard for the freshmen. Let's eat." };
        }
        return { text: "Eyes on the drum major, toes up, instruments at attention. Let's keep our section ranked #1." };
    }

    // SAM (CRUSH / CLARINET)
    if (contactId === 'crush_sam' || senderName.toLowerCase().includes('sam')) {
        if (lower.includes('seat') || lower.includes('bus') || lower.includes('saved') || lower.includes('game')) {
            return { text: "Yay! I'm bringing snacks and headphones so we can share playlist vibes 🎧" };
        }
        if (lower.includes('cute') || lower.includes('cool') || lower.includes('flirt') || lower.includes('see you')) {
            return { text: "Haha you're silly! See you at evening rehearsal... don't mess up your roll step 😉" };
        }
        return { text: "You're doing great! Keep shining out there on the field ✨" };
    }

    // JAY / SECTION MATES
    if (contactId.includes('friend') || contactId.includes('jay') || contactId.includes('sec_mate')) {
        if (lower.includes('food') || lower.includes('pizza') || lower.includes('eat') || lower.includes('hungry')) {
            return { text: "Bet! Meet us by the student center plaza in 10 mins. Bring your appetite." };
        }
        if (lower.includes('jam') || lower.includes('practice') || lower.includes('pad') || lower.includes('lick')) {
            return { text: "Let's hit the dorm lounge! I got the new cadence locked down, let's sync up." };
        }
        return { text: "Yessir! Let's get these reps in and dominate at gameday." };
    }

    // TINA (GOSSIP)
    if (contactId.includes('gossip') || contactId.includes('tina')) {
        if (lower.includes('tea') || lower.includes('spill') || lower.includes('what happened') || lower.includes('who')) {
            return { text: "Girl/bro, so basically the head drum major called an audible during the third quarter and the hornline missed the horn pop! Total chaos!" };
        }
        return { text: "Band drama never stops honestly... gotta stay focused on our charts haha." };
    }

    // ACADEMIC ADVISING / PROFESSOR (EMAIL)
    if (isEmail || contactId.includes('advisor') || contactId.includes('prof')) {
        return {
            text: "Receipt acknowledged. Keep maintaining your academic standing and practice attendance.",
            body: `Dear Student,\n\nThank you for following up with our office regarding your academic and rehearsal schedule. Your record has been updated.\n\nKeep up the dedicated work both on the field and in the classroom.\n\nSincerely,\nOffice of Academic Advising`
        };
    }

    // BAND DIRECTOR (CAREER MODE)
    if (contactId === 'director' || contactId === 'dir_smith') {
        if (lower.includes('ready') || lower.includes('sir') || lower.includes('practicing') || lower.includes('understood')) {
            return { text: "Good. Discipline and execution create champions. Be on the field ready to march 10 minutes prior to call time." };
        }
        return { text: "Keep your eyes on the podium. Great performers focus on precision and tone quality." };
    }

    return { text: "Got your message! Let's stay focused and keep grinding." };
};

export const generateRandomMessage = (state: GameState): Message | null => {
    // Increased probability to 20%
    if (Math.random() > 0.2) return null;

    const id = `msg-${Date.now()}`;
    const timestamp = 'Now';
    
    if (state.mode === 'CAREER') {
        const types = ['FRIEND', 'ROMANCE', 'DIRECTOR', 'SECTION', 'DRAMA', 'FAMILY'];
        const type = types[Math.floor(Math.random() * types.length)];

        if (type === 'FRIEND') {
            return {
                id,
                contactId: 'friend_jay',
                sender: 'Jay (Bass)',
                text: 'We are grabbing pizza at the student center. You down?',
                timestamp,
                read: false,
                type: 'INVITE',
                data: { location: 'Student Center', duration: 3000 },
                replies: [
                    { label: 'I\'m there! (Hangout)', action: 'ACCEPT_HANGOUT' },
                    { label: 'Can\'t, studying.', action: 'DECLINE_HANGOUT' }
                ]
            };
        }
        
        if (type === 'ROMANCE') {
             return {
                id,
                contactId: 'crush_sam',
                sender: 'Sam (Clarinet)',
                text: Math.random() > 0.5 ? 'You looked really cool during the drill today. 👀' : 'Are you going to the after party?',
                timestamp,
                read: false,
                type: 'TEXT',
                replies: [
                    { label: 'Thanks! You too.', action: 'REPLY_FLIRT' },
                    { label: 'Just doing my job.', action: 'REPLY_NEUTRAL' }
                ]
            };
        }

        if (type === 'SECTION') {
             return {
                id,
                contactId: 'section_lead',
                sender: 'Section Leader Mike',
                text: 'Sectionals tonight at 6. Be there early.',
                timestamp,
                read: false,
                type: 'TEXT',
                replies: [
                    { label: 'On my way!', action: 'REPLY_POSITIVE' },
                    { label: 'Might be late.', action: 'REPLY_NEGATIVE' }
                ]
            };
        }

        if (type === 'DRAMA') {
            return {
                id,
                contactId: 'gossip_tina',
                sender: 'Tina (Flute)',
                text: 'Did you hear what the trumpets did? The Director is furious.',
                timestamp,
                read: false,
                type: 'TEXT',
                replies: [
                    { label: 'Spill the tea.', action: 'REPLY_GOSSIP' },
                    { label: 'I stay out of it.', action: 'REPLY_NEUTRAL' }
                ]
            };
        }

        if (type === 'FAMILY') {
            return {
                id,
                contactId: 'dad',
                sender: 'Dad',
                text: 'How are classes going? Are you keeping your grades up?',
                timestamp,
                read: false,
                type: 'TEXT',
                replies: [
                    { label: 'Yes, doing great.', action: 'REPLY_POSITIVE' },
                    { label: 'It is hard.', action: 'REPLY_NEGATIVE' }
                ]
            };
        }

    } else {
         // Director Mode Randoms
         const messages: Message[] = [
             {
                id, contactId: 'booster', sender: 'Booster Club Prez',
                text: 'We raised some extra money selling popcorn! Adding to funds.',
                timestamp, read: false, type: 'TEXT',
                replies: [{ label: 'Great work!', action: 'REPLY_POSITIVE' }]
             },
             {
                id, contactId: 'parent_karen', sender: 'Mrs. Johnson',
                text: 'Why isn\'t my son playing the solo? He is clearly the best.',
                timestamp, read: false, type: 'TEXT',
                replies: [
                    { label: 'He needs to practice more.', action: 'REPLY_NEGATIVE' },
                    { label: 'I make the decisions.', action: 'REPLY_NEUTRAL' }
                ]
             },
             {
                 id, contactId: 'admin_dean', sender: 'Dean of Students',
                 text: 'Noise complaints from the library about your drumline practice. Keep it down.',
                 timestamp, read: false, type: 'TEXT',
                 replies: [
                     { label: 'We will move further away.', action: 'REPLY_APOLOGETIC' },
                     { label: 'This is art!', action: 'REPLY_DEFENSIVE' }
                 ]
             },
             {
                 id, contactId: 'media_local', sender: 'Local News Reporter',
                 text: 'We would love to do a feature on the band for the evening news. Are you available?',
                 timestamp, read: false, type: 'TEXT',
                 replies: [
                     { label: 'Absolutely, let\'s set it up.', action: 'REPLY_POSITIVE' },
                     { label: 'We are too busy right now.', action: 'REPLY_NEGATIVE' }
                 ]
             },
             {
                 id, contactId: 'rival_dir', sender: state.rivalDirector || 'Rival Band Director',
                 text: [
                     "Saw a snippet of your show rehearsal... ambitious tempo for a hornline with that many freshmen. Bold strategy 👀",
                     "Word around the band hall is your brass is working overtime on basic intonation. Let me know if you need our warm-up packet.",
                     "Cute uniform design. If only visual flair counted toward interval spacing on set 18 ☕️",
                     "Heard your drumline's new cadence... bless their hearts, they're trying so hard 🥁",
                     "Just reviewing our fifth quarter repertoire. Make sure your students stay in their seats after the final whistle to take notes ✍️",
                     "Don't stress too much about the battle this weekend. Silver medals still look shiny in the trophy case 🥈"
                 ][Math.floor(Math.random() * 6)],
                 timestamp, read: false, type: 'TEXT',
                 replies: [
                     { label: 'Worry about your own squad.', action: 'RIVAL_CLAPBACK_1' },
                     { label: 'We will let the 50-yard line do the talking.', action: 'RIVAL_CLAPBACK_2' },
                     { label: 'Keep taking notes from our tape.', action: 'RIVAL_CLAPBACK_3' }
                 ]
             },
             {
                 id, contactId: 'alumni_chair', sender: 'Alumni Association Chair',
                 text: 'The alumni are very impressed with the band\'s recent progress. Keep it up!',
                 timestamp, read: false, type: 'TEXT',
                 replies: [
                     { label: 'Thank you for the support.', action: 'REPLY_POSITIVE' }
                 ]
             },
             {
                 id, contactId: 'athletics_dir', sender: 'Athletics Director',
                 text: 'Can the band learn a new stand tune before the next game? We need more hype.',
                 timestamp, read: false, type: 'TEXT',
                 replies: [
                     { label: 'We will get on it.', action: 'REPLY_POSITIVE' },
                     { label: 'Our repertoire is set.', action: 'REPLY_NEGATIVE' }
                 ]
             }
         ];
         
         return messages[Math.floor(Math.random() * messages.length)];
    }

    return null;
};
