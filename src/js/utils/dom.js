/**
 * @file dom.js
 * @ts-check
 */

/**
 * @template {Element} T
 * @param {string} selector
 * @param {ParentNode} [root]
 * @returns {T | null}
 */
export function qs(selector, root = document) {
  return /** @type {T|null} */ (root.querySelector(selector));
}

/**
 * @template {Element} T
 * @param {string} selector
 * @param {ParentNode} [root]
 * @returns {T[]}
 */
export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/**
 * @param {Element | Document | Window} el
 * @param {string} event
 * @param {(ev:any)=>void} handler
 * @param {boolean|AddEventListenerOptions} [opts]
 */
export function on(el, event, handler, opts) {
  el.addEventListener(event, handler, opts);
}

/**
 * @param {Element | null} el
 * @param {string} text
 */
export function setText(el, text) {
  if (!el) return;
  el.textContent = text;
}

/** Prevent body scroll when modal open */
export function lockScroll() {
  document.documentElement.style.overflow = "hidden";
  document.body.style.overflow = "hidden";
}

/** Restore body scroll */
export function unlockScroll() {
  document.documentElement.style.overflow = "";
  document.body.style.overflow = "";
}

/**
 * Get focusable elements within container.
 * @param {HTMLElement} container
 */
export function getFocusable(container) {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "textarea:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "[tabindex]:not([tabindex='-1'])"
  ].join(",");
  return /** @type {HTMLElement[]} */ (Array.from(container.querySelectorAll(selector)));
}
