/**
 * @file modals.js
 * @ts-check
 */

import { getFocusable, lockScroll, on, unlockScroll } from "../utils/dom.js";

/**
 * Basic accessible modal controller.
 */
export class Modal {
  /**
   * @param {HTMLElement} overlayEl The overlay element (fixed inset-0)
   * @param {{closeOnBackdrop?:boolean, initialFocus?:string}} [opts]
   */
  constructor(overlayEl, opts = {}) {
    this.overlayEl = overlayEl;
    this.closeOnBackdrop = opts.closeOnBackdrop ?? true;
    this.initialFocus = opts.initialFocus ?? "";
    /** @type {HTMLElement | null} */
    this.lastActive = null;

    /** @type {(e:KeyboardEvent)=>void} */
    this.onKeyDown = (e) => this.handleKeyDown(e);

    /** @type {(e:MouseEvent)=>void} */
    this.onBackdropClick = (e) => {
      if (!this.closeOnBackdrop) return;
      if (e.target === this.overlayEl) this.close();
    };

    on(this.overlayEl, "mousedown", this.onBackdropClick);
  }

  isOpen() {
    return !this.overlayEl.classList.contains("hidden");
  }

  open() {
    if (this.isOpen()) return;
    this.lastActive = /** @type {HTMLElement|null} */ (document.activeElement);

    this.overlayEl.classList.remove("hidden");
    this.overlayEl.classList.add("flex");
    lockScroll();

    document.addEventListener("keydown", this.onKeyDown);

    // Focus
    const focusTarget = this.initialFocus ? this.overlayEl.querySelector(this.initialFocus) : null;
    const focusables = getFocusable(this.overlayEl);
    const first = /** @type {HTMLElement|null} */ (focusTarget || focusables[0] || null);
    setTimeout(() => first?.focus(), 0);
  }

  close() {
    if (!this.isOpen()) return;
    this.overlayEl.classList.add("hidden");
    this.overlayEl.classList.remove("flex");
    unlockScroll();

    document.removeEventListener("keydown", this.onKeyDown);

    // Restore focus
    setTimeout(() => this.lastActive?.focus(), 0);
  }

  /**
   * @param {KeyboardEvent} e
   */
  handleKeyDown(e) {
    if (!this.isOpen()) return;

    if (e.key === "Escape") {
      e.preventDefault();
      this.close();
      return;
    }

    if (e.key !== "Tab") return;

    // Trap focus
    const focusables = getFocusable(this.overlayEl);
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = /** @type {HTMLElement|null} */ (document.activeElement);

    if (e.shiftKey) {
      if (active === first || !this.overlayEl.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (active === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
}
