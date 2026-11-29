// PondRenderer: draws the whole scene on one canvas — dusk sky, stars,
// a low moon, the pond, the wooden wheel and its lanterns, fireflies.
// The palette is interpolated by dusk (0 = early evening, 1 = deep night)
// so the light goes down smoothly, never in a jump. All art is drawn
// code; there are no image files and no network.

import { FIREFLY_ANGLES, LANTERN_COUNT, POND } from './config.js';
import { deg2rad, TAU } from './wheel.js';

// Deterministic star field: same sky every session.
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const rand = mulberry32(20261128);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.55,
      r: 0.5 + rand() * 1.3,
      twinkle: rand() * TAU,
    });
  }
  return stars;
})();

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function css(c, a = 1) {
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

// Sky: dusty lavender evening -> deep indigo night.
const SKY_TOP_EVENING = [72, 84, 128];
const SKY_TOP_NIGHT = [11, 16, 38];
const SKY_BOTTOM_EVENING = [168, 142, 150];
const SKY_BOTTOM_NIGHT = [30, 38, 74];

export class PondRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  center() {
    return {
      x: this.w * POND.centerX,
      y: this.h * POND.centerY,
    };
  }

  size() {
    return Math.min(this.w, this.h);
  }

  draw(state, t) {
    const { ctx, w, h } = this;
    const dusk = state.dusk;
    const { x: cx, y: cy } = this.center();
    const s = this.size();
    const wheelR = s * POND.wheelRadius;
    const pondR = s * POND.pondRadius;

    // --- sky ---
    const top = mixColor(SKY_TOP_EVENING, SKY_TOP_NIGHT, dusk);
    const bottom = mixColor(SKY_BOTTOM_EVENING, SKY_BOTTOM_NIGHT, dusk);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, css(top));
    sky.addColorStop(1, css(bottom));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // --- stars, fading in as the light goes down ---
    const starAlpha = 0.12 + 0.88 * dusk;
    for (const star of STARS) {
      const tw = 0.75 + 0.25 * Math.sin(t * 0.5 + star.twinkle);
      ctx.fillStyle = `rgba(235,232,220,${(starAlpha * tw * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.r, 0, TAU);
      ctx.fill();
    }

    // --- low moon, upper right, dimming with the sky ---
    const moonX = w * 0.8;
    const moonY = h * 0.16;
    const moonR = s * 0.055;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.2, moonX, moonY, moonR * 3.2);
    moonGlow.addColorStop(0, `rgba(250,240,214,${0.5 - 0.18 * dusk})`);
    moonGlow.addColorStop(1, 'rgba(250,240,214,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(moonX - moonR * 3.2, moonY - moonR * 3.2, moonR * 6.4, moonR * 6.4);
    ctx.fillStyle = `rgba(248,238,210,${0.95 - 0.15 * dusk})`;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, TAU);
    ctx.fill();
    // moon's quiet craters
    ctx.fillStyle = `rgba(214,198,168,${0.5 - 0.1 * dusk})`;
    ctx.beginPath();
    ctx.arc(moonX - moonR * 0.3, moonY - moonR * 0.15, moonR * 0.16, 0, TAU);
    ctx.arc(moonX + moonR * 0.25, moonY + moonR * 0.3, moonR * 0.11, 0, TAU);
    ctx.fill();

    // --- pond: a dark ellipse under the wheel, with a slow shimmer ---
    const pondY = cy + s * 0.16;
    const pondGrad = ctx.createRadialGradient(cx, pondY, pondR * 0.1, cx, pondY, pondR);
    const pondEdge = mixColor([58, 74, 96], [16, 24, 48], dusk);
    const pondMid = mixColor([96, 110, 138], [26, 36, 66], dusk);
    pondGrad.addColorStop(0, css(pondMid));
    pondGrad.addColorStop(1, css(pondEdge));
    ctx.fillStyle = pondGrad;
    ctx.beginPath();
    ctx.ellipse(cx, pondY, pondR * 1.35, pondR * 0.42, 0, 0, TAU);
    ctx.fill();
    // moonlight path on the water
    ctx.fillStyle = `rgba(240,228,196,${0.1 - 0.05 * dusk})`;
    for (let i = 0; i < 5; i++) {
      const yy = pondY - 6 + i * 7;
      const ww = pondR * (0.16 + 0.05 * Math.sin(t * 0.4 + i * 1.7));
      ctx.beginPath();
      ctx.ellipse(cx + (moonX - cx) * 0.25, yy, ww, 2.2, 0, 0, TAU);
      ctx.fill();
    }

    // --- fireflies: small warm lights hovering at fixed angles ---
    for (let i = 0; i < LANTERN_COUNT; i++) {
      const a = deg2rad(FIREFLY_ANGLES[i]);
      const bob = Math.sin(t * 0.6 + i * 2.1) * s * 0.008;
      const fx = cx + Math.cos(a) * (wheelR + s * 0.055) ;
      const fy = cy + Math.sin(a) * (wheelR + s * 0.055) + bob;
      const pulse = 0.55 + 0.45 * Math.sin(t * 1.1 + i * 1.9);
      const settled = state.wheel.isAtRest(i);
      if (settled) continue; // its lantern glows there instead
      const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, s * 0.02);
      glow.addColorStop(0, `rgba(255,214,140,${0.85 * pulse})`);
      glow.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy, s * 0.02, 0, TAU);
      ctx.fill();
      ctx.fillStyle = `rgba(255,232,180,${0.95 * pulse})`;
      ctx.beginPath();
      ctx.arc(fx, fy, s * 0.004, 0, TAU);
      ctx.fill();
    }

    // --- the wooden wheel: ring, spokes, hub ---
    const wood = mixColor([122, 94, 66], [58, 46, 34], dusk * 0.8);
    ctx.strokeStyle = css(wood);
    ctx.lineWidth = s * 0.014;
    ctx.beginPath();
    ctx.arc(cx, cy, wheelR, 0, TAU);
    ctx.stroke();
    ctx.lineWidth = s * 0.008;
    for (let i = 0; i < LANTERN_COUNT; i++) {
      // Spokes turn with the wheel, so each spoke stays under its lantern.
      const a = deg2rad(state.wheel.angle + i * (360 / LANTERN_COUNT));
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * wheelR, cy + Math.sin(a) * wheelR);
      ctx.stroke();
    }
    ctx.fillStyle = css(mixColor([96, 72, 50], [46, 36, 28], dusk * 0.8));
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.02, 0, TAU);
    ctx.fill();

    // --- lanterns: hanging on the wheel, or at rest over a firefly ---
    for (let i = 0; i < LANTERN_COUNT; i++) {
      const a = deg2rad(state.wheel.drawAngle(i));
      const atRest = state.wheel.isAtRest(i);
      const settling = state.wheel.settling[i];
      // A resting lantern sits a little outside the ring, over its firefly.
      const r = atRest || settling ? wheelR + s * 0.055 : wheelR;
      const lx = cx + Math.cos(a) * r;
      const ly = cy + Math.sin(a) * r;
      this.drawLantern(lx, ly, s, dusk, atRest, t, i);
    }

    // --- vignette: the edges darken with the night, gently ---
    const vig = ctx.createRadialGradient(cx, cy, s * 0.3, cx, cy, s * 0.75);
    vig.addColorStop(0, 'rgba(6,8,18,0)');
    vig.addColorStop(1, `rgba(6,8,18,${0.25 + 0.35 * dusk})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // --- settled count, drawn as small moons above the hint line, no numbers ---
    const dotY = h - s * 0.1;
    for (let i = 0; i < LANTERN_COUNT; i++) {
      const dx = cx + (i - (LANTERN_COUNT - 1) / 2) * s * 0.028;
      ctx.fillStyle =
        i < state.wheel.settledCount
          ? `rgba(247,200,115,${0.95})`
          : `rgba(232,226,212,${0.28})`;
      ctx.beginPath();
      ctx.arc(dx, dotY, s * 0.006, 0, TAU);
      ctx.fill();
    }
  }

  drawLantern(x, y, s, dusk, lit, t, i) {
    const { ctx } = this;
    const wLantern = s * 0.052;
    const hLantern = s * 0.068;
    const sway = Math.sin(t * 0.45 + i * 1.3) * 0.02;

    // Warm glow when lit (settled); a faint paper glow while on the wheel.
    const glowAlpha = lit ? 0.85 : 0.22 + 0.1 * Math.sin(t * 0.7 + i);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, wLantern * 1.5);
    glow.addColorStop(0, `rgba(255,196,110,${glowAlpha})`);
    glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, wLantern * 1.5, 0, TAU);
    ctx.fill();

    // Paper body: a soft rounded lantern with ribs.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    const paper = mixColor([248, 226, 178], [214, 176, 118], dusk * 0.6);
    ctx.fillStyle = css(paper, lit ? 0.98 : 0.82);
    ctx.beginPath();
    ctx.ellipse(0, 0, wLantern / 2, hLantern / 2, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = `rgba(120,84,48,${0.55})`;
    ctx.lineWidth = Math.max(1, s * 0.0016);
    for (const off of [-0.28, 0, 0.28]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, (wLantern / 2) * (1 - Math.abs(off) * 0.5), hLantern / 2, 0, 0, TAU);
      ctx.stroke();
    }
    // Caps top and bottom.
    ctx.fillStyle = css(mixColor([96, 66, 40], [52, 38, 26], dusk * 0.7));
    ctx.fillRect(-wLantern * 0.16, -hLantern / 2 - s * 0.004, wLantern * 0.32, s * 0.008);
    ctx.fillRect(-wLantern * 0.16, hLantern / 2 - s * 0.004, wLantern * 0.32, s * 0.008);
    ctx.restore();
  }
}
