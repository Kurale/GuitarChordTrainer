import test from 'node:test';
import assert from 'node:assert/strict';
import { detectPitchYIN } from './PitchDetector';
import { computeChromaFromTimeDomain } from './ChromaAnalyzer';
import { evaluateTargetChord, matchChord, StrumDetector } from './ChordMatcher';
import { MetronomeScheduler } from './Synth';
import { freqToNoteInfo, getVoicingFrequencies } from '../chords/theory';
import { BASIC_8_IDS, getChordById } from '../chords/voicings';
import type { Voicing } from '../chords/types';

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

/**
 * Synthesizes a realistic acoustic guitar strum with harmonics (1..5),
 * quieter single-string treble 3rds relative to doubled open bass strings,
 * optional microphone EQ tilt (bass_rolloff or bass_boost), and slight detuning.
 */
function synthesizeGuitarVoicing(
  voicing: Voicing,
  sampleRate: number,
  options: {
    micProfile?: 'flat' | 'bass_rolloff' | 'bass_boost';
    detuneCents?: number;
    noiseLevel?: number;
  } = {}
): Float32Array {
  const length = 16384;
  const out = new Float32Array(length);
  const freqs = getVoicingFrequencies(voicing, 440);
  const harmonicAmps = [1.0, 0.72, 0.55, 0.32, 0.18];
  const micProfile = options.micProfile ?? 'flat';
  const detuneRatio = Math.pow(2, (options.detuneCents ?? 0) / 1200);
  const noiseLevel = options.noiseLevel ?? 0.002;

  for (let sIdx = 0; sIdx < freqs.length; sIdx++) {
    // Treble fretted strings (higher index) are often 2x–3x softer than open bass strings
    const stringWeight = sIdx <= 1 ? 1.4 : sIdx === freqs.length - 2 ? 0.52 : 0.85;
    const f0 = freqs[sIdx] * detuneRatio;

    for (let h = 0; h < harmonicAmps.length; h++) {
      const f = f0 * (h + 1);
      if (f > sampleRate * 0.45) continue;
      let micGain = 1.0;
      if (micProfile === 'bass_rolloff' && f < 140) {
        micGain = 0.25; // laptop mic -12 dB bass rolloff
      } else if (micProfile === 'bass_boost' && f < 220) {
        micGain = 2.2; // desk mic proximity boost
      }
      const amp = (0.14 * stringWeight * harmonicAmps[h] * micGain) / freqs.length;
      const phase = (sIdx * 0.7 + h * 1.1) % (2 * Math.PI);
      for (let i = 0; i < length; i++) {
        out[i] += amp * Math.sin(2 * Math.PI * f * (i / sampleRate) + phase);
      }
    }
  }

  // Deterministic pseudo-random room noise
  let seed = 1337;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const rand = (seed / 0xffffffff) * 2 - 1;
    out[i] += rand * noiseLevel;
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

test('Realistic acoustic guitar recognition passes all Basic 8 chords (including A major) across mic EQ profiles and rejects wrong chords', () => {
  const sampleRates = [44100, 48000];
  const profiles: ('flat' | 'bass_rolloff' | 'bass_boost')[] = [
    'flat',
    'bass_rolloff',
    'bass_boost',
  ];

  for (const sr of sampleRates) {
    for (const profile of profiles) {
      for (const id of BASIC_8_IDS) {
        const chord = getChordById(id)!;
        const buf = synthesizeGuitarVoicing(chord.voicings[0], sr, {
          micProfile: profile,
          detuneCents: 10,
        });
        const res = computeChromaFromTimeDomain(buf, sr, { minRms: 0.005 });
        assert.ok(res !== null, `Silent buffer for ${id} (${profile}, ${sr})`);
        const ev = evaluateTargetChord(res.chroma, chord.root, chord.quality, chord.voicings[0]);
        assert.equal(
          ev.success,
          true,
          `Failed ${chord.name} (${profile}, ${sr}): reason=${ev.reason}, top=${ev.topMatch?.name}, missing=${ev.missingPitchClasses.join(',')}`
        );
      }
    }
  }

  // Negative controls: Am must NOT pass as A, Em must NOT pass as E, muted C#4 (A5) must fail A
  const aMaj = getChordById('A_maj')!;
  const aMin = getChordById('A_m')!;
  const eMaj = getChordById('E_maj')!;
  const eMin = getChordById('E_m')!;

  const amBuf = synthesizeGuitarVoicing(aMin.voicings[0], 44100);
  const amChroma = computeChromaFromTimeDomain(amBuf, 44100)!;
  assert.equal(evaluateTargetChord(amChroma.chroma, aMaj.root, aMaj.quality, aMaj.voicings[0]).success, false);

  const emBuf = synthesizeGuitarVoicing(eMin.voicings[0], 44100);
  const emChroma = computeChromaFromTimeDomain(emBuf, 44100)!;
  assert.equal(evaluateTargetChord(emChroma.chroma, eMaj.root, eMaj.quality, eMaj.voicings[0]).success, false);

  // Muted 2nd string (no C#4) on A major -> [-1, 0, 2, 2, -1, 0]
  const mutedABuf = synthesizeGuitarVoicing({ frets: [-1, 0, 2, 2, -1, 0], fingers: [0, 0, 1, 2, 0, 0], baseFret: 1 }, 44100);
  const mutedAChroma = computeChromaFromTimeDomain(mutedABuf, 44100)!;
  const mutedAEval = evaluateTargetChord(mutedAChroma.chroma, aMaj.root, aMaj.quality, aMaj.voicings[0]);
  assert.equal(mutedAEval.success, false);
  assert.ok(mutedAEval.missingPitchClasses.includes(1)); // C# = pc 1

  // StrumDetector accepts onset-triggered A major strum within <= 300ms
  const aBuf = synthesizeGuitarVoicing(aMaj.voicings[0], 44100);
  const aChroma = computeChromaFromTimeDomain(aBuf, 44100)!;
  const onsetDetector = new StrumDetector();
  let onsetResolved = false;
  let latency = 0;
  for (let frame = 0; frame < 10; frame++) {
    const evt = onsetDetector.processFrame(
      frame * 35,
      frame === 0 ? 0.002 : 0.025,
      aChroma.chroma,
      aMaj.root,
      aMaj.quality,
      aMaj.voicings[0]
    );
    if (evt.phase === 'resolved' && evt.evaluation?.success) {
      onsetResolved = true;
      latency = evt.latencyMs;
      break;
    }
  }
  assert.equal(onsetResolved, true);
  assert.ok(latency <= 300, `Expected <= 300ms onset verdict, got ${latency}ms`);

  // Open-string strum (0-0-0-0-0-0 -> E, A, D, G, B) MUST NOT pass any Basic 8 chord or Em7
  const openStringsVoicing: Voicing = {
    frets: [0, 0, 0, 0, 0, 0],
    fingers: [0, 0, 0, 0, 0, 0],
    baseFret: 1,
  };
  for (const sr of sampleRates) {
    for (const profile of profiles) {
      const openBuf = synthesizeGuitarVoicing(openStringsVoicing, sr, { micProfile: profile });
      const openChroma = computeChromaFromTimeDomain(openBuf, sr, { minRms: 0.005 })!;
      for (const id of [...BASIC_8_IDS, 'E_m7']) {
        const chord = getChordById(id)!;
        const ev = evaluateTargetChord(
          openChroma.chroma,
          chord.root,
          chord.quality,
          chord.voicings[0]
        );
        assert.equal(
          ev.success,
          false,
          `Open strings falsely matched ${chord.name} (${profile}, ${sr})`
        );
      }
    }
  }

  // Uneven/decaying open-string strum (e.g. A & D quieter than E, G, B) must not pass Em or G
  const unevenOpenFreqs = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63];
  const unevenWeights = [1.5, 0.5, 0.4, 1.0, 0.9, 1.0];
  const unevenBuf = new Float32Array(16384);
  unevenOpenFreqs.forEach((f0, idx) => {
    [1, 0.7, 0.5, 0.3].forEach((ha, h) => {
      const f = f0 * (h + 1);
      const amp = 0.08 * unevenWeights[idx] * ha;
      for (let i = 0; i < 16384; i++) {
        unevenBuf[i] += amp * Math.sin((2 * Math.PI * f * i) / 44100 + idx);
      }
    });
  });
  const unevenChroma = computeChromaFromTimeDomain(unevenBuf, 44100, { minRms: 0.005 })!;
  for (const id of BASIC_8_IDS) {
    const chord = getChordById(id)!;
    assert.equal(
      evaluateTargetChord(unevenChroma.chroma, chord.root, chord.quality, chord.voicings[0]).success,
      false,
      `Uneven open strings falsely matched ${chord.name}`
    );
  }

  // StrumDetector also accepts gentle/soft sustained A major without a sharp onset spike
  const softDetector = new StrumDetector();
  softDetector.processFrame(0, 0.008, null, aMaj.root, aMaj.quality, aMaj.voicings[0]);
  let softResolved = false;
  for (let frame = 1; frame <= 8; frame++) {
    const evt = softDetector.processFrame(
      frame * 35,
      0.012,
      aChroma.chroma,
      aMaj.root,
      aMaj.quality,
      aMaj.voicings[0]
    );
    if (evt.phase === 'resolved' && evt.evaluation?.success) {
      softResolved = true;
      break;
    }
  }
  assert.equal(softResolved, true);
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
