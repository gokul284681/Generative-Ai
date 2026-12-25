"use client";

import { useSagaStore } from "@/stores/useSagaStore";

class SagaAudioController {
  private ctx: AudioContext | null = null;
  private droneGain: GainNode | null = null;
  private droneRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const { soundEnabled } = useSagaStore.getState();
    if (!soundEnabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public syncAmbience(): void {
    const { soundEnabled, ambienceVolume } = useSagaStore.getState();
    if (!soundEnabled) {
      if (this.droneGain && this.ctx) {
        this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
      }
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.droneRunning) {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      // Subtle D-fifth celestial tanpura-inspired harmonic drone
      osc1.type = "sine";
      osc1.frequency.value = 146.83; // D3
      osc2.type = "triangle";
      osc2.frequency.value = 220.0; // A3

      filter.type = "lowpass";
      filter.frequency.value = 340;

      gain.gain.value = ambienceVolume * 0.045;
      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start();
      osc2.start();
      this.droneGain = gain;
      this.droneRunning = true;
    } else if (this.droneGain) {
      this.droneGain.gain.setTargetAtTime(ambienceVolume * 0.045, ctx.currentTime, 0.2);
    }
  }

  public playTone(kind: "click" | "servo" | "bell" | "success" | "warning" | "error" | "portal"): void {
    const { soundEnabled, uiVolume } = useSagaStore.getState();
    if (!soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const vol = Math.max(0.01, uiVolume * 0.09);

    if (kind === "click") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.06);
      gain.gain.setValueAtTime(vol * 0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
      return;
    }

    if (kind === "servo") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(240, now + 0.14);
      gain.gain.setValueAtTime(vol * 0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
      return;
    }

    if (kind === "bell" || kind === "portal") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(432, now);
      gain.gain.setValueAtTime(vol * 0.7, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
      return;
    }

    if (kind === "success") {
      [440, 554.37, 659.25].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(freq, now + i * 0.07);
        g.gain.setValueAtTime(vol * 0.55, now + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.35);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.07);
        o.stop(now + i * 0.07 + 0.38);
      });
      return;
    }

    // warning / error
    osc.type = "triangle";
    osc.frequency.setValueAtTime(kind === "error" ? 210 : 320, now);
    osc.frequency.linearRampToValueAtTime(kind === "error" ? 140 : 250, now + 0.22);
    gain.gain.setValueAtTime(vol * 0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }
}

export const audioController = new SagaAudioController();
