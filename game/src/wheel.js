// LanternWheel: the one puzzle of Lullock.
// Eight paper lanterns hang from a wooden wheel over a pond. Eight
// fireflies hover at fixed angles around it. Turning the wheel drifts
// a lantern over its firefly; when one lines up it settles — it leaves
// the wheel, glows where it belongs, and the night deepens a little.
// There is no score, no timer, no fail state: settling is the whole game.

import {
  LANTERN_COUNT,
  FIREFLY_ANGLES,
  SETTLE_TOLERANCE_DEG,
  MAX_TURN_DEG_PER_SEC,
  KEY_TURN_DEG_PER_SEC,
  SETTLE_ANIM_SEC,
} from './config.js';

const TAU = Math.PI * 2;
const deg2rad = (d) => (d * Math.PI) / 180;
const rad2deg = (r) => (r * 180) / Math.PI;

// Shortest signed difference between two angles, in degrees (-180..180).
function angleDiff(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export class LanternWheel {
  constructor() {
    this.angle = 20; // wheel rotation, degrees
    this.velocity = 0; // degrees per second, capped gentle
    this.settled = new Array(LANTERN_COUNT).fill(false);
    // settleAnim[i]: 0..1 progress of lantern i drifting into its firefly.
    this.settleAnim = new Array(LANTERN_COUNT).fill(0);
    this.settling = new Array(LANTERN_COUNT).fill(false);
    this.settledCount = 0;
    this.onSettle = null; // called with (index) when a lantern settles
    this.complete = false;
  }

  // Angle of lantern i on the wheel right now (degrees).
  lanternAngle(i) {
    return (this.angle + i * (360 / LANTERN_COUNT)) % 360;
  }

  // Each lantern belongs to the firefly nearest its starting slot:
  // lantern i seeks firefly i. Returns the lantern's target angle.
  targetAngle(i) {
    return FIREFLY_ANGLES[i];
  }

  // Drag input: the pointer moved by deltaDeg around the wheel centre.
  // The wheel answers at the same gentle ceiling whatever the hand does.
  drag(deltaDeg) {
    this.velocity = Math.max(
      -MAX_TURN_DEG_PER_SEC,
      Math.min(MAX_TURN_DEG_PER_SEC, deltaDeg * 6),
    );
  }

  // Arrow keys: a slow, steady nudge. dir is -1 or +1.
  keyTurn(dir, dt) {
    this.angle += dir * KEY_TURN_DEG_PER_SEC * dt;
    this.velocity = 0;
    this.angle = ((this.angle % 360) + 360) % 360;
  }

  update(dt) {
    if (this.complete) return;
    // Ease the wheel: velocity decays so the wheel glides, never spins.
    this.angle += this.velocity * dt;
    this.velocity *= Math.pow(0.12, dt); // strong damping: it stops soon
    if (Math.abs(this.velocity) < 0.2) this.velocity = 0;
    this.angle = ((this.angle % 360) + 360) % 360;

    // Settling: a free lantern that lines up with its firefly begins
    // its slow drift in; a drifting one finishes and glows in place.
    for (let i = 0; i < LANTERN_COUNT; i++) {
      if (this.settled[i]) continue;
      if (this.settling[i]) {
        this.settleAnim[i] += dt / SETTLE_ANIM_SEC;
        if (this.settleAnim[i] >= 1) {
          this.settleAnim[i] = 1;
          this.settling[i] = false;
          this.settled[i] = true;
          this.settledCount++;
          if (this.onSettle) this.onSettle(i);
          if (this.settledCount === LANTERN_COUNT) this.complete = true;
        }
        continue;
      }
      const gap = Math.abs(angleDiff(this.lanternAngle(i), this.targetAngle(i)));
      if (gap <= SETTLE_TOLERANCE_DEG) {
        this.settling[i] = true;
        this.settleAnim[i] = 0;
      }
    }
  }

  // Where lantern i is drawn (degrees), easing toward its firefly while
  // it settles, so the drift reads as a slow glide, not a snap.
  drawAngle(i) {
    if (!this.settling[i] && !this.settled[i]) return this.lanternAngle(i);
    const target = this.targetAngle(i);
    const from = this.lanternAngle(i);
    const p = this.settleAnim[i];
    const eased = p * p * (3 - 2 * p); // smoothstep
    return from + angleDiff(target, from) * eased;
  }

  // True once a lantern has left the wheel and glows at its firefly.
  isAtRest(i) {
    return this.settled[i];
  }

  reset() {
    this.angle = 20;
    this.velocity = 0;
    this.settled.fill(false);
    this.settleAnim.fill(0);
    this.settling.fill(false);
    this.settledCount = 0;
    this.complete = false;
  }

  // For screenshots: place the wheel in a fixed mid-session state.
  pose(angleDeg, settledIndices) {
    this.reset();
    this.angle = angleDeg;
    for (const i of settledIndices) {
      this.settled[i] = true;
      this.settleAnim[i] = 1;
    }
    this.settledCount = settledIndices.length;
    this.complete = settledIndices.length === LANTERN_COUNT;
  }
}

export { deg2rad, rad2deg, TAU };
