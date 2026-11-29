// NightSound: all sound is synthesised in the browser with WebAudio.
// No audio files, no network. A low hum and a soft breeze that both grow
// quieter as the night deepens, plus one gentle chime per settled lantern.

import { VOLUME_START, VOLUME_END } from './config.js';

export class NightSound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.started = false;
    this.quietLevel = 0; // 0 = evening, 1 = deep night
  }

  // Must be called from a user gesture (the Begin button): browsers
  // refuse audio before the player has touched the page.
  ensure() {
    if (this.started) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = VOLUME_START;
    this.master.connect(ctx.destination);

    // The hum: two low sines a fifth apart, through a dark low-pass.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(this.master);
    for (const [freq, gain] of [[110, 0.5], [164.81, 0.28], [220, 0.12]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    }

    // The breeze: looped brown noise, very quiet, through its own filter.
    const len = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const breeze = ctx.createBufferSource();
    breeze.buffer = buffer;
    breeze.loop = true;
    const breezeFilter = ctx.createBiquadFilter();
    breezeFilter.type = 'lowpass';
    breezeFilter.frequency.value = 300;
    const breezeGain = ctx.createGain();
    breezeGain.gain.value = 0.16;
    breeze.connect(breezeFilter);
    breezeFilter.connect(breezeGain);
    breezeGain.connect(this.master);
    breeze.start();

    this.started = true;
  }

  // quiet 0..1: fade the master gain down, never up in a jump.
  setQuiet(quiet) {
    this.quietLevel = Math.max(0, Math.min(1, quiet));
    if (!this.ctx || !this.master) return;
    const target = VOLUME_START + (VOLUME_END - VOLUME_START) * this.quietLevel;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 1.2);
  }

  // One soft chime when a lantern settles: two sines, long slow decay.
  chime() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    for (const [freq, at, peak] of [[659.25, 0, 0.16], [493.88, 0.12, 0.11]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t + at);
      g.gain.linearRampToValueAtTime(peak, t + at + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + 2.6);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t + at);
      osc.stop(t + at + 2.8);
    }
  }

  // A slow swell that follows one breath, used only in the closing cue.
  breathSwell(seconds, peak) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 196;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + seconds * 0.55);
    g.gain.linearRampToValueAtTime(0.0001, t + seconds);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + seconds + 0.1);
  }
}
