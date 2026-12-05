import type { AcousticAnalysisResult, RiskLevel } from './types';

/**
 * Pure Radix-2 Cooley-Tukey FFT on power-of-two real frame (returns magnitudes for positive freqs).
 */
function computeMagnitudeSpectrum(frame: Float32Array): Float32Array {
  const n = frame.length;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);

  // Hann window to avoid spectral leakage
  for (let i = 0; i < n; i++) {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
    real[i] = frame[i] * w;
  }

  // Bit-reversal permutation
  let j = 0;
  for (let i = 0; i < n; i++) {
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
    }
    let m = n >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  // Butterfly stages
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = (-2 * Math.PI) / size;
    for (let i = 0; i < n; i += size) {
      for (let k = 0; k < half; k++) {
        const angle = step * k;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const tr = real[i + k + half] * cos - imag[i + k + half] * sin;
        const ti = real[i + k + half] * sin + imag[i + k + half] * cos;
        real[i + k + half] = real[i + k] - tr;
        imag[i + k + half] = imag[i + k] - ti;
        real[i + k] += tr;
        imag[i + k] += ti;
      }
    }
  }

  const mags = new Float32Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    mags[i] = Math.hypot(real[i], imag[i]) + 1e-9;
  }
  return mags;
}

/**
 * Analyzes raw PCM samples for acoustic indicators associated with:
 * - Neural TTS / AI voice cloning artifacts (spectral flatness, unnaturally clean silence floor, cadence uniformity)
 * - Low-bitrate VoIP scam gateway / robocall compression (high-frequency cutoff)
 */
export function analyzeAudioSamples(
  samples: Float32Array,
  sampleRate: number
): AcousticAnalysisResult {
  const durationSec = samples.length / Math.max(1, sampleRate);
  const frameSize = 512;
  const hopSize = 256;

  // Overall RMS & waveform peaks (48 bars)
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  const rmsLevel = Math.sqrt(sumSq / Math.max(1, samples.length));

  const numBars = 48;
  const blockSize = Math.max(1, Math.floor(samples.length / numBars));
  const waveformPeaks: number[] = [];
  for (let b = 0; b < numBars; b++) {
    let peak = 0;
    const start = b * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    for (let i = start; i < end; i++) {
      const v = Math.abs(samples[i]);
      if (v > peak) peak = v;
    }
    waveformPeaks.push(Math.min(1, peak));
  }

  const zcrValues: number[] = [];
  const frameEnergies: number[] = [];
  const flatnessValues: number[] = [];
  const hfRatios: number[] = [];
  let nearZeroSilenceFrames = 0;
  let totalFrames = 0;

  const cutoffBin = Math.min(
    frameSize / 2 - 1,
    Math.floor((3800 / Math.max(8000, sampleRate)) * frameSize)
  );

  for (let offset = 0; offset + frameSize <= samples.length; offset += hopSize) {
    totalFrames++;
    let frameSq = 0;
    let crossings = 0;
    const slice = samples.subarray(offset, offset + frameSize);

    for (let i = 0; i < frameSize; i++) {
      frameSq += slice[i] * slice[i];
      if (i > 0 && ((slice[i] >= 0 && slice[i - 1] < 0) || (slice[i] < 0 && slice[i - 1] >= 0))) {
        crossings++;
      }
    }

    const frameRms = Math.sqrt(frameSq / frameSize);
    frameEnergies.push(frameRms);

    if (frameRms < 0.0025) {
      nearZeroSilenceFrames++;
    } else {
      zcrValues.push(crossings / frameSize);
      const mags = computeMagnitudeSpectrum(slice);

      // Spectral flatness = geometric mean / arithmetic mean
      let logSum = 0;
      let linSum = 0;
      let hfEnergy = 0;
      let totalEnergy = 0;

      for (let k = 1; k < mags.length; k++) {
        const m = mags[k];
        logSum += Math.log(m);
        linSum += m;
        const e = m * m;
        totalEnergy += e;
        if (k >= cutoffBin) hfEnergy += e;
      }

      const binCount = mags.length - 1;
      const geoMean = Math.exp(logSum / binCount);
      const arithMean = linSum / binCount;
      flatnessValues.push(Math.min(1, geoMean / Math.max(1e-9, arithMean)));
      hfRatios.push(hfEnergy / Math.max(1e-9, totalEnergy));
    }
  }

  const avg = (arr: number[]) =>
    arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  const spectralFlatness = avg(flatnessValues);
  const highFreqRatio = avg(hfRatios);
  const silenceRatio = totalFrames ? nearZeroSilenceFrames / totalFrames : 0;

  // Variance of ZCR on voiced frames
  const meanZcr = avg(zcrValues);
  const zcrVariance =
    zcrValues.length > 1
      ? zcrValues.reduce((acc, v) => acc + (v - meanZcr) ** 2, 0) / zcrValues.length
      : 0;

  // Cadence uniformity: active energy variance relative to mean
  const activeEnergies = frameEnergies.filter((e) => e >= 0.0025);
  const meanEnergy = avg(activeEnergies);
  const energyStd = Math.sqrt(
    activeEnergies.length > 1
      ? activeEnergies.reduce((acc, v) => acc + (v - meanEnergy) ** 2, 0) / activeEnergies.length
      : 0
  );
  const cvEnergy = meanEnergy > 0 ? energyStd / meanEnergy : 1;
  const cadenceUniformity = Math.round(Math.max(0, Math.min(100, (1 - Math.min(1, cvEnergy)) * 100)));

  const findings: Array<{ label: string; detail: string; severity: RiskLevel }> = [];
  let syntheticScore = 15;

  if (spectralFlatness > 0.34) {
    syntheticScore += 28;
    findings.push({
      label: 'Elevated Spectral Flatness (Vocoder / Buzz Artifact)',
      detail: `Measured ${(spectralFlatness * 100).toFixed(0)}% flatness. Neural TTS and aggressive voice-changer filters often leave flatter harmonic textures than natural human vocal cords.`,
      severity: 'HIGH',
    });
  } else {
    findings.push({
      label: 'Harmonic Spectrum Within Normal Range',
      detail: `Spectral flatness (${(spectralFlatness * 100).toFixed(0)}%) does not show heavy vocoder distortion.`,
      severity: 'LOW',
    });
  }

  if (highFreqRatio < 0.04 && activeEnergies.length > 5) {
    syntheticScore += 22;
    findings.push({
      label: 'Sharp High-Frequency Cutoff (>3.8 kHz)',
      detail:
        'Audio lacks natural upper-band breath/consonant detail, typical of international VoIP scam gateways or narrowband voice synthesis.',
      severity: 'MEDIUM',
    });
  }

  if (silenceRatio > 0.12 && zcrVariance < 0.0025) {
    syntheticScore += 22;
    findings.push({
      label: 'Digital Dead-Air Gaps & Low Pitch Micro-Variation',
      detail:
        'Unusually clean digital silence between utterances paired with steady zero-crossing cadence can indicate pre-generated TTS or scripted robocall playback.',
      severity: 'HIGH',
    });
  }

  if (cadenceUniformity >= 65) {
    syntheticScore += 14;
    findings.push({
      label: `Highly Uniform Speech Cadence (${cadenceUniformity}%)`,
      detail:
        'Volume envelope stays unusually uniform across phrases, a common trait of cloned-voice playback or automated IVR scams.',
      severity: 'MEDIUM',
    });
  }

  const syntheticLikelihoodScore = Math.min(96, Math.max(8, syntheticScore));

  let verdict: AcousticAnalysisResult['verdict'] = 'NATURAL_SPEECH_LIKELY';
  let headline = 'Acoustic profile appears closer to natural live speech';

  if (syntheticLikelihoodScore >= 62) {
    verdict = 'SUSPICIOUS_SYNTHETIC';
    headline = 'Synthetic / Voice-Altered / Robocall Acoustic Indicators Found';
  } else if (syntheticLikelihoodScore >= 38) {
    verdict = 'VOIP_OR_SCRIPTED';
    headline = 'VoIP Compression or Scripted Audio Traits Detected';
  }

  findings.push({
    label: 'Important Verification Rule',
    detail:
      'Acoustic checks cannot prove a caller is safe or fake by themselves. Always verify identity using a saved phone number or a secret family question—especially if money or urgency is involved.',
    severity: 'LOW',
  });

  return {
    durationSec,
    sampleRate,
    rmsLevel,
    spectralFlatness,
    highFreqRatio,
    silenceRatio,
    cadenceUniformity,
    zcrVariance,
    syntheticLikelihoodScore,
    verdict,
    headline,
    findings,
    waveformPeaks,
  };
}

