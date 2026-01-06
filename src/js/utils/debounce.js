/**
 * @file debounce.js
 * @ts-check
 */

/**
 * Debounce a function.
 * @template {(...args: any[]) => any} T
 * @param {T} fn
 * @param {number} waitMs
 * @returns {T}
 */
export function debounce(fn, waitMs = 250) {
  /** @type {any} */
  let t = null;
  // @ts-ignore
  return function (...args) {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn.apply(this, args), waitMs);
  };
}

/**
 * Throttle a function.
 * @template {(...args: any[]) => any} T
 * @param {T} fn
 * @param {number} waitMs
 * @returns {T}
 */
export function throttle(fn, waitMs = 500) {
  let last = 0;
  /** @type {any} */
  let t = null;

  // @ts-ignore
  return function (...args) {
    const now = Date.now();
    const remaining = waitMs - (now - last);
    if (remaining <= 0) {
      last = now;
      fn.apply(this, args);
      return;
    }
    if (t) return;
    t = setTimeout(() => {
      t = null;
      last = Date.now();
      fn.apply(this, args);
    }, remaining);
  };
}
