
import { SequencerTrack, DrumTuningSettings } from '../types';
import {
    MassBandSectionId,
    MassBandSectionMix,
    getEnsembleSectionGain,
    getMassBandSectionGain,
    mapTrackInstrumentToMassBandSection
} from './massBandTypes';
import { 
    generateNeckSequence, 
    generateJig2Sequence, 
    generateBigBadTubaBreakSequence, 
    generateCrankDatBatterySequence, 
    generateSwagSurfSequence 
} from './musicSequencer';

class SoundManager {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private compressor: DynamicsCompressorNode | null = null;
    private sfxVolume = 0.5;
    private musicVolume = 0.3;
    private isMessedUp = false;
    private isPartyMode = false;

    // Drum Tuning & Battery Sound Profile
    private drumTuning: DrumTuningSettings = {
        snare: 'HBCU_TRADITIONAL',
        tenor: 'MODERN_QUINTS',
        bass: 'TONAL_BASS',
        snarePitchOffset: 0,
        tenorPitchOffset: 0,
        bassPitchOffset: 0,
        muffleAmount: 25
    };

    public setDrumTuning(tuning: Partial<DrumTuningSettings>) {
        this.drumTuning = { ...this.drumTuning, ...tuning };
    }

    public getDrumTuning(): DrumTuningSettings {
        return { ...this.drumTuning };
    }

    public setMessedUp(messedUp: boolean) {
        this.isMessedUp = messedUp;
    }

    public setPartyMode(partyMode: boolean) {
        this.isPartyMode = partyMode;
    }

    // Roster Personnel & Ensemble Section Counts
    private rosterMembers: any[] = [];
    private hasRosterSet = false;
    private applyRosterFilter = false;
    private sectionCounts: Record<string, number> = {
        trumpet: 4, mellophone: 3, trombone: 4, baritone: 2, tuba: 3,
        flute: 2, piccolo: 1, clarinet: 2, sax: 3,
        snare: 4, tenor: 3, bass: 4, cymbals: 2, mace: 1
    };

    public setRosterMembers(members: any[]) {
        if (!Array.isArray(members)) return;
        this.rosterMembers = members;
        this.hasRosterSet = true;
        this.recalculateSectionCounts();
    }

    public setSectionCounts(counts: Record<string, number>) {
        this.sectionCounts = { ...this.sectionCounts, ...counts };
        this.hasRosterSet = true;
    }

    private recalculateSectionCounts() {
        const counts: Record<string, number> = {
            trumpet: 0, mellophone: 0, trombone: 0, baritone: 0, tuba: 0,
            flute: 0, piccolo: 0, clarinet: 0, sax: 0,
            snare: 0, tenor: 0, bass: 0, cymbals: 0, mace: 0,
            guard: 0, majorette: 0
        };

        this.rosterMembers.forEach(m => {
            if (!m || !m.instrument) return;
            const inst = m.instrument.toString().toLowerCase();

            if (inst.includes('trumpet')) counts.trumpet++;
            else if (inst.includes('mello')) counts.mellophone++;
            else if (inst.includes('trombone')) counts.trombone++;
            else if (inst.includes('baritone')) counts.baritone++;
            else if (inst.includes('tuba') || inst.includes('sousa')) counts.tuba++;
            else if (inst.includes('flute')) counts.flute++;
            else if (inst.includes('piccolo')) counts.piccolo++;
            else if (inst.includes('clarinet')) counts.clarinet++;
            else if (inst.includes('sax')) counts.sax++;
            else if (inst.includes('snare')) counts.snare++;
            else if (inst.includes('tenor') || inst.includes('quad') || inst.includes('quint')) counts.tenor++;
            else if (inst.includes('bass')) counts.bass++;
            else if (inst.includes('cymbal')) counts.cymbals++;
            else if (inst.includes('mace')) counts.mace++;
            else if (inst.includes('guard')) counts.guard++;
            else if (inst.includes('majorette') || inst.includes('dance')) counts.majorette++;
        });

        this.sectionCounts = counts;
    }

    // Mass Band Multiplayer Live Section Mix (Gated Stems + Glitch/Dropout)
    private massBandActive = false;
    private massBandMix: Partial<Record<MassBandSectionId, MassBandSectionMix>> = {};

    public enableMassBandMix(mix: Partial<Record<MassBandSectionId, MassBandSectionMix>>) {
        this.massBandActive = true;
        this.massBandMix = { ...mix };
    }

    public disableMassBandMix() {
        this.massBandActive = false;
        this.massBandMix = {};
    }

    public isMassBandMixActive(): boolean {
        return this.massBandActive;
    }

    public getInstGate(instName: string): { allowed: boolean; count: number; gainMult: number; isGlitching: boolean } {
        if (this.massBandActive) {
            const sec = mapTrackInstrumentToMassBandSection(instName);
            if (!sec) {
                return { allowed: false, count: 0, gainMult: 0, isGlitching: false };
            }
            const entry = this.massBandMix[sec];
            if (!entry || entry.totalCount <= 0 || entry.activeCount <= 0) {
                return { allowed: false, count: 0, gainMult: 0, isGlitching: false };
            }
            const isGlitching = entry.glitchCount > 0 && entry.glitchCount >= entry.activeCount;
            return {
                allowed: true,
                count: entry.activeCount,
                gainMult: getMassBandSectionGain(entry.activeCount, entry.glitchCount),
                isGlitching
            };
        }

        const count = this.getSectionMemberCount(instName);
        if (this.hasRosterSet && this.applyRosterFilter) {
            if (count <= 0) {
                return { allowed: false, count: 0, gainMult: 0, isGlitching: false };
            }
            return {
                allowed: true,
                count,
                gainMult: getEnsembleSectionGain(count),
                isGlitching: false
            };
        }

        return {
            allowed: true,
            count,
            gainMult: count > 1 ? Math.min(1.38, 1.0 + Math.log10(count) * 0.2) : 1.0,
            isGlitching: false
        };
    }

    public getSectionMemberCount(instName: string): number {
        const i = (instName || '').toLowerCase().trim();

        if (!this.hasRosterSet || !this.applyRosterFilter) {
            if (i.includes('kick') || i.includes('bass drum') || i.includes('concert bass') || i.includes('drop bass') || i.includes('tonal bass') || i.includes('tonbass') || i.includes('marching bass')) return 4;
            if (i === 'bass' || i.includes('tuba') || i.includes('sousa') || i.includes('bass line')) return 3;
            if (i.includes('snare')) return 4;
            if (i.includes('tenor') || i.includes('quad') || i.includes('quint') || i.includes('spock')) return 3;
            if (i.includes('cymbal') || i.includes('hat') || i.includes('crash')) return 2;
            if (i.includes('piccolo')) return 2;
            if (i.includes('flute') || i.includes('clarinet') || i.includes('sax') || i.includes('mello') || i.includes('horn') || i.includes('baritone') || i.includes('euph')) return 3;
            if (i.includes('trombone') || i.includes('bone') || i.includes('trumpet') || i === 'melody') return 4;
            if (i.includes('whistle') || i.includes('mace')) return 1;
            return 3; // Full ensemble preview count for BGM, opponent bands, and previews
        }

        // Strict roster filtering: check drum bass before low brass 'bass'
        if (i.includes('kick') || i.includes('bass drum') || i.includes('concert bass') || i.includes('drop bass') || i.includes('tonal bass') || i.includes('tonbass') || i.includes('marching bass')) {
            return this.sectionCounts.bass || 0;
        }
        if (i === 'melody' || i.includes('trumpet') || i.includes('cornet')) return this.sectionCounts.trumpet || 0;
        if (i.includes('trombone') || i.includes('bone')) return this.sectionCounts.trombone || 0;
        if (i.includes('baritone') || i.includes('euph')) return this.sectionCounts.baritone || 0;
        if (i.includes('mello') || i.includes('horn')) return this.sectionCounts.mellophone || 0;
        if (i === 'bass' || i.includes('tuba') || i.includes('sousa') || i.includes('bass line')) return this.sectionCounts.tuba || 0;
        if (i.includes('piccolo')) return this.sectionCounts.piccolo || 0;
        if (i.includes('flute')) return this.sectionCounts.flute || 0;
        if (i.includes('clarinet')) return this.sectionCounts.clarinet || 0;
        if (i.includes('sax')) return this.sectionCounts.sax || 0;
        if (i.includes('snare')) return this.sectionCounts.snare || 0;
        if (i.includes('tenor') || i.includes('quad') || i.includes('quint') || i.includes('spock')) return this.sectionCounts.tenor || 0;
        if (i.includes('cymbal') || i.includes('hat') || i.includes('crash')) return this.sectionCounts.cymbals || 0;
        if (i.includes('whistle') || i.includes('mace')) return this.sectionCounts.mace || 0;
        if (i.includes('brass')) {
            return (this.sectionCounts.trumpet || 0) + (this.sectionCounts.mellophone || 0) + (this.sectionCounts.trombone || 0) + (this.sectionCounts.baritone || 0);
        }
        if (i.includes('woodwind')) {
            return (this.sectionCounts.piccolo || 0) + (this.sectionCounts.flute || 0) + (this.sectionCounts.clarinet || 0) + (this.sectionCounts.sax || 0);
        }
        if (i.includes('drum') || i.includes('perc') || i.includes('battery')) {
            return (this.sectionCounts.snare || 0) + (this.sectionCounts.tenor || 0) + (this.sectionCounts.bass || 0) + (this.sectionCounts.cymbals || 0);
        }

        // Strict zero fallback so unrecognized empty ghost tracks never bleed through
        return 0;
    }
    
    // Ambient Nodes & Shared Noise Buffers (cached per AudioContext to prevent GC pauses)
    private crowdNode: AudioBufferSourceNode | null = null;
    private crowdGain: GainNode | null = null;
    private cachedWhiteNoiseBuffer: AudioBuffer | null = null;
    private cachedPinkNoiseBuffer: AudioBuffer | null = null;
    
    // Sequencer State
    private nextNoteTime = 0.0;
    private currentStep = 0;
    private scheduleAheadTime = 0.14; // 140ms lookahead prevents timer-jitter dropouts
    private lookahead = 25; // 25ms
    private isPlayingSequence = false;
    private timerID: any = null;
    private currentSequence: SequencerTrack[] = [];
    private currentBPM = 120;
    private currentStepPolyphony = 0;
    private sequenceUpperWindTracks: SequencerTrack[] = [];
    private sequenceBreakTracks: SequencerTrack[] = [];

    // Background Music Playlist
    private isMusicPlaying = false;
    private currentTrackIndex = 0;
    private playlistTimer: any = null;
    private playlist: { seq: SequencerTrack[], bpm: number, duration: number }[] = [];
    
    // Custom Audio Playback
    private currentAudioNode: HTMLAudioElement | null = null;

    constructor() {
        this.initPlaylist();
    }

    private getWhiteNoiseBuffer(): AudioBuffer | null {
        if (!this.ctx) return null;
        if (!this.cachedWhiteNoiseBuffer || this.cachedWhiteNoiseBuffer.sampleRate !== this.ctx.sampleRate) {
            const length = Math.floor(this.ctx.sampleRate * 2.0);
            const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            this.cachedWhiteNoiseBuffer = buffer;
        }
        return this.cachedWhiteNoiseBuffer;
    }