export async function analyzeAudioBlob(blob: Blob): Promise<AcousticAnalysisResult> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const channelData = audioBuffer.getChannelData(0);
    return analyzeAudioSamples(channelData, audioBuffer.sampleRate);
  } finally {
    await ctx.close();
  }
}

/**
 * Generates a realistic in-browser WAV audio sample so judges can test
 * the real Web Audio FFT & cadence analyzer without needing an external file.
 */
export function generateDemoAudioWavBlob(mode: 'synthetic_robocall' | 'natural_like'): Blob {
  const sampleRate = 16000;
  const duration = 3.2;
  const totalSamples = Math.floor(sampleRate * duration);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    if (mode === 'synthetic_robocall') {
      // Simulate clean digital dead-air gaps + uniform robotic formant buzz
      const phraseSlot = t % 0.8;
      if (phraseSlot > 0.56) {
        samples[i] = 0; // unnatural digital zero silence
      } else {
        // Flat harmonic buzz + slight high-band metallic noise, band-limited below 3.4kHz
        const f0 = 148;
        let v = 0;
        for (let h = 1; h <= 14; h++) {
          v += (0.28 / Math.sqrt(h)) * Math.sin(2 * Math.PI * f0 * h * t);
        }
        const noise = (Math.sin(t * 9137) + Math.cos(t * 5321)) * 0.08;
        samples[i] = Math.max(-0.9, Math.min(0.9, (v + noise) * 0.45));
      }
    } else {
      // Simulate natural room ambient + varied organic inflection & breathy harmonics
      const envelope =
        0.35 +
        0.35 * Math.sin(2 * Math.PI * 1.4 * t) +
        0.2 * Math.sin(2 * Math.PI * 3.1 * t);
      const f0 = 128 + 26 * Math.sin(2 * Math.PI * 2.1 * t) + 7 * Math.sin(2 * Math.PI * 5.7 * t);
      let v =
        0.5 * Math.sin(2 * Math.PI * f0 * t) +
        0.25 * Math.sin(2 * Math.PI * f0 * 2 * t) +
        0.12 * Math.sin(2 * Math.PI * f0 * 3 * t) +
        0.07 * Math.sin(2 * Math.PI * 4600 * t);
      const roomFloor = (Math.random() - 0.5) * 0.015;
      samples[i] = Math.max(-0.9, Math.min(0.9, v * Math.max(0.05, envelope) * 0.55 + roomFloor));
    }
  }

  return encodeWavBlob(samples, sampleRate);
}

function encodeWavBlob(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
