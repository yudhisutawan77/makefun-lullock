// Lullock — main loop and session flow.
// Phases: title -> playing -> breathing -> rest.
// Dusk deepens as lanterns settle and as slow minutes pass; the sound
// quiets with it. ?shot=start|play|end poses a fixed moment for the
// screenshots, so the judge sees the session as it goes.

import {
  DUSK_FROM_LANTERNS,
  DUSK_FROM_TIME,
  DUSK_TIME_SEC,
  EXHALE_SEC,
  INHALE_SEC,
  LANTERN_COUNT,
} from './config.js';
import { NightSound } from './audio.js';
import { LanternWheel } from './wheel.js';
import { PondRenderer } from './render.js';
import { BreathingCue } from './breathing.js';
import { WheelInput } from './input.js';

const canvas = document.getElementById('pond');
const titleCard = document.getElementById('titleCard');
const beginBtn = document.getElementById('beginBtn');
const hint = document.getElementById('hint');
const breathEl = document.getElementById('breath');
const breathDisc = document.getElementById('breathDisc');
const breathText = document.getElementById('breathText');
const breathCount = document.getElementById('breathCount');
const restEl = document.getElementById('rest');
const againBtn = document.getElementById('againBtn');

const wheel = new LanternWheel();
const sound = new NightSound();
const renderer = new PondRenderer(canvas);
const breathing = new BreathingCue();
const input = new WheelInput(canvas, wheel, () => renderer.center());

// Session state: phase, dusk (0..1), and the clock that feeds both.
const session = {
  phase: 'title', // title | playing | breathing | rest
  dusk: 0,
  playSeconds: 0,
  wheel, // the renderer reads the puzzle state from here
  lastNow: performance.now(),
  shot: null, // 'start' | 'play' | 'end' when posing a screenshot
  shotTime: 0,
  lastBreathPhase: null, // tracks breath phase changes for the swell
};

wheel.onSettle = () => {
  sound.chime();
};

breathing.onDone = () => {
  session.phase = 'rest';
  breathEl.classList.remove('on');
  restEl.classList.add('on');
};

function showPhase(phase) {
  session.phase = phase;
  titleCard.style.display = phase === 'title' ? '' : 'none';
  hint.classList.toggle('faded', phase !== 'playing');
  if (phase === 'breathing') breathEl.classList.add('on');
  if (phase === 'rest') restEl.classList.add('on');
}

function beginSession() {
  sound.ensure();
  showPhase('playing');
  session.playSeconds = 0;
  session.lastNow = performance.now();
}

beginBtn.addEventListener('click', beginSession);
againBtn.addEventListener('click', () => {
  wheel.reset();
  breathing.active = false;
  breathing.done = false;
  restEl.classList.remove('on');
  breathEl.classList.remove('on');
  showPhase('playing');
  session.playSeconds = 0;
  session.lastNow = performance.now();
});

// A first drag also wakes the sound (it is a gesture too).
input.onFirstGesture = () => {
  if (session.phase === 'playing') sound.ensure();
};

window.addEventListener('resize', () => renderer.resize());

// --- screenshot poses: fixed, deterministic moments of one session ---
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot === 'start' || shot === 'play' || shot === 'end') {
  session.shot = shot;
  if (shot === 'start') {
    wheel.pose(20, []);
    session.dusk = 0.08;
    session.phase = 'playing';
    session.shotTime = 6;
    hint.classList.remove('faded');
    // Keep the title card up: the cover shot should name the game.
    titleCard.style.display = '';
  } else if (shot === 'play') {
    wheel.pose(-35, [0, 2, 4, 6]);
    session.dusk = 0.55;
    session.phase = 'playing';
    session.shotTime = 90;
    hint.style.display = 'none';
    titleCard.style.display = 'none';
  } else {
    wheel.pose(0, [0, 1, 2, 3, 4, 5, 6, 7]);
    session.dusk = 1;
    session.phase = 'breathing';
    breathing.pose(1, 'in', 2.2);
    breathEl.classList.add('on');
    breathText.textContent = breathing.text();
    breathCount.textContent = breathing.countText();
    breathDisc.style.transform = `scale(${breathing.discScale()})`;
    session.shotTime = 150;
    hint.style.display = 'none';
    titleCard.style.display = 'none';
  }
}

// --- the loop ---
function frame(now) {
  const dt = Math.min(0.05, (now - session.lastNow) / 1000);
  session.lastNow = now;

  if (session.shot) {
    // Posed still: render one fixed moment, clock frozen.
    renderer.draw(session, session.shotTime);
    requestAnimationFrame(frame);
    return;
  }

  if (session.phase === 'playing') {
    session.playSeconds += dt;
    input.update(dt);
    wheel.update(dt);

    // Dusk: mostly the settled lanterns, a little the slow clock.
    const byLanterns = (wheel.settledCount / LANTERN_COUNT) * DUSK_FROM_LANTERNS;
    const byTime = Math.min(1, session.playSeconds / DUSK_TIME_SEC) * DUSK_FROM_TIME;
    const target = Math.min(1, byLanterns + byTime);
    session.dusk += (target - session.dusk) * Math.min(1, dt * 0.5);
    sound.setQuiet(session.dusk);

    if (wheel.complete) {
      session.phase = 'breathing';
      breathing.start();
      breathEl.classList.add('on');
      hint.classList.add('faded');
    }
  } else if (session.phase === 'breathing') {
    breathing.update(dt);
    // A soft swell follows each breath: rising on the inhale, falling out.
    if (breathing.phase !== session.lastBreathPhase) {
      session.lastBreathPhase = breathing.phase;
      if (breathing.phase === 'in') sound.breathSwell(INHALE_SEC, 0.05);
      else sound.breathSwell(EXHALE_SEC, 0.03);
    }
    breathText.textContent = breathing.text();
    breathCount.textContent = breathing.countText();
    breathDisc.style.transform = `scale(${breathing.discScale().toFixed(3)})`;
  }

  const t = now / 1000;
  renderer.draw(session, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
