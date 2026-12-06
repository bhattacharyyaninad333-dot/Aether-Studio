import {
  AudioMeterSnapshot,
  DspState,
  SubwooferType,
} from '@/src/types/audio';
import { ISO_32_FREQUENCIES } from '@/src/data/presets';
import { renderTrackAudioBuffer } from '@/src/audio/synthTrackGenerator';
import { Track } from '@/src/types/audio';

function dbToGain(db: number): number {
  return Math.pow(10, db / 20);
}

function makeTubeCurve(warmthPct: number, bias: number): Float32Array<ArrayBuffer> {
  const samples = 2048;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const drive = 1 + (warmthPct / 100) * 6.5;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    const shifted = x + bias * 0.18;
    // Asymmetric triode soft-clipping minus DC bias offset
    const val = Math.tanh(shifted * drive) - Math.tanh(bias * 0.18 * drive);
    curve[i] = val / Math.max(1, Math.tanh(drive));
  }
  return curve;
}

function makeExciterCurve(amountPct: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = 1 + (amountPct / 100) * 4.5;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

function createImpulseResponse(
  ctx: AudioContext,
  durationSec: number,
  hfDampingHz: number,
  earlyReflectionsPct: number,
  diffusionPct: number
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(128, Math.floor(sampleRate * Math.min(Math.max(durationSec, 0.15), 6.5)));
  const ir = ctx.createBuffer(2, length, sampleRate);
  const L = ir.getChannelData(0);
  const R = ir.getChannelData(1);

  const erCount = Math.floor(4 + (earlyReflectionsPct / 100) * 14);
  const erWindow = Math.min(length, Math.floor(sampleRate * 0.08));
  const diffFactor = 0.25 + (diffusionPct / 100) * 0.75;

  // One-pole damping coefficient derived from hfDampingHz
  const dampCoeff = Math.exp((-2 * Math.PI * hfDampingHz) / sampleRate);
  let lpL = 0;
  let lpR = 0;

  for (let i = 0; i < length; i++) {
    const norm = i / length;
    const decay = Math.pow(1 - norm, 2.2) * Math.exp(-norm * 3.8);
    const nL = (Math.random() * 2 - 1) * diffFactor;
    const nR = (Math.random() * 2 - 1) * diffFactor;

    lpL = nL * (1 - dampCoeff) + lpL * dampCoeff;
    lpR = nR * (1 - dampCoeff) + lpR * dampCoeff;

    L[i] = lpL * decay;
    R[i] = lpR * decay;
  }

  // Inject early reflections
  for (let e = 0; e < erCount; e++) {
    const pos = Math.floor(((e + 1) / (erCount + 1)) * erWindow);
    const amp = (earlyReflectionsPct / 100) * 0.55 * (1 - pos / erWindow);
    if (pos < length) {
      L[pos] += (e % 2 === 0 ? 1 : -0.7) * amp;
      R[pos] += (e % 2 === 1 ? 1 : -0.7) * amp;
    }
  }

  return ir;
}

export class AetherDspEngine {
  private ctx: AudioContext | null = null;
  private isInitialized = false;

  // Playback sources
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private currentBuffer: AudioBuffer | null = null;
  private mediaElement: HTMLAudioElement | null = null;
  private mediaElementSource: MediaElementAudioSourceNode | null = null;
  private currentTrack: Track | null = null;
  private playing = false;
  private startedAtCtxTime = 0;
  private pausedOffset = 0;
  private onEndedCallback: (() => void) | null = null;

  // DSP Nodes
  private inputNode!: GainNode;
  private bypassDryGain!: GainNode;
  private wetChainIn!: GainNode;
  private wetChainOut!: GainNode;

  // 32-band Graphic EQ
  private graphicFilters: BiquadFilterNode[] = [];

  // 8-band Parametric EQ
  private parametricFilters: BiquadFilterNode[] = [];

  // Bass Tuner
  private bassTunerShelf!: BiquadFilterNode;
  private bassTunerResonance!: BiquadFilterNode;
  private bassTunerLowPass!: BiquadFilterNode;
  private bassTunerPhaseGain!: GainNode;

  // Bass Tube Effect (Parallel Crossover + Triode Saturation)
  private bassTubeDryGain!: GainNode;
  private bassTubeHpf1!: BiquadFilterNode;
  private bassTubeHpf2!: BiquadFilterNode;
  private bassTubeLpf1!: BiquadFilterNode;
  private bassTubeLpf2!: BiquadFilterNode;
  private bassTubeResonance!: BiquadFilterNode;
  private bassTubeShaper!: WaveShaperNode;
  private bassTubeWetGain!: GainNode;
  private bassTubeSum!: GainNode;

  // Voice Thickener (Formant Boost + Micro-Doubler)
  private voiceFormantFilter!: BiquadFilterNode;
  private voiceDoublerDelay!: DelayNode;
  private voiceDoublerGain!: GainNode;
  private voiceHarmonicGain!: GainNode;
  private voiceShaper!: WaveShaperNode;
  private voiceSum!: GainNode;

  // Mid Enhancer
  private midFilter!: BiquadFilterNode;

  // Clarity Enhancer
  private clarityAirShelf!: BiquadFilterNode;
  private clarityExciterHp!: BiquadFilterNode;
  private clarityExciterShaper!: WaveShaperNode;
  private clarityExciterGain!: GainNode;
  private claritySum!: GainNode;

  // Stereo Enhancer (M/S Matrix + Haas + Bass Mono Anchor)
  private stereoSplitter!: ChannelSplitterNode;
  private stereoMerger!: ChannelMergerNode;
  private midSumGain!: GainNode;
  private sideGainL!: GainNode;
  private sideGainR!: GainNode;
  private haasDelayR!: DelayNode;
  private stereoOutGain!: GainNode;

  // Surround 5.1 / 7.1 Virtual Acoustic Matrix
  private surroundBypassGain!: GainNode;
  private surroundWetBus!: GainNode;
  private surroundChannelNodes: Array<{
    delay: DelayNode;
    gain: GainNode;
    panner: StereoPannerNode;
    lpf: BiquadFilterNode;
    isLfe: boolean;
  }> = [];
  private surroundSum!: GainNode;

  // Reverb
  private reverbDryGain!: GainNode;
  private reverbPreDelay!: DelayNode;
  private reverbConvolver!: ConvolverNode;
  private reverbDampFilter!: BiquadFilterNode;
  private reverbWetGain!: GainNode;
  private reverbSum!: GainNode;
  private lastReverbSignature = '';

  // Audiophile Output Stage (Crossfeed, Channel Audit, Limiter, Master)
  private crossfeedDelayLtoR!: DelayNode;
  private crossfeedDelayRtoL!: DelayNode;
  private crossfeedFilterLtoR!: BiquadFilterNode;
  private crossfeedFilterRtoL!: BiquadFilterNode;
  private crossfeedGainLtoR!: GainNode;
  private crossfeedGainRtoL!: GainNode;
  private auditSplitter!: ChannelSplitterNode;
  private auditMerger!: ChannelMergerNode;
  private auditGainLL!: GainNode;
  private auditGainLR!: GainNode;
  private auditGainRL!: GainNode;
  private auditGainRR!: GainNode;
  private limiterNode!: DynamicsCompressorNode;
  private masterGain!: GainNode;

  // Real-time Analysers
  private analyserMain!: AnalyserNode;
  private analyserSplitter!: ChannelSplitterNode;
  private analyserL!: AnalyserNode;
  private analyserR!: AnalyserNode;
  private spectrumBuf = new Uint8Array(256);
  private timeBufL = new Float32Array(1024);
  private timeBufR = new Float32Array(1024);

  private currentState: DspState | null = null;

  public setOnEnded(cb: () => void) {
    this.onEndedCallback = cb;
  }

  public getSampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  public ensureInitialized(state: DspState): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'playback' });
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.isInitialized) {
      this.buildGraph(this.ctx, state);
      this.isInitialized = true;
    }
    this.applyState(state);
    return this.ctx;
  }

  private buildGraph(ctx: AudioContext, state: DspState) {
    this.inputNode = ctx.createGain();
    this.bypassDryGain = ctx.createGain();
    this.wetChainIn = ctx.createGain();
    this.wetChainOut = ctx.createGain();

    // 1. 32-Band Graphic EQ
    let prev: AudioNode = this.wetChainIn;
    this.graphicFilters = ISO_32_FREQUENCIES.map((freq) => {
      const f = ctx.createBiquadFilter();
      f.type = 'peaking';
      f.frequency.value = freq;
      f.Q.value = 4.32; // ~1/3 octave bandwidth
      f.gain.value = 0;
      prev.connect(f);
      prev = f;
      return f;
    });

    // 2. 8-Band Parametric EQ
    this.parametricFilters = state.parametricBands.map((band) => {
      const f = ctx.createBiquadFilter();
      f.type = band.type;
      f.frequency.value = band.frequency;
      f.Q.value = band.q;
      f.gain.value = 0;
      prev.connect(f);
      prev = f;
      return f;
    });

    // 3. Bass Tuner
    this.bassTunerShelf = ctx.createBiquadFilter();
    this.bassTunerShelf.type = 'lowshelf';
    this.bassTunerResonance = ctx.createBiquadFilter();
    this.bassTunerResonance.type = 'peaking';
    this.bassTunerLowPass = ctx.createBiquadFilter();
    this.bassTunerLowPass.type = 'peaking';
    this.bassTunerPhaseGain = ctx.createGain();

    prev.connect(this.bassTunerShelf);
    this.bassTunerShelf.connect(this.bassTunerResonance);
    this.bassTunerResonance.connect(this.bassTunerLowPass);
    this.bassTunerLowPass.connect(this.bassTunerPhaseGain);
    prev = this.bassTunerPhaseGain;

    // 4. Bass Tube Effect (Parallel Crossover + Triode Saturation)
    this.bassTubeDryGain = ctx.createGain();
    this.bassTubeHpf1 = ctx.createBiquadFilter();
    this.bassTubeHpf1.type = 'highpass';
    this.bassTubeHpf2 = ctx.createBiquadFilter();
    this.bassTubeHpf2.type = 'highpass';
    this.bassTubeLpf1 = ctx.createBiquadFilter();
    this.bassTubeLpf1.type = 'lowpass';
    this.bassTubeLpf2 = ctx.createBiquadFilter();
    this.bassTubeLpf2.type = 'lowpass';
    this.bassTubeResonance = ctx.createBiquadFilter();
    this.bassTubeResonance.type = 'peaking';
    this.bassTubeShaper = ctx.createWaveShaper();
    this.bassTubeShaper.oversample = '4x';
    this.bassTubeWetGain = ctx.createGain();
    this.bassTubeSum = ctx.createGain();

    prev.connect(this.bassTubeDryGain);
    this.bassTubeDryGain.connect(this.bassTubeSum);

    prev.connect(this.bassTubeHpf1);
    this.bassTubeHpf1.connect(this.bassTubeHpf2);
    this.bassTubeHpf2.connect(this.bassTubeLpf1);
    this.bassTubeLpf1.connect(this.bassTubeLpf2);
    this.bassTubeLpf2.connect(this.bassTubeResonance);
    this.bassTubeResonance.connect(this.bassTubeShaper);
    this.bassTubeShaper.connect(this.bassTubeWetGain);
    this.bassTubeWetGain.connect(this.bassTubeSum);
    prev = this.bassTubeSum;

    // 5. Voice Thickener
    this.voiceFormantFilter = ctx.createBiquadFilter();
    this.voiceFormantFilter.type = 'peaking';
    this.voiceDoublerDelay = ctx.createDelay(0.05);
    this.voiceDoublerGain = ctx.createGain();
    this.voiceShaper = ctx.createWaveShaper();
    this.voiceHarmonicGain = ctx.createGain();
    this.voiceSum = ctx.createGain();

    prev.connect(this.voiceFormantFilter);
    this.voiceFormantFilter.connect(this.voiceSum);
    this.voiceFormantFilter.connect(this.voiceDoublerDelay);
    this.voiceDoublerDelay.connect(this.voiceDoublerGain);
    this.voiceDoublerGain.connect(this.voiceSum);
    this.voiceFormantFilter.connect(this.voiceShaper);
    this.voiceShaper.connect(this.voiceHarmonicGain);
    this.voiceHarmonicGain.connect(this.voiceSum);
    prev = this.voiceSum;

    // 6. Mid Enhancer
    this.midFilter = ctx.createBiquadFilter();
    this.midFilter.type = 'peaking';
    prev.connect(this.midFilter);
    prev = this.midFilter;

    // 7. Clarity Enhancer
    this.clarityAirShelf = ctx.createBiquadFilter();
    this.clarityAirShelf.type = 'highshelf';
    this.clarityExciterHp = ctx.createBiquadFilter();
    this.clarityExciterHp.type = 'highpass';
    this.clarityExciterShaper = ctx.createWaveShaper();
    this.clarityExciterGain = ctx.createGain();
    this.claritySum = ctx.createGain();

    prev.connect(this.clarityAirShelf);
    this.clarityAirShelf.connect(this.claritySum);
    prev.connect(this.clarityExciterHp);
    this.clarityExciterHp.connect(this.clarityExciterShaper);
    this.clarityExciterShaper.connect(this.clarityExciterGain);
    this.clarityExciterGain.connect(this.claritySum);
    prev = this.claritySum;

    // 8. Stereo Enhancer (M/S Matrix + Haas Micro-Delay)
    this.stereoSplitter = ctx.createChannelSplitter(2);
    this.stereoMerger = ctx.createChannelMerger(2);
    this.midSumGain = ctx.createGain();
    this.sideGainL = ctx.createGain();
    this.sideGainR = ctx.createGain();
    this.haasDelayR = ctx.createDelay(0.05);
    this.stereoOutGain = ctx.createGain();

    // Classic stereo matrix: direct + cross-blend for continuous width 0..200%
    prev.connect(this.stereoSplitter);
    // Mid sum helper & side difference via gain routing
    const lDirect = ctx.createGain();
    const rDirect = ctx.createGain();
    lDirect.gain.value = 1;
    rDirect.gain.value = 1;

    this.stereoSplitter.connect(lDirect, 0);
    this.stereoSplitter.connect(rDirect, 1);
    lDirect.connect(this.stereoMerger, 0, 0);
    rDirect.connect(this.haasDelayR);
    this.haasDelayR.connect(this.stereoMerger, 0, 1);

    // Cross-channel M/S width inject (negative = widen, positive = narrow to mono)
    this.stereoSplitter.connect(this.sideGainL, 1); // R into L
    this.stereoSplitter.connect(this.sideGainR, 0); // L into R
    this.sideGainL.connect(this.stereoMerger, 0, 0);
    this.sideGainR.connect(this.stereoMerger, 0, 1);
    this.stereoMerger.connect(this.stereoOutGain);
    this.midSumGain.gain.value = 1;
    prev = this.stereoOutGain;

    // 9. Surround 5.1 / 7.1 Virtual Acoustic Matrix (up to 8 virtual speakers)
    this.surroundBypassGain = ctx.createGain();
    this.surroundWetBus = ctx.createGain();
    this.surroundSum = ctx.createGain();

    prev.connect(this.surroundBypassGain);
    this.surroundBypassGain.connect(this.surroundSum);
    prev.connect(this.surroundWetBus);

    for (let i = 0; i < 8; i++) {
      const delay = ctx.createDelay(0.06);
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 18000;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const panner = ctx.createStereoPanner();

      this.surroundWetBus.connect(delay);
      delay.connect(lpf);
      lpf.connect(gain);
      gain.connect(panner);
      panner.connect(this.surroundSum);

      this.surroundChannelNodes.push({
        delay,
        gain,
        panner,
        lpf,
        isLfe: i === 3,
      });
    }
    prev = this.surroundSum;

    // 10. Reverb (Convolver + Pre-delay + Damping)
    this.reverbDryGain = ctx.createGain();
    this.reverbPreDelay = ctx.createDelay(0.2);
    this.reverbConvolver = ctx.createConvolver();
    this.reverbDampFilter = ctx.createBiquadFilter();
    this.reverbDampFilter.type = 'lowpass';
    this.reverbWetGain = ctx.createGain();
    this.reverbSum = ctx.createGain();

    prev.connect(this.reverbDryGain);
    this.reverbDryGain.connect(this.reverbSum);

    prev.connect(this.reverbPreDelay);
    this.reverbPreDelay.connect(this.reverbConvolver);
    this.reverbConvolver.connect(this.reverbDampFilter);
    this.reverbDampFilter.connect(this.reverbWetGain);
    this.reverbWetGain.connect(this.reverbSum);
    this.reverbSum.connect(this.wetChainOut);

    // Master Bypass Routing
    this.inputNode.connect(this.bypassDryGain);
    this.inputNode.connect(this.wetChainIn);

    // 11. Audiophile Studio Output Stage
    const postBypassSum = ctx.createGain();
    this.bypassDryGain.connect(postBypassSum);
    this.wetChainOut.connect(postBypassSum);

    // Binaural Crossfeed + Channel Audit Matrix
    this.auditSplitter = ctx.createChannelSplitter(2);
    this.auditMerger = ctx.createChannelMerger(2);
    this.auditGainLL = ctx.createGain();
    this.auditGainLR = ctx.createGain();
    this.auditGainRL = ctx.createGain();
    this.auditGainRR = ctx.createGain();

    this.crossfeedDelayLtoR = ctx.createDelay(0.01);
    this.crossfeedDelayRtoL = ctx.createDelay(0.01);
    this.crossfeedFilterLtoR = ctx.createBiquadFilter();
    this.crossfeedFilterLtoR.type = 'lowpass';
    this.crossfeedFilterLtoR.frequency.value = 700;
    this.crossfeedFilterRtoL = ctx.createBiquadFilter();
    this.crossfeedFilterRtoL.type = 'lowpass';
    this.crossfeedFilterRtoL.frequency.value = 700;
    this.crossfeedGainLtoR = ctx.createGain();
    this.crossfeedGainRtoL = ctx.createGain();

    postBypassSum.connect(this.auditSplitter);

    // L & R Audit Matrix
    this.auditSplitter.connect(this.auditGainLL, 0);
    this.auditSplitter.connect(this.auditGainRL, 1);
    this.auditSplitter.connect(this.auditGainLR, 0);
    this.auditSplitter.connect(this.auditGainRR, 1);
    this.auditGainLL.connect(this.auditMerger, 0, 0);
    this.auditGainRL.connect(this.auditMerger, 0, 0);
    this.auditGainLR.connect(this.auditMerger, 0, 1);
    this.auditGainRR.connect(this.auditMerger, 0, 1);

    // Binaural Crossfeed
    this.auditSplitter.connect(this.crossfeedDelayLtoR, 0);
    this.crossfeedDelayLtoR.connect(this.crossfeedFilterLtoR);
    this.crossfeedFilterLtoR.connect(this.crossfeedGainLtoR);
    this.crossfeedGainLtoR.connect(this.auditMerger, 0, 1);

    this.auditSplitter.connect(this.crossfeedDelayRtoL, 1);
    this.crossfeedDelayRtoL.connect(this.crossfeedFilterRtoL);
    this.crossfeedFilterRtoL.connect(this.crossfeedGainRtoL);
    this.crossfeedGainRtoL.connect(this.auditMerger, 0, 0);

    // True-Peak Limiter
    this.limiterNode = ctx.createDynamicsCompressor();
    this.limiterNode.knee.value = 0;
    this.limiterNode.ratio.value = 20;
    this.limiterNode.attack.value = 0.001;
    this.limiterNode.release.value = 0.06;

    this.masterGain = ctx.createGain();

    // Analysers
    this.analyserMain = ctx.createAnalyser();
    this.analyserMain.fftSize = 512;
    this.analyserMain.smoothingTimeConstant = 0.82;

    this.analyserSplitter = ctx.createChannelSplitter(2);
    this.analyserL = ctx.createAnalyser();
    this.analyserL.fftSize = 1024;
    this.analyserR = ctx.createAnalyser();
    this.analyserR.fftSize = 1024;

    this.auditMerger.connect(this.limiterNode);
    this.limiterNode.connect(this.masterGain);
    this.masterGain.connect(this.analyserMain);
    this.masterGain.connect(this.analyserSplitter);
    this.analyserSplitter.connect(this.analyserL, 0);
    this.analyserSplitter.connect(this.analyserR, 1);
    this.analyserMain.connect(ctx.destination);
  }

  public applyState(state: DspState) {
    this.currentState = state;
    if (!this.ctx || !this.isInitialized) return;

    const now = this.ctx.currentTime;
    const smooth = 0.025;

    // Input trim & master bypass
    const preampGain = dbToGain(state.audiophile.preampDb);
    this.inputNode.gain.setTargetAtTime(preampGain, now, smooth);

    if (state.masterBypass) {
      this.bypassDryGain.gain.setTargetAtTime(1, now, smooth);
      this.wetChainOut.gain.setTargetAtTime(0, now, smooth);
    } else {
      this.bypassDryGain.gain.setTargetAtTime(0, now, smooth);
      this.wetChainOut.gain.setTargetAtTime(1, now, smooth);
    }

    // 1. 32-Band Graphic EQ
    this.graphicFilters.forEach((f, idx) => {
      const active = state.eqEnabled && state.eqMode === 'graphic';
      const gainDb = active ? (state.graphicBands[idx] ?? 0) : 0;
      f.gain.setTargetAtTime(gainDb, now, smooth);
    });

    // 2. 8-Band Parametric EQ
    this.parametricFilters.forEach((f, idx) => {
      const band = state.parametricBands[idx];
      if (!band) return;
      const active = state.eqEnabled && state.eqMode === 'parametric' && band.enabled;
      f.type = band.type;
      f.frequency.setTargetAtTime(band.frequency, now, smooth);
      f.Q.setTargetAtTime(band.q, now, smooth);
      f.gain.setTargetAtTime(active ? band.gain : 0, now, smooth);
    });

    // 3. Bass Tuner
    const bt = state.bassTuner;
    if (bt.enabled) {
      const subShape: Record<SubwooferType, { q: number; bump: number }> = {
        sealed: { q: 0.707, bump: 0 },
        ported: { q: 2.2, bump: 3.2 },
        bandpass: { q: 3.4, bump: 4.5 },
        horn: { q: 1.6, bump: 3.8 },
        planar: { q: 0.65, bump: 0.5 },
      };
      const shape = subShape[bt.subwooferType];
      this.bassTunerShelf.frequency.setTargetAtTime(bt.cutoffFreq, now, smooth);
      this.bassTunerShelf.gain.setTargetAtTime(bt.gainDb * 0.75, now, smooth);
      this.bassTunerResonance.frequency.setTargetAtTime(bt.centerFreq, now, smooth);
      this.bassTunerResonance.Q.setTargetAtTime(shape.q, now, smooth);
      this.bassTunerResonance.gain.setTargetAtTime(
        shape.bump + bt.gainDb * 0.35,
        now,
        smooth
      );
      this.bassTunerLowPass.frequency.setTargetAtTime(bt.cutoffFreq * 1.4, now, smooth);
      this.bassTunerLowPass.gain.setTargetAtTime(-0.5, now, smooth);
      this.bassTunerPhaseGain.gain.setTargetAtTime(bt.phaseInvert ? -1 : 1, now, smooth);
    } else {
      this.bassTunerShelf.gain.setTargetAtTime(0, now, smooth);
      this.bassTunerResonance.gain.setTargetAtTime(0, now, smooth);
      this.bassTunerLowPass.gain.setTargetAtTime(0, now, smooth);
      this.bassTunerPhaseGain.gain.setTargetAtTime(1, now, smooth);
    }

    // 4. Bass Tube Effect
    const tube = state.bassTube;
    if (tube.enabled) {
      const mix = tube.mix / 100;
      const dry = 1 - mix * 0.35;
      const wet = mix * dbToGain(tube.outputDb);
      this.bassTubeDryGain.gain.setTargetAtTime(dry, now, smooth);
      this.bassTubeWetGain.gain.setTargetAtTime(wet, now, smooth);

      this.bassTubeHpf1.frequency.setTargetAtTime(tube.highPassFreq, now, smooth);
      this.bassTubeHpf2.frequency.setTargetAtTime(
        tube.slope >= 24 ? tube.highPassFreq : 10,
        now,
        smooth
      );
      this.bassTubeLpf1.frequency.setTargetAtTime(tube.lowPassFreq, now, smooth);
      this.bassTubeLpf2.frequency.setTargetAtTime(
        tube.slope >= 24 ? tube.lowPassFreq : 20000,
        now,
        smooth
      );
      this.bassTubeLpf1.Q.setTargetAtTime(tube.slope === 48 ? 1.4 : 0.707, now, smooth);
      this.bassTubeResonance.frequency.setTargetAtTime(
        Math.max(35, tube.lowPassFreq * 0.68),
        now,
        smooth
      );
      this.bassTubeResonance.Q.setTargetAtTime(1.2 + (tube.resonance / 100) * 3.5, now, smooth);
      this.bassTubeResonance.gain.setTargetAtTime((tube.resonance / 100) * 5.0, now, smooth);
      this.bassTubeShaper.curve = makeTubeCurve(tube.warmth, tube.tubeBias);
    } else {
      this.bassTubeDryGain.gain.setTargetAtTime(1, now, smooth);
      this.bassTubeWetGain.gain.setTargetAtTime(0, now, smooth);
    }

    // 5. Voice Thickener
    const vt = state.voiceThickener;
    if (vt.enabled) {
      const amt = vt.amount / 100;
      this.voiceFormantFilter.frequency.setTargetAtTime(vt.bodyFreq, now, smooth);
      this.voiceFormantFilter.Q.setTargetAtTime(1.2, now, smooth);
      this.voiceFormantFilter.gain.setTargetAtTime(amt * 5.2, now, smooth);
      this.voiceDoublerDelay.delayTime.setTargetAtTime(vt.doublerMs / 1000, now, smooth);
      this.voiceDoublerGain.gain.setTargetAtTime(amt * 0.24, now, smooth);
      this.voiceShaper.curve = makeTubeCurve(vt.harmonics * 0.7, 0.15);
      this.voiceHarmonicGain.gain.setTargetAtTime((vt.harmonics / 100) * amt * 0.22, now, smooth);
    } else {
      this.voiceFormantFilter.gain.setTargetAtTime(0, now, smooth);
      this.voiceDoublerGain.gain.setTargetAtTime(0, now, smooth);
      this.voiceHarmonicGain.gain.setTargetAtTime(0, now, smooth);
    }

    // 6. Mid Enhancer
    const me = state.midEnhancer;
    this.midFilter.frequency.setTargetAtTime(me.focusFreq, now, smooth);
    this.midFilter.Q.setTargetAtTime(me.q, now, smooth);
    this.midFilter.gain.setTargetAtTime(me.enabled ? me.gainDb : 0, now, smooth);

    // 7. Clarity Enhancer
    const ce = state.clarityEnhancer;
    if (ce.enabled) {
      const amt = ce.amount / 100;
      this.clarityAirShelf.frequency.setTargetAtTime(ce.airFreq, now, smooth);
      this.clarityAirShelf.gain.setTargetAtTime(amt * 5.5, now, smooth);
      this.clarityExciterHp.frequency.setTargetAtTime(
        Math.max(2500, ce.airFreq * 0.65),
        now,
        smooth
      );
      this.clarityExciterShaper.curve = makeExciterCurve(ce.harmonicExciter);
      this.clarityExciterGain.gain.setTargetAtTime(
        (ce.harmonicExciter / 100) * amt * 0.26,
        now,
        smooth
      );
    } else {
      this.clarityAirShelf.gain.setTargetAtTime(0, now, smooth);
      this.clarityExciterGain.gain.setTargetAtTime(0, now, smooth);
    }

    // 8. Stereo Enhancer
    const se = state.stereoEnhancer;
    if (se.enabled) {
      // width: 0% -> cross=1 (mono sum), 100% -> cross=0, 200% -> cross=-0.45 (wide)
      const w = se.width / 100;
      const cross = w <= 1 ? 1 - w : -(w - 1) * 0.45;
      const norm = w <= 1 ? 1 / (1 + Math.abs(cross) * 0.5) : 1 / (1 + (w - 1) * 0.18);
      this.sideGainL.gain.setTargetAtTime(cross, now, smooth);
      this.sideGainR.gain.setTargetAtTime(cross, now, smooth);
      this.haasDelayR.delayTime.setTargetAtTime(se.haasSpreadMs / 1000, now, smooth);
      this.stereoOutGain.gain.setTargetAtTime(norm, now, smooth);
    } else {
      this.sideGainL.gain.setTargetAtTime(0, now, smooth);
      this.sideGainR.gain.setTargetAtTime(0, now, smooth);
      this.haasDelayR.delayTime.setTargetAtTime(0, now, smooth);
      this.stereoOutGain.gain.setTargetAtTime(1, now, smooth);
    }

    // 9. Surround 5.1 / 7.1 Virtual Acoustic Matrix
    const sur = state.surround;
    if (sur.mode === 'off') {
      this.surroundBypassGain.gain.setTargetAtTime(1, now, smooth);
      this.surroundChannelNodes.forEach((n) => n.gain.gain.setTargetAtTime(0, now, smooth));
    } else {
      this.surroundBypassGain.gain.setTargetAtTime(0.32, now, smooth);
      const minDist = Math.min(...sur.speakers.map((s) => s.distanceM));
      const speedOfSound = 343;
      const ambScale = 0.55 + (sur.ambienceLevel / 100) * 0.6;

      this.surroundChannelNodes.forEach((node, idx) => {
        const spk = sur.speakers[idx];
        if (!spk || spk.muted) {
          node.gain.gain.setTargetAtTime(0, now, smooth);
          return;
        }
        // Delay relative to closest speaker (meters -> seconds)
        const relDelaySec = Math.min(0.045, Math.max(0, (spk.distanceM - minDist) / speedOfSound));
        // Inverse-distance attenuation normalized around 2.2m
        const distAtten = Math.min(1.35, 2.2 / Math.max(0.6, spk.distanceM));
        const trim = dbToGain(spk.trimDb);
        const isRear = Math.abs(spk.azimuthDeg) > 70;
        const roleGain =
          spk.id === 'LFE'
            ? 0.28
            : spk.id === 'C'
              ? 0.24 * (0.5 + (sur.centerSpread / 100) * 0.5)
              : isRear
                ? 0.24 * ambScale
                : 0.34;

        node.delay.delayTime.setTargetAtTime(relDelaySec, now, smooth);
        node.panner.pan.setTargetAtTime(
          Math.max(-1, Math.min(1, Math.sin((spk.azimuthDeg * Math.PI) / 180))),
          now,
          smooth
        );
        node.lpf.frequency.setTargetAtTime(
          spk.id === 'LFE'
            ? sur.lfeCrossoverHz
            : isRear
              ? 9500 // head-shadow rolloff for rear soundstage
              : 19000,
          now,
          smooth
        );
        node.gain.gain.setTargetAtTime(roleGain * distAtten * trim, now, smooth);
      });
    }

    // 10. Reverb
    const rev = state.reverb;
    if (rev.enabled) {
      const wet = rev.wetMix / 100;
      this.reverbDryGain.gain.setTargetAtTime(1 - wet * 0.3, now, smooth);
      this.reverbWetGain.gain.setTargetAtTime(wet * 0.85, now, smooth);
      this.reverbPreDelay.delayTime.setTargetAtTime(rev.preDelayMs / 1000, now, smooth);
      this.reverbDampFilter.frequency.setTargetAtTime(rev.hfDampingHz, now, smooth);

      const sig = `${rev.roomSizeSec.toFixed(2)}-${rev.hfDampingHz}-${rev.earlyReflections}-${rev.diffusion}`;
      if (sig !== this.lastReverbSignature) {
        this.lastReverbSignature = sig;
        this.reverbConvolver.buffer = createImpulseResponse(
          this.ctx,
          rev.roomSizeSec,
          rev.hfDampingHz,
          rev.earlyReflections,
          rev.diffusion
        );
      }
    } else {
      this.reverbDryGain.gain.setTargetAtTime(1, now, smooth);
      this.reverbWetGain.gain.setTargetAtTime(0, now, smooth);
    }

    // 11. Audiophile Output Stage
    const au = state.audiophile;
    const polL = au.phaseInvertLeft ? -1 : 1;
    const polR = au.phaseInvertRight ? -1 : 1;

    switch (au.channelAudit) {
      case 'swap':
        this.auditGainLL.gain.setTargetAtTime(0, now, smooth);
        this.auditGainLR.gain.setTargetAtTime(1 * polR, now, smooth);
        this.auditGainRL.gain.setTargetAtTime(1 * polL, now, smooth);
        this.auditGainRR.gain.setTargetAtTime(0, now, smooth);
        break;
      case 'mono':
        this.auditGainLL.gain.setTargetAtTime(0.5 * polL, now, smooth);
        this.auditGainRL.gain.setTargetAtTime(0.5 * polL, now, smooth);
        this.auditGainLR.gain.setTargetAtTime(0.5 * polR, now, smooth);
        this.auditGainRR.gain.setTargetAtTime(0.5 * polR, now, smooth);
        break;
      case 'side-only':
        this.auditGainLL.gain.setTargetAtTime(0.7 * polL, now, smooth);
        this.auditGainRL.gain.setTargetAtTime(-0.7 * polL, now, smooth);
        this.auditGainLR.gain.setTargetAtTime(-0.7 * polR, now, smooth);
        this.auditGainRR.gain.setTargetAtTime(0.7 * polR, now, smooth);
        break;
      default:
        this.auditGainLL.gain.setTargetAtTime(1 * polL, now, smooth);
        this.auditGainLR.gain.setTargetAtTime(0, now, smooth);
        this.auditGainRL.gain.setTargetAtTime(0, now, smooth);
        this.auditGainRR.gain.setTargetAtTime(1 * polR, now, smooth);
        break;
    }

    // Crossfeed
    const cfAmt = au.crossfeed === 'meier' ? 0.26 : au.crossfeed === 'subtle' ? 0.14 : 0;
    this.crossfeedDelayLtoR.delayTime.setTargetAtTime(0.00028, now, smooth);
    this.crossfeedDelayRtoL.delayTime.setTargetAtTime(0.00028, now, smooth);
    this.crossfeedGainLtoR.gain.setTargetAtTime(cfAmt, now, smooth);
    this.crossfeedGainRtoL.gain.setTargetAtTime(cfAmt, now, smooth);

    // True-Peak Limiter
    if (au.limiterEnabled) {
      this.limiterNode.threshold.setTargetAtTime(au.limiterCeilingDb, now, smooth);
      this.limiterNode.ratio.setTargetAtTime(20, now, smooth);
    } else {
      this.limiterNode.threshold.setTargetAtTime(0, now, smooth);
      this.limiterNode.ratio.setTargetAtTime(1, now, smooth);
    }

    // Master Volume
    this.masterGain.gain.setTargetAtTime(au.masterVolume, now, smooth);
  }

  public async playTrack(track: Track, state: DspState, startOffset = 0): Promise<void> {
    const ctx = this.ensureInitialized(state);
    this.stopSourceNodes();
    this.currentTrack = track;
    this.pausedOffset = startOffset;

    if (track.isLocal && track.localUrl) {
      // Play local audio file through MediaElementAudioSourceNode or decoded buffer
      try {
        const resp = await fetch(track.localUrl);
        const arrayBuf = await resp.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        this.currentBuffer = decoded;
        this.startBufferSource(decoded, startOffset);
        return;
      } catch {
        // Fallback to HTMLAudioElement routed into Web Audio graph
        const el = new Audio(track.localUrl);
        el.crossOrigin = 'anonymous';
        el.currentTime = startOffset;
        const src = ctx.createMediaElementSource(el);
        src.connect(this.inputNode);
        el.onended = () => {
          this.playing = false;
          this.onEndedCallback?.();
        };
        this.mediaElement = el;
        this.mediaElementSource = src;
        this.playing = true;
        await el.play();
        return;
      }
    }

    const buf = renderTrackAudioBuffer(ctx, track);
    this.currentBuffer = buf;
    this.startBufferSource(buf, startOffset);
  }

  private startBufferSource(buffer: AudioBuffer, offset: number) {
    if (!this.ctx) return;
    const clampedOffset = Math.max(0, Math.min(offset, Math.max(0, buffer.duration - 0.05)));
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = false;
    source.connect(this.inputNode);
    source.onended = () => {
      // Only fire track ended if not manually stopped/seeked
      if (this.activeBufferSource === source && this.playing) {
        this.playing = false;
        this.pausedOffset = 0;
        this.onEndedCallback?.();
      }
    };
    this.activeBufferSource = source;
    this.startedAtCtxTime = this.ctx.currentTime - clampedOffset;
    this.playing = true;
    source.start(0, clampedOffset);
  }

  private stopSourceNodes() {
    if (this.activeBufferSource) {
      const src = this.activeBufferSource;
      this.activeBufferSource = null;
      src.onended = null;
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore if already stopped
      }
    }
    if (this.mediaElement) {
      this.mediaElement.pause();
      this.mediaElement.onended = null;
      this.mediaElement = null;
    }
    if (this.mediaElementSource) {
      try {
        this.mediaElementSource.disconnect();
      } catch {
        // ignore
      }
      this.mediaElementSource = null;
    }
  }

  public pause(): number {
    if (!this.playing) return this.pausedOffset;
    const pos = this.getCurrentTime();
    this.pausedOffset = pos;
    this.playing = false;
    if (this.mediaElement) {
      this.mediaElement.pause();
    } else {
      this.stopSourceNodes();
    }
    return pos;
  }

  public async resume(state: DspState): Promise<void> {
    if (this.playing) return;
    const ctx = this.ensureInitialized(state);
    if (this.mediaElement) {
      this.playing = true;
      await this.mediaElement.play();
      return;
    }
    if (this.currentBuffer) {
      if (ctx.state === 'suspended') await ctx.resume();
      this.startBufferSource(this.currentBuffer, this.pausedOffset);
    } else if (this.currentTrack) {
      await this.playTrack(this.currentTrack, state, this.pausedOffset);
    }
  }

  public seek(seconds: number, state: DspState) {
    this.pausedOffset = Math.max(0, seconds);
    if (this.mediaElement) {
      this.mediaElement.currentTime = this.pausedOffset;
      return;
    }
    if (this.playing && this.currentBuffer) {
      this.stopSourceNodes();
      this.startBufferSource(this.currentBuffer, this.pausedOffset);
    } else if (this.currentTrack && this.playing) {
      void this.playTrack(this.currentTrack, state, this.pausedOffset);
    }
  }

  public getCurrentTime(): number {
    if (this.mediaElement) return this.mediaElement.currentTime;
    if (!this.playing || !this.ctx) return this.pausedOffset;
    const elapsed = this.ctx.currentTime - this.startedAtCtxTime;
    if (this.currentBuffer && elapsed > this.currentBuffer.duration) {
      return this.currentBuffer.duration;
    }
    return Math.max(0, elapsed);
  }

  public getDuration(): number {
    if (this.mediaElement && Number.isFinite(this.mediaElement.duration)) {
      return this.mediaElement.duration;
    }
    if (this.currentBuffer) return this.currentBuffer.duration;
    return this.currentTrack?.duration ?? 0;
  }

  public getMeterSnapshot(): AudioMeterSnapshot {
    if (!this.isInitialized || !this.playing) {
      this.spectrumBuf.fill(0);
      return {
        rmsL: -60,
        rmsR: -60,
        peakL: -60,
        peakR: -60,
        lufsIntegrated: -60,
        correlation: 1,
        spectrum: this.spectrumBuf,
      };
    }

    this.analyserMain.getByteFrequencyData(this.spectrumBuf);
    this.analyserL.getFloatTimeDomainData(this.timeBufL);
    this.analyserR.getFloatTimeDomainData(this.timeBufR);

    let sumL = 0;
    let sumR = 0;
    let pkL = 0;
    let pkR = 0;
    let dot = 0;

    for (let i = 0; i < this.timeBufL.length; i++) {
      const l = this.timeBufL[i];
      const r = this.timeBufR[i];
      sumL += l * l;
      sumR += r * r;
      dot += l * r;
      const al = Math.abs(l);
      const ar = Math.abs(r);
      if (al > pkL) pkL = al;
      if (ar > pkR) pkR = ar;
    }

    const rmsValL = Math.sqrt(sumL / this.timeBufL.length);
    const rmsValR = Math.sqrt(sumR / this.timeBufR.length);
    const toDb = (v: number) => Math.max(-60, Math.min(0, 20 * Math.log10(Math.max(v, 1e-5))));

    const denom = Math.sqrt(sumL * sumR);
    const corr = denom > 1e-8 ? Math.max(-1, Math.min(1, dot / denom)) : 1;

    const rmsL = toDb(rmsValL);
    const rmsR = toDb(rmsValR);
    const lufsIntegrated = Math.max(-60, (rmsL + rmsR) / 2 - 0.691);

    return {
      rmsL,
      rmsR,
      peakL: toDb(pkL),
      peakR: toDb(pkR),
      lufsIntegrated,
      correlation: corr,
      spectrum: this.spectrumBuf,
    };
  }

  public getState(): DspState | null {
    return this.currentState;
  }
}

export const dspEngine = new AetherDspEngine();
