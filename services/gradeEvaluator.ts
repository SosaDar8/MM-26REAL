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
}

export function evaluatePerformance(stats: PerformanceInputStats): PerformanceGradeOverviewData {
    const {
        score,
        crowdEnergy = 50,
        accuracy = 0,
        totalNotes = 50,
        hitNotes = 40,
        maxCombo = 10,
        perfectHits = Math.floor(hitNotes * 0.5),
        greatHits = Math.floor(hitNotes * 0.35),
        goodHits = hitNotes - Math.floor(hitNotes * 0.85),
        missCount = Math.max(0, totalNotes - hitNotes),
        earlyHits = Math.floor(missCount * 0.6),
        lateHits = Math.max(0, missCount - Math.floor(missCount * 0.6)),
        crankHits = 0,
        opponentScore = 0,
        opponentName = 'RIVAL BAND',
        directorName = 'DR. MARCUS PAYNE',
        directorTitle = 'DIRECTOR OF BANDS',
        trackTitle = 'HALFTIME CADENCE',
        performanceType = 'FIELD SHOW'
    } = stats;

    const decibels = Math.min(125, Math.floor(75 + (crowdEnergy * 0.45)));
    const standingOvation = crowdEnergy >= 85;

    // Evaluate Win / Loss
    let isVictory = false;
    if (opponentScore > 0) {
        isVictory = score > opponentScore;
    } else {
        isVictory = accuracy >= 0.70 && crowdEnergy >= 45;
    }

    // Determine Letter Grade
    let letterGrade: 'S+' | 'A' | 'B' | 'C' | 'D' | 'F' = 'B';
    let rankTitle = 'EXCELLENT DIVISION II';

    if (accuracy >= 0.94 && crowdEnergy >= 80 && missCount <= 3) {
        letterGrade = 'S+';
        rankTitle = 'SUPERIOR DIVISION I - LEGENDARY';
    } else if (accuracy >= 0.86 && crowdEnergy >= 65) {
        letterGrade = 'A';
        rankTitle = 'SUPERIOR DIVISION I';
    } else if (accuracy >= 0.75 && crowdEnergy >= 50) {
        letterGrade = 'B';
        rankTitle = 'EXCELLENT DIVISION II';
    } else if (accuracy >= 0.62 && crowdEnergy >= 35) {
        letterGrade = 'C';
        rankTitle = 'AVERAGE DIVISION III';
    } else if (accuracy >= 0.45) {
        letterGrade = 'D';
        rankTitle = 'POOR - ON PROBATION';
    } else {
        letterGrade = 'F';
        rankTitle = 'DISASTER - DIRECTOR DOGHOUSE';
    }

    // Generate Good Parts
    const goodParts: string[] = [];
    if (maxCombo >= 20) {
        goodParts.push(`Locked in an unbroken combo streak of ${maxCombo} notes without dropping step!`);
    } else if (maxCombo >= 10) {
        goodParts.push(`Sustained a solid ${maxCombo}-note flow to keep momentum moving!`);
    }

    if (perfectHits >= Math.floor(totalNotes * 0.35)) {
        goodParts.push(`${perfectHits} frame-perfect hits registered with razor-sharp timing!`);
    }

    if (crankHits > 0) {
        goodParts.push(`Executed ${crankHits} high-risk Crank Mode hits at 2.5x point velocity!`);
    }

    if (crowdEnergy >= 80) {
        goodParts.push(`Sent the stadium into an uproar at ${decibels} dB with a thunderous groove!`);
    } else if (crowdEnergy >= 60) {
        goodParts.push(`Maintained high bleacher excitement throughout the entire performance.`);
    }

    if (accuracy >= 0.85) {
        goodParts.push(`Precision horn angles and clean percussion pocket down the field.`);
    }

    if (goodParts.length === 0) {
        goodParts.push(`Pushed through to the final cut-off note with endurance.`);
    }

    // Generate Messes Up
    const messUps: string[] = [];
    if (missCount > 0) {
        messUps.push(`${missCount} dropped notes registered — breaks the wall of sound!`);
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

    if (crowdEnergy < 50) {
        messUps.push(`Bleachers lost enthusiasm during rhythm transitions (${Math.round(crowdEnergy)}% energy).`);
    }

    if (messUps.length === 0) {
        // No major flaws
    }

    // Director Commentary
    let judgeCommentary = '';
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

    // Calculate fans & funds rewards
    const baseFans = letterGrade === 'S+' ? 450 : letterGrade === 'A' ? 300 : letterGrade === 'B' ? 180 : letterGrade === 'C' ? 80 : 20;
    const fansGained = Math.floor(baseFans + (crowdEnergy * 2.5) + (score * 0.02));
    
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
        crowdEnergy,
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
