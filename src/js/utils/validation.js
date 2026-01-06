/**
 * @file validation.js
 * @ts-check
 */

export const PRIORITIES = /** @type {const} */ (["low", "medium", "high"]);
export const PATH_STATUS = /** @type {const} */ (["active", "paused", "completed"]);

/**
 * @param {unknown} v
 * @returns {v is string}
 */
export function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

/**
 * Validate ISO date string (YYYY-MM-DD).
 * @param {unknown} v
 * @returns {v is string}
 */
export function isISODate(v) {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/**
 * @param {unknown} v
 * @returns {v is typeof PRIORITIES[number]}
 */
export function isPriority(v) {
  // @ts-ignore
  return PRIORITIES.includes(v);
}

/**
 * @param {unknown} v
 * @returns {v is typeof PATH_STATUS[number]}
 */
export function isPathStatus(v) {
  // @ts-ignore
  return PATH_STATUS.includes(v);
}

/**
 * Clamp number.
 * @param {number} n
 * @param {number} min
 * @param {number} max
 */
export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
