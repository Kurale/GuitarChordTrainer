import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHORDS,
  BASIC_8_IDS,
  getChordById,
  getTotalVoicingCount,
} from './voicings';
import {
  freqToNoteInfo,
  getChordNoteNames,
  midiToFreq,
  STANDARD_TUNING,
} from './theory';
import type { PitchClass, Quality } from './types';

test('curated library has >= 100 voicings, all 9 qualities, and maj+m for all 12 roots', () => {
  const total = getTotalVoicingCount();
  assert.ok(total >= 100, `Expected >= 100 voicings, got ${total}`);

  const qualities = new Set<Quality>(CHORDS.map((c) => c.quality));
  const expectedQualities: Quality[] = ['maj', 'm', '7', 'maj7', 'm7', 'sus2', 'sus4', 'dim', 'aug'];
  for (const q of expectedQualities) {
    assert.ok(qualities.has(q), `Missing quality ${q}`);
  }

  for (let root = 0; root < 12; root++) {
    const hasMaj = CHORDS.some((c) => c.root === (root as PitchClass) && c.quality === 'maj');
    const hasMin = CHORDS.some((c) => c.root === (root as PitchClass) && c.quality === 'm');
    assert.ok(hasMaj, `Missing major chord for root ${root}`);
    assert.ok(hasMin, `Missing minor chord for root ${root}`);
  }

  for (const id of BASIC_8_IDS) {
    assert.ok(getChordById(id), `Basic chord ${id} missing`);
  }
});

test('midiToFreq and freqToNoteInfo compute standard tuning accurately', () => {
  const expectedFreqs = [82.41, 110.0, 146.83, 196.0, 246.94, 329.63];
  STANDARD_TUNING.forEach((s, idx) => {
    const f = midiToFreq(s.midi, 440);
    assert.ok(Math.abs(f - expectedFreqs[idx]) < 0.02);
    const info = freqToNoteInfo(expectedFreqs[idx], 440);
    assert.equal(info.nameLatin, s.labelLatin);
    assert.ok(Math.abs(info.cents) <= 1);
  });
});

test('getChordNoteNames outputs correct notes in Latin and Solfege', () => {
  assert.deepEqual(getChordNoteNames(0, 'maj', 'latin'), ['C', 'E', 'G']);
  assert.deepEqual(getChordNoteNames(9, 'm', 'latin'), ['A', 'C', 'E']);
  assert.deepEqual(getChordNoteNames(0, 'maj', 'solfege'), ['До', 'Ми', 'Соль']);
});
