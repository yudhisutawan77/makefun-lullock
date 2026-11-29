// WheelInput: pointer drag and arrow keys turn the wheel.
// Dragging is read as the angle around the wheel's centre, so the hand
// follows the wheel instead of pushing it; the wheel itself caps how
// fast it will ever turn (see config), so no gesture can rush it.

import { rad2deg } from './wheel.js';

export class WheelInput {
  constructor(canvas, wheel, getCenter) {
    this.canvas = canvas;
    this.wheel = wheel;
    this.getCenter = getCenter; // () => {x, y} in CSS pixels
    this.dragging = false;
    this.lastAngle = 0;
    this.keyDir = 0;
    this.onFirstGesture = null;
    this.gestureSeen = false;
    this.attach();
  }

  pointerAngle(e) {
    const { x, y } = this.getCenter();
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    return rad2deg(Math.atan2(py - y, px - x));
  }

  noteGesture() {
    if (!this.gestureSeen) {
      this.gestureSeen = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  attach() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.noteGesture();
      this.dragging = true;
      this.lastAngle = this.pointerAngle(e);
      this.canvas.classList.add('dragging');
      this.canvas.setPointerCapture(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const a = this.pointerAngle(e);
      let delta = a - this.lastAngle;
      if (delta > 180) delta -= 360;
      if (delta < -180) delta += 360;
      this.lastAngle = a;
      this.wheel.drag(delta);
    });

    const endDrag = () => {
      this.dragging = false;
      this.canvas.classList.remove('dragging');
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        this.noteGesture();
        this.keyDir = e.key === 'ArrowRight' ? 1 : -1;
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') this.keyDir = 0;
    });
  }

  // Called every frame: apply a held arrow key as a slow nudge.
  update(dt) {
    if (this.keyDir !== 0) this.wheel.keyTurn(this.keyDir, dt);
  }
}
