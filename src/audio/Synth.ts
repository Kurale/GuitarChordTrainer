import { getVoicingFrequencies } from '../chords/theory';
import type { Voicing } from '../chords/types';

export function playChordVoicing(
  ctx: AudioContext,
  voicing: Voicing,
  a4Hz = 440
): void {
  const freqs = getVoicingFrequencies(voicing, a4Hz);
  if (freqs.length === 0) return;

  const masterGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, ctx.currentTime);

  masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  masterGain.connect(filter);
  filter.connect(ctx.destination);

  const now = ctx.currentTime;
  const strumStep = 0.022;
  const noteDuration = 1.45;
  const peakGain = 0.24 / Math.sqrt(freqs.length);

  freqs.forEach((freq, idx) => {
    const start = now + idx * strumStep;
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    // ADSR pluck envelope
    noteGain.gain.setValueAtTime(0.0001, start);
    noteGain.gain.linearRampToValueAtTime(peakGain, start + 0.012);
    noteGain.gain.exponentialRampToValueAtTime(peakGain * 0.45, start + 0.18);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, start + noteDuration);

    osc.connect(noteGain);
    noteGain.connect(filter);

    osc.start(start);
    osc.stop(start + noteDuration + 0.04);
  });

  masterGain.disconnect();
}

export function playReferenceTone(
  ctx: AudioContext,
  freq: number,
  duration = 1.2
): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.1, now + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.04);
}

export function scheduleMetronomeClick(
  ctx: AudioContext,
  time: number,
  isAccent: boolean
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(isAccent ? 950 : 650, time);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(isAccent ? 0.35 : 0.22, time + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(time);
  osc.stop(time + 0.035);
}

export type TimeSignature = '4/4' | '3/4' | '6/8' | '2/4';

export function getBeatsPerBar(sig: TimeSignature): number {
  switch (sig) {
    case '2/4':
      return 2;
    case '3/4':
      return 3;
    case '4/4':
      return 4;
    case '6/8':
      return 6;
  }
}

export interface MetronomeSchedulerConfig {
  getCurrentTime: () => number;
  scheduleClick: (time: number, beatIndex: number, isAccent: boolean) => void;
  onBeatScheduled?: (beatIndex: number, isAccent: boolean, time: number) => void;
  lookaheadSec?: number;
  intervalMs?: number;
}

/**
 * Lookahead metronome scheduler:
 * Polls every 25ms and schedules beats 100ms ahead on AudioContext.currentTime
 * to eliminate JS timer drift. Pure & deterministic when given a mock clock.
 */
export class MetronomeScheduler {
  private readonly getCurrentTime: () => number;
  private readonly scheduleClick: (time: number, beatIndex: number, isAccent: boolean) => void;
  private readonly onBeatScheduled?: (beatIndex: number, isAccent: boolean, time: number) => void;
  private readonly lookaheadSec: number;
  private readonly intervalMs: number;

  private timerId: number | null = null;
  private isRunning = false;
  private bpm = 120;
  private beatsPerBar = 4;
  private nextNoteTime = 0;
  private currentBeat = 0;

  constructor(config: MetronomeSchedulerConfig) {
    this.getCurrentTime = config.getCurrentTime;
    this.scheduleClick = config.scheduleClick;
    this.onBeatScheduled = config.onBeatScheduled;
    this.lookaheadSec = config.lookaheadSec ?? 0.1;
    this.intervalMs = config.intervalMs ?? 25;
  }

  setTempo(bpm: number): void {
    this.bpm = Math.max(20, Math.min(240, bpm));
  }

  setTimeSignature(sig: TimeSignature): void {
    this.beatsPerBar = getBeatsPerBar(sig);
    this.currentBeat = this.currentBeat % this.beatsPerBar;
  }

  start(bpm: number, sig: TimeSignature): void {
    this.stop();
    this.setTempo(bpm);
    this.setTimeSignature(sig);
    this.currentBeat = 0;
    this.nextNoteTime = this.getCurrentTime() + 0.04;
    this.isRunning = true;
    this.tick();
    if (typeof window !== 'undefined') {
      this.timerId = window.setInterval(() => this.tick(), this.intervalMs);
    }
  }

  stop(): void {
    this.isRunning = false;
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  /**
   * Advances scheduling up to currentTime + lookaheadSec.
   * Public so unit tests can drive exact clock ticks deterministically.
   */
  tick(): void {
    if (!this.isRunning) return;
    const now = this.getCurrentTime();
    const secondsPerBeat = 60 / this.bpm;

    while (this.nextNoteTime < now + this.lookaheadSec) {
      const beatIndex = this.currentBeat;
      const isAccent = beatIndex === 0;
      this.scheduleClick(this.nextNoteTime, beatIndex, isAccent);
      if (this.onBeatScheduled) {
        this.onBeatScheduled(beatIndex, isAccent, this.nextNoteTime);
      }
      this.nextNoteTime += secondsPerBeat;
      this.currentBeat = (this.currentBeat + 1) % this.beatsPerBar;
    }
  }
}
