import test from 'node:test';
import assert from 'node:assert/strict';
import { detectPitchYIN } from './PitchDetector';
import { computeChromaFromTimeDomain } from './ChromaAnalyzer';
import { evaluateTargetChord, matchChord } from './ChordMatcher';
import { MetronomeScheduler } from './Synth';
import { freqToNoteInfo } from '../chords/theory';

function synthesizeSineSum(
  frequencies: number[],
  sampleRate: number,
  durationSec: number,
  amplitude = 0.5
): Float32Array {
  const length = Math.floor(sampleRate * durationSec);
  const out = new Float32Array(length);
  const perVoiceAmp = amplitude / frequencies.length;
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let sum = 0;
    for (const f of frequencies) {
      sum += Math.sin(2 * Math.PI * f * t);
    }
    out[i] = sum * perVoiceAmp;
  }
  return out;
}

test('Acceptance Criterion 1: YIN tuner detects standard open guitar strings within +-2 cents', () => {
  const sampleRate = 44100;
  const cases: { freq: number; expectedName: string }[] = [
    { freq: 82.41, expectedName: 'E2' },
    { freq: 110.0, expectedName: 'A2' },
    { freq: 146.83, expectedName: 'D3' },
    { freq: 196.0, expectedName: 'G3' },
    { freq: 246.94, expectedName: 'B3' },
    { freq: 329.63, expectedName: 'E4' },
  ];

  for (const c of cases) {
    const samples = synthesizeSineSum([c.freq], sampleRate, 0.06, 0.4); // ~2646 samples (>2048)
    const slice = samples.subarray(0, 2048);
    const detected = detectPitchYIN(slice, sampleRate);
    assert.ok(detected !== null, `Failed to detect ${c.expectedName}`);
    const info = freqToNoteInfo(detected.frequency, 440);
    assert.equal(info.nameLatin, c.expectedName);
    const expectedCents = 1200 * Math.log2(c.freq / info.targetFreq);
    assert.ok(
      Math.abs(info.cents - expectedCents) <= 2,
      `Cents deviation for ${c.expectedName}: got ${info.cents}, expected ${expectedCents}`
    );
  }

  // Also test detuned A2 (112 Hz -> ~+31.17 cents)
  const detuned = synthesizeSineSum([112.0], sampleRate, 0.06, 0.4).subarray(0, 2048);
  const detunedResult = detectPitchYIN(detuned, sampleRate);
  assert.ok(detunedResult !== null);
  const detunedInfo = freqToNoteInfo(detunedResult.frequency, 440);
  const expectedDetunedCents = 1200 * Math.log2(112.0 / 110.0);
  assert.equal(detunedInfo.nameLatin, 'A2');
  assert.ok(Math.abs(detunedInfo.cents - expectedDetunedCents) <= 2);
});

test('Acceptance Criterion 2: Chroma + ChordMatcher classifies C major, A minor, and rejects incomplete dyads', () => {
  const sampleRate = 48000; // also test non-44100 sampleRate

  // C4 + E4 + G4
  const cMajBuf = synthesizeSineSum([261.63, 329.63, 392.0], sampleRate, 0.35, 0.6).subarray(0, 16384);
  const cMajChroma = computeChromaFromTimeDomain(cMajBuf, sampleRate);
  assert.ok(cMajChroma !== null);
  const cMajMatch = matchChord(cMajChroma.chroma);
  assert.equal(cMajMatch.confident, true);
  assert.equal(cMajMatch.best?.name, 'C');
  assert.equal(cMajMatch.best?.quality, 'maj');

  // A3 + C4 + E4
  const aMinBuf = synthesizeSineSum([220.0, 261.63, 329.63], sampleRate, 0.35, 0.6).subarray(0, 16384);
  const aMinChroma = computeChromaFromTimeDomain(aMinBuf, sampleRate);
  assert.ok(aMinChroma !== null);
  const aMinMatch = matchChord(aMinChroma.chroma);
  assert.equal(aMinMatch.confident, true);
  assert.equal(aMinMatch.best?.name, 'Am');
  assert.equal(aMinMatch.best?.quality, 'm');

  // Incomplete triad (C4 + E4 only) should NOT return a confident verdict
  const dyadBuf = synthesizeSineSum([261.63, 329.63], sampleRate, 0.35, 0.6).subarray(0, 16384);
  const dyadChroma = computeChromaFromTimeDomain(dyadBuf, sampleRate);
  assert.ok(dyadChroma !== null);
  const dyadMatch = matchChord(dyadChroma.chroma);
  assert.equal(dyadMatch.confident, false);

  // Target evaluation reports missing G (pitchClass 7) on C+E dyad when targeting C major
  const targetEval = evaluateTargetChord(dyadChroma.chroma, 0, 'maj');
  assert.equal(targetEval.success, false);
  assert.ok(targetEval.missingPitchClasses.includes(7));
});

test('Acceptance Criterion 6: MetronomeScheduler schedules 120 BPM clicks at 500ms +- 1ms intervals', () => {
  let fakeTime = 1.0;
  const scheduledTimes: number[] = [];
  const accents: boolean[] = [];

  const scheduler = new MetronomeScheduler({
    getCurrentTime: () => fakeTime,
    scheduleClick: (time, _beatIndex, isAccent) => {
      scheduledTimes.push(time);
      accents.push(isAccent);
    },
    lookaheadSec: 0.1,
  });

  scheduler.start(120, '4/4');
  // Simulate 25ms ticks for 2.2 seconds
  for (let i = 0; i < 88; i++) {
    fakeTime += 0.025;
    scheduler.tick();
  }
  scheduler.stop();

  assert.ok(scheduledTimes.length >= 4, `Expected >= 4 clicks, got ${scheduledTimes.length}`);
  for (let i = 1; i < scheduledTimes.length; i++) {
    const deltaMs = (scheduledTimes[i] - scheduledTimes[i - 1]) * 1000;
    assert.ok(
      Math.abs(deltaMs - 500) <= 1,
      `Expected 500ms +- 1ms between clicks, got ${deltaMs}ms`
    );
  }
  assert.equal(accents[0], true);
  assert.equal(accents[1], false);
  assert.equal(accents[4], true);
});
