import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { WebSocket } from 'ws';

import { InstrumentType } from '../types';
import { soundManager } from '../services/soundManager';
import {
  MassBandServerMessage,
  computeMassBandMixFromPlayers,
  getEnsembleSectionGain,
  getMassBandSectionGain,
  getTrackFullDurationSec,
  mapTrackInstrumentToMassBandSection,
} from '../services/massBandTypes';
import { setupMassBandServer } from '../server/massBandServer';

describe('Ghost-Section Audio Filtering & Loudness Scaling', () => {
  it('silences every empty section when roster only has one Bass Drum player', () => {
    soundManager.disableMassBandMix();
    soundManager.setRosterMembers([
      { id: 'bd-1', name: 'Solo Thump', instrument: InstrumentType.BASS },
    ]);
    soundManager.startSequence([{ instrument: 'TRUMPET', notes: [] }], 120, true, undefined, true);

    assert.equal(soundManager.getInstGate('bass drum').allowed, true);
    assert.equal(soundManager.getInstGate('kick').allowed, true);
    assert.equal(soundManager.getInstGate('tonal bass').allowed, true);

    for (const emptyInst of [
      'snare',
      'tenor',
      'quints',
      'cymbals',
      'trumpet',
      'mellophone',
      'trombone',
      'tuba',
      'flute',
      'clarinet',
      'sax',
      'whistle',
      'mace',
      'mystery_synth',
    ]) {
      const gate = soundManager.getInstGate(emptyInst);
      assert.equal(gate.allowed, false, `Expected ${emptyInst} to be silent when empty`);
      assert.equal(gate.gainMult, 0);
    }

    soundManager.stopSequence(false);
  });

  it('scales section loudness noticeably with larger headcounts', () => {
    assert.equal(getEnsembleSectionGain(0), 0);
    assert.equal(getEnsembleSectionGain(1), 1.0);
    assert.ok(getEnsembleSectionGain(4) > getEnsembleSectionGain(2));
    assert.ok(getEnsembleSectionGain(8) > getEnsembleSectionGain(4));

    assert.equal(getMassBandSectionGain(0, 0), 0);
    assert.equal(getMassBandSectionGain(1, 0), 1.0);
    assert.ok(getMassBandSectionGain(3, 0) > getMassBandSectionGain(1, 0) + 0.35);
    assert.ok(getMassBandSectionGain(1, 1) < getMassBandSectionGain(1, 0));
  });

  it('enforces Mass Band live gate states (LOCKED / GLITCH / DROPPED / EMPTY)', () => {
    assert.equal(mapTrackInstrumentToMassBandSection('Bass Drum'), 'BASS_DRUM');
    assert.equal(mapTrackInstrumentToMassBandSection('Tuba'), 'TUBA');
    assert.equal(mapTrackInstrumentToMassBandSection('Snare'), 'SNARE');

    const mix = computeMassBandMixFromPlayers([
      {
        id: 'p1',
        name: 'Host',
        section: 'SNARE',
        ready: true,
        connected: true,
        gateState: 'LOCKED',
        score: 0,
        accuracy: 100,
        combo: 0,
        maxCombo: 0,
        hits: 0,
        misses: 0,
        finished: false,
      },
      {
        id: 'p2',
        name: 'P2',
        section: 'TUBA',
        ready: true,
        connected: true,
        gateState: 'GLITCH',
        score: 0,
        accuracy: 70,
        combo: 0,
        maxCombo: 0,
        hits: 5,
        misses: 2,
        finished: false,
      },
      {
        id: 'p3',
        name: 'P3',
        section: 'TRUMPET',
        ready: true,
        connected: true,
        gateState: 'DROPPED',
        score: 0,
        accuracy: 40,
        combo: 0,
        maxCombo: 0,
        hits: 1,
        misses: 5,
        finished: false,
      },
    ]);

    soundManager.enableMassBandMix(mix);

    assert.equal(soundManager.getInstGate('snare').allowed, true);
    assert.equal(soundManager.getInstGate('snare').isGlitching, false);

    assert.equal(soundManager.getInstGate('tuba').allowed, true);
    assert.equal(soundManager.getInstGate('tuba').isGlitching, true);

    assert.equal(soundManager.getInstGate('trumpet').allowed, false);
    assert.equal(soundManager.getInstGate('cymbals').allowed, false);

    soundManager.disableMassBandMix();
  });
});

