import {
  DspState,
  ParametricBand,
  SurroundSpeaker,
} from '@/src/types/audio';

export const ISO_32_FREQUENCIES: number[] = [
  20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630,
  800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300, 8000, 10000,
  12500, 16000, 20000, 22000,
];

export function formatFreqLabel(hz: number): string {
  if (hz >= 1000) {
    const k = hz / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(k < 10 ? 2 : 1).replace(/\.0$/, '')}k`;
  }
  return `${hz}`;
}

export const GRAPHIC_EQ_PRESETS: Record<string, number[]> = {
  Flat: new Array(32).fill(0),
  'Acoustic Reference': [
    0.5, 0.5, 1.0, 1.0, 0.8, 0.5, 0.2, 0, -0.3, -0.5, -0.6, -0.4, 0, 0.3, 0.5,
    0.7, 0.8, 0.9, 1.0, 1.2, 1.4, 1.5, 1.4, 1.2, 1.0, 1.1, 1.3, 1.6, 1.8, 1.5,
    1.0, 0.5,
  ],
  'Warm Analog': [
    2.0, 2.5, 3.0, 3.2, 3.0, 2.5, 2.0, 1.5, 1.0, 0.5, 0.2, 0, -0.2, -0.4, -0.5,
    -0.4, -0.2, 0, 0.2, 0.4, 0.5, 0.4, 0.2, 0, -0.3, -0.6, -0.8, -1.0, -1.2,
    -1.4, -1.6, -1.8,
  ],
  'Harman Reference': [
    2.5, 3.2, 3.8, 4.2, 4.0, 3.5, 2.8, 2.0, 1.2, 0.5, 0, -0.5, -0.6, -0.4, -0.2,
    0, 0.3, 0.8, 1.5, 2.2, 2.8, 3.0, 2.8, 2.2, 1.5, 1.0, 0.8, 0.6, 0.4, 0.2, 0,
    -0.5,
  ],
  'Vocal Presence': [
    -1.5, -1.5, -1.0, -0.8, -0.5, 0, 0, 0, -0.5, -1.0, -1.2, -1.0, -0.5, 0.2,
    0.8, 1.4, 2.0, 2.6, 3.0, 3.2, 3.0, 2.6, 2.2, 1.8, 1.4, 1.0, 0.8, 0.6, 0.4,
    0.2, 0, 0,
  ],
  'Club Sub': [
    4.5, 5.5, 6.0, 5.8, 5.0, 4.0, 2.8, 1.6, 0.5, -0.5, -1.0, -1.2, -1.0, -0.5,
    0, 0.4, 0.8, 1.0, 1.2, 1.5, 1.8, 2.2, 2.5, 2.8, 3.0, 2.8, 2.4, 2.0, 1.6,
    1.2, 0.8, 0.5,
  ],
  'Classical Hall': [
    1.0, 1.2, 1.4, 1.5, 1.2, 0.8, 0.5, 0.2, 0, 0, 0, 0, 0, 0.2, 0.4, 0.6, 0.8,
    0.9, 1.0, 1.1, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.4, 2.2, 1.8, 1.4, 1.0, 0.6,
  ],
  'Bright Air': [
    -0.5, -0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.2, 0.4, 0.6, 0.8, 1.2, 1.6,
    2.0, 2.4, 2.8, 3.2, 3.6, 4.0, 4.4, 4.8, 5.0, 4.8, 4.4, 3.8, 3.0,
  ],
  'Late Night': [
    3.5, 4.0, 4.2, 3.8, 3.2, 2.4, 1.5, 0.8, 0.2, 0, -0.4, -0.8, -0.6, -0.2, 0.2,
    0.5, 0.8, 1.0, 1.2, 1.0, 0.8, 0.6, 0.8, 1.2, 1.8, 2.2, 2.5, 2.4, 2.0, 1.5,
    1.0, 0.5,
  ],
};

export const PARAMETRIC_EQ_PRESETS: Record<string, ParametricBand[]> = {
  'Studio Neutral': [
    { id: 1, enabled: true, frequency: 32, gain: 0, q: 0.7, type: 'lowshelf' },
    { id: 2, enabled: true, frequency: 80, gain: 0, q: 1.0, type: 'peaking' },
    { id: 3, enabled: true, frequency: 240, gain: 0, q: 1.4, type: 'peaking' },
    { id: 4, enabled: true, frequency: 650, gain: 0, q: 1.2, type: 'peaking' },
    { id: 5, enabled: true, frequency: 1800, gain: 0, q: 1.1, type: 'peaking' },
    { id: 6, enabled: true, frequency: 4200, gain: 0, q: 1.4, type: 'peaking' },
    { id: 7, enabled: true, frequency: 8500, gain: 0, q: 1.2, type: 'peaking' },
    { id: 8, enabled: true, frequency: 14000, gain: 0, q: 0.7, type: 'highshelf' },
  ],
  'Mastering Tilt': [
    { id: 1, enabled: true, frequency: 45, gain: 1.8, q: 0.6, type: 'lowshelf' },
    { id: 2, enabled: true, frequency: 110, gain: 0.8, q: 0.9, type: 'peaking' },
    { id: 3, enabled: true, frequency: 280, gain: -1.1, q: 1.6, type: 'peaking' },
    { id: 4, enabled: true, frequency: 750, gain: 0.0, q: 1.0, type: 'peaking' },
    { id: 5, enabled: true, frequency: 2200, gain: 0.9, q: 1.1, type: 'peaking' },
    { id: 6, enabled: true, frequency: 5200, gain: 1.2, q: 1.3, type: 'peaking' },
    { id: 7, enabled: true, frequency: 9800, gain: 1.5, q: 0.9, type: 'peaking' },
    { id: 8, enabled: true, frequency: 15500, gain: 2.2, q: 0.65, type: 'highshelf' },
  ],
  'De-Boxy 250Hz Sculpt': [
    { id: 1, enabled: true, frequency: 38, gain: 1.5, q: 0.7, type: 'lowshelf' },
    { id: 2, enabled: true, frequency: 95, gain: 1.2, q: 1.2, type: 'peaking' },
    { id: 3, enabled: true, frequency: 250, gain: -3.4, q: 2.2, type: 'peaking' },
    { id: 4, enabled: true, frequency: 480, gain: -1.2, q: 1.8, type: 'peaking' },
    { id: 5, enabled: true, frequency: 1600, gain: 1.4, q: 1.2, type: 'peaking' },
    { id: 6, enabled: true, frequency: 3400, gain: 1.8, q: 1.4, type: 'peaking' },
    { id: 7, enabled: true, frequency: 6800, gain: -1.0, q: 3.0, type: 'peaking' },
    { id: 8, enabled: true, frequency: 12500, gain: 2.0, q: 0.7, type: 'highshelf' },
  ],
  'Sub-Harmonic Tightener': [
    { id: 1, enabled: true, frequency: 28, gain: -2.0, q: 0.8, type: 'lowshelf' },
    { id: 2, enabled: true, frequency: 58, gain: 3.2, q: 1.5, type: 'peaking' },
    { id: 3, enabled: true, frequency: 140, gain: -1.8, q: 1.8, type: 'peaking' },
    { id: 4, enabled: true, frequency: 500, gain: 0, q: 1.0, type: 'peaking' },
    { id: 5, enabled: true, frequency: 1500, gain: 0.6, q: 1.0, type: 'peaking' },
    { id: 6, enabled: true, frequency: 3800, gain: 1.1, q: 1.2, type: 'peaking' },
    { id: 7, enabled: true, frequency: 9000, gain: 1.0, q: 1.0, type: 'peaking' },
    { id: 8, enabled: true, frequency: 14500, gain: 1.4, q: 0.7, type: 'highshelf' },
  ],
  'De-Esser & Silk': [
    { id: 1, enabled: true, frequency: 50, gain: 1.2, q: 0.7, type: 'lowshelf' },
    { id: 2, enabled: true, frequency: 120, gain: 0.6, q: 1.0, type: 'peaking' },
    { id: 3, enabled: true, frequency: 300, gain: -0.8, q: 1.4, type: 'peaking' },
    { id: 4, enabled: true, frequency: 1200, gain: 1.0, q: 1.1, type: 'peaking' },
    { id: 5, enabled: true, frequency: 2800, gain: 1.6, q: 1.2, type: 'peaking' },
    { id: 6, enabled: true, frequency: 6400, gain: -3.2, q: 3.8, type: 'notch' },
    { id: 7, enabled: true, frequency: 10500, gain: 1.5, q: 1.2, type: 'peaking' },
    { id: 8, enabled: true, frequency: 16000, gain: 2.5, q: 0.65, type: 'highshelf' },
  ],
};

export interface ReverbPresetSpec {
  name: string;
  roomSizeSec: number;
  preDelayMs: number;
  hfDampingHz: number;
  earlyReflections: number;
  diffusion: number;
  wetMix: number;
}

export const REVERB_PRESETS: ReverbPresetSpec[] = [
  {
    name: 'Dry Studio',
    roomSizeSec: 0.35,
    preDelayMs: 6,
    hfDampingHz: 9500,
    earlyReflections: 35,
    diffusion: 55,
    wetMix: 8,
  },
  {
    name: 'Intimate Booth',
    roomSizeSec: 0.65,
    preDelayMs: 12,
    hfDampingHz: 7200,
    earlyReflections: 52,
    diffusion: 68,
    wetMix: 16,
  },
  {
    name: 'Acoustic Wood Room',
    roomSizeSec: 1.25,
    preDelayMs: 18,
    hfDampingHz: 6400,
    earlyReflections: 65,
    diffusion: 78,
    wetMix: 24,
  },
  {
    name: 'Concert Hall',
    roomSizeSec: 2.6,
    preDelayMs: 32,
    hfDampingHz: 5400,
    earlyReflections: 70,
    diffusion: 88,
    wetMix: 34,
  },
  {
    name: 'Cathedral',
    roomSizeSec: 4.8,
    preDelayMs: 55,
    hfDampingHz: 4200,
    earlyReflections: 58,
    diffusion: 94,
    wetMix: 44,
  },
  {
    name: 'Analog Plate',
    roomSizeSec: 1.9,
    preDelayMs: 8,
    hfDampingHz: 11200,
    earlyReflections: 82,
    diffusion: 96,
    wetMix: 28,
  },
  {
    name: 'Ambient Shimmer',
    roomSizeSec: 5.5,
    preDelayMs: 42,
    hfDampingHz: 14500,
    earlyReflections: 45,
    diffusion: 98,
    wetMix: 48,
  },
];

export const SURROUND_5_1_SPEAKERS: SurroundSpeaker[] = [
  { id: 'L', label: 'Front Left', azimuthDeg: -30, distanceM: 2.4, trimDb: 0, muted: false },
  { id: 'R', label: 'Front Right', azimuthDeg: 30, distanceM: 2.4, trimDb: 0, muted: false },
  { id: 'C', label: 'Center', azimuthDeg: 0, distanceM: 2.3, trimDb: 0, muted: false },
  { id: 'LFE', label: 'Subwoofer LFE', azimuthDeg: -12, distanceM: 2.5, trimDb: 1.5, muted: false },
  { id: 'LS', label: 'Surround Left', azimuthDeg: -115, distanceM: 2.2, trimDb: -1.0, muted: false },
  { id: 'RS', label: 'Surround Right', azimuthDeg: 115, distanceM: 2.2, trimDb: -1.0, muted: false },
];

export const SURROUND_7_1_SPEAKERS: SurroundSpeaker[] = [
  { id: 'L', label: 'Front Left', azimuthDeg: -30, distanceM: 2.5, trimDb: 0, muted: false },
  { id: 'R', label: 'Front Right', azimuthDeg: 30, distanceM: 2.5, trimDb: 0, muted: false },
  { id: 'C', label: 'Center', azimuthDeg: 0, distanceM: 2.4, trimDb: 0, muted: false },
  { id: 'LFE', label: 'Subwoofer LFE', azimuthDeg: 15, distanceM: 2.6, trimDb: 1.5, muted: false },
  { id: 'LS', label: 'Side Left', azimuthDeg: -92, distanceM: 2.1, trimDb: -0.5, muted: false },
  { id: 'RS', label: 'Side Right', azimuthDeg: 92, distanceM: 2.1, trimDb: -0.5, muted: false },
  { id: 'LRS', label: 'Rear Left', azimuthDeg: -145, distanceM: 2.6, trimDb: -1.5, muted: false },
  { id: 'RRS', label: 'Rear Right', azimuthDeg: 145, distanceM: 2.6, trimDb: -1.5, muted: false },
];

export interface SurroundPresetSpec {
  name: string;
  mode: '5.1' | '7.1';
  ambienceLevel: number;
  centerSpread: number;
  lfeCrossoverHz: number;
  speakers: SurroundSpeaker[];
}

export const SURROUND_PRESETS: SurroundPresetSpec[] = [
  {
    name: 'ITU-R BS.775 5.1 Standard',
    mode: '5.1',
    ambienceLevel: 38,
    centerSpread: 35,
    lfeCrossoverHz: 80,
    speakers: SURROUND_5_1_SPEAKERS,
  },
  {
    name: 'Cinema 7.1 Wide Stage',
    mode: '7.1',
    ambienceLevel: 48,
    centerSpread: 42,
    lfeCrossoverHz: 85,
    speakers: SURROUND_7_1_SPEAKERS,
  },
  {
    name: 'Nearfield Mastering 5.1',
    mode: '5.1',
    ambienceLevel: 22,
    centerSpread: 25,
    lfeCrossoverHz: 80,
    speakers: [
      { id: 'L', label: 'Front Left', azimuthDeg: -30, distanceM: 1.5, trimDb: 0, muted: false },
      { id: 'R', label: 'Front Right', azimuthDeg: 30, distanceM: 1.5, trimDb: 0, muted: false },
      { id: 'C', label: 'Center', azimuthDeg: 0, distanceM: 1.5, trimDb: -0.5, muted: false },
      { id: 'LFE', label: 'Subwoofer LFE', azimuthDeg: 0, distanceM: 1.6, trimDb: 0.5, muted: false },
      { id: 'LS', label: 'Surround Left', azimuthDeg: -110, distanceM: 1.5, trimDb: -2.0, muted: false },
      { id: 'RS', label: 'Surround Right', azimuthDeg: 110, distanceM: 1.5, trimDb: -2.0, muted: false },
    ],
  },
  {
    name: 'Rear Hall Wrap 7.1',
    mode: '7.1',
    ambienceLevel: 64,
    centerSpread: 50,
    lfeCrossoverHz: 95,
    speakers: [
      { id: 'L', label: 'Front Left', azimuthDeg: -38, distanceM: 3.0, trimDb: 0, muted: false },
      { id: 'R', label: 'Front Right', azimuthDeg: 38, distanceM: 3.0, trimDb: 0, muted: false },
      { id: 'C', label: 'Center', azimuthDeg: 0, distanceM: 2.8, trimDb: -0.5, muted: false },
      { id: 'LFE', label: 'Subwoofer LFE', azimuthDeg: -18, distanceM: 3.2, trimDb: 2.0, muted: false },
      { id: 'LS', label: 'Side Left', azimuthDeg: -88, distanceM: 2.7, trimDb: 0.5, muted: false },
      { id: 'RS', label: 'Side Right', azimuthDeg: 88, distanceM: 2.7, trimDb: 0.5, muted: false },
      { id: 'LRS', label: 'Rear Left', azimuthDeg: -150, distanceM: 3.4, trimDb: 0, muted: false },
      { id: 'RRS', label: 'Rear Right', azimuthDeg: 150, distanceM: 3.4, trimDb: 0, muted: false },
    ],
  },
];

export interface AudiophileMasterProfile {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  apply: (current: DspState) => Partial<DspState>;
}

export const AUDIOPHILE_PROFILES: AudiophileMasterProfile[] = [
  {
    id: 'audiophile-rich',
    name: 'Audiophile Rich Sound',
    subtitle: 'Class-A triode warmth · 96 kHz / 24-bit reference · zero listening fatigue',
    description:
      'Pairs the Acoustic Reference 32-band curve with gentle triode bass tube harmonics, 118% natural soundstage width, and Meier studio crossfeed.',
    apply: (current) => ({
      masterBypass: false,
      eqEnabled: true,
      eqMode: 'graphic',
      eqPresetName: 'Acoustic Reference',
      graphicBands: [...GRAPHIC_EQ_PRESETS['Acoustic Reference']],
      bassTuner: {
        ...current.bassTuner,
        enabled: true,
        cutoffFreq: 105,
        centerFreq: 48,
        subwooferType: 'planar',
        gainDb: 2.2,
        phaseInvert: false,
      },
      bassTube: {
        ...current.bassTube,
        enabled: true,
        lowPassFreq: 120,
        highPassFreq: 22,
        slope: 24,
        warmth: 28,
        tubeBias: 0.25,
        resonance: 24,
        mix: 35,
        outputDb: 0.5,
      },
      stereoEnhancer: {
        ...current.stereoEnhancer,
        enabled: true,
        width: 118,
        haasSpreadMs: 2.5,
        bassMonoFreq: 95,
        bassMonoEnabled: true,
      },
      reverb: {
        ...current.reverb,
        enabled: true,
        presetName: 'Acoustic Wood Room',
        roomSizeSec: 1.15,
        preDelayMs: 18,
        hfDampingHz: 6800,
        earlyReflections: 62,
        diffusion: 76,
        wetMix: 14,
      },
      voiceThickener: {
        ...current.voiceThickener,
        enabled: true,
        amount: 22,
        bodyFreq: 210,
        doublerMs: 4,
        harmonics: 20,
      },
      clarityEnhancer: {
        ...current.clarityEnhancer,
        enabled: true,
        amount: 32,
        airFreq: 9200,
        harmonicExciter: 24,
      },
      midEnhancer: {
        ...current.midEnhancer,
        enabled: true,
        gainDb: 1.4,
        focusFreq: 1250,
        q: 1.1,
        centerFocus: 30,
      },
      audiophile: {
        ...current.audiophile,
        activeProfileId: 'audiophile-rich',
        targetSampleRate: 96000,
        bitDepthMode: '32-float',
        oversampling: 4,
        limiterEnabled: true,
        limiterCeilingDb: -0.3,
        crossfeed: 'meier',
        channelAudit: 'stereo',
        analogNoiseFloorSuppression: true,
      },
    }),
  },
  {
    id: 'mastering-neutral',
    name: 'Mastering Engineer Neutral',
    subtitle: 'Ultra-linear 192 kHz / 64-bit float · flat phase-accurate reference',
    description:
      'Pure uncolored monitoring chain for critical mix evaluation, true-peak ceiling at -1.0 dBTP, and 8x oversampling precision.',
    apply: (current) => ({
      masterBypass: false,
      eqEnabled: true,
      eqMode: 'parametric',
      parametricPresetName: 'Studio Neutral',
      parametricBands: PARAMETRIC_EQ_PRESETS['Studio Neutral'].map((b) => ({ ...b })),
      bassTuner: { ...current.bassTuner, enabled: false },
      bassTube: { ...current.bassTube, enabled: false },
      stereoEnhancer: { ...current.stereoEnhancer, enabled: false, width: 100 },
      reverb: { ...current.reverb, enabled: false },
      voiceThickener: { ...current.voiceThickener, enabled: false },
      clarityEnhancer: { ...current.clarityEnhancer, enabled: false },
      midEnhancer: { ...current.midEnhancer, enabled: false },
      surround: { ...current.surround, mode: 'off' },
      audiophile: {
        ...current.audiophile,
        activeProfileId: 'mastering-neutral',
        targetSampleRate: 192000,
        bitDepthMode: '64-reference',
        oversampling: 8,
        limiterEnabled: true,
        limiterCeilingDb: -1.0,
        crossfeed: 'off',
        channelAudit: 'stereo',
        analogNoiseFloorSuppression: true,
      },
    }),
  },
  {
    id: 'vinyl-tube-console',
    name: 'Warm Vinyl Tube Console',
    subtitle: '2nd-order triode saturation · ported sub warmth · analog plate air',
    description:
      'Emulates a discrete Class-A tube console with soft top-end roll-off, weighted mid-bass bloom, and rich vocal chest density.',
    apply: (current) => ({
      masterBypass: false,
      eqEnabled: true,
      eqMode: 'graphic',
      eqPresetName: 'Warm Analog',
      graphicBands: [...GRAPHIC_EQ_PRESETS['Warm Analog']],
      bassTuner: {
        ...current.bassTuner,
        enabled: true,
        cutoffFreq: 125,
        centerFreq: 55,
        subwooferType: 'ported',
        gainDb: 3.5,
        phaseInvert: false,
      },
      bassTube: {
        ...current.bassTube,
        enabled: true,
        lowPassFreq: 145,
        highPassFreq: 24,
        slope: 12,
        warmth: 58,
        tubeBias: 0.45,
        resonance: 42,
        mix: 55,
        outputDb: 0,
      },
      stereoEnhancer: {
        ...current.stereoEnhancer,
        enabled: true,
        width: 110,
        haasSpreadMs: 1.5,
        bassMonoFreq: 120,
        bassMonoEnabled: true,
      },
      reverb: {
        ...current.reverb,
        enabled: true,
        presetName: 'Analog Plate',
        roomSizeSec: 1.65,
        preDelayMs: 10,
        hfDampingHz: 9200,
        earlyReflections: 74,
        diffusion: 90,
        wetMix: 18,
      },
      voiceThickener: {
        ...current.voiceThickener,
        enabled: true,
        amount: 38,
        bodyFreq: 195,
        doublerMs: 6,
        harmonics: 35,
      },
      clarityEnhancer: {
        ...current.clarityEnhancer,
        enabled: true,
        amount: 18,
        airFreq: 7800,
        harmonicExciter: 15,
      },
      midEnhancer: {
        ...current.midEnhancer,
        enabled: true,
        gainDb: 1.8,
        focusFreq: 920,
        q: 0.9,
        centerFocus: 40,
      },
      audiophile: {
        ...current.audiophile,
        activeProfileId: 'vinyl-tube-console',
        targetSampleRate: 88200,
        bitDepthMode: '24-studio',
        oversampling: 4,
        limiterEnabled: true,
        limiterCeilingDb: -0.3,
        crossfeed: 'subtle',
        channelAudit: 'stereo',
        analogNoiseFloorSuppression: false,
      },
    }),
  },
  {
    id: 'binaural-cinema-71',
    name: '7.1 Spatial Mastering Stage',
    subtitle: 'Calibrated 7.1 HRTF virtual room · acoustic hall reflections',
    description:
      'Engages the 7.1 surround speaker matrix with distance-compensated propagation timing and wide cinema envelopment.',
    apply: (current) => ({
      masterBypass: false,
      eqEnabled: true,
      eqMode: 'graphic',
      eqPresetName: 'Harman Reference',
      graphicBands: [...GRAPHIC_EQ_PRESETS['Harman Reference']],
      bassTuner: {
        ...current.bassTuner,
        enabled: true,
        cutoffFreq: 95,
        centerFreq: 42,
        subwooferType: 'horn',
        gainDb: 3.0,
        phaseInvert: false,
      },
      stereoEnhancer: {
        ...current.stereoEnhancer,
        enabled: true,
        width: 132,
        haasSpreadMs: 4,
        bassMonoFreq: 85,
        bassMonoEnabled: true,
      },
      reverb: {
        ...current.reverb,
        enabled: true,
        presetName: 'Concert Hall',
        roomSizeSec: 2.3,
        preDelayMs: 28,
        hfDampingHz: 5800,
        earlyReflections: 68,
        diffusion: 86,
        wetMix: 22,
      },
      surround: {
        ...current.surround,
        mode: '7.1',
        presetName: 'Cinema 7.1 Wide Stage',
        ambienceLevel: 48,
        centerSpread: 42,
        lfeCrossoverHz: 85,
        speakers: SURROUND_7_1_SPEAKERS.map((s) => ({ ...s })),
      },
      audiophile: {
        ...current.audiophile,
        activeProfileId: 'binaural-cinema-71',
        targetSampleRate: 96000,
        bitDepthMode: '32-float',
        oversampling: 4,
        limiterEnabled: true,
        limiterCeilingDb: -0.3,
        crossfeed: 'off',
        channelAudit: 'stereo',
        analogNoiseFloorSuppression: true,
      },
    }),
  },
];

export const INITIAL_DSP_STATE: DspState = {
  masterBypass: false,
  eqEnabled: true,
  eqMode: 'graphic',
  eqPresetName: 'Acoustic Reference',
  graphicBands: [...GRAPHIC_EQ_PRESETS['Acoustic Reference']],
  parametricPresetName: 'Studio Neutral',
  parametricBands: PARAMETRIC_EQ_PRESETS['Studio Neutral'].map((b) => ({ ...b })),
  bassTuner: {
    enabled: true,
    cutoffFreq: 105,
    centerFreq: 48,
    subwooferType: 'planar',
    gainDb: 2.0,
    phaseInvert: false,
  },
  bassTube: {
    enabled: false,
    lowPassFreq: 120,
    highPassFreq: 22,
    slope: 24,
    warmth: 32,
    tubeBias: 0.2,
    resonance: 26,
    mix: 40,
    outputDb: 0,
  },
  stereoEnhancer: {
    enabled: true,
    width: 112,
    haasSpreadMs: 2.0,
    bassMonoFreq: 95,
    bassMonoEnabled: true,
  },
  reverb: {
    enabled: false,
    presetName: 'Acoustic Wood Room',
    roomSizeSec: 1.25,
    preDelayMs: 18,
    hfDampingHz: 6400,
    earlyReflections: 65,
    diffusion: 78,
    wetMix: 20,
  },
  voiceThickener: {
    enabled: false,
    amount: 30,
    bodyFreq: 205,
    doublerMs: 5,
    harmonics: 25,
  },
  clarityEnhancer: {
    enabled: true,
    amount: 24,
    airFreq: 9200,
    harmonicExciter: 20,
  },
  midEnhancer: {
    enabled: false,
    gainDb: 1.5,
    focusFreq: 1200,
    q: 1.1,
    centerFocus: 30,
  },
  surround: {
    mode: 'off',
    presetName: 'ITU-R BS.775 5.1 Standard',
    roomWidthM: 5.2,
    ambienceLevel: 38,
    centerSpread: 35,
    lfeCrossoverHz: 80,
    speakers: SURROUND_5_1_SPEAKERS.map((s) => ({ ...s })),
  },
  audiophile: {
    activeProfileId: 'audiophile-rich',
    preampDb: 0,
    masterVolume: 0.85,
    targetSampleRate: 96000,
    bitDepthMode: '32-float',
    oversampling: 4,
    limiterEnabled: true,
    limiterCeilingDb: -0.3,
    crossfeed: 'subtle',
    channelAudit: 'stereo',
    phaseInvertLeft: false,
    phaseInvertRight: false,
    analogNoiseFloorSuppression: true,
  },
};
