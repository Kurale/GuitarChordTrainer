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
 * Pure radix-2 Cooley-Tukey FFT returning linear power magnitudes for bins [0..fftSize/2].
 * Supports zero-padding a recent analysis window into a larger FFT size for sharper
 * frequency resolution without sacrificing transient freshness.
 */
export function computePowerSpectrum(samples: Float32Array, targetFftSize?: number): Float32Array {
  const windowLen = samples.length;
  const size = nextPowerOfTwo(Math.max(windowLen, targetFftSize ?? windowLen));
  const cache = getFftCache(size);
  const winCache = getFftCache(windowLen === size ? size : nextPowerOfTwo(windowLen));
  const real = new Float32Array(size);
  const imag = new Float32Array(size);

  // Use exact Hann window for windowLen
  const denom = Math.max(1, windowLen - 1);
  for (let i = 0; i < windowLen; i++) {
    const hannVal =
      windowLen === winCache.size
        ? winCache.hann[i]
        : 0.5 * (1 - Math.cos((2 * Math.PI * i) / denom));
    const j = cache.bitRev[i];
    real[j] = samples[i] * hannVal;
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

function peakNearFreq(
  mags: Float32Array,
  freq: number,
  binFreq: number,
  minBin: number,
  maxBin: number
): number {
  const center = Math.round(freq / binFreq);
  const lo = Math.max(minBin, center - 2);
  const hi = Math.min(maxBin, center + 2);
  let best = 0;
  for (let b = lo; b <= hi; b++) {
    if (mags[b] > best) best = mags[b];
  }
  return best;
}

/**
 * Map linear power spectrum bins (75 Hz – 900 Hz, E2–A5) to a 12-dim chroma vector
 * using local spectral background gating, 3rd/5th overtone attenuation, log-amplitude
 * compression, and dominant-octave folding so single-string chord thirds (e.g. C#4 in A)
 * are preserved alongside doubled open bass strings.
 */
export function mapPowerSpectrumToChroma(
  powerSpectrum: Float32Array,
  sampleRate: number,
  fftSize: number,
  a4Hz = 440
): number[] {
  const chroma = new Array<number>(12).fill(0);
  if (sampleRate <= 0 || fftSize <= 0 || powerSpectrum.length === 0) return chroma;

  const binFreq = sampleRate / fftSize;
  const minFreq = 75; // just below E2 (82.41 Hz)
  const maxFreq = 900; // fundamentals + 2nd harmonics; avoids high 4th/5th/6th overtones

  const minBin = Math.max(1, Math.floor(minFreq / binFreq));
  const maxBin = Math.min(powerSpectrum.length - 1, Math.ceil(maxFreq / binFreq));
  if (maxBin <= minBin) return chroma;

  const mags = new Float32Array(powerSpectrum.length);
  let maxMag = 0;
  for (let bin = minBin; bin <= maxBin; bin++) {
    const m = Math.sqrt(Math.max(0, powerSpectrum[bin]));
    mags[bin] = m;
    if (m > maxMag) maxMag = m;
  }
  if (maxMag <= 1e-12) return chroma;

  // Map into MIDI pitch bins first (MIDI 38..82 -> ~73 Hz..932 Hz) so octave folding
  // does not multiply pitch-class energy linearly by number of doubled strings/octaves.
  const midiMin = 38;
  const midiMax = 82;
  const midiWeights = new Float64Array(midiMax - midiMin + 1);

  for (let bin = minBin; bin <= maxBin; bin++) {
    const mag = mags[bin];
    if (mag <= 0) continue;

    // Estimate local spectral floor around [bin-12..bin-4] and [bin+4..bin+12]
    let leftSum = 0;
    let leftCount = 0;
    for (let k = Math.max(minBin, bin - 12); k <= Math.max(minBin, bin - 4); k++) {
      leftSum += mags[k];
      leftCount++;
    }
    let rightSum = 0;
    let rightCount = 0;
    for (let k = Math.min(maxBin, bin + 4); k <= Math.min(maxBin, bin + 12); k++) {
      rightSum += mags[k];
      rightCount++;
    }
    const leftMean = leftCount > 0 ? leftSum / leftCount : 0;
    const rightMean = rightCount > 0 ? rightSum / rightCount : 0;
    const localBg = leftCount > 0 && rightCount > 0 ? Math.min(leftMean, rightMean) : Math.max(leftMean, rightMean);

    const floor = Math.max(maxMag * 0.025, localBg * 1.15);
    const excess = mag - floor;
    if (excess <= 0) continue;

    const freq = bin * binFreq;

    // Taper frequencies above 460 Hz (above open-chord fundamentals) to reduce 3rd/5th overtones
    const freqWeight =
      freq <= 460 ? 1.0 : Math.max(0.22, 1.0 - ((freq - 460) / (maxFreq - 460)) * 0.78);

    // Suppress isolated 3rd/5th harmonics (e.g. F#4=370Hz from B2, B4=494Hz from E3, C#5=554Hz from A2)
    // when their octave fundamental (f/2) is missing and f/3 is substantially stronger.
    let harmonicFactor = 1.0;
    if (freq > 300) {
      const sub2 = peakNearFreq(mags, freq / 2, binFreq, minBin, maxBin);
      const sub3 = peakNearFreq(mags, freq / 3, binFreq, minBin, maxBin);
      const sub5 = peakNearFreq(mags, freq / 5, binFreq, minBin, maxBin);
      if (sub2 < mag * 0.3 && (sub3 > mag * 1.4 || sub5 > mag * 1.4)) {
        harmonicFactor = 0.25;
      }
    }

    // Log compression reduces loudness disparity between booming open bass strings and treble 3rds
    const compressed = Math.log1p((excess / maxMag) * 16);

    const midiFloat = 69 + 12 * Math.log2(freq / a4Hz);
    const nearestMidi = Math.round(midiFloat);
    if (nearestMidi < midiMin || nearestMidi > midiMax) continue;

    const centDist = Math.abs(midiFloat - nearestMidi);
    const pitchWeight = Math.exp(-(centDist * centDist) / (2 * 0.35 * 0.35));

    midiWeights[nearestMidi - midiMin] += compressed * freqWeight * harmonicFactor * pitchWeight;
  }

  // Fold MIDI pitch energies into 12 pitch classes using dominant-octave + damped secondary octaves
  for (let pc = 0; pc < 12; pc++) {
    let maxOct = 0;
    let sumOct = 0;
    for (let midi = midiMin; midi <= midiMax; midi++) {
      if (((midi % 12) + 12) % 12 === pc) {
        const w = midiWeights[midi - midiMin];
        if (w > maxOct) maxOct = w;
        sumOct += w;
      }
    }
    chroma[pc] = maxOct + 0.22 * Math.max(0, sumOct - maxOct);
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
 * Uses the most recent up to 8192 samples zero-padded to 16384 for fast transient
 * responsiveness with 2.7 Hz bin spacing. Returns null when RMS is below silence gate.
 */
export function computeChromaFromTimeDomain(
  samples: Float32Array,
  sampleRate: number,
  options: { minRms?: number; a4Hz?: number } = {}
): ChromaResult | null {
  const minRms = options.minRms ?? 0.008;
  const a4Hz = options.a4Hz ?? 440;
  if (sampleRate <= 0 || samples.length === 0) return null;

  const analysisLen = Math.min(samples.length, 8192);
  const recentSlice =
    samples.length > analysisLen ? samples.subarray(samples.length - analysisLen) : samples;

  const rms = computeRms(recentSlice);
  if (rms < minRms) {
    return null;
  }

  const fftSize = Math.max(16384, nextPowerOfTwo(analysisLen));
  const power = computePowerSpectrum(recentSlice, fftSize);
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
