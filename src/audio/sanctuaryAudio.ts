import { SpeciesData } from '../data/species';

/**
 * 100% procedural Web Audio API soundscape & species vocalization synthesizer.
 * Zero external MP3/WAV fetches — zero 404 risk.
 */
class SanctuaryAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private cricketGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientTimer: number | null = null;
  private enabled = false;
  private currentTimeOfDay = 10.5;

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.15;
      this.compressor.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.compressor);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.buildAmbientBed();
    }
    return this.ctx;
  }

  private async ensureContextReady(): Promise<AudioContext | null> {
    const ctx = this.getOrCreateContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return null;
      }
    }
    return ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const bufferSize = sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.16));
    }
    return buffer;
  }

  private buildAmbientBed() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const windSource = this.ctx.createBufferSource();
    windSource.buffer = this.noiseBuffer;
    windSource.loop = true;

    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 420;
    this.windFilter.Q.value = 0.8;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.22;

    windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSource.start();

    this.cricketGain = this.ctx.createGain();
    this.cricketGain.gain.value = 0;
    this.cricketGain.connect(this.masterGain);

    this.ambientTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const h = ((this.currentTimeOfDay % 24) + 24) % 24;
      const isNight = h < 5.5 || h > 19.0;
      if (isNight) {
        if (Math.random() < 0.7) this.triggerCricketPulse();
      } else {
        if (Math.random() < 0.45) this.triggerBirdChirp();
      }
    }, 1800);
  }

  private triggerBirdChirp() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 1800 + Math.random() * 1400;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.15);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  private triggerCricketPulse() {
    if (!this.ctx || !this.cricketGain) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(4100 + Math.random() * 250, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.03, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
      osc.connect(g);
      g.connect(this.cricketGain);
      osc.start(start);
      osc.stop(start + 0.06);
    }
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    void this.ensureContextReady().then((ctx) => {
      if (!ctx || !this.masterGain) return;
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(enabled ? 0.6 : 0.0, now, 0.15);
    });
  }

  public updateTimeOfDay(hours: number) {
    this.currentTimeOfDay = hours;
    if (!this.ctx || !this.windFilter || !this.cricketGain) return;
    const h = ((hours % 24) + 24) % 24;
    const isNight = h < 5.5 || h > 19.0;
    const now = this.ctx.currentTime;
    this.windFilter.frequency.setTargetAtTime(isNight ? 310 : 480, now, 0.4);
    this.cricketGain.gain.setTargetAtTime(isNight ? 0.45 : 0.0, now, 0.4);
  }

  public playShutterClick() {
    void this.ensureContextReady().then((ctx) => {
      if (!ctx || !this.compressor) return;
      const now = ctx.currentTime;
      const out = this.compressor;

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1250, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.045);

      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(920, now + 0.055);
      osc2.frequency.exponentialRampToValueAtTime(170, now + 0.09);
      g2.gain.setValueAtTime(0.14, now + 0.055);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc2.connect(g2);
      g2.connect(out);
      osc2.start(now + 0.055);
      osc2.stop(now + 0.1);
    });
  }

  private playFilteredNoise(
    ctx: AudioContext,
    out: AudioNode,
    startTime: number,
    duration: number,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    filterType: BiquadFilterType = 'bandpass'
  ) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, startTime);
    filter.frequency.setValueAtTime(freqStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.05, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }

  /**
   * Plays a rich multi-layered procedural species vocalization and returns its duration in ms.
   */
  public async playSpeciesCall(kind: SpeciesData['vocalProfile']['kind']): Promise<number> {
    const ctx = await this.ensureContextReady();
    if (!ctx || !this.compressor) return 0;

    const now = ctx.currentTime + 0.02;
    const out = this.compressor;

    switch (kind) {
      case 'trumpet': {
        // African Savanna Elephant: brassy harmonic trumpet + breath blast + sub rumble
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const formant = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        osc1.frequency.setValueAtTime(220, now);
        osc1.frequency.exponentialRampToValueAtTime(520, now + 0.2);
        osc1.frequency.exponentialRampToValueAtTime(390, now + 0.65);
        osc1.frequency.exponentialRampToValueAtTime(260, now + 0.95);

        osc2.frequency.setValueAtTime(223, now);
        osc2.frequency.exponentialRampToValueAtTime(526, now + 0.2);
        osc2.frequency.exponentialRampToValueAtTime(394, now + 0.65);
        osc2.frequency.exponentialRampToValueAtTime(263, now + 0.95);

        lfo.frequency.setValueAtTime(7.5, now);
        lfoGain.gain.setValueAtTime(14, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.frequency);

        formant.type = 'bandpass';
        formant.frequency.setValueAtTime(980, now);
        formant.frequency.exponentialRampToValueAtTime(1550, now + 0.22);
        formant.frequency.exponentialRampToValueAtTime(820, now + 0.95);
        formant.Q.value = 1.4;

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.36, now + 0.08);
        g.gain.setValueAtTime(0.32, now + 0.55);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

        osc1.connect(formant);
        osc2.connect(formant);
        formant.connect(g);
        g.connect(out);

        osc1.start(now);
        osc2.start(now);
        lfo.start(now);
        osc1.stop(now + 1.02);
        osc2.stop(now + 1.02);
        lfo.stop(now + 1.02);

        this.playFilteredNoise(ctx, out, now, 0.9, 1200, 700, 1.2, 0.28);
        return 1050;
      }

      case 'roar': {
        // African Lion: deep guttural roar followed by two trailing chest grunts
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const raspLfo = ctx.createOscillator();
        const raspGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc1.type = 'sawtooth';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(148, now);
        osc1.frequency.exponentialRampToValueAtTime(102, now + 0.45);
        osc1.frequency.exponentialRampToValueAtTime(76, now + 0.95);

        osc2.frequency.setValueAtTime(222, now);
        osc2.frequency.exponentialRampToValueAtTime(152, now + 0.45);
        osc2.frequency.exponentialRampToValueAtTime(112, now + 0.95);

        raspLfo.frequency.setValueAtTime(28, now);
        raspGain.gain.setValueAtTime(18, now);
        raspLfo.connect(raspGain);
        raspGain.connect(osc1.frequency);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(780, now);
        filter.frequency.exponentialRampToValueAtTime(420, now + 0.95);
        filter.Q.value = 1.6;

        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.42, now + 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.02);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(g);
        g.connect(out);

        osc1.start(now);
        osc2.start(now);
        raspLfo.start(now);
        osc1.stop(now + 1.05);
        osc2.stop(now + 1.05);
        raspLfo.stop(now + 1.05);

        this.playFilteredNoise(ctx, out, now + 0.04, 0.9, 520, 260, 1.0, 0.35);

        // Trailing territorial grunts ("uh... uh")
        for (let i = 0; i < 2; i++) {
          const t = now + 1.08 + i * 0.34;
          const gr = ctx.createOscillator();
          const gf = ctx.createBiquadFilter();
          const gg = ctx.createGain();
          gr.type = 'sawtooth';
          gr.frequency.setValueAtTime(124 - i * 12, t);
          gr.frequency.exponentialRampToValueAtTime(74, t + 0.2);
          gf.type = 'lowpass';
          gf.frequency.setValueAtTime(520, t);
          gg.gain.setValueAtTime(0.001, t);
          gg.gain.linearRampToValueAtTime(0.28, t + 0.04);
          gg.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
          gr.connect(gf);
          gf.connect(gg);
          gg.connect(out);
          gr.start(t);
          gr.stop(t + 0.26);
        }
        return 1700;
      }

      case 'chirp': {
        // Savanna Cheetah: crisp high-pitched bird-like chirrups
        for (let i = 0; i < 3; i++) {
          const t = now + i * 0.24;
          const osc = ctx.createOscillator();
          const overtone = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          overtone.type = 'triangle';

          const startF = i === 1 ? 3100 : 2750;
          osc.frequency.setValueAtTime(startF, t);
          osc.frequency.exponentialRampToValueAtTime(1850, t + 0.13);

          overtone.frequency.setValueAtTime(startF * 1.5, t);
          overtone.frequency.exponentialRampToValueAtTime(1850 * 1.5, t + 0.13);

          const overGain = ctx.createGain();
          overGain.gain.value = 0.25;

          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.28, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

          osc.connect(g);
          overtone.connect(overGain);
          overGain.connect(g);
          g.connect(out);
          osc.start(t);
          overtone.start(t);
          osc.stop(t + 0.18);
          overtone.stop(t + 0.18);
        }
        return 760;
      }

      case 'bark': {
        // Plains Zebra: two-syllable "kwa-ha" contact bark with nasal formant
        for (let i = 0; i < 2; i++) {
          const t = now + i * 0.34;
          const osc = ctx.createOscillator();
          const formant = ctx.createBiquadFilter();
          const g = ctx.createGain();

          osc.type = 'sawtooth';
          if (i === 0) {
            osc.frequency.setValueAtTime(330, t);
            osc.frequency.exponentialRampToValueAtTime(660, t + 0.09);
            osc.frequency.exponentialRampToValueAtTime(420, t + 0.2);
          } else {
            osc.frequency.setValueAtTime(480, t);
            osc.frequency.exponentialRampToValueAtTime(240, t + 0.22);
          }

          formant.type = 'bandpass';
          formant.frequency.setValueAtTime(1150, t);
          formant.Q.value = 1.8;

          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.36, t + 0.025);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);

          osc.connect(formant);
          formant.connect(g);
          g.connect(out);
          osc.start(t);
          osc.stop(t + 0.26);

          this.playFilteredNoise(ctx, out, t, 0.18, 1600, 900, 1.5, 0.22);
        }
        return 750;
      }

      case 'honk': {
        // Nile Hippopotamus: breathy wheeze followed by 3 resonant staccato honks
        this.playFilteredNoise(ctx, out, now, 0.24, 900, 480, 1.2, 0.34);

        for (let i = 0; i < 3; i++) {
          const t = now + 0.26 + i * 0.24;
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const g = ctx.createGain();

          osc1.type = 'sawtooth';
          osc2.type = 'sawtooth';
          const base = 148 - i * 12;
          osc1.frequency.setValueAtTime(base, t);
          osc1.frequency.exponentialRampToValueAtTime(base * 0.72, t + 0.18);
          osc2.frequency.setValueAtTime(base * 2, t);
          osc2.frequency.exponentialRampToValueAtTime(base * 1.44, t + 0.18);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(620, t);
          filter.Q.value = 2.0;

          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.38, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);

          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(g);
          g.connect(out);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + 0.22);
          osc2.stop(t + 0.22);
        }
        return 1020;
      }

      case 'hum': {
        // Reticulated Giraffe: rich nocturnal harmonic hum (audible on all speakers)
        const freqs = [138, 276, 414];
        const weights = [0.28, 0.18, 0.08];
        const master = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const tremolo = ctx.createOscillator();
        const tremGain = ctx.createGain();

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(820, now);

        master.gain.setValueAtTime(0.001, now);
        master.gain.linearRampToValueAtTime(0.85, now + 0.22);
        master.gain.setValueAtTime(0.85, now + 0.75);
        master.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

        tremolo.frequency.setValueAtTime(5.2, now);
        tremGain.gain.setValueAtTime(0.16, now);
        tremolo.connect(tremGain);
        tremGain.connect(master.gain);
        tremolo.start(now);
        tremolo.stop(now + 1.28);

        filter.connect(master);
        master.connect(out);

        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const og = ctx.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, now);
          osc.frequency.linearRampToValueAtTime(f * 1.06, now + 0.55);
          osc.frequency.linearRampToValueAtTime(f * 0.98, now + 1.2);
          og.gain.value = weights[idx];
          osc.connect(og);
          og.connect(filter);
          osc.start(now);
          osc.stop(now + 1.28);
        });
        return 1300;
      }

      case 'grunt': {
        // White Rhinoceros: forceful snort + two deep territorial bellows
        this.playFilteredNoise(ctx, out, now, 0.3, 1400, 380, 1.4, 0.42);

        for (let i = 0; i < 2; i++) {
          const t = now + 0.34 + i * 0.32;
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const g = ctx.createGain();

          osc1.type = 'sawtooth';
          osc2.type = 'triangle';
          osc1.frequency.setValueAtTime(155 - i * 18, t);
          osc1.frequency.exponentialRampToValueAtTime(92, t + 0.24);
          osc2.frequency.setValueAtTime(310 - i * 36, t);
          osc2.frequency.exponentialRampToValueAtTime(184, t + 0.24);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(650, t);
          filter.Q.value = 1.6;

          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.38, t + 0.04);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(g);
          g.connect(out);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + 0.3);
          osc2.stop(t + 0.3);
        }
        return 1000;
      }

      case 'rumble': {
        // Greater Flamingo Flock: overlapping nasal wetland honks
        const timings = [0, 0.18, 0.39];
        const pitches = [620, 710, 560];
        timings.forEach((offset, idx) => {
          const t = now + offset;
          const osc = ctx.createOscillator();
          const formant = ctx.createBiquadFilter();
          const g = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(pitches[idx], t);
          osc.frequency.linearRampToValueAtTime(pitches[idx] * 0.82, t + 0.18);

          formant.type = 'bandpass';
          formant.frequency.setValueAtTime(1080, t);
          formant.Q.value = 2.4;

          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.28, t + 0.03);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

          osc.connect(formant);
          formant.connect(g);
          g.connect(out);
          osc.start(t);
          osc.stop(t + 0.24);
        });
        return 700;
      }
    }
  }

  public dispose() {
    if (this.ambientTimer !== null) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const sanctuaryAudio = new SanctuaryAudioEngine();
