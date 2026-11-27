import { playChordVoicing, playReferenceTone, scheduleMetronomeClick } from './Synth';
import type { Voicing } from '../chords/types';

export type MicStatus =
  | 'off'
  | 'requesting'
  | 'listening'
  | 'denied'
  | 'insecure'
  | 'no_device'
  | 'error';

type Listener = () => void;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

class AudioEngineSingleton {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private timeBuffer: Float32Array<ArrayBuffer> | null = null;
  private status: MicStatus = 'off';
  private activeConsumers = 0;
  private listeners = new Set<Listener>();
  private pendingStart: Promise<MicStatus> | null = null;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const l of this.listeners) {
      l();
    }
  }

  private setStatus(next: MicStatus): void {
    if (this.status !== next) {
      this.status = next;
      this.notify();
    }
  }

  getStatus(): MicStatus {
    return this.status;
  }

  isContextSuspended(): boolean {
    return this.ctx !== null && this.ctx.state === 'suspended';
  }

  getSampleRate(): number {
    return this.ctx?.sampleRate ?? 44100;
  }

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const win = window as WindowWithWebkitAudio;
      const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('Web Audio API is not supported in this browser');
      }
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.ctx.onstatechange = () => {
        this.notify();
      };
    }
    return this.ctx;
  }

  async resumeContext(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    this.notify();
  }

  async acquireMic(): Promise<MicStatus> {
    this.activeConsumers += 1;
    if (this.status === 'listening' && this.stream) {
      return 'listening';
    }
    if (this.pendingStart) {
      return this.pendingStart;
    }

    this.pendingStart = this.startMicInternal();
    try {
      return await this.pendingStart;
    } finally {
      this.pendingStart = null;
    }
  }

  releaseMic(): void {
    this.activeConsumers = Math.max(0, this.activeConsumers - 1);
    if (this.activeConsumers === 0) {
      this.stopMicStream();
    }
  }

  async retryMic(): Promise<MicStatus> {
    this.stopMicStream();
    return this.startMicInternal();
  }

  private stopMicStream(): void {
    if (this.source) {
      try {
        this.source.disconnect();
      } catch {
        // ignore disconnect error
      }
      this.source = null;
    }
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // ignore disconnect error
      }
      this.analyser = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    this.timeBuffer = null;
    this.setStatus('off');
  }

  private async startMicInternal(): Promise<MicStatus> {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      this.setStatus('error');
      return 'error';
    }

    const isLocalhost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!window.isSecureContext && !isLocalhost) {
      this.setStatus('insecure');
      return 'insecure';
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.setStatus('no_device');
      return 'no_device';
    }

    this.setStatus('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      });

      // If consumer left while permission dialog was open, stop immediately
      if (this.activeConsumers === 0) {
        for (const t of stream.getTracks()) t.stop();
        this.setStatus('off');
        return 'off';
      }

      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {
          // Will be resumed on next user gesture
        });
      }

      this.stream = stream;
      this.source = ctx.createMediaStreamSource(stream);
      this.analyser = ctx.createAnalyser();
      // 16384 gives ~2.7 Hz resolution at 44.1 kHz
      this.analyser.fftSize = 16384;
      this.analyser.smoothingTimeConstant = 0;

      this.source.connect(this.analyser);
      this.timeBuffer = new Float32Array(new ArrayBuffer(this.analyser.fftSize * 4));

      this.setStatus('listening');
      return 'listening';
    } catch (err: unknown) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        this.setStatus('denied');
        return 'denied';
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        this.setStatus('no_device');
        return 'no_device';
      }
      this.setStatus('error');
      return 'error';
    }
  }

  /**
   * Read the latest time-domain samples from the analyser (zero allocation).
   */
  readTimeDomain(): { samples: Float32Array; sampleRate: number } | null {
    if (!this.analyser || !this.timeBuffer || !this.ctx || this.status !== 'listening') {
      return null;
    }
    this.analyser.getFloatTimeDomainData(this.timeBuffer);
    return {
      samples: this.timeBuffer,
      sampleRate: this.ctx.sampleRate,
    };
  }

  async playChord(voicing: Voicing, a4Hz = 440): Promise<void> {
    await this.resumeContext();
    if (this.ctx) {
      playChordVoicing(this.ctx, voicing, a4Hz);
    }
  }

  async playTone(freq: number, duration = 1.2): Promise<void> {
    await this.resumeContext();
    if (this.ctx) {
      playReferenceTone(this.ctx, freq, duration);
    }
  }

  scheduleClick(time: number, isAccent: boolean): void {
    if (this.ctx && this.ctx.state === 'running') {
      scheduleMetronomeClick(this.ctx, time, isAccent);
    }
  }
}

export const AudioEngine = new AudioEngineSingleton();
