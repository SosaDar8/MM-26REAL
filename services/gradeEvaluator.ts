import { PerformanceGradeOverviewData } from '../types';

export interface PerformanceInputStats {
    score: number;
    crowdEnergy: number;
    accuracy: number;
    totalNotes: number;
    hitNotes: number;
    maxCombo: number;
    perfectHits?: number;
    greatHits?: number;
    goodHits?: number;
    missCount?: number;
    earlyHits?: number;
    lateHits?: number;
    crankHits?: number;
    opponentScore?: number;
    opponentName?: string;
    directorName?: string;
    directorTitle?: string;
    trackTitle?: string;
    performanceType?: string;
    isCareerSolo?: boolean;
    playerName?: string;
    sectionName?: string;
}

export function evaluatePerformance(stats: PerformanceInputStats): PerformanceGradeOverviewData {
    const {
        score,
        crowdEnergy = 50,
        accuracy: rawAccuracy = 0,
        totalNotes: rawTotalNotes = 50,
        hitNotes = 40,
        maxCombo = 10,
        perfectHits = Math.floor(hitNotes * 0.5),
        greatHits = Math.floor(hitNotes * 0.35),
        goodHits = hitNotes - Math.floor(hitNotes * 0.85),
        missCount: rawMissCount,
        earlyHits = Math.floor((rawMissCount ?? Math.max(0, rawTotalNotes - hitNotes)) * 0.6),
        lateHits = Math.max(0, (rawMissCount ?? Math.max(0, rawTotalNotes - hitNotes)) - Math.floor((rawMissCount ?? Math.max(0, rawTotalNotes - hitNotes)) * 0.6)),
        crankHits = 0,
        opponentScore = 0,
        opponentName = 'RIVAL BAND',
        directorName = 'DR. MARCUS PAYNE',
        directorTitle = 'DIRECTOR OF BANDS',
        trackTitle = 'HALFTIME CADENCE',
        performanceType = 'FIELD SHOW',
        isCareerSolo = false,
        playerName = '',
        sectionName = ''
    } = stats;

    const missCount = rawMissCount ?? Math.max(0, rawTotalNotes - hitNotes);
    const totalNotes = Math.max(rawTotalNotes, hitNotes + missCount);
    const clampedEnergy = Math.max(0, Math.min(100, crowdEnergy));
    const normalizedAccuracy = rawAccuracy > 1 ? rawAccuracy / 100 : rawAccuracy;
    const accuracy = Math.max(0, Math.min(1, Number.isFinite(normalizedAccuracy) ? normalizedAccuracy : (totalNotes > 0 ? hitNotes / totalNotes : 0)));

    const decibels = Math.min(125, Math.floor(75 + (Math.max(0, crowdEnergy) * 0.45)));
    const standingOvation = clampedEnergy >= 85;

    // Evaluate Win / Loss
    let isVictory = false;
    if (opponentScore > 0) {
        isVictory = score > opponentScore;
    } else {
        isVictory = accuracy >= 0.70;
    }

    // Determine Letter Grade (anchored on accuracy so strong runs are never graded poorly)
    let letterGrade: 'S+' | 'A' | 'B' | 'C' | 'D' | 'F' = 'B';
    let rankTitle = 'EXCELLENT DIVISION II';

    if (accuracy >= 0.94 && missCount <= 3 && clampedEnergy >= 70) {
        letterGrade = 'S+';
        rankTitle = isCareerSolo ? 'FIRST CHAIR LEGENDARY' : 'SUPERIOR DIVISION I - LEGENDARY';
    } else if (accuracy >= 0.86) {
        letterGrade = 'A';
        rankTitle = isCareerSolo ? 'SECTION STANDOUT - SUPERIOR' : 'SUPERIOR DIVISION I';
    } else if (accuracy >= 0.75) {
        letterGrade = 'B';
        rankTitle = isCareerSolo ? 'SOLID CHAIR PERFORMANCE' : 'EXCELLENT DIVISION II';
    } else if (accuracy >= 0.62) {
        letterGrade = 'C';
        rankTitle = isCareerSolo ? 'NEEDS SHARPER REPS' : 'AVERAGE DIVISION III';
    } else if (accuracy >= 0.45) {
        letterGrade = 'D';
        rankTitle = isCareerSolo ? 'ON SECTION PROBATION' : 'POOR - ON PROBATION';
    } else {
        letterGrade = 'F';
        rankTitle = isCareerSolo ? 'MISSED YOUR PART - HIT THE PIT' : 'DISASTER - DIRECTOR DOGHOUSE';
    }

    const soloLabel = sectionName || 'your section';

    // Generate Good Parts
    const goodParts: string[] = [];
    if (maxCombo >= 20) {
        goodParts.push(`Locked in an unbroken combo streak of ${maxCombo} notes without dropping step!`);
    } else if (maxCombo >= 10) {
        goodParts.push(`Sustained a solid ${maxCombo}-note flow to keep momentum moving!`);
    }

    if (perfectHits >= Math.floor(Math.max(1, totalNotes) * 0.35)) {
        goodParts.push(`${perfectHits} frame-perfect hits registered with razor-sharp timing!`);
    }

    if (crankHits > 0) {
        goodParts.push(`Executed ${crankHits} high-risk Crank Mode hits at 2.5x point velocity!`);
    }

    if (clampedEnergy >= 80) {
        goodParts.push(`Sent the stadium into an uproar at ${decibels} dB with a thunderous groove!`);
    } else if (clampedEnergy >= 60) {
        goodParts.push(`Maintained high bleacher excitement throughout the entire performance.`);
    }

    if (accuracy >= 0.85) {
        goodParts.push(
            isCareerSolo
                ? `Your part in ${soloLabel} cut cleanly right through the mix with sharp timing.`
                : `Precision horn angles and clean percussion pocket down the field.`
        );
    }

    if (goodParts.length === 0) {
        goodParts.push(`Pushed through to the final cut-off note with endurance.`);
    }

    // Generate Messes Up
    const messUps: string[] = [];
    if (missCount > 0) {
        messUps.push(
            isCareerSolo
                ? `${missCount} dropped ${missCount === 1 ? 'note' : 'notes'} on your individual chart.`
                : `${missCount} dropped notes registered — breaks the wall of sound!`
        );
    }

    if (earlyHits > 0) {
        messUps.push(`${earlyHits} rushed attacks struck before the whistle/downbeat.`);
    }

    if (lateHits > 0) {
        messUps.push(`${lateHits} dragged attacks lagging behind the snare pocket.`);
    }

    if (maxCombo < 15 && totalNotes >= 30) {
        messUps.push(`Frequent combo breaks prevented building unstoppable crowd momentum.`);
    }

    if (clampedEnergy < 50 && accuracy < 0.80) {
        messUps.push(`Bleachers lost enthusiasm during rhythm transitions (${Math.round(clampedEnergy)}% energy).`);
    }

    // Director Commentary
    let judgeCommentary = '';
    const playerRef = playerName ? `${playerName}, ` : '';
    if (isCareerSolo) {
        switch (letterGrade) {
            case 'S+':
                judgeCommentary = `${playerRef}THAT is how you lead ${soloLabel}! Flawless timing, huge presence, and pure pocket from start to finish. You just earned yourself major respect on this yard!`;
                break;
            case 'A':
                judgeCommentary = `${playerRef}outstanding individual run! Your timing stayed locked in and you carried your part in ${soloLabel} like a veteran. Keep bringing that standard every rep!`;
                break;
            case 'B':
                judgeCommentary = `${playerRef}solid showing on your part. A few minor slips in ${soloLabel}, but you kept your poise and finished strong. Tighten those transitions in practice!`;
                break;
            case 'C':
                judgeCommentary = `${playerRef}you got through it, but I know you can play cleaner than that. Keep your eyes on the count-off and stop rushing your entrances.`;
                break;
            case 'D':
                judgeCommentary = `${playerRef}that rep was shaky — you fell out of the pocket in ${soloLabel}. Put in extra time in the practice room before the next call!`;
                break;
            case 'F':
            default:
                judgeCommentary = `${playerRef}tough rep out there — you missed too many cues on your part. Shake it off, hit the woodshed after this, and come back ready for the next run!`;
                break;
        }
    } else {
        switch (letterGrade) {
            case 'S+':
                judgeCommentary = `Magnificent display of HBCU marching excellence! The dynamics, the crisp articulation, the raw swagger — you gave that stadium a masterclass! The entire conference is talking about us tonight!`;
                break;
            case 'A':
                judgeCommentary = `Outstanding execution! Sharp horn snaps and the drumline was grooving deep in the pocket. Keep that discipline going into next week and we will be unstoppable!`;
                break;
            case 'B':
                judgeCommentary = `A solid run, but don't get comfortable. We had a few sloppy transitions and dropped timing in the middle phrase. We'll clean those spots up on Tuesday afternoon!`;
                break;
            case 'C':
                judgeCommentary = `We survived, but average isn't going to win us any championships. Half the ensemble was rushing the tempo. Put the work in during practice or sit the bench!`;
                break;
            case 'D':
                judgeCommentary = `That was sloppy, undisciplined, and out of sync. You gave our rivals all the ammunition they needed. Section leaders, expect extra rehearsals all week!`;
                break;
            case 'F':
            default:
                judgeCommentary = `ABSOLUTELY UNACCEPTABLE! Horns down! 5 AM bleachers tomorrow morning for the entire ensemble! We will NOT embarrass this university on national television!`;
                break;
        }
    }

    // Calculate fans & funds rewards
    const baseFans = letterGrade === 'S+' ? 450 : letterGrade === 'A' ? 300 : letterGrade === 'B' ? 180 : letterGrade === 'C' ? 80 : 20;
    const fansGained = Math.floor(baseFans + (clampedEnergy * 2.5) + (score * 0.02));
    
    const baseFunds = letterGrade === 'S+' ? 2000 : letterGrade === 'A' ? 1200 : letterGrade === 'B' ? 800 : letterGrade === 'C' ? 400 : 100;
    const fundsEarned = Math.floor(baseFunds + (score * 0.1));

    return {
        letterGrade,
        rankTitle,
        isVictory,
        playerScore: score,
        opponentScore,
        opponentName,
        accuracy,
        maxCombo,
        hitNotes,
        totalNotes,
        crowdEnergy: clampedEnergy,
        standingOvation,
        goodParts,
        messUps,
        judgeCommentary,
        judgeName: directorName,
        directorTitle,
        fansGained,
        fundsEarned,
        trackTitle,
        perfectHits,
        greatHits,
        goodHits,
        missCount,
        earlyHits,
        lateHits,
        crankHits,
        decibels
    };
}
