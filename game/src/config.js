// Lullock tuning: every number here is chosen so nothing ever hurries.
// A whole session lasts a few slow minutes; the last minute is breathing.

export const LANTERN_COUNT = 8;

// Fixed resting angles of the eight fireflies around the pond (degrees).
// Deliberately uneven, so each lantern needs its own slow turn: at the
// start no lantern sits within settling range of its firefly.
export const FIREFLY_ANGLES = [58, 77, 137, 210, 219, 289, 298, 38];

// How close a lantern must be to its firefly to settle (degrees).
export const SETTLE_TOLERANCE_DEG = 4;

// The wheel can never turn faster than this (degrees per second).
// Dragging harder only meets the same gentle ceiling.
export const MAX_TURN_DEG_PER_SEC = 26;

// Arrow keys nudge the wheel at this slow pace (degrees per second).
export const KEY_TURN_DEG_PER_SEC = 18;

// A lantern takes this long to drift into its firefly once aligned (seconds).
export const SETTLE_ANIM_SEC = 1.6;

// Dimming: dusk 0 is early evening, dusk 1 is deep night.
// Settling lanterns carry most of it; slow passing time carries the rest,
// so even a player who lingers watches the light go down.
export const DUSK_FROM_LANTERNS = 0.72;
export const DUSK_FROM_TIME = 0.28;
export const DUSK_TIME_SEC = 240;

// Breathing cue: three slow breaths close the session.
export const BREATH_COUNT = 3;
export const INHALE_SEC = 4;
export const EXHALE_SEC = 6;

// Sound starts at this volume and fades to this one as dusk reaches 1.
export const VOLUME_START = 0.11;
export const VOLUME_END = 0.015;

// Canvas layout (logical units, scaled to the window).
export const POND = {
  centerX: 0.5, // fraction of width
  centerY: 0.55, // fraction of height
  wheelRadius: 0.29, // fraction of the smaller window side
  pondRadius: 0.42,
};
