/**
 * Mobile Portrait Virtual Joystick + Fire Button + Keyboard Controls
 * Tuned for calm, non-dizzy steering & INSTANT stop on release.
 */

export class InputController {
  constructor(joystickBase, joystickKnob, fireBtn, onFirePressed, onImmediateStop) {
    this.base = joystickBase;
    this.knob = joystickKnob;
    this.fireBtn = fireBtn;
    this.onFirePressed = onFirePressed;
    this.onImmediateStop = onImmediateStop;

    this.joyMove = 0;
    this.joySteer = 0;
    this.keys = new Set();
    this.shootQueued = false;
    this.activePointerId = null;
    this.maxRadius = 42;

    this._bindJoystick();
    this._bindFire();
    this._bindKeyboard();
  }

  _bindJoystick() {
    if (!this.base || !this.knob) return;

    const updateFromPoint = (clientX, clientY) => {
      const rect = this.base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > this.maxRadius) {
        dx = (dx / dist) * this.maxRadius;
        dy = (dy / dist) * this.maxRadius;
      }
      this.knob.style.transition = "none";
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;

      // Up on screen (dy < 0) => move forward (+1)
      // Right on screen (dx > 0) => steer right (+1)
      const rawX = dx / this.maxRadius;
      const rawY = -dy / this.maxRadius;

      // Wider horizontal deadzone + quadratic curve prevents accidental spinning & dizziness
      const deadX = 0.24;
      const deadY = 0.16;

      let steer = 0;
      if (Math.abs(rawX) > deadX) {
        const scaledX = (Math.abs(rawX) - deadX) / (1 - deadX);
        steer = Math.sign(rawX) * (scaledX * scaledX) * 0.85;
      }

      let move = 0;
      if (Math.abs(rawY) > deadY) {
        const scaledY = (Math.abs(rawY) - deadY) / (1 - deadY);
        move = Math.sign(rawY) * scaledY;
      }

      this.joySteer = steer;
      this.joyMove = move;
    };

    const reset = () => {
      if (this.activePointerId === null && this.joyMove === 0 && this.joySteer === 0) return;
      this.activePointerId = null;
      this.joyMove = 0;
      this.joySteer = 0;
      this.knob.style.transition = "transform 0.08s ease-out";
      this.knob.style.transform = "translate(0px, 0px)";
      this.base.classList.remove("active");
      if (this.onImmediateStop) this.onImmediateStop();
    };

    this.base.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.activePointerId = e.pointerId;
      try {
        this.base.setPointerCapture(e.pointerId);
      } catch (_) {}
      this.base.classList.add("active");
      updateFromPoint(e.clientX, e.clientY);
    });

    this.base.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      updateFromPoint(e.clientX, e.clientY);
    });

    this.base.addEventListener("pointerup", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      reset();
    });

    this.base.addEventListener("pointercancel", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      reset();
    });

    this.base.addEventListener("lostpointercapture", () => {
      reset();
    });

    window.addEventListener("blur", reset);
  }

  _bindFire() {
    if (!this.fireBtn) return;
    this.fireBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.fireBtn.classList.add("pressed");
      this.triggerFire();
    });
    const release = () => this.fireBtn.classList.remove("pressed");
    this.fireBtn.addEventListener("pointerup", release);
    this.fireBtn.addEventListener("pointerleave", release);
    this.fireBtn.addEventListener("pointercancel", release);
  }

  _bindKeyboard() {
    const moveKeys = ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

    window.addEventListener("keydown", (e) => {
      if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
        return;
      }
      const code = e.code;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        e.preventDefault();
      }
      if (code === "Space" && !this.keys.has("Space")) {
        this.triggerFire();
      }
      this.keys.add(code);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (moveKeys.includes(e.code)) {
        const anyMoveKey = moveKeys.some((k) => this.keys.has(k));
        if (!anyMoveKey && this.joyMove === 0 && this.joySteer === 0 && this.onImmediateStop) {
          this.onImmediateStop();
        }
      }
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
      if (this.onImmediateStop) this.onImmediateStop();
    });
  }

  forceStop() {
    this.activePointerId = null;
    this.joyMove = 0;
    this.joySteer = 0;
    this.keys.clear();
    if (this.knob) {
      this.knob.style.transform = "translate(0px, 0px)";
    }
    if (this.base) {
      this.base.classList.remove("active");
    }
  }

  triggerFire() {
    this.shootQueued = true;
    if (this.onFirePressed) this.onFirePressed();
  }

  readState() {
    let move = this.joyMove;
    let steer = this.joySteer;

    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) move = 1;
    else if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) move = -1;

    // Gentle keyboard steering (0.78) to avoid dizziness
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) steer = -0.78;
    else if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) steer = 0.78;

    const shoot = this.shootQueued;
    this.shootQueued = false;

    return {
      move: Math.max(-1, Math.min(1, move)),
      steer: Math.max(-1, Math.min(1, steer)),
      shoot,
    };
  }
}
