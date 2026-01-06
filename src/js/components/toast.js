/**
 * @file toast.js
 * @ts-check
 */

export class Toast {
  constructor() {
    /** @type {HTMLDivElement | null} */
    this.container = null;
  }

  /** Ensure container exists */
  ensureContainer() {
    if (this.container) return this.container;
    const el = document.createElement("div");
    el.className = "fixed top-4 left-4 right-4 z-[10000] flex flex-col gap-2";
    el.setAttribute("aria-live", "polite");
    el.setAttribute("aria-atomic", "true");
    document.body.appendChild(el);
    this.container = el;
    return el;
  }

  /**
   * @param {string} message
   * @param {"info"|"success"|"error"} [type]
   */
  show(message, type = "info") {
    const container = this.ensureContainer();
    const item = document.createElement("div");

    const base = "rounded-xl p-4 shadow-lg animate-[slideUp_0.3s_ease] flex items-center justify-between gap-3";
    // Keep colors within OrgaDar palette + primary shades
    const color =
      type === "success"
        ? "bg-primary-dark text-white"
        : type === "error"
          ? "bg-surface-dark text-white"
          : "bg-primary text-white";

    item.className = `${base} ${color}`;

    const icon =
      type === "success" ? "check_circle" :
      type === "error" ? "error" :
      "info";

    item.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="material-symbols-outlined">${icon}</span>
        <p class="text-sm font-medium">${escapeHtml(message)}</p>
      </div>
      <button type="button" class="material-symbols-outlined text-lg" aria-label="إغلاق">close</button>
    `;

    const closeBtn = /** @type {HTMLButtonElement|null} */ (item.querySelector("button"));
    closeBtn?.addEventListener("click", () => item.remove());

    container.appendChild(item);

    setTimeout(() => {
      if (item.isConnected) item.remove();
    }, 3200);
  }
}

/**
 * Small escape for toast content.
 * @param {string} s
 */
function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
