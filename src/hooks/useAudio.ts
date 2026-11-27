import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine, type MicStatus } from '../audio/AudioEngine';
import {
  matchChord,
  TemporalChordTracker,
  type ChordMatchCandidate,
  type ChordMatchResult,
} from '../audio/ChordMatcher';
import { computeChromaFromTimeDomain } from '../audio/ChromaAnalyzer';
import { computeRms, detectPitchYIN, medianFilter } from '../audio/PitchDetector';
import { freqToNoteInfo, type DetectedNoteInfo } from '../chords/theory';

export interface MicHookState {
  status: MicStatus;
  isSuspended: boolean;
  sampleRate: number;
  acquire: () => Promise<MicStatus>;
  release: () => void;
  retry: () => Promise<MicStatus>;
  resume: () => Promise<void>;
}

export function useMic(autoAcquire = false): MicHookState {
  const [status, setStatus] = useState<MicStatus>(() => AudioEngine.getStatus());
  const [isSuspended, setIsSuspended] = useState<boolean>(() => AudioEngine.isContextSuspended());
  const [sampleRate, setSampleRate] = useState<number>(() => AudioEngine.getSampleRate());
  const acquiredRef = useRef(false);

  useEffect(() => {
    const unsub = AudioEngine.subscribe(() => {
      setStatus(AudioEngine.getStatus());
      setIsSuspended(AudioEngine.isContextSuspended());
      setSampleRate(AudioEngine.getSampleRate());
    });
    return unsub;
  }, []);

  const acquire = useCallback(async (): Promise<MicStatus> => {
    if (!acquiredRef.current) {
      acquiredRef.current = true;
      return AudioEngine.acquireMic();
    }
    return AudioEngine.getStatus();
  }, []);

  const release = useCallback((): void => {
    if (acquiredRef.current) {
      acquiredRef.current = false;
      AudioEngine.releaseMic();
    }
  }, []);

  const retry = useCallback(async (): Promise<MicStatus> => {
    if (!acquiredRef.current) {
      acquiredRef.current = true;
      return AudioEngine.acquireMic();
    }
    return AudioEngine.retryMic();
  }, []);

  const resume = useCallback(async (): Promise<void> => {
    await AudioEngine.resumeContext();
  }, []);

  useEffect(() => {
    if (autoAcquire) {
      void acquire();
    }
    return () => {
      release();
    };
  }, [autoAcquire, acquire, release]);

  return { status, isSuspended, sampleRate, acquire, release, retry, resume };
}

export interface PitchHookState {
  noteInfo: DetectedNoteInfo | null;
  frequency: number | null;
  rms: number;
  confidence: number;
}

export function usePitch(enabled: boolean, a4Hz: number): PitchHookState {
  const [state, setState] = useState<PitchHookState>({
    noteInfo: null,
    frequency: null,
    rms: 0,
    confidence: 0,
  });

  const historyRef = useRef<number[]>([]);

  useEffect(() => {
    if (!enabled) {
      historyRef.current = [];
      setState({ noteInfo: null, frequency: null, rms: 0, confidence: 0 });
      return;
    }

    let rafId = 0;
    let lastProcessMs = 0;

    const loop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(loop);
      if (nowMs - lastProcessMs < 33) return; // ~30 Hz
      lastProcessMs = nowMs;

      const data = AudioEngine.readTimeDomain();
      if (!data) return;

      // Latest ~2048 samples (scaled proportionally if sampleRate > 48k)
      const yinSize = Math.min(data.samples.length, Math.max(2048, Math.round(data.sampleRate * 0.046)));
      const slice = data.samples.subarray(data.samples.length - yinSize);
      const rms = computeRms(slice);
      const detected = detectPitchYIN(slice, data.sampleRate, { minRms: 0.01 });

      if (!detected) {
        setState((prev) => ({ ...prev, rms, confidence: 0 }));
        return;
      }

      historyRef.current.push(detected.frequency);
      if (historyRef.current.length > 5) {
        historyRef.current.shift();
      }
      const smoothedFreq = medianFilter(historyRef.current, 5);
      const noteInfo = freqToNoteInfo(smoothedFreq, a4Hz);

      setState({
        noteInfo,
        frequency: smoothedFreq,
        rms: detected.rms,
        confidence: detected.confidence,
      });
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled, a4Hz]);

  return state;
}

export interface ChromaHookState {
  chroma: number[] | null;
  rms: number;
  match: ChordMatchResult | null;
  stableChord: ChordMatchCandidate | null;
  timestampMs: number;
}

export function useChroma(enabled: boolean, a4Hz: number): ChromaHookState {
  const [state, setState] = useState<ChromaHookState>({
    chroma: null,
    rms: 0,
    match: null,
    stableChord: null,
    timestampMs: 0,
  });

  const trackerRef = useRef<TemporalChordTracker>(new TemporalChordTracker(6, 4));

  useEffect(() => {
    if (!enabled) {
      trackerRef.current.reset();
      setState({
        chroma: null,
        rms: 0,
        match: null,
        stableChord: null,
        timestampMs: 0,
      });
      return;
    }

    let rafId = 0;
    let lastProcessMs = 0;

    const loop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(loop);
      if (nowMs - lastProcessMs < 33) return; // ~30 Hz
      lastProcessMs = nowMs;

      const data = AudioEngine.readTimeDomain();
      if (!data) return;

      const rms = computeRms(data.samples);
      const result = computeChromaFromTimeDomain(data.samples, data.sampleRate, {
        minRms: 0.006,
        a4Hz,
      });

      if (!result) {
        const stable = trackerRef.current.push(null);
        setState({
          chroma: null,
          rms,
          match: null,
          stableChord: stable,
          timestampMs: nowMs,
        });
        return;
      }

      const match = matchChord(result.chroma, 0.05);
      const stable = trackerRef.current.push(match);

      setState({
        chroma: result.chroma,
        rms: result.rms,
        match,
        stableChord: stable,
        timestampMs: nowMs,
      });
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [enabled, a4Hz]);

  return state;
}
