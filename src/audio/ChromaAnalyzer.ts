import { computeRms } from './PitchDetector';

export interface ChromaResult {
  chroma: number[];
  rms: number;
}

interface FftCacheEntry {
  size: number;
  hann: Float32Array;
  cos: Float32Array;
  sin: Float32Array;
  bitRev: Uint32Array;
}

const fftCache = new Map<number, FftCacheEntry>();

function getFftCache(size: number): FftCacheEntry {
  const existing = fftCache.get(size);
  if (existing) return existing;

  const hann = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (size - 1)));
  }

  const half = size >> 1;
  const cos = new Float32Array(half);
  const sin = new Float32Array(half);
  for (let i = 0; i < half; i++) {
    const angle = (-2 * Math.PI * i) / size;
    cos[i] = Math.cos(angle);
    sin[i] = Math.sin(angle);
  }

  const bits = Math.round(Math.log2(size));
  const bitRev = new Uint32Array(size);
  for (let i = 0; i < size; i++) {
    let rev = 0;
    let x = i;
    for (let b = 0; b < bits; b++) {
      rev = (rev << 1) | (x & 1);
      x >>= 1;
    }
    bitRev[i] = rev;
  }

  const entry: FftCacheEntry = { size, hann, cos, sin, bitRev };
  fftCache.set(size, entry);
  return entry;
}

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p <<= 1;
  return p;
}

/**
 * Pure radix-2 Cooley-Tukey FFT returning linear power magnitudes for bins [0..size/2].
 */
export function computePowerSpectrum(samples: Float32Array): Float32Array {
  const size = nextPowerOfTwo(samples.length);
  const cache = getFftCache(size);
  const real = new Float32Array(size);
  const imag = new Float32Array(size);

  const copyLen = Math.min(samples.length, size);
  for (let i = 0; i < copyLen; i++) {
    const j = cache.bitRev[i];
    real[j] = samples[i] * cache.hann[i];
  }

  for (let len = 2; len <= size; len <<= 1) {
    const halfLen = len >> 1;
    const step = size / len;
    for (let i = 0; i < size; i += len) {
      for (let j = 0; j < halfLen; j++) {
        const twIdx = j * step;
        const c = cache.cos[twIdx];
        const s = cache.sin[twIdx];
        const evenIdx = i + j;
        const oddIdx = evenIdx + halfLen;
        const tRe = real[oddIdx] * c - imag[oddIdx] * s;
        const tIm = real[oddIdx] * s + imag[oddIdx] * c;
        real[oddIdx] = real[evenIdx] - tRe;
        imag[oddIdx] = imag[evenIdx] - tIm;
        real[evenIdx] += tRe;
        imag[evenIdx] += tIm;
      }
    }
  }

  const bins = size >> 1;
  const power = new Float32Array(bins);
  for (let k = 0; k < bins; k++) {
    const re = real[k];
    const im = imag[k];
    power[k] = re * re + im * im;
  }
  return power;
}

/**
 * Map linear power spectrum bins (82 Hz – 1320 Hz, roughly E2–E6) to a 12-dim chroma vector
 * normalized to max = 1.0.
 */
export function mapPowerSpectrumToChroma(
  powerSpectrum: Float32Array,
  sampleRate: number,
  fftSize: number,
  a4Hz = 440
): number[] {
  const chroma = new Array<number>(12).fill(0);
  const binFreq = sampleRate / fftSize;
  const minFreq = 78; // just below E2 (82.41 Hz)
  const maxFreq = 1350; // just above E6 (1318.51 Hz)

  const minBin = Math.max(1, Math.floor(minFreq / binFreq));
  const maxBin = Math.min(powerSpectrum.length - 1, Math.ceil(maxFreq / binFreq));

  for (let bin = minBin; bin <= maxBin; bin++) {
    const freq = bin * binFreq;
    if (freq < minFreq || freq > maxFreq) continue;
    const energy = powerSpectrum[bin];
    if (energy <= 0) continue;

    const midiFloat = 69 + 12 * Math.log2(freq / a4Hz);
    const nearestMidi = Math.round(midiFloat);
    const centDist = Math.abs(midiFloat - nearestMidi);
    // Gaussian-like weight favoring bins close to equal-tempered pitch center
    const weight = Math.exp(-(centDist * centDist) / (2 * 0.28 * 0.28));
    const pc = ((nearestMidi % 12) + 12) % 12;
    chroma[pc] += Math.sqrt(energy) * weight;
  }

  let maxVal = 0;
  for (let i = 0; i < 12; i++) {
    if (chroma[i] > maxVal) maxVal = chroma[i];
  }
  if (maxVal > 0) {
    for (let i = 0; i < 12; i++) {
      chroma[i] /= maxVal;
    }
  }
  return chroma;
}

/**
 * Compute normalized 12-bin chroma directly from time-domain Float32Array samples.
 * Returns null when signal RMS is below the silence gate.
 */
export function computeChromaFromTimeDomain(
  samples: Float32Array,
  sampleRate: number,
  options: { minRms?: number; a4Hz?: number } = {}
): ChromaResult | null {
  const minRms = options.minRms ?? 0.008;
  const a4Hz = options.a4Hz ?? 440;
  const rms = computeRms(samples);
  if (rms < minRms || sampleRate <= 0) {
    return null;
  }

  const fftSize = nextPowerOfTwo(samples.length);
  const power = computePowerSpectrum(samples);
  const chroma = mapPowerSpectrumToChroma(power, sampleRate, fftSize, a4Hz);
  return { chroma, rms };
}

/**
 * Average multiple chroma frames and re-normalize to max = 1.0.
 */
export function averageChromaFrames(frames: readonly (readonly number[])[]): number[] {
  const avg = new Array<number>(12).fill(0);
  if (frames.length === 0) return avg;

  for (const frame of frames) {
    for (let i = 0; i < 12; i++) {
      avg[i] += frame[i] ?? 0;
    }
  }

  let maxVal = 0;
  for (let i = 0; i < 12; i++) {
    if (avg[i] > maxVal) maxVal = avg[i];
  }
  if (maxVal > 0) {
    for (let i = 0; i < 12; i++) {
      avg[i] /= maxVal;
    }
  }
  return avg;
}
