import test from 'node:test';
import assert from 'node:assert/strict';
import {
  exportStateJson,
  getDefaultPersistedState,
  importStateJson,
  migratePersistedState,
  SCHEMA_VERSION,
} from './storage';

test('Acceptance Criterion 7: storage schema migration and JSON export/import roundtrip', () => {
  const state = getDefaultPersistedState();
  state.settings.leftHanded = true;
  state.settings.notation = 'solfege';
  state.settings.a4Hz = 442;
  state.progress.streakDays = 5;
  state.progress.completedLessons = [1, 2];
  state.progress.chordStats['C_maj'] = {
    attempts: 12,
    successes: 10,
    lastPracticedAt: '2026-11-27T08:00:00.000Z',
  };

  const json = exportStateJson(state);
  const restored = importStateJson(json);
  assert.ok(restored !== null);
  assert.equal(restored.schemaVersion, SCHEMA_VERSION);
  assert.equal(restored.settings.leftHanded, true);
  assert.equal(restored.settings.notation, 'solfege');
  assert.equal(restored.settings.a4Hz, 442);
  assert.equal(restored.progress.streakDays, 5);
  assert.deepEqual(restored.progress.completedLessons, [1, 2]);
  assert.equal(restored.progress.chordStats['C_maj'].successes, 10);

  // Invalid JSON returns null safely
  assert.equal(importStateJson('{broken json'), null);
  assert.equal(importStateJson('{"unrelated": 123}'), null);

  // Migration clamps out-of-range settings
  const clamped = migratePersistedState({
    settings: { a4Hz: 999, theme: 'light' },
    metronome: { bpm: 999 },
  });
  assert.equal(clamped.settings.a4Hz, 465);
  assert.equal(clamped.settings.theme, 'light');
  assert.equal(clamped.metronome.bpm, 240);
});
