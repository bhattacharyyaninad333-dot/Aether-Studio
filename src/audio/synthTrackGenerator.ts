import { SynthStyle, Track } from '@/src/types/audio';

const bufferCache = new Map<string, AudioBuffer>();

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Deterministic pseudo-random generator for crisp tape grain / percussion transients
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getChordProgression(rootMidi: number, style: SynthStyle): number[][] {
  if (style === 'chamber-strings') {
    return [
      [rootMidi, rootMidi + 3, rootMidi + 7, rootMidi + 10],
      [rootMidi - 4, rootMidi, rootMidi + 3, rootMidi + 7],
      [rootMidi - 2, rootMidi + 2, rootMidi + 5, rootMidi + 10],
      [rootMidi - 5, rootMidi - 1, rootMidi + 2, rootMidi + 7],
    ];
  }
  if (style === 'sub-horizon') {
    return [
      [rootMidi, rootMidi + 7, rootMidi + 10, rootMidi + 14],
      [rootMidi - 2, rootMidi + 5, rootMidi + 9, rootMidi + 12],
      [rootMidi - 5, rootMidi + 2, rootMidi + 7, rootMidi + 10],
      [rootMidi - 7, rootMidi, rootMidi + 5, rootMidi + 9],
    ];
  }
  if (style === 'felt-piano') {
    return [
      [rootMidi, rootMidi + 4, rootMidi + 7, rootMidi + 11],
      [rootMidi - 3, rootMidi + 2, rootMidi + 7, rootMidi + 11],
      [rootMidi - 5, rootMidi, rootMidi + 4, rootMidi + 9],
      [rootMidi - 7, rootMidi - 3, rootMidi + 2, rootMidi + 7],
    ];
  }
  // analog-tape or nordic-modular
  return [
    [rootMidi, rootMidi + 3, rootMidi + 7, rootMidi + 14],
    [rootMidi + 5, rootMidi + 8, rootMidi + 12, rootMidi + 17],
    [rootMidi + 3, rootMidi + 7, rootMidi + 10, rootMidi + 15],
    [rootMidi - 2, rootMidi + 2, rootMidi + 7, rootMidi + 12],
  ];
}

/**
 * Generates a full-spectrum, rich stereo AudioBuffer for built-in audiophile tracks
 * so every DSP module (sub-bass 20-80Hz, warm low-mids 150-350Hz, vocal-like formants 500-2.5kHz,
 * crisp transients & air 4k-18kHz, and stereo separation) has authentic musical material to sculpt.
 */
