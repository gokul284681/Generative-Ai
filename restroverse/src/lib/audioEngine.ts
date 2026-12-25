/**
 * Synthesized Web Audio API Soundscape for RESTROVERSE.
 * Generates warm bistro room ambience, gentle chordal acoustic music,
 * door-opening chimes, hover glints, and Chef Bruno greeting flourishes
 * with zero external audio file dependencies.
 */

class RestroverseAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private isEnabled = false;
  private chordStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public get enabled(): boolean {
    return this.isEnabled;
  }

  public setEnabled(next: boolean): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      this.isEnabled = false;
      return false;
    }

    this.isEnabled = next;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(next ? 0.55 : 0.0, now + 0.45);

    if (next) {
      this.startAmbienceLoop();
    } else {
      this.stopMusicLoop();
    }
    return this.isEnabled;
  }

  public toggle(): boolean {
    return this.setEnabled(!this.isEnabled);
  }

  private startAmbienceLoop(): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    // Warm restaurant room murmur (filtered pink-ish noise, created once)
    if (!this.ambienceGain) {
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.96300 * b1 + white * 0.2965164;
        b2 = 0.57000 * b2 + white * 1.0526913;
        output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.035;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 420;
      filter.Q.value = 0.7;

      this.ambienceGain = ctx.createGain();
      this.ambienceGain.gain.value = 0.16;

      noise.connect(filter);
      filter.connect(this.ambienceGain);
      this.ambienceGain.connect(this.masterGain);
      noise.start();
    }

    if (this.musicTimer === null) {
      // Gentle French-bistro jazz chord progression (Cmaj9 -> Am9 -> Fmaj9 -> G13)
      const chords = [
        [261.63, 329.63, 392.0, 493.88, 587.33],
        [220.0, 261.63, 329.63, 392.0, 493.88],
        [174.61, 220.0, 261.63, 329.63, 392.0],
        [196.0, 246.94, 329.63, 349.23, 440.0],
      ];

      const playChord = () => {
        if (!this.isEnabled || !this.ctx || !this.masterGain) return;
        const notes = chords[this.chordStep % chords.length];
        this.chordStep += 1;
        const t0 = this.ctx.currentTime;

        notes.forEach((freq, idx) => {
          if (!this.ctx || !this.masterGain) return;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = idx === 0 ? "triangle" : "sine";
          osc.frequency.setValueAtTime(freq, t0 + idx * 0.055);

          const noteStart = t0 + idx * 0.055;
          gain.gain.setValueAtTime(0.0001, noteStart);
          gain.gain.linearRampToValueAtTime(idx === 0 ? 0.055 : 0.032, noteStart + 0.18);
          gain.gain.exponentialRampToValueAtTime(0.0005, noteStart + 3.4);

          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(noteStart);
          osc.stop(noteStart + 3.5);
        });
      };

      playChord();
      this.musicTimer = window.setInterval(playChord, 3400);
    }
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public playHoverChime(): void {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [880, 1318.5].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.0001, now + i * 0.045);
      gain.gain.linearRampToValueAtTime(0.06, now + i * 0.045 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.045 + 0.42);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.45);
    });
  }

  public playChefGreeting(): void {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Warm cheerful culinary welcome motif
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  public playDoorOpen(): void {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Soft brass latch + warm golden entrance arpeggio
    const freqs = [392.0, 493.88, 587.33, 783.99, 987.77];
    freqs.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.11;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.25);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.3);
    });
  }

  public playClickSoft(): void {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.08);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }
}

export const audioEngine = new RestroverseAudioEngine();
