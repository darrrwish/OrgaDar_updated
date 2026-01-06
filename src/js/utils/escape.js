/**
 * @file escape.js
 * @ts-check
 */

/**
 * Escape a string for safe HTML injection (prevents XSS in template strings).
 * Prefer creating DOM nodes with textContent, but this is a safe fallback.
 * @param {string} input
 * @returns {string}
 */
export function escapeHTML(input) {
  return String(input)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