export function renderTrackAudioBuffer(
  ctx: BaseAudioContext,
  track: Track
): AudioBuffer {
  const cacheKey = `${track.id}-${ctx.sampleRate}`;
  const cached = bufferCache.get(cacheKey);
  if (cached) return cached;

  const sampleRate = ctx.sampleRate;
  const duration = Math.min(Math.max(track.duration, 24), 48);
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const style: SynthStyle = track.synthStyle ?? 'analog-tape';
  const rootMidi = track.rootMidi ?? 48;
  const bpm = track.bpm || 84;
  const beatSec = 60 / bpm;
  const barSec = beatSec * 4;
  const chords = getChordProgression(rootMidi, style);
  const rand = mulberry32(track.trackNumber * 7919 + rootMidi * 31);

  // Pre-compute random phase offsets for lush stereo ensemble detuning
  const detuneL = [-0.004, 0.0025, -0.006, 0.005];
  const detuneR = [0.0042, -0.003, 0.0055, -0.0045];

  // Low-pass / formant filter state variables for natural acoustic decay
  let lpL = 0;
  let lpR = 0;
  let airNoiseL = 0;
  let airNoiseR = 0;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barSec) % chords.length;
    const chord = chords[barIdx];
    const barPos = (t % barSec) / barSec; // 0..1
    const beatPos = (t % beatSec) / beatSec; // 0..1
    const eighthPos = (t % (beatSec * 0.5)) / (beatSec * 0.5);

    // Smooth fade-in and fade-out
    const masterEnv =
      Math.min(1, t / 0.6) * Math.min(1, (duration - t) / 1.5);

    // 1. Deep Sub-Bass Fundamental (35Hz - 75Hz) + 2nd harmonic warmth
    const subFreq = midiToHz(chord[0] - 12);
    const subEnv =
      style === 'sub-horizon'
        ? Math.exp(-beatPos * 1.4) * 0.42 + 0.18
        : Math.exp(-barPos * 1.8) * 0.34 + 0.14;
    const subWave =
      Math.sin(2 * Math.PI * subFreq * t) * 0.78 +
      Math.sin(2 * Math.PI * subFreq * 2 * t) * 0.18 +
      Math.sin(2 * Math.PI * subFreq * 3 * t) * 0.04;

    // 2. Warm Midrange Chord Pad / Vocal-Formant Choir Layer (200Hz - 1.6kHz)
    let padL = 0;
    let padR = 0;
    const swell = 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, barPos * 1.15));

    for (let c = 0; c < chord.length; c++) {
      const f = midiToHz(chord[c] + (style === 'felt-piano' ? 12 : 0));
      const fL = f * (1 + detuneL[c]);
      const fR = f * (1 + detuneR[c]);

      if (style === 'chamber-strings') {
        // Bowed string harmonics with slow vibrato
        const vib = Math.sin(2 * Math.PI * 4.8 * t + c) * 0.003;
        padL +=
          (Math.sin(2 * Math.PI * fL * (1 + vib) * t) * 0.5 +
            Math.sin(2 * Math.PI * fL * 2 * (1 + vib) * t) * 0.25 +
            Math.sin(2 * Math.PI * fL * 3 * t) * 0.12 +
            Math.sin(2 * Math.PI * fL * 4 * t) * 0.06) *
          0.16;
        padR +=
          (Math.sin(2 * Math.PI * fR * (1 - vib) * t) * 0.5 +
            Math.sin(2 * Math.PI * fR * 2 * (1 - vib) * t) * 0.25 +
            Math.sin(2 * Math.PI * fR * 3 * t) * 0.12 +
            Math.sin(2 * Math.PI * fR * 4 * t) * 0.06) *
          0.16;
      } else {
        // Warm electric piano / analog pad harmonics
        padL +=
          (Math.sin(2 * Math.PI * fL * t) * 0.65 +
            Math.sin(2 * Math.PI * fL * 2 * t) * 0.22 +
            Math.sin(2 * Math.PI * fL * 3 * t) * 0.08) *
          0.15;
        padR +=
          (Math.sin(2 * Math.PI * fR * t) * 0.65 +
            Math.sin(2 * Math.PI * fR * 2 * t) * 0.22 +
            Math.sin(2 * Math.PI * fR * 3 * t) * 0.08) *
          0.15;
      }
    }

    // 3. Stereo Arpeggiated Pluck / Felt Hammer Motif (800Hz - 6kHz transients)
    const stepIndex = Math.floor(t / (beatSec * 0.5)) % 8;
    const arpNote = chord[stepIndex % chord.length] + (stepIndex >= 4 ? 24 : 12);
    const arpFreq = midiToHz(arpNote);
    const arpDecay =
      style === 'felt-piano'
        ? Math.exp(-eighthPos * 4.5)
        : Math.exp(-eighthPos * 6.5);
    const arpTone =
      Math.sin(2 * Math.PI * arpFreq * t) * 0.62 +
      Math.sin(2 * Math.PI * arpFreq * 2 * t) * 0.24 * Math.exp(-eighthPos * 10) +
      Math.sin(2 * Math.PI * arpFreq * 3 * t) * 0.10 * Math.exp(-eighthPos * 14);

    // Stereo ping-pong panning per arpeggio step
    const pan = 0.5 + 0.42 * Math.sin(stepIndex * 1.15);
    const arpL = arpTone * arpDecay * (1 - pan) * 0.34;
    const arpR = arpTone * arpDecay * pan * 0.34;

    // 4. Crisp Minimal Percussion / Brush Transient (Kick on 1 & 3, subtle air brush on offbeats)
    const beatInBar = Math.floor(t / beatSec) % 4;
    let kick = 0;
    if (beatInBar === 0 || beatInBar === 2 || (style === 'nordic-modular' && beatInBar === 3)) {
      const kickEnv = Math.exp(-beatPos * 14);
      const kickFreq = 46 + 90 * Math.exp(-beatPos * 28);
      kick = Math.sin(2 * Math.PI * kickFreq * (beatPos * beatSec)) * kickEnv * 0.38;
    }

    // Subtle high-frequency brush/shaker air (5kHz - 16kHz) for Clarity Enhancer & Reverb testing
    const white = rand() * 2 - 1;
    airNoiseL = white - 0.65 * airNoiseL;
    airNoiseR = (rand() * 2 - 1) - 0.65 * airNoiseR;
    const hatEnv = Math.exp(-eighthPos * 24) * (stepIndex % 2 === 1 ? 0.055 : 0.018);

    // Combine layers
    const rawL = subWave * subEnv + padL * swell + arpL + kick + airNoiseL * hatEnv;
    const rawR = subWave * subEnv + padR * swell + arpR + kick + airNoiseR * hatEnv;

    // Gentle analog one-pole smoothing to prevent aliasing
    const alpha = style === 'felt-piano' ? 0.55 : 0.72;
    lpL = lpL + alpha * (rawL - lpL);
    lpR = lpR + alpha * (rawR - lpR);

    // Soft analog saturation ceiling
    left[i] = Math.tanh(lpL * masterEnv * 0.92);
    right[i] = Math.tanh(lpR * masterEnv * 0.92);
  }

  bufferCache.set(cacheKey, buffer);
  return buffer;
}
