/**
 * @file notifications.js
 * @ts-check
 */

import { qs, setText } from "../utils/dom.js";
import { escapeHTML } from "../utils/escape.js";
import { formatRelativeTime } from "../utils/date.js";
import { t } from "./i18n.js";
import { APP_NAME } from "../config.js";
import { uid } from "../utils/uid.js";

/**
 * Notifications page controller + system notifications.
 *
 * @param {{
 *  store: import("../store/store.js").Store,
 *  toast: import("./toast.js").Toast,
 *  router?: import("./router.js").Router
 * }} deps
 */
export function setupNotifications(deps) {
  const { store, toast, router } = deps;

  const pageEl = qs("#notificationsPage");
  if (!pageEl) return;

  const clearBtn = qs("#clearNotificationsBtn");
  const markAllReadBtn = qs("#markAllReadBtn");
  const testBtn = qs("#testNotificationBtn");
  const listEl = qs("#notificationsList");
  const badgeEl = qs("#notificationBadge");

  // Track what we've already seen to avoid firing system notifications on load
  let knownIds = new Set((store.getState().notifications || []).map((n) => n.id));

  clearBtn?.addEventListener("click", () => {
    const lang = store.getState().settings.language;
    store.dispatch({ type: "NOTIFICATIONS_CLEAR" });
    toast.show(t(lang, "deleted"), "success");
  });

  markAllReadBtn?.addEventListener("click", () => {
    store.dispatch({ type: "NOTIFICATIONS_MARK_ALL_READ" });
  });

  testBtn?.addEventListener("click", async () => {
    const lang = store.getState().settings.language;
    const now = new Date().toISOString();
    store.dispatch({
      type: "NOTIFICATION_ADD",
      payload: {
        id: uid("no"),
        title: lang === "en" ? "Test notification" : "إشعار تجريبي",
        message: lang === "en" ? "If you can see this, system notifications work." : "إذا ظهر هذا، فإشعارات النظام تعمل.",
        icon: "notifications_active",
        read: false,
        createdAt: now
      }
    });
  });

  // Event delegation: mark read
  listEl?.addEventListener("click", (e) => {
    const btn = /** @type {HTMLElement|null} */ (e.target instanceof HTMLElement ? e.target.closest("button[data-id]") : null);
    if (!btn) return;
    const id = btn.getAttribute("data-id") || "";
    if (!id) return;
    store.dispatch({ type: "NOTIFICATION_MARK_READ", payload: id });
  });

  /**
   * Show a system notification (browser/phone) if permission granted.
   * @param {{title: string, message: string, icon?: string, id: string}} n
   */
  async function showSystemNotification(n) {
    const settings = store.getState().settings;
    if (!settings.notifications) return;

    if (!("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const title = `${APP_NAME} — ${n.title}`;
    const options = {
      body: n.message,
      icon: "./assets/icons/icon-192.png",
      badge: "./assets/icons/icon-192.png",
      tag: n.id,
      data: { url: "./index.html#notifications" }
    };

    try {
      // Prefer Service Worker notifications (better on mobile)
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, options);
        return;
      }
    } catch {
      // fall through
    }

    try {
      // Fallback
      // eslint-disable-next-line no-new
      new Notification(title, options);
    } catch {
      // ignore
    }
  }

  /**
   * Render notifications list + update badge.
   */
  const render = () => {
    const state = store.getState();
    const lang = state.settings.language;

    const items = state.notifications ?? [];
    const unread = items.filter((n) => !n.read).length;

    if (badgeEl) {
      badgeEl.textContent = String(unread);
      badgeEl.classList.toggle("hidden", unread === 0 || router?.current === "notificationsPage");
    }

    if (!listEl) return;

    if (items.length === 0) {
      listEl.innerHTML = `
        <div class="text-center text-sm text-gray-500 dark:text-[#c8a992] py-10">
          ${lang === "en" ? "No notifications" : "لا توجد إشعارات"}
        </div>
      `;
      return;
    }

    listEl.innerHTML = items
      .slice(0, 60)
      .map((n) => {
        const time = n.time && n.time.trim() ? n.time : formatRelativeTime(n.createdAt, lang);
        const bg = n.read ? "bg-white dark:bg-surface-dark" : "bg-primary/5 dark:bg-primary/10";
        const border = n.read ? "border-gray-200 dark:border-white/10" : "border-primary/20";
        const title = escapeHTML(n.title);
        const msg = escapeHTML(n.message);
        const icon = escapeHTML(n.icon || "notifications");

        return `
          <button type="button" data-id="${escapeHTML(n.id)}" class="w-full text-right rounded-2xl border ${border} ${bg} p-4 transition hover:shadow-sm">
            <div class="flex items-start gap-3">
              <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                <span class="material-symbols-outlined">${icon}</span>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                  <p class="font-bold text-gray-900 dark:text-white truncate">${title}</p>
                  <p class="text-[10px] text-gray-400 dark:text-gray-500 shrink-0">${escapeHTML(time)}</p>
                </div>
                <p class="text-xs text-gray-600 dark:text-[#c8a992] mt-1">${msg}</p>
              </div>
            </div>
          </button>
        `;
      })
      .join("");
  };

  // Subscribe once and detect new notifications
  const onStateChange = () => {
    const state = store.getState();
    const items = state.notifications ?? [];

    const newItems = items.filter((n) => !knownIds.has(n.id));
    for (const n of newItems) knownIds.add(n.id);

    render();

    // Trigger system notifications for newly added items only
    for (const n of newItems) {
      showSystemNotification({ title: n.title, message: n.message, icon: n.icon, id: n.id }).catch(() => {});
    }

    // If notifications got replaced (import), keep knownIds in sync
    if (knownIds.size > items.length * 2) {
      knownIds = new Set(items.map((n) => n.id));
    }
  };

  onStateChange();
  store.subscribe(onStateChange);
}