describe('Mass Band WebSocket Room Coordinator', () => {
  it('supports room creation, host section caps, shared sections, start sync, and telemetry', async () => {
    const app = express();
    const server = http.createServer(app);
    const { wss } = setupMassBandServer(server, app);

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const wsUrl = `ws://127.0.0.1:${address.port}/ws/mass-band`;

    const connectClient = () =>
      new Promise<{ ws: WebSocket; messages: MassBandServerMessage[] }>((resolve, reject) => {
        const ws = new WebSocket(wsUrl);
        const messages: MassBandServerMessage[] = [];
        ws.on('message', (data) => {
          messages.push(JSON.parse(data.toString()));
        });
        ws.on('open', () => resolve({ ws, messages }));
        ws.on('error', reject);
      });

    const waitFor = async (
      messages: MassBandServerMessage[],
      predicate: (msg: MassBandServerMessage) => boolean
    ): Promise<MassBandServerMessage> => {
      const start = Date.now();
      while (Date.now() - start < 2500) {
        const found = messages.find(predicate);
        if (found) return found;
        await new Promise((r) => setTimeout(r, 15));
      }
      throw new Error('Timed out waiting for WebSocket server message');
    };

    // Verify full song duration helper honors M:SS and full sequence lengths > 180s
    assert.equal(getTrackFullDurationSec({ duration: '3:09', bpm: 70 }), 189);
    assert.equal(getTrackFullDurationSec({ duration: '1:20', bpm: 100 }), 80);
    assert.equal(
      getTrackFullDurationSec({ duration: '0:20', bpm: 120, sequence: [{ notes: new Array(640).fill(1) }] }),
      80
    );

    const host = await connectClient();
    const guest = await connectClient();

    try {
      host.ws.send(
        JSON.stringify({
          type: 'room:create',
          roomName: 'Unit Test Party',
          playerName: 'HostCaptain',
          section: 'SNARE',
          trackId: 't_hype_drowning',
          trackTitle: 'Drowning',
          bpm: 70,
          difficulty: 'medium',
          durationSec: 189,
        })
      );

      const createdMsg = (await waitFor(
        host.messages,
        (m) => m.type === 'room:state'
      )) as Extract<MassBandServerMessage, { type: 'room:state' }>;
      assert.equal(createdMsg.room.durationSec, 189);
      const code = createdMsg.room.code;

      // Host caps SNARE at 1
      host.ws.send(
        JSON.stringify({
          type: 'room:config',
          sectionLimits: { SNARE: 1 },
        })
      );
      await waitFor(
        host.messages,
        (m) => m.type === 'room:state' && m.room.sectionLimits.SNARE === 1
      );

      // Guest joins preferring SNARE -> gets placed in open section since SNARE is capped at 1
      guest.ws.send(
        JSON.stringify({
          type: 'room:join',
          code,
          playerName: 'GuestTuba',
          section: 'SNARE',
        })
      );

      const guestJoinMsg = (await waitFor(
        guest.messages,
        (m) => m.type === 'room:state'
      )) as Extract<MassBandServerMessage, { type: 'room:state' }>;
      const guestPlayer = guestJoinMsg.room.players.find((p) => p.id === guestJoinMsg.playerId);
      assert.ok(guestPlayer);
      assert.notEqual(guestPlayer.section, 'SNARE');

      // Explicit switch to full SNARE triggers SECTION_FULL error
      guest.ws.send(JSON.stringify({ type: 'player:select_section', section: 'SNARE' }));
      const errMsg = await waitFor(guest.messages, (m) => m.type === 'room:error');
      assert.equal(errMsg.type, 'room:error');

      // Host removes cap -> guest can stack in SNARE
      host.ws.send(JSON.stringify({ type: 'room:config', sectionLimits: { SNARE: null } }));
      await waitFor(
        guest.messages,
        (m) => m.type === 'room:state' && m.room.sectionLimits.SNARE === undefined
      );

      guest.ws.send(JSON.stringify({ type: 'player:select_section', section: 'SNARE' }));
      const stackedMsg = (await waitFor(
        host.messages,
        (m) =>
          m.type === 'room:state' &&
          m.room.players.filter((p) => p.section === 'SNARE').length === 2
      )) as Extract<MassBandServerMessage, { type: 'room:state' }>;
      assert.equal(stackedMsg.room.players.filter((p) => p.section === 'SNARE').length, 2);

      // Host starts game and guest locks in
      host.ws.send(JSON.stringify({ type: 'room:start' }));
      await waitFor(guest.messages, (m) => m.type === 'room:state' && m.room.status === 'COUNTDOWN');

      guest.ws.send(
        JSON.stringify({
          type: 'player:telemetry',
          gateState: 'LOCKED',
          score: 300,
          accuracy: 100,
          combo: 2,
          maxCombo: 2,
          hits: 2,
          misses: 0,
        })
      );
      const lockedState = (await waitFor(
        host.messages,
        (m) =>
          m.type === 'room:state' &&
          m.room.players.some((p) => p.name === 'GuestTuba' && p.gateState === 'LOCKED')
      )) as Extract<MassBandServerMessage, { type: 'room:state' }>;
      assert.equal(lockedState.room.players.find((p) => p.name === 'GuestTuba')?.score, 300);
    } finally {
      host.ws.close();
      guest.ws.close();
      wss.close();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
