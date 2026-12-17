/**
 * Mobile Portrait Virtual Joystick + Fire Button + Keyboard Controls
 */

export class InputController {
  constructor(joystickBase, joystickKnob, fireBtn, onFirePressed) {
    this.base = joystickBase;
    this.knob = joystickKnob;
    this.fireBtn = fireBtn;
    this.onFirePressed = onFirePressed;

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
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;

      // Up on screen (dy < 0) => move forward (+1)
      // Right on screen (dx > 0) => steer right (+1)
      const dead = 0.14;
      let nx = dx / this.maxRadius;
      let ny = -dy / this.maxRadius;
      if (Math.abs(nx) < dead) nx = 0;
      if (Math.abs(ny) < dead) ny = 0;
      this.joySteer = nx;
      this.joyMove = ny;
    };

    const reset = () => {
      this.activePointerId = null;
      this.joyMove = 0;
      this.joySteer = 0;
      this.knob.style.transform = "translate(0px, 0px)";
      this.base.classList.remove("active");
    };

    this.base.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.base.setPointerCapture(e.pointerId);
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
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
    });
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

    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) steer = -1;
    else if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) steer = 1;

    const shoot = this.shootQueued;
    this.shootQueued = false;

    return {
      move: Math.max(-1, Math.min(1, move)),
      steer: Math.max(-1, Math.min(1, steer)),
      shoot,
    };
  }
}
