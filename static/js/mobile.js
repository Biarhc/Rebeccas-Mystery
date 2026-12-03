/**
 * Mobile Landscape Controller
 * Handles touch device detection, virtual joystick (Pointer Events),
 * right-side touch action buttons, and mission-aware button visibility.
 */
class MobileController {
  constructor() {
    this.isTouch = this.detectTouchDevice();
    this.joystickZone = document.getElementById("mobile-joystick-zone");
    this.joystickBase = document.getElementById("mobile-joystick-base");
    this.joystickKnob = document.getElementById("mobile-joystick-knob");

    this.activePointerId = null;
    this.vector = { x: 0, y: 0 };
    this.maxRadius = 38;
    this.rafId = null;
    this.panOffset = { x: 0, y: 0 };

    if (this.isTouch) {
      document.body.classList.add("is-touch-device");
    }

    this.bindJoystick();
    this.bindActionButtons();
    this.preventAccidentalGestures();
  }

  detectTouchDevice() {
    return (
      "ontouchstart" in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia("(pointer: coarse)").matches
    );
  }

  preventAccidentalGestures() {
    if (!this.isTouch) return;
    document.addEventListener(
      "touchmove",
      (e) => {
        if (e.target.closest(".notebook-content, .dialogue-text")) return;
        e.preventDefault();
      },
      { passive: false }
    );
  }

  bindJoystick() {
    if (!this.joystickZone || !this.joystickBase || !this.joystickKnob) return;

    const updateKnob = (clientX, clientY) => {
      const rect = this.joystickBase.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);

      if (dist > this.maxRadius) {
        dx = (dx / dist) * this.maxRadius;
        dy = (dy / dist) * this.maxRadius;
      }

      this.joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      this.vector.x = dx / this.maxRadius;
      this.vector.y = dy / this.maxRadius;
    };

    const resetKnob = () => {
      this.activePointerId = null;
      this.vector.x = 0;
      this.vector.y = 0;
      this.joystickKnob.style.transform = "translate(-50%, -50%)";
      this.joystickBase.classList.remove("active");
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    };

    const stepMovement = () => {
      if (this.activePointerId === null) return;
      const game = window.gameInstance;
      if (game && !game.isDialogueActive && !window.isDialogueActive) {
        const bgArt = document.getElementById("scene-bg-art");
        if (bgArt) {
          this.panOffset.x = Math.max(-18, Math.min(18, this.panOffset.x - this.vector.x * 1.1));
          this.panOffset.y = Math.max(-10, Math.min(10, this.panOffset.y - this.vector.y * 0.8));
          bgArt.style.transform = `scale(1.04) translate(${this.panOffset.x}px, ${this.panOffset.y}px)`;
        }
      }
      this.rafId = requestAnimationFrame(stepMovement);
    };

    this.joystickZone.addEventListener("pointerdown", (e) => {
      if (this.activePointerId !== null) return;
      e.preventDefault();
      this.activePointerId = e.pointerId;
      this.joystickZone.setPointerCapture(e.pointerId);
      this.joystickBase.classList.add("active");
      updateKnob(e.clientX, e.clientY);
      if (!this.rafId) {
        this.rafId = requestAnimationFrame(stepMovement);
      }
    });

    this.joystickZone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      updateKnob(e.clientX, e.clientY);
    });

    this.joystickZone.addEventListener("pointerup", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      resetKnob();
    });

    this.joystickZone.addEventListener("pointercancel", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      resetKnob();
    });
  }

  bindActionButtons() {
    const getGame = () => window.gameInstance;

    document.getElementById("mob-btn-interact")?.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const game = getGame();
      if (!game || game.isDialogueActive) return;
      game.missionManager?.handleInteractAction();
    });

    document.getElementById("mob-btn-observe")?.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const game = getGame();
      if (!game || game.isDialogueActive) return;
      game.missionManager?.handleExamineAction();
    });

    document.getElementById("mob-btn-diary")?.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const game = getGame();
      if (!game) return;
      game.openNotebookModal();
    });

    document.getElementById("mob-btn-objective")?.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const game = getGame();
      if (!game) return;
      game.missionManager?.handleObjectiveAction();
    });

    document.getElementById("mob-btn-menu")?.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const game = getGame();
      if (!game) return;
      game.openPauseModal();
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  window.mobileController = new MobileController();
});


// Mobile Compact Menu Drawer wiring
document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("btn-mobile-hud-menu");
  const drawer = document.getElementById("mobile-hud-drawer");
  const closeBtn = document.getElementById("btn-close-mobile-drawer");

  const openDrawer = () => {
    if (!drawer) return;
    const dateEl = document.getElementById("hud-date-text");
    const clockEl = document.getElementById("hud-clock-text");
    const missionEl = document.getElementById("hud-mission-badge");
    if (dateEl) document.getElementById("mob-drawer-date").textContent = dateEl.textContent;
    if (clockEl) document.getElementById("mob-drawer-clock").textContent = clockEl.textContent;
    if (missionEl) document.getElementById("mob-drawer-mission").textContent = missionEl.textContent;
    drawer.classList.add("active");
  };

  const closeDrawer = () => drawer?.classList.remove("active");

  menuBtn?.addEventListener("click", openDrawer);
  closeBtn?.addEventListener("click", closeDrawer);
  drawer?.addEventListener("click", (e) => {
    if (e.target === drawer) closeDrawer();
  });

  document.getElementById("mob-drawer-objective")?.addEventListener("click", () => {
    closeDrawer();
    window.gameInstance?.missionManager?.handleObjectiveAction();
  });

  document.getElementById("mob-drawer-diary")?.addEventListener("click", () => {
    closeDrawer();
    window.gameInstance?.openNotebookModal();
  });

  document.getElementById("mob-drawer-pause")?.addEventListener("click", () => {
    closeDrawer();
    window.gameInstance?.openPauseModal();
  });
});
