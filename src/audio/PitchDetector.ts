export interface PitchDetectionResult {
  frequency: number;
  confidence: number;
  rms: number;
}

export interface YinOptions {
  minFreq?: number;
  maxFreq?: number;
  threshold?: number;
  minRms?: number;
}

export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    sumSq += s * s;
  }
  return Math.sqrt(sumSq / samples.length);
}

/**
 * Pure YIN monophonic pitch detector (70–700 Hz default).
 * No DOM or Web Audio dependencies; sampleRate is passed dynamically.
 */
export function detectPitchYIN(
  samples: Float32Array,
  sampleRate: number,
  options: YinOptions = {}
): PitchDetectionResult | null {
  const minFreq = options.minFreq ?? 70;
  const maxFreq = options.maxFreq ?? 700;
  const threshold = options.threshold ?? 0.15;
  const minRms = options.minRms ?? 0.008;

  const rms = computeRms(samples);
  if (rms < minRms || sampleRate <= 0) {
    return null;
  }

  const tauMin = Math.max(2, Math.floor(sampleRate / maxFreq));
  const tauMax = Math.min(Math.floor(samples.length / 2) - 2, Math.ceil(sampleRate / minFreq));

  if (tauMax <= tauMin) {
    return null;
  }

  const yinBuffer = new Float32Array(tauMax + 2);
  yinBuffer[0] = 1;

  // Step 1 & 2: Difference function + cumulative mean normalized difference
  let runningSum = 0;
  for (let tau = 1; tau <= tauMax + 1; tau++) {
    let diffSum = 0;
    const limit = samples.length - tau;
    for (let i = 0; i < limit; i++) {
      const delta = samples[i] - samples[i + tau];
      diffSum += delta * delta;
    }
    runningSum += diffSum;
    yinBuffer[tau] = runningSum > 0 ? (diffSum * tau) / runningSum : 1;
  }

  // Step 3: Absolute threshold search within [tauMin, tauMax]
  let tauEstimate = -1;
  for (let tau = tauMin; tau <= tauMax; tau++) {
    if (yinBuffer[tau] < threshold) {
      while (tau + 1 <= tauMax && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback to global minimum if no dip crossed threshold cleanly
  if (tauEstimate === -1) {
    let minVal = Infinity;
    for (let tau = tauMin; tau <= tauMax; tau++) {
      if (yinBuffer[tau] < minVal) {
        minVal = yinBuffer[tau];
        tauEstimate = tau;
      }
    }
    if (minVal > 0.35 || tauEstimate === -1) {
      return null;
    }
  }

  // Step 4: Parabolic interpolation around tauEstimate
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < tauMax) {
    const s0 = yinBuffer[tauEstimate - 1];
    const s1 = yinBuffer[tauEstimate];
    const s2 = yinBuffer[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-12) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const frequency = sampleRate / betterTau;
  if (frequency < minFreq || frequency > maxFreq || !Number.isFinite(frequency)) {
    return null;
  }

  const confidence = Math.max(0, Math.min(1, 1 - yinBuffer[tauEstimate]));
  return { frequency, confidence, rms };
}

/**
 * Median filter over recent frames (default 5 frames) to stabilize needle display.
 */
export function medianFilter(values: readonly number[], windowSize = 5): number {
  if (values.length === 0) return 0;
  const slice = values.slice(-windowSize).sort((a, b) => a - b);
  const mid = Math.floor(slice.length / 2);
  if (slice.length % 2 === 1) {
    return slice[mid];
  }
  return (slice[mid - 1] + slice[mid]) / 2;
}
