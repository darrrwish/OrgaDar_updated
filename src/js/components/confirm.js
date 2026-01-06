/**
 * @file confirm.js
 * @ts-check
 */

import { Modal } from "./modals.js";

/**
 * Show an in-app confirmation dialog.
 * @param {{
 *  title: string,
 *  message: string,
 *  confirmText?: string,
 *  cancelText?: string
 * }} opts
 * @returns {Promise<boolean>}
 */
export function confirmDialog(opts) {
  const overlay = document.createElement("div");
  overlay.className = "fixed inset-0 app-modal hidden items-center justify-center bg-black/40 backdrop-blur-sm";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");

  overlay.innerHTML = `
    <div class="w-[90%] max-w-sm rounded-2xl bg-white dark:bg-surface-dark p-6 shadow-xl ring-1 ring-gray-900/5 dark:ring-white/5 animate-[fadeIn_0.25s_ease]">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-lg font-bold text-gray-900 dark:text-white">${escapeHtml(opts.title)}</h3>
        <button type="button" class="material-symbols-outlined text-gray-400 hover:text-primary transition-colors" aria-label="إغلاق">close</button>
      </div>
      <p class="text-sm text-gray-600 dark:text-[#c8a992] mb-5">${escapeHtml(opts.message)}</p>
      <div class="flex gap-2">
        <button type="button" data-role="cancel" class="flex-1 rounded-xl border border-gray-300 dark:border-white/10 py-3 text-sm font-medium text-gray-700 dark:text-gray-300 transition active:scale-95 hover:bg-gray-50 dark:hover:bg-white/5">
          ${escapeHtml(opts.cancelText ?? "إلغاء")}
        </button>
        <button type="button" data-role="confirm" class="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-white transition active:scale-95 hover:bg-primary-dark">
          ${escapeHtml(opts.confirmText ?? "تأكيد")}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const modal = new Modal(overlay, { initialFocus: "button[data-role='confirm']" });

  const closeBtn = /** @type {HTMLButtonElement|null} */ (overlay.querySelector("button[aria-label='إغلاق']"));
  const cancelBtn = /** @type {HTMLButtonElement|null} */ (overlay.querySelector("button[data-role='cancel']"));
  const confirmBtn = /** @type {HTMLButtonElement|null} */ (overlay.querySelector("button[data-role='confirm']"));

  return new Promise((resolve) => {
    const cleanup = (result) => {
      modal.close();
      overlay.remove();
      resolve(result);
    };

    closeBtn?.addEventListener("click", () => cleanup(false));
    cancelBtn?.addEventListener("click", () => cleanup(false));
    confirmBtn?.addEventListener("click", () => cleanup(true));

    modal.open();
  });
}

/** @param {string} s */
function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
