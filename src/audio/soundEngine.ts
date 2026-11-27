/**
 * Procedural Cinematic Orchestral + Astro Web Audio Engine (0 KB external files).
 *
 * Features:
 * - Synthesized stereo convolution concert-hall reverb (zero harsh dry beeps)
 * - Lush detuned analog orchestral string ensemble cycling through a warm D Dorian / Dmaj9 cinema progression
 * - Delicate glass-celesta Astro arpeggio voice with stereo echo
 * - Adaptive Flight Mode ostinato layer (tight spiccato string pulse + warm sub-bass) that swells during live gameplay
 * - Automatic smooth audio ducking whenever a video plays in the Screening Room
 * - Tactile mechanical studio UI detents and key-locked harmonic game cues
 * - Strictly muted by default until the visitor toggles Sound on
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private delayLeft: DelayNode | null = null;
  private delayRight: DelayNode | null = null;
  private delaySend: GainNode | null = null;

  private enabled = false;
  private flightIntensity = 0; // 0 = calm editorial studio, 1 = active 3D flight pulse
  private duckedForVideo = false;
  private schedulerId: number | null = null;
  private stepCount = 0;
  private currentChordIdx = 0;

  // Lush cinematic progression (Hz): Dmaj9 -> Bm9 -> Gmaj7#11 -> A6sus4 (Interstellar / Astro / Star Wars warmth)
  private readonly CHORDS = [
    { bass: 73.42, pad: [146.83, 220.0, 277.18, 329.63], arp: [587.33, 659.25, 880.0, 1108.73, 1318.51] }, // Dmaj9
    { bass: 61.74, pad: [123.47, 185.0, 220.0, 277.18], arp: [493.88, 587.33, 739.99, 880.0, 1174.66] }, // Bm9
    { bass: 98.0, pad: [146.83, 196.0, 246.94, 369.99], arp: [587.33, 739.99, 987.77, 1174.66, 1479.98] }, // Gmaj7
    { bass: 55.0, pad: [110.0, 164.81, 220.0, 293.66], arp: [440.0, 587.33, 659.25, 880.0, 1174.66] }, // Asus4
  ];

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureGraph();
      this.fadeMaster(1.0, 1.4);
      this.startScoreLoop();
      this.playClick(540);
    } else {
      this.fadeMaster(0.0001, 0.45);
      this.stopScoreLoop();
    }
    return this.enabled;
  }

  public setFlightMode(active: boolean): void {
    this.flightIntensity = active ? 1 : 0;
  }

  public setVideoPlaying(playing: boolean): void {
    this.duckedForVideo = playing;
    if (!this.ctx || !this.musicGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const target = playing ? 0.0001 : 0.72;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(target, now, playing ? 0.18 : 0.65);
  }

  /**
   * Subtle tactile mechanical studio detent (filtered woody micro-click, never a harsh square beep).
   */
  public playTick(pitchHz = 780): void {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitchHz, now);
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.48, now + 0.022);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(pitchHz * 1.1, now);
    filter.Q.setValueAtTime(1.8, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.0025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  /**
   * Warm physical Leica-like studio detent click with gentle room body.
   */
  public playClick(pitchHz = 420): void {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitchHz, now);
    osc.frequency.exponentialRampToValueAtTime(pitchHz * 0.36, now + 0.042);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.sfxGain);
    if (this.reverbSend) gain.connect(this.reverbSend);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /**
   * Key-locked orchestral harp/celesta harmonic swell when gliding through a trench gate.
   */
  public playGatePass(stepIndex: number): void {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const chord = this.CHORDS[this.currentChordIdx % this.CHORDS.length];
    const base = chord.arp[stepIndex % chord.arp.length];
    const now = this.ctx.currentTime;

    [base, base * 1.5].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const t = now + i * 0.032;

      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, t);
      filter.frequency.exponentialRampToValueAtTime(900, t + 0.42);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.085 : 0.045, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      if (this.reverbSend) gain.connect(this.reverbSend);
      if (this.delaySend) gain.connect(this.delaySend);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  /**
   * Crystalline Astro glass chime when picking up a Signal Boost Orb.
   */
  public playOrbPickup(): void {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const chord = this.CHORDS[this.currentChordIdx % this.CHORDS.length];
    const f1 = chord.arp[2];
    const f2 = chord.arp[4];
    const now = this.ctx.currentTime;

    [f1, f2].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.058, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      if (this.reverbSend) gain.connect(this.reverbSend);
      if (this.delaySend) gain.connect(this.delaySend);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  /**
   * Soaring cinematic brass + string octave swell on advancing to the next Sector level.
   */
  public playSectorAdvance(): void {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const chord = this.CHORDS[this.currentChordIdx % this.CHORDS.length];
    const now = this.ctx.currentTime;
    const notes = [chord.pad[0] * 2, chord.pad[1] * 2, chord.arp[2]];

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      const t = now + idx * 0.055;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime((idx - 1) * 6, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t);
      filter.frequency.exponentialRampToValueAtTime(2200, t + 0.28);
      filter.frequency.exponentialRampToValueAtTime(680, t + 0.95);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.052, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      if (this.reverbSend) gain.connect(this.reverbSend);
      osc.start(t);
      osc.stop(t + 1.1);
    });
  }

  /**
   * Cinematic deep sub-impact drop + filtered metallic resonance when hitting a hazard (Game Over).
   */
  public playGameOverImpact(): void {
    if (!this.enabled || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    // Deep Hans-Zimmer-style sub drop
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.65);

    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    if (this.reverbSend) subGain.connect(this.reverbSend);
    sub.start(now);
    sub.stop(now + 0.82);

    // Filtered low-mid metallic hull thud (short burst of shaped noise)
    const bufLen = Math.floor(this.ctx.sampleRate * 0.28);
    const noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.22));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(640, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.26);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    if (this.reverbSend) nGain.connect(this.reverbSend);
    noise.start(now);
  }

  private ensureGraph(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.duckedForVideo ? 0.0001 : 0.72;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.masterGain);

      // Synthesize lush 2.8s stereo concert-hall convolution reverb impulse
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createHallImpulse(this.ctx, 2.8, 2.4);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.42;
      this.reverbSend.connect(this.reverbNode);
      this.reverbNode.connect(this.masterGain);

      // Warm ping-pong stereo delay for Astro celesta motif
      this.delayLeft = this.ctx.createDelay(1.0);
      this.delayRight = this.ctx.createDelay(1.0);
      this.delayLeft.delayTime.value = 0.375;
      this.delayRight.delayTime.value = 0.5625;

      const fb = this.ctx.createGain();
      fb.gain.value = 0.26;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1800;

      this.delaySend = this.ctx.createGain();
      this.delaySend.gain.value = 0.28;
      this.delaySend.connect(this.delayLeft);
      this.delayLeft.connect(delayFilter);
      delayFilter.connect(this.delayRight);
      this.delayRight.connect(fb);
      fb.connect(this.delayLeft);
      delayFilter.connect(this.musicGain);
      this.delayRight.connect(this.musicGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createHallImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      let prev = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const white = Math.random() * 2 - 1;
        // One-pole low-pass inside IR so reverb tail stays dark and silky orchestral
        prev = prev * 0.72 + white * 0.28;
        channel[i] = prev * env;
      }
    }
    return impulse;
  }

  private fadeMaster(target: number, seconds: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, seconds * 0.35);
  }

  private startScoreLoop(): void {
    if (this.schedulerId !== null) return;
    this.stepCount = 0;
    this.scheduleBeat();
    // 108 BPM eighth-note pulse (~277ms) — cinematic orchestral pace
    this.schedulerId = window.setInterval(() => this.scheduleBeat(), 278);
  }

  private stopScoreLoop(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private scheduleBeat(): void {
    if (!this.enabled || !this.ctx || !this.musicGain) return;
    const stepInBar = this.stepCount % 16;

    // Trigger warm evolving orchestral string pad + deep cello bass at start of every 16-step phrase (4.4s)
    if (stepInBar === 0) {
      this.currentChordIdx = Math.floor(this.stepCount / 16) % this.CHORDS.length;
      const chord = this.CHORDS[this.currentChordIdx];
      this.triggerOrchestralPad(chord.pad, 4.65);
      this.triggerCelloPedal(chord.bass, 4.5);
    }

    const chord = this.CHORDS[this.currentChordIdx];

    // Delicate Astro glass celesta arpeggio notes on melodic beats
    const arpPattern = [0, -1, 2, -1, 3, -1, 1, 4, 2, -1, 3, -1, 0, -1, 4, -1];
    const arpNoteIdx = arpPattern[stepInBar];
    if (arpNoteIdx >= 0) {
      const freq = chord.arp[arpNoteIdx % chord.arp.length];
      this.triggerAstroCelesta(freq, this.flightIntensity > 0 ? 0.042 : 0.028);
    }

    // Dynamic Flight Ostinato: rhythmic spiccato string + warm sub pulse ONLY while flying the 3D trench!
    if (this.flightIntensity > 0) {
      const accent = stepInBar % 4 === 0 ? 1.0 : stepInBar % 2 === 0 ? 0.65 : 0.4;
      this.triggerSpiccatoPulse(chord.pad[stepInBar % 2], accent * 0.045);
      if (stepInBar % 4 === 0) {
        this.triggerFlightKick(chord.bass * 1.0);
      }
    }

    this.stepCount += 1;
  }

  private triggerOrchestralPad(freqs: number[], dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.musicGain) return;
      // Dual gently detuned voices per note for authentic warm ensemble chorus
      [-5, 5].forEach((det) => {
        if (!this.ctx || !this.musicGain) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime(det, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(340, now);
        filter.frequency.linearRampToValueAtTime(this.flightIntensity ? 1050 : 720, now + dur * 0.48);
        filter.frequency.linearRampToValueAtTime(320, now + dur);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.014, now + dur * 0.36);
        gain.gain.linearRampToValueAtTime(0.011, now + dur * 0.72);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        if (this.reverbSend) gain.connect(this.reverbSend);

        osc.start(now);
        osc.stop(now + dur + 0.08);
      });
    });
  }

  private triggerCelloPedal(freq: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.linearRampToValueAtTime(310, now + dur * 0.5);
    filter.frequency.linearRampToValueAtTime(180, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.08);
  }

  private triggerAstroCelesta(freq: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const otGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);
    otGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    osc.connect(gain);
    overtone.connect(otGain);
    otGain.connect(gain);
    gain.connect(this.musicGain);
    if (this.reverbSend) gain.connect(this.reverbSend);
    if (this.delaySend) gain.connect(this.delaySend);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.66);
    overtone.stop(now + 0.66);
  }

  private triggerSpiccatoPulse(freq: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    if (this.reverbSend) gain.connect(this.reverbSend);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  private triggerFlightKick(freq: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.6, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}
