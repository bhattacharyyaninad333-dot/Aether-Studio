export type NavSection =
  | 'now-playing'
  | 'all-songs'
  | 'artists'
  | 'albums'
  | 'folders'
  | 'fx-studio'
  | 'settings';

export type FxSubTab =
  | 'equalizer'
  | 'bass-dynamics'
  | 'vocal-clarity'
  | 'spatial-reverb'
  | 'surround'
  | 'audiophile-output';

export type SynthStyle =
  | 'analog-tape'
  | 'chamber-strings'
  | 'sub-horizon'
  | 'felt-piano'
  | 'nordic-modular';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  folder: string;
  duration: number; // seconds
  sampleRateLabel: string; // e.g. "96 kHz"
  bitDepthLabel: string; // e.g. "24-bit"
  format: string; // e.g. "FLAC"
  coverArt: string;
  trackNumber: number;
  year: number;
  bpm: number;
  rootMidi?: number;
  synthStyle?: SynthStyle;
  isLocal?: boolean;
  localUrl?: string;
}

export type EqMode = 'graphic' | 'parametric';

export type ParametricFilterType =
  | 'peaking'
  | 'lowshelf'
  | 'highshelf'
  | 'notch'
  | 'bandpass';

export interface ParametricBand {
  id: number;
  enabled: boolean;
  frequency: number; // 20 - 22000 Hz
  gain: number; // -15 to +15 dB
  q: number; // 0.2 to 12
  type: ParametricFilterType;
}

export type SubwooferType =
  | 'sealed'
  | 'ported'
  | 'bandpass'
  | 'horn'
  | 'planar';

export interface BassTunerConfig {
  enabled: boolean;
  cutoffFreq: number; // 30 - 250 Hz
  centerFreq: number; // 20 - 160 Hz
  subwooferType: SubwooferType;
  gainDb: number; // 0 - 12 dB
  phaseInvert: boolean;
}

export type CrossoverSlope = 12 | 24 | 48;

export interface BassTubeConfig {
  enabled: boolean;
  lowPassFreq: number; // 40 - 220 Hz
  highPassFreq: number; // 15 - 55 Hz (subsonic)
  slope: CrossoverSlope;
  warmth: number; // 0 - 100 %
  tubeBias: number; // -1 to +1
  resonance: number; // 0 - 100 %
  mix: number; // 0 - 100 %
  outputDb: number; // -6 to +6 dB
}

export interface StereoEnhancerConfig {
  enabled: boolean;
  width: number; // 0 - 200 % (100 = neutral)
  haasSpreadMs: number; // 0 - 25 ms
  bassMonoFreq: number; // 40 - 200 Hz
  bassMonoEnabled: boolean;
}

export interface ReverbConfig {
  enabled: boolean;
  presetName: string;
  roomSizeSec: number; // 0.2 - 6.0 s
  preDelayMs: number; // 0 - 120 ms
  hfDampingHz: number; // 1000 - 18000 Hz
  earlyReflections: number; // 0 - 100 %
  diffusion: number; // 0 - 100 %
  wetMix: number; // 0 - 100 %
}

export interface VoiceThickenerConfig {
  enabled: boolean;
  amount: number; // 0 - 100 %
  bodyFreq: number; // 120 - 340 Hz
  doublerMs: number; // 0 - 20 ms
  harmonics: number; // 0 - 100 %
}

export interface ClarityEnhancerConfig {
  enabled: boolean;
  amount: number; // 0 - 100 %
  airFreq: number; // 3500 - 14000 Hz
  harmonicExciter: number; // 0 - 100 %
}

export interface MidEnhancerConfig {
  enabled: boolean;
  gainDb: number; // -6 to +9 dB
  focusFreq: number; // 500 - 3000 Hz
  q: number; // 0.4 - 4.0
  centerFocus: number; // 0 - 100 %
}

export type SurroundMode = 'off' | '5.1' | '7.1';

export type SpeakerRole =
  | 'L'
  | 'R'
  | 'C'
  | 'LFE'
  | 'LS'
  | 'RS'
  | 'LRS'
  | 'RRS';

export interface SurroundSpeaker {
  id: SpeakerRole;
  label: string;
  azimuthDeg: number; // -180 to +180 (0 = straight ahead, -90 = left, +90 = right)
  distanceM: number; // 0.5 to 6.0 meters
  trimDb: number; // -12 to +6 dB
  muted: boolean;
}

export interface SurroundConfig {
  mode: SurroundMode;
  presetName: string;
  roomWidthM: number;
  ambienceLevel: number; // 0 - 100 %
  centerSpread: number; // 0 - 100 %
  lfeCrossoverHz: number; // 60 - 140 Hz
  speakers: SurroundSpeaker[];
}

export type TargetSampleRate = 44100 | 48000 | 88200 | 96000 | 192000;
export type BitDepthMode = '16-tpdf' | '24-studio' | '32-float' | '64-reference';
export type OversamplingRate = 1 | 2 | 4 | 8;
export type ChannelAuditMode = 'stereo' | 'swap' | 'mono' | 'side-only';
export type CrossfeedMode = 'off' | 'subtle' | 'meier';
export type LimiterCeiling = -0.1 | -0.3 | -1.0 | 0;

export interface AudiophileOutputConfig {
  activeProfileId: string;
  preampDb: number; // -12 to +12 dB
  masterVolume: number; // 0 to 1
  targetSampleRate: TargetSampleRate;
  bitDepthMode: BitDepthMode;
  oversampling: OversamplingRate;
  limiterEnabled: boolean;
  limiterCeilingDb: LimiterCeiling;
  crossfeed: CrossfeedMode;
  channelAudit: ChannelAuditMode;
  phaseInvertLeft: boolean;
  phaseInvertRight: boolean;
  analogNoiseFloorSuppression: boolean;
}

export interface DspState {
  masterBypass: boolean;
  eqEnabled: boolean;
  eqMode: EqMode;
  eqPresetName: string;
  graphicBands: number[]; // 32 bands, -15 to +15 dB
  parametricPresetName: string;
  parametricBands: ParametricBand[]; // 8 bands
  bassTuner: BassTunerConfig;
  bassTube: BassTubeConfig;
  stereoEnhancer: StereoEnhancerConfig;
  reverb: ReverbConfig;
  voiceThickener: VoiceThickenerConfig;
  clarityEnhancer: ClarityEnhancerConfig;
  midEnhancer: MidEnhancerConfig;
  surround: SurroundConfig;
  audiophile: AudiophileOutputConfig;
}

export interface AudioMeterSnapshot {
  rmsL: number; // dBFS (-60 to 0)
  rmsR: number;
  peakL: number;
  peakR: number;
  lufsIntegrated: number;
  correlation: number; // -1 to +1
  spectrum: Uint8Array;
}
