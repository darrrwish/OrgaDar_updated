/**
 * @file uid.js
 * @ts-check
 */

/**
 * Generate a simple unique id.
 * @param {string} prefix
 * @returns {string}
 */
export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}
