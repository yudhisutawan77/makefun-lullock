// BreathingCue: the short closing cue. After the last lantern settles,
// the wheel fades and a moon-disc breathes with the player — in for
// four seconds, out for six, three breaths — then the night says good night.

import { BREATH_COUNT, INHALE_SEC, EXHALE_SEC } from './config.js';

const WORDS = ['one', 'two', 'three'];

export class BreathingCue {
  constructor() {
    this.active = false;
    this.done = false;
    this.breath = 0; // 0-based breath index
    this.phase = 'in'; // 'in' | 'out'
    this.phaseT = 0; // seconds into the current phase
    this.onDone = null;
  }

  start() {
    this.active = true;
    this.done = false;
    this.breath = 0;
    this.phase = 'in';
    this.phaseT = 0;
  }

  update(dt) {
    if (!this.active || this.done) return;
    this.phaseT += dt;
    const phaseLen = this.phase === 'in' ? INHALE_SEC : EXHALE_SEC;
    if (this.phaseT >= phaseLen) {
      this.phaseT = 0;
      if (this.phase === 'in') {
        this.phase = 'out';
      } else {
        this.breath++;
        if (this.breath >= BREATH_COUNT) {
          this.done = true;
          this.active = false;
          if (this.onDone) this.onDone();
          return;
        }
        this.phase = 'in';
      }
    }
  }

  // 0..1 size of the moon-disc: grows while breathing in, shrinks out.
  // Eased, so the disc never jumps.
  discScale() {
    if (!this.active && !this.done) return 0.72;
    const phaseLen = this.phase === 'in' ? INHALE_SEC : EXHALE_SEC;
    const p = Math.min(1, this.phaseT / phaseLen);
    const eased = p * p * (3 - 2 * p);
    return this.phase === 'in' ? 0.72 + 0.38 * eased : 1.1 - 0.38 * eased;
  }

  text() {
    return this.phase === 'in' ? 'breathe in…' : 'breathe out…';
  }

  countText() {
    return `breath ${WORDS[this.breath] || 'three'} of three`;
  }

  // For screenshots: hold the cue mid-breath.
  pose(breathIndex, phase, phaseT) {
    this.active = true;
    this.done = false;
    this.breath = breathIndex;
    this.phase = phase;
    this.phaseT = phaseT;
  }
}
