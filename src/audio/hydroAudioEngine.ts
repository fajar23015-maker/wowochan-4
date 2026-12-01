export interface HydroAudioParams {
  flowNorm: number;
  turbineRpm: number;
  generatorRpm: number;
  electricalPowerKw: number;
  isPlaying: boolean;
  cameraX: number;
  rainMix: number;
}

export class HydroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  private waterGain: GainNode | null = null;
  private waterFilter: BiquadFilterNode | null = null;
  private waterSource: AudioBufferSourceNode | null = null;

  private mechOscLow: OscillatorNode | null = null;
  private mechOscMid: OscillatorNode | null = null;
  private mechLfo: OscillatorNode | null = null;
  private mechLfoGain: GainNode | null = null;
  private mechGain: GainNode | null = null;

  private buzzOsc60: OscillatorNode | null = null;
  private buzzOsc120: OscillatorNode | null = null;
  private buzzGain: GainNode | null = null;

  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  private enabled = false;

  public async setEnabled(enable: boolean): Promise<boolean> {
    this.enabled = enable;
    if (enable) {
      await this.ensureInitialized();
      if (this.ctx && this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume();
        } catch {
          // Ignore resume errors in restricted contexts
        }
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.42, this.ctx.currentTime, 0.08);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.06);
    }
    return this.enabled;
  }

  private async ensureInitialized(): Promise<void> {
    if (this.ctx) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);
      this.masterGain = masterGain;

      // 1. Procedural Pink-ish Noise Buffer for Rushing Water (River Intake, Penstock & Tailrace)
      const bufferLen = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.08) * 0.45;
      }

      const waterSource = ctx.createBufferSource();
      waterSource.buffer = noiseBuffer;
      waterSource.loop = true;

      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 520;
      waterFilter.Q.value = 0.7;

      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.0;

      waterSource.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(masterGain);
      waterSource.start();

      this.waterSource = waterSource;
      this.waterFilter = waterFilter;
      this.waterGain = waterGain;

      // 2. Rhythmic Mechanical Turbine & Generator Hum
      const mechFilter = ctx.createBiquadFilter();
      mechFilter.type = 'lowpass';
      mechFilter.frequency.value = 280;

      const mechGain = ctx.createGain();
      mechGain.gain.value = 0.0;

      const mechOscLow = ctx.createOscillator();
      mechOscLow.type = 'triangle';
      mechOscLow.frequency.value = 48;

      const mechOscMid = ctx.createOscillator();
      mechOscMid.type = 'sawtooth';
      mechOscMid.frequency.value = 96;

      // Subtle rhythmic pulse modulation simulating turbine runner blade cadence
      const mechLfo = ctx.createOscillator();
      mechLfo.type = 'sine';
      mechLfo.frequency.value = 6.5;
      const mechLfoGain = ctx.createGain();
      mechLfoGain.gain.value = 0.025;
      mechLfo.connect(mechLfoGain);
      mechLfoGain.connect(mechGain.gain);

      const midSubGain = ctx.createGain();
      midSubGain.gain.value = 0.35;

      mechOscLow.connect(mechFilter);
      mechOscMid.connect(midSubGain);
      midSubGain.connect(mechFilter);
      mechFilter.connect(mechGain);
      mechGain.connect(masterGain);

      mechOscLow.start();
      mechOscMid.start();
      mechLfo.start();

      this.mechOscLow = mechOscLow;
      this.mechOscMid = mechOscMid;
      this.mechLfo = mechLfo;
      this.mechLfoGain = mechLfoGain;
      this.mechGain = mechGain;

      // 3. Subtle 60 Hz Electrical Transformer & Transmission Buzz
      const buzzFilter = ctx.createBiquadFilter();
      buzzFilter.type = 'bandpass';
      buzzFilter.frequency.value = 140;
      buzzFilter.Q.value = 2.4;

      const buzzGain = ctx.createGain();
      buzzGain.gain.value = 0.0;

      const buzzOsc60 = ctx.createOscillator();
      buzzOsc60.type = 'sawtooth';
      buzzOsc60.frequency.value = 60;

      const buzzOsc120 = ctx.createOscillator();
      buzzOsc120.type = 'triangle';
      buzzOsc120.frequency.value = 120;
      const buzz120Gain = ctx.createGain();
      buzz120Gain.gain.value = 0.45;

      buzzOsc60.connect(buzzFilter);
      buzzOsc120.connect(buzz120Gain);
      buzz120Gain.connect(buzzFilter);
      buzzFilter.connect(buzzGain);
      buzzGain.connect(masterGain);

      buzzOsc60.start();
      buzzOsc120.start();

      this.buzzOsc60 = buzzOsc60;
      this.buzzOsc120 = buzzOsc120;
      this.buzzGain = buzzGain;

      // 4. Soft Ambient Rainfall Noise Bed for Rainy Season
      const rainBuf = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const rData = rainBuf.getChannelData(0);
      let lp = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        lp = 0.88 * lp + 0.12 * white;
        const dropBurst = i % 791 < 12 ? white * 0.25 : 0;
        rData[i] = (lp * 0.65 + white * 0.18 + dropBurst) * 0.35;
      }

      const rainSource = ctx.createBufferSource();
      rainSource.buffer = rainBuf;
      rainSource.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1450;
      rainFilter.Q.value = 0.55;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.0;

      rainSource.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(masterGain);
      rainSource.start();

      this.rainSource = rainSource;
      this.rainGain = rainGain;
    } catch {
      // Gracefully no-op if Web Audio API is unavailable
    }
  }

  public update(params: HydroAudioParams): void {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const activeFactor = params.isPlaying ? 1.0 : 0.25;

    // Proximity weighting based on camera X position along the hydro corridor
    const distFromRiver = Math.max(0, params.cameraX + 3.2);
    const waterProx = 1 / (1 + distFromRiver * 0.04);
    const distFromXfmr = Math.abs(params.cameraX - 8.0);
    const buzzProx = 1 / (1 + Math.max(0, distFromXfmr - 3.5) * 0.05);

    // 1. Water rush volume & filter cutoff
    if (this.waterGain && this.waterFilter) {
      const targetWaterGain =
        params.flowNorm > 0.01
          ? (0.04 + params.flowNorm * 0.34) * waterProx * activeFactor
          : 0.0;
      const targetWaterFreq = 340 + params.flowNorm * 780;
      this.waterGain.gain.setTargetAtTime(targetWaterGain, now, 0.08);
      this.waterFilter.frequency.setTargetAtTime(targetWaterFreq, now, 0.08);
    }

    // 2. Mechanical turbine & generator hum pitch + rhythmic cadence
    if (
      this.mechGain &&
      this.mechOscLow &&
      this.mechOscMid &&
      this.mechLfo &&
      this.mechLfoGain
    ) {
      const turbNorm = Math.min(1.4, params.turbineRpm / 514);
      const genNorm = Math.min(1.4, params.generatorRpm / 1200);
      const mechRunning = params.isPlaying && params.turbineRpm > 5;

      const targetMechGain = mechRunning
        ? (0.04 + Math.min(1, turbNorm) * 0.14) * waterProx
        : 0.0;
      this.mechGain.gain.setTargetAtTime(targetMechGain, now, 0.09);
      this.mechOscLow.frequency.setTargetAtTime(
        34 + turbNorm * 38,
        now,
        0.09,
      );
      this.mechOscMid.frequency.setTargetAtTime(
        68 + genNorm * 92,
        now,
        0.09,
      );
      this.mechLfo.frequency.setTargetAtTime(3.2 + turbNorm * 6.5, now, 0.1);
      this.mechLfoGain.gain.setTargetAtTime(
        mechRunning ? 0.015 + turbNorm * 0.02 : 0,
        now,
        0.09,
      );
    }

    // 3. 60 Hz Electrical transformer & transmission line buzz
    if (this.buzzGain && this.buzzOsc60 && this.buzzOsc120) {
      const powerNorm = Math.min(1.3, params.electricalPowerKw / 112.9);
      const targetBuzzGain =
        params.electricalPowerKw > 0.5
          ? (0.025 + Math.min(1, powerNorm) * 0.075) * buzzProx * activeFactor
          : 0.0;
      this.buzzGain.gain.setTargetAtTime(targetBuzzGain, now, 0.09);
    }

    // 4. Rainy Season ambient rainfall drizzle layer
    if (this.rainGain) {
      const targetRainGain =
        params.rainMix > 0.01 ? params.rainMix * 0.22 * activeFactor : 0.0;
      this.rainGain.gain.setTargetAtTime(targetRainGain, now, 0.14);
    }
  }

  public dispose(): void {
    try {
      this.waterSource?.stop();
      this.mechOscLow?.stop();
      this.mechOscMid?.stop();
      this.mechLfo?.stop();
      this.buzzOsc60?.stop();
      this.buzzOsc120?.stop();
      this.rainSource?.stop();
      this.ctx?.close();
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null;
  }
}