    private getPinkNoiseBuffer(): AudioBuffer | null {
        if (!this.ctx) return null;
        if (!this.cachedPinkNoiseBuffer || this.cachedPinkNoiseBuffer.sampleRate !== this.ctx.sampleRate) {
            const length = Math.floor(this.ctx.sampleRate * 2.5);
            const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
            const output = buffer.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < length; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99765 * b0 + white * 0.0990460;
                b1 = 0.96300 * b1 + white * 0.2965164;
                b2 = 0.57000 * b2 + white * 1.0526913;
                output[i] = (b0 + b1 + b2) * 0.18;
            }
            this.cachedPinkNoiseBuffer = buffer;
        }
        return this.cachedPinkNoiseBuffer;
    }

    private initPlaylist() {
        // Track 1: Neck (Tribute) - Exact JSU Arrangement (100 BPM)
        const t1 = generateNeckSequence();
        // Track 2: Jig 2 Authentic Triplet Cadence (120 BPM)
        const t2 = generateJig2Sequence();
        // Track 3: Big Bad Tuba Break Masterclass (136 BPM)
        const t3 = generateBigBadTubaBreakSequence();
        // Track 4: Crank Dat Battery Southern Bounce (122 BPM)
        const t4 = generateCrankDatBatterySequence();
        // Track 5: Swag Surf - Exact Corrinna Phillips Score (140 BPM)
        const t5 = generateSwagSurfSequence();

        this.playlist = [
            { seq: t2, bpm: 120, duration: 32000 }, // Jig 2 Cadence
            { seq: t3, bpm: 136, duration: 42000 }, // Big Bad Tuba Break
            { seq: t1, bpm: 100, duration: 78000 }, // Neck (JSU Full Score)
            { seq: t4, bpm: 122, duration: 32000 }, // Crank Dat Battery
            { seq: t5, bpm: 140, duration: 89000 }  // Swag Surf (Full 52-Bar Score)
        ];
    }

    public suspendAudio() {
        if (this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(e => console.warn("Audio suspend failed", e));
        }
    }

    public resumeAudio() {
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                if (this.isPlayingSequence && this.ctx) {
                    this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.04);
                }
            }).catch(e => console.warn("Audio resume failed", e));
        }
    }

    public init() {
        if (!this.ctx) {
            try {
                this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                
                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.value = 0.72;
                this.compressor = this.ctx.createDynamicsCompressor();
                
                // Smooth transparent limiter/compressor that avoids pumping during full-band tutti hits
                this.compressor.threshold.value = -10;
                this.compressor.knee.value = 18;
                this.compressor.ratio.value = 3.5;
                this.compressor.attack.value = 0.01;
                this.compressor.release.value = 0.18;
                
                this.masterGain.connect(this.compressor);
                this.compressor.connect(this.ctx.destination);
            } catch (e) {
                console.error("AudioContext not supported", e);
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                if (this.isPlayingSequence && this.ctx) {
                    this.nextNoteTime = Math.max(this.nextNoteTime, this.ctx.currentTime + 0.04);
                }
            }).catch(e => console.warn("Audio resume failed", e));
        }
    }

    public setVolume(sfxVol: number, musicVol: number) {
        this.sfxVolume = Math.max(0, Math.min(1.5, sfxVol / 100));
        this.musicVolume = Math.max(0, Math.min(1.5, musicVol / 100));
        if (this.crowdGain && this.ctx) {
             this.crowdGain.gain.setTargetAtTime(this.sfxVolume * 0.2, this.ctx.currentTime, 0.1);
        }
        if (this.currentAudioNode) {
            this.currentAudioNode.volume = Math.max(0, Math.min(1, this.musicVolume));
        }
    }

    // --- CLOSE-UP SECTION & STUDENT CAM AUDIO FOCUS ENGINE ---
    private focusedSection: string | null = null;
    private isStudentCamFocus: boolean = false;

    public setFocusedSection(section: string | null, isStudentCam: boolean = false) {
        if (!section) {
            this.focusedSection = null;
            this.isStudentCamFocus = false;
            return;
        }
        const norm = section.toUpperCase().trim();
        if (norm === 'WIDE' || norm === 'ALL' || norm === 'FULL' || norm === 'CROWD' || norm === 'DRILL' || norm === 'NONE') {
            this.focusedSection = null;
            this.isStudentCamFocus = false;
            return;
        }
        this.focusedSection = norm;
        this.isStudentCamFocus = isStudentCam;
    }

    public setStudentCamFocus(instrument: string | null) {
        if (!instrument) {
            this.setFocusedSection(null, false);
            return;
        }
        const lower = instrument.toLowerCase().trim();
        let token = 'WIDE';
        if (lower.includes('snare')) token = 'SNARE';
        else if (lower.includes('tenor') || lower.includes('quad') || lower.includes('quint')) token = 'TENOR';
        else if (lower.includes('bass drum')) token = 'BASS_DRUM';
        else if (lower.includes('cymbal')) token = 'CYMBAL';
        else if (lower.includes('trumpet')) token = 'TRUMPET';
        else if (lower.includes('mello')) token = 'MELLOPHONE';
        else if (lower.includes('trombone')) token = 'TROMBONE';
        else if (lower.includes('baritone') || lower.includes('euph')) token = 'BARITONE';
        else if (lower.includes('tuba') || lower.includes('sousa')) token = 'TUBA';
        else if (lower.includes('piccolo')) token = 'PICCOLO';
        else if (lower.includes('flute')) token = 'FLUTE';
        else if (lower.includes('clarinet')) token = 'CLARINET';
        else if (lower.includes('sax')) token = 'SAX';
        else if (lower.includes('mace') || lower.includes('drum major')) token = 'DRUM_MAJOR';
        else if (lower.includes('majorette') || lower.includes('dance')) token = 'MAJORETTES';
        else if (lower.includes('guard')) token = 'GUARD';
        this.setFocusedSection(token, true);
    }

    public getFocusedSection(): string | null {
        return this.focusedSection;
    }

    public getFocusGainMultiplier(instName: string): number {
        const focus = this.focusedSection;
        if (!focus) return 1.0;

        const i = (instName || '').toLowerCase().trim();
        const isTrumpet = i === 'melody' || i.includes('trumpet') || i.includes('cornet');
        const isMello = i.includes('mello') || i.includes('french horn');
        const isStrictTrombone = i.includes('trombone') || i.includes('bone');
        const isBaritone = i.includes('baritone') || i.includes('euph');
        const isTromboneGroup = isStrictTrombone || isBaritone;
        const isTuba = i === 'bass' || i.includes('tuba') || i.includes('sousa') || i.includes('bass line');
        const isBrass = isTrumpet || isMello || isTromboneGroup || isTuba;

        const isPiccolo = i.includes('piccolo');
        const isFlute = i.includes('flute') && !isPiccolo;
        const isClarinet = i.includes('clarinet');
        const isSax = i.includes('sax');
        const isWoodwind = isPiccolo || isFlute || isClarinet || isSax;

        const isSnare = i.includes('snare');
        const isTenor = i.includes('tenor') || i.includes('quad') || i.includes('quint') || i.includes('spock');
        const isBassDrum = i === 'kick' || i.includes('bass drum') || i.includes('concert bass') || i.includes('drop bass') || i.includes('tonal bass');
        const isCymbal = i.includes('cymbal') || i.includes('hat') || i.includes('crash');
        const isDrumline = isSnare || isTenor || isBassDrum || isCymbal;
        const isMace = i.includes('whistle') || i.includes('mace');

        const isPov = this.isStudentCamFocus;
        const BOOST = isPov ? 1.95 : 1.28;
        const DUCK_OTHER = isPov ? 0.48 : 0.78;
        const DUCK_SUPPORT = isPov ? 0.62 : 0.88;

        switch (focus) {
            case 'BRASS':
                if (isBrass) return BOOST;
                if (isDrumline) return DUCK_SUPPORT;
                return DUCK_OTHER;
            case 'TRUMPET':
                if (isTrumpet) return BOOST;
                if (isMello) return isPov ? 0.62 : 1.05;
                if (isDrumline) return DUCK_SUPPORT;
                return DUCK_OTHER;
            case 'MELLOPHONE':
            case 'MELLO':
                if (isMello) return BOOST;
                if (isTrumpet || isBaritone) return isPov ? 0.62 : 1.0;
                return DUCK_OTHER;
            case 'TROMBONE':
                if (isPov ? isStrictTrombone : isTromboneGroup) return BOOST;
                if (isBaritone && isPov) return 0.65;
                if (isTuba) return isPov ? 0.56 : 0.92;
                return DUCK_OTHER;
            case 'BARITONE':
            case 'EUPHONIUM':
                if (isBaritone) return BOOST;
                if (isStrictTrombone || isTuba) return isPov ? 0.62 : 0.95;
                return DUCK_OTHER;
            case 'TUBA':
            case 'LOW_BRASS':
            case 'SOUSAPHONE':
                if (isTuba) return BOOST;
                if (isTromboneGroup) return isPov ? 0.58 : 0.9;
                return DUCK_OTHER;
            case 'PICCOLO':
                if (isPiccolo) return BOOST;
                if (isFlute) return isPov ? 0.65 : 1.02;
                if (isWoodwind) return isPov ? 0.58 : 0.92;
                return DUCK_OTHER;
            case 'FLUTE':
                if (isFlute) return BOOST;
                if (isPiccolo) return isPov ? 0.65 : 1.0;
                if (isWoodwind) return isPov ? 0.58 : 0.92;
                return DUCK_OTHER;
            case 'CLARINET':
                if (isClarinet) return BOOST;
                if (isWoodwind) return isPov ? 0.6 : 0.94;
                return DUCK_OTHER;
            case 'SAX':
            case 'SAXOPHONE':
                if (isSax) return BOOST;
                if (isWoodwind) return isPov ? 0.6 : 0.94;
                return DUCK_OTHER;
            case 'WOODWINDS':
            case 'WOODWIND':
            case 'REEDS':
                if (isWoodwind) return BOOST;
                if (isSnare || isCymbal) return DUCK_SUPPORT;
                return DUCK_OTHER;
            case 'DRUMLINE':
            case 'PERCUSSION':
            case 'BATTERY':
                if (isDrumline) return BOOST;
                return DUCK_OTHER;
            case 'SNARE':
                if (isSnare) return BOOST;
                if (isTenor || isBassDrum) return isPov ? 0.6 : 0.92;
                return DUCK_OTHER;
            case 'TENOR':
            case 'TENORS':
            case 'QUADS':
            case 'QUINTS':
                if (isTenor) return BOOST;
                if (isSnare || isBassDrum) return isPov ? 0.6 : 0.92;
                return DUCK_OTHER;
            case 'BASS_DRUM':
            case 'BASS':
                if (isBassDrum) return BOOST;
                if (isSnare || isTenor) return isPov ? 0.6 : 0.92;
                return DUCK_OTHER;
            case 'CYMBAL':
            case 'CYMBALS':
                if (isCymbal) return BOOST;
                if (isSnare || isBassDrum) return isPov ? 0.6 : 0.92;
                return DUCK_OTHER;
            case 'DRUM_MAJOR':
            case 'DM':
            case 'MAJORS':
                if (isMace) return BOOST;
                if (isSnare || isBassDrum) return isPov ? 0.85 : 1.1;
                return DUCK_SUPPORT;
            case 'MAJORETTES':
            case 'DANCE':
                if (isDrumline || isTuba) return isPov ? 1.55 : 1.18;
                if (isTrumpet || isStrictTrombone) return isPov ? 0.85 : 1.08;
                return DUCK_SUPPORT;
            case 'GUARD':
                if (isTrumpet || isWoodwind || isCymbal) return isPov ? 1.5 : 1.15;
                return DUCK_SUPPORT;
            default:
                return 1.0;
        }
    }

    // --- OPPONENT BAND SOUNDS ---
    private opponentTimerID: any = null;
    private isOpponentPlaying = false;
    private opponentIntensity: 'low' | 'loud' = 'low';
    private opponentQuality: 'good' | 'bad' = 'good';
    private opponentType: 'cadence' | 'song' | 'chant' = 'cadence';
    private opponentStep = 0;

    public startOpponentBand(intensity: 'low' | 'loud', quality: 'good' | 'bad', type: 'cadence' | 'song' | 'chant', customAudioUrl?: string, customSequence?: SequencerTrack[], bpm?: number) {
        this.init();
        this.stopOpponentBand();
        this.disableMassBandMix();
        this.applyRosterFilter = false;
        this.isOpponentPlaying = true;
        this.opponentIntensity = intensity;
        this.opponentQuality = quality;
        this.opponentType = type;
        this.opponentStep = 0;
        
        if (customAudioUrl && customAudioUrl.trim() !== '') {
           this.currentAudioNode = new Audio(customAudioUrl);
           this.currentAudioNode.volume = intensity === 'loud' ? 0.6 : 0.2;
           this.currentAudioNode.play().catch(e => console.error(e));
        } else if (customSequence && bpm) {
           this.startSequence(customSequence, bpm, true, undefined, false);
        } else {
           this.scheduleOpponent();
        }
    }

    public stopOpponentBand() {
        this.isOpponentPlaying = false;
        if (this.opponentTimerID) clearTimeout(this.opponentTimerID);
        this.stopAudioUrl();
        this.stopSequence(false);
    }

    private scheduleOpponent() {
        if (!this.isOpponentPlaying || !this.ctx) return;

        const time = this.ctx.currentTime + 0.1;
        const baseVol = this.musicVolume * 0.5; // Scale to user's music volume preference
        const vol = this.opponentIntensity === 'loud' ? baseVol * 1.5 : baseVol * 0.6;
        const detune = this.opponentQuality === 'bad' ? (Math.random() * 100 - 50) : 0; // Bad quality = out of tune
        const timingError = this.opponentQuality === 'bad' ? (Math.random() * 0.1 - 0.05) : 0; // Bad quality = off beat

        const playTime = time + timingError;
        const g = (inst: string) => this.getFocusGainMultiplier(inst);

        if (this.opponentType === 'cadence') {
            // Authentic Marching Drumline Cadence with Snare, Quints & 5-Bass Splits
            const b = this.opponentStep % 16;
            if (b === 0 || b === 8) this.playKick(playTime, vol * 1.1 * g('bass drum'));
            if (b === 4 || b === 12) this.playSnare(playTime, vol * 1.2 * g('snare'), 2); // Rimshot backbeat
            if (b === 2 || b === 6 || b === 10 || b === 14) this.playSnare(playTime, vol * 0.7 * g('snare'), 1); // Ghost roll
            if (b % 2 === 0) this.playCymbals(playTime, vol * 0.7 * g('cymbals'), 4); // Hi-hat / sizzle
            if (b === 14) this.playCymbals(playTime, vol * 0.9 * g('cymbals'), 2); // Choke

            // Tenors / Quints arounds
            if (b === 2 || b === 6 || b === 10 || (this.focusedSection === 'TENOR' && b % 2 === 1)) {
                this.playTonalDrum(((this.opponentStep % 5) + 1), playTime, 'quints', vol * 0.95 * g('quints'));
            }
            // Marching Bass splits cascading
            if (b === 0 || b === 4 || b === 8 || b === 12) {
                this.playTonalDrum(((Math.floor(this.opponentStep / 4) % 5) + 1), playTime, 'tonbass', vol * 1.2 * g('tonal bass'));
            }
        } else if (this.opponentType === 'song') {
            // Full Band Show Song with Section-Selectable Lead Brass, Trombones, Woodwinds & Battery!
            const b = this.opponentStep % 16;
            if (this.opponentStep % 4 === 0) this.playKick(playTime, vol * g('bass drum'));
            if (this.opponentStep % 4 === 2) this.playSnare(playTime, vol * g('snare'), 2);
            if (this.opponentStep % 2 === 0) this.playCymbals(playTime, vol * 0.6 * g('cymbals'), 4);
            if (b === 3 || b === 7 || b === 11 || b === 15) {
                this.playTonalDrum(((this.opponentStep % 5) + 1), playTime, 'quints', vol * 0.75 * g('quints'));
            }

            // Lead Trumpet Melody
            const melodyId = Math.floor(this.opponentStep / 32) % 3;
            let notes = [65, 68, 70, 72, 75, 72, 70, 68];
            if (melodyId === 1) notes = [72, 75, 77, 80, 84, 80, 77, 75];
            if (melodyId === 2) notes = [68, 70, 72, 75, 72, 70, 68, 65];
            const note = notes[this.opponentStep % notes.length];
            this.playNote(note, playTime, 'sawtooth', vol * 0.9 * g('trumpet'), detune, 0.28, 'trumpet');

            // Trombone Gritty Counter-Line
            const boneNotes = [48, 51, 53, 55, 58, 55, 53, 51];
            const boneNote = boneNotes[this.opponentStep % boneNotes.length];
            this.playNote(boneNote, playTime, 'sawtooth', vol * 0.75 * g('trombone'), detune, 0.26, 'trombone');

            // Woodwind High Ornamental Run (Flute/Sax)
            const woodwindNote = note + 12;
            this.playNote(woodwindNote, playTime, 'sine', vol * 0.55 * g('flute'), detune, 0.18, 'flute');

            // Roaring Sousaphone / Tuba Bassline!
            const bassNotes = [29, 36, 34, 32, 29, 36, 39, 36];
            const bassNote = bassNotes[this.opponentStep % bassNotes.length];
            this.playTubaNote(bassNote, playTime, vol * 1.2 * g('tuba'), 0.35, detune);

            // Drum Major Whistle Cue on downbeats when spotlighted
            if (this.focusedSection === 'DRUM_MAJOR' && b === 0) {
                this.playWhistle(playTime);
            }
        } else if (this.opponentType === 'chant') {
            // Chant (drums, brass stabs, and heavy low brass)
            const pattern = Math.floor(this.opponentStep / 16) % 2;
            if (pattern === 0) {
                if (this.opponentStep % 8 === 0 || this.opponentStep % 8 === 3) this.playKick(playTime, vol * g('bass drum'));
                if (this.opponentStep % 8 === 4) this.playSnare(playTime, vol * g('snare'), 2);
                if (this.opponentStep % 4 === 0) this.playTubaNote(34, playTime, vol * 1.1 * g('tuba'), 0.35, detune);
                if (this.opponentStep % 4 === 2) this.playNote(53, playTime, 'sawtooth', vol * 0.75 * g('trombone'), detune, 0.25, 'trombone');
            } else {
                if (this.opponentStep % 4 === 0) this.playKick(playTime, vol * g('bass drum'));
                if (this.opponentStep % 8 === 2 || this.opponentStep % 8 === 6) this.playSnare(playTime, vol * g('snare'), 2);
                if (this.opponentStep % 2 === 0) this.playTubaNote(39, playTime, vol * 1.1 * g('tuba'), 0.25, detune);
                if (this.opponentStep % 4 === 1) this.playNote(65, playTime, 'sawtooth', vol * 0.75 * g('trumpet'), detune, 0.22, 'trumpet');
            }
        }

        this.opponentStep++;
        const speed = this.opponentType === 'chant' ? 260 : 180; // ms per step
        this.opponentTimerID = setTimeout(() => this.scheduleOpponent(), speed);
    }

    // --- PROCEDURAL DRUM MACHINE & SYNTH ---

    private playKick(time: number, customVol?: number) {
        if (!this.ctx) return;

        const gate = this.getInstGate('bass drum');
        if (!gate.allowed) return;

        let vol = customVol !== undefined ? customVol : this.musicVolume;
        vol *= gate.gainMult;
        vol = Math.min(vol, 1.45);
        if (!Number.isFinite(vol) || vol <= 0.0005) return;

        const glitchTimeOffset = gate.isGlitching ? (Math.random() * 0.11 - 0.055) : this.isMessedUp ? (Math.random() * 0.08 - 0.04) : 0;
        const actualTime = Math.max(this.ctx.currentTime, time + glitchTimeOffset);
        const pitchFactor = Math.pow(2, (this.drumTuning.bassPitchOffset || 0) / 12);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        const bassType = this.drumTuning.bass || 'TONAL_BASS';
        if (bassType === 'DROP_BASS') {
            // Stadium-shaking HBCU Scotch Sub-Bass Boom
            osc.type = 'triangle';
            const f = 45 * pitchFactor;
            osc.frequency.setValueAtTime(f * 2.2, actualTime);
            osc.frequency.exponentialRampToValueAtTime(f, actualTime + 0.08);
            gain.gain.setValueAtTime(vol * 1.15, actualTime);
            gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 1.3); // Long deep boom
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + 1.35);
        } else if (bassType === 'PUNCHY_DCI') {
            // Muffled tight foam slap
            osc.type = 'sine';
            const f = 85 * pitchFactor;
            osc.frequency.setValueAtTime(f * 1.8, actualTime);
            osc.frequency.exponentialRampToValueAtTime(f * 0.7, actualTime + 0.03);
            gain.gain.setValueAtTime(vol * 1.0, actualTime);
            gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.18); // Fast dry cutoff
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + 0.2);
        } else if (bassType === 'OPEN_RESONANT') {
            // Open acoustic concert boom
            osc.type = 'sine';
            const f = 60 * pitchFactor;
            osc.frequency.setValueAtTime(f * 1.6, actualTime);
            osc.frequency.exponentialRampToValueAtTime(f, actualTime + 0.08);
            gain.gain.setValueAtTime(vol * 0.95, actualTime);
            gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.9);
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + 0.95);
        } else {
            // Standard / Tonal Bass punch
            osc.type = 'sine';
            const f = 73.42 * pitchFactor;
            osc.frequency.setValueAtTime(f, actualTime);
            osc.frequency.exponentialRampToValueAtTime(f * 0.3, actualTime + 0.15);
            gain.gain.setValueAtTime(vol * 0.85, actualTime);
            gain.gain.exponentialRampToValueAtTime(0.01, actualTime + 0.65);
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + 0.7);
        }
    }

    private playSnare(time: number, customVol?: number, pitch: number = 1) {
        if (!this.ctx) return;

        const gate = this.getInstGate('snare');
        if (!gate.allowed) return;

        let vol = customVol !== undefined ? customVol : this.musicVolume;
        vol *= gate.gainMult;
        vol = Math.min(vol, 1.45);
        if (!Number.isFinite(vol) || vol <= 0.0005) return;

        const glitchTimeOffset = gate.isGlitching ? (Math.random() * 0.11 - 0.055) : this.isMessedUp ? (Math.random() * 0.08 - 0.04) : 0;
        const actualTime = Math.max(this.ctx.currentTime, time + glitchTimeOffset);
        const snareType = this.drumTuning.snare || 'HBCU_TRADITIONAL';
        const pitchFactor = Math.pow(2, (this.drumTuning.snarePitchOffset || 0) / 12);
        const muffle = Math.max(0, Math.min(100, this.drumTuning.muffleAmount ?? 25)) / 100;

        if (pitch >= 3) {
            // Stick Click (snappy high wooden ping)
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            const clickFreq = (snareType === 'CRANKED_TRAP' ? 2200 : snareType === 'HIGH_TENSION' ? 1900 : 1600) * pitchFactor;
            osc.frequency.setValueAtTime(clickFreq, actualTime);
            osc.frequency.exponentialRampToValueAtTime(clickFreq * 0.4, actualTime + 0.035);
            gain.gain.setValueAtTime(vol * 0.9, actualTime);
            gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.035);
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + 0.045);
            return;
        }

        if (pitch === 2) {
            // RIMSHOT
            if (snareType === 'HIGH_TENSION') {
                // High-Tension PWI / DCI Kevlar: piercing dry gunshot crack with tight aramid fiber bite
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'square';
                const f = 1050 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(f * 0.3, actualTime + 0.03);
                gain.gain.setValueAtTime(vol * 1.25, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.038);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.045);

                // Harsh dry highpass noise
                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'highpass';
                    filter.frequency.value = 3800;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 1.3, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.045);
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.08);
                    noise.stop(actualTime + 0.08);
                }
            } else if (snareType === 'FAT_LOW_POCKET') {
                // Old-school 70s/80s fat low pocket rimshot: deep wooden clack + thick low-end body
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                const f = 340 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(f * 0.45, actualTime + 0.09);
                gain.gain.setValueAtTime(vol * 1.3, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.16);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.18);

                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'lowpass';
                    filter.frequency.value = 1600;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 0.9, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.12);
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.14);
                    noise.stop(actualTime + 0.14);
                }
            } else if (snareType === 'CRANKED_TRAP') {
                // Blazing high-pitched street trap crack
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'square';
                const f = 1250 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(400, actualTime + 0.025);
                gain.gain.setValueAtTime(vol * 1.35, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.035);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.04);

                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'highpass';
                    filter.frequency.value = 4600;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 1.25, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.06);
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.1);
                    noise.stop(actualTime + 0.1);
                }
            } else {
                // HBCU_TRADITIONAL: Classic Show-Style Mylar Gut Snare Rimshot!
                // 1. Metallic rim ring
                const ringOsc = this.ctx.createOscillator();
                const ringGain = this.ctx.createGain();
                ringOsc.type = 'sine';
                const ringFreq = 780 * pitchFactor;
                ringOsc.frequency.setValueAtTime(ringFreq, actualTime);
                ringGain.gain.setValueAtTime(vol * 0.75 * (1 - muffle * 0.6), actualTime);
                ringGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.14);
                ringOsc.connect(ringGain);
                ringGain.connect(this.masterGain || this.ctx.destination);
                ringOsc.start(actualTime);
                ringOsc.stop(actualTime + 0.15);

                // 2. Fat shell pop
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                const f = 560 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(220, actualTime + 0.05);
                gain.gain.setValueAtTime(vol * 1.2, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.09);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.1);

                // 3. Gut snare wire sizzle & buzz
                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'bandpass';
                    filter.frequency.value = 2600;
                    filter.Q.value = 1.2;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 1.35, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.13 * (1 - muffle * 0.4));
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.18);
                    noise.stop(actualTime + 0.18);
                }
            }
        } else {
            // REGULAR SNARE HIT (Rolls, Flams, Tap)
            if (snareType === 'HIGH_TENSION') {
                // High-Tension Kevlar: crisp high pop, fast dry wire cutoff
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                const f = 390 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(230, actualTime + 0.04);
                gain.gain.setValueAtTime(vol * 0.6, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.07);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.08);

                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'highpass';
                    filter.frequency.value = 2800;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 0.75, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.06);
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.09);
                    noise.stop(actualTime + 0.09);
                }
            } else if (snareType === 'FAT_LOW_POCKET') {
                // Low thuddy hit
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                const f = 200 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(115, actualTime + 0.1);
                gain.gain.setValueAtTime(vol * 0.75, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.16);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.18);

                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'lowpass';
                    filter.frequency.value = 1300;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 0.6, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.1);
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.12);
                    noise.stop(actualTime + 0.12);
                }
            } else if (snareType === 'CRANKED_TRAP') {
                // High trap pop
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                const f = 490 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(290, actualTime + 0.04);
                gain.gain.setValueAtTime(vol * 0.65, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.07);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.08);

                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'highpass';
                    filter.frequency.value = 3600;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 0.8, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.07);
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.1);
                    noise.stop(actualTime + 0.1);
                }
            } else {
                // HBCU_TRADITIONAL: Classic Show-Style Mylar Gut Snare hit!
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                const f = 290 * pitchFactor;
                osc.frequency.setValueAtTime(f, actualTime);
                osc.frequency.exponentialRampToValueAtTime(165, actualTime + 0.08);
                gain.gain.setValueAtTime(vol * 0.68, actualTime);
                gain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.13 * (1 - muffle * 0.3));
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(actualTime);
                osc.stop(actualTime + 0.15);

                const whiteBuf = this.getWhiteNoiseBuffer();
                if (whiteBuf) {
                    const noise = this.ctx.createBufferSource();
                    noise.buffer = whiteBuf;
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'bandpass';
                    filter.frequency.value = 2300;
                    filter.Q.value = 1.0;
                    const nGain = this.ctx.createGain();
                    nGain.gain.setValueAtTime(vol * 0.82, actualTime);
                    nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + 0.12 * (1 - muffle * 0.35));
                    noise.connect(filter);
                    filter.connect(nGain);
                    nGain.connect(this.masterGain || this.ctx.destination);
                    noise.start(actualTime, Math.random() * 0.5, 0.16);
                    noise.stop(actualTime + 0.16);
                }
            }
        }
    }

    private playCymbals(time: number, customVol?: number, pitch: number = 1) {
        if (!this.ctx) return;
        const gate = this.getInstGate('cymbals');
        if (!gate.allowed) return;
        const count = gate.count;

        let vol = customVol !== undefined ? customVol : this.musicVolume;
        vol *= gate.gainMult;
        vol = Math.min(vol, 1.38);
        if (!Number.isFinite(vol) || vol <= 0.0005) return;

        const glitchTimeOffset = gate.isGlitching ? (Math.random() * 0.11 - 0.055) : this.isMessedUp ? (Math.random() * 0.08 - 0.04) : 0;
        const actualTime = Math.max(this.ctx.currentTime, time + glitchTimeOffset);
        
        // 1 = crash, 2 = choke, 3 = ride/ping, 4 = hihat
        let decay = 1.5;
        let isChoke = false;
        if (pitch === 2) {
            decay = 0.2;
            isChoke = true;
        } else if (pitch === 3) {
            decay = 0.8;
            vol *= 0.7; // Ride is quieter
        } else if (pitch >= 4) {
            decay = 0.1;
            vol *= 0.5; // Hat is quieter
        }

        const whiteBuf = this.getWhiteNoiseBuffer();
        if (!whiteBuf) return;

        // Light crash shimmer only on crashes/rides when step polyphony is low (prevents node explosion on rapid hats)
        if (pitch <= 3 && count > 1 && this.currentStepPolyphony < 6 && this.ctx) {
            const subTime = Math.max(this.ctx.currentTime, actualTime + 0.004);
            const subDur = isChoke ? 0.2 : Math.max(decay * 0.75, 0.35);
            const subNoise = this.ctx.createBufferSource();
            subNoise.buffer = whiteBuf;
            const subGain = this.ctx.createGain();
            subGain.gain.setValueAtTime(Math.max(0.0005, vol * 0.32), subTime);
            subGain.gain.exponentialRampToValueAtTime(0.001, subTime + (isChoke ? 0.18 : decay * 0.75));

            const hp = this.ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 6500;
            subNoise.connect(hp);
            hp.connect(subGain);
            subGain.connect(this.masterGain || this.ctx.destination);
            subNoise.start(subTime, Math.random() * 0.5, subDur);
            subNoise.stop(subTime + subDur);
        }

        const mainDur = decay + 0.04;
        const noise = this.ctx.createBufferSource();
        noise.buffer = whiteBuf;

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(Math.max(0.0005, vol), actualTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, actualTime + decay);

        const bodyBand = this.ctx.createBiquadFilter();
        bodyBand.type = 'bandpass';
        bodyBand.frequency.value = pitch >= 4 ? 5200 : pitch === 3 ? 3400 : 2100;
        bodyBand.Q.value = pitch >= 4 ? 1.2 : 0.8;

        const highpass = this.ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = pitch >= 4 ? 7600 : 5800;

        noise.connect(bodyBand);
        bodyBand.connect(gainNode);
        noise.connect(highpass);
        highpass.connect(gainNode);

        gainNode.connect(this.masterGain || this.ctx.destination);
        noise.start(actualTime, Math.random() * 0.6, mainDur);
        noise.stop(actualTime + mainDur);
    }

    private playTom(time: number, customVol?: number, pitch: number = 1) {
        if (!this.ctx) return;
        const vol = Math.min(1.2, customVol !== undefined ? customVol : this.musicVolume);
        if (!Number.isFinite(vol) || vol <= 0.0005) return;
        const actualTime = Math.max(this.ctx.currentTime, this.isMessedUp ? time + (Math.random() * 0.08 - 0.04) : time);
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const baseFreq = 120 + (pitch * 15);
        osc.frequency.setValueAtTime(baseFreq * 1.5, actualTime);
        osc.frequency.exponentialRampToValueAtTime(baseFreq, actualTime + 0.05);
        
        gain.gain.setValueAtTime(vol * 0.7, actualTime);
        gain.gain.exponentialRampToValueAtTime(0.01, actualTime + 0.3);
        
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(actualTime);
        osc.stop(actualTime + 0.3);
    }

    // Dedicated Sousaphone / Marching Tuba Synthesizer: Fat, punchy, buzzing, stadium-shaking low brass
    public playTubaNote(note: number, time: number, customVol?: number, duration: number = 0.35, detune: number = 0) {
        if (!this.ctx || note <= 0) return;

        const gate = this.getInstGate('tuba');
        if (!gate.allowed) {
            return; // 0 Tubas or dropped out -> silent!
        }
        const count = gate.count;

        let vol = customVol !== undefined ? customVol : this.musicVolume;
        vol *= 1.15 * gate.gainMult;
        vol = Math.min(vol, 1.45);
        if (!Number.isFinite(vol) || vol <= 0.0005) return;

        const glitchTimeOffset = gate.isGlitching ? (Math.random() * 0.11 - 0.055) : this.isMessedUp ? (Math.random() * 0.08 - 0.04) : 0;
        const actualTime = Math.max(this.ctx.currentTime, time + glitchTimeOffset);
        const actualDetune = gate.isGlitching
            ? detune + (Math.random() * 190 - 95)
            : this.isMessedUp
                ? detune + (Math.random() * 400 - 200)
                : detune;
        const rawDur = gate.isGlitching ? duration * 0.45 : duration;
        const dur = Math.max(0.05, Number.isFinite(rawDur) ? rawDur : 0.35);

        const freq = 440 * Math.pow(2, (note - 69) / 12);
        if (!Number.isFinite(freq) || freq <= 0) return;

        // Filtered sub-voices only on sparse passages to prevent browser AudioNode exhaustion during tutti hits
        const numSubVoices = (count > 1 && this.currentStepPolyphony < 6) ? Math.min(count - 1, 2) : 0;
        if (numSubVoices > 0 && this.ctx) {
            for (let k = 0; k < numSubVoices; k++) {
                const subDetune = actualDetune + (k % 2 === 0 ? 1 : -1) * (5 + k * 3);
                const subTime = actualTime + (k * 0.003);
                const subOsc = this.ctx.createOscillator();
                const subFilter = this.ctx.createBiquadFilter();
                const subGain = this.ctx.createGain();

                subOsc.type = 'sawtooth';
                subOsc.frequency.setValueAtTime(freq, subTime);
                subOsc.detune.value = subDetune;

                subFilter.type = 'lowpass';
                subFilter.Q.value = 1.6;
                subFilter.frequency.setValueAtTime(Math.min(1000, Math.max(320, freq * 3.5)), subTime);

                const subAtt = Math.min(0.02, dur * 0.3);
                const subRelStart = Math.max(subAtt + 0.005, dur * 0.72);
                const subEnd = Math.max(subRelStart + 0.015, dur + 0.055);
                subGain.gain.setValueAtTime(0.0001, subTime);
                subGain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.22), subTime + subAtt);
                subGain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.19), subTime + subRelStart);
                subGain.gain.exponentialRampToValueAtTime(0.0001, subTime + subEnd);

                subOsc.connect(subFilter);
                subFilter.connect(subGain);

                if (typeof (this.ctx as any).createStereoPanner === 'function') {
                    const panner = (this.ctx as any).createStereoPanner();
                    panner.pan.value = (k % 2 === 0 ? 0.5 : -0.5) * Math.min(1, k * 0.5 + 0.5);
                    subGain.connect(panner);
                    panner.connect(this.masterGain || this.ctx.destination);
                } else {
                    subGain.connect(this.masterGain || this.ctx.destination);
                }

                subOsc.start(subTime);
                subOsc.stop(subTime + subEnd + 0.02);
            }
        }

        // Dual Oscillator: Main Sawtooth for brass buzz + Sub-Square for bottom end
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain1 = this.ctx.createGain();
        const gain2 = this.ctx.createGain();
        const masterTubaGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(freq, actualTime);
        osc1.detune.value = actualDetune + 3;

        osc2.type = 'square';
        const subFreq = freq > 100 ? freq * 0.5 : freq;
        osc2.frequency.setValueAtTime(subFreq, actualTime);
        osc2.detune.value = actualDetune - 3;

        // Snappy brass resonant filter envelope
        filter.type = 'lowpass';
        filter.Q.value = 3.8;
        const startFilter = Math.min(3200, Math.max(1400, freq * 9));
        const endFilter = Math.min(850, Math.max(280, freq * 2.8));
        filter.frequency.setValueAtTime(startFilter, actualTime);
        filter.frequency.exponentialRampToValueAtTime(endFilter, actualTime + Math.max(0.02, Math.min(0.12, dur * 0.5)));

        // Smooth click-free monotonic amplitude envelope
        const att = Math.min(0.015, dur * 0.25);
        const relStart = Math.max(att + 0.005, dur * 0.72);
        const endTime = Math.max(relStart + 0.015, dur + 0.055);
        masterTubaGain.gain.setValueAtTime(0.0001, actualTime);
        masterTubaGain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.95), actualTime + att);
        masterTubaGain.gain.linearRampToValueAtTime(Math.max(0.001, vol * 0.82), actualTime + relStart);
        masterTubaGain.gain.exponentialRampToValueAtTime(0.0001, actualTime + endTime);

        gain1.gain.value = 0.7;
        gain2.gain.value = 0.5;

        osc1.connect(gain1);
        osc2.connect(gain2);
        gain1.connect(filter);
        gain2.connect(filter);
        filter.connect(masterTubaGain);
        masterTubaGain.connect(this.masterGain || this.ctx.destination);

        osc1.start(actualTime);
        osc2.start(actualTime);
        osc1.stop(actualTime + endTime + 0.02);
        osc2.stop(actualTime + endTime + 0.02);
    }

    private playNote(note: number, time: number, defaultType: OscillatorType = 'sawtooth', customVol?: number, detune: number = 0, duration: number = 0.3, instName: string = '') {
        if (!this.ctx || note <= 0) return;

        const i = (instName || '').toLowerCase();
        const isPiccolo = i.includes('piccolo');
        const isFlute = i.includes('flute') && !isPiccolo;
        const isClarinet = i.includes('clarinet');
        const isSax = i.includes('sax');
        const isWoodwind = isPiccolo || isFlute || isClarinet || isSax;
        const isMellophone = i.includes('mello') || i.includes('horn');
        const isTrombone = i.includes('trombone') || i.includes('bone');
        const isBaritone = i.includes('baritone') || i.includes('euph');
        const isWhistle = i.includes('whistle');
        const isLowBrass = (i.includes('tuba') || i.includes('sousa') || i === 'bass' || i.includes('bass line') || defaultType === 'triangle')
            && !isWoodwind && !isWhistle && !isMellophone && !isTrombone && !isBaritone;

        // Low brass / sousaphone has its own dedicated multi-voice section engine in playTubaNote
        if (isLowBrass) {
            const actualTimeLow = this.isMessedUp ? time + (Math.random() * 0.1 - 0.05) : time;
            const actualDetuneLow = this.isMessedUp ? detune + (Math.random() * 400 - 200) : detune;
            const baseVol = customVol !== undefined ? customVol : this.musicVolume;
            this.playTubaNote(note, actualTimeLow, baseVol, duration, actualDetuneLow);
            return;
        }

        const gate = this.getInstGate(instName);
        if (!gate.allowed) {
            return; // Section has 0 members or dropped out -> silent!
        }
        const count = gate.count;

        let vol = customVol !== undefined ? customVol : this.musicVolume;
        vol *= gate.gainMult;
        vol = Math.min(vol, 1.45);
        if (!Number.isFinite(vol) || vol <= 0.0005) return;

        const rawDur = gate.isGlitching ? duration * 0.45 : duration;
        const dur = Math.max(0.045, Number.isFinite(rawDur) ? rawDur : 0.3);
        const glitchTimeOffset = gate.isGlitching ? (Math.random() * 0.11 - 0.055) : this.isMessedUp ? (Math.random() * 0.08 - 0.04) : 0;
        const actualTime = Math.max(this.ctx.currentTime, time + glitchTimeOffset);
        const actualDetune = gate.isGlitching
            ? detune + (Math.random() * 190 - 95)
            : this.isMessedUp
                ? detune + (Math.random() * 400 - 200)
                : detune;

        // Multi-member ensemble chorus layers on sparse passages (skipped when tutti polyphony >= 6 to prevent audio node dropouts)
        const numSubVoices = (count > 1 && !isWhistle && this.currentStepPolyphony < 6) ? Math.min(count - 1, 2) : 0;
        const freq = 440 * Math.pow(2, (note - 69) / 12);
        if (!Number.isFinite(freq) || freq <= 0) return;

        const scheduleSmoothEnvelope = (gNode: GainNode, baseAttack: number, peakAmp: number, sustainAmp: number, releaseTail: number, tStart: number) => {
            const att = Math.min(baseAttack, dur * 0.32);
            const relStart = Math.max(att + 0.004, dur * 0.76);
            const endTime = Math.max(relStart + 0.015, dur + releaseTail);
            gNode.gain.setValueAtTime(0.0001, tStart);
            gNode.gain.linearRampToValueAtTime(Math.max(0.0005, peakAmp), tStart + att);
            gNode.gain.linearRampToValueAtTime(Math.max(0.0005, sustainAmp), tStart + relStart);
            gNode.gain.exponentialRampToValueAtTime(0.0001, tStart + endTime);
            return endTime;
        };

        if (numSubVoices > 0 && this.ctx) {
            for (let k = 0; k < numSubVoices; k++) {
                const subDetune = actualDetune + (k % 2 === 0 ? 1 : -1) * (4.5 + k * 2.5);
                const subTime = actualTime + (k * 0.0025);
                const subOsc = this.ctx.createOscillator();
                const subGain = this.ctx.createGain();
                const subFilter = this.ctx.createBiquadFilter();

                if (isPiccolo || isFlute) {
                    subOsc.type = 'sine';
                    subFilter.type = 'lowpass';
                    subFilter.frequency.value = isPiccolo ? 5200 : 2800;
                } else if (isClarinet) {
                    subOsc.type = 'square';
                    subFilter.type = 'lowpass';
                    subFilter.frequency.value = 1600;
                } else if (isSax) {
                    subOsc.type = 'sawtooth';
                    subFilter.type = 'bandpass';
                    subFilter.frequency.value = 1250;
                    subFilter.Q.value = 1.4;
                } else if (isBaritone) {
                    subOsc.type = 'sawtooth';
                    subFilter.type = 'lowpass';
                    subFilter.frequency.value = 950;
                } else if (isTrombone) {
                    subOsc.type = 'sawtooth';
                    subFilter.type = 'lowpass';
                    subFilter.frequency.value = 1650;
                } else if (isMellophone) {
                    subOsc.type = 'sawtooth';
                    subFilter.type = 'lowpass';
                    subFilter.frequency.value = 1850;
                } else {
                    subOsc.type = 'sawtooth';
                    subFilter.type = 'lowpass';
                    subFilter.frequency.value = 3800;
                }

                subOsc.frequency.setValueAtTime(freq, subTime);
                subOsc.detune.value = subDetune;

                const subVolFactor = isPiccolo ? 0.16 : isFlute ? 0.2 : isClarinet ? 0.15 : 0.22;
                const subEnd = scheduleSmoothEnvelope(subGain, 0.02, vol * subVolFactor, vol * (subVolFactor * 0.85), 0.05, subTime);

                subOsc.connect(subFilter);
                subFilter.connect(subGain);

                if (typeof (this.ctx as any).createStereoPanner === 'function') {
                    const panner = (this.ctx as any).createStereoPanner();
                    panner.pan.value = (k % 2 === 0 ? 0.45 : -0.45) * Math.min(1, k * 0.45 + 0.4);
                    subGain.connect(panner);
                    panner.connect(this.masterGain || this.ctx.destination);
                } else {
                    subGain.connect(this.masterGain || this.ctx.destination);
                }

                subOsc.start(subTime);
                subOsc.stop(subTime + subEnd + 0.02);
            }
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.frequency.setValueAtTime(freq, actualTime);
        osc.detune.value = actualDetune;
        duration = dur;

        if (isWhistle) {
            osc.type = 'sine';
            const whistleVol = Math.min(0.85, vol * 0.85);
            const attack = Math.min(0.04, duration * 0.25);
            const releaseStart = Math.max(attack + 0.01, duration - Math.min(0.05, duration * 0.25));
            gain.gain.setValueAtTime(0.0001, actualTime);
            gain.gain.linearRampToValueAtTime(whistleVol, actualTime + attack);
            gain.gain.linearRampToValueAtTime(whistleVol, actualTime + releaseStart);
            gain.gain.linearRampToValueAtTime(0.0001, actualTime + duration);

            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            lfo.type = 'sine';
            lfo.frequency.value = 6;
            lfoGain.gain.value = 15;
            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            lfo.start(actualTime);
            lfo.stop(actualTime + duration + 0.02);

            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + duration + 0.02);
            return;
        } else if (isPiccolo) {
            osc.type = 'sine';
            const overtone = this.ctx.createOscillator();
            const overGain = this.ctx.createGain();
            overtone.type = 'triangle';
            overtone.frequency.setValueAtTime(freq, actualTime);
            overGain.gain.value = 0.22;

            filter.type = 'highpass';
            filter.frequency.setValueAtTime(750, actualTime);

            const endTime = scheduleSmoothEnvelope(gain, 0.025, vol * 0.42, vol * 0.36, 0.05, actualTime);

            if (duration >= 0.14) {
                const lfo = this.ctx.createOscillator();
                const lfoGain = this.ctx.createGain();
                lfo.type = 'sine';
                lfo.frequency.value = 6.2;
                lfoGain.gain.value = 10;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                lfo.start(actualTime);
                lfo.stop(actualTime + endTime + 0.02);
            }

            osc.connect(filter);
            overtone.connect(overGain);
            overGain.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            overtone.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            overtone.stop(actualTime + endTime + 0.02);
            return;
        } else if (isFlute) {
            osc.type = 'sine';
            const breathOsc = this.ctx.createOscillator();
            const breathGain = this.ctx.createGain();
            breathOsc.type = 'triangle';
            breathOsc.frequency.setValueAtTime(freq, actualTime);
            breathGain.gain.value = 0.2;

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(2800, actualTime);

            const endTime = scheduleSmoothEnvelope(gain, 0.03, vol * 0.52, vol * 0.45, 0.055, actualTime);

            if (duration >= 0.14) {
                const lfo = this.ctx.createOscillator();
                const lfoGain = this.ctx.createGain();
                lfo.type = 'sine';
                lfo.frequency.value = 5.2;
                lfoGain.gain.value = 7;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                lfo.start(actualTime);
                lfo.stop(actualTime + endTime + 0.02);
            }

            osc.connect(filter);
            breathOsc.connect(breathGain);
            breathGain.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            breathOsc.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            breathOsc.stop(actualTime + endTime + 0.02);
            return;
        } else if (isClarinet) {
            osc.type = 'square';
            const coreOsc = this.ctx.createOscillator();
            const coreGain = this.ctx.createGain();
            coreOsc.type = 'triangle';
            coreOsc.frequency.setValueAtTime(freq, actualTime);
            coreGain.gain.value = 0.75;

            const sqGain = this.ctx.createGain();
            sqGain.gain.value = 0.35;

            filter.type = 'lowpass';
            filter.Q.value = 1.8;
            filter.frequency.setValueAtTime(1650, actualTime);
            filter.frequency.exponentialRampToValueAtTime(1150, actualTime + Math.max(0.02, Math.min(0.12, duration)));

            const endTime = scheduleSmoothEnvelope(gain, 0.028, vol * 0.48, vol * 0.42, 0.055, actualTime);

            osc.connect(sqGain);
            sqGain.connect(filter);
            coreOsc.connect(coreGain);
            coreGain.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            coreOsc.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            coreOsc.stop(actualTime + endTime + 0.02);
            return;
        } else if (isSax) {
            osc.type = 'sawtooth';
            const reedOsc = this.ctx.createOscillator();
            const reedGain = this.ctx.createGain();
            reedOsc.type = 'square';
            reedOsc.frequency.setValueAtTime(freq, actualTime);
            reedGain.gain.value = 0.25;

            filter.type = 'lowpass';
            filter.Q.value = 2.6;
            const sweepTime = Math.max(0.015, Math.min(0.08, duration * 0.4));
            filter.frequency.setValueAtTime(680, actualTime);
            filter.frequency.exponentialRampToValueAtTime(1950, actualTime + sweepTime);
            filter.frequency.setTargetAtTime(1250, actualTime + sweepTime, 0.08);

            const endTime = scheduleSmoothEnvelope(gain, 0.025, vol * 0.56, vol * 0.48, 0.055, actualTime);

            if (duration >= 0.14) {
                const lfo = this.ctx.createOscillator();
                const lfoGain = this.ctx.createGain();
                lfo.type = 'sine';
                lfo.frequency.value = 5.4;
                lfoGain.gain.value = 6;
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                lfo.start(actualTime);
                lfo.stop(actualTime + endTime + 0.02);
            }

            osc.connect(filter);
            reedOsc.connect(reedGain);
            reedGain.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            reedOsc.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            reedOsc.stop(actualTime + endTime + 0.02);
            return;
        } else if (isBaritone) {
            const warmOsc = this.ctx.createOscillator();
            const warmGain = this.ctx.createGain();
            const sawGain = this.ctx.createGain();

            osc.type = 'sawtooth';
            warmOsc.type = 'triangle';
            warmOsc.frequency.setValueAtTime(freq, actualTime);
            warmOsc.detune.value = actualDetune - 4;

            sawGain.gain.value = 0.55;
            warmGain.gain.value = 0.72;

            filter.type = 'lowpass';
            filter.Q.value = 2.4;
            const euphStart = Math.min(1800, Math.max(850, freq * 5.0));
            const euphEnd = Math.min(920, Math.max(420, freq * 2.5));
            filter.frequency.setValueAtTime(euphStart, actualTime);
            filter.frequency.exponentialRampToValueAtTime(euphEnd, actualTime + Math.max(0.02, Math.min(0.14, duration * 0.5)));

            const endTime = scheduleSmoothEnvelope(gain, 0.022, vol * 0.74, vol * 0.64, 0.055, actualTime);

            osc.connect(sawGain);
            sawGain.connect(filter);
            warmOsc.connect(warmGain);
            warmGain.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            warmOsc.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            warmOsc.stop(actualTime + endTime + 0.02);
            return;
        } else if (isTrombone) {
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc2.type = 'sawtooth';
            osc2.frequency.setValueAtTime(freq, actualTime);
            osc2.detune.value = actualDetune + 5;

            filter.type = 'lowpass';
            filter.Q.value = 3.2;
            const boneStart = Math.min(2800, Math.max(1200, freq * 7.0));
            const boneEnd = Math.min(1250, Math.max(550, freq * 3.0));
            filter.frequency.setValueAtTime(boneStart, actualTime);
            filter.frequency.exponentialRampToValueAtTime(boneEnd, actualTime + Math.max(0.02, Math.min(0.11, duration * 0.45)));

            const endTime = scheduleSmoothEnvelope(gain, 0.012, vol * 0.72, vol * 0.62, 0.055, actualTime);

            gain2.gain.value = 0.5;
            osc2.connect(gain2);
            gain2.connect(filter);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            osc2.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            osc2.stop(actualTime + endTime + 0.02);
            return;
        } else if (isMellophone) {
            const hornOsc = this.ctx.createOscillator();
            const hornGain = this.ctx.createGain();

            osc.type = 'sawtooth';
            hornOsc.type = 'triangle';
            hornOsc.frequency.setValueAtTime(freq, actualTime);
            hornOsc.detune.value = actualDetune + 4;

            filter.type = 'lowpass';
            filter.Q.value = 2.0;
            const melloStart = Math.min(2600, Math.max(1100, freq * 4.2));
            const melloEnd = Math.min(1350, Math.max(650, freq * 2.2));
            filter.frequency.setValueAtTime(melloStart, actualTime);
            filter.frequency.exponentialRampToValueAtTime(melloEnd, actualTime + Math.max(0.02, Math.min(0.15, duration * 0.55)));

            const endTime = scheduleSmoothEnvelope(gain, 0.028, vol * 0.65, vol * 0.56, 0.055, actualTime);

            hornGain.gain.value = 0.55;
            hornOsc.connect(hornGain);
            hornGain.connect(filter);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            hornOsc.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            hornOsc.stop(actualTime + endTime + 0.02);
            return;
        } else { // Trumpet Lead / Soprano Brass
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc2.type = 'sawtooth';
            osc2.frequency.setValueAtTime(freq, actualTime);
            osc2.detune.value = actualDetune + 6;

            filter.type = 'lowpass';
            filter.Q.value = 2.5;
            const brassStart = Math.min(5800, Math.max(2000, freq * 5.6));
            const brassEnd = Math.min(2900, Math.max(1000, freq * 2.8));
            filter.frequency.setValueAtTime(brassStart, actualTime);
            filter.frequency.exponentialRampToValueAtTime(brassEnd, actualTime + Math.max(0.02, Math.min(0.14, duration * 0.5)));

            const endTime = scheduleSmoothEnvelope(gain, 0.014, vol * 0.68, vol * 0.58, 0.05, actualTime);

            gain2.gain.value = 0.45;
            osc2.connect(gain2);
            gain2.connect(filter);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);

            osc.start(actualTime);
            osc2.start(actualTime);
            osc.stop(actualTime + endTime + 0.02);
            osc2.stop(actualTime + endTime + 0.02);
            return;
        }
    }

    // --- SEQUENCER LOGIC ---

    private scheduler() {
        if (!this.isPlayingSequence || !this.ctx) return;
        // Wait cleanly if AudioContext is still suspended awaiting user gesture instead of advancing steps against frozen currentTime
        if (this.ctx.state === 'suspended') {
            this.nextNoteTime = this.ctx.currentTime + 0.05;
            this.timerID = setTimeout(() => this.scheduler(), 100);
            return;
        }
        // Prevent massive catch-up bursts if AudioContext lagged or tab was backgrounded
        if (this.ctx.currentTime - this.nextNoteTime > 0.35) {
            this.nextNoteTime = this.ctx.currentTime + 0.04;
        }
        while (this.isPlayingSequence && this.nextNoteTime < (this.ctx.currentTime + this.scheduleAheadTime)) {
            try {
                this.scheduleNote(this.currentStep, Math.max(this.ctx.currentTime, this.nextNoteTime));
            } catch (e) {
                console.warn('Sequencer note error:', e);
            }
            this.nextStep();
        }
        if (this.isPlayingSequence) {
            this.timerID = setTimeout(() => this.scheduler(), this.lookahead);
        }
    }

    private scheduleNote(stepNumber: number, time: number) {
        const seqLength = this.currentSequence[0]?.notes?.length || 0;
        let dynamicVol = this.musicVolume;

        if (seqLength > 128) {
            dynamicVol = this.musicVolume;
        } else if (seqLength === 128) {
            // 4-Part HBCU Arrangement Dynamic Curve with controlled headroom
            const localStep = stepNumber % 128;
            if (localStep >= 96) {
                dynamicVol = this.musicVolume * 1.15;
            } else if (localStep >= 32 && localStep < 64) {
                dynamicVol = this.musicVolume * 1.04;
            } else if (localStep >= 64 && localStep < 96) {
                dynamicVol = this.musicVolume * 0.92;
            } else {
                dynamicVol = this.musicVolume * 0.90;
            }
        } else if (seqLength > 16) {
            dynamicVol = stepNumber >= 16 ? this.musicVolume * 1.06 : this.musicVolume * 0.9;
        }

        // Count simultaneous voices firing on this step to preserve mix headroom & prevent browser AudioNode dropouts
        let totalStepVoices = 0;
        for (let tIdx = 0; tIdx < this.currentSequence.length; tIdx++) {
            const tr = this.currentSequence[tIdx];
            if (!tr || !Array.isArray(tr.notes) || tr.notes.length === 0) continue;
            const instName = (tr.instrument || '').toLowerCase();
            if (!this.getInstGate(instName).allowed) continue;
            const n = tr.notes[stepNumber % tr.notes.length];
            if (!n) continue;
            if (typeof n === 'object' && Array.isArray(n.subEvents) && n.subEvents.length > 0) {
                totalStepVoices += n.subEvents.filter((ev: any) => ev && ev.p > 0).length;
            } else {
                const p = typeof n === 'object' ? n.pitch : n;
                if (p && p > 0) totalStepVoices += 1;
            }
        }
        this.currentStepPolyphony = totalStepVoices;
        const stepHeadroom = totalStepVoices > 12 ? 0.72 : totalStepVoices > 8 ? 0.84 : totalStepVoices > 5 ? 0.92 : 1.0;
        dynamicVol *= stepHeadroom;

        const safeBpm = (Number.isFinite(this.currentBPM) && this.currentBPM > 0) ? this.currentBPM : 120;
        const stepSec = 15.0 / safeBpm;
        const dynMap: Record<string, number> = {
            'ppp': 0.25, 'pp': 0.42, 'p': 0.6, 'mp': 0.78,
            'mf': 0.92, 'f': 1.06, 'ff': 1.2, 'fff': 1.35
        };

        try {
            this.currentSequence.forEach(track => {
                if (!track || !Array.isArray(track.notes) || track.notes.length === 0) return;
                const inst = (track.instrument || '').toLowerCase();
                if (!this.getInstGate(inst).allowed) {
                    return;
                }

                const focusMult = this.getFocusGainMultiplier(inst);
                const noteIndex = stepNumber % track.notes.length;

                if (track.notes[noteIndex]) {
                    const noteObj = track.notes[noteIndex];

                    const playInst = (p: number, t: number, v: number, d: number) => {
                        if (inst === 'kick' || inst === 'bass drum' || inst === 'concert bass' || inst === 'drop bass') this.playKick(t, v);
                        else if (inst === 'snare') this.playSnare(t, v, p);
                        else if (inst === 'hat' || inst === 'cymbals') this.playCymbals(t, v, p);
                        else if (inst === 'bass' || inst === 'tuba' || inst === 'sousaphone' || inst === 'sousa') this.playNote(p, t, 'triangle', v, 0, d, inst);
                        else if (inst === 'quints' || inst === 'quads/quints') this.playTonalDrum(p, t, 'quints', v);
                        else if (inst === 'tonal bass') this.playTonalDrum(p, t, 'tonbass', v);
                        else if (inst.includes('tenor')) this.playTonalDrum(p || 1, t, 'quints', v);
                        else this.playNote(p, t, 'sawtooth', v, 0, d, inst);
                    };

                    // Support multi-voice divisi chords, triplets, and sub-16th score subdivisions
                    if (typeof noteObj === 'object' && Array.isArray(noteObj.subEvents) && noteObj.subEvents.length > 0) {
                        const polyScale = noteObj.subEvents.length > 2 ? 0.72 : noteObj.subEvents.length === 2 ? 0.85 : 1.0;
                        noteObj.subEvents.forEach((ev: any) => {
                            const p = ev.p;
                            if (!p || p <= 0) return;
                            const evOffsetSec = (ev.o || 0) * stepSec;
                            const evTime = Math.max(this.ctx ? this.ctx.currentTime : 0, time + evOffsetSec);
                            let evVol = dynamicVol * focusMult * polyScale;
                            let evDur = stepSec * (ev.d || 1);
                            const evDyn = ev.dyn || noteObj.dynamics;
                            if (evDyn && dynMap[evDyn]) evVol *= dynMap[evDyn];
                            const evArts: string[] = ev.art || noteObj.articulations || [];
                            if (evArts.includes('accent')) evVol *= 1.16;
                            if (evArts.includes('marcato')) {
                                evVol *= 1.14;
                                evDur *= 0.5;
                            }
                            if (evArts.includes('staccato')) evDur *= 0.25;
                            playInst(p, evTime, evVol, evDur);
                        });
                        return;
                    }

                    const pitch = typeof noteObj === 'object' ? noteObj.pitch : noteObj;
                    if (!pitch || pitch <= 0) return;
                    const durationTicks = typeof noteObj === 'object' ? (noteObj.duration || 1) : 1;

                    const articulations = typeof noteObj === 'object' ? (noteObj.articulations || (noteObj.articulation && noteObj.articulation !== 'none' ? [noteObj.articulation] : [])) : [];
                    const dynamics = typeof noteObj === 'object' ? noteObj.dynamics : undefined;
                    const ornaments = typeof noteObj === 'object' ? (noteObj.ornaments || []) : [];

                    const realDuration = stepSec * durationTicks;

                    let modifiedVol = dynamicVol * focusMult;
                    let modifiedDur = realDuration;

                    if (dynamics && dynMap[dynamics]) {
                        modifiedVol *= dynMap[dynamics];
                    }

                    if (articulations.includes('accent')) modifiedVol *= 1.16;
                    if (articulations.includes('marcato')) {
                        modifiedVol *= 1.14;
                        modifiedDur *= 0.5;
                    }
                    if (articulations.includes('staccato')) {
                        modifiedDur *= 0.25;
                    }

                    if (ornaments.includes('grace')) {
                        const graceTime = Math.max(this.ctx ? this.ctx.currentTime : 0, time - 0.05);
                        playInst((pitch > 1 ? pitch - 1 : pitch), graceTime, modifiedVol * 0.7, 0.05);
                    }

                    const countTremolos = (arr: string[] | undefined) => arr ? arr.filter(a => a === 'tremolo').length : 0;
                    const tremoloCount = countTremolos(articulations) + countTremolos(ornaments);

                    if (tremoloCount > 0) {
                        const numHits = Math.pow(2, tremoloCount);
                        const tremoloStep = realDuration / numHits;

                        for (let k = 0; k < numHits; k++) {
                            const tTime = time + (k * tremoloStep);
                            const tVol = modifiedVol * 0.8;
                            playInst(pitch, tTime, tVol, tremoloStep);
                        }
                        return;
                    }

                    playInst(pitch, time, modifiedVol, modifiedDur);
                }
            });
        } finally {
            this.currentStepPolyphony = 0;
        }
    }

    private playTonalDrum(drumIndex: number, time: number, type: 'quints' | 'tonbass', customVol?: number) {
        if (!this.ctx) return;
        const gate = this.getInstGate(type === 'quints' ? 'tenor' : 'tonal bass');
        if (!gate.allowed) return;

        let vol = customVol !== undefined ? customVol : this.musicVolume;
        vol *= gate.gainMult;
        vol = Math.min(vol, 1.45);
        if (!Number.isFinite(vol) || vol <= 0.0005) return;

        const glitchTimeOffset = gate.isGlitching ? (Math.random() * 0.11 - 0.055) : this.isMessedUp ? (Math.random() * 0.08 - 0.04) : 0;
        const actualTime = Math.max(this.ctx.currentTime, time + glitchTimeOffset);
        
        if (type === 'quints') {
            const tenorType = this.drumTuning.tenor || 'MODERN_QUINTS';
            const pitchFactor = Math.pow(2, (this.drumTuning.tenorPitchOffset || 0) / 12);

            let freq = 280;
            let decay = 0.25;
            let sweepNoise = true;

            if (tenorType === 'SINGLE_CHEST_TENOR') {
                const chestNotes = [142, 154, 166, 178, 192];
                freq = chestNotes[(drumIndex - 1) % chestNotes.length] * pitchFactor;
                decay = 0.38;
                sweepNoise = false;
            } else if (tenorType === 'WAIST_TENORS') {
                const waistNotes = [120, 132, 144, 156, 168];
                freq = waistNotes[(drumIndex - 1) % waistNotes.length] * pitchFactor;
                decay = 0.42;
                sweepNoise = false;
            } else if (tenorType === 'CRANKED_SPOCK') {
                const spockNotes = [380, 430, 490, 560, 640];
                freq = spockNotes[(drumIndex - 1) % spockNotes.length] * pitchFactor;
                decay = 0.15;
                sweepNoise = true;
            } else {
                const pitches = [200, 240, 280, 320, 360, 420];
                freq = pitches[(drumIndex - 1) % pitches.length] * pitchFactor;
                decay = 0.24;
                sweepNoise = true;
            }

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = tenorType === 'SINGLE_CHEST_TENOR' ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq * (tenorType === 'SINGLE_CHEST_TENOR' ? 1.25 : 1.5), actualTime);
            osc.frequency.exponentialRampToValueAtTime(freq, actualTime + 0.045);

            gain.gain.setValueAtTime(vol * (tenorType === 'SINGLE_CHEST_TENOR' ? 1.15 : 1.0), actualTime);
            gain.gain.exponentialRampToValueAtTime(0.001, actualTime + decay);

            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + decay + 0.02);

            const whiteBuf = this.getWhiteNoiseBuffer();
            if (whiteBuf) {
                const dur = sweepNoise ? 0.07 : 0.04;
                const noise = this.ctx.createBufferSource();
                noise.buffer = whiteBuf;
                const filter = this.ctx.createBiquadFilter();
                filter.type = sweepNoise ? 'highpass' : 'bandpass';
                filter.frequency.value = sweepNoise ? 1200 : 700;
                const nGain = this.ctx.createGain();
                nGain.gain.setValueAtTime(vol * (sweepNoise ? 0.3 : 0.22), actualTime);
                nGain.gain.exponentialRampToValueAtTime(0.001, actualTime + (sweepNoise ? 0.08 : 0.04));
                noise.connect(filter);
                filter.connect(nGain);
                nGain.connect(this.masterGain || this.ctx.destination);
                noise.start(actualTime, Math.random() * 0.5, dur + 0.02);
                noise.stop(actualTime + dur + 0.02);
            }

        } else {
            // TONAL BASS
            const bassType = this.drumTuning.bass || 'TONAL_BASS';
            const pitchFactor = Math.pow(2, (this.drumTuning.bassPitchOffset || 0) / 12);

            let freq = 70;
            let decay = 0.35;

            if (bassType === 'DROP_BASS') {
                const subPitches = [40, 44, 48, 52, 58];
                freq = subPitches[(drumIndex - 1) % subPitches.length] * pitchFactor;
                decay = 0.85;
            } else if (bassType === 'PUNCHY_DCI') {
                const dciPitches = [60, 75, 95, 115, 140];
                freq = dciPitches[(drumIndex - 1) % dciPitches.length] * pitchFactor;
                decay = 0.18;
            } else if (bassType === 'OPEN_RESONANT') {
                const openPitches = [52, 64, 78, 95, 118];
                freq = openPitches[(drumIndex - 1) % openPitches.length] * pitchFactor;
                decay = 0.75;
            } else {
                const tonalPitches = [50, 65, 85, 110, 140];
                freq = tonalPitches[(drumIndex - 1) % tonalPitches.length] * pitchFactor;
                decay = 0.38;
            }

            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = bassType === 'DROP_BASS' ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq * 1.5, actualTime);
            osc.frequency.exponentialRampToValueAtTime(freq, actualTime + 0.04);

            gain.gain.setValueAtTime(vol * (bassType === 'DROP_BASS' ? 1.2 : 1.05), actualTime);
            gain.gain.exponentialRampToValueAtTime(0.001, actualTime + decay);

            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(actualTime);
            osc.stop(actualTime + decay + 0.02);
        }
    }

    public previewDrumSound(category: 'snare' | 'tenor' | 'bass', specificType?: string, hitVariant: number = 2) {
        this.init();
        if (!this.ctx) return;
        const prevFilter = this.applyRosterFilter;
        this.applyRosterFilter = false;
        const now = this.ctx.currentTime + 0.02;

        const prevTuning = { ...this.drumTuning };
        if (specificType) {
            if (category === 'snare') this.drumTuning.snare = specificType as any;
            if (category === 'tenor') this.drumTuning.tenor = specificType as any;
            if (category === 'bass') this.drumTuning.bass = specificType as any;
        }

        if (category === 'snare') {
            this.playSnare(now, this.sfxVolume * 1.25, hitVariant);
        } else if (category === 'tenor') {
            this.playTonalDrum(hitVariant || 1, now, 'quints', this.sfxVolume * 1.25);
        } else if (category === 'bass') {
            if (specificType === 'DROP_BASS' || (!specificType && this.drumTuning.bass === 'DROP_BASS')) {
                this.playKick(now, this.sfxVolume * 1.4);
            } else {
                this.playTonalDrum(hitVariant || 5, now, 'tonbass', this.sfxVolume * 1.35);
            }
        }

        if (specificType) {
            this.drumTuning = prevTuning;
        }
        this.applyRosterFilter = prevFilter;
    }

    public previewDrumlineGroove() {
        this.init();
        if (!this.ctx) return;
        const prevFilter = this.applyRosterFilter;
        this.applyRosterFilter = false;
        const now = this.ctx.currentTime + 0.05;
        const bpm = 126;
        const s = 60 / bpm / 4; // sixteenth note duration
        const vol = this.sfxVolume * 1.1;

        // Authentic 2-Bar (32 sixteenths) Drumline Cadence Groove with active tuning
        // Bar 1: Cadence Groove Intro
        // Basses:
        this.playKick(now + 0 * s, vol * 1.2);
        this.playTonalDrum(5, now + 0 * s, 'tonbass', vol * 1.1);
        this.playTonalDrum(4, now + 3 * s, 'tonbass', vol * 1.0);
        this.playTonalDrum(3, now + 6 * s, 'tonbass', vol * 1.0);
        this.playKick(now + 8 * s, vol * 1.2);
        this.playTonalDrum(2, now + 10 * s, 'tonbass', vol * 1.1);
        this.playTonalDrum(1, now + 12 * s, 'tonbass', vol * 1.2);
        this.playTonalDrum(5, now + 14 * s, 'tonbass', vol * 1.2);

        // Snares:
        this.playSnare(now + 0 * s, vol * 0.9, 1);
        this.playSnare(now + 2 * s, vol * 0.7, 1);
        this.playSnare(now + 4 * s, vol * 1.3, 2); // Rimshot on beat 2
        this.playSnare(now + 6 * s, vol * 0.7, 1);
        this.playSnare(now + 8 * s, vol * 0.8, 1);
        this.playSnare(now + 9 * s, vol * 0.8, 1);
        this.playSnare(now + 10 * s, vol * 0.8, 3); // Stick click
        this.playSnare(now + 12 * s, vol * 1.3, 2); // Rimshot on beat 4
        this.playSnare(now + 14 * s, vol * 0.9, 1);
        this.playSnare(now + 15 * s, vol * 0.9, 1);

        // Tenors (Quints / Chest Tenors):
        this.playTonalDrum(1, now + 2 * s, 'quints', vol * 0.9);
        this.playTonalDrum(2, now + 4 * s, 'quints', vol * 0.9);
        this.playTonalDrum(3, now + 6 * s, 'quints', vol * 1.0);
        this.playTonalDrum(4, now + 8 * s, 'quints', vol * 1.0);
        this.playTonalDrum(2, now + 11 * s, 'quints', vol * 1.1);
        this.playTonalDrum(1, now + 13 * s, 'quints', vol * 1.1);

        // Cymbals:
        this.playCymbals(now + 0 * s, vol * 0.7, 4);
        this.playCymbals(now + 4 * s, vol * 0.7, 4);
        this.playCymbals(now + 8 * s, vol * 0.7, 4);
        this.playCymbals(now + 12 * s, vol * 0.9, 2); // Choke

        // Bar 2: Hot Drumline Breakdown & Rimshot Hit
        const b2 = 16 * s;
        this.playKick(now + b2 + 0 * s, vol * 1.3);
        this.playTonalDrum(5, now + b2 + 0 * s, 'tonbass', vol * 1.3);
        this.playTonalDrum(4, now + b2 + 2 * s, 'tonbass', vol * 1.1);
        this.playTonalDrum(3, now + b2 + 4 * s, 'tonbass', vol * 1.1);
        this.playTonalDrum(2, now + b2 + 6 * s, 'tonbass', vol * 1.2);
        this.playTonalDrum(1, now + b2 + 8 * s, 'tonbass', vol * 1.3);

        // Tenor runs:
        this.playTonalDrum(1, now + b2 + 1 * s, 'quints', vol * 1.0);
        this.playTonalDrum(2, now + b2 + 3 * s, 'quints', vol * 1.0);
        this.playTonalDrum(3, now + b2 + 5 * s, 'quints', vol * 1.0);
        this.playTonalDrum(4, now + b2 + 7 * s, 'quints', vol * 1.1);
        this.playTonalDrum(1, now + b2 + 9 * s, 'quints', vol * 1.2);

        // Snare roll & unison punch:
        for (let i = 0; i < 4; i++) {
            this.playSnare(now + b2 + (8 + i * 1.5) * s, vol * 0.85, 1);
        }
        // Grand Final Hit at beat 4:
        const finalHit = now + b2 + 14 * s;
        this.playSnare(finalHit, vol * 1.4, 2); // Fat rimshot
        this.playKick(finalHit, vol * 1.4); // Bass drop / punch
        this.playTonalDrum(5, finalHit, 'tonbass', vol * 1.4);
        this.playTonalDrum(1, finalHit, 'quints', vol * 1.2);
        this.playCymbals(finalHit, vol * 1.1, 1); // Crash
        this.applyRosterFilter = prevFilter;
    }

    private nextStep() {
        const safeBpm = (Number.isFinite(this.currentBPM) && this.currentBPM > 0) ? this.currentBPM : 120;
        const bpm = this.isPartyMode ? safeBpm * 1.5 : safeBpm;
        const secondsPerBeat = 60.0 / bpm;
        this.nextNoteTime += 0.25 * secondsPerBeat; // 16th notes
        this.currentStep++;
        
        // Dynamic loop length based on longest track in current sequence
        const maxLen = this.currentSequence.reduce((max, t) => Math.max(max, t?.notes?.length || 0), 0);
        const seqLength = maxLen > 0 ? maxLen : 16;
        if (this.currentStep >= seqLength) {
            if (this.loopSequence) {
                this.currentStep = 0;
            } else {
                this.stopSequence(true);
            }
        }
    }

    private loopSequence: boolean = true;
    private onSequenceComplete: (() => void) | null = null;

    private rebuildTrackSectionCaches(sequence: SequencerTrack[]) {
        this.sequenceUpperWindTracks = sequence.filter(t => {
            const inst = (t?.instrument || '').toLowerCase();
            return (
                inst === 'melody' ||
                inst.includes('trumpet') ||
                inst.includes('flute') ||
                inst.includes('piccolo') ||
                inst.includes('clarinet') ||
                inst.includes('sax') ||
                inst.includes('trombone') ||
                inst.includes('bone') ||
                inst.includes('mello') ||
                inst.includes('horn') ||
                inst.includes('baritone') ||
                inst.includes('euph')
            );
        });
        this.sequenceBreakTracks = sequence.filter(t => {
            const inst = (t?.instrument || '').toLowerCase();
            return (
                inst === 'bass' ||
                inst.includes('tuba') ||
                inst.includes('sousa') ||
                inst.includes('snare') ||
                inst.includes('tenor') ||
                inst.includes('quint') ||
                inst.includes('quad') ||
                inst.includes('kick') ||
                inst.includes('bass drum') ||
                inst.includes('drop bass') ||
                inst.includes('tonal bass') ||
                inst.includes('cymbal') ||
                inst === 'hat'
            );
        });
    }

    public updateSequenceData(sequence: SequencerTrack[], bpm?: number, loop?: boolean) {
        if (!Array.isArray(sequence) || sequence.length === 0) return;
        this.currentSequence = sequence;
        this.rebuildTrackSectionCaches(sequence);
        if (bpm !== undefined && Number.isFinite(bpm) && bpm > 0) {
            this.currentBPM = bpm;
        }
        if (loop !== undefined) {
            this.loopSequence = loop;
        }
    }

    public startSequence(sequence: SequencerTrack[], bpm: number, loop: boolean = true, onComplete?: () => void, respectRoster: boolean = false, isBgmCaller: boolean = false) {
        this.init();
        if (!isBgmCaller) {
            this.stopMusicCycle(true);
            this.isBgmPausedForAudio = true;
            this.stopAudioUrl();
        }
        this.isMessedUp = false;
        if (this.isPlayingSequence) {
            this.stopSequence(false); // Reset without firing stale completion callback
        } else {
            this.onSequenceComplete = null;
        }
        if (!Array.isArray(sequence) || sequence.length === 0) {
            if (onComplete) onComplete();
            return;
        }
        
        this.applyRosterFilter = respectRoster;
        this.currentSequence = sequence;
        this.rebuildTrackSectionCaches(sequence);
        this.currentBPM = (Number.isFinite(bpm) && bpm > 0) ? bpm : 120;
        this.currentStep = 0;
        this.nextNoteTime = this.ctx ? this.ctx.currentTime + 0.09 : 0;
        this.isPlayingSequence = true;
        this.loopSequence = loop;
        this.onSequenceComplete = onComplete || null;
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().then(() => {
                if (this.isPlayingSequence && this.ctx && this.nextNoteTime < this.ctx.currentTime) {
                    this.nextNoteTime = this.ctx.currentTime + 0.09;
                }
            }).catch(() => {});
        }
        this.scheduler();
    }

    private trackHasNoteAt(track: SequencerTrack, stepIdx: number): boolean {
        const len = track?.notes?.length || 0;
        if (len === 0) return false;
        const n: any = track.notes[stepIdx % len];
        if (!n) return false;
        if (typeof n === 'number') return n > 0;
        if (typeof n === 'object') {
            if (Array.isArray(n.subEvents) && n.subEvents.length > 0) {
                return n.subEvents.some((ev: any) => ev && ev.p > 0);
            }
            return Boolean(n.pitch && n.pitch > 0);
        }
        return false;
    }

    public getSequencerSectionState(): {
        isPlaying: boolean;
        currentStep: number;
        seqLength: number;
        isTubaBreak: boolean;
        barIndex: number;
    } {
        const seqLength = this.currentSequence[0]?.notes?.length || 0;
        const step = this.currentStep || 0;
        const barIndex = Math.floor(step / 16);
        if (!this.isPlayingSequence || seqLength === 0) {
            return { isPlaying: false, currentStep: step, seqLength, isTubaBreak: false, barIndex };
        }

        const localStep = step % seqLength;
        let isTubaBreak = false;

        if (seqLength === 128 && localStep >= 32 && localStep < 64) {
            isTubaBreak = true;
        } else if (this.sequenceUpperWindTracks.length > 0) {
            let upperWindActive = false;
            let tubaOrBatteryActive = false;
            const start = Math.max(0, localStep - 5);
            const end = Math.min(seqLength - 1, localStep + 6);
            for (let s = start; s <= end; s++) {
                if (!upperWindActive) {
                    for (let i = 0; i < this.sequenceUpperWindTracks.length; i++) {
                        if (this.trackHasNoteAt(this.sequenceUpperWindTracks[i], s)) {
                            upperWindActive = true;
                            break;
                        }
                    }
                }
                if (!tubaOrBatteryActive) {
                    for (let i = 0; i < this.sequenceBreakTracks.length; i++) {
                        if (this.trackHasNoteAt(this.sequenceBreakTracks[i], s)) {
                            tubaOrBatteryActive = true;
                            break;
                        }
                    }
                }
                if (upperWindActive && tubaOrBatteryActive) break;
            }
            if (!upperWindActive && tubaOrBatteryActive) {
                isTubaBreak = true;
            }
        } else if (this.sequenceBreakTracks.length > 0) {
            isTubaBreak = (barIndex % 4) === 1;
        }

        return {
            isPlaying: this.isPlayingSequence,
            currentStep: step,
            seqLength,
            isTubaBreak,
            barIndex
        };
    }

    public stopSequence(triggerCallback: boolean = false) {
        this.isPlayingSequence = false;
        this.isMessedUp = false;
        this.sequenceUpperWindTracks = [];
        this.sequenceBreakTracks = [];
        if (this.timerID) {
            clearTimeout(this.timerID);
            this.timerID = null;
        }
        const cb = this.onSequenceComplete;
        this.onSequenceComplete = null;
        if (triggerCallback && cb) {
            cb();
        }
    }

    public stopAudioUrl() {
        if (this.currentAudioNode) {
            this.currentAudioNode.pause();
            this.currentAudioNode.currentTime = 0;
            this.currentAudioNode = null;
        }
    }

    public playEventTrack(sequenceData: SequencerTrack[], bpm: number, respectRoster: boolean = true) {
        // Stops background music temporarily for live event performance; honors active band roster unless disabled (e.g. opponent playback)
        this.disableMassBandMix();
        this.stopMusicCycle(false);
        this.startSequence(sequenceData, bpm, true, undefined, respectRoster);
    }

    public startMassBandSequence(sequenceData: SequencerTrack[], bpm: number, loop: boolean = true) {
        // Preserves live Mass Band stem mix and plays without single-player roster fallback filtering
        this.stopMusicCycle(false);
        this.massBandActive = true;
        this.startSequence(sequenceData, bpm, loop, undefined, false);
    }

    // --- BACKGROUND MUSIC & BAND RADIO SYSTEM ---
    private isBgmPausedForAudio = false;
    private radioModeActive = false;
    private radioPlaybackToken = 0;
    private speechSessionToken = 0;

    public setRadioMode(active: boolean) {
        this.radioModeActive = active;
    }

    public isRadioMode(): boolean {
        return this.radioModeActive;
    }

    public playRadioTuneJingle() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        // Brief analog FM tuner sweep + warm broadcast chime
        const freqs = [523.25, 659.25, 783.99, 1046.5];
        freqs.forEach((f, idx) => {
            const osc = this.ctx!.createOscillator();
            const g = this.ctx!.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(f, t + idx * 0.055);
            g.gain.setValueAtTime(0, t + idx * 0.055);
            g.gain.linearRampToValueAtTime(this.sfxVolume * 0.3, t + idx * 0.055 + 0.015);
            g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.22);
            osc.connect(g);
            g.connect(this.masterGain || this.ctx!.destination);
            osc.start(t + idx * 0.055);
            osc.stop(t + idx * 0.055 + 0.24);
        });
    }

    private speechLineTimeout: any = null;
    private currentStationId: string = 'FM_98_7';

    public setCurrentStation(stationId: string) {
        this.currentStationId = stationId;
    }

    public speakText(text: string, onEnded?: () => void) {
        this.speakMultiVoiceDialogue(text, onEnded);
    }

    public speakMultiVoiceDialogue(text: string, onEnded?: () => void) {
        const mySpeechToken = ++this.speechSessionToken;
        const rawLines = (text || '').split('\n').map(l => l.trim()).filter(l => l.length > 0);
        if (rawLines.length === 0) {
            if (onEnded) onEnded();
            return;
        }

        if (!('speechSynthesis' in window)) {
            this.speechLineTimeout = setTimeout(() => {
                if (this.speechSessionToken === mySpeechToken && onEnded) onEnded();
            }, 16000);
            return;
        }
        try {
            window.speechSynthesis.cancel();
            if (this.speechLineTimeout) {
                clearTimeout(this.speechLineTimeout);
                this.speechLineTimeout = null;
            }

            let lineIdx = 0;
            let errorCount = 0;
            const startedAt = Date.now();

            const finishSpeech = () => {
                if (this.speechSessionToken !== mySpeechToken) return;
                if (onEnded) onEnded();
            };

            const speakNextLine = () => {
                if (this.speechSessionToken !== mySpeechToken) return;
                if (lineIdx >= rawLines.length) {
                    const elapsed = Date.now() - startedAt;
                    // If TTS errored through all lines rapidly without speaking (e.g. muted/autoplay blocked), hold the instrumental groove cleanly before advancing
                    if (errorCount >= rawLines.length && elapsed < 1500) {
                        this.speechLineTimeout = setTimeout(finishSpeech, 16000);
                    } else {
                        finishSpeech();
                    }
                    return;
                }

                const line = rawLines[lineIdx];
                lineIdx++;

                const utterance = new SpeechSynthesisUtterance();
                const upper = line.toUpperCase();
                let cleanText = line;

                // Character voice modulation: distinct pitches & rates for hosts, coaches, callers, students
                if (upper.startsWith('HOST DJ MECCA:') || upper.startsWith('DJ MECCA:')) {
                    utterance.rate = 1.05;
                    utterance.pitch = 1.0;
                    cleanText = line.replace(/^(HOST\s+)?DJ\s+MECCA:\s*/i, '');
                } else if (upper.startsWith('COACH HAYES:')) {
                    utterance.rate = 0.92;
                    utterance.pitch = 0.78; // Deep, gritty, authoritative coach
                    cleanText = line.replace(/^COACH\s+HAYES:\s*/i, '');
                } else if (upper.startsWith('CALLER MARCUS:') || upper.startsWith('CALLER:')) {
                    utterance.rate = 1.12;
                    utterance.pitch = 1.24; // Excited student caller
                    cleanText = line.replace(/^CALLER(\s+\w+)?:\s*/i, '');
                } else if (upper.startsWith('TASHA BELL:') || upper.startsWith('STUDENT MAYA:') || upper.startsWith('STUDENT:')) {
                    utterance.rate = 1.03;
                    utterance.pitch = 1.18; // College co-host / student
                    cleanText = line.replace(/^(TASHA\s+BELL|STUDENT\s+\w+|STUDENT):\s*/i, '');
                } else if (upper.startsWith('SPORTS DESK:') || upper.startsWith('NEWS:')) {
                    utterance.rate = 1.10;
                    utterance.pitch = 1.02; // Fast sports flash delivery
                    cleanText = line.replace(/^(SPORTS\s+DESK|NEWS):\s*/i, '');
                } else {
                    // Song lyrics: rap or singing cadence
                    utterance.rate = 1.06;
                    utterance.pitch = 0.96;
                }

                utterance.text = cleanText;
                utterance.volume = 1.0;

                utterance.onend = () => {
                    if (this.speechSessionToken !== mySpeechToken) return;
                    // Natural conversational breathing pause between lines
                    this.speechLineTimeout = setTimeout(() => {
                        speakNextLine();
                    }, 320);
                };

                utterance.onerror = () => {
                    if (this.speechSessionToken !== mySpeechToken) return;
                    errorCount++;
                    // If TTS keeps failing immediately (before user gesture / headless browser), let the beat ride instead of machine-gun skipping tracks
                    if (errorCount >= 2 && Date.now() - startedAt < 1200) {
                        this.speechLineTimeout = setTimeout(finishSpeech, 16000);
                        return;
                    }
                    this.speechLineTimeout = setTimeout(() => {
                        speakNextLine();
                    }, 180);
                };

                window.speechSynthesis.speak(utterance);
            };

            speakNextLine();
        } catch (e) {
            console.warn('Speech error:', e);
            this.speechLineTimeout = setTimeout(() => {
                if (this.speechSessionToken === mySpeechToken && onEnded) onEnded();
            }, 16000);
        }
    }

    public stopSpeech() {
        this.speechSessionToken++;
        if (this.speechLineTimeout) {
            clearTimeout(this.speechLineTimeout);
            this.speechLineTimeout = null;
        }
        if ('speechSynthesis' in window) {
            try {
                window.speechSynthesis.cancel();
            } catch (e) {}
        }
    }

    public playRadioTrack(sequenceData?: SequencerTrack[], bpm: number = 120, audioUrl?: string, onEnded?: () => void, lyrics?: string, isCampusWave: boolean = false) {
        this.init();
        this.disableMassBandMix();
        const myRadioToken = ++this.radioPlaybackToken;
        this.isMessedUp = false;
        this.radioModeActive = true;
        this.isBgmPausedForAudio = false;
        this.stopMusicCycle(true);
        this.stopAudioUrl();
        this.stopSpeech();

        let didComplete = false;
        const safeOnEnded = () => {
            if (didComplete || !this.radioModeActive || this.radioPlaybackToken !== myRadioToken) return;
            didComplete = true;
            if (onEnded) onEnded();
        };

        const onCampusRadio = isCampusWave || this.currentStationId === 'FM_106_5';

        if (audioUrl && audioUrl.trim() !== '') {
            try {
                const audio = new Audio(audioUrl);
                this.currentAudioNode = audio;
                audio.volume = Math.max(0, Math.min(1, this.musicVolume));
                audio.play().then(() => {
                    audio.onended = () => {
                        if (this.currentAudioNode === audio) this.currentAudioNode = null;
                        safeOnEnded();
                    };
                }).catch(() => {
                    if (this.currentAudioNode === audio) this.currentAudioNode = null;
                    if (sequenceData && sequenceData.length > 0) {
                        this.startSequence(sequenceData, bpm, false, safeOnEnded, false);
                    } else {
                        safeOnEnded();
                    }
                });
                return;
            } catch (e) {
                this.currentAudioNode = null;
            }
        }

        // If track has sequence data (Hip-Hop/R&B beat or Lo-Fi podcast bed)
        if (sequenceData && sequenceData.length > 0) {
            const hasLyrics = Boolean(lyrics && lyrics.trim() !== '');
            // For Campus Wave with lyrics/dialogue, loop the beat continuously while dialogue plays; otherwise let sequence complete naturally
            const shouldLoop = onCampusRadio && hasLyrics;
            this.startSequence(sequenceData, bpm, shouldLoop, shouldLoop ? undefined : safeOnEnded, false);
        } else if (!onCampusRadio) {
            const fallback = this.playlist[this.currentTrackIndex % this.playlist.length];
            this.startSequence(fallback.seq, fallback.bpm, false, safeOnEnded, false);
        }

        // Simultaneously trigger voice audio (dialogue/lyrics) over the beat
        if (lyrics && lyrics.trim() !== '') {
            this.speakMultiVoiceDialogue(lyrics, safeOnEnded);
        }
    }

    public stopRadio(resumeMenuBgm: boolean = false) {
        this.radioPlaybackToken++;
        this.radioModeActive = false;
        this.isMessedUp = false;
        this.stopSpeech();
        this.stopSequence(false);
        this.stopAudioUrl();
        if (resumeMenuBgm) {
            this.isBgmPausedForAudio = false;
            // Only resume marching band BGM if not locked into campus radio station
            if (this.currentStationId !== 'FM_106_5') {
                this.startMusicCycle();
            }
        }
    }

    public playBGM(theme?: string) {
        this.isMessedUp = false;
        this.disableMassBandMix();
        if (this.isBgmPausedForAudio || this.radioModeActive) return;
        this.startMusicCycle();
    }

    public startMusicCycle() {
        if (this.isMusicPlaying || this.isBgmPausedForAudio || this.radioModeActive || this.isPlayingSequence) return;
        this.disableMassBandMix();
        this.isMusicPlaying = true;
        this.playNextTrack();
    }

    public stopMusicCycle(fullyStop: boolean = true) {
        if (this.playlistTimer) {
            clearTimeout(this.playlistTimer);
            this.playlistTimer = null;
        }
        this.stopSequence(false);
        if (fullyStop) {
            this.isMusicPlaying = false;
        }
    }

    public pauseBGMForPlayback() {
        this.isBgmPausedForAudio = true;
        this.stopMusicCycle(true);
        if (this.currentAudioNode) {
            this.currentAudioNode.pause();
            this.currentAudioNode = null;
        }
    }

    public resumeBGMAfterPlayback() {
        this.isBgmPausedForAudio = false;
        if (this.radioModeActive) {
            queueMicrotask(() => {
                if (this.radioModeActive && !this.isBgmPausedForAudio) {
                    window.dispatchEvent(new CustomEvent('mf-radio-command', { detail: { action: 'RESUME_AFTER_EVENT' } }));
                }
            });
            return;
        }
        this.startMusicCycle();
    }

    public playAudioUrl(url: string, onEnded?: () => void) {
        this.pauseBGMForPlayback();
        if (!url || url.trim() === '') {
            this.resumeBGMAfterPlayback();
            if (onEnded) onEnded();
            return;
        }
        try {
            if (this.currentAudioNode) {
                this.currentAudioNode.pause();
                this.currentAudioNode = null;
            }
            const audio = new Audio(url);
            this.currentAudioNode = audio;
            audio.volume = this.musicVolume;
            audio.play().then(() => {
                audio.onended = () => {
                    this.currentAudioNode = null;
                    this.resumeBGMAfterPlayback();
                    if (onEnded) onEnded();
                };
            }).catch(err => {
                console.warn("Audio playback failed", err);
                this.currentAudioNode = null;
                this.resumeBGMAfterPlayback();
                if (onEnded) onEnded();
            });
        } catch (e) {
            console.error("Failed to play audio url", e);
            this.currentAudioNode = null;
            this.resumeBGMAfterPlayback();
            if (onEnded) onEnded();
        }
    }

    public stopCustomAudio(resumeBgm: boolean = false) {
        if (this.currentAudioNode) {
            this.currentAudioNode.pause();
            this.currentAudioNode = null;
        }
        if (resumeBgm) {
            this.resumeBGMAfterPlayback();
        }
    }

    private playNextTrack() {
        if (!this.isMusicPlaying || this.radioModeActive) return;

        const track = this.playlist[this.currentTrackIndex];
        // Background soundtrack always plays full band ensemble (tuba, drums, brass)
        this.startSequence(track.seq, track.bpm, true, undefined, false, true);

        // Schedule next track
        this.playlistTimer = setTimeout(() => {
            this.currentTrackIndex = (this.currentTrackIndex + 1) % this.playlist.length;
            this.playNextTrack();
        }, track.duration);
    }

    // --- AMBIENCE & SFX ---

    public startCrowdAmbience() {
        this.init();
        if (!this.ctx || this.crowdNode) return;
        try {
            const bufferSize = 2 * this.ctx.sampleRate;
            const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const output = noiseBuffer.getChannelData(0);
            let lastOut = 0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                output[i] = (lastOut + (0.02 * white)) / 1.02;
                lastOut = output[i];
                output[i] *= 3.5; 
            }
            this.crowdNode = this.ctx.createBufferSource();
            this.crowdNode.buffer = noiseBuffer;
            this.crowdNode.loop = true;
            this.crowdGain = this.ctx.createGain();
            this.crowdGain.gain.value = this.sfxVolume * 0.15; 
            
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 600;

            this.crowdNode.connect(filter);
            filter.connect(this.crowdGain);
            this.crowdGain.connect(this.masterGain || this.ctx.destination);
            this.crowdNode.start();
        } catch(e) {}
    }

    public stopCrowdAmbience() {
        if (this.crowdNode) {
            try { this.crowdNode.stop(); } catch(e){}
            this.crowdNode = null;
        }
    }

    public playButtonSound() {
        this.init();
        if (!this.ctx) return;
        
        // High, short blip for UI feedback
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.05);
        
        gain.gain.setValueAtTime(this.sfxVolume * 0.5, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);
        
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.05);
    }

    public playClick() { this.playTone(800, 'sine', 0.1); }
    public playSuccess() { this.playNote(72, this.ctx?.currentTime || 0); this.playNote(76, (this.ctx?.currentTime || 0) + 0.1); }
    public playRecordScratch() {
        if (!this.ctx) return;
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sawtooth';
        // Start high, drop rapidly
        osc.frequency.setValueAtTime(800, time);
        osc.frequency.exponentialRampToValueAtTime(50, time + 0.3);
        
        gain.gain.setValueAtTime(this.sfxVolume, time);
        gain.gain.linearRampToValueAtTime(0, time + 0.3);
        
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(time);
        osc.stop(time + 0.3);
    }

    public playError() { this.playTone(150, 'sawtooth', 0.3); }
    public playBuzzer() { this.playTone(130, 'sawtooth', 0.35); }
    public playDrumHit() { this.playSnare(this.ctx?.currentTime || 0); } // Use new snare for impact
    
    public playWhistle(time?: number) {
        this.init();
        if (!this.ctx) return;
        const startTime = time ?? this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(3000, startTime);
        osc.frequency.linearRampToValueAtTime(3500, startTime + 0.1);
        gain.gain.setValueAtTime(this.sfxVolume * 0.5, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.5);
    }

    public playAirhorn() {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(400, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.8);
        gain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.8);
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.8);
    }

    public playOrchestraHit() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        // Stack of saws
        [220, 330, 440, 554, 660].forEach((f, i) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, t);
            gain.gain.setValueAtTime(this.sfxVolume * 0.2, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx!.destination);
            osc.start(t);
            osc.stop(t + 0.4);
        });
        this.playKick(t);
        this.playSnare(t);
    }

    public playDirectorWhistle() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        // Fast dual blast typical of HBCU drum major / director whistle
        [0, 0.18].forEach((offset, idx) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(idx === 0 ? 3200 : 3600, t + offset);
            osc.frequency.linearRampToValueAtTime(idx === 0 ? 3400 : 3800, t + offset + 0.12);
            gain.gain.setValueAtTime(this.sfxVolume * 0.7, t + offset);
            gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.15);
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx!.destination);
            osc.start(t + offset);
            osc.stop(t + offset + 0.15);
        });
    }

    public playCrowdCheer() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const duration = 2.4;
        
        // Multi-frequency noise buffer for roaring crowd applause
        const pinkBuf = this.getPinkNoiseBuffer();
        if (!pinkBuf) return;

        const whiteNoise = this.ctx.createBufferSource();
        whiteNoise.buffer = pinkBuf;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.linearRampToValueAtTime(1400, t + 0.8);
        filter.frequency.linearRampToValueAtTime(900, t + duration);
        filter.Q.setValueAtTime(1.2, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.9, t + 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        whiteNoise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);

        whiteNoise.start(t);
        whiteNoise.stop(t + duration);

        // Add distant horns cheering
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
            const horn = this.ctx!.createOscillator();
            const hornGain = this.ctx!.createGain();
            horn.type = 'sawtooth';
            horn.frequency.setValueAtTime(freq, t + 0.1 + idx * 0.05);
            hornGain.gain.setValueAtTime(0.001, t + 0.1 + idx * 0.05);
            hornGain.gain.linearRampToValueAtTime(this.sfxVolume * 0.25, t + 0.3);
            hornGain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
            horn.connect(hornGain);
            hornGain.connect(this.masterGain || this.ctx!.destination);
            horn.start(t + 0.1 + idx * 0.05);
            horn.stop(t + 1.2);
        });
    }

    public playCrowdBoo() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const duration = 1.8;

        // Low groan downward oscillator stack
        [160, 185, 220].forEach((baseFreq) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(baseFreq, t);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, t + duration);

            gain.gain.setValueAtTime(0.001, t);
            gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.45, t + 0.2);
            gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

            const filter = this.ctx!.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(450, t);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain || this.ctx!.destination);

            osc.start(t);
            osc.stop(t + duration);
        });
    }

    public playTrophyFanfare() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        // Regal brass fanfare: C4, E4, G4, C5, with a big sustained chord
        const notes = [
            { note: 261.63, time: 0, dur: 0.15 },
            { note: 329.63, time: 0.14, dur: 0.15 },
            { note: 392.00, time: 0.28, dur: 0.15 },
            { note: 523.25, time: 0.42, dur: 0.7 }
        ];

        notes.forEach(({ note, time, dur }) => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(note, t + time);
            gain.gain.setValueAtTime(this.sfxVolume * 0.6, t + time);
            gain.gain.exponentialRampToValueAtTime(0.001, t + time + dur);

            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx!.destination);
            osc.start(t + time);
            osc.stop(t + time + dur);
        });
    }

    public playTone(freq: number, type: OscillatorType, duration: number) {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    // Visceral Sub-Bass Transient Punch (True speaker rattle for bass drops, perfect hits, and pedal tones)
    public playSubBassPunch(intensity: number = 1.0) {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const dur = 0.35 * Math.max(0.5, intensity);
        const gainVal = Math.min(1.0, this.sfxVolume * 1.35 * intensity);

        // Sub-oscillator: 55Hz pitch drop to 32Hz
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        const subFilter = this.ctx.createBiquadFilter();

        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(62, t);
        subOsc.frequency.exponentialRampToValueAtTime(32, t + 0.12);

        subFilter.type = 'lowpass';
        subFilter.frequency.setValueAtTime(140, t);
        subFilter.Q.setValueAtTime(2.5, t);

        subGain.gain.setValueAtTime(gainVal, t);
        subGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

        subOsc.connect(subFilter);
        subFilter.connect(subGain);
        subGain.connect(this.masterGain || this.ctx.destination);

        subOsc.start(t);
        subOsc.stop(t + dur + 0.05);

        // Transient punch click on attack for physical slap
        const clickOsc = this.ctx.createOscillator();
        const clickGain = this.ctx.createGain();
        clickOsc.type = 'triangle';
        clickOsc.frequency.setValueAtTime(180, t);
        clickOsc.frequency.exponentialRampToValueAtTime(40, t + 0.02);
        clickGain.gain.setValueAtTime(gainVal * 0.7, t);
        clickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
        clickOsc.connect(clickGain);
        clickGain.connect(this.masterGain || this.ctx.destination);
        clickOsc.start(t);
        clickOsc.stop(t + 0.03);
    }

    // Dynamic Crowd Roar Swell: Scaled to player combo streak (10x, 25x, 50x, 100x)
    public playCrowdRoarSwell(comboStreak: number = 10) {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        const level = comboStreak >= 100 ? 4 : comboStreak >= 50 ? 3 : comboStreak >= 25 ? 2 : 1;
        const duration = 1.2 + level * 0.35;
        const vol = Math.min(0.95, this.sfxVolume * (0.4 + level * 0.16));

        // Procedural Pink-ish Noise Burst for stadium roar
        const pinkBuf = this.getPinkNoiseBuffer();
        if (!pinkBuf) return;

        const noiseNode = this.ctx.createBufferSource();
        noiseNode.buffer = pinkBuf;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        const startFreq = 650 + level * 120;
        const peakFreq = 1100 + level * 250;
        filter.frequency.setValueAtTime(startFreq, t);
        filter.frequency.linearRampToValueAtTime(peakFreq, t + 0.4);
        filter.frequency.exponentialRampToValueAtTime(700, t + duration);
        filter.Q.setValueAtTime(1.4, t);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.01, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        noiseNode.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);

        noiseNode.start(t);
        noiseNode.stop(t + duration);

        // For high combos (>= 25), add stadium whistle & horn cheer stabs
        if (level >= 2) {
            const cheerFrequencies = [523.25, 659.25, 783.99, 1046.50];
            cheerFrequencies.slice(0, level + 1).forEach((freq, idx) => {
                const horn = this.ctx!.createOscillator();
                const hornGain = this.ctx!.createGain();
                horn.type = 'sawtooth';
                horn.frequency.setValueAtTime(freq, t + 0.08 + idx * 0.04);
                hornGain.gain.setValueAtTime(0, t + 0.08 + idx * 0.04);
                hornGain.gain.linearRampToValueAtTime(vol * 0.35, t + 0.18 + idx * 0.04);
                hornGain.gain.exponentialRampToValueAtTime(0.001, t + 0.7 + idx * 0.04);
                horn.connect(hornGain);
                hornGain.connect(this.masterGain || this.ctx!.destination);
                horn.start(t + 0.08 + idx * 0.04);
                horn.stop(t + 0.75 + idx * 0.04);
            });
        }
    }

    // Signature Marching Band Stand Battle Cutoff Chime (DM Whistle Cut + Dissonant Brass Stab + Sub-Bass Slam)
    public playBattleCutoffChime() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        
        // 1. Sharp Drum Major Whistle Blast
        const whistle = this.ctx.createOscillator();
        const whistleGain = this.ctx.createGain();
        whistle.type = 'sine';
        whistle.frequency.setValueAtTime(2800, t);
        whistle.frequency.exponentialRampToValueAtTime(3200, t + 0.08);
        whistle.frequency.setValueAtTime(2950, t + 0.15);
        whistleGain.gain.setValueAtTime(0, t);
        whistleGain.gain.linearRampToValueAtTime(this.sfxVolume * 0.9, t + 0.02);
        whistleGain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        whistle.connect(whistleGain);
        whistleGain.connect(this.masterGain || this.ctx.destination);
        whistle.start(t);
        whistle.stop(t + 0.5);

        // 2. Brass Cutoff Screech / Staccato Power Chord (F - Ab - B - D diminished power cutoff)
        [349.23, 415.30, 493.88, 587.33].forEach(freq => {
            const osc = this.ctx!.createOscillator();
            const gain = this.ctx!.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, t + 0.05);
            gain.gain.setValueAtTime(0, t + 0.05);
            gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.65, t + 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35); // Sharp choke
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx!.destination);
            osc.start(t + 0.05);
            osc.stop(t + 0.4);
        });

        // 3. Sub-bass slam on cutoff
        this.playSubBassPunch(1.3);
    }

    public playDefenseChant() {
        this.init();
        if (!this.ctx) return;
        const t = this.ctx.currentTime;
        this.playSnare(t);
        this.playSnare(t + 0.25);
        this.playKick(t + 0.5); 
        this.playKick(t + 0.75);
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, t + 1.0); 
        osc.frequency.exponentialRampToValueAtTime(80, t + 1.3); 
        
        gain.gain.setValueAtTime(0, t + 1.0);
        gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.5, t + 1.05);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 1.5);
        
        osc.connect(gain);
        gain.connect(this.masterGain || this.ctx.destination);
        osc.start(t + 1.0);
        osc.stop(t + 1.5);

        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(90, t + 1.5); 
        osc2.frequency.exponentialRampToValueAtTime(70, t + 2.0);
        
        gain2.gain.setValueAtTime(0, t + 1.5);
        gain2.gain.linearRampToValueAtTime(this.sfxVolume * 0.5, t + 1.55);
        gain2.gain.exponentialRampToValueAtTime(0.01, t + 2.0);
        
        osc2.connect(gain2);
        gain2.connect(this.masterGain || this.ctx.destination);
        osc2.start(t + 1.5);
        osc2.stop(t + 2.0);
    }

    // --- PROCEDURAL CALLOUT METHODS ---
    public playCallout(type: 'trumpet' | 'tuba' | 'full' | 'drumline' | 'snare') {
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime + 0.05;

        switch (type) {
            case 'trumpet':
                this.playTrumpetCalloutLive(now);
                break;
            case 'tuba':
                this.playTubaCalloutLive(now);
                break;
            case 'full':
                this.playFullBandCalloutLive(now);
                break;
            case 'drumline':
                this.playDrumlineCalloutLive(now);
                break;
            case 'snare':
                this.playSnareCalloutLive(now);
                break;
        }
    }

    // 🎺 Screaming solo lead trumpet fanfare callout
    public playTrumpetCalloutLive(time: number) {
        if (!this.ctx) return;
        const vol = this.sfxVolume * 1.2;
        // Fast trumpet fanfare lick: D5 (74) -> F5 (77) -> G5 (79) -> High C6 (84) -> Screaming High Eb6 (87)
        const notes = [
            { pitch: 74, offset: 0.0, dur: 0.12 },
            { pitch: 77, offset: 0.12, dur: 0.12 },
            { pitch: 79, offset: 0.24, dur: 0.14 },
            { pitch: 84, offset: 0.38, dur: 0.18 },
            { pitch: 87, offset: 0.56, dur: 0.65 } // Sustained screamer
        ];

        notes.forEach(n => {
            this.playNote(n.pitch, time + n.offset, 'sawtooth', vol, 0, n.dur, 'trumpet');
        });

        // Backing snare rimshot punch on the final screamer note
        this.playSnare(time + 0.56, vol * 0.9, 2);
        this.playCymbals(time + 0.56, vol * 0.7, 1);
    }

    // 📯 Thunderous sousaphone / tuba break solo callout
    public playTubaCalloutLive(time: number) {
        if (!this.ctx) return;
        const vol = this.sfxVolume * 1.35;
        // Dirty syncopated sousaphone break riff:
        // F1 (29) -> Bb1 (34) -> C2 (36) -> Db2 (37) -> D2 (38) -> High Bb2 (46) bark -> sub-blast Low Bb1 (34)
        const riffs = [
            { pitch: 29, offset: 0.0, dur: 0.14 },
            { pitch: 34, offset: 0.14, dur: 0.14 },
            { pitch: 36, offset: 0.28, dur: 0.14 },
            { pitch: 37, offset: 0.42, dur: 0.12 },
            { pitch: 38, offset: 0.54, dur: 0.14 },
            { pitch: 46, offset: 0.68, dur: 0.22 }, // High bark
            { pitch: 34, offset: 0.92, dur: 0.55 }  // Sub-boom drop
        ];

        riffs.forEach(r => {
            this.playTubaNote(r.pitch, time + r.offset, vol, r.dur);
        });

        // Syncopated rim clicks backing the tuba
        this.playSnare(time + 0.28, vol * 0.6, 3);
        this.playSnare(time + 0.68, vol * 0.8, 2);
        this.playKick(time + 0.92, vol * 1.2);
    }

    // 🎷 Massive full band stadium chord blast callout
    public playFullBandCalloutLive(time: number) {
        if (!this.ctx) return;
        const vol = this.sfxVolume;

        // Roll-off prep: 4 fast snare roll hits
        for (let i = 0; i < 4; i++) {
            this.playSnare(time + (i * 0.08), vol * 0.7, 1);
        }

        const blastTime = time + 0.38;
        // Massive stacked stadium power chord
        const chordPitches = [34, 46, 53, 58, 62, 65, 70, 77, 82];
        chordPitches.forEach(pitch => {
            if (pitch <= 46) {
                this.playTubaNote(pitch, blastTime, vol * 1.2, 0.75);
            } else {
                this.playNote(pitch, blastTime, 'sawtooth', vol * 0.8, 0, 0.75, 'trumpet');
            }
        });

        // Full battery crash
        this.playKick(blastTime, vol * 1.3);
        this.playSnare(blastTime, vol * 1.1, 2);
        this.playCymbals(blastTime, vol * 1.0, 1);
        this.playTonalDrum(1, blastTime, 'quints', vol * 0.9);
        this.playTonalDrum(5, blastTime, 'tonbass', vol * 1.2);
    }

    // 🥁 Complete drumline battery showcase callout
    public playDrumlineCalloutLive(time: number) {
        if (!this.ctx) return;
        const vol = this.sfxVolume * 1.1;

        // 1. Center snare buzz & flam
        this.playSnare(time + 0.0, vol * 0.8, 1);
        this.playSnare(time + 0.06, vol * 0.9, 1);
        this.playSnare(time + 0.12, vol * 1.0, 2); // Rimshot!

        // 2. Quints melodic sweep around 5 drums
        const quintHits = [1, 2, 3, 4, 5];
        quintHits.forEach((drum, idx) => {
            this.playTonalDrum(drum, time + 0.22 + (idx * 0.07), 'quints', vol);
        });

        // 3. Tonal bass split run cascading down
        const bassSplits = [1, 2, 3, 4, 5];
        bassSplits.forEach((bass, idx) => {
            this.playTonalDrum(bass, time + 0.60 + (idx * 0.08), 'tonbass', vol * 1.2);
        });

        // 4. Full battery unison rimshot crunch & cymbal choke!
        const hitTime = time + 1.05;
        this.playSnare(hitTime, vol * 1.3, 2);
        this.playKick(hitTime, vol * 1.2);
        this.playTonalDrum(1, hitTime, 'tonbass', vol * 1.2);
        this.playCymbals(hitTime, vol * 1.1, 2); // Choke!
    }

    // 🥢 Solo center snare chops callout
    public playSnareCalloutLive(time: number) {
        if (!this.ctx) return;
        const vol = this.sfxVolume * 1.1;

        // Double stroke roll flurry into stick click and rimshot accents
        const snareHits = [
            { off: 0.0, type: 1, v: 0.7 },
            { off: 0.05, type: 1, v: 0.7 },
            { off: 0.10, type: 1, v: 0.8 },
            { off: 0.15, type: 1, v: 0.8 },
            { off: 0.22, type: 3, v: 0.9 }, // Stick click!
            { off: 0.30, type: 1, v: 0.85 },
            { off: 0.35, type: 1, v: 0.85 },
            { off: 0.40, type: 2, v: 1.1 }, // Rimshot!
            { off: 0.50, type: 1, v: 0.8 },
            { off: 0.55, type: 1, v: 0.8 },
            { off: 0.62, type: 2, v: 1.3 }  // Final heavy rimshot crunch!
        ];

        snareHits.forEach(h => {
            this.playSnare(time + h.off, vol * h.v, h.type);
        });
        this.playCymbals(time + 0.62, vol * 0.8, 2);
    }
}

export const soundManager = new SoundManager();
